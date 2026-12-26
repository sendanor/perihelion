// The Chorus Trust hearing uses seconds. The wider council uses charter years.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const base = 7100512
const day = 86400
let g
function reset() {
  g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  g.hd.value = 1
}
const view = () => new DataView(g.memory.buffer)
const at = offset => view().getUint32(base + offset, true)
const put = (address, value) => view().setUint32(address, value, true)
const state = () => new Uint8Array(g.memory.buffer, base, 256).slice()
const valid = () => assert.equal(g.signals_valid(base, g.year()), 1)
const balances = () => [0,4,8].map(i => at(40+i)-at(24+i))
function snapshot() {
  valid()
  return [new Uint8Array(g.memory.buffer, 0, 8192).slice(), state()]
}
function restore([flight, signals] = snapshot()) {
  reset()
  new Uint8Array(g.memory.buffer).set(flight)
  new Uint8Array(g.memory.buffer).set(signals, base)
  valid()
}
function bad(offset, value) {
  const copy = state()
  const staging = base + 4096
  new Uint8Array(g.memory.buffer).set(copy, staging)
  put(staging + offset, value)
  assert.equal(g.signals_valid(staging, g.year()), 0, 'offset ' + offset)
  assert.deepEqual(state(), copy)
}
function act(id, delta = 0) {
  const before = g.funds()
  g.signals_act(id)
  valid()
  assert.equal(g.funds(), before + delta)
}
function refuse(id) {
  const old = snapshot()
  act(id)
  assert.deepEqual(snapshot(), old, 'rejected ' + id)
}
function fly(system, port, x, tick) {
  put(4096, system)
  put(44, port)
  put(0, tick)
  view().setFloat64(64, x, true)
  g.signals_tick()
  valid()
}
// Check the actual inbox, including any text which could leak future replies.
function inbox() {
  const old = state()
  g.runsDrawn.value = 0
  g.signals_draw(1470)
  assert.deepEqual(state(), old)
  return Array.from({length: g.runsDrawn.value}, (_, i) => {
    const p = 5308416 + i * 128
    const n = view().getUint8(p + 14)
    const x = view().getUint32(p, true)
    const y = view().getUint32(p + 4, true)
    assert.ok(x >= 10 && x + n * view().getUint8(p + 13) <= 630)
    assert.ok(y >= 42 && y < 295)
    return Buffer.from(g.memory.buffer, p + 16, n).toString()
  }).join('\n')
}

reset()
valid()
bad(0,2)
bad(4,1)
bad(48,25)
bad(252,1)
refuse(711)
assert.match(inbox(), /ARM RECORDER/)
act(690)
refuse(690)
fly(1,1,2800,1)
fly(0,2,2800,2)
fly(0,3,2901,3)
assert.equal(at(4),0)
fly(0,3,2900,4)
fly(0,3,2800,5)
assert.equal(at(4),4)
refuse(691)
put(44,0)
restore()
bad(8,0)
bad(8,2)
bad(12,1)
bad(24,30)
bad(40,40)
assert.equal(g.chorus_reply(1),4*day+1)
assert.equal(g.chorus_reply(30*day),34*day)
// The hearing advances in whole events. Probe the intervening seconds too.
for (const [seconds, flags] of [[2*day-1,0],[2*day,1],[3*day-1,1],[3*day,3]]) {
  assert.equal(g.chorus_remote(seconds),flags,'remote log at second '+seconds)
}
const origin = snapshot()
for (const [step, seconds] of [0,day,2*day,3*day,4*day,4*day+1,5*day,10*day].entries()) {
  if (step) act(690+step)
  refuse(690+step)
  refuse(700)
  if (step < 7) refuse(699)
  assert.equal(at(12), seconds)
  assert.equal(at(36), step >= 3 ? 3 : step >= 2 ? 1 : 0)
  if (step === 1) bad(36,1) // The site is still unsealed.
  if (step === 2) bad(36,3) // Tala's observation is still in transit.
  assert.deepEqual(balances(), step >= 5 ? [40,35,25] : [0,0,0])
  const text = inbox()
  assert.equal(text.includes('SEALED'), step >= 5)
  assert.equal(text.includes('MY SEAL STANDS'), step >= 6)
  assert.doesNotMatch(text, /LOWER NOTE/)
  restore()
}
assert.match(inbox(), /PERMISSION STILL PENDING/)
bad(16,2)
bad(36,2)
bad(44,60)
const deadline = snapshot()
act(699,1)
restore()
act(698)
refuse(699)
refuse(700)
assert.match(inbox(), /RECORD STAYS PRIVATE/)
assert.equal(at(12),34*day)
assert.deepEqual(balances(),[40,35,25])

restore(deadline)
act(698)
assert.match(inbox(), /LOWER NOTE/)
act(700)
refuse(700)
refuse(699)
refuse(710)
bad(20,0)
bad(16,3)
const dispatch = snapshot()
act(701)
assert.equal(g.year(),1)
assert.deepEqual(balances(),[10,35,25])
assert.doesNotMatch(inbox(), /TUNED|LIT\./)
refuse(701)
restore()
act(704)
assert.equal(g.year(),4)
assert.match(inbox(), /TUNED/)
refuse(711)
act(710)
assert.equal(g.year(),10)
const allSigned = state()
for (const interval of [1,10]) {
  restore(dispatch)
  while (g.year() < 10) {
    g.advance(interval)
    restore()
    const y = g.year()
    assert.deepEqual(balances(),[10, y >= 2 ? 15 : 35, y >= 5 ? 15 : 25])
    const text = inbox()
    assert.equal(text.includes('TUNED'), y >= 4)
    assert.equal(text.includes('THREE SIGNATURES'), y >= 10)
    if (y < 10) refuse(711)
  }
  assert.deepEqual(state(),allSigned)
  bad(24,60)
  bad(28,0)
  bad(32,26)
  act(711,3)
  restore()
  refuse(711)
  refuse(699)
  assert.equal(balances().reduce((a,b) => a+b),40)
}
for (const year of [989,990]) {
  restore(origin)
  g.advance(year)
  assert.equal(at(12),34*day)
  if (year === 989) {
    act(700)
    g.advance(10)
    act(711,3)
  } else {
    assert.match(inbox(), /TOO LATE FOR A TEN-YEAR RUN/)
    refuse(700)
    act(699,1)
  }
}
console.log('PASS Chorus branches, day-10 silence, delayed permission, private filing and three vaults reconciled after ten years')
