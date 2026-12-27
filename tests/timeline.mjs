// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Authority to synchronize a legacy save comes from a fresh permitted berth,
// not the parked bytes, a matching timestamp or a previous dialog.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot,importSave,continueSave,actionIds} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const saved=g=>Buffer.from(snapshot(g))
function cold(b){
  const g=fresh()
  continueSave(g,b)
  assert.deepEqual(saved(g),b)
  return g
}
function act(g,id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'Missing '+id+' in '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
const id=0xfedcba9876543210n
for(const choice of [50,51]){
  const g=fresh()
  g.boot(0)
  g.timeline_seed(id)
  act(g,2)
  act(g,choice)
  assert.equal(g.request(),7)
  const b=saved(g)
  assert.equal(b.readUInt32LE(28),10)
  assert.equal(b.readBigUInt64LE(b.length-20),id)
  assert.equal(cold(b).timeline_now(),0n)
}
const old=readFileSync('build/land-berth.sav')
const g=cold(old)
assert.equal(g.timeline_now(),-1n)
assert.equal(g.sync_ready(),0)
for(const cmd of [15,53,84])act(g,cmd)
g.key(7)
for(let i=0;i<4108;i++)g.update(0)
assert.equal(g.sync_ready(),0)
g.update(0)
assert.equal(g.sync_ready(),1)
g.request()
g.suspend()
assert.equal(g.request(),1)
g.storage(1)
const berth=saved(g)
assert.equal(berth.readUInt32LE(),8660)
assert.equal(berth.length,700)
const oldAgain=cold(berth)
oldAgain.suspend()
oldAgain.request()
oldAgain.frame(0)
assert.equal(oldAgain.sync_ready(),0)
assert.ok(!actionIds(oldAgain).includes(1210))
for(const key of [1,2,null]){
  act(g,1210)
  g.touch_action(2,1212)
  assert.equal(g.request(),0)
  g.frame(0)
  assert.deepEqual(actionIds(g),[1211,1212])
  if(key)g.key(key)
  else act(g,1211)
  assert.equal(g.request(),0)
  assert.equal(g.timeline_prepare(id),0)
  assert.deepEqual(saved(g),berth)
}
function confirm(){
  act(g,1210)
  act(g,1212)
  assert.equal(g.request(),6)
  assert.equal(g.request(),0)
}
confirm()
assert.equal(g.timeline_prepare(0n),0)
assert.equal(g.timeline_prepare(id),0)
confirm()
assert.equal(g.timeline_prepare(id),736)
g.timeline_cancel()
g.timeline_commit(id)
assert.deepEqual(saved(g),berth)
for(const error of [0,2]){
  g.storage(error)
  g.frame(0)
  assert.ok(!actionIds(g).includes(1210))
  assert.equal(g.timeline_prepare(id),0)
  assert.equal(g.timeline_now(),-1n)
  g.storage(1)
}
confirm()
const n=g.timeline_prepare(id)
assert.equal(n,736)
const copy=Buffer.from(new Uint8Array(g.memory.buffer,5440000,n))
assert.equal(copy.readUInt32LE(n-28),8660)
assert.equal(copy.readUInt32LE(n-8),3)
assert.equal(copy.readBigUInt64LE(n-20),id)
const original=Buffer.from(copy.subarray(0,700))
original.writeUInt32LE(3,28)
assert.deepEqual(original,berth)
g.timeline_commit(id)
assert.equal(g.sync_ready(),0)
assert.deepEqual(saved(g),copy)
const tracked=cold(copy)
assert.equal(tracked.timeline_now(),0n)
tracked.update(0)
assert.equal(tracked.timeline_now(),1n)
assert.equal(cold(saved(tracked)).timeline_now(),1n)
assert.equal(importSave(tracked,berth),1)
assert.equal(tracked.timeline_now(),-1n)
assert.deepEqual(saved(tracked),berth)
assert.equal(tracked.sync_ready(),0)
console.log('PASS new careers, permitted capture, fresh consent, rollback, cold copy and legacy recovery')
