// Wisp spectroscopy and Kio's charter. Use the same instrument history
// after a cold start and test all four outcomes of the return contract.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync('dist/game.wasm'))
const fresh = () => {
  const pilot = new WebAssembly.Instance(module).exports
  pilot.init(1)
  pilot.frontier_init()
  return pilot
}
let g = fresh()
const words = () => new Uint32Array(g.memory.buffer,5120,128)
const save = () => new Uint8Array(g.memory.buffer,0,5632).slice()
const restore = data => {
  g = fresh()
  new Uint8Array(g.memory.buffer).set(data)
  assert.equal(g.crew_valid(5120,g.year()),1)
}
// TODO: Render the handover and all four skiff outcomes. Check the offered
// actions, including the year 997 cutoff, and verify that drawing preserves the crew.
const act = id => {
  g.crew_act(id)
  assert.equal(g.crew_valid(5120,g.year()),1,'action '+id)
}
const reject = id => {
  const old = save()
  act(id)
  assert.deepEqual(save(),old)
}
const fly = (id, x) => {
  const v = new DataView(g.memory.buffer)
  v.setUint32(4096,id,true)
  v.setUint32(44,1,true)
  v.setFloat64(64,x,true)
  g.crew_tick()
  v.setUint32(44,2,true)
  assert.equal(g.crew_valid(5120,g.year()),1)
}

reject(334)
act(330)
assert.equal(g.funds(),1)
reject(330)
reject(331)
reject(342)
g.advance(2)
fly(2,1000)
fly(3,4000)
assert.equal(words()[4],0)
assert.equal(words()[5],0)
fly(3,1000)
assert.equal(words()[4],3)
reject(332)
reject(334)
restore(save())
fly(3,4000)
assert.equal(words()[5],3)
act(334)
assert.equal(g.funds(),5)
reject(334)
reject(333)
reject(336)
g.advance(17)
act(342)
const charter = save()
g.advance(1)
act(335)
act(336)
assert.equal(words()[3],21,'consenting specialist leads after twenty years')
reject(337)
assert.deepEqual(save().slice(3264,3584),charter.slice(3264,3584),'ship and facility retained')
g.advance(2)
assert.equal(g.funds(),8)
restore(charter)
g.advance(1)
act(335)
act(339)
reject(336)
act(337)
assert.equal(words()[2],21)
g.advance(2)
assert.equal(g.funds(),8,'surviving obligation')
assert.equal(words()[3],0)

g=fresh()
act(331)
g.advance(2)
fly(3,1200)
fly(3,4400)
assert.equal(words()[5],0,'solo needs to swap instruments')
act(332)
restore(save())
g.advance(2)
fly(3,4450)
act(333)
assert.equal(g.funds(),2)
assert.equal(words()[5],5)
reject(334)
reject(337)

for (const [cap,recall,outcome,balance] of [[1,-1,1,2],[2,0,2,2],[2,1,3,0],[2,-1,4,5]]) {
  g = fresh()
  reject(340)
  act(340+cap)
  reject(341)
  assert.equal(g.funds(),2-cap)
  if (recall===0) act(343)
  g.advance(1)
  if (recall===1) act(343)
  const pending = save()
  g.advance(1)
  reject(343)
  assert.equal(words()[11],0,'no receipt yet')
  assert.equal(g.funds(),2-cap)
  restore(save())
  g.advance(1)
  assert.equal(words()[11],outcome)
  assert.equal(g.funds(),balance)
  g.advance(1)
  assert.equal(g.funds(),balance)
  const end = save().slice(5120)
  restore(pending)
  g.advance(3)
  assert.deepEqual(save().slice(5120),end)
  assert.equal(g.funds(),balance)
}
for (const [k,v] of [[0,2],[3,12],[4,1],[5,1],[7,1],[8,3],[9,9],[10,4],[11,2],[127,1]]) {
  const old = words()[k]
  words()[k] = v
  assert.equal(g.crew_valid(5120,g.year()),0,'corrupt crew word '+k)
  words()[k] = old
}
console.log('PASS Wisp crew, solo alternative, command succession and delayed recall contracts')
