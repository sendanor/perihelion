// Exercise the real CLI on tiny source, suite and target files in a private root.
// Supply a second native WATT executable to check replacement at the same path.
import {createScratch} from '../scripts/test-scratch.mjs'
import assert from 'node:assert/strict'
import child, {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {syncBuiltinESMExports} from 'node:module'
import {closeSync, copyFileSync, mkdirSync, readdirSync, statSync, openSync, readFileSync as read, rmSync, writeFileSync as write} from 'node:fs'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gameImports} from '../scripts/modules.mjs'
import {unitRunner} from '../scripts/unit-cache.mjs'

// The test already instruments spawnSync below. Keep the directory lease
// open in the real WATT children too, including the standalone reader.
function inheritLease(child, sync, fd) {
  const saved = {}
  for (const name of ['spawnSync','execFileSync']) {
    saved[name] = child[name]
    child[name] = (path,args,options={})=>{
      const stdio = options.stdio ?? 'pipe'
      const streams = Array.isArray(stdio) ? stdio : [stdio,stdio,stdio]
      return saved[name](path,args,{...options,stdio:[...streams,fd]})
    }
  }
  sync()
  return ()=>{ Object.assign(child,saved); sync() }
}

const original = process.cwd()
const watt = resolve(process.env.WATT || '../watt/target/debug/watt')
const other = process.argv[2] && resolve(process.argv[2])
const scratch = createScratch('unit-cache')
const root = scratch.dir
const cli = join(root,'watt')
const header = ';; Copyright Sendanor <info@sendanor.fi>\n;; SPDX-License-Identifier: FSL-1.1-MIT\n\n'
const source = 'build/game-1.watt', unit = 'build/game-1.wasm', suite = 'build/suite-1.wasm'
const target = 'build/game.wasm'
const leaf = year => header+'(module (func (export "year") (result i32) (i32.const '+year+')))'
const entry = header+`(module
  (import-source "transfer.watt" "first" (func $first (result i32)))
  (func $next (export "next") (result i32)
    (test $departure (args) (expect 2))
    (call $first)))`
const commands = {
  build: [['build',source,'-o',unit],{output:unit}],
  suite: [['test','--emit-wasm',source,'-o',suite],{output:suite}],
  inline: [['test',source],{}],
  lint: [['lint',source,'--strict'],{}],
  linked: [['test',suite,'--target',target],{}]
}
const runner = (flags=[],env={}) => unitRunner(cli,{...process.env,SUNWAKE_CACHE:'1',SUNWAKE_FRESH_PAIR:'0',...env},flags)

// Keep expected compiler errors out of the parent log.
function attempt(cache,stage,expect='miss',error) {
  const {hits,misses}=cache.stats
  const stdout=process.stdout.write, stderr=process.stderr.write
  let text=''
  process.stdout.write=process.stderr.write=bytes=>{ text+=bytes; return true }
  try {
    const run=()=>cache.run(stage,source,...commands[stage])
    if (error) assert.throws(run,/WATT .* failed/)
    else run()
  } finally {
    process.stdout.write=stdout
    process.stderr.write=stderr
  }
  assert.deepEqual(cache.stats,{hits:hits+Number(expect==='hit'),misses:misses+Number(expect==='miss')},stage)
  if (error) assert.match(text,error)
  else assert.equal(text,['inline','linked'].includes(stage)?'PASS test_next@departure (1)\n':'')
}

