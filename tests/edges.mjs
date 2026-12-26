// Check boundary cases with WATT suites and test-only exports.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const options = {
  stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
}
for (const name of ['controller', 'flight']) {
  execFileSync(watt, ['test', `tests/${name}-edges.watt`, '--target', `src/${name}.watt`, '--coverage'], options)
}

// The pulse suite covers one export. Keep the 100% threshold across all life support rules.
execFileSync(watt, ['test', 'src/lifesupport.watt', '--suite', 'tests/pulse-edges.watt', '--coverage'], options)

// Keep Thorn's validator private. WATT reports byte spans in a specific
// source revision, including any UTF-8 text preceding the definitions.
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

const probe = readFileSync('tests/thorn-probes.watt', 'utf8').trimEnd()
assert.ok(probe.endsWith(')'))
mkdirSync('build', {recursive:true})
writeFileSync('build/thorn-check.watt', [
  probe.slice(0, -1),
  definitions('src/pixels.watt', 'clamp'),
  definitions('src/navigation.watt', 'thorn_x', 'thorn_z', 'thorn_mode', 'thorn_aligned'),
  definitions('src/navsave.watt', 'thorn_progress', 'thorn_valid'),
  ')', ''
].join('\n'))
execFileSync(watt, ['test', 'build/thorn-check.watt'], options)
