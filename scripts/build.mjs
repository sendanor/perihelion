import { gameImports } from './modules.mjs';
import { link } from './link.mjs';
import { compact } from './compact.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const sibling = '../watt/target/debug/watt';
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt');
mkdirSync('build', { recursive: true });

const header = ';; Copyright Sendanor <info@sendanor.fi>\n;; SPDX-License-Identifier: FSL-1.1-MIT\n';
for (const dir of ['src', 'tests']) {
  if (!existsSync(dir)) continue; // An instrumented build copies only src.
  for (const path of readdirSync(dir, {recursive:true})) {
    if (path.endsWith('.watt') && !readFileSync(dir + '/' + path, 'utf8').replaceAll('\r\n', '\n').startsWith(header))
      throw Error('Missing Sendanor copyright or FSL-1.1-MIT header in ' + dir + '/' + path);
  }
}

// WATT links pure functions with import-source. Only the entry can own memory.
// Assemble stateful parts first, then emit compact stack syntax for the compiler.
const imports = new Set();
function body(name) {
  const source = readFileSync('src/' + name + '.watt', 'utf8').trim();
  const open = source.indexOf('(module');
  if (open < 0 || !source.endsWith(')')) throw Error('Expected module in ' + name);
  return '\n  ;; ' + name + '.watt\n' + source.slice(open + 7, -1)
    .replace(/^\s*\(memory \(export "memory"\) 48 48\)\s*$/m, name === 'sim' ? '$&' : '')
    .replace(/^\s*\(memory \(export "memory"\) (109 109|1 1)\)\s*$/m, '')
    .replace(/^\s*\(import-source "flight.watt" "advance" \(func \$drift .*$/m, '')
    // Collect each single-line import once before assembling the bodies.
    .replace(/^  \(import-source .*$/gm, line => { imports.add(line); return ''; })
    .replaceAll('(call $drift ', '(call $sim_advance ');
}
for (const name of gameImports) copyFileSync('src/' + name + '.watt', 'build/' + name + '.watt');
function watt(...args) {
  execFileSync(cli, args, {
    stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
  });
}
if (process.argv.includes('--test') || process.argv.includes('--surface')) {
  // Probe the actual source record and live globals without shipping test
  // exports. Pin the v6 archive layout independently of both definitions.
  const layout = {position:0,velocity:24,target:48,burn:72,reserve:96,heat:104,automatic:112,contact:116};
  const descent = readFileSync('src/descent.watt','utf8').trim();
  const probes = ['(func (export "flight_size") (result i32) (test (args) (expect 120)) (sizeof $FlightState))'];
  for (const [field,offset] of Object.entries(layout)) {
    probes.push(`(func (export "offset_${field}") (result i32) (test (args) (expect ${offset}))
      (offsetof $FlightState $${field}))`);
    probes.push(`(func (export "address_${field}") (result i32) (test (args) (expect ${7102304+offset}))
      (global.get $${field}))`);
  }
  writeFileSync('build/flight-layout.watt', descent.slice(0,-1) + '\n' + probes.join('\n') + ')\n');
  // Test the same integrator and placement rules in isolation before linking.
  for (const name of ['footprint', 'descent']) {
    const file = 'src/' + name + '.watt';
    watt('build', file, '-o', 'build/' + name + '.wasm');
    watt('test', name === 'descent' ? 'build/flight-layout.watt' : file);
    watt('lint', file, '--strict');
    execFileSync(process.execPath, ['tests/' + name + '.mjs'], {stdio:'inherit'});
  }
}
if (process.argv.includes('--surface') && !process.argv.includes('--test')) process.exit(0);
const bodies = ['sim', 'cabin', 'cabinfile', 'lock', 'lockview', 'lockglass', 'follow', 'collision', 'sky', 'starlight', 'planet', 'nebula', 'jump', 'galaxy', 'models', 'music', 'camera', 'instruments', 'pixels', 'alarms', 'cockpit', 'voyage', 'journal', 'records', 'course', 'citation', 'defence', 'defenceview', 'berth', 'berthcontrol', 'berthview', 'receiver', 'mayday', 'assistance', 'aidsave', 'aidchannel', 'aidview', 'frontier', 'globe', 'quarry', 'foundry', 'convoy', 'legacy', 'calendar', 'refit', 'register', 'bookview', 'fitters', 'shipyard', 'intercept', 'dispatch', 'dispatchview', 'customs', 'slipmodel', 'rigview', 'duel', 'refuge', 'contactglass', 'rover', 'world', 'survey', 'crew', 'contact', 'veil', 'manifest', 'ports', 'habitat', 'beacon', 'relic', 'bulletin', 'sight', 'relay', 'drift', 'boundary', 'archive', 'signals', 'garden', 'beyond', 'passage', 'flotilla', 'tides', 'guild', 'watch', 'reach', 'photo', 'descent', 'ascent', 'footprint', 'habmesh', 'regolith', 'skyline', 'stormlens', 'landscape', 'groundview', 'siteworks', 'trail', 'trailhud', 'base', 'baseview', 'basehud', 'strata', 'icepath', 'icewalk', 'icehud', 'iceview', 'echo', 'storm', 'flareview', 'cavern', 'underground', 'beacons', 'clearance', 'pilot', 'airglass', 'inspect', 'traces', 'tower', 'towercontrol', 'towersave', 'towerview', 'overflight', 'groundtrack', 'passview', 'atmosphere', 'waypoint', 'wayview', 'lander', 'navplot', 'navigation', 'navcontrol', 'navsave', 'orbitview', 'navhud', 'charter', 'game'].map(body).join('\n');
const source = [...imports, bodies].join('\n');
// Positioned strings are part of the linear memory ABI. Fail at build time
// if a copy edit would overwrite the next label, glyph or data segment.
const blocks = Array.from(source.matchAll(/\(data\s+\(i32.const (\d+)\)\s*((?:"[^"]*"\s*)+)\)/g), match => {
  const start = Number(match[1]);
  const parts = Array.from(match[2].matchAll(/"([^"]*)"/g), part => part[1]);
  const payload = parts.join('').replace(/\\[a-fA-F0-9]{2}/g, '_');
  return { start, end: start + Buffer.byteLength(payload) };
});
// HD photo and refit write 1,280 × 472 RGBA pixels here at runtime.
blocks.push({start:7340032, end:7340032+1280*472*4})
blocks.sort((a,b) => a.start-b.start)
for (let i=1; i<blocks.length; i++) {
  if (blocks[i-1].end > blocks[i].start)
    throw Error('Overlapping WATT data blocks at ' + blocks[i-1].start + ' and ' + blocks[i].start);
}
function compile(name, code, target) {
  const sources = [];
  // Keep the larger surface renderer and coverage builds within compiler fuel.
  const plan = {};
  const units = process.argv.includes('--full-lines') ? 10 : process.argv.includes('--instrumented') ? 6 : 5;
  const parts = compact(code, units).map(({source:entry, definitions},i) => {
    const base = 'build/' + name + '-' + i;
    const file = base + '.watt';
    writeFileSync(file, header + '\n(module\n' + entry + ')\n');
    sources.push(file);
    watt('build', file, '-o', base + '.wasm');
    plan[name + '-' + i + '.wasm'] = definitions;
    return {bytes:readFileSync(base + '.wasm'), definitions};
  });
  writeFileSync(target, link(parts));
  writeFileSync('build/' + name + '.link.json', JSON.stringify(plan));
  return sources;
}
const entries = compile('game', source, 'build/game.wasm');
if (process.argv.includes('--test') || process.argv.includes('--ledgers')) {
  watt('build', 'src/flight.watt', '-o', 'build/flight.wasm');
  // Expose internal ledger queries and commands only in the test build.
  compile('ledger', source + `
    (func (export "clear_depth") (call $clear_view_depth))
    (func (export "save_axes") (call $save_view_axes))
    (func (export "restore_axes") (call $restore_view_axes))
    (func (export "deck_end") (param i32 i32 i32) (result i32)
      (call $echo_end (local.get 0) (local.get 1) (local.get 2)))
    (func (export "catalog_at") (param i32) (result i32) (call $relay_rank (local.get 0)))
    (func (export "estimate") (param i32 f64) (result i32)
      (call $wx_estimate (local.get 0) (local.get 1)) (global.get $wx_eta))
    (func (export "attempt") (param i32 f64) (call $land_attempt (local.get 0) (local.get 1)))
    (func (export "route_warning") (result i32) (global.get $warning))
    (func (export "balance") (result i32) (call $credits))
    (func (export "act") (param $action i32) (call $voy_act (local.get $action)))
    (func (export "trigger") (result i32) (call $expose))
  `, 'build/ledger.wasm');
}
if (process.argv.includes('--test')) {
  for (const file of ['src/flight.watt', 'src/controller.watt', 'src/samples.watt', ...entries]) {
    watt('test', file);
    watt('lint', file, '--strict');
  }
  // A test that passes inside a compiler unit can still expose a link error.
  // Compile its assertions separately and replay on the exact shipping bytes.
  for (const [i,file] of entries.entries()) {
    const suite = 'build/suite-' + i + '.wasm';
    watt('test', '--emit-wasm', file, '-o', suite);
    watt('test', suite, '--target', 'build/game.wasm');
  }
}
execFileSync(process.execPath, ['scripts/package.mjs'], {stdio:'inherit'});
