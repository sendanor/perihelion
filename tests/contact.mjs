// Pell contact. Simulate repeated visits, silence and ownership at a berth.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync('dist/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
let g = fresh()
const mem = () => new DataView(g.memory.buffer)
const put = (address,n) => mem().setUint32(address,n,true)
const word = address => mem().getUint32(address,true)
const state = () => new Uint8Array(g.memory.buffer,5632,512).slice()
const check = stage => {
  assert.equal(g.pell_stage(),stage)
  assert.equal(g.contact_valid(5632,g.year()),1)
}
const refuse = id => {
  const before = state(), funds = g.funds()
  g.contact_act(id)
  assert.deepEqual(state(),before)
  assert.equal(g.funds(),funds)
}
const accept = (id,stage) => {g.contact_act(id);check(stage)}
const sample = (system,distance) => {
  put(4096,system)
  put(44,1)
  mem().setFloat64(64,distance,true)
  g.contact_tick()
  put(44,2)
}
const reload = () => {
  const copy = new Uint8Array(g.memory.buffer,0,8192).slice()
  g = fresh()
  new Uint8Array(g.memory.buffer).set(copy)
}
const reject = (offset,bad) => {
  const old = word(5632+offset)
  put(5632+offset,bad)
  assert.equal(g.contact_valid(5632,g.year()),0)
  put(5632+offset,old)
}
check(0)
refuse(362)
sample(2,1800)
sample(1,1799)
check(0)
sample(1,1800)
check(1)
accept(360,2)
refuse(361)
sample(1,2450)
check(2)
reload()
g.advance(2)
sample(3,1800)
check(2)
sample(1,1800)
check(3)
refuse(362)
reject(12,1) // No instant reply.
accept(361,4)
refuse(366)
accept(362,5)
for (const id of [363,364,365]) refuse(id)
accept(366,6)
refuse(366)
refuse(367)
accept(368,7)
const start = new Uint8Array(g.memory.buffer,0,8192).slice()
for(const rate of [0,1,2]) {
  g=fresh()
  new Uint8Array(g.memory.buffer).set(start)
  const cash = g.funds()
  accept(369+rate,8)
  assert.equal(g.funds(),cash-rate)
  refuse(371)
  put(4096,0)
  g.advance(2)
  check(8)
  assert.equal(word(5680),2+2*rate)
  assert.equal(word(5684),6300)
  reload()
  sample(1,1800)
  check(9)
  reject(44,3)
  reject(48,100)
  reject(52,7000)
  reject(508,1)
  refuse(363)
  put(4096,0)
  refuse(372)
  put(4096,1)
  accept(372,10)
  refuse(372)
  assert.equal(g.funds(),cash-rate+3)
  g.advance(4)
  check(10)
  assert.equal(word(5680),rate===2?6:0)
  const before = state()
  g.contact_draw(1200)
  assert.deepEqual(state(),before)
}
assert.equal(g.pell_food(100),2000)
assert.equal(g.pell_food(40),800)
assert.equal(g.pell_stores(11),0)
console.log('PASS Pell delayed reference, berth, refusal, repair reserve, growing cartridges, vent telemetry and one-use consent')

