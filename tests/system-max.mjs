// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Unedited maximum v10 flight. Departure and requested latch are both Mill.
// Run the long transfer once and branch only through real cold saves.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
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

// This is still the authentic transfer, with the renewed Mill permission.
// A ship inside the angle window can be spinning through it. A saved turn
// must load as a turn, not authorize capture or persist an input hold.
const ready=save(g)
const rates=a=>Array.from(new Float64Array(a.memory.buffer,5451232,3))
for(const key of [1,2,4,8,16,32]){
  const live=cold(ready)
  assert.ok(choices(live).includes(1215))
  for(let i=0;i<4;i++)live.update(key)
  radio(live,94,2)
  assert.deepEqual([now(live),stage(live)],[677752,13])
  assert.ok(Math.hypot(...rates(live))>1)
  const turn=save(live)
  live.touch_action(49,1215) // last drawn action is still visible until redraw
  assert.ok(save(live).equals(turn))
  if(key===1)assert.equal(hash(turn),'7c506c0ee69abfa3ba5a70e14914e6f80c5d63286214c3158d331b596c619068')
  live.hd.value=1
  denied(live)
  assert.ok(textRuns(live).includes('RELEASE TURN TO SETTLE'))
  const released=cold(turn)
  denied(released)
  advance(released,9)
  assert.ok(Math.hypot(...rates(released))>0)
  denied(released)
  advance(released,1)
  assert.deepEqual(rates(released),[0,0,0])
  radio(released,104,2)
  assert.equal(reserve(released),reserve(live))
  secure(save(released),677762)
  // Re-engaging guidance uses the rotating axis at the current epoch.
  press(live,934)
  advance(live,55)
  denied(live)
  advance(live,1)
  assert.deepEqual(rates(live),[0,live.system_axis(live.timeline_now(),4),0])
  radio(live,150,2)
  secure(save(live),677808)
}
console.log('PASS six signed turns, live and restored refusals, manual and guided settling')

// Exhaust the remaining propellant by hand. Radio keeps ageing while
// unpowered, and a valid reply alone still cannot deliver shore services.
const dry=cold(ready)
for(let i=0;i<517;i++)dry.update(128)
assert.equal(now(dry),678265)
assert.equal(reserve(dry),0)
const drifting=cold(save(dry))
drifting.hd.value=1
denied(drifting)
radio(drifting,607,2)
assert.ok(!choices(drifting).includes(934))
assert.ok(textRuns(drifting).includes('CLEARED'))
assert.ok(textRuns(drifting).some(s=>s.includes('DRIVE EMPTY')))
const empty=save(drifting)
drifting.touch_action(49,934)
assert.ok(save(drifting).equals(empty))
drifting.update(1)
dry.update(0)
// Steering changes the nose, so zero commanded thrust has a negative
// Y sign here. Retain the report, including that sign, across cold reads.
const zero=flight(dry)
assert.equal(zero[10],0)
zero[10]=-0
assert.deepEqual(flight(drifting),zero)
cold(save(drifting))
assert.ok(Math.hypot(...rates(drifting))>0)
radio(drifting,608,2)
assert.deepEqual([drifting.life_seconds(),drifting.life_fault(),word(drifting,44)],[0,4,3])
intact(drifting)
console.log('PASS dry approach retains steering and real clearance without service')

// Release at the first approach sample within 100 m. Use the independent
// moving-axis derivative, including angular transport, for every comparison.
function atMill(a){
  const e=a.timeline_now()
  const [x,y,z,v,u,w]=flight(a)
  const [x0,z0,v0,w0]=[0,1,2,3].map(i=>a.system_body(4,e,i))
  const [c,s,o]=[0,1,4].map(i=>a.system_axis(e,i))
  const dx=x-x0,dz=z-z0,dv=v-v0-o*dz,dw=w-w0+o*dx
  return {range:Math.hypot(dx,y,dz),speed:Math.hypot(dv,u,dw),
    along:c*dx+s*dz,closing:c*dv+s*dw}
}
const final=cold(approach)
advance(final,8500)
press(final,1214)
advance(final,675643-now(final))
assert.ok(atMill(final).range>100)
advance(final,1)
assert.ok(atMill(final).range<=100)
press(final,934)
const fuel=reserve(final)
while(atMill(final).range>10&&now(final)<676629)final.update(0)
assert.equal(reserve(final),fuel)
assert.ok(atMill(final).range<=10)
for(const [brake,five,settle,hit,loss] of [
  [0,676629,677332,678174,578],
  [28,676697,677388,681050,205],
  [29,676703,677394,681358,0]
]){
  const coast=cold(save(final))
  for(let i=0;i<brake;i++)coast.update(64)
  advance(coast,five-now(coast)-1)
  assert.ok(atMill(coast).range>5)
  advance(coast,1)
  const {range,speed}=atMill(coast)
  assert.ok(range<=5)
  assert.equal(speed<=2,brake===29)
  assert.equal(stage(coast),brake===29?13:12)
  radio(coast,five-675357,2)
  coast.hd.value=1
  denied(coast)
  if(brake===29)assert.ok(textRuns(coast).includes('MANUAL / AUTO TO MATCH'))
  assert.ok(!textRuns(coast).includes('MATCHING SOCKET / WAIT'))
  const left=reserve(coast)
  assert.ok(Math.abs(left-fuel+brake*8/60)<1e-10)
  const assisted=cold(save(coast))
  press(assisted,934)
  assert.deepEqual(flight(assisted),flight(coast))
  advance(assisted,settle-five-1)
  denied(assisted)
  advance(assisted,1)
  assert.ok(reserve(assisted)<left)
  secure(save(assisted),settle)
  // Without a correction the pilot passes through and hits the backstop.
  // Count the axial crossing, not the distance from the opening centre.
  advance(coast,hit-five-1)
  assert.ok(atMill(coast).along<144&&atMill(coast).closing>0)
  const wall=cold(save(coast))
  advance(coast,1)
  advance(wall,1)
  assert.ok(save(wall).equals(save(coast)))
  assert.ok(Math.abs(atMill(wall).along-144)<1e-8&&atMill(wall).closing<0)
  assert.equal(word(wall,108),10000-loss)
  assert.equal(reserve(wall),left)
  intact(wall)
  const after=cold(save(wall))
  denied(after)
  advance(after,1)
  assert.ok(atMill(after).along<144)
  assert.equal(word(after,108),Math.min(10000,10002-loss))
  console.log('PASS Mill handover',{brake,five,range,speed,settle,hit,loss})
}
