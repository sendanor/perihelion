import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { compact, originalToken } from '../scripts/compact.mjs'
import { assemble, compilerByte } from '../scripts/sources.mjs'
import {createBuildScratch} from '../scripts/test-scratch.mjs'

const sibling = '../watt/target/debug/watt'
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const scratch = createBuildScratch('compact')
const dir = scratch.dir

const prefix = `;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module
`
function compile(name, code) {
  const base = dir + '/' + name
  writeFileSync(base + '.watt', prefix + code + ')\n')
  execFileSync(cli, ['build', base + '.watt', '-o', base + '.wasm'], {
    stdio:['inherit','inherit','inherit',scratch.fd], env:{...process.env, LLVM_PROFILE_FILE:dir + '/compiler-%p.profraw'}
  })
  return new WebAssembly.Instance(new WebAssembly.Module(readFileSync(base + '.wasm'))).exports
}

try {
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

// A field offset belongs to its load or store. The pinned compiler predates
// this syntax, so check the token stream and source positions directly.
const field = 'offset=(offsetof $Coast $bores)'
const noted = 'offset= (; offset=473 ;) (offsetof $Coast ;; 🧊\n $bores)'
const text = '"offset=(offsetof $Fake $text) ;; (literal)"'
const access = `(record $Coast (size 512) (field $bores i64 offset=472))
  (memory 1)
  (func $test (param $p i32)
  local.get $p i64.load ${noted} align=1 drop
  (i64.store ${field} (local.get $p)
    (i64.load ${noted} (i32.wrap_i64 (i64.load ${field} (local.get $p))))))
  (data (i32.const 0) ${text})`
const listing = compact(access)
assert.match(listing,/local\.get 0 i64\.load offset=\(offsetof \$Coast \$bores\)\s*align=1/)
assert.equal(listing.split('i64.load '+field).length-1,3)
assert.ok(listing.includes('i64.store '+field))
assert.ok(listing.includes(text))
assert.equal(listing,compact(access.replaceAll(noted,field)))
assert.equal(listing.includes('offset=473'),false)
const fields = [...access.matchAll(/\$bores/g)]
for (const [i,match] of [...listing.matchAll(/\$bores/g)].entries()) {
  const start = fields[i].index
  const byte = Buffer.byteLength(listing.slice(0,match.index))
  assert.deepEqual(originalToken(access,1,0,listing,byte),{start,end:start+6})
}
for (const offset of [472,473]) {
  assert.equal(compact(`(func (i64.load offset=${offset} (i32.const 0)))`),
    `(func i32.const 0 i64.load offset=${offset})`)
}
assert.throws(()=>compact('(func (i64.load offset=(offsetof $Coast $bores)'),/Incomplete/)
// Keep malformed immediates visible to the compiler, including the missing field.
const missing = '(i64.load offset=(offsetof $Coast) (i32.const 0))'
assert.ok(compact('(func '+missing+')').includes('i64.load offset=(offsetof $Coast)'))
console.log('PASS named memory offsets, comments, strings and numeric immediates')

// Pin the writable ranges independently of the compactor. Check real
// bytes from the compiler at each boundary, including UTF-8 and hex escapes.
for (const [first,after] of [[5440000,5451124],[5451200,5451348],[5451352,5451944],[5454000,5461024],[5636096,6240256],[7340032,9756672]]) {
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
// A zero-length range inside AB writes nothing. A single byte at the same
// address would overwrite B. An adjoining byte belongs after both letters.
const letters = '(data (i32.const 12) "AB")'
const empty = offset => '(data (i32.const '+offset+') "")'
const page = '(memory (export "memory") 1)\n'
const withEmpty = letters + empty(13)
const rawLetters = compile('empty-original',page+withEmpty)
assert.deepEqual([...new Uint8Array(rawLetters.memory.buffer,12,3)],[65,66,0])
for (const offset of [12,13,14]) {
  assert.equal(compact(letters+empty(offset)),compact(letters))
  assert.equal(compact(empty(offset)+letters),compact(letters))
}
assert.throws(()=>compact(letters+'(data (i32.const 13) "C")'),/overlapping data/)
assert.throws(()=>compact(letters+'(data (i64.const 13) "")'),/Unsupported/)
assert.throws(()=>compact(letters+'(data (i32.const bad) "")'),/Unsupported/)
assert.throws(()=>compact(letters+'(data (i32.const 13 14) "")'),/Unsupported/)
assert.throws(()=>compact(letters+'(data (i32.const 13) 0)'),/Unsupported/)
assert.throws(()=>compact(letters+empty('13.0')),/Unsupported/)
assert.equal(compact(letters+empty('0xD')),compact(letters))
assert.throws(()=>compact(letters+empty(4294967296)),/Unsupported/)
const joined = compile('empty-adjacent',compact(page+withEmpty+'(data (i32.const 14) "C")'))
assert.deepEqual([...new Uint8Array(joined.memory.buffer,12,3)],[65,66,67])

// An active empty segment must still fit at instantiation. The byte after
// the end traps, even with no payload and regardless of declaration order.
for (const [kind,emit] of [['original',code=>code],['compact',compact]]) {
  assert.equal(compile('empty-end-'+kind,emit(page+empty(65536))).memory.buffer.byteLength,65536)
  assert.throws(()=>compile('empty-past-'+kind,emit(page+empty(65537)+letters+empty(13)+empty(65536))),
    WebAssembly.RuntimeError)
  assert.throws(()=>compile('empty-signed-'+kind,emit(page+empty(-1)+letters)),WebAssembly.RuntimeError)
}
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
  const start = source.lastIndexOf('i32.add')
  assert.deepEqual(originalToken(source,2,0,first.source,first.source.lastIndexOf('i32.add')),
    {start,end:start+7},'a copied callee keeps the origin in its defining unit')
  const name='cross-'+kind
  assert.equal(compile(name,first.source).probe(),12)
  execFileSync(cli,['test',dir+'/'+name+'.watt'],{
    stdio:['inherit','inherit','inherit',scratch.fd],env:{...process.env,LLVM_PROFILE_FILE:dir+'/compiler-%p.profraw'}
  })
}
console.log('PASS named and numeric transitive calls across compiler units')

// Two real modules reduced to a type, a local and the departure window.
// The bad subtraction moves behind its operands when emitted as stack code.
const files = {
  'src/clock.watt': prefix + `  (distinct $Year i32)
  (func $home (param $y i32) (result i32)
    (i32.sub (i32.const 2) (local.get $y))))`,
  'src/convoy.watt': prefix + `  ;; Departure window — years 2, 10, 18.
  (func $convoy_window (export "convoy_window") (param $y i32) (result i32)
    (i32.add (local.get $y) (i32.and (i64.sub (i32.const 2) (local.get $y)) (i32.const 7)))))`
}
const mini = assemble(Object.keys(files), file => files[file])
const entry = compact(mini.source)
assert.equal(compile('window',entry.replace('i64.sub','i32.sub')).convoy_window(3),10)
const bad = dir + '/bad-window.watt'
writeFileSync(bad, prefix + entry + ')\n')
const result = spawnSync(cli,['build',bad,'-o',dir + '/bad-window.wasm'],{
  stdio:['ignore','inherit','pipe',scratch.fd], encoding:'utf8',
  env:{...process.env,LLVM_PROFILE_FILE:dir + '/compiler-%p.profraw'}
})
assert.equal(result.status,2,result.stderr)
assert.match(result.stderr,/TYPE_MISMATCH/)
const offset = compilerByte(result.stderr,bad)
assert.equal(offset,281)
const byte = offset - Buffer.byteLength(prefix)
assert.deepEqual(mini.locate({entry,byte}),{file:'src/convoy.watt',line:7,column:39,start:247,end:254})
assert.equal(compilerByte(result.stderr,'other.watt'),undefined)
assert.equal(compilerByte(result.stderr + result.stderr,bad),undefined)
assert.equal(compilerByte('unclosed parenthesis',bad),undefined)
assert.equal(mini.locate({entry:entry.replace('i64.sub','i32.sub'),byte}),undefined)
assert.equal(mini.locate({entry,byte:byte+7}),undefined)

// Reverse the order of identical opcodes. Keep identical local names in
// different directories and a longer generated alias before the failing form.
const second = (prefix + `  (memory (export "memory") 1 1)
  (func $route (param $x i32) (param $y i32) (result i32)
    (call $drift (i32.const 1))
    (; 🛰 ä ;) (i32.sub (i32.sub (local.get $x) (local.get $y)) (local.get $y))))`).replaceAll('\n','\r\n')
const pair = assemble(['left/math.watt','right/math.watt'],file=>
  file.startsWith('left/') ? files['src/convoy.watt'].replace('i64.sub','i32.sub') : second)
const packed = compact(pair.source,2)
assert.deepEqual(packed[1].definitions,[false,true])
const right = packed[1].source
const find = byte => pair.locate({entry:right,byte,parts:2,unit:1})
const body = Buffer.from(right)
const outer = body.lastIndexOf('i32.sub')
const inner = body.lastIndexOf('i32.sub',outer-1)
for (const [where,start,column] of [[inner,Buffer.from(second).lastIndexOf('i32.sub'),25],
                                    [outer,Buffer.from(second).indexOf('i32.sub'),16]]) {
  for (let i=0;i<7;i++)
    assert.deepEqual(find(where+i),{file:'right/math.watt',line:8,column,start,end:start+7})
}
assert.equal(find(body.lastIndexOf('local.get 1')+10).start,Buffer.from(second).lastIndexOf('$y'))
assert.ok(body.includes('$sim_advance') && body.includes('unreachable'))
assert.equal(find(body.indexOf('$sim_advance')),undefined)
assert.equal(find(body.indexOf('unreachable')),undefined)
console.log('PASS WATT compiler bytes map to original UTF-8 tokens across modules, locals and stack order')
} finally {
  scratch.close()
}
