// Diagnostic builds only. Give all folded statements beginning on the
// same source line one ID. Operand expressions and declarations do not
// start a statement. Each build supplies its own Wasm probe and hit reader.
import assert from 'node:assert/strict'

const bodies = new Set(['func','loop','block','then','else'])
const skip = new Set(['test','local','param','result','export','import','type'])

export function statements(probe) {
  const files = new Map()
  let count = 0

  function measure(name, source) {
    assert.ok(!files.has(name), 'Already measured ' + name)
    const stack = [], rows = new Map()
    let start = 0, line = 1, out = '', last = 0
    for (const match of source.matchAll(/;;[^\n]*|\(;[^]*?;\)|"(?:\\.|[^"\\])*"|\(\s*([^\s()]+)|\)/g)) {
      const [token,op] = match
      if (token === ')') {
        assert.ok(stack.length, 'Unexpected ) in ' + name)
        stack.pop()
        continue
      }
      if (!op) continue
      for (; start < match.index; start++) if (source[start] === '\n') line++
      if (stack.includes('func') && bodies.has(stack.at(-1)) && !skip.has(op)) {
        if (!rows.has(line)) rows.set(line, count++)
        out += source.slice(last,match.index) + probe(rows.get(line)) + ' '
        last = match.index
      }
      stack.push(op)
    }
    assert.equal(stack.length, 0, 'Unclosed expression in ' + name)
    files.set(name, rows)
    return out + source.slice(last)
  }

  function report(hit) {
    const result = {}
    for (const [name,rows] of files) {
      const missed = []
      for (const [line,id] of rows) if (!hit(id)) missed.push(line)
      result[name] = {total:rows.size, covered:rows.size-missed.length, missed}
    }
    return result
  }

  return {measure, report, get size() { return files.size }, get count() { return count }}
}
