// Tern observatory. Simulate a Veil arrival and exercise the shipping adapter.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const mod = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const instance = new WebAssembly.Instance(mod).exports
  instance.init(1)
  instance.frontier_init()
  return instance
}
let g = fresh()
const mem = () => new DataView(g.memory.buffer)
const put = (address,n) => mem().setUint32(address,n,true)
const word = offset => mem().getUint32(7168+offset,true)
const state = () => new Uint8Array(g.memory.buffer,7168,512).slice()
const snapshot = () => new Uint8Array(g.memory.buffer,0,8192).slice()
const restore = data => {
  g = fresh()
  new Uint8Array(g.memory.buffer).set(data)
}
const check = stage => {
  assert.equal(g.relic_stage(),stage)
  assert.equal(g.relic_valid(7168,g.year()),1)
  const copy = state()
  new Uint8Array(g.memory.buffer,20000,512).set(copy)
  assert.equal(g.relic_valid(20000,g.year()),1)
  g.relic_draw(2480)
  assert.deepEqual(state(),copy)
}
const refuse = id => {
  const before = state(), funds = g.funds()
  g.relic_act(id)
  assert.deepEqual(state(),before)
  assert.equal(g.funds(),funds)
}
const warning = (id,text) => {
  refuse(id)
  g.hd.value=1
  g.runsDrawn.value=0
  check(g.relic_stage())
  const lines=Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return Buffer.from(g.memory.buffer,p+16,mem().getUint8(p+14)).toString()
  })
  assert.ok(lines.some(line=>line.startsWith(text)),text)
  g.hd.value=0
}
const act = (id,stage) => {g.relic_act(id);check(stage)}
const reject = (offset,bad) => {
  const was = word(offset)
  put(7168+offset,bad)
  assert.equal(g.relic_valid(7168,g.year()),0)
  put(7168+offset,was)
}
const sample = (system,distance) => {
  put(4096,system)
  put(44,1)
  mem().setFloat64(64,distance,true)
  g.relic_tick()
}
const rom = 0x54672310
for (const [phase,code] of [0,1,3,2,6,7,5,4].entries()) {
  assert.equal(g.relic_phase(rom,1,code,6),phase)
  assert.equal(g.relic_phase(rom,1,code,2),Math.min(4,phase))
}
for (const args of [[0,1,4,6],[rom,0,4,6],[rom,1,8,2],[rom,1,-1,6],[rom,1,0,4]]) {
  assert.equal(g.relic_phase(...args),-1)
}
check(0)
reject(44,rom)
reject(508,1)
g.advance(2)
sample(3,3500)
sample(2,3499)
check(0)
sample(2,3500)
check(1)
refuse(461)
put(44,2)
warning(460,'NO RADIO PORT')
refuse(463)
act(461,2)
warning(462,'CALIBRATION FAILED')
act(463,3)
assert.equal(word(44),rom)
assert.equal(word(48),rom)
reject(4,4)
reject(48,rom+1)
put(4096,0)
refuse(464)
put(4096,2)
const start = snapshot()
put(3208,-g.funds())
warning(465,'RETURN WITH 1 CR')

for (const kg of [2,6]) {
  restore(start)
  const funds = g.funds()
  act(kg === 2 ? 464 : 465,4)
  assert.equal(word(52),kg)
  reject(52,3)
  assert.equal(g.funds(),funds-1)
  refuse(464)
  warning(466,'OVERLOAD')
  warning(467,'OVERHEAT')
  act(468,5)
  assert.equal(g.funds(),funds+(kg === 2 ? 1 : 3))
  refuse(468)
  const powered = snapshot()
  g.advance(10)
  check(5)
  assert.equal(word(56),8) // Years 2 through 7, three windows.
  const final = state()
  restore(powered)
  for (let i = 0; i < 10; i++) {
    g.advance(1)
    if (i===2) restore(snapshot())
    check(5)
  }
  assert.deepEqual(state(),final)
  restore(powered)
  g.advance(2)
  act(469,6)
  g.advance(3)
  assert.equal(word(56),6) // One spare was already fitted before isolation.
  act(470,7)
  restore(powered)
  act(469,6)
  refuse(469)
  for (let i=0; i<(10-kg)/2; i++) {
    refuse(470)
    g.advance(3)
    restore(snapshot())
    assert.equal(word(56),g.year()-1)
    act(470,7+i)
    assert.equal(word(44),rom)
    assert.equal(word(48),rom)
    assert.equal(word(56),g.year()+1)
  }
  reject(28,word(24)+1)
  reject(60,8)
  reject(56,0)
  g.advance(200)
  refuse(470)
  check(kg === 2 ? 10 : 8)
  if (kg===2) reject(52,6)
}
console.log('PASS Tern optical calibration, budgets, dated readings, supply isolation, finite repairs and offline copy')
