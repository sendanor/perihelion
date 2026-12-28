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

const game = load('build/game.wasm')
const { init, command, step, save, restore, memory } = game
const bytes = new Uint8Array(memory.buffer)
const view = new DataView(memory.buffer)
const word = p => view.getUint32(p, true)
const real = p => view.getFloat64(p, true)
const ledger = () => [word(52), word(56), word(60)]
const events = () => Array.from({ length: word(128) }, (_, i) => word(176 + i * 36 + 28))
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

// A pre-launch contract can resume at Haven but cannot already be in flight.
init(1)
for (const phase of [0, 1]) {
  if (phase) command(1)
  const home = snapshot()
  view.setUint32(44, 1, true)
  const premature = snapshot()
  importSave(home)
  assert.equal(word(40), phase)
  assert.deepEqual(ledger(), [phase * 5, 0, 0])
  importSave(premature, 0)
}

// Ordinary docking cannot create a fresh fuel batch to cover a shortfall.
launch()
view.setFloat64(64, 5600, true)
view.setUint32(100, 8000, true)
view.setUint32(140, 1999, true)
view.setUint32(144, 90001, true)
command(1)
assert.deepEqual([44, 100, 140, 144].map(word), [2, 9999, 0, 90001])
importSave(snapshot())

launch()
const original = state()
command(999)
step(256) // Unknown key bit.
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

// Order matters in the body frame. Turn, pitch and bank 30 degrees in succession.
// A 30-degree roll changes the view without changing the forward vector.
launch()
for (const axis of [2,32,128]) {
  tick(22,axis)
  tick(12) // Release settles from 28.5 to 30 degrees.
}
assert.deepEqual([word(96), word(164), word(168)], [30, 30, 30])
tick(60, 4)
assert.ok(Math.abs(real(80) - 3.75) < 0.01)
assert.ok(Math.abs(real(88) - 5 * Math.sqrt(3) / 4) < 0.01)
assert.ok(Math.abs(real(156) - 2.5) < 0.01)
assert.ok(Math.abs(real(148) - 1.25) < 0.01)
assert.ok(Math.abs(game.speed() - Math.hypot(real(80), real(88), real(156))) < 1e-8)
assert.ok(Math.abs(game.range() - Math.hypot(5600 - real(64), real(72), real(148))) < 1e-8)
const airborne = snapshot()
const motion = [real(80), real(88), real(156)]
// Independent rotation oracle. Compose local axis pairs in 3D without
// converting the result to Euler angles or using game trigonometry.
const radians=Math.PI/180
function readPose(){
  const [yaw,pitch,roll]=[96,164,168].map((p,i)=>
    (view.getInt32(p,true)+view.getInt32(3000+8*i,true)/1024)*radians)
  const axes=[[1,0,0],[0,1,0],[0,0,1]]
  rotate(axes,0,1,yaw)
  rotate(axes,0,2,pitch)
  rotate(axes,1,2,roll)
  return axes
}
function rotate(axes,i,j,angle){
  const u=axes[i],v=axes[j],c=Math.cos(angle),s=Math.sin(angle)
  axes[i]=u.map((x,k)=>x*c+v[k]*s)
  axes[j]=v.map((x,k)=>x*c-u[k]*s)
}
const expectedPose=readPose()
function turn(n,keys=0){
  for(let i=0;i<n;i++){
    tick(1,keys)
    const [yaw,pitch,roll]=[3004,3012,3020].map(p=>view.getInt32(p,true)*radians/1024)
    rotate(expectedPose,0,1,yaw)
    rotate(expectedPose,0,2,pitch)
    rotate(expectedPose,1,2,roll)
    const actual=readPose().flat()
    const error=Math.max(...expectedPose.flat().map((x,k)=>Math.abs(x-actual[k])))
    assert.ok(error<.006,'body rotation error '+error+' at '+word(0))
  }
}
turn(82,16|64)
turn(12)
assert.deepEqual([real(80), real(88), real(156)], motion)
turn(124,32)
command(3)
tick(120)
assert.ok(game.speed() < 1e-8, 'Velocity match must stop drift on all axes')
importSave(airborne)
assert.deepEqual(snapshot(), airborne)
command(2)
tick(6000)
assert.equal(word(44), 2)
assert.equal(game.speed(), 0)
assert.equal(game.range(), 0)

// Angular error from the in-game sine approximation must remain small, even
// when the ship is inverted or close to the pitch limit. Check impulse too.
for (const [yaw, pitch, roll] of [[90, 0, 0], [270, 45, 180], [135, -89, 359], [359, -15, 15]]) {
  launch()
  view.setUint32(96, yaw, true)
  view.setInt32(164, pitch, true)
  view.setUint32(168, roll, true)
  tick(60, 4)
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180
  const forward = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]
  const velocity = [real(80), real(88), real(156)]
  assert.ok(Math.abs(Math.hypot(...velocity) - 5) < 1e-8)
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(velocity[i] - 5 * forward[i]) < 0.02)
}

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

// Altitude, vertical speed, pitch and bank are independent capture constraints.
for (const [offset, value, docked] of [
  [148, 13, false], [156, 3, false], [164, -11, false], [168, 349, false],
  [148, 12, true], [156, 2, true], [164, -10, true], [168, 350, true]
]) {
  launch()
  view.setFloat64(64, 5600, true)
  if (offset < 164) view.setFloat64(offset, value, true)
  else view.setInt32(offset, value, true)
  command(1)
  assert.equal(word(44) === 2, docked, 'Docking field ' + offset + ' = ' + value)
}

// NOTE(EP04) The delivery settles independently of the scan. See docs/freeze-results.md for the four schedules.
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
  for (const offset of [8, 56, 176, pending.length - 1]) {
    const broken = pending.slice()
    broken[offset] ^= 1
    importSave(broken, 0)
  }
  // Check semantic validation independently of the trailing checksum. The
  // production encoder writes valid checksums around these invalid test worlds.
  for (const [offset, value] of [
    [8, 1], [28, 1], [52, 5], [96, 360], [100, 10001], [112, 1],
    [152, 0x7ff80000], [160, 0x7ff00000], [164, -90], [168, 360], [188, 2],
    [48, 1], [136, 1], [164, -1], [168, 1], // Docked with guidance, burn or tilt.
    [68, 0], [56, 1], [60, 4], // Wrong berth position, extra stock, missing consumption.
    [184, 1], [208, 1], [196, 2] // Reserved event fields or mismatched kind.
  ]) {
    importSave(complete)
    view.setUint32(offset, value, true)
    const invalid = snapshot()
    importSave(pending)
    importSave(invalid, 0)
  }
  if (expected === 4) {
    // Replace the scan with another pulse or an early disclosure. Keep
    // both representations of the event ID and the checksum consistent.
    for (const kind of [8, 11]) {
      importSave(complete)
      const scan = 176 + 36 * events().indexOf(10)
      view.setUint32(scan + 20, kind, true)
      view.setUint32(scan + 28, kind, true)
      const invalid = snapshot()
      importSave(pending)
      importSave(invalid, 0)
    }
  }
  importSave(complete)
  assert.equal(word(40), 4)
}
console.log('PASS 3D flight, resources, docking limits, survey choices, ledger, checkpoints and rejected imports')