// Trace real child invocations. Identical PASS lines alone cannot prove a run.
function checkUnitTests(good,cases) {
  const pinned=createHash('sha256').update(read(cli)).digest('hex')===
    '107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81'
  const binary=['test',suite,'--target',unit], direct=['test',source]
  const run=child.spawnSync
  const sink=process.stdout.write, errors=process.stderr.write
  const calls=[]
  let log='', swapSuite=false, wrongTranscript=false
  function exercise(cache,fail=false) {
    calls.length=0
    log=''
    cache.run('build',source,...commands.build)
    const test=()=>cache.testUnit(source,suite)
    if (fail) assert.throws(test,/WATT test failed/)
    else test()
    const control=run(cli,direct)
    assert.equal(control.status,fail?1:0)
    assert.equal(log,control.stdout.toString()+control.stderr.toString())
  }
  try {
    process.stdout.write=process.stderr.write=bytes=>{ log+=bytes; return true }
    child.spawnSync=(path,args,options)=>{
      calls.push(args)
      const result=run(path,args,options)
      if(swapSuite && args.includes('--emit-wasm')) write(suite,cases)
      if(wrongTranscript && args.includes('--target')) result.stdout=Buffer.from('unexpected output\n')
      return result
    }
    syncBuiltinESMExports()
    const normal=()=>runner(['--test'])
    exercise(normal())
    assert.deepEqual(calls.at(-1),pinned?binary:direct)
    assert.deepEqual(read(unit),good)
    assert.deepEqual(read(suite),cases)
    write(suite,'stale')
    const warm=normal()
    exercise(warm)
    warm.run('linked',source,...commands.linked)
    assert.deepEqual(calls,[pinned?binary:direct,commands.linked[0]])
    assert.deepEqual(read(suite),cases)
    for (const cache of [runner(['--test','--no-cache']),runner(['--test'],{SUNWAKE_CACHE:'0'})]) {
      exercise(cache)
      assert.deepEqual(calls,[commands.build[0],commands.suite[0],direct])
    }
    // Explicit fresh pairing must bypass a populated, byte-identical cache.
    const options={SUNWAKE_CACHE:'0',SUNWAKE_FRESH_PAIR:'1'}
    const fresh=()=>runner(['--test'],options)
    const files=()=>readdirSync('.cache/sunwake').sort().map(file=>{
      const path=join('.cache/sunwake',file)
      return [file,statSync(path,{bigint:true}).ctimeNs,read(path)]
    })
    const untouched=files()
    const trial=fresh()
    exercise(trial)
    assert.equal(trial.stats.hits,0)
    assert.equal(calls.length,3)
    assert.deepEqual(calls[0],commands.build[0])
    assert.deepEqual(calls[1].slice(0,5),commands.suite[0])
    assert.equal(calls[1][5],pinned?'--report':undefined)
    assert.deepEqual(calls[2],pinned?binary:direct)
    assert.deepEqual(read(unit),good)
    assert.deepEqual(read(suite),cases)
    trial.run('lint',source,...commands.lint)
    trial.run('linked',source,...commands.linked)
    assert.deepEqual(calls.slice(3),[commands.lint[0],commands.linked[0]])
    exercise(runner(['--test','--no-cache'],options))
    assert.deepEqual(calls,[commands.build[0],commands.suite[0],direct])
    if(pinned){
      wrongTranscript=true
      assert.throws(()=>exercise(fresh()),/diagnostics differed/)
      wrongTranscript=false
      assert.deepEqual(calls.slice(-2),[binary,direct])
      const rebuilt=fresh()
      rebuilt.run('build',source,...commands.build)
      write(unit,read(unit))
      assert.throws(()=>rebuilt.testUnit(source,suite),/inputs changed/)
    }
    assert.deepEqual(files(),untouched)
    // Same-size transitive change. Restore it and change only the expectation.
    write('build/flight.watt',leaf(3))
    exercise(fresh(),true)
    exercise(normal(),true)
    assert.notDeepEqual(read(unit),good)
    assert.deepEqual(read(suite),cases)
    assert.deepEqual(calls.at(-1),direct)
    if(pinned) assert.deepEqual(calls.at(-2),binary)
    write('build/flight.watt',leaf(2))
    write(source,entry.replace('(expect 2)','(expect 3)'))
    exercise(fresh(),true)
    exercise(normal(),true)
    assert.deepEqual(read(unit),good)
    assert.notDeepEqual(read(suite),cases)
    assert.deepEqual(calls.at(-1),direct)
    write(source,entry.replace('(module',';; @coverage lines >= 100%\n(module'))
    exercise(fresh())
    assert.deepEqual(calls.at(-1),direct)
    exercise(normal())
    assert.deepEqual(calls.at(-1),direct)
    assert.match(log,/PASS coverage/)
    write(source,header+`(module (func (export "divide") (param i32 i32) (result i32)
      (test $zero (args 1 0) (expect (trap integer-divide-by-zero)))
      (i32.div_s (local.get 0) (local.get 1))))`)
    exercise(fresh())
    assert.deepEqual(calls.at(-1),direct)
    exercise(normal())
    assert.deepEqual(calls.at(-1),direct)
    if (pinned) {
      // Substitute a valid passing suite during emission of a different one.
      write(source,entry.replace('(expect 2)','(expect 4)'))
      swapSuite=true
      assert.throws(()=>exercise(fresh()),/report does not match/)
      assert.throws(()=>exercise(normal()),/report does not match/)
      swapSuite=false
      write(source,entry)
      const current=normal()
      current.run('build',source,...commands.build)
      write('build/flight.watt',leaf(3))
      assert.throws(()=>current.testUnit(source,suite),/inputs changed/)
      write('build/flight.watt',leaf(2))
      current.run('build',source,...commands.build)
      write(unit,'stale')
      assert.throws(()=>current.testUnit(source,suite),/inputs changed/)
    }
  } finally {
    child.spawnSync=run
    syncBuiltinESMExports()
    process.stdout.write=sink
    process.stderr.write=errors
    write(source,entry)
    write('build/flight.watt',leaf(2))
    write(unit,good)
    write(suite,cases)
  }
  console.log('PASS live compact and linked tests, source diagnostics, deep import, expectation, coverage and trap')
}

