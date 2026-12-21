// The same world direction must stay fixed while the ship travels.
// Only the framebuffer and the private baked density map may change.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'dist/game.wasm'))
const { attitude, nebula, planet, sky, memory } = new WebAssembly.Instance(module).exports
const image = new Uint32Array(memory.buffer, 65536, 640 * 360)
const eye = new Float64Array(memory.buffer, 20072, 3)
const sector = new DataView(memory.buffer)
const background = 0xff180a03

function draw(yaw, pitch = 0, roll = 0, time = 0) {
  attitude(yaw, pitch, roll)
  image.fill(background)
  nebula(time)
}
attitude(0,0,0)
const bytes = new Uint8Array(memory.buffer)
const original = bytes.slice()
draw(0)
assert.deepEqual(bytes.subarray(0,65536), original.subarray(0,65536))
assert.deepEqual(bytes.subarray(987136,4067400), original.subarray(987136,4067400))
assert.deepEqual(bytes.subarray(4190280), original.subarray(4190280))
assert.ok(image.filter(pixel => pixel !== background).length > 15000)
assert.ok(image.every(pixel => pixel >>> 24 === 255))
const initial = image.slice()
eye.set([4300,200,-145])
draw(0)
assert.deepEqual(image, initial, 'the galaxy has no ship-scale parallax')
draw(0,0,0,96)
assert.ok(image.some((pixel,i) => pixel !== initial[i]), 'bright stars scintillate')
for (let yaw=0; yaw<360; yaw+=15) {
  draw(yaw, yaw%30 === 0 ? 89 : -89, yaw)
  draw(yaw, (yaw%179)-89, yaw)
}
draw(180)
assert.ok(image.some((pixel,i) => pixel !== initial[i]), 'camera orientation matters')
draw(0)
assert.deepEqual(image, initial, 'return to the same direction')
eye.fill(0)
const views = []
for (const id of [0,1,2]) {
  sector.setUint32(2600,id,true)
  attitude(0,0,0)
  image.fill(background)
  planet(0)
  sky(0,0,0)
  views.push(image.slice())
}
const limb = 100 * 640 + 418
assert.notEqual(views[0][limb],views[1][limb])
assert.notEqual(views[0][limb],views[2][limb])
const flank = 110 * 640 + 90
assert.ok((views[0][flank] & 255) > (views[2][flank] & 255))
console.log('PASS celestial dust, stars, memory bounds, camera, sector color and light')
