import {checkLines} from '../scripts/check-lines.mjs'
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
  .replace('(drop)','@4 (drop)')
  .replace('(local.get $v)','@5 (local.get $v)'))
assert.equal(meter.measure('second','(func (nop))'),'(func @6 (nop))')
assert.equal(meter.count,7)
assert.deepEqual(meter.report(id=>[0,2,3,5].includes(id)),{
  first:{total:6,covered:4,missed:[8,12]},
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
