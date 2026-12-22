// Check the visual phases, seekability and memory footprint of the passage.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const { jump, memory } = new WebAssembly.Instance(module).exports
const image = new Uint8Array(memory.buffer, 65536, 640 * 360 * 4)
const before = new Uint8Array(memory.buffer, 0, image.byteOffset)
const after = new Uint8Array(memory.buffer, image.byteOffset + image.byteLength)
const world = before.slice()
const assets = after.slice()

function render(tick) {
  image.fill(0)
  jump(tick)
  let r = 0, g = 0, b = 0
  for (let i = 0; i < image.length; i += 4) {
    r += image[i]
    g += image[i + 1]
    b += image[i + 2]
    assert.equal(image[i + 3], 255)
  }
  assert.deepEqual(before, world, 'simulation and camera unchanged')
  assert.deepEqual(after, assets, 'assets and caches unchanged')
  return { r, b, luminance: (r + 2*g + b) / image.length }
}

const red = (x, y) => image[(640*y + x) * 4]
render(0)
assert.ok(red(320, 158) < 40 && red(364, 180) > 230, 'dark center, bright rim')
const tunnel = render(210)
assert.ok(tunnel.b > tunnel.r * 2, 'blue shift')
const reference = image.slice()
const burst = render(367)
assert.ok(burst.luminance > 2 * tunnel.luminance && burst.luminance < 215)
const arrival = render(420)
assert.ok(arrival.luminance < tunnel.luminance)
assert.ok(red(320, 180) === 255 && red(320, 230) > 185, 'destination star')
const last = image.slice()
jump(421)
assert.deepEqual(image, last, 'bounded after arrival')
render(210)
assert.deepEqual(image, reference, 'reversible passage')
console.log('PASS jump lens, blue shift, arrival, seeking and memory isolation')
