// Optional comparison. Pass the game.wasm from the build immediately before
// the compass change. Both flights start independently at the same berth.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {continueSave,snapshot,actionIds} from './game-io.mjs'
import {flight,tick,stage} from './lander-state.mjs'

const berth=readFileSync('build/land-berth.sav')
const [prior]=process.argv.slice(2)
assert(prior,'Pass the previous game.wasm for the frame comparison')
function launch(file){
  const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file))).exports
  continueSave(g,berth)
  g.hd.value=1
  const press=id=>{
    g.frame(0)
    assert(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  g.key(19)
  for(const id of [101,930,1200])press(id)
  g.key(28);g.key(28);g.key(8)
  press(1201)
  return g
}

const pair=[launch(prior),launch(process.env.GAME_WASM||'build/game.wasm')]
const axes=[null,null],minCos=[1,1]
const times=[[],[]]
for(let t=1;t<=11498;t++){
  for(const g of pair)g.update(0)
  assert.deepEqual(flight(pair[1]),flight(pair[0]),'physical state at '+t)
  if(t<11290||t>=11410)continue
  for(const j of [t&1,1-(t&1)]){
    const g=pair[j]
    const before=snapshot(g)
    const start=process.cpuUsage()
    g.frame(t)
    const cpu=process.cpuUsage(start)
    if(t>=11310)times[j].push((cpu.user+cpu.system)/1000)
    assert.deepEqual(snapshot(g),before)
    const right=new Float64Array(g.memory.buffer,20024,3).slice()
    if(axes[j]){
      const dot=right.reduce((v,r,i)=>v+r*axes[j][i],0)
      minCos[j]=Math.min(minCos[j],dot/(Math.hypot(...right)*Math.hypot(...axes[j])))
    }
    axes[j]=right
    if(t===11330)writeFileSync(j?'build/grid-entry.sav':'build/grid-legacy.sav',before)
  }
}
for(const g of pair){
  assert.equal(tick(g),11498)
  assert.equal(stage(g),3)
}
assert(minCos[1]>0.999)
for(const [j,list] of times.entries()){
  list.sort((a,b)=>a-b)
  console.log(j?'Current':'Previous',list.length,'frame CPU p95 ms',list[94],'worst adjacent right-axis cosine',minCos[j])
}
console.log('PASS identical flight state for all 11498 steps through polar touchdown')

