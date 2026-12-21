// The stellar background rotates with the camera but has no ship-scale parallax.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'dist/game.wasm'))
const { galaxy, memory } = new WebAssembly.Instance(module).exports
const image = new Uint8Array(memory.buffer, 65536, 640 * 360 * 4)
const camera = new Float64Array(memory.buffer, 20000, 12)
const red = (x, y) => image[(640 * y + x) * 4]

camera.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0])
image.fill(0)
galaxy(0)
assert.ok(image.every(byte => byte === 0), 'outbound view faces away')

camera.set([-1, 0, 0, 0, -1, 0, 0, 0, 1])
const before = new Uint8Array(memory.buffer, 0, image.byteOffset)
const after = new Uint8Array(memory.buffer, image.byteOffset + image.byteLength)
const world = before.slice()
const assets = after.slice()
galaxy(0)
assert.equal(red(160, 113), 255, 'main nucleus')
assert.ok(red(236, 164) > 200, 'satellite galaxy')
assert.deepEqual(before, world, 'camera and game state untouched')
assert.deepEqual(after, assets, 'other buffers untouched')

const inbound = image.slice()
camera[9] = 5600
image.fill(0)
galaxy(0)
assert.deepEqual(image, inbound, 'distant stars have no parallax')
image.fill(0)
galaxy(120)
assert.ok(image.some((byte, i) => byte !== inbound[i]), 'scintillation')
console.log('PASS spiral, companion, view direction, time, memory boundaries')
