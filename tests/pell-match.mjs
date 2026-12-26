// Opt-in comparison of a linked flight controller and its impact forecast.
// The WATT probe imports the game, so bind it here before running its suite.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync} from 'node:fs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const compile = (...args) => execFileSync(watt, args, {stdio:'inherit',
  env:{...process.env, LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}})
const load = path => new WebAssembly.Module(readFileSync(path))
const game = load(process.env.GAME_WASM || 'build/game.wasm')
const source = 'tests/pell-match.watt'
const base = 'build/pell-match'
mkdirSync('build', {recursive:true})
compile('build', source, '-o', base + '.wasm')
compile('test', '--emit-wasm', source, '-o', base + '-suite.wasm', '--report', base + '.json')
const probe = load(base + '.wasm')
const suite = load(base + '-suite.wasm')
const {tests} = JSON.parse(readFileSync(base + '.json'))
assert.ok(tests.length > 0)
assert.deepEqual(WebAssembly.Module.exports(suite).map(item => item.name), tests.map(test => test.export))
function fresh() {
  const instance = new WebAssembly.Instance(game)
  return new WebAssembly.Instance(probe, {game:instance.exports}).exports
}

let failed = 0
for (const test of tests) {
  const run = new WebAssembly.Instance(suite, {target:fresh()}).exports
  if (run[test.export]() === 1) continue
  // Only i32 cases. Replay failures on a fresh instance for the actual value.
  const actual = fresh()[test.target](...test.args)
  console.error(`FAIL ${test.id} expected ${test.expect}, got ${actual}`)
  failed++
}
console.log(`Pell Match WATT: ${tests.length - failed}/${tests.length} passed`)
if (failed) process.exitCode = 1
