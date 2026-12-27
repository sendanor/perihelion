// Check original module declarations. Linking and compacting discard their comments.
// Run strict on every file. Only two specific kinds of existing debt can be retained.
import {createBuildScratch} from './test-scratch.mjs'
import { execFile, spawnSync } from 'node:child_process'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'
import { readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'

// Preserve each live lease while the compiler reads that directory. The
// isolated gate test supplies its own outer lease on descriptor three.
const execute = promisify(execFile)
const leases = process.env.SUNWAKE_LINT_FIXTURE_FD === '3' ? [3] : []
async function run(command,args,options) {
  if (!leases.length) return execute(command,args,options)
  const result = spawnSync(command,args,{
    ...options, encoding:'utf8', stdio:['ignore','pipe','pipe',...leases]
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw Object.assign(Error('WATT ' + args.join(' ') + '\n' + result.stderr),result,{code:result.status})
  return result
}
const cli = process.env.SOURCE_WATT || '../watt/target/debug/watt'
const baseline = 'scripts/source-lint.txt'
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const flags = ['--style', '--source-only', '--strict']
const lintOptions = {
  env: { ...process.env, LLVM_PROFILE_FILE: 'build/source-lint-%p.profraw' },
  maxBuffer: 8 * 1024 * 1024 // JSON for all modules. Limit findings per file below.
}

// TODO(R09): Close outstanding WATT contracts and test every rule at its owner.
function readModule(file) {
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
  return source
}

async function batch(files, probe) {
  try {
    return await run(cli, ['lint', '--batch', ...flags, '--json', '--', ...files], lintOptions)
  } catch (error) {
    if (error.code === 1) return error
    // Parser failures can omit both the file name and its JSON report.
    // Narrow the failure for diagnostics only. Never accept a failed batch.
    if (error.code === 2 && !probe) {
      if (files.length === 1) await run(cli, ['lint', files[0], ...flags], lintOptions)
      else {
        const mid = Math.floor(files.length / 2)
        await batch(files.slice(0, mid))
        await batch(files.slice(mid))
      }
    }
    throw error
  }
}

function findingsFor(file, source, report) {
  const parsed = JSON.parse(report)
  const { diagnostics, omitted } = parsed
  if (Object.hasOwn(parsed, 'error') || !Array.isArray(diagnostics) || !Number.isInteger(omitted))
    throw Error(file + ': invalid WATT lint report')
  if (omitted !== 0 || diagnostics.length >= 100)
    throw Error(file + ': WATT diagnostic limit reached. Resolve findings before retrying.')

  // Lines can move. Require a unique module, rule and declaration name instead.
  const findings = new Set()
  for (const diagnostic of diagnostics) {
    const { file: path, code: rule, span } = diagnostic
    const line = span?.line
    const message = path + ':' + line + ': ' + rule + ' ' + diagnostic.message
    if (path !== file || !Number.isSafeInteger(line) || line < 1 || typeof diagnostic.message !== 'string'
        || !Number.isSafeInteger(span.column) || span.column < 1
        || !Number.isSafeInteger(span.start) || span.start < 0
        || !Number.isSafeInteger(span.end) || span.end <= span.start
        || !['MISSING_DOC', 'NO_INLINE_TEST'].includes(rule))
      throw Error(message)
    const code = source[line - 1]?.split(';;')[0]
    const match = code?.match(/^\s*\(func\s+(?:(\$[^\s()]+)|\(export\s+"([^"\s]+)"\))/)
    if (!match || code.match(/\(func\s/g).length !== 1) throw Error('Cannot identify one function for ' + message)
    const key = file + ' ' + rule + ' ' + (match[1] || 'export:' + match[2])
    if (findings.has(key)) throw Error('Ambiguous finding ' + key)
    findings.add(key)
  }
  return [...findings]
}

async function lint(files, probe = false) {
  const sources = files.map(readModule)
  const result = await batch(files, probe)
  // Even a clean file has one report. A missing row must never prune debt.
  const reports = result.stdout.trimEnd().split(/\r?\n/)
  if (result.stderr || reports.length !== files.length)
    throw Error('Expected one WATT lint report per module\n' + result.stderr)
  const findings = files.flatMap((file, i) => findingsFor(file, sources[i], reports[i]))
  if ((result.code ?? 0) !== Number(findings.length > 0))
    throw Error('Unexpected strict lint status')
  return findings
}

// An older CLI or a checker that silently ignores style must never clear the baseline.
async function checkCompiler() {
  const scratch = createBuildScratch('source-probe')
  const {dir} = scratch
  leases.push(scratch.fd)
  const file = dir + '/probe.watt'
  const clean = dir + '/clean.watt'
  const header = ';; Copyright Sendanor <info@sendanor.fi>\n;; SPDX-License-Identifier: FSL-1.1-MIT\n\n'
  try {
    writeFileSync(file, header + `(module
  (func $probe (export "probe") (result i32) (call $unlinked)))
`)
    writeFileSync(clean, header + '(module)\n')
    const probe = await lint([file, clean], true)
    if (probe.length !== 2 || !probe.includes(file + ' MISSING_DOC $probe') || !probe.includes(file + ' NO_INLINE_TEST $probe'))
      throw Error('Expected both style diagnostics for an unlinked export')
  } finally {
    leases.pop()
    scratch.close()
  }
}

// A short write or a flush failure must leave the previous list intact.
// The temporary file and destination share a directory for atomic rename.
function replaceBaseline(text) {
  const temp = baseline + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, text, { flag: 'wx', mode: statSync(baseline).mode, flush: true })
    renameSync(temp, baseline)
  } catch (error) {
    if (error.code !== 'EEXIST') rmSync(temp, { force: true })
    throw error
  }
}

async function main() {
  const options = process.argv.slice(2)
  if (options.length && options.join(' ') !== '--prune') throw Error('Usage: node scripts/source-lint.mjs [--prune]')
  try { await checkCompiler() } catch (error) {
    throw Error('Set SOURCE_WATT to a CLI with lint --batch --style --source-only --strict --json. ' + error.message)
  }

  const allowed = new Set()
  for (const row of read(baseline).split('\n').filter(Boolean)) {
    const [file,rule,...names] = row.split(' ')
    for (const name of names) allowed.add(file + ' ' + rule + ' ' + name)
  }
  const files = readdirSync('src').filter(name => name.endsWith('.watt')).sort().map(name => 'src/' + name)
  if (!files.length) throw Error('No WATT modules')
  const findings = await lint(files)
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
  // A clean batch row carries no path. Before dropping a module's last
  // exception, confirm that file with the independent single-file command.
  const resolved = new Set([...allowed].map(key => key.split(' ')[0]))
  for (const file of files) {
    if (!resolved.has(file) || dirty.has(file)) continue
    const report = await run(cli, ['lint', file, ...flags], lintOptions).catch(error => {
      throw Error('Cannot confirm clean report for ' + file + '\n' + (error.stdout || error.message))
    })
    if (report.stdout || report.stderr) throw Error('Unexpected single-file lint output for ' + file)
  }
  replaceBaseline([...groups.values()].map(row => row + '\n').join(''))
  console.log('Removed', allowed.size, 'resolved findings')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
