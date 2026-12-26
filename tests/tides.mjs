// Run both sides of the Rill dispute. Fly the ordinary corridor,
// compare daily bids, and cold-start through the game's v6 envelope.
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const base = 7101536
const view = () => new DataView(g.memory.buffer)
const at = p => view().getUint32(p, true)
const ledger = () => new Uint8Array(g.memory.buffer, base, 256).slice()
const save = () => new Uint8Array(g.memory.buffer, 5440000, g.pack()).slice()
const frame = () => g.frame(1000)
const key = k => { frame(); g.key(k) }
const enter = () => key(1)
function select(id) {
  frame()
  for (let p = 10000; p < 10640; p += 20) {
    if (at(p + 16) !== id) continue
    const x = at(p) + 4, y = at(p + 4) + 4
    g.pointer(x, y, 1)
    g.pointer(x, y, 2)
    return
  }
  assert.fail('Missing action ' + id + ' in scene ' + g.scene.value)
}
function restore(bytes = save()) {
  assert.equal(bytes[28], 6)
  g = fresh()
  new Uint8Array(g.memory.buffer, 5440000, bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length), 1)
  g.boot(1)
  enter()
  assert.deepEqual(save(), bytes)
}
function fly(port) {
  if (at(40) === 4) {
    enter()
    if (port === 0) {
      select(53)
      select(84)
    } else {select(60);select(84)}
  }
  key(7)
  for (let i = 0; i < 8500 && at(44) !== port; i++) g.update(0)
  assert.equal(at(44), port)
}
function market() {
  const before = ledger()
  g.hd.value = 1
  frame()
  g.runsDrawn.value = 0
  g.tides_draw(1300)
  assert.deepEqual(ledger(), before)
  return Array.from({ length: g.runsDrawn.value }, (_, i) => {
    const p = 5308416 + i * 128
    const n = view().getUint8(p + 14)
    assert.ok(at(p) >= 10 && at(p) + n * view().getUint8(p + 13) <= 630)
    assert.ok(at(p + 4) >= 42 && at(p + 4) < 295)
    return Buffer.from(g.memory.buffer, p + 16, n).toString()
  }).join('\n')
}
function act(id, delta = 0) {
  const balance = g.funds()
  g.tides_act(id)
  assert.equal(g.tides_valid(base, g.year()), 1)
  assert.equal(g.funds(), balance + delta)
}
function reject(id) {
  const old = save()
  act(id)
  assert.deepEqual(save(), old)
}
function bad(offset, value) {
  const copy = ledger()
  const staging = base + 4096
  new Uint8Array(g.memory.buffer).set(copy, staging)
  view().setUint32(staging + offset, value, true)
  assert.equal(g.tides_valid(staging, g.year()), 0, 'offset ' + offset)
  assert.deepEqual(ledger(), copy)
}
g.boot(0)
for (let i = 0; i < 4; i++) enter()
fly(2)
enter()
for (let i = 0; i < 180; i++) g.update(0)
assert.equal(at(60), 5)
key(19)
select(108)
select(613)
restore()
const start = save()
// A malicious third shift must also fail the file reader, even with a
// new outer checksum. Check that the entire running career survives.
function rejectShift() {
  const old = save(), bytes = old.slice()
  const sumOffset = bytes.length - 4
  const p = sumOffset - 4096 + 1536
  const file = new DataView(bytes.buffer)
  file.setUint32(p + 32, 1, true)
  reseal(bytes)
  new Uint8Array(g.memory.buffer, 5440000, bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length), 0)
  assert.deepEqual(save(), old)
}

// A pass directly through the same coordinates on a different corridor
// carries no evidence. At home the radius is inclusive in three axes.
act(810)
view().setUint32(4096, 3, true)
assert.doesNotMatch(market(), /OXYGEN|DAILY BID/)
reject(811)
view().setUint32(44, 3, true)
view().setFloat64(64, 2800, true)
g.tides_tick()
assert.equal(at(base + 4), 0)
view().setUint32(4096, 0, true)
view().setFloat64(72, 120, true)
view().setFloat64(148, 160.1, true)
g.tides_tick()
assert.equal(at(base + 4), 0)
view().setFloat64(148, 160, true)
g.tides_tick()
assert.equal(at(base + 4), 1)
restore(start)