// The standalone reader must follow src/ even when build/ contains an old copy.
// The zero case passes with either dependency. JS observes the changed result.
function checkStandalone() {
  mkdirSync('src')
  write('src/transfer.watt',header+`;; @coverage lines >= 100%
(module
  (import-source "ephemeris.watt" "year" (func $year (result i32)))
  ;; @param count Number of complete periods.
  ;; @returns {i32} Elapsed years.
  (func $elapsed (export "elapsed") (param $count i32) (result i32)
    (test $start (args 0) (expect 0))
    (i32.mul (local.get $count) (call $year))))`)
  const helper=pathToFileURL(join(original,'tests/orbital-module.mjs'))
  const script=`import child from 'node:child_process'
    import {syncBuiltinESMExports} from 'node:module'
    import {orbitalModule} from "${helper}"
    ;(${inheritLease})(child,syncBuiltinESMExports,3)
    console.log("years", (await orbitalModule("transfer"))().elapsed(1))`
  function run(year,hit,enabled='1') {
    const fd=openSync('standalone.log','w')
    let result
    try {
      result=spawnSync(process.execPath,['--input-type=module','-e',script],{
        env:{...process.env,WATT:cli,SUNWAKE_CACHE:enabled},stdio:['ignore',fd,fd]})
    } finally { closeSync(fd) }
    const log=read('standalone.log','utf8')
    assert.equal(result.status,0,log)
    const expected=['PASS coverage 1/1 lines, missing []','PASS test_elapsed@start (1)']
    if(hit)expected.push('Sunwake WATT cache transfer 2 of 2 lint/build hits')
    expected.push('years '+year)
    assert.deepEqual(log.trimEnd().split(/\r?\n/),expected)
  }
  write('src/ephemeris.watt',leaf(2))
  copyFileSync('src/ephemeris.watt','build/ephemeris.watt')
  run(2,false)
  rmSync('build/transfer.wasm')
  run(2,true)
  write('src/ephemeris.watt',leaf(3))
  run(3,false)
  run(3,false,'0')
  console.log('PASS standalone lint and build, live coverage, dependency change and bypass')
}

