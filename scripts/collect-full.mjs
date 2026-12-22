// One bit per statement line. Keep only the globals, never snapshot or
// alter game memory. Retain all instances, including fresh save imports.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const words = new Uint32Array(Math.ceil(Number(process.env.LINE_COUNT) / 32))
const instances = []
WebAssembly.Instance = class extends WebAssembly.Instance {
  constructor(...args) {
    super(...args)
    if (!this.exports.frame) return
    instances.push(Array.from(words, (_, i) => {
      const field = this.exports['qa' + i]
      assert.ok(field instanceof WebAssembly.Global, 'missing probe ' + i)
      return field
    }))
  }
}
process.on('exit', () => {
  assert.ok(instances.length, 'no measured game instance')
  for (const fields of instances) fields.forEach((v, i) => { words[i] |= v.value })
  writeFileSync('build/hits.bin', words)
})
