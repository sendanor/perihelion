import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {checkLines} from '../scripts/check-lines.mjs'
import {createBuildScratch} from '../scripts/test-scratch.mjs'
// An explicit map, independent of either probe representation. Two
// statements on line 5 must share an ID and both need a probe.
import assert from 'node:assert/strict'
import {statements} from '../scripts/statements.mjs'

const source = String.raw`(module
  (func $f (export "a\"(b)") (param i32) (result i32)
    (test $ok (args 1) (expect 1))
    (local $v i32) ;; (no probe)
    (nop) (drop (i32.const 5))
    (; skip this (nop)
       and this ) ;)
    (if (local.get 0)
      (then (local.set $v (i32.const 1)))
      (else (block (loop (nop)))))
    i32.const 0
    (drop)
    (local.get $v)))`
const meter=statements(id=>'@'+id)
const annotated=meter.measure('first',source)
assert.equal(annotated,source
  .replace('(nop) (drop','@0 (nop) @0 (drop')
  .replace('(if ','@1 (if ')
  .replace('(local.set','@2 (local.set')
  .replace('(block (loop (nop)))','@3 (block @3 (loop @3 (nop)))')
  .replace('i32.const 0','@4 i32.const 0')
  .replace('(drop)','@5 (drop)')
  .replace('(local.get $v)','@6 (local.get $v)'))
assert.equal(meter.measure('second','(func (nop))'),'(func @7 (nop))')
assert.equal(meter.count,8)
assert.deepEqual(meter.report(id=>[0,2,3,6].includes(id)),{
  first:{total:7,covered:4,missed:[8,11,12]},
  second:{total:1,covered:0,missed:[1]}
})
assert.throws(()=>meter.measure('first',source),/Already measured/)
assert.throws(()=>meter.measure('bad',')'),/Unexpected/)
assert.throws(()=>meter.measure('bad','(func'),/Unclosed/)
console.log('PASS source lines, nested control bodies, escaped text, duplicate hits and module boundaries')

// Negative controls for both diagnostic runners, including a former exception.
checkLines({lander:{missed:[],covered:2,total:2}})
assert.throws(()=>checkLines({}),/No measured modules/)
assert.throws(()=>checkLines({lander:{missed:[193],covered:1,total:2}}),/lander.watt untested lines 193/)
assert.throws(()=>checkLines({echo:{missed:[],covered:1,total:2}}),/echo.watt statement count/)
console.log('PASS missed lines, inconsistent counts and an empty report fail the coverage gate')

// Execute both spellings of a return path. These probes are ordinary
// zero-result instructions, so live values must remain on the Wasm stack.
const cli=process.env.WATT || (existsSync('../watt/target/debug/watt')?'../watt/target/debug/watt':'watt')
const variants=[]
for(const [name,last] of [['folded','(i32.const 9)'],['stack','i32.const 9']]){
  for(const kind of ['memory','global']){
    const label=name+'_'+kind
    const base=variants.length*4
    const lines=statements(i=>kind==='memory'?
      '(i32.store8 (i32.const '+(base+i)+') (i32.const 1))':
      '(global.set $hits (i32.or (global.get $hits) (i32.const '+(1<<(base+i))+')))')
    const code=lines.measure(label,`(func (export "${label}") (param $v i32) (result i32)
      (test $yes (args 1) (expect 7))
      (if (local.get $v)
        (then (return (i32.const 7))))
      ${last})`)
    variants.push({label,base,lines,kind,code})
  }
}
const data=statements(i=>'(i32.store8 (i32.const '+(32+i)+') (i32.const 1))')
const sequence=data.measure('pair',`(func (export "pair") (result i32) (local $a i32) (local $b i32)
  call $values
  local.set $b local.set $a
  local.get $a
  local.get $b
  i32.sub)`)
const scratch=createBuildScratch('statements')
let g
try {
  const target=scratch.dir+'/variants'
  writeFileSync(target+'.watt',`;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT
(module
  (memory (export "memory") 1)
  (global $hits (export "hits") (mut i32) (i32.const 0))
  (func $values (result i32 i32) (i32.const 55) (i32.const 8))
  ${sequence}
  ${variants.map(v=>v.code).join('\n')})`)
  execFileSync(cli,['build',target+'.watt','-o',target+'.wasm'],{
    stdio:['inherit','inherit','inherit',scratch.fd],env:{...process.env,LLVM_PROFILE_FILE:scratch.dir+'/compiler-%p.profraw'}
  })
  g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(target+'.wasm'))).exports
} finally {
  scratch.close()
}
const bytes=new Uint8Array(g.memory.buffer)
assert.equal(g.pair(),47)
assert.equal(data.count,5)
checkLines(data.report(i=>bytes[32+i]))
for(const {label,base,lines,kind} of variants){
  const report=()=>lines.report(i=>kind==='memory'?bytes[base+i]:g.hits.value&(1<<(base+i)))
  assert.equal(g[label](1),7)
  assert.deepEqual(report()[label],{covered:2,total:3,missed:[5]})
  assert.throws(()=>checkLines(report()),/untested lines 5/)
  assert.equal(g[label](0),9)
  checkLines(report())
}
console.log('PASS folded and stack omissions fail both probe types, two-result calls preserve operand order')
