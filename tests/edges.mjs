// Check boundary cases with WATT suites and test-only exports.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { definitions as select } from './definitions.mjs'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { assemble } from '../scripts/sources.mjs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const options = {
  stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
}
const only = process.argv[2]
assert.ok(process.argv.length === 2 || (process.argv.length === 3 && ['thorn', 'air', 'journal', 'yard', 'guild'].includes(only)),
  'Usage: node tests/edges.mjs [thorn|air|journal|yard|guild]')
mkdirSync('build', {recursive:true})
if (!only) {
  for (const name of ['controller', 'flight']) {
    execFileSync(watt, ['test', `tests/${name}-edges.watt`, '--target', `src/${name}.watt`, '--coverage'], options)
  }
  // The pulse suite covers one export. Keep the 100% threshold across all life support rules.
  execFileSync(watt, ['test', 'src/lifesupport.watt', '--suite', 'tests/pulse-edges.watt', '--coverage'], options)
}

function definitions(file, names, settings) {
  return select(watt, file, names, { ...settings, env: options.env })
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
    definitions('src/pixels.watt', ['clamp']),
    definitions('src/navigation.watt', ['thorn_x', 'thorn_z', 'thorn_mode', 'thorn_aligned']),
    definitions('src/navsave.watt', ['thorn_progress', 'thorn_valid']))
}
if (!only || only === 'air') {
  // Query selects functions. Include the small record-owning module intact.
  copyFileSync('src/lifesupport.watt', 'build/lifesupport.watt')
  probe('air', assemble(['src/cabinfile.watt']).source,
    definitions('src/manifest.watt', ['file_sum', 'cabin_unpack']))
}
if (!only || only === 'journal') {
  probe('journal', definitions('src/register.watt',
    ['book_year_valid', 'book_stamp_valid', 'book_log_valid'], {preamble:true}))
}
if (!only || only === 'yard') {
  probe('yard', definitions('src/shipyard.watt', ['rig_capacity', 'rig_bus', 'rig_config']))
}
if (!only || only === 'guild') {
  probe('guild', definitions('src/guild.watt', ['gd_fits', 'guild_valid']))
}
