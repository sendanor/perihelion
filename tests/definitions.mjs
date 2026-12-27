import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { assemble } from '../scripts/sources.mjs'

// Query byte spans in a single revision. A UTF-8 prefix can contain more
// bytes than JS string positions, so slice the original buffer.
export function definitions(watt, file, names, {preamble = false, env = process.env, docs = false} = {}) {
  const input = readFileSync(file)
  const {revision, symbols} = JSON.parse(execFileSync(watt, ['query', file, '--format', 'json'],
    {stdio: ['ignore', 'pipe', 'inherit'], env}))
  assert.equal(revision, createHash('sha256').update(input).digest('hex'), file + ' changed during query')
  const functions = names.map(name => {
    const matches = symbols.filter(symbol => symbol.name === name)
    assert.equal(matches.length, 1, file + ' must define $' + name + ' once')
    const {start, end} = matches[0].span
    let left = start
    if (docs) {
      // Keep immediately preceding contract comments for strict WATT lint.
      left = input.lastIndexOf('\n', start) + 1
      while (left) {
        const previous = input.lastIndexOf('\n', left - 2) + 1
        if (!input.subarray(previous, left).toString('utf8').trimStart().startsWith(';;')) break
        left = previous
      }
    }
    return input.subarray(left, end).toString('utf8')
  }).join('\n')
  if (!preamble) return functions
  // Keep the module's own types and records when they precede all functions.
  // Query supplies the first function boundary in the same source revision.
  const first = symbols.reduce((a,b) => a.span.start < b.span.start ? a : b)
  // Exclude the first function's documentation along with the function.
  const doc = Math.min(first.span.start, ...first.fields.map(f => f.span.start))
  const end = doc < first.span.start ? input.lastIndexOf('\n', doc) + 1 : first.span.start
  const prefix = input.subarray(0, end).toString('utf8').trimEnd()
  return assemble([file], () => prefix + '\n\n' + functions + '\n)').source
}
