// Long Baseline. Exercise every source and both clocks from one real berth.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const base = 7102048
const view = () => new DataView(g.memory.buffer)
const word = p => view().getUint32(p, true)
const at = offset => word(base + offset)
const valid = () => assert.equal(g.watch_valid(base, g.year()), 1)
const state = () => new Uint8Array(g.memory.buffer, base, 256).slice()
const save = () => new Uint8Array(g.memory.buffer, 5440000, g.pack()).slice()
function restore(bytes = save()) {
  g = fresh()
  new Uint8Array(g.memory.buffer, 5440000, bytes.length).set(bytes)
  assert.equal(bytes[28], 6)
  assert.equal(g.unpack(bytes.length), 1)
  g.boot(1)
  g.frame(100)
  g.key(1)
  assert.deepEqual(save(), bytes)
  valid()
}
function bad(offset, value) {
  const prior = save()
  const bytes = prior.slice()
  const candidate = new DataView(bytes.buffer)
  candidate.setUint32(bytes.length - 4100 + 2048 + offset, value, true)
  let sum = 0x811c9dc5
  for (const byte of bytes.slice(0, -4)) sum = Math.imul(sum ^ byte, 16777619)
  candidate.setUint32(bytes.length - 4, sum, true)
  new Uint8Array(g.memory.buffer, 5440000, bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length), 0, 'invalid offset ' + offset)
  assert.deepEqual(save(), prior)
}
function act(id, delta = 0) {
  const funds = g.funds()
  g.watch_act(id)
  valid()
  assert.equal(g.funds(), funds + delta)
}
function refuse(id) {
  const before = save()
  act(id)
  assert.deepEqual(save(), before)
}
function select(id) {
  new Uint8Array(g.memory.buffer, 10000, 640).fill(0)
  g.frame(0)
  for (let p = 10000; p < 10640; p += 20) if (word(p + 16) === id) {
    const x = word(p) + 2, y = word(p + 4) + 2
    g.pointer(x, y, 1)
    g.pointer(x, y, 2)
    return
  }
  assert.fail('missing action ' + id)
}
// Read text after the real HD compositor queues it, including date fields.
function panel() {
  const before = save()
  g.hd.value = 1
  g.frame(10)
  g.runsDrawn.value = 0
  g.watch_draw(2020)
  const lines = Array.from({length: g.runsDrawn.value}, (_, i) => {
    const p = 5308416 + i * 128
    const n = view().getUint8(p + 14)
    const x = word(p), y = word(p + 4)
    assert.ok(x >= 10 && x + n * view().getUint8(p + 13) <= 630)
    assert.ok(y >= 42 && y < 295)
    return Buffer.from(g.memory.buffer, p + 16, n).toString()
  })
  assert.deepEqual(save(), before)
  return lines.join(' ')
}
function until(predicate) {
  for (let i = 0; i < 7500; i++) {
    if (predicate()) return
    g.update(0)
  }
  assert.fail('flight did not reach ' + predicate)
}

g.boot(0)
for (let i = 0; i < 4; i++) { g.frame(0); g.key(1) }
g.key(7)
until(() => word(44) === 2)
g.key(1)
until(() => word(60) === 5)
g.key(19)
select(108)
// Activate the optional v6 envelope, independently of menu order.
view().setUint32(7104092, 1, true)
const berth = save()
restore(berth)
assert.match(panel(), /STAFFED BASE.*SATELLITE.*SHIP/)
bad(4, 1)
bad(252, 1)
// A poor pilot can still try the ship. A broken observation resets phase.
view().setInt32(3208, -2, true)
refuse(880)
refuse(881)
act(882)
view().setUint32(44, 1, true)
const sample = (tick, x) => {
  view().setUint32(0, tick, true)
  view().setFloat64(64, x, true)
  g.watch_tick()
  valid()
}
sample(23, 2200)
assert.equal(at(4), 0)
sample(24, 2201)
assert.equal(at(12), 1)
sample(25, 3400)
assert.equal(at(4), 0)
sample(26, 2800)
sample(27, 2800)
sample(101, 2800)
assert.equal(at(4), 1)
restore(berth)
g.advance(987)
act(880, -2)
g.advance(1)
assert.equal(g.funds(), 2)
assert.equal(at(0), 0)
refuse(882)
assert.match(panel(), /TOO LATE/)

for (const [site, fee, duration] of [[1, 2, 720], [2, 1, 480], [3, 0, 240]]) {
  restore(berth)
  act(879 + site, -fee)
  for (const id of [880, 881, 882, 884, 885, 886]) refuse(id)
  assert.match(panel(), /RECORDER RESERVED/)
  act(883, fee)
  refuse(883)
  act(879 + site, -fee)
  restore()
  g.key(1)
  select(53) // Kestrel freight to Haven
  g.key(7)
  refuse(883)
  until(() => at(4) === duration - 1)
  assert.equal(at(44), (word(0) - duration + 1) % 24)
  const distance = Math.abs(view().getFloat64(64, true) - 2800)
  assert.ok(distance < [0, Infinity, 1800, 600][site])
  assert.equal(at(8), 0)
  restore()
  g.update(0)
  assert.deepEqual([at(0), at(4), at(8), at(12), at(16)], [site, duration, 1, duration / 24, 24])
  const observation = state()
  until(() => word(44) === 0)
  assert.deepEqual(state(), observation)
  refuse(883)
  bad(44, 24)
  bad(48, 0)
  bad(12, 0)
  bad(16, 23)
  bad(8, 2)
  bad(20, 24)
  const start = save()
  g.advance(12)
  const jumped = state()
  restore(start)
  for (let year = 1; year <= 12; year++) {
    g.advance(1)
    valid()
    assert.deepEqual([at(20), at(24), at(28), at(32)], [
      year >= 4 ? 24 : 0, year >= 6 ? 24 : 0, year >= 8 ? 9 : 0, year >= 10 ? 11 : 0
    ])
    if (year < 6) refuse(885)
    if (year < 8) refuse(886)
    const text = panel()
    assert.equal(text.includes('PEAK GAP'), year >= 6)
    assert.equal(text.includes('2.5 HZ'), year >= 8)
    assert.equal(text.includes('B RECEIVED A AT Y 8'), year >= 10)
    assert.equal(text.includes('A RECEIVED B AT Y 10'), year >= 12)
    if (year === 6) { bad(28, 9); restore() }
  }
  assert.deepEqual(state(), jumped)

  for (const design of [1, 2]) {
    restore(start)
    act(884)
    if (design === 2) act(884)
    assert.equal(g.year(), 4 + 2 * design)
    act(884 + design)
    assert.equal(at(36), design)
    assert.match(panel(), /TEST AT MIDPOINT/)
    restore()
    const old = g.funds()
    g.command(1)
    g.key(7)
    until(() => at(40))
    assert.equal(word(0) % 24, 0)
    assert.ok(Math.abs(view().getFloat64(64, true) - 2800) < 120)
    assert.equal(g.funds(), old + 5)
    restore()
    until(() => word(44) === 2)
    assert.equal(g.funds(), old + 5)
    bad(36, 0)
    bad(40, 1)
    refuse(885)
    refuse(886)
    assert.match(panel(), /5 CR PAID/)
  }
}
console.log('PASS Long Baseline, three reserved instruments, independent clocks, delayed peer reports and six field trials')
