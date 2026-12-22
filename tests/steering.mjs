// Hold and release through the public simulation API. The actual flight camera
// and analog stick are also exercised independent of the title menu ordering.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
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

// TODO: Project the new forward vector onto the previous right and down axes after a roll.
// Check keys, pointer and touch at quarter turns, intermediate banks and steep pitches.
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

// Check the actual HD glyph runs and bracket pixels. Inside ten centimetres,
// tiny lateral offsets must not fling the target off the instrument.
const labels = () => {
  g.frame(1000)
  const runs = new Map()
  for (let i=0; i<g.runsDrawn.value; i++) {
    const p = 5308416 + 128*i
    const text = new Uint8Array(g.memory.buffer,p+16,view.getUint8(p+14))
    runs.set(word(p)+','+word(p+4),new TextDecoder().decode(text))
  }
  return runs
}
const pixel = (x,y) => view.getUint32(65536+4*(y*640+x),true)
g.hd.value=1
g.scene.value=0
for(const ready of [1,0]){
  g.offline(ready)
  assert.equal(g.cacheReady.value,ready)
  assert.equal(labels().get('45,330'),ready?'OFFLINE READY':'ONLINE ONLY')
}
g.scene.value=1
launch()
view.setFloat64(64,5600,true)
view.setFloat64(72,0.09,true)
view.setFloat64(80,10,true)
assert.ok(Math.abs(g.margin()+21.91)<1e-8)
const fast=labels()
assert.equal(fast.get('262,23'),'-')
assert.equal(fast.get('269,23'),'21')
assert.equal(pixel(299,145),0xfff9e45e)
assert.equal(pixel(341,171),0xfff9e45e)
view.setFloat64(80,2,true)
assert.equal(labels().get('262,23'),'READY')
g.command(1)
g.command(1)
tick(90)
const half=labels()
assert.equal(half.get('42,157'),'CARGO RECEIVED. PRIMING THE FURNACE.')
assert.equal(half.get('42,176'),'SHIP   0 CELLS     MILL   5 CELLS')
assert.equal(pixel(42+146,218),0xffb7f972)
assert.equal(pixel(42+147,218),0xff30190d)
tick(90)
assert.deepEqual([52,56,60].map(word),[0,0,5])

// The route chart must identify the local system instead of reporting
// the home mill when the pilot is across the gate.
launch()
view.setInt32(4096,2,true)
g.key(12)
assert.equal(g.scene.value,8)
const chart=labels()
assert.equal(chart.get('157,210'),'THE VEIL')
assert.equal(chart.get('260,210'),'2')
console.log('PASS near-port guidance, braking warning, transfer progress and remote route chart')