const restore = inheritLease(child,syncBuiltinESMExports,scratch.fd)
try {
  process.chdir(root)
  copyFileSync(watt,cli)
  mkdirSync('build')
  for (const lib of gameImports) write('build/'+lib+'.watt',header+'(module)')
  write('build/flight.watt',leaf(2))
  write('build/transfer.watt',header+`(module
    (import-source "flight.watt" "year" (func $year (result i32)))
    (func (export "first") (result i32) (call $year)))`)
  write(source,entry)
  const cache=runner()
  attempt(cache,'build')
  attempt(cache,'suite')
  const good=read(unit), cases=read(suite)
  write(target,good)
  for(const name of ['inline','lint','linked']) attempt(cache,name)
  rmSync(unit)
  write(suite,'stale')
  for(const name of Object.keys(commands)) attempt(cache,name,['inline','linked'].includes(name)?'miss':'hit')
  assert.deepEqual(read(unit),good)
  assert.deepEqual(read(suite),cases)

  // A changed target must fail even after restoring its source graph.
  write('build/flight.watt',leaf(3))
  attempt(cache,'build')
  assert.notDeepEqual(read(unit),good)
  write(target,read(unit))
  write('build/flight.watt',leaf(2))
  for(let i=0;i<2;i++) attempt(cache,'linked','miss',/FAIL test_next@departure/)
  write(target,good)
  attempt(cache,'linked')

  // Change only the expected value. Then isolate the suite byte dependency.
  write(source,entry.replace('(expect 2)','(expect 3)'))
  attempt(cache,'suite')
  assert.notDeepEqual(read(suite),cases)
  write(unit,good)
  attempt(cache,'inline','miss',/FAIL test_next@departure/)
  write(source,entry)
  attempt(cache,'linked','miss',/FAIL test_next@departure/)
  write(suite,cases)
  attempt(cache,'inline')
  attempt(cache,'linked')
  attempt(runner([],{WATT_TEST_CASES:'0'}),'linked','miss',/WATT_TEST_CASES/)

  write(source,entry.replace('call $first','call $missing'))
  attempt(cache,'build','miss',/missing|unknown|undefined/i)
  assert.deepEqual(read(unit),good)
  write(source,entry)
  attempt(cache,'build')
  const path='.cache/sunwake/game-1.watt.build'
  const saved=read(path)
  write(path,saved.subarray(0,-1))
  attempt(cache,'build')
  assert.deepEqual(read(path),saved)
  attempt(runner(['--no-cache']),'build')
  attempt(runner([],{SUNWAKE_CACHE:'0'}),'linked')
  write('build/flight.watt',leaf(3))
  attempt(runner([],{SUNWAKE_CACHE:'0'}),'build')
  assert.notDeepEqual(read(unit),good)
  attempt(runner(['--instrumented']),'build')
  assert.deepEqual(read(path),saved)
  write('build/flight.watt',leaf(2))
  attempt(cache,'build','hit')
  assert.deepEqual(read(unit),good)
  commands.build[0].push('--root','.')
  attempt(cache,'build')
  commands.build[0].splice(-2)
  attempt(cache,'build')

  copyFileSync('build/transfer.watt','build/outside.watt')
  write(source,entry.replace('transfer.watt','outside.watt'))
  for(let i=0;i<2;i++) attempt(cache,'build')
  write(source,entry)
  attempt(cache,'build','hit')
  // A byte-identical checkout matches. Editing either tool must miss even
  // when this input still produces the same Wasm.
  mkdirSync('scripts')
  for(const name of ['unit-cache','build','modules','sources','compact','link']){
    const file='scripts/'+name+'.mjs'
    copyFileSync(join(original,file),file)
  }
  const isolated=await import(pathToFileURL(resolve('scripts/unit-cache.mjs')))
  const runCopy=()=>isolated.unitRunner(cli,{...process.env,SUNWAKE_CACHE:'1'},[])
  attempt(runCopy(),'build','hit')
  for(const file of ['scripts/compact.mjs','scripts/link.mjs']){
    write(file,'\n',{flag:'a'})
    attempt(runCopy(),'build')
  }
  attempt(cache,'build')
  checkUnitTests(good,cases)
  checkStandalone()
  if(other) {
    assert.ok(!read(other).equals(read(cli)),'Use two distinct compiler binaries')
    copyFileSync(other,cli)
    attempt(runner(),'build')
    attempt(runner(),'linked')
    console.log('PASS compiler and runner replacement at the same path')
  }
  console.log('PASS cached unit, imports, lint, live tests, flags, bypass, failed inputs and repair')
} finally {
  restore()
  process.chdir(original)
  scratch.close()
}
