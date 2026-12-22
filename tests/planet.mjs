// Feed a known world-to-camera basis directly into the rendering ABI.
// The game and the standalone library share this entry point.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const { planet, planet_full, memory } = new WebAssembly.Instance(module).exports
const image = new Uint32Array(memory.buffer, 65536, 640 * 360)
const camera = new Float64Array(memory.buffer, 20000, 12)
const world = new Uint8Array(memory.buffer, 0, 2048)
const snapshot = world.slice()
const background = 0xff1a0804
const changed = row => image.subarray(row * 640, row * 640 + 640).some(p => p !== background)

function render(scene, time = 0) {
  image.fill(background)
  scene(time)
}

camera.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0])
render(planet)
assert.ok(!changed(39) && changed(40) && !changed(276), 'opaque HUD is not drawn over')
const flight = image.slice()
render(planet_full)
assert.ok(changed(39), 'observatory shows the whole sky')
assert.deepEqual(image.slice(40 * 640, 276 * 640), flight.slice(40 * 640, 276 * 640))
render(planet, 600)
assert.ok(image.some((p, i) => p !== flight[i]), 'clouds drift')
camera[9] = 5600
render(planet)
assert.ok(image.some((p, i) => p !== flight[i]), 'travel changes the projection')
camera.set([-1, 0, 0, 0, -1, 0, 0, 0, 1])
render(planet_full)
assert.ok(image.every(p => p === background), 'planet is behind the camera')
assert.deepEqual(world, snapshot, 'rendering does not update the simulation')
console.log('PASS ringed planet, viewport, parallax, occlusion, world isolation')
