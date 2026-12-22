import { link } from './link.mjs';
import { compact } from './compact.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const sibling = '../watt/target/debug/watt';
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt');
mkdirSync('build', { recursive: true });
mkdirSync('dist', { recursive: true });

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
for (const name of ['flight','controller','samples']) copyFileSync('src/' + name + '.watt', 'build/' + name + '.watt');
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
const bodies = ['sim', 'sky', 'starlight', 'planet', 'nebula', 'jump', 'galaxy', 'models', 'music', 'camera', 'instruments', 'pixels', 'cockpit', 'voyage', 'journal', 'records', 'receiver', 'frontier', 'quarry', 'foundry', 'convoy', 'legacy', 'calendar', 'refit', 'register', 'bookview', 'fitters', 'shipyard', 'intercept', 'dispatch', 'dispatchview', 'customs', 'slipmodel', 'rigview', 'duel', 'refuge', 'contactglass', 'rover', 'world', 'survey', 'crew', 'contact', 'veil', 'manifest', 'ports', 'habitat', 'beacon', 'relic', 'bulletin', 'sight', 'relay', 'drift', 'boundary', 'archive', 'signals', 'garden', 'beyond', 'passage', 'flotilla', 'tides', 'guild', 'watch', 'reach', 'photo', 'descent', 'ascent', 'footprint', 'habmesh', 'regolith', 'skyline', 'landscape', 'groundview', 'siteworks', 'trail', 'trailhud', 'base', 'baseview', 'basehud', 'strata', 'icepath', 'icewalk', 'icehud', 'iceview', 'echo', 'storm', 'flareview', 'cavern', 'underground', 'beacons', 'clearance', 'pilot', 'airglass', 'inspect', 'traces', 'lander', 'charter', 'game'].map(body).join('\n');
const source = [...imports, bodies].join('\n');
// Positioned strings are part of the linear memory ABI. Fail at build time
// if a copy edit would overwrite the next label, glyph or data segment.
const blocks = Array.from(source.matchAll(/\(data\s+\(i32.const (\d+)\)\s*((?:"[^"]*"\s*)+)\)/g), match => {
  const start = Number(match[1]);
  const parts = Array.from(match[2].matchAll(/"([^"]*)"/g), part => part[1]);
  const payload = parts.join('').replace(/\\[a-fA-F0-9]{2}/g, '_');
  return { start, end: start + Buffer.byteLength(payload) };
}).sort((a,b) => a.start-b.start);
for (let i=1; i<blocks.length; i++) {
  if (blocks[i-1].end > blocks[i].start)
    throw Error('Overlapping WATT data blocks at ' + blocks[i-1].start + ' and ' + blocks[i].start);
}
function compile(name, code, target) {
  const sources = [];
  // Keep the larger surface renderer and coverage builds within compiler fuel.
  const plan = {};
  const units = process.argv.includes('--full-lines') ? 6 : process.argv.includes('--instrumented') ? 4 : 3;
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
copyFileSync('build/game.wasm','dist/game.wasm');
// Canonical origin for the static HTML and the share button.
const site = 'https://sunwake.quest';
// The campaign is local state. Index only the canonical game entry point.
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
</urlset>
`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
const version = createHash('sha256').update(readFileSync('build/game.wasm'));
// TODO: Give runtime assets content-based filenames after resolving JS and CSS references. Keep / and sw.js stable.
// TODO: Record how title.png and portraits.png were generated and edited,
// including any reference images and reuse terms, keyed by each PNG's hash.
for (const name of ['title.png', 'portraits.png', 'index.html', 'host.js', 'touch.css', 'touch.js', 'sunwake-eclipse.png', 'sunwake-square.png']) {
  if (name === 'index.html') writeFileSync('dist/' + name, readFileSync('web/' + name, 'utf8').replaceAll('__SITE__',site));
  else copyFileSync('web/' + name, 'dist/' + name);
  version.update(readFileSync('dist/' + name));
}
copyFileSync('LICENSE', 'dist/license.txt');
version.update(readFileSync('dist/license.txt'));
// The host may add a script to HTML. Stamp its template separately
// and require an exact match for each immutable offline response.
const hashes = {};
for (const name of ['license.txt','host.js','touch.js','touch.css','game.wasm','title.png','portraits.png']) {
  hashes[name] = 'sha256-' + createHash('sha256').update(readFileSync('dist/' + name)).digest('base64');
}
const worker = readFileSync('web/sw.js', 'utf8').replace('__ASSET_DIGESTS__',JSON.stringify(hashes));
const id = version.update(worker).digest('hex').slice(0, 16);
writeFileSync('dist/index.html', readFileSync('dist/index.html','utf8').replaceAll('__VERSION__', id));
writeFileSync('dist/sw.js', worker.replaceAll('__VERSION__', id));
console.log('Sunwake ' + id + ' built in dist/');
