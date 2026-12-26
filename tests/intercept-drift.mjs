// Home rescue. Compare the paused straight-line distance with the
// displacement actually flown without further input until contact.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const start=Uint8Array.from(readFileSync('build/life-leak.sav'))
function restore(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
  return g
}
function report(g){
  const bytes=snapshot(g)
  g.frame(15)
  assert.deepEqual(snapshot(g),bytes)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(g,...ids){
  for(const id of ids){
    report(g)
    assert.ok(actionIds(g).includes(id),'Missing action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function fly(g,n,mask=0){for(let i=0;i<n;i++)g.update(mask)}
function point(g){
  const v=new DataView(g.memory.buffer)
  return [64,72,148].map(p=>v.getFloat64(p,true))
}
for(const ship of [1,2,3]){
  const g=restore(start)
  act(g,1139)
  for(let i=1;i<ship;i++)act(g,1141)
  assert.equal(g.aid_ship(),ship)
  const stopped=report(g)
  assert.match(stopped,/COAST DRIFT M 0\b/)
  act(g,1142)
  const rows=[]
  for(const [ticks,mask] of [[1,4],[32,17],[26,4],[1,4],[40,4],[5,0]]){
    fly(g,ticks,mask)
    const b=snapshot(g)
    const cold=restore(b)
    act(g,1139)
    act(cold,1139)
    const live=report(g),archived=report(cold)
    assert.match(archived,/SENT VECTOR NOT SAVED/)
    const origin=point(g)
    act(g,1140)
    act(cold,1140)
    assert.deepEqual(snapshot(g),b)
    let n=0
    while(cold.aid_stage()<3&&n<3660){cold.update(0);n++}
    assert.equal(cold.aid_stage(),3)
    const metres=Math.hypot(...point(cold).map((value,i)=>value-origin[i]))
    const expected=metres>0&&metres<1?'<1':String(Math.floor(metres))
    for(const text of [live,archived]){
      assert.equal(/COAST DRIFT M (\S+)/.exec(text)?.[1],expected,text)
      assert.equal(Number(/COAST ETA SEC (\d+)/.exec(text)?.[1]),Math.ceil(n/60))
    }
    rows.push(expected)
    act(cold,1139)
    assert.doesNotMatch(report(cold),/COAST DRIFT/)
  }
  assert.equal(rows[0],'<1')
  assert.notEqual(rows[1],rows[4])
  assert.notEqual(point(g)[2],0)
  console.log('PASS coasting to responder',ship,rows)
}
