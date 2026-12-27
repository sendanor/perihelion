// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Unedited maximum v10 flight. Departure and requested latch are both Mill.
// Run the long transfer once and branch only through real cold saves.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const start=readFileSync(new URL('fixtures/return-max.sav',import.meta.url))
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(start.length,10884)
assert.equal(hash(start),'ea84faa5d5aaddb65e13a4403d175b8747c35b9391e823752ea6885d8a2f6912')
assert.deepEqual([...start.subarray(-12,-8)],[1,2,1,2])
const save=g=>Buffer.from(snapshot(g))
const now=g=>Number(g.timeline_now())
const word=(g,k)=>new DataView(g.memory.buffer).getUint32(k,true)
const reserve=g=>flight(g)[12]
function cold(b){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,b)
  assert.ok(save(g).equals(b),'Continue changed the saved command or state')
  return g
}
function choices(g){g.frame(0);return actionIds(g)}
function press(g,id){
  assert.ok(choices(g).includes(id),'missing '+id+' at '+now(g))
  g.touch_action(g.scene.value,id)
}
function advance(g,n){
  const e=now(g)
  for(let i=0;i<n;i++)g.update(0)
  assert.equal(now(g),e+n)
}
function denied(g){
  assert.ok(!choices(g).includes(1215))
  const b=save(g)
  g.touch_action(49,1215)
  assert.ok(save(g).equals(b),'accepted stale capture')
}
function radio(g,age,status){
  const stamp=new DataView(g.memory.buffer).getBigUint64(7104008,true)
  assert.equal(now(g)-Number(stamp),age)
  assert.equal(g.system_radio(4,0,word(g,7104004)&31,stamp,g.timeline_now()),status)
}

let g=cold(start)
const repairs=word(g,7103836)
function intact(g){
  assert.deepEqual([word(g,7103592),word(g,7103836)],[1,repairs])
  for(const k of [0,100,140])assert.equal(word(g,k),start.readUInt32LE(k))
}
intact(g)
assert.deepEqual([now(g),tick(g),stage(g),word(g,44),g.life_crew()],[401738,329738,11,3,1])
// Use the two actual rotating accelerations, whose magnitudes are invariant.
const burns=[start.length-100,start.length-68].map(p=>({
  on:start.readUInt32LE(p),off:start.readUInt32LE(p+4),
  rate:Math.hypot(...[8,16,24].map(i=>start.readDoubleLE(p+i)))
}))
const end=burns[1].off
assert.equal(end,594857)
let expected=reserve(g),speed=true,batches=0
while(tick(g)<end){
  const before=tick(g),burn=burns.find(b=>before>=b.on&&before<b.off)
  if(speed&&!burn){
    if(choices(g).includes(1180))for(let i=0;i<4;i++)press(g,1180)
    speed=false
  }
  g.update(0)
  const n=tick(g)-before
  assert.ok(n>=1&&n<=(burn?1:128))
  assert.equal(now(g),72000+tick(g))
  if(n===128)batches++
  if(burn)expected-=burn.rate/60
  if(n<128&&!burn || burn&&tick(g)===burn.off)speed=true
  if(burns.some(b=>tick(g)===b.on || tick(g)===b.off)){
    assert.ok(Math.abs(reserve(g)-expected)<1e-8)
    g=cold(save(g))
  }
}
assert.ok(batches>0)
assert.deepEqual([stage(g),now(g),g.life_fault(),g.life_seconds()],[12,666857,4,0])
intact(g)
const approach=save(g),mouth=reserve(g)
advance(g,3510)
const early=save(g)
advance(g,1)
press(g,1214)
advance(g,89)
radio(g,89,1)
g=cold(save(g))
advance(g,1)
radio(g,90,2)
advance(g,7289-90)
radio(g,7289,2)
assert.deepEqual([stage(g),now(g)],[13,677657])
assert.ok(reserve(g)>0&&reserve(g)<mouth)
const last=save(g)
assert.ok(choices(g).includes(1215))

// Same physical endpoint without a request or with an expired grant.
for(const b of [approach,early]){
  const other=cold(b)
  if(b===early)press(other,1214)
  advance(other,677657-now(other))
  if(b===early)radio(other,7290,3)
  assert.equal(stage(other),12)
  assert.deepEqual(flight(other),flight(g))
  denied(cold(save(other)))
}
function secure(bytes,e){
  const a=cold(bytes)
  intact(a)
  assert.deepEqual([a.life_seconds(),a.life_fault(),word(a,44)],[0,4,3])
  press(a,1215)
  assert.deepEqual([stage(a),a.scene.value,word(a,44),now(a),a.life_seconds(),a.life_fault()],[0,1,2,e,180,0])
  intact(a)
  const receipt=save(a)
  a.touch_action(49,1215)
  assert.ok(save(a).equals(receipt))
  const b=cold(receipt)
  assert.equal(now(b),e)
  intact(b)
  press(b,1120)
  b.update(0)
  assert.deepEqual([now(b),b.life_fault(),word(b,7103592),word(b,7103836)],[e+1,2,1,repairs])
  return hash(receipt)
}
const firstReceipt=secure(last,677657)
g=cold(last)
advance(g,1)
radio(g,7290,3)
assert.equal(stage(g),12)
denied(g)
g=cold(save(g))
press(g,1214)
advance(g,89)
radio(g,89,1)
denied(g)
g=cold(save(g))
advance(g,1)
radio(g,90,2)
assert.equal(stage(g),13)
const renewed=secure(save(g),677748)
console.log('PASS maximum Mill return',{batches,mouth,firstReceipt,renewed})
