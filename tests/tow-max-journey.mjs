// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Fill every optional layer through ordinary play. Keep the synthetic
// maximum separate so the browser can exercise the actual accepted quote.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
import {stage,flight} from './lander-state.mjs'
import {dispatchTow} from './tow-plan.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const record=g=>Buffer.from(snapshot(g))
const hash=b=>createHash('sha256').update(b).digest('hex')
function cold(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  assert.ok(record(g).equals(bytes),'Continue changed the active record')
  return g
}
function press(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable action '+id+' at '+g.timeline_now())
    g.touch_action(g.scene.value,id)
  }
}
function tick(g,n,m=0){
  for(let i=0;i<n;i++)g.update(m)
}

// Two workshops and ten journal entries. Take Mist's 655 units, close
// the channel, request admission and return to the same Mill berth.
const mill=cold(readFileSync('build/camp-port.sav'))
mill.key(11)
press(mill,22,24,1,1120)
tick(mill,120,4)
tick(mill,230)
mill.key(22);mill.key(22);mill.key(7)
tick(mill,867)
mill.key(22);mill.key(22)
assert.equal(mill.dock_ready(),1)
press(mill,1139,1141,1142)
tick(mill,620)
press(mill,1139,1144)
tick(mill,180)
press(mill,1139,1143)
const home=cold(record(mill))
press(home,15,1126)
tick(home,90)
assert.equal(home.berth_status(),2)
press(home,15)
const berth=record(home)
assert.deepEqual([berth.length,berth.readUInt32LE(0),berth.readUInt32LE(44)],[10716,6658,2])

// A cold dock is not permission to migrate. Fly to Haven and consent
// only after a new lawful arrival.
const haven=cold(berth)
assert.equal(haven.sync_ready(),0)
press(haven,15,53,84)
haven.key(7)
tick(haven,4109)
assert.equal(haven.sync_ready(),1)
haven.request()
haven.suspend()
haven.request()
haven.storage(1)
press(haven,1210,1212)
assert.equal(haven.request(),6)
assert.equal(haven.timeline_prepare(456n),10752)
haven.timeline_commit(456n)
assert.equal(haven.timeline_now(),0n)

// Free Pin as in the low-reserve far call. Release the filed approach
// one tick before contact so the hull leaks and v8 air debt is active.
const ship=cold(record(haven))
press(ship,99,101,930,1200)
for(let i=0;i<4;i++)ship.key(27)
ship.pointer(90,170,1)
ship.pointer(90,170,2)
press(ship,1201)
tick(ship,311309)
assert.equal(stage(ship),1)
press(ship,1131,1136,1137)
tick(ship,1)
assert.deepEqual([stage(ship),ship.life_fault()],[3,2])
press(ship,936)
tick(ship,2980)
assert.equal(stage(ship),4)
press(ship,998)
tick(ship,1047)
assert.equal(ship.timeline_now(),315337n)
const before=record(ship)
assert.equal(before.length,10820)
const pilot=cold(before)
const accepted=dispatchTow(pilot,3)
const payload=accepted.subarray(before.length)
assert.deepEqual([accepted.length,accepted[28],payload.length],[11124,11,304])
assert.deepEqual([payload.readBigInt64LE(0),payload[14],payload[28],payload[30]],[315427n,3,1,4])
assert.equal(payload.readDoubleLE(32),800)
assert.deepEqual([9656,9684].map(p=>accepted.readUInt32LE(p)),[655,4118])
assert.deepEqual([9676,9688,10720,10812,11116].map(p=>accepted.readUInt32LE(p)),[6,7,8,9,10])
const loaded=cold(accepted)
assert.deepEqual([loaded.scene.value,loaded.timeline_now(),loaded.life_fault()],[49,315427n,2])
tick(loaded,1)
tick(pilot,1)
assert.ok(record(loaded).equals(record(pilot)),'first tow step diverged on restore')
const free=cold(before)
tick(free,91)
assert.deepEqual(flight(loaded),flight(free),'dispatch changed the pilot before contact')
if(process.argv.includes('--fixtures'))writeFileSync('build/tow-max-real.sav',accepted)
console.log('PASS full Mill campaign, Haven migration, damaged far dispatch, cold',accepted.length,hash(accepted))
