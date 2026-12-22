// Exercise the gate against the real checker without editing the game or its allowlist.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, openSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('build', { recursive: true })
const cwd = mkdtempSync('build/source-lint-test-')
const cli = process.env.SOURCE_WATT || '../watt/target/debug/watt'
const executable = cli.includes('/') ? resolve(cli) : cli
const baseline = cwd + '/scripts/source-lint.txt'
const saved = () => readFileSync(baseline, 'utf8')
function check(body, code, message, source = executable) {
  writeFileSync(cwd + '/src/sample.watt', `;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module
${body}
)
`)
  // Capture diagnostics in the fixture directory even on hosts without nested pipes.
  const log = cwd + '/report.txt'
  const fd = openSync(log, 'w')
  try {
    const result = spawnSync(process.execPath, [resolve('scripts/source-lint.mjs'), '--prune'], {
      cwd, stdio: ['ignore', fd, fd], env: { ...process.env, SOURCE_WATT: source }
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
  for (const tag of ['TODO', '@todo', 'FIXME', '@fixme'])
    check(';; ' + tag + ': Implement weather\n(func $old)', 1, /document current behavior/)
  check('', 1, /Set SOURCE_WATT/, resolve(cwd, 'missing-compiler'))
  assert.equal(saved(), known)
  check('\n\n(func $old)', 0, /1 MISSING_DOC/)
  assert.equal(saved(), known)
  check(';; TODO: Implement weather\n;; Leave the caller’s state unchanged.\n(func $old)', 0, /1 clean/)
  assert.equal(saved(), '')
  console.log('Source lint rejects new names, new rules, truncated reports and unsupported compilers. Only resolved findings can be pruned.')
} finally {
  rmSync(cwd, { recursive: true })
}
