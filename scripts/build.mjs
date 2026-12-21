import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const sibling = '../watt/target/debug/watt';
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt');
mkdirSync('build', { recursive: true });
mkdirSync('dist', { recursive: true });

// WATT links pure functions with import-source. Only the entry can own memory.
// Assemble the stateful parts into one entry without rewriting the instructions.
function body(name) {
  const source = readFileSync('src/' + name + '.watt', 'utf8').trim();
  const open = source.indexOf('(module');
  if (open < 0 || !source.endsWith(')')) throw Error('Expected module in ' + name);
  return '\n  ;; ' + name + '.watt\n' + source.slice(open + 7, -1)
    .replace(/^\s*\(memory \(export "memory"\) 48 48\)\s*$/m, name === 'sim' ? '$&' : '');
}
for (const name of ['flight','controller']) copyFileSync('src/' + name + '.watt', 'build/' + name + '.watt');
function watt(...args) {
  execFileSync(cli, args, {
    stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
  });
}
const entry = ['sim', 'sky', 'planet', 'nebula', 'jump', 'galaxy', 'models', 'music', 'camera', 'instruments', 'pixels', 'cockpit', 'voyage', 'journal', 'receiver', 'game'].map(body).join('\n');
writeFileSync('build/game.watt', '(module\n' + entry + ')\n');
watt('build', 'build/game.watt', '-o', 'dist/game.wasm');
if (process.argv.includes('--test')) {
  watt('build', 'src/flight.watt', '-o', 'build/flight.wasm');
  for (const file of ['src/flight.watt', 'src/controller.watt', 'build/game.watt']) {
    watt('test', file);
    watt('lint', file, '--strict');
  }
}
const version = createHash('sha256').update(readFileSync('dist/game.wasm'));
for (const name of ['title.png', 'portraits.png', 'index.html', 'host.js']) {
  copyFileSync('web/' + name, 'dist/' + name);
  version.update(readFileSync('dist/' + name));
}
const worker = readFileSync('web/sw.js', 'utf8');
const id = version.update(worker).digest('hex').slice(0, 16);
writeFileSync('dist/sw.js', worker.replaceAll('__VERSION__', id));
console.log('Sunwake ' + id + ' built in dist/');
