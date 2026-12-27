// Isolate buoy and resource limits in the flight rig, then exercise the
// constructed workshop through a complete career with ordinary controls.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { actionIds, continueSave, snapshot } from './game-io.mjs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = (dated = false) => {
  const g = new WebAssembly.Instance(module).exports
  if (dated) {
    g.boot(0)
    g.timeline_seed(456n)
    for (const id of [2,50]) {
      g.frame(0)
      g.touch_action(g.scene.value,id)
    }
    assert.equal(g.timeline_now(),0n)
  } else g.init(1)
  g.frontier_init()
  return g
}
let g
const view = () => new DataView(g.memory.buffer)
const word = p => view().getUint32(p,true)
const put = (p,v) => view().setUint32(p,v,true)
const check = () => assert.equal(g.foundry_valid(3392,0),1,'invalid lab state')
const records = () => new Uint8Array(g.memory.buffer,3200,896)
const panel = () => {
  const scene = g.scene.value, before = records().slice()
  for (const t of [10,11]) {
    g.scene.value = 18
    try { g.frame(t) } finally { g.scene.value = scene }
    assert.deepEqual(records(),before,'drawing foundry panel at '+t)
  }
}
const act = id => {
  panel()
  g.foundry_act(id)
  check()
  panel()
}
const hold = () => new Uint8Array(g.memory.buffer,0,3840).slice()
const resume = () => {
  const bytes = hold()
  g = fresh()
  new Uint8Array(g.memory.buffer).set(bytes)
  check()
}
const reject = id => {
  const bytes = hold()
  act(id)
  assert.deepEqual(hold(),bytes)
}
const tick = (port,x,count=1) => {
  put(44,port)
  view().setFloat64(64,x,true)
  panel()
  while (count--) { put(0,word(0)+1); g.foundry_tick() }
  put(44,2)
  check()
  panel()
}
const supply = (dated = false) => {
  g = fresh(dated)
  for (const id of [110,114,115,115,115]) g.quarry_act(id)
  assert.equal(g.ore(),36)
}

g = fresh()
reject(141) // Too little cash
reject(142) // No ore
reject(144) // Withdrawal
act(140)
act(149)
assert.equal(g.forge_stock(),2)
resume()
reject(149)
reject(147) // Market hold leaves too little for team
act(150)
reject(150)
assert.equal(g.funds(),2)
act(147)
reject(146)
act(148)
assert.equal(g.funds(),2)
act(147)
tick(1,1300)
assert.equal(word(3400),3)
act(148)
assert.equal(g.funds(),1,'first sample already paid')
reject(148)

supply()
act(142)
assert.equal(g.ore(),32)
act(146)
tick(1,1300)
assert.equal(word(3404),1)
assert.equal(word(3400),0)
reject(146)
reject(151)

supply()
act(144)
assert.equal(word(3436),1)
reject(147)
reject(144)
act(145)
resume()
reject(145)
act(147)

supply()
act(140)
act(149)
act(141)
assert.equal(g.forge_stock(),2,'order survives transfer')
assert.equal(word(3392),2)
reject(141)
act(150)

for (const way of [140,143]) {
  supply()
  act(way)
  const cash = g.funds()
  act(147)
  assert.equal(g.funds(),cash-(way===140 ? 2 : 1))
  reject(147)
  tick(3,4301)
  assert.equal(word(3400),2)
  tick(3,4300)
  resume()
  reject(151)
  view().setFloat64(72,301,true)
  tick(3,1700)
  assert.equal(word(3400),3,"outside the beam")
  view().setFloat64(72,0,true)
  tick(3,1700)
  assert.equal(word(3400),4)
  reject(151)
  act(149)
  act(151)
  reject(151)
  reject(150)
  assert.deepEqual([g.forge_units(),g.forge_coils()],[0,5])
  tick(1,999,599)
  assert.deepEqual([g.forge_units(),g.forge_coils()],[1,3])
  resume()
  reject(152)
  tick(1,999)
  assert.deepEqual([g.forge_units(),g.forge_coils(),g.forge_stock()],[2,1,2])
  put(108,999)
  reject(152)
  put(108,10000)
  put(104,9501)
  reject(152)
  // Fitting checks headroom. Only a successful ping spends 10 power
  // and adds 5 heat (hundredths in the flight record).
  put(108,1000)
  put(104,9500)
  act(152)
  assert.equal(g.sensor(),1)
  const balance = g.funds()
  const pulse = () => [word(108),word(104),word(3428),g.funds()]
  assert.deepEqual(pulse(),[1000,9500,0,balance])
  for (const [power,heat] of [[999,9500],[1000,9501]]) {
    put(108,power)
    put(104,heat)
    tick(1,2600)
    assert.deepEqual(pulse(),[power,heat,0,balance],'unpowered or overheated ping')
  }
  put(108,1000)
  put(104,9500)
  tick(1,2599)
  assert.equal(g.funds(),balance)
  tick(1,2600)
  assert.deepEqual(pulse(),[0,10000,1,balance+2])
  put(108,10000)
  put(104,0)
  resume()
  tick(1,2700)
  assert.deepEqual(pulse(),[10000,0,1,balance+2],'no repeat after recharge')
  tick(3,2600)
  assert.deepEqual(pulse(),[9000,500,2,balance+4])
  for(const [p,value] of [[3392,7],[3400,8],[3416,0],[3420,600],[3432,0],[3444,1],[3448,21],[3452,24],[3456,1]]) {
    const saved = word(p)
    put(p,value)
    assert.equal(g.foundry_valid(3392,0),0)
    put(p,saved)
  }
}
g = fresh()
g.quarry_act(111)
assert.equal(g.quarry_access(1),0)
reject(140)
assert.equal(word(3392),0)
console.log('PASS charter, rival takeover, lease, reservations, echo trials, assembly and telemetry')

