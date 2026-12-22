// Check original module declarations. Linking and compacting discard their comments.
// Run strict on every file. Only two specific kinds of existing debt can be retained.
import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)
const cli = process.env.SOURCE_WATT || '../watt/target/debug/watt'
const baseline = 'scripts/source-lint.txt'
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')

async function lint(file) {
  const source = read(file).split('\n')
  // The compiler accepts any adjacent comment. A work item alone says
  // nothing about the contract implemented by the current function.
  for (const [i,line] of source.entries()) {
    if (!/^\s*\(func\b/.test(line)) continue
    let j=i
    while (j>0 && /^\s*;;/.test(source[j-1])) j--
    if (j<i && source.slice(j,i).every(row=>/^\s*;;+\s*(?:@?(?:TODO|FIXME)\b.*)?$/i.test(row)))
      throw Error(file+':'+(i+1)+': document current behavior alongside task comments')
  }
  const result = await run(cli, ['lint', file, '--style', '--source-only', '--strict'], {
    env: { ...process.env, LLVM_PROFILE_FILE: 'build/source-lint-%p.profraw' }
  }).catch(error => {
    if (error.code !== 1) throw error
    return error
  })
  const messages = result.stdout.trim().split(/\r?\n/).filter(Boolean)
  if (result.stderr || (result.code ?? 0) !== Number(messages.length > 0))
    throw Error(file + ': unexpected strict lint status or diagnostic\n' + result.stderr + result.stdout)
  if (messages.length >= 100) throw Error(file + ': WATT diagnostic limit reached. Resolve findings before retrying.')

  // Lines can move. Require a unique module, rule and declaration name instead.
  const findings = new Set()
  for (const message of messages) {
    const [,path,line,rule] = message.match(/^(.+):(\d+): (MISSING_DOC|NO_INLINE_TEST) /) || []
    if (path !== file) throw Error(message)
    const code = source[line - 1]?.split(';;')[0]
    const match = code?.match(/^\s*\(func\s+(?:(\$[^\s()]+)|\(export\s+"([^"\s]+)"\))/)
    if (!match || code.match(/\(func\s/g).length !== 1) throw Error('Cannot identify one function for ' + message)
    const key = file + ' ' + rule + ' ' + (match[1] || 'export:' + match[2])
    if (findings.has(key)) throw Error('Ambiguous finding ' + key)
    findings.add(key)
  }
  return [...findings]
}

// An older CLI or a checker that silently ignores style must never clear the baseline.
async function checkCompiler() {
  mkdirSync('build', { recursive: true })
  const dir = mkdtempSync('build/source-probe-')
  const file = dir + '/probe.watt'
  try {
    writeFileSync(file, `;; Copyright Sendanor <info@sendanor.fi>
;; SPDX-License-Identifier: FSL-1.1-MIT

(module
  (func $probe (export "probe") (result i32) (call $unlinked)))
`)
    const probe = await lint(file)
    if (probe.length !== 2 || !probe.includes(file + ' MISSING_DOC $probe') || !probe.includes(file + ' NO_INLINE_TEST $probe'))
      throw Error('Expected both style diagnostics for an unlinked export')
  } finally {
    rmSync(dir, { recursive: true })
  }
}

async function main() {
  const options = process.argv.slice(2)
  if (options.length && options.join(' ') !== '--prune') throw Error('Usage: node scripts/source-lint.mjs [--prune]')
  try { await checkCompiler() } catch (error) {
    throw Error('Set SOURCE_WATT to a CLI with lint --style --source-only --strict. ' + error.message)
  }

  const allowed = new Set()
  for (const row of read(baseline).split('\n').filter(Boolean)) {
    const [file,rule,...names] = row.split(' ')
    for (const name of names) allowed.add(file + ' ' + rule + ' ' + name)
  }
  const files = readdirSync('src').filter(name => name.endsWith('.watt')).sort().map(name => 'src/' + name)
  if (!files.length) throw Error('No WATT modules')
  const pending = files.values()
  const findings = []
  async function worker() {
    for (const file of pending) findings.push(...await lint(file))
  }
  await Promise.all([worker(), worker(), worker()])
  const groups = new Map()
  const dirty = new Set()
  const added = []
  for (const key of findings.sort()) {
    if (!allowed.delete(key)) added.push(key)
    const [file,rule,name] = key.split(' ')
    dirty.add(file)
    const prefix = file + ' ' + rule
    groups.set(prefix, (groups.get(prefix) || prefix) + ' ' + name)
  }
  const docs = findings.filter(key => key.includes(' MISSING_DOC ')).length
  console.log(`WATT source lint: ${files.length} modules, ${files.length - dirty.size} clean, ${docs} MISSING_DOC, ${findings.length - docs} NO_INLINE_TEST`)
  if (added.length) throw Error('New WATT source findings\n' + added.join('\n'))
  if (!allowed.size) return
  if (!options.includes('--prune'))
    throw Error('Resolved findings. Run again with --prune to remove them\n' + [...allowed].join('\n'))
  writeFileSync(baseline, [...groups.values()].map(row => row + '\n').join(''))
  console.log('Removed', allowed.size, 'resolved findings')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
