// Check boundary cases with WATT suites and test-only exports.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { assemble } from '../scripts/sources.mjs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const options = {
  stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
}
const only = process.argv[2]
assert.ok(process.argv.length === 2 || (process.argv.length === 3 && ['thorn', 'air'].includes(only)),
  'Usage: node tests/edges.mjs [thorn|air]')
mkdirSync('build', {recursive:true})
if (!only) {
  for (const name of ['controller', 'flight']) {
    execFileSync(watt, ['test', `tests/${name}-edges.watt`, '--target', `src/${name}.watt`, '--coverage'], options)
  }
  // The pulse suite covers one export. Keep the 100% threshold across all life support rules.
  execFileSync(watt, ['test', 'src/lifesupport.watt', '--suite', 'tests/pulse-edges.watt', '--coverage'], options)
}

// Query byte spans in a single revision. A UTF-8 prefix can contain more
// bytes than JS string positions, so slice the original buffer.
function definitions(file, ...names) {
  const input = readFileSync(file)
  const {revision, symbols} = JSON.parse(execFileSync(watt, ['query', file, '--format', 'json'],
    {stdio: ['ignore', 'pipe', 'inherit'], env: options.env}))
  assert.equal(revision, createHash('sha256').update(input).digest('hex'), file + ' changed during query')
  return names.map(name => {
    const matches = symbols.filter(symbol => symbol.name === name)
    assert.equal(matches.length, 1, file + ' must define $' + name + ' once')
    const {start, end} = matches[0].span
    return input.subarray(start, end).toString('utf8')
  }).join('\n')
}

function probe(name, ...bodies) {
  const fixture = readFileSync(`tests/${name}-probes.watt`, 'utf8').trimEnd()
  assert.ok(fixture.endsWith(')'))
  const file = `build/${name}-check.watt`
  writeFileSync(file, [fixture.slice(0, -1), ...bodies, ')', ''].join('\n'))
  execFileSync(watt, ['test', file], options)
}

if (!only || only === 'thorn') {
  probe('thorn',
    definitions('src/pixels.watt', 'clamp'),
    definitions('src/navigation.watt', 'thorn_x', 'thorn_z', 'thorn_mode', 'thorn_aligned'),
    definitions('src/navsave.watt', 'thorn_progress', 'thorn_valid'))
}
if (!only || only === 'air') {
  // Query selects functions. Include the small record-owning module intact.
  copyFileSync('src/lifesupport.watt', 'build/lifesupport.watt')
  probe('air', assemble(['src/cabinfile.watt']).source,
    definitions('src/manifest.watt', 'file_sum', 'cabin_unpack'))
}