// The two lab trials use fixed distances from Kestrel. The fitted
// instrument instead follows the midpoint on alternating freight legs.
supply(true)
put(0,50000)
assert.ok(g.lane_span()>7300)
act(140)
act(147)
function separation() {
  const e = g.timeline_now() + 1n // tick() advances before sampling.
  const delta = i => g.system_body(4,e,i)-g.system_body(3,e,i)
  return Math.hypot(delta(0),delta(1))
}
for (const [range,stage] of [[1300,2],[3900,3]]) {
  tick(3,separation()-range+0.25)
  assert.equal(word(3400),stage)
  tick(3,separation()-range-0.25)
  assert.equal(word(3400),stage+1,'trial at '+range+' metres from Kestrel')
}
act(149)
act(151)
tick(1,999,600)
act(152)
const fee = g.funds()
for (const port of [3,1]) {
  const before = g.funds()
  tick(port,2800)
  assert.equal(g.funds(),before,'former midpoint is outside the aperture')
  tick(port,separation()/2-200.25)
  assert.equal(g.funds(),before)
  tick(port,separation()/2-199.75)
  tick(port,separation()/2)
  assert.equal(g.funds(),before+2,'pay only the first matching echo on this leg')
}
assert.equal(g.funds(),fee+4)
console.log('PASS dated lab buoys, fitted compass and two alternating passes')

// Resume through Continue in a fresh instance. All travel below uses
// flight ticks. Neither the ship nor the ledger is edited by the test.
function cold(file = snapshot(g)) {
  g = new WebAssembly.Instance(module).exports
  continueSave(g,file)
  assert.deepEqual(snapshot(g),file,'cold workshop receipt')
}
function choose(...ids) {
  for (const id of ids) {
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'missing offer '+id)
    g.touch_action(g.scene.value,id)
  }
}
function refuse(id) {
  const before = snapshot(g)
  g.foundry_act(id) // Deliberately submit a stale command to the engine.
  assert.deepEqual(snapshot(g),before,'refused workshop command '+id)
}
function launch() {
  g.key(1)
  choose(word(44)===2 ? 53 : 60,84)
  g.key(7)
}
function until(done,label) {
  for (let i=0;i<8000 && !done();i++) g.update(0)
  assert.ok(done(),label)
}
const dock = port => until(()=>word(44)===port,'dock at '+port)
// Tenure, workshop site, research phase, batch, total billed CR.
const lab = () => [word(3392),word(3396),word(3400),word(3416),word(3432)]

g = new WebAssembly.Instance(module).exports
g.boot(0)
for (const key of [1,1,1,1,7]) { g.frame(0); g.key(key) }
dock(2)
g.key(1)
until(()=>word(60)===5,'mill consumed five cells')
g.key(19)
choose(101,111,114,115,115,115) // Mine all 30 ore at Coast.
choose(110,114,111) // Open Orbit too, then select Coast for construction.
assert.deepEqual([g.ore(),g.funds()],[30,5])
g.key(2)
choose(102,143,147)
assert.deepEqual([g.ore(),g.funds()],[22,2],'construction and one blue team')
assert.deepEqual(lab(),[4,1,2,0,3])
refuse(146)
const booked = snapshot(g)

