// The same Kestrel berth, both cultural hulls and both encounter orders.
// Keep the full v6 save including the ship and adjacent records.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {actionIds} from './game-io.mjs'
import { excursionOffset, reseal } from './save-envelope.mjs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const base = 7101792
const view = () => new DataView(g.memory.buffer)
const word = p => view().getUint32(p,true)
const put = (p,v) => view().setUint32(p,v,true)
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const key = k => { g.frame(1000); g.key(k) }
const steps = n => { while(n-- > 0) g.update(0) }
const valid = () => assert.equal(g.guild_valid(base,g.year()),1)
function resume(s = save()) {
  g = fresh()
  new Uint8Array(g.memory.buffer,5440000,s.length).set(s)
  assert.equal(g.unpack(s.length),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),s)
  valid()
}
function bad(offset,value) {
  const prior = word(base + offset)
  put(base + offset,value)
  assert.equal(g.guild_valid(base,g.year()),0,'invalid guild field at '+offset)
  put(base + offset,prior)
  valid()
}
function rejectReceipt(sold,offset,year,reason) {
  const active = save(), copy = sold.slice()
  assert.equal(copy[28],6)
  new DataView(copy.buffer).setUint32(excursionOffset(copy)+1792+offset,year,true)
  reseal(copy)
  new Uint8Array(g.memory.buffer,5440000,copy.length).set(copy)
  assert.equal(g.unpack(copy.length),0,reason)
  assert.deepEqual(save(),active)
}
function act(id,delta=0) {
  const before = g.funds()
  g.guild_act(id)
  valid()
  assert.equal(g.funds(),before+delta,'funds after '+id)
  const s = save()
  g.frame(1000)
  g.guild_draw(2000)
  assert.deepEqual(save(),s)
}
function refuse(id) {
  const s = save()
  act(id)
  assert.deepEqual(save(),s,'reject '+id)
}
function launch() {
  const berth=word(44),before=save(),cash=g.funds(),tick=word(0)
  const pose=()=>[64,72,148,80,88,156].map(p=>new DataView(g.memory.buffer).getFloat64(p,true))
  const parked=pose()
  assert.ok(berth===0||berth===2)
  key(1)
  key(4)
  g.frame(1000)
  assert.equal(actionIds(g)[g.actionFocus.value],berth===2?53:60)
  key(1)
  g.frame(1000)
  // Both ordinary corridor directions now require a fresh deliberate Undock.
  assert.equal(g.scene.value,10)
  assert.deepEqual(actionIds(g),[64,84])
  assert.equal(g.actionFocus.value,0)
  assert.equal(word(44),berth)
  assert.deepEqual(save(),before,'route preview changed the berth or career')
  key(4)
  key(1)
  assert.equal(g.scene.value,1)
  assert.ok(word(44)&1)
  assert.equal(word(44),berth===2?3:1)
  assert.deepEqual(pose(),parked,'Undock moved the ship instantly')
  assert.equal(word(0),tick)
  assert.equal(g.funds(),cash,'departure paid freight before arrival')
  key(7)
}
function arrive(port) {
  for (let i=0; i<8000 && word(44)!==port; i++) steps(1)
  assert.equal(word(44),port)
}
g.boot(0)
for (let i=0; i<4; i++) key(1)
key(7)
arrive(2)
key(1)
steps(180)
key(19)
g.frame(1000)
for (let p=10000;p<10640;p+=20) if(word(p+16)===108) {
  const x = word(p)+4, y = word(p+4)+4
  g.pointer(x,y,1)
  g.pointer(x,y,2)
  break
}
assert.equal(g.scene.value,23)
for (const id of [110,114,115,115]) g.quarry_act(id)
assert.ok(g.funds() >= 4)
const start = save()
assert.equal(start[28],5)
assert.equal(g.guild_access(),6)
refuse(847)
for (const offset of [8,12,16,20,24,28,32,252]) bad(offset,1)
bad(0,8)
bad(4,2)
// Independently select all eight deputies. A standard Rook seat fits
// humans. Auri need the same sleeve whatever their culture or work.
for (let pilot=0; pilot<8; pilot++) {
  resume(start)
  for (let bit=0; bit<3; bit++) if (pilot & (1<<bit)) act(840+bit)
  assert.equal(word(base),pilot)
  act(843,-2)
  if (pilot & 1) {
    refuse(847)
    act(845,-1)
  } else refuse(845)
  act(847)
  resume()
  bad(12,0)
  if (pilot & 1) bad(4,0)
  // Place the sensor exactly at the range limit. Only the last reading
  // has both power and thermal clearance in the right corridor.
  put(44,3)
  const power = pilot & 4 ? 200 : 400
  const credits = g.funds()
  for (const [x,heat,energy,system] of [
    [3121,9800,power,0], [3120,9801,power,0],
    [3120,9800,power-1,0], [3120,9800,power,1], [3120,9800,power,0]
  ]) {
    view().setFloat64(64,x,true)
    view().setFloat64(72,140,true)
    view().setFloat64(148,-60,true)
    put(104,heat)
    put(108,energy)
    put(4096,system)
    assert.equal(word(base+8),2)
    assert.equal(g.funds(),credits)
    g.guild_tick()
  }
  g.guild_tick()
  assert.equal(word(base+8),4)
  assert.equal(word(104),10000)
  assert.equal(word(108),0)
  assert.equal(g.funds(),credits+2)
}
const times = []
for (const hull of [1,2]) {
  resume(start)
  act(842+hull,-2*hull)
  assert.equal(g.refit_thrust(),6000)
  assert.equal(g.refit_mass(),hull===1 ? 900 : 780)
  if (hull===1) {
    act(840)
    refuse(847)
    act(845,-1)
    refuse(845)
  } else {
    refuse(846)
    act(840)
    act(841)
    act(842)
  }
  assert.equal(word(base),hull===1 ? 1 : 7)
  const ready = save()
  assert.equal(ready[28],6)
  const costs = []
  for (const order of [846,847]) {
    resume(ready)
    act(order)
    refuse(840)
    refuse(850)
    const fee = g.funds()
    launch()
    steps(400)
    resume()
    const before = word(0)
    while (word(base+8)<3 && word(0)-before<3500) steps(1)
    assert.equal(word(base+8),order-843)
    assert.equal(g.funds(),fee+(order===847 ? 2 : 0))
    costs.push([word(104),word(108)])
    resume()
    arrive(0)
    times.push(word(0)-before+400)
    resume()
    if (order===846) {
      refuse(850)
      act(848)
      assert.equal(word(base+8),0)
    }
  }
  assert.equal(costs[1][0]-costs[0][0],200)
  assert.equal(costs[0][1]-costs[1][1],hull===1 ? 400 : 200)
  const offer = save()
  act(849)
  resume()
  assert.equal(g.guild_access(),6)
  for(const id of [848,850,851,852,853]) refuse(id)
  resume(offer)
  act(851)
  assert.equal(g.guild_access(),3)
  refuse(853)
  refuse(851)
  act(852,-1)
  refuse(852)
  const contested = save()
  // The Foundry refuses an unpaid title even at its own berth.
  resume()
  launch()
  arrive(2)
  refuse(854)
  resume(contested)
  g.advance(2)
  act(853,3)
  bad(24,2)
  bad(16,3)
  bad(20,0)
  resume()
  refuse(853)
  // A year-2 receipt survives expiry in year 3. Both corrupted dates below
  // are within the save's year, so a future-date check alone cannot reject them.
  g.advance(1)
  resume()
  assert.deepEqual([word(base+16),word(base+28),g.year(),g.guild_access()],[0,2,3,1])
  const sold = save()
  resume(contested)
  g.advance(3)
  assert.equal(g.guild_access(),1)
  assert.equal(word(base+24),0)
  rejectReceipt(sold,16,3,'sale before the deed')
  rejectReceipt(sold,28,3,'sale on expiry')
  refuse(853)
  resume()
  resume(offer)
  viaPurchase(hull)
}
function viaPurchase(hull) {
  act(850,hull===1 ? -3 : -2)
  assert.equal(g.guild_access(),7)
  refuse(850)
  refuse(851)
  refuse(853)
  act(852)
  refuse(854)
  resume()
  launch()
  arrive(2)
  resume()
  refuse(853)
  act(854,6)
  resume()
  refuse(854)
  assert.equal(word(base+24),2)
}
assert.equal(times[0],times[1])
assert.equal(times[2],times[3])
assert.ok(times[2]<times[0])
console.log('PASS Bell, quiet and hailed returns, Rook and Kite ticks',times,'crew, contested rights, expiry and v6 receipts')
