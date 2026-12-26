// Run life.mjs --fixtures first. Change only the pilot's thrust after
// sending. Identical rounded ETA and air readings hide a three-tick delay.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const leak=Uint8Array.from(readFileSync('build/life-leak.sav'))
let g
function cold(bytes=snapshot(g)){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
  g.hd.value=1
}
function frame(){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(id){
  frame()
  const scene=g.scene.value
  assert.ok(actionIds(g).includes(id),[scene,id,actionIds(g)])
  g.touch_action(scene,id)
}
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
for(const thrust of [0,4]){
  cold(leak)
  const credits=g.funds()
  for(let n=0;n<10220;n++)g.update(0)
  for(const id of [1139,1141,1141])act(id)
  assert.match(frame(),/FINCH.*LAST BREATH/)
  const sent=word(0)
  act(1142)
  const expected=thrust?/SUITS FIRST/:/LAST BREATH/
  const arrival=thrust?343:340
  for(let n=1;n<=arrival;n++){
    g.update(n<=60?thrust:0)
    if(n===59||n===60||n===arrival-1){
      if(n===60&&process.argv.includes('--fixtures'))writeFileSync('build/distress-'+thrust+'.sav',snapshot(g))
      cold()
      assert.equal(g.aid_stage(),n===59?1:2)
      assert.equal(word(100),10000-(thrust?Math.min(n,60):0))
      act(1139)
      const report=frame()
      assert.match(report,expected)
      assert.match(report,/RESUME FLIGHT TO WAIT/)
      assert.match(report,/SENT TANK 10000 SENT SPEED M\/S 0/)
      assert.ok(report.includes('SENT SEC '+Math.floor(sent/60)))
      if(n<=60)assert.match(report,/COAST ETA SEC 5 .*AIR RESERVE SEC 8/)
      assert.deepEqual(actionIds(g),[1140,1143])
      act(1140)
    }
  }
  assert.equal(word(0),sent+arrival)
  assert.equal(g.aid_stage(),3)
  act(1139)
  assert.match(frame(),expected)
  assert.match(frame(),/PILOT APPROVAL REQUIRED/)
  assert.equal(g.funds(),credits)
  assert.equal(word(7333848),0)
  act(1143)
  cold()
  assert.equal(g.aid_stage(),0)
  assert.equal(g.funds(),credits)
  assert.equal(word(7333848),0)
}
console.log('PASS sent report, live Finch margin through reply and pursuit, cancellation without purchase')
