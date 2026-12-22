// Sweep one complete 153.6 s score cycle and its loop boundary. The sound
// renderer may write only in the audio arena, never the framebuffer or world.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
const game = fresh()
const untouched = new Uint8Array(game.memory.buffer, 0, 3018752)
const before = untouched.slice()
function block(instance, scene, progress, burn) {
  const pointer = instance.music(scene, progress, burn)
  assert.equal(pointer, 3018752)
  return new Float32Array(instance.memory.buffer, pointer, 4096)
}

for (const [scene, progress, burn] of [[1,5000,0], [1,0,1], [2,0,0]]) {
  const a = fresh(), b = fresh()
  for (let i=0; i<10; i++) {
    assert.deepEqual(block(a,1,0,0), block(b,1,0,0))
  }
  assert.notDeepEqual(block(a,1,0,0), block(b,scene,progress,burn))
}

let peak = 0, energy = 0, prev = 0, step = 0
for (let i=0; i<901; i++) {
  for (const sample of block(game, 1, (i*50)%10000, i%36 < 18 ? 1 : 0)) {
    assert.ok(Number.isFinite(sample))
    energy += sample*sample
    peak = Math.max(peak, Math.abs(sample))
    step = Math.max(step, Math.abs(sample - prev))
    prev = sample
  }
}
assert.deepEqual(untouched, before)
assert.ok(peak < 0.8, 'headroom for instrument cues')
assert.ok(step < 0.1, 'sample continuity at score and block transitions')
const rms = Math.sqrt(energy / (4096 * 901))
assert.ok(rms > 0.03 && rms < 0.2, 'audible signal, no sustained saturation')
console.log('PASS music, engine, eclipse mix, continuity and memory isolation')