for (let p = 0; p < 256; p += 4) bad(p, 0xffffffff)
assert.match(market(), /DIVERS DISAGREE/)
assert.doesNotMatch(market(), /SALT|PRESS FILTER/)
reject(813)
act(811)
assert.equal(g.tides_cargo(), 1)
assert.match(market(), /RETURN STEEL TO KESTREL/)
reject(811)
act(812)
assert.equal(g.tides_cargo(), 0)
act(811)
fly(0)
assert.match(market(), /HAND OVER STEEL/)
act(814, 1)
assert.equal(g.tides_active(), 0)
assert.equal(at(base + 4), 0)
restore()
reject(814)
reject(811)
act(810)
fly(2)
assert.match(market(), /SALT FOUND/)
reject(811)
act(813)
restore()
assert.equal(g.tides_cargo(), 2)

restore(start)
act(810)
reject(810)
assert.match(market(), /200 M OF THE MIDPOINT/)
fly(0)
restore()
assert.match(market(), /SALT FOUND/)
bad(0, 0)
fly(2)
assert.match(market(), /CUT AND PRESS/)
assert.equal(g.tides_stock(), 25000)
for (let i = 1; i <= 2; i++) {
  act(813)
  restore()
  bad(4, 0)
  bad(8, 1)
  bad(16, g.year() + 2) // first shift beyond the last dated year
  assert.equal(g.tides_stock(), 25000 - 6250 * i)
  assert.equal(g.tides_power(), 30 - 15 * i)
  assert.equal(g.tides_cargo(), 2)
  reject(813)
  reject(814)
  fly(0)
  act(814, 3)
  restore()
  reject(814)
  assert.equal(g.tides_active(), 1)
  assert.match(market(), /RILL TRADING/)
  fly(2)
}
assert.match(market(), /PRESS DRAINED/)
reject(813)
bad(32, 1)
rejectShift()
const drained = save()
// The last cut has its own date even while the buyer has not paid.
// All three years are open. At year 255 the stored date has a zero low byte.
for (const year of [254, 255, 256]) {
  restore(drained)
  g.advance(year)
  act(813)
  restore()
  assert.equal(at(base + 32), year + 1, 'third cut date')
  assert.equal(g.tides_cargo(), 2, 'unpaid filter')
  assert.equal(g.tides_stock(), 6250, 'protected reeds in grams')
  assert.equal(g.tides_power(), 15, 'remaining kWh in the cut year')
  g.advance(1)
  assert.equal(g.tides_power(), 30, 'annual allowance in kWh')
  assert.equal(g.tides_stock(), 6250, 'reeds do not reset with power')
}
restore(drained)
act(815)
assert.equal(g.tides_power(), 30)
act(813)
fly(0)
act(815)
assert.equal(g.tides_active(), 0)
assert.match(market(), /NO BUYER/)
reject(814)
restore()
assert.equal(g.tides_cargo(), 2)
g.advance(2)
act(814, 3)

restore(drained)
for (const [year, field] of [50, 60, 70, 30, 40].entries()) {
  g.advance(year - g.year())
  const open = field >= 40 && field <= 60
  const cost = open ? 4 + 3 : 4 + 7
  const share = cost < 10 ? 80 : 40
  assert.equal(g.tides_field(year), field)
  assert.equal(g.tides_bill(year), share * cost + (100 - share) * 10)
  assert.equal(g.tides_active(), +open)
  if (!open) {
    assert.match(market(), /FIELD OUT OF RANGE/)
    reject(813)
  }
}
act(813)
bad(32, 3)
bad(32, 4)
bad(28, 0)
restore()
fly(0)
act(814, 3)
restore()
reject(814)
assert.match(market(), /GOLDEN BED/)
fly(2)
g.advance(995)
restore()
assert.equal(g.year(), 999)
assert.equal(g.tides_stock(), 6250)
assert.equal(g.tides_power(), 30)
reject(813)
reject(815)
assert.equal(at(60), 5)
console.log('PASS Rill steel, flight sample, two shifts, protected brood, delayed sale and daily oxygen bids')
