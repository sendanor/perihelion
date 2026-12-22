import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { link } from '../scripts/link.mjs'
import { compact } from '../scripts/compact.mjs'

const plan=JSON.parse(readFileSync('build/game.link.json','utf8'))
const parts=Object.entries(plan).map(([name,definitions])=>({
  definitions,bytes:readFileSync('build/'+name)
}))
const [a,b]=parts
const built=readFileSync('build/game.wasm')
assert.deepEqual(link(parts.toReversed()),built)
assert.throws(()=>link([a,a]),/Missing function/)
assert.throws(()=>link([a,{...b,bytes:b.bytes.subarray(0,-1)}]),/Invalid WATT object/)
const altered=Buffer.from(b.bytes)
altered[altered.length-1]^=1
assert.throws(()=>link([a,{...b,bytes:altered}]),/Incompatible WATT/)
assert.equal(WebAssembly.Module.imports(new WebAssembly.Module(built)).length,0)

// The actual abort and a placeholder for abort compile to identical bytes.
// Only compact() knows which one the source defines.
const sibling='../watt/target/debug/watt'
const cli=process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
function compile({source,definitions},i) {
  const base='build/link-'+i
  writeFileSync(base+'.watt',`;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module ${source})
`)
  execFileSync(cli,['build',base+'.watt','-o',base+'.wasm'],{
    stdio:'inherit',env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
  })
  return {bytes:readFileSync(base+'.wasm'),definitions}
}
const [abort,stub]=compact('(func (export "abort") unreachable)',2).map(compile)
assert.deepEqual(abort.bytes,stub.bytes)
const game=new WebAssembly.Instance(new WebAssembly.Module(link([stub,abort])))
assert.throws(()=>game.exports.abort(),WebAssembly.RuntimeError)
assert.throws(()=>link([stub,stub]),/Missing function 0/)
const other=compile({source:'(func (export "abort") nop)',definitions:[true]},2)
assert.throws(()=>link([abort,other]),/Conflicting function 0/)
assert.throws(()=>link([abort,{...other,definitions:[false]}]),/Unexpected implementation 0/)
assert.throws(()=>link([{bytes:abort.bytes}]),/ownership map/)
console.log('PASS intentional traps, missing and conflicting bodies, order, truncated units, declarations and no host imports')
