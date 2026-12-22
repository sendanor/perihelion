// Hold and release through the public simulation API. The actual flight camera
// and analog stick are also exercised independent of the title menu ordering.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'dist/game.wasm'))
const g = new WebAssembly.Instance(module).exports
const view = new DataView(g.memory.buffer)
const word = p => view.getInt32(p, true)
const real = p => view.getFloat64(p, true)
const angles = () => [96,164,168].map((p,i) => word(p) + word(3000 + 8*i) / 1024)
const rates = () => [3004,3012,3020].map(word)
const tick = (n,mask = 0) => {
  for (let i=0; i<n; i++) {
    g.step(mask)
    assert.equal(g.steer_valid(3000),1)
  }
}
function launch() {
  g.init(1)
  g.command(1)
  g.command(1)
  assert.equal(word(44),1)
}
g.boot(0)
g.scene.value = 1

// All three axes move on the first tick. Even while the instruments round
// to zero, the thrust vector and the forward camera vector must coincide.
launch()
tick(1,2|32|128|4)
assert.deepEqual(angles(),[0.375,0.375,0.375])
g.frame(1000)
for (const [component,axis] of [[80,20000],[88,20008],[156,20016]])
  assert.ok(Math.abs(real(component)/g.speed()-real(axis)) < 1e-12)
tick(12)
assert.deepEqual(rates(),[0,0,0])
const tap = angles()
assert.ok(tap.every(angle => angle > 0.7 && angle < 0.8))
tick(300)
assert.deepEqual(angles(),tap)

launch()
let previous = 0
for (let i=0; i<60; i++) {
  tick(1,2)
  assert.ok(rates()[0] >= previous && rates()[0] <= 1536)
  previous = rates()[0]
}
assert.equal(previous,1536)
tick(12)
const [yaw] = angles()
assert.ok(yaw > 86 && yaw < 88)
g.command(2)
let error = yaw
for (let i=0; i<80; i++) {
  tick(1)
  const [next] = angles()
  assert.ok(next >= 0 && next <= error)
  error = next
}
assert.equal(error,0)
assert.deepEqual(rates(),[0,0,0])

// A grab on the canopy starts neutral. Moving a half stick produces
// quarter speed. Pulling past the display edge saturates at full speed.
launch()
g.frame(1000)
g.command(2)
g.pointer(172,134,1)
g.pointer(176,130,0)
tick(1)
assert.equal(word(48),2)
g.pointer(224,92,0)
tick(30)
assert.equal(word(48),0)
assert.deepEqual(rates(),[384,-384,0])
g.pointer(740,310,0)
tick(36)
assert.deepEqual(rates(),[1536,1536,0])
g.pointer(740,310,2)
tick(12)
assert.deepEqual(rates(),[0,0,0])
g.pointer(210,160,1)
g.pointer(110,160,0)
tick(1)
g.suspend()
tick(12)
assert.deepEqual(rates(),[0,0,0])

// Touch uses the same damping. Ignore tremor and stale or hidden actions.
g.touchUI.value=1
g.scene.value=1
launch()
g.frame(1000)
g.touch_action(0,16)
g.touch_action(1,7)
assert.equal(g.scene.value,1)
assert.equal(word(48),0)
g.touch_action(1,16)
assert.equal(word(48),2)
g.touch_stick(4,-4)
tick(10)
assert.equal(word(48),2)
g.touch_stick(-34,64)
tick(36,4)
assert.equal(word(48),0)
assert.deepEqual(rates(),[-384,1536,0])
g.touch_stick(0,0)
tick(12)
assert.deepEqual(rates(),[0,0,0])
g.touchUI.value=0

// Check boundaries explicitly with the in-memory snapshot validator.
for (const [field,bad] of [[3000,512],[3008,-513],[3012,1537],[3020,-1537],[3024,1],[3092,1]]) {
  launch()
  view.setInt32(field,bad,true)
  assert.equal(g.steer_valid(3000),0)
}

// A rounded 10 degree heading can still exceed the capture envelope.
launch()
view.setFloat64(64,5600,true)
view.setInt32(96,10,true)
view.setInt32(3000,1,true)
g.command(1)
assert.equal(word(44),1)
view.setInt32(3000,0,true)
g.command(1)
assert.equal(word(44),2)
assert.ok(new Uint8Array(g.memory.buffer,3000,96).every(v=>v===0))
console.log('PASS fractional thrust and camera, angular damping, analog stick, guidance and capture')
