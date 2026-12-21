// Exercise the shipping ABI directly, without a renderer or a host clock.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = name => new WebAssembly.Instance(new WebAssembly.Module(readFileSync(name))).exports
// The standalone library exposes the very same solver linked by import-source.
// Integrate the complete braking interval independently of the HUD predictor.
const { advance, stop } = load('build/flight.wasm')
for (const [accel, seconds, metres] of [[5, 20, 1000], [2.5, 40, 2000]]) {
  let x = 0, speed = 100
  for (let i = 0; i < seconds * 60; i++) {
    const next = Math.max(0, speed - accel / 60)
    x = advance(x, speed, next)
    speed = next
  }
  assert.ok(speed < 1e-8 && Math.abs(x - metres) < 1e-8)
  assert.equal(stop(100, accel), metres)
}

const game = load('dist/game.wasm')
const { init, command, step, save, restore, memory } = game
const bytes = new Uint8Array(memory.buffer)
const view = new DataView(memory.buffer)
const word = p => view.getUint32(p, true)
const real = p => view.getFloat64(p, true)
const ledger = () => [word(52), word(56), word(60)]
const events = () => Array.from({ length: word(128) }, (_, i) => word(160 + i * 36 + 28))
const state = () => bytes.slice(0, 1024)

function launch(variant = 1) {
  init(variant)
  command(1)
  assert.deepEqual(ledger(), [5, 0, 0])
  command(1)
  assert.equal(word(44), 1)
}

function tick(n, keys = 0) {
  for (let i = 0; i < n; i++) {
    step(keys)
    assert.equal(word(100) + word(140) + word(144), 100000, 'Fuel conservation')
    for (const p of [100, 104, 108]) assert.ok(word(p) <= 10000, 'Resource out of bounds')
  }
}

function snapshot() {
  const size = save()
  assert.ok(size > 0 && size <= 1024)
  return bytes.slice(1024, 1024 + size)
}

function importSave(data, ok = 1) {
  const before = state()
  bytes.set(data, 1024)
  assert.equal(restore(data.length), ok)
  if (!ok) assert.deepEqual(state(), before, 'Rejected save mutated live state')
}

launch()
const original = state()
command(999)
step(16) // Unknown key bit.
init(-1)
command(5) // No signal yet.
command(1) // Outside docking range.
assert.deepEqual(state(), original)
tick(60, 4)
assert.ok(Math.abs(game.speed() - 5) < 1e-8)
const x = real(64), vx = real(80), fuel = word(100)
tick(60, 2)
assert.ok(word(96) > 0)
assert.equal(real(80), vx)
assert.equal(real(88), 0)
assert.ok(Math.abs(real(64) - x - vx) < 1e-8)
assert.equal(word(100), fuel)
command(2)
tick(1)
command(4)
assert.equal(word(48), 0)
command(3)
tick(120)
assert.ok(game.speed() < 1e-8)
assert.ok(word(100) < fuel)

// Boundary fixtures enter through memory only in this test, never in the browser host.
for (const mode of [0, 2, 3]) {
  launch()
  view.setUint32(100, 0, true)
  view.setUint32(144, 10000, true)
  view.setFloat64(80, 10, true)
  if (mode) command(mode)
  tick(60, mode ? 0 : 4)
  assert.equal(game.speed(), 10)
}
launch()
tick(7000, 4)
assert.ok(word(144) < 7000, 'Sustained burn must be throttled')
command(2)
step(1)
assert.equal(word(48), 0, 'Manual override')

for (const [range, speed, angle, docked] of [[13, 0, 0, false], [12, 3, 0, false], [12, 2, 11, false], [12, 2, 10, true]]) {
  launch()
  view.setFloat64(64, 5600 - range, true)
  view.setFloat64(80, speed, true)
  view.setUint32(96, angle, true)
  command(1)
  assert.equal(word(44) === 2, docked)
}

// Plain, postponed, dismissed, recorded privately and disclosed must agree on delivery.
for (const [variant, choices, expected] of [[0, [5, 7], 0], [1, [], 1], [1, [6, 5], 2], [1, [5], 3], [1, [5, 7], 4]]) {
  launch(variant)
  command(2)
  tick(3000)
  assert.equal(word(116), variant)
  choices.forEach(id => command(id))
  tick(3000)
  assert.equal(word(116), expected)
  assert.equal(word(120), expected >= 3 ? 3000 : 0)
  assert.equal(word(44), 2)
  const before = snapshot()
  command(1)
  assert.deepEqual(ledger(), [0, 5, 0])
  const pending = snapshot()
  tick(180)
  assert.deepEqual(ledger(), [0, 0, 5])
  const complete = snapshot()

  for (const data of [before, pending, complete]) {
    init(0)
    importSave(data)
    command(1) // Retry the same action before, during and after settlement.
    if (word(40) !== 4) {
      tick(179)
      assert.deepEqual(ledger(), [0, 5, 0])
      tick(1)
    }
    assert.equal(word(40), 4)
    assert.deepEqual(ledger(), [0, 0, 5])
    assert.deepEqual(events().filter(id => id <= 7), [1, 2, 3, 4, 5, 6, 7])
    assert.equal(word(116), expected)
  }

  importSave(pending.slice(0, -1), 0)
  for (const offset of [8, 56, 160, pending.length - 1]) {
    const broken = pending.slice()
    broken[offset] ^= 1
    importSave(broken, 0)
  }
  // Check semantic validation independently of the trailing checksum. The
  // production encoder writes valid checksums around these invalid test worlds.
  for (const [offset, value] of [[8, 2], [52, 5], [96, 360], [100, 10001], [112, 1], [172, 2]]) {
    importSave(complete)
    view.setUint32(offset, value, true)
    const invalid = snapshot()
    importSave(pending)
    importSave(invalid, 0)
  }
  importSave(complete)
  assert.equal(word(40), 4)
}
console.log('PASS flight, resources, docking limits, survey choices, ledger, checkpoints and rejected imports')
