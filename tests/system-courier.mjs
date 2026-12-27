// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// FL06P and 097. Play the Key cargo from a signed delivery. A pilot
// who changed profession must return to the desk after physical arrival.
import assert from 'node:assert/strict'
import {settleAtOrigin} from './berth-turn.mjs'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const market=[99,108,619,620]
let g,v
const save=()=>Buffer.from(snapshot(g))
const word=p=>v.getUint32(p,true)
const account=()=>[g.passage_cash(),word(7101024),word(7101032),word(7101040)]
const due=[120,2,1,1]
const now=()=>Number(g.timeline_now())
const check=b=>assert.equal(hash(save()),hash(b))
function load(b){
  g=new WebAssembly.Instance(code).exports
  v=new DataView(g.memory.buffer)
  continueSave(g,b)
  check(b)
}
function menu(){
  g.frame(0)
  return actionIds(g)
}
function act(...ids){
  for(const id of ids){
    assert.ok(menu().includes(id),'command '+id+' missing at '+word(0))
    g.touch_action(g.scene.value,id)
  }
}
function step(n){
  while(n-->0)g.update(0)
}
function deny(){
  const b=save()
  assert.ok(!menu().includes(753))
  g.passage_act(753)
  check(b)
  g.touch_action(g.scene.value,753)
  check(b)
}
function at(e,s){
  assert.ok(e>=now())
  step(e-now())
  assert.deepEqual([now(),word(7102424),word(0)],[e,s,8879])
  assert.deepEqual(account(),due)
  deny()
  load(save())
  deny()
}

// First collect Seal at Haven. The voluntary copy is available only
// immediately following real permitted service, never just after import.
load(file('build/land-berth.sav'))
act(...market,752,757)
g.key(7)
step(4109)
assert.equal(word(44),0)
load(save())
act(1120)
g.key(22);g.key(22)
act(1124,1126)
step(90)
g.key(7)
settleAtOrigin(g,0,8750)
assert.equal(g.sync_ready(),1)
g.request();g.storage(1)
g.key(2)
g.request();g.storage(1)
act(1210,1212)
assert.equal(g.request(),6)
const id=0x5deeda2d117471n
const size=save().length
assert.equal(g.timeline_prepare(id),size+36)
g.timeline_commit(id)
g.storage(1)
assert.equal(now(),0)
load(save())
act(...market,753,752)
// Twelve additional lane ticks change C and its origin, cool 36 units
// and add 24 power before launch. The excursion still starts at E=0.
assert.equal(hash(save()),'316d95d8e919dcffc224df859928e3e5e5fdeb918cc5dcef61a30196d3b2f937')
load(save())
act(...market,751)
assert.deepEqual(account(),due)
load(save())
act(99,101,930,931)
at(0,10)
at(10800,11)
at(289212,1)
at(292580,3)
act(936)
at(292580,2)
at(295560,4)
const orbit=save()
for(const target of [1217,1216]){
  const mill=target===1216
  load(orbit)
  act(1181)
  check(orbit)
  act(target)
  at(295560,11)
  at(600948,12)
  at(607947,12)
  act(1214)
  at(608037,12)
  at(611088,13)
  assert.ok(!menu().includes(1215))
  at(611748,13)
  assert.equal(word(7104004),mill?49:51)
  assert.equal(g.timeline_now()-v.getBigUint64(7104008,true),3801n)
  // The earlier Haven report survives. Only the first Mill arrival
  // records the return, using the lane clock rather than elapsed flight.
  assert.deepEqual([word(3220),word(3224)],[8660,0])
  act(1215)
  assert.deepEqual([word(3220),word(3224)],[8660,mill?8879:0])
  assert.deepEqual([now(),word(7102424),word(44),...account()],[611748,0,mill?2:0,...due])
  const receipt=save()
  g.touch_action(49,1215)
  check(receipt)
  load(receipt)
  act(...market)
  deny()
  act(750)
  if(mill){
    act(753)
    assert.deepEqual(account(),[180,2,2,0])
    assert.equal(word(3224),8879)
    assert.equal(hash(save()),'3eb49077395e6c9811f8b4b731e0e488f011ca1d9ef40ef286614909f169c416')
  }else{
    assert.ok(menu().includes(754))
    assert.deepEqual(account(),[120,2,1,0])
  }
  deny()
  const settled=save()
  load(settled)
  act(...market)
  deny()
  check(settled)
  console.log('PASS cold Key',mill?'Mill paid once':'Haven refused',hash(settled))
}
