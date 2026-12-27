import { gameImports } from './modules.mjs';
import { link } from './link.mjs';
import { compact } from './compact.mjs';
import { assemble, compilerByte } from './sources.mjs';
import { unitRunner } from './unit-cache.mjs';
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
for (const name of gameImports) copyFileSync('src/' + name + '.watt', 'build/' + name + '.watt');
// The linked flight model exceeds the pinned compiler's 500M instruction
// default in the first compact unit. This is compiler fuel, never game time.
const env = { WATT_COMPILER_FUEL: '1000000000', ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' };
// Fresh release checks also bypass the CLI's optional artifact cache for
// the source-only probes below, outside the compact unit runner.
if (env.SUNWAKE_CACHE === '0' || process.argv.includes('--no-cache')) {
  delete env.WATT_BUILD_CACHE_DIR;
  delete env.WATT_TEST_CACHE_DIR;
}
const trace = globalThis[Symbol.for('sunwake.timing')];
const phase = trace?.phase ?? ((label, task) => task());
function watt(...args) {
  (trace?.execFileSync ?? execFileSync)(cli, args, { stdio: 'inherit', env });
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
const modules = ['sim', 'cabin', 'cabinfile', 'lock', 'lockview', 'lockglass', 'follow', 'collision', 'sky', 'starlight', 'planet', 'nebula', 'jump', 'galaxy', 'models', 'music', 'camera', 'instruments', 'pixels', 'alarms', 'cockpit', 'voyage', 'journal', 'records', 'lane-motion', 'course', 'citation', 'defence', 'defenceview', 'berth', 'berthcontrol', 'berthview', 'receiver', 'mayday', 'assistance', 'aidsave', 'aidchannel', 'aidview', 'frontier', 'globe', 'quarry', 'foundry', 'convoy', 'legacy', 'calendar', 'refit', 'register', 'bookview', 'fitters', 'shipyard', 'intercept', 'dispatch', 'dispatchview', 'customs', 'slipmodel', 'rigview', 'duel', 'refuge', 'contactglass', 'world', 'survey', 'crew', 'contact', 'veil', 'manifest', 'ports', 'habitat', 'beacon', 'relic', 'bulletin', 'sight', 'relay', 'drift', 'boundary', 'archive', 'signals', 'garden', 'beyond', 'passage', 'flotilla', 'tides', 'guild', 'watch', 'reach', 'photo', 'descent', 'ascent', 'footprint', 'habmesh', 'regolith', 'skyline', 'stormlens', 'landscape', 'finish', 'groundview', 'siteworks', 'trail', 'trailhud', 'base', 'baseview', 'basehud', 'strata', 'icepath', 'icewalk', 'icehud', 'iceview', 'echo', 'storm', 'flareview', 'cavern', 'underground', 'beacons', 'clearance', 'polar', 'pilot', 'airglass', 'inspect', 'traces', 'tower', 'towercontrol', 'towersave', 'towerview', 'overflight', 'groundtrack', 'passview', 'atmosphere', 'tide', 'waypoint', 'surveylog', 'system-catalog', 'system-body', 'system-epoch', 'system-frame', 'gravity', 'system-flight', 'system-impact', 'system-admission', 'system-terminal', 'system-rebound', 'system-clear', 'system-solver', 'system-phase', 'attitude', 'system-arrival', 'system-transit', 'system-legs', 'system-controls', 'system-glass', 'flight-plan', 'timeline-limits', 'sync', 'timeline', 'timefile', 'towfile', 'tow-motion', 'tow-plan', 'tow-radio', 'tow-call', 'tow-session', 'towview', 'camp', 'outcrop', 'wayview', 'lander', 'navplot', 'navigation', 'navcontrol', 'navsave', 'orbitview', 'navhud', 'charter', 'game'];
const cache = unitRunner(cli,env,process.argv.slice(2));
const {source, locate} = assemble(modules.map(name => 'src/' + name + '.watt'));
const prefix = header + '\n(module\n';
function compile(name, code, target) {
  const sources = [];
  // Keep the larger surface renderer and coverage builds within compiler fuel.
  const plan = {};
  const units = process.argv.includes('--full-lines') ? 12 : 6;
  const parts = phase('compact '+name, () => compact(code, units)).map(({source:entry, definitions},i) => {
    const base = 'build/' + name + '-' + i;
    const file = base + '.watt';
    writeFileSync(file, prefix + entry + ')\n');
    sources.push(file);
    const output = base + '.wasm';
    cache.run('build',file,['build',file,'-o',output],{output,onFailure(stderr) {
      const byte = compilerByte(stderr, file);
      if (byte !== undefined) {
        const origin = locate({code, entry, parts:units, unit:i, byte:byte - Buffer.byteLength(prefix)});
        if (origin) console.error('Original WATT: ' + origin.file + ':' + origin.line + ':' + origin.column
          + ' (UTF-8 bytes [' + origin.start + ',' + origin.end + '))');
      }
    }});
    plan[name + '-' + i + '.wasm'] = definitions;
    return {bytes:readFileSync(base + '.wasm'), definitions};
  });
  writeFileSync(target, phase('link '+name, () => link(parts)));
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
  for (const file of ['src/flight.watt', 'src/controller.watt', 'src/samples.watt']) {
    watt('test', file);
    watt('lint', file, '--strict');
  }
  // Test each compact unit before checking the independently linked game.
  const suites = entries.map((file,i) => {
    const suite = 'build/suite-' + i + '.wasm';
    cache.testUnit(file,suite);
    cache.run('lint',file,['lint',file,'--strict']);
    return suite;
  });
  for (const [i,suite] of suites.entries()) {
    const target = 'build/game.wasm';
    cache.run('linked',entries[i],['test',suite,'--target',target]);
  }
}
if (cache.stats.hits) console.error('Sunwake WATT cache',cache.stats.hits,'hits,',cache.stats.misses,'fresh commands');
execFileSync(process.execPath, ['scripts/package.mjs'], {stdio:'inherit'});
