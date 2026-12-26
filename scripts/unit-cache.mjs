// Local to one worktree. Never infer success from a file left in build/.
import {spawnSync} from 'node:child_process'
import {createHash, randomUUID} from 'node:crypto'
import {accessSync, constants, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {basename, dirname, join} from 'node:path'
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

function identity(cli,env,flags) {
  if (env.SUNWAKE_CACHE === '0' || flags.includes('--no-cache') ||
      flags.includes('--instrumented') || flags.includes('--full-lines')) return
  // PATH commands and script wrappers can delegate to an unknown binary.
  if (!cli.includes('/')) return
  accessSync(cli,constants.X_OK)
  const executable = readFileSync(cli)
  if (executable.subarray(0,2).toString() === '#!') return
  const tools = ['unit-cache','build','modules','sources','compact','link'].map(name =>
    digest(readFileSync(new URL('./' + name + '.mjs',import.meta.url))))
  const settings = Object.keys(env).filter(k=>k.startsWith('WATT_')).sort().map(k=>[k,env[k]])
  // --test and --ledgers request extra products, not different game bytes.
  const options = flags.filter(f=>f!=='--test' && f!=='--ledgers')
  return digest(JSON.stringify([digest(executable),tools,settings,options,
    process.platform,process.arch,process.version]))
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

// A passing run of this pinned runner prints exactly one line per export.
// Do not cache additional reports, missing results, or diagnostic streams.
function passed(suite,stdout) {
  const names = WebAssembly.Module.exports(new WebAssembly.Module(readFileSync(suite)))
  return names.length>0 && stdout.equals(Buffer.from(names.map(({name})=>'PASS '+name+' (1)\n').join('')))
}

export function unitRunner(cli,env,flags,libraries=gameLibraries) {
  const base = identity(cli,env,flags)
  const stats = {hits:0,misses:0}
  const stamp = () => {
    const s = statSync(cli,{bigint:true})
    return [s.dev,s.ino,s.size,s.ctimeNs].join('/')
  }
  const initial = base && stamp()
  function run(stage,file,args,{output,inputs=[],onFailure}={}) {
    const path = root+'/'+basename(file)+'.'+stage
    // import-source resolves beside the entry, including standalone tests in src/.
    const imports = libraries.map(name=>join(dirname(file),name))
    const key = () => {
      if (!base) return
      if (stamp()!==initial) throw Error('WATT changed during build')
      const files = []
      for (const name of [file,...imports,...inputs]) {
        if (!lstatSync(name,{throwIfNoEntry:false})?.isFile()) return
        const data = readFileSync(name)
        if (name.endsWith('.watt') && !covered(data,libraries)) return
        files.push([name,digest(data)])
      }
      return digest(JSON.stringify([base,stage,args,files]))
    }
    const before = key()
    const bytes = before && load(path,before)
    const valid = data => output ? WebAssembly.validate(data) :
      inputs.length ? passed(inputs[0],data) : data.length===0
    if (bytes && valid(bytes)) {
      if (output) replace(output,bytes)
      else process.stdout.write(bytes)
      stats.hits++
      return
    }
    stats.misses++
    const result = spawnSync(cli,args,{stdio:['ignore','pipe','pipe'],env})
    if (result.stdout?.length) process.stdout.write(result.stdout)
    if (result.stderr?.length) process.stderr.write(result.stderr)
    if (result.error) throw result.error
    if (result.status!==0) {
      onFailure?.(result.stderr.toString())
      throw Error('WATT '+args[0]+' failed for '+file+' ('+(result.signal || result.status)+')')
    }
    if (!before || result.stderr.length || (output && result.stdout.length)) return
    const data = output ? readFileSync(output) : result.stdout
    if (!valid(data) || before!==key()) return
    try {
      mkdirSync(root,{recursive:true})
      replace(path,Buffer.concat([checksum(before,data),data]))
    } catch (error) {
      console.warn('Sunwake cache write skipped',error.code)
    }
  }
  return {run,stats}
}
