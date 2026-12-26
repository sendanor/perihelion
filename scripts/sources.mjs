import { readFileSync } from 'node:fs'
import { originalToken } from './compact.mjs'

// Keep offsets in JS string units through assembly. Only the compiler and
// the external source location use zero-based, half-open UTF-8 byte ranges.
const blank = text => text.replace(/[^\r\n]/g,' ')

// Only attribute a byte the compiler explicitly reports for this input.
// Errors in imported files or without a byte retain the CLI message alone.
export function compilerByte(stderr, file) {
  const hits = [...stderr.matchAll(/(?:^|: )([^:\r\n]+): compiler: invalid or unsupported source near byte (\d+)\r?$/gm)]
  if (hits.length === 1 && hits[0][1] === file) return Number(hits[0][2])
}

export function assemble(files, read = file => readFileSync(file,'utf8')) {
  const imports = new Map(), bodies = []
  for (const file of files) {
    const raw = read(file)
    const open = raw.indexOf('(module')
    const trimmed = raw.trimEnd()
    if (open < 0 || !trimmed.endsWith(')')) throw Error('Expected module in ' + file)
    const base = open + 7
    // Mask removed declarations in place. A hoisted import can point back
    // only if exactly one module contributed that line.
    const body = trimmed.slice(base,-1)
      .replace(/^\s*\(memory \(export "memory"\) 48 48\)\s*$/m, file === 'src/sim.watt' ? '$&' : blank)
      .replace(/^\s*\(memory \(export "memory"\) (109 109|1 1)\)\s*$/m, blank)
      .replace(/^\s*\(import-source "flight.watt" "advance" \(func \$drift .*$/m, blank)
      .replace(/^  \(import-source .*$/gm, (line,i) => {
        imports.set(line,imports.has(line) ? {text:line} : {text:line,file,raw,base:base+i})
        return blank(line)
      })
    // The simulation's longer alias is synthetic. Resume the original
    // coordinates immediately after every substitution.
    let from = 0
    for (const match of body.matchAll(/(?<=\(call )\$drift(?= )/g)) {
      bodies.push({text:body.slice(from,match.index),file,raw,base:base+from})
      bodies.push({text:'$sim_advance'})
      from = match.index + match[0].length
    }
    bodies.push({text:body.slice(from),file,raw,base:base+from}, {text:'\n'})
  }
  const chunks = [...imports.values()].flatMap(item=>[item,{text:'\n'}]).concat(bodies)
  let source = ''
  for (const chunk of chunks) {
    chunk.offset = source.length
    source += chunk.text
  }

  // byte is relative to the compact entry, after the generated header.
  // Ledger probes may append code without any source file.
  function locate({entry, byte, parts = 1, unit = 0, code = source}) {
    if (!code.startsWith(source)) return
    const span = originalToken(code,parts,unit,entry,byte)
    if (!span) return
    const part = chunks.find(c=>c.offset <= span.start && span.end <= c.offset + c.text.length)
    if (!part?.file) return
    const index = part.base + span.start - part.offset
    const before = part.raw.slice(0,index)
    const start = Buffer.byteLength(before)
    const end = start + Buffer.byteLength(source.slice(span.start,span.end))
    const line = before.split('\n').length
    const column = Array.from(before.slice(before.lastIndexOf('\n')+1)).length + 1
    return {file:part.file,line,column,start,end}
  }
  return {source,locate}
}
