import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { link } from '../scripts/link.mjs'

const parts=(process.argv.includes('--instrumented')?[0,1,2]:[0,1]).map(n=>readFileSync('build/game-'+n+'.wasm'))
const [a,b]=parts
const built=readFileSync('dist/game.wasm')
assert.deepEqual(link(parts.toReversed()),built)
assert.throws(()=>link([a,a]),/Missing function/)
assert.throws(()=>link([a,b.subarray(0,-1)]),/Invalid WATT object/)
const altered=Buffer.from(b)
altered[altered.length-1]^=1
assert.throws(()=>link([a,altered]),/Incompatible WATT/)
assert.equal(WebAssembly.Module.imports(new WebAssembly.Module(built)).length,0)
console.log('PASS order-independent WATT linking, missing body, truncated unit, mismatched data and no host imports')
