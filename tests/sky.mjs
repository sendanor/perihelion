// Feed a uniform grey input through the actual Wasm renderer. No PNG decoder,
// browser, transcript of the math, or hash of the chosen artwork required.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const { sky, memory } = new WebAssembly.Instance(module).exports
const image = new Uint8Array(memory.buffer, 65536, 640 * 360 * 4)
const before = new Uint8Array(memory.buffer, 0, image.byteOffset)
const after = new Uint8Array(memory.buffer, image.byteOffset + image.byteLength)
const world = before.slice()
const assets = after.slice()
const red = (x, y) => image[(640 * y + x) * 4]

function draw(progress, time = 0, tilt = 0) {
  image.fill(100)
  sky(progress, time, tilt)
}

draw(0)
assert.equal(red(125, 110), 255, 'exposed sun')
assert.equal(red(500, 260), 100, 'normal daylight away from sun')
draw(5000)
assert.ok(red(125, 110) < 20, 'dark center')
assert.ok(red(80, 110) > 200, 'luminous corona')
assert.ok(red(500, 260) < 50, 'totality dims the whole scene')
const eclipse = image.slice()
draw(5000, 60)
assert.ok(!image.every((byte, i) => byte === eclipse[i]), 'animated plasma')
for (const tilt of [-100, 100]) {
  draw(5000, 0, tilt)
  assert.ok(tilt * (red(125, 60) - red(125, 160)) > 15000, 'view reveals the opposite limb')
}
draw(10000)
assert.equal(red(500, 260), 100, 'light returns')
draw(5000)
assert.deepEqual(image, eclipse, 'seeking is independent of intervening frames')
assert.deepEqual(before, world, 'world and UI intact')
assert.deepEqual(after, assets, 'backdrops intact')
console.log('PASS eclipse, time, tilt, seek, memory boundaries')
