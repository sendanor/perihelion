// Compare identical guided arrivals without editing either simulation.
// Generate land-brake-{sample,unload}.sav with landing.mjs --fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,textRuns} from './game-io.mjs'
const builds=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(file=>
  new WebAssembly.Module(readFileSync(file)))
const depth=g=>Buffer.from(g.memory.buffer,2097152+32*2560,286*2560)
const image=g=>new Uint32Array(g.memory.buffer,65536,640*360)
const word=(g,n)=>new DataView(g.memory.buffer).getUint32(7102436+n,true)
const coord=(g,n)=>new DataView(g.memory.buffer).getFloat32(7102436+n,true)
for(const action of ['unload','sample']){
  const saved=readFileSync('build/land-brake-'+action+'.sav')
  const pair=builds.map(m=>{
    const g=new WebAssembly.Instance(m).exports
    continueSave(g,saved)
    g.hd.value=1
    return g
  })
  const times=[[],[]]
  let middle=false
  for(let n=0;n<2000;n++){
    const g=pair[1]
    const range=Math.hypot(coord(g,0)-(action==='unload'?0:168),coord(g,4)-(action==='unload'?0:32))
    const parked=!word(g,16)
    if(parked||!middle&&range<=26||n%12===0){
      const samples=process.argv.includes('--bench')&&(parked||!middle&&range<=26)?65:1
      for(let i=0;i<samples;i++){
        for(const j of [i&1,1-(i&1)]){
          const stamp=process.cpuUsage()
          pair[j].frame(n)
          if(i>=5)times[j].push(process.cpuUsage(stamp).user/1000)
        }
      }
      assert(depth(pair[0]).equals(depth(g)),'depth changed at '+range)
      assert.deepEqual(textRuns(pair[0]),textRuns(g))
      let changed=0
      const old=image(pair[0]),fresh=image(g)
      for(let i=32*640;i<318*640;i++)if(old[i]!==fresh[i])changed++
      if(parked||!middle&&range<=26){
        console.log(action,n,'ticks',range.toFixed(2),'m',changed,'repainted pixels')
        assert(changed>(parked?2000:50))
        middle=true
      }
    }
    assert.deepEqual(snapshot(pair[0]),snapshot(g))
    if(parked)break
    for(const game of pair)game.update(0)
  }
  assert(middle)
  assert.equal(word(pair[1],16),0)
  if(times[0].length)console.log(action,'120 frames CPU p95 ms',times.map(t=>t.sort((a,b)=>a-b)[113]))
}
