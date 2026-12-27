// Exercise the gate against the real checker without editing the game or its allowlist.
import {createScratch} from '../scripts/test-scratch.mjs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, openSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const scratch = createScratch('source-lint')
const cwd = scratch.dir
const cli = process.env.SOURCE_WATT || '../watt/target/debug/watt'
const executable = cli.includes('/') ? resolve(cli) : cli
const baseline = cwd + '/scripts/source-lint.txt'
const saved = () => readFileSync(baseline, 'utf8')
function moduleFile(name, body) {
  writeFileSync(cwd + '/src/' + name + '.watt', `;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module
${body}
)
`)
}
function check(body, code, message, source = executable, env = {}) {
  moduleFile('sample', body)
  // Capture diagnostics in the fixture directory even on hosts without nested pipes.
  const log = cwd + '/report.txt'
  const fd = openSync(log, 'w')
  try {
    const result = spawnSync(process.execPath, [resolve('scripts/source-lint.mjs'), '--prune'], {
      cwd, stdio: ['ignore', fd, fd, scratch.fd], env: { ...process.env, ...env, SOURCE_WATT: source, SUNWAKE_LINT_FIXTURE_FD: '3' }
    })
    if (result.error) throw result.error
    const output = readFileSync(log, 'utf8')
    assert.equal(result.status, code, output)
    assert.match(output, message)
  } finally {
    closeSync(fd)
  }
}

try {
  mkdirSync(cwd + '/scripts')
  mkdirSync(cwd + '/src')
  const known = 'src/sample.watt MISSING_DOC $old\n'
  writeFileSync(baseline, known)
  check('(func $old)\n(func $new)', 1, /MISSING_DOC \$new/)
  check('(func $replacement)', 1, /MISSING_DOC \$replacement/)
  check('(func $old (export "value") (result i32) (i32.const 1))', 1, /NO_INLINE_TEST \$old/)
  check('(func (export "value") (result i32) (i32.const 1))', 1, /NO_INLINE_TEST export:value/)
  check(Array.from({ length: 100 }, (_, i) => '(func $fn' + i + ')').join('\n'), 1, /diagnostic limit/)
  check('(func $old)\n(func $two)\n(func $three)', 1, /diagnostic limit/, executable, { WATT_LINT_DIAGNOSTICS: '2' })
  for (const tag of ['TODO', '@todo', 'FIXME', '@fixme'])
    check(';; ' + tag + ': Implement weather\n(func $old)', 1, /document current behavior/)
  check('', 1, /Set SOURCE_WATT/, resolve(cwd, 'missing-compiler'))
  assert.equal(saved(), known)
  check('\n\n(func $old)', 0, /1 MISSING_DOC/)
  assert.equal(saved(), known)
  check(';; TODO: Implement weather\n;; Leave the caller’s state unchanged.\n(func $old)', 0, /1 clean/)
  assert.equal(saved(), '')

  // The diagnostic ceiling applies to each file, even across a clean report.
  const names = Array.from({ length: 50 }, (_, i) => '$fn' + i)
  const body = names.map(name => '(func ' + name + ')').join('\n')
  moduleFile('first', body)
  moduleFile('middle', '')
  const allowed = ['first', 'sample'].map(name =>
    'src/' + name + '.watt MISSING_DOC ' + names.join(' ') + '\n').join('')
  writeFileSync(baseline, allowed)
  check(body, 0, /3 modules, 1 clean, 100 MISSING_DOC/)
  assert.equal(saved(), allowed)
  check('(func $new)', 1, /src\/sample\.watt MISSING_DOC \$new/)
  // Duplicate the anonymous clean middle report instead of the dirty last
  // report. The row count and overall strict status still look correct.
  writeFileSync(cwd + '/duplicate.mjs', `
    const parse = JSON.parse
    let clean
    JSON.parse = (...args) => {
      const report = parse(...args)
      if (report?.diagnostics?.length === 0) clean = report
      return report?.diagnostics?.[0]?.file === 'src/sample.watt' ? clean : report
    }
  `)
  check(body, 1, /Cannot confirm clean report for src\/sample\.watt/, executable,
    { NODE_OPTIONS: '--import=./duplicate.mjs' })
  assert.equal(saved(), allowed)
  // Fail after a partial write in the gate process, after real lint has run.
  writeFileSync(cwd + '/partial.mjs', `
    import fs from 'node:fs'
    import { syncBuiltinESMExports } from 'node:module'
    const write = fs.writeFileSync
    fs.writeFileSync = (path, data, options) => {
      if (!String(path).startsWith('scripts/')) return write(path, data, options)
      write(path, data.slice(0, 10), options)
      throw Error('forced short write')
    }
    syncBuiltinESMExports()
  `)
  check('', 1, /forced short write/, executable, { NODE_OPTIONS: '--import=./partial.mjs' })
  assert.equal(saved(), allowed)
  assert.deepEqual(readdirSync(cwd + '/scripts'), ['source-lint.txt'])
  moduleFile('middle', '(func $broken')
  check(body, 1, /src\/middle\.watt[\s\S]*unclosed parenthesis/)
  assert.equal(saved(), allowed)
  console.log('Source lint rejects new names, new rules, truncated reports and unsupported compilers. Only resolved findings can be pruned.')
} finally {
  scratch.close()
}
