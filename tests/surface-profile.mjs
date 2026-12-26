// Compare identical real touchdowns in two builds. Run after landing and
// waypoint --fixtures. CPU samples exclude transfer and framebuffer checks.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {continueSave,snapshot,textRuns} from './game-io.mjs'
const builds=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(file=>
  new WebAssembly.Module(readFileSync(file)))
const image=g=>Buffer.from(g.memory.buffer,65536,640*360*4)
const depth=g=>Buffer.from(g.memory.buffer,2097152+32*2560,286*2560)
function grain(rgb){
  let x=0,y=0,n=0
  for(let row=210;row<=283;row++)for(let col=45;col<=239;col++)for(let c=0;c<3;c++){
    const p=(row*640+col)*4+c
    x+=Math.abs(rgb[p]-rgb[p+4])
    y+=Math.abs(rgb[p]-rgb[p+2560])
    n++
  }
  return {x:x/n,y:y/n,ratio:y/x}
}
// With --wisp compare an existing Wisp chart build against the ice fix.
// Both fixed poles and the four control sites must stay pixel-identical.
const wisp=process.argv.includes('--wisp')
const equator=['wisp-near','wisp-far','wisp-minus-x','wisp-plus-x']
const sites=['patch-far','land-parked','patch-middle','patch-south']
if(wisp)sites.push('wisp-south','wisp-north',...equator)
for(const file of sites){
  const saved=readFileSync('build/'+file+'.sav')
  const pair=builds.map(m=>{
    const g=new WebAssembly.Instance(m).exports
    continueSave(g,saved)
    g.hd.value=1
    return g
  })
  for(const time of [0,160,4000]){
    for(const g of pair)g.frame(time)
    const [before,after]=pair.map(g=>grain(image(g)))
    assert(depth(pair[0]).equals(depth(pair[1])))
    assert.match(textRuns(pair[1]).join(' '),/CONTACT M\/S +1/)
    for(const g of pair)assert.deepEqual(snapshot(g),Uint8Array.from(saved))
    if(wisp){
      assert.deepEqual(textRuns(pair[1]),textRuns(pair[0]))
      if(equator.includes(file))assert(after.x>0.4 && after.ratio<6,file+' lacks horizontal detail')
      else assert(image(pair[0]).equals(image(pair[1])),file)
    }else if(file==='patch-south'){
      assert(after.x>1 && after.ratio<4,'grain remains visible across the camera')
    }else if(file==='patch-middle'){
      assert(after.x>0.5 && after.y>0.5)
    }else assert(image(pair[0]).equals(image(pair[1])),file)
    if(!time)console.log(file,before,after)
  }
  if(wisp&&!process.argv.includes('--bench'))continue
  const times=[[],[]]
  for(let i=0;i<110;i++)for(const j of [i%2,1-i%2]){
    const cpu=process.cpuUsage()
    pair[j].frame(i)
    if(i>=10)times[j].push(process.cpuUsage(cpu).user/1000)
  }
  console.log(file,'100 frames user CPU p95 ms',times.map(t=>t.sort((a,b)=>a-b)[94]))
}
