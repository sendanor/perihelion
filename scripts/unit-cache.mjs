// Local to one worktree. Never infer success from a file left in build/.
import {spawnSync} from 'node:child_process'
import {createHash, randomUUID} from 'node:crypto'
import {accessSync, constants, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {basename, dirname, join} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {gameImports} from './modules.mjs'

const root = '.cache/sunwake'
const digest = data => createHash('sha256').update(data).digest('hex')
const gameLibraries = gameImports.map(name => name + '.watt')

// Check every source against the caller's full set of sibling libraries.
// If a future source refers outside that set or uses unfamiliar spelling,
// leave dependency resolution and any diagnostics to the compiler.
function covered(data,libraries) {
  for (const match of data.toString('utf8').matchAll(/import-source(?=[\s();"]|$)(?:\s*"([^"]*)")?/g)) {
    if (!libraries.includes(match[1])) return false
  }
  return true
}

function stamp(path) {
  const s = statSync(path,{bigint:true})
  return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join('/')
}

function identity(cli,env,flags,freshPair) {
  if ((!freshPair && env.SUNWAKE_CACHE === '0') || flags.includes('--no-cache') ||
      flags.includes('--instrumented') || flags.includes('--full-lines')) return
  // PATH commands and script wrappers can delegate to an unknown binary.
  if (!cli.includes('/')) return
  accessSync(cli,constants.X_OK)
  const initial = stamp(cli)
  const executable = readFileSync(cli)
  if (executable.subarray(0,2).toString() === '#!') return
  const tools = ['unit-cache','build','modules','sources','compact','link'].map(name =>
    digest(readFileSync(new URL('./' + name + '.mjs',import.meta.url))))
  const settings = Object.keys(env).filter(k=>k.startsWith('WATT_')).sort().map(k=>[k,env[k]])
  // --test and --ledgers request extra products, not different game bytes.
  const options = flags.filter(f=>f!=='--test' && f!=='--ledgers')
  const compiler = digest(executable)
  return {compiler,initial,key:digest(JSON.stringify([compiler,tools,settings,options,
    process.platform,process.arch,process.version]))}
}

// Keep one successful entry per stage and unit. A single atomic file binds
// the exact inputs to its payload. Truncation or a stale key is a miss.
const checksum = (key,data) => createHash('sha256').update(key).update(data).digest()
function load(path,key) {
  let entry
  try { entry = readFileSync(path) } catch { return }
  const bytes = entry.subarray(32)
  if (checksum(key,bytes).equals(entry.subarray(0,32))) return bytes
}

function replace(path,data) {
  const temp = path + '.' + randomUUID()
  try {
    writeFileSync(temp,data,{flag:'wx'})
    renameSync(temp,path)
  } finally {
    rmSync(temp,{force:true})
  }
}

// The verified c710564 host measures the same ordinary cases from a binary
// pair. Other hosts, metadata-bearing suites and diagnostics need the source.
const pairHost = '107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81'

function plainCases(report,bytes,unit) {
  if (report.implementation_sha256!==unit.hash || report.suite_sha256!==digest(bytes))
    throw Error('WATT test report does not match '+unit.output)
  const suite = new WebAssembly.Module(bytes)
  const names = WebAssembly.Module.exports(suite)
  return report.minimum===null && !Object.keys(report.contracts).length &&
    !WebAssembly.Module.customSections(suite,'watt.tests.v1').length &&
    names.length>0 && names.length===report.tests.length &&
    names.every(({name,kind},i)=>kind==='function' && name===report.tests[i].export &&
      report.tests[i].expect!=null && !report.tests[i].trap && !report.tests[i].generated)
}

export function unitRunner(cli,env,flags,libraries=gameLibraries) {
  env = {...env}
  // A test is always a new execution, including the linked game check.
  delete env.WATT_TEST_CACHE_DIR
  if (flags.includes('--no-cache') || env.SUNWAKE_CACHE==='0') delete env.WATT_BUILD_CACHE_DIR
  // The opt-in experiment reuses only outputs produced by this runner.
  // An input identity allows a comparison, never a persistent hit here.
  const freshPair = env.SUNWAKE_CACHE==='0' && env.SUNWAKE_FRESH_PAIR==='1' &&
    flags.length===1 && flags[0]==='--test'
  const base = identity(cli,env,flags,freshPair)
  const pair = base?.compiler===pairHost && flags.length===1 && flags[0]==='--test' && !env.WATT_BUILD_CACHE_DIR
  const units = new Map()
  const stats = {hits:0,misses:0}
  function checkCompiler() {
    if (base && stamp(cli)!==base.initial) throw Error('WATT changed during build')
  }
  function snapshot(file) {
    if (!base) return
    checkCompiler()
    // import-source resolves beside the entry, including standalone tests in src/.
    const files = [], versions = []
    for (const name of [file,...libraries.map(lib=>join(dirname(file),lib))]) {
      if (!lstatSync(name,{throwIfNoEntry:false})?.isFile()) return
      versions.push(stamp(name))
      const data = readFileSync(name)
      if (!covered(data,libraries)) return
      files.push([name,digest(data)])
    }
    // Detect a write followed by a restore during one run. Only content
    // participates in the persistent key across separate builds.
    return {key:digest(JSON.stringify([base.key,files])),versions}
  }
  function execute(args) {
    checkCompiler()
    stats.misses++
    const spawn = globalThis[Symbol.for('sunwake.timing')]?.spawnSync ?? spawnSync
    const result = spawn(cli,args,{stdio:['ignore','pipe','pipe'],env})
    checkCompiler()
    return result
  }
  function finish(result,args,file,onFailure) {
    if (result.stdout?.length) process.stdout.write(result.stdout)
    if (result.stderr?.length) process.stderr.write(result.stderr)
    if (result.error) throw result.error
    if (result.status!==0) {
      onFailure?.(result.stderr.toString())
      throw Error('WATT '+args[0]+' failed for '+file+' ('+(result.signal || result.status)+')')
    }
  }
  function run(stage,file,args,{output,onFailure,unit}={}) {
    // Only artifacts and quiet lint are reusable. In particular a command
    // which checks a proof or produces a coverage report must always run.
    const reusable = (stage==='build' && args[0]==='build' && output) ||
      (stage==='lint' && args[0]==='lint' && !output) ||
      (stage==='suite' && output && isDeepStrictEqual(args,['test','--emit-wasm',file,'-o',output]))
    if (!reusable) return finish(execute(args),args,file,onFailure)
    const path = root+'/'+basename(file)+'.'+stage
    const before = snapshot(file)
    if (stage==='build') units.delete(file)
    const key = before && digest(JSON.stringify([before.key,stage,args,unit?.hash]))
    const valid = data => output ? WebAssembly.validate(data) : data.length===0
    let bytes = !freshPair && key && load(path,key)
    if (bytes && valid(bytes)) {
      if (output) replace(output,bytes)
      stats.hits++
    } else {
      // Only a verified suite enters the cache under the unit-specific key.
      const report = unit && output+'.'+randomUUID()+'.json'
      try {
        const result = execute(report ? [...args,'--report',report] : args)
        finish(result,args,file,onFailure)
        if (before && !isDeepStrictEqual(before,snapshot(file))) throw Error('WATT inputs changed for '+file)
        if (!key || result.stderr.length || result.stdout.length) return
        bytes = output ? readFileSync(output) : result.stdout
        if (!valid(bytes)) return
        if (report && !plainCases(JSON.parse(readFileSync(report,'utf8')),bytes,unit)) return
      } finally {
        if (report) rmSync(report,{force:true})
      }
      if (!freshPair) try {
        mkdirSync(root,{recursive:true})
        replace(path,Buffer.concat([checksum(key,bytes),bytes]))
      } catch (error) {
        console.warn('Sunwake cache write skipped',error.code)
      }
    }
    if (pair && stage==='build' && isDeepStrictEqual(args,['build',file,'-o',output]))
      units.set(file,{source:before,output,version:stamp(output),hash:digest(bytes)})
    return bytes
  }
  function testUnit(file,suite) {
    const unit = units.get(file)
    function check(bytes) {
      if (unit && (unit.version!==stamp(unit.output) || !isDeepStrictEqual(unit.source,snapshot(file)) ||
          unit.hash!==digest(readFileSync(unit.output)) ||
          (bytes && !bytes.equals(readFileSync(suite))))) throw Error('WATT inputs changed for '+file)
    }
    check()
    const bytes = run('suite',file,['test','--emit-wasm',file,'-o',suite],{output:suite,unit})
    check(bytes)
    const source = ['test',file]
    if (!unit || !bytes) return run('inline',file,source)
    const args = ['test',suite,'--target',unit.output]
    const expected = WebAssembly.Module.exports(new WebAssembly.Module(bytes))
      .map(({name})=>'PASS '+name+' (1)\n').join('')
    const versions = [stamp(suite),stamp(unit.output)]
    const result = execute(args)
    check(bytes)
    if (!isDeepStrictEqual(versions,[stamp(suite),stamp(unit.output)])) throw Error('WATT pair changed for '+file)
    const clean = result.status===0 && !result.stderr.length && result.stdout.equals(Buffer.from(expected))
    if (result.error || result.signal || clean) return finish(result,args,file)
    // Only the source runner has spans and expected values. Show its original
    // diagnostic on failure. A disagreement must never turn a failure green.
    const diagnostic = execute(source)
    if (diagnostic.status!==0) return finish(diagnostic,source,file)
    finish(result,args,file)
    throw Error('WATT test diagnostics differed for '+file)
  }
  return {run,testUnit,stats}
}
