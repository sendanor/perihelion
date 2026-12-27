// Exercise the shared mine and account with no workshop UI shortcuts.
// Isolate each physical observation by setting the flight test rig at a buoy.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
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
  put(104,0)
  act(152)
  assert.equal(g.sensor(),1)
  const balance = g.funds()
  tick(1,2599)
  assert.equal(g.funds(),balance)
  tick(1,2600)
  resume()
  tick(1,2700)
  assert.equal(g.funds(),balance+2)
  assert.equal(word(108),9000)
  assert.equal(word(104),500)
  tick(3,2600)
  assert.equal(g.funds(),balance+4)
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
