import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { compact } from '../scripts/compact.mjs'

const sibling = '../watt/target/debug/watt'
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const dir = 'build/compact'
mkdirSync(dir, {recursive:true})

function compile(name, code) {
  const base = dir + '/' + name
  writeFileSync(base + '.watt', `;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module
${code})
`)
  execFileSync(cli, ['build', base + '.watt', '-o', base + '.wasm'], {
    stdio:'inherit', env:{...process.env, LLVM_PROFILE_FILE:dir + '/compiler-%p.profraw'}
  })
  return new WebAssembly.Instance(new WebAssembly.Module(readFileSync(base + '.wasm'))).exports
}

// Number all parameters first, including each member of an anonymous group.
// Check actual Wasm execution independently of the shape of the generated text.
const source = `
  (func (export "param") (param i32) (param $v i32) (result i32) (local.get $v))
  (func (export "zero") (param i32) (result i32) (local $v i32) (local.get $v))
  (func (export "mixed") (param $a i32) (param i32 i32) (param $b i32)
    (result i32) (local i32 i32) (local $c i32) (local i32)
    (local.set $c (local.get $b))
    (i32.add (local.tee $a (i32.add (local.get $a) (local.get 1))) (local.get 6)))`
const original = compile('original',source)
const reduced = compile('reduced',compact(source))
for (const [name,args,expected] of [
  ['param',[23,47],47],
  ['zero',[23],0],
  ['mixed',[1,2,4,8],11]
]) {
  assert.equal(original[name](...args),expected,name)
  assert.equal(reduced[name](...args),expected,name)
}

for (const [code,error] of [
  ['(macro $square (param $v i32) (result i32) (i32.mul (local.get $v) (local.get $v))) (func ($square (i32.const 5)))',/Unsupported WATT macro/],
  ['(func (with-object $p $T 0 16 (nop)))',/with-object/],
  ['(func (call_indirect (type $T) (i32.const 0)))',/call_indirect/],
  ['(; outer (; inner ;) ;) (func)',/nested block comment/],
  ['(func $"flight time")',/quoted identifier/],
  ['(data $name (i32.const 0) "Hello")',/named data/],
  ['(data (i32.const 0) "Hello\\n")',/data escape/]
]) assert.throws(()=>compact(code),error)
assert.match(compact(';; call_indirect\n(data (i32.const 0) "with-object (;")'),/with-object/)
console.log('PASS original and compact WATT agree on mixed locals, unsupported forms rejected explicitly')

// Pin the two writable ranges independently of the compactor. Check real
// bytes from the compiler at each boundary, including UTF-8 and hex escapes.
for (const [first,after] of [[5440000,5450728],[5460000,5461024],[5636096,6240256],[7340032,9756672]]) {
  const example = `(data (i32.const ${first}) "Q")`
  const safe = `(memory (export "memory") 149)
    ;; ${example}
    (; ${example} ;)
    (data;; the last three bytes before this buffer
      (i32.const ${first-3}) "ä" (; one more byte ;) "\\7f")
    (data (i32.const ${after}) "\\ff")`
  // Empty fragments must not extend padding into the reserved bytes.
  assert.equal(compact(safe + `(data (i32.const ${first+1}) "")`),compact(safe))
  const {memory} = compile('boundary-'+first,compact(safe))
  assert.deepEqual([...new Uint8Array(memory.buffer,first-3,4)], [195,164,127,0])
  assert.deepEqual([...new Uint8Array(memory.buffer,after-1,2)], [0,255])
  for (const bad of [
    example,
    `(data (i32.const  ${first}) "Q")`,
    `(data (i32.const\n ${first}) "Q")`,
    `(data (i32.const (; offset ;) ${after-1}) "Q")`,
    `(data (i32.const ${first-1}) "Q" ;; second byte crosses the boundary
      "\\00")`,
    `(data (i32.const ${first-1}) "ä")`
  ]) assert.throws(()=>compact(bad),/overlaps reserved/)
}
assert.throws(()=>compact('(data (i32.const 12) "AB") (data (i32.const 13) "C")'),/overlapping data/)
console.log('PASS parsed WATT data respects the backup and HD film boundaries')

// A test in unit 0 needs the full transitive implementation from unit 1.
// Execute its own Wasm. A linked result alone could hide a stub here.
for(const [kind,target] of [['named','$inner'],['numbered','2']]){
  const source=`
    (global $counter (mut i32) (i32.const 5))
    (func $outer (export "probe") (result i32)
      (test $across (args) (expect 12))
      (global.set $counter (i32.add (global.get $counter) (i32.const 2)))
      (call ${target}))
    (func $padding (export "padding") (result i32)
      (i32.add (i32.const 4) (i32.const 1)))
    (func $inner (result i32) (call $leaf))
    (func $leaf (result i32) (i32.add (global.get $counter) (i32.const 5)))`
  const [first,second]=compact(source,2)
  assert.ok(second.definitions[2] && second.definitions[3],'targets belong to second unit')
  assert.ok(first.definitions[2] && first.definitions[3],'test closure crosses unit boundary')
  assert.ok(first.source.includes('call '+target))
  assert.ok(first.source.includes('global.set $counter'))
  assert.ok(first.source.includes('global.get $counter'))
  const name='cross-'+kind
  assert.equal(compile(name,first.source).probe(),12)
  execFileSync(cli,['test',dir+'/'+name+'.watt'],{
    stdio:'inherit',env:{...process.env,LLVM_PROFILE_FILE:dir+'/compiler-%p.profraw'}
  })
}
console.log('PASS named and numeric transitive calls across compiler units')