// One market serves both sites. Order 149 has no separate site owner.
// Only the first request can reserve eight plates, even with cash for both.
function order(site,first) {
  assert.equal(word(44),site===1 ? 2 : 0,'Coast from Kestrel, Orbit from Haven')
  g.key(19)
  choose(101,110+site)
  assert.equal(g.site(),site)
  g.key(2)
  choose(102)
  const cash = g.funds()
  assert.ok(cash>=1)
  if (first) {
    assert.equal(g.forge_stock(),10)
    choose(149)
  } else {
    assert.equal(g.forge_stock(),2)
    refuse(149)
  }
  cold()
  assert.deepEqual([word(3416),g.forge_stock(),word(3432),g.funds()],[1,2,4,first ? cash-1 : cash])
}
function contest(kestrelFirst) {
  cold(booked)
  if (kestrelFirst) order(1,true)
  launch()
  until(()=>word(3400)===3,'first buoy')
  const firstTick = word(0)
  assert.deepEqual([word(3408),word(3412),word(3444),word(3448)],[firstTick,0,18,0])
  assert.equal(g.forge_predict(word(3444),4),24,'forecast in ms before confirmation')
  if (!kestrelFirst) {
    assert.deepEqual([word(44),g.forge_stock(),g.funds()],[3,10,2])
    refuse(149) // All ten are available but the ship is airborne.
  }
  dock(0)
  assert.ok(word(3412)>firstTick && word(3412)<=word(0))
  const observations = [firstTick,word(3412),18,24]
  const history = () => [word(3408),word(3412),word(3444),word(3448)]
  assert.deepEqual(history(),observations)
  order(0,!kestrelFirst)
  // The lab is off screen. Compare the entire career, including cargo
  // and dated observations, after one jump and twelve annual steps.
  const held = snapshot(g)
  g.advance(12)
  const jumped = snapshot(g)
  cold(held)
  for (let i=0;i<12;i++) g.advance(1)
  assert.deepEqual(snapshot(g),jumped,'calendar partition')
  cold(jumped)
  assert.deepEqual([g.year(),g.forge_stock(),g.ore(),g.funds()],[12,2,22,4])
  launch()
  dock(2)
  if (kestrelFirst) g.quarry_act(111) // Compare with Coast selected in both files.
  else order(1,false)
  assert.deepEqual(lab(),[4,1,4,1,4])
  assert.deepEqual(history(),observations,'calendar changes cannot rewrite flight ticks')
  return snapshot(g)
}
const kestrelOrder = contest(true)
const havenOrder = contest(false)
assert.deepEqual(kestrelOrder,havenOrder,'Kestrel first versus Haven first')
console.log('PASS one Coast workshop order across both berths and twelve charter years')

cold(kestrelOrder)
g.key(19)
choose(102,151)
refuse(150)
refuse(151)
cold()
launch()
const start = word(0)
for (const [ticks,units,coils] of [[299,0,5],[300,1,3],[599,1,3],[600,2,1]]) {
  until(()=>word(0)===start+ticks,'assembly tick '+ticks)
  cold()
  assert.deepEqual([word(3400),word(3420),g.forge_units(),g.forge_coils(),g.forge_stock(),g.sensor()],
    [ticks===600 ? 6 : 5,ticks%600,units,coils,2,0],'assembly tick '+ticks)
  if (ticks>=599) refuse(152) // An airborne pilot cannot fit even the completed unit.
}
dock(0)
g.key(19)
choose(102,152)
assert.deepEqual(lab(),[4,1,7,2,5])
refuse(152)
cold()
// The compass belongs to the career. Buy and board Petrel at Haven.
const hull = () => word(7103780)
assert.equal(hull(),0)
g.key(19)
choose(106,1010,1040,1041)
assert.equal(hull(),0,'commissioning does not board Petrel')
choose(1042)
cold()
assert.deepEqual([hull(),g.sensor(),g.ore(),g.funds()],[1,1,16,2])
refuse(152)
launch()
const receipt = () => [hull(),word(3424),word(3428),word(3452),g.funds()]
assert.deepEqual(receipt(),[1,0,0,0,2])
const midpointBin = () => Math.floor(view().getFloat64(64,true)-g.lane_span()/2)
until(()=>midpointBin()>=-200 || word(3428)>0,'Petrel approaches from Haven')
assert.ok(word(44)===1 && midpointBin()>=-200 && midpointBin()<=200,'first in-band tick')
assert.deepEqual(receipt(),[1,1,1,21,4])
cold()
g.update(0)
assert.deepEqual(receipt(),[1,1,1,21,4],'no second payment on cold resume')
dock(2)
assert.deepEqual(receipt(),[1,1,1,21,4],'one 2 CR reading after changing ships')
console.log('PASS constructed workshop, cold prototype and flight unit, Petrel compass receipt')
