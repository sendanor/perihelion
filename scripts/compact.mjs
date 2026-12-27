// Half-open byte ranges written at runtime.
const reserved = [
  {start:5440000, end:5451124, name:'save staging'},
  {start:5451200, end:5451348, name:'timeline and remaining burns'},
  {start:5451352, end:5451944, name:'active tow and candidate step'},
  {start:5454000, end:5460000, name:'system flight work space'},
  {start:5460000, end:5461024, name:'survey workshops'},
  {start:5636096, end:5636096+640*236*4, name:'view backup'},
  {start:7340032, end:7340032+1280*472*4, name:'HD photo and refit film'}
]

const tokens = /;;[^\n]*|\(;[^]*?;\)|\$?"(?:\\.|[^"\\])*"|[();]|[^\s();"]+/g

// WATT's compiler uses a fixed token arena. Folded instructions cost two
// extra tokens apiece. Emit equivalent stack syntax for straight-line code
// in the assembled entry, retaining the readable source files for editing.
// Preserve all declarations, test expressions and structured control.
export function compact(source, parts = 1) {
  return pack(source, parts)
}

// Replay only on a compiler error. The input byte is relative to the compact
// entry, excluding its module header. Return a JS slice of the assembled source.
export function originalToken(source, parts, unit, entry, byte) {
  if (!Number.isSafeInteger(byte) || byte < 0 || byte >= Buffer.byteLength(entry)) return
  return pack(source, parts, {unit, entry, byte})
}

function pack(source, parts, lookup) {
  const forms = [], stack = [forms]
  for (const match of source.matchAll(tokens)) {
    const t = match[0]
    if (t.startsWith(';;')) continue
    if (t.startsWith('(;')) {
      if (t.includes('(;',2)) throw Error('Unsupported nested block comment')
      continue
    }
    // Reject WATT features that the stack rewrite, dependency scan or
    // fixed-address data merger cannot safely transform.
    if (t.startsWith('$"')) throw Error('Unsupported quoted identifier')
    if (t === 'macro') throw Error('Unsupported WATT macro. Expand before stack conversion and coverage instrumentation.')
    if (t === 'with-object' || t === 'call_indirect') throw Error('Unsupported instruction ' + t)
    if (stack.at(-1)[0] === 'data') {
      if (t.startsWith('$')) throw Error('Unsupported named data')
      if (/\\(?![a-fA-F0-9]{2})/.test(t)) throw Error('Unsupported data escape, use two hex digits')
    }
    if (t === '(') {
      const list = []
      if (lookup) list.origins = []
      stack.at(-1).push(list)
      stack.push(list)
    } else if (t === ')') {
      if (stack.length === 1) throw Error('Unexpected closing parenthesis')
      stack.pop()
    } else {
      const list = stack.at(-1)
      if (list.origins) list.origins[list.length] = {start:match.index, end:match.index+t.length}
      list.push(t)
    }
  }
  if (stack.length !== 1) throw Error('Incomplete WATT expression')
  // WATT resolves named functions and globals. Preserve names in the
  // generated listings. Local names still need remapping before grouping.
  // Import-source aliases occupy entries in the caller's function table.
  const funcs = forms.map(v => v[0] === 'import-source' ? v.at(-1) : v)
    .filter(v => v[0] === 'func')
  const calls = new Map(funcs.map((v,i) => [v[1],i]))
  function resolve(v, locals) {
    if (v[0] === 'func') {
      locals = new Map()
      let nextIndex = 0
      for (let i=0;i<v.length;i++) {
        const d = v[i]
        if (d[0] !== 'param' && d[0] !== 'local') continue
        if (!d[1].startsWith('$')) {
          nextIndex += d.length - 1 // Each anonymous type occupies a slot.
          continue
        }
        if (d.length !== 3 || locals.has(d[1])) throw Error('Invalid local ' + d)
        locals.set(d[1],String(nextIndex++))
        d.splice(1,1)
        d.origins?.splice(1,1)
        if (v[i-1][0] === d[0]) {
          v[i-1].push(d[1])
          v[i-1].origins?.push(d.origins[1])
          v.origins?.splice(i,1)
          v.splice(i--,1)
        }
      }
    }
    for(let i=0;i<v.length;i++) {
      if(Array.isArray(v[i])) resolve(v[i],locals)
      else if (['local.get','local.set','local.tee'].includes(v[i]) && locals?.has(v[i+1]))
        v[i+1]=locals.get(v[i+1])
    }
  }
  resolve(forms)
  // Capture atoms in actual print order only for the failing form. Matching
  // text alone cannot distinguish repeated opcodes or renamed local indices.
  let emitted
  function atom(v,i) {
    if (emitted) emitted.push({text:v[i], origin:v.origins?.[i]})
    return v[i]
  }
  const folded = v => '(' + v.map((a,i)=>Array.isArray(a) ? folded(a) : atom(v,i)).join(' ') + ')'
  const declarations = new Set(['export','import','type','param','result','local','test'])
  const control = new Set(['func','if','loop','block','then','else'])
  function expression(v) {
    const op = v[0]
    if (declarations.has(op)) return folded(v)
    if (control.has(op)) {
      // In flat code the list after offset= is part of the immediate.
      // The condition of a folded if is itself a folded expression.
      return '(' + atom(v,0) + ' ' + v.slice(1).map((a,i)=>{
        if (!Array.isArray(a)) return atom(v,i+1)
        if (v[i] === 'offset=') return folded(a)
        return op === 'if' && !['then','else'].includes(a[0]) ? folded(a) : expression(a)
      }).join(' ') + ')'
    }
    // Keep a folded access intact. Moving (offsetof ...) before its opcode
    // would turn the immediate into a stack operand. WATT checks the syntax.
    if (v.includes('offset=')) return folded(v)
    const fields = v.filter(Array.isArray).map(expression)
    for (let i=0;i<v.length;i++) if (!Array.isArray(v[i])) fields.push(atom(v,i))
    return fields.join(' ')
  }
  // Check parsed segments before merging nearby strings. Fresh memory is
  // zeroed, so padding short gaps preserves all original byte addresses.
  const data = forms.filter(v => v[0] === 'data').map(segment => {
    const [,addr,...parts] = segment
    const literal = addr?.[1]
    const value = Number(literal)
    if (addr?.[0] !== 'i32.const' || addr.length !== 2 || typeof literal !== 'string'
        || !/^(?:[+-]?[0-9]+|0x[0-9a-fA-F]+)$/.test(literal)
        || value < -0x80000000 || value > 0xffffffff
        || parts.some(s => typeof s !== 'string' || !s.startsWith('"')))
      throw Error('Unsupported data at ' + literal)
    // A checked i32 literal addresses memory32 as an unsigned byte offset.
    return {start:value >>> 0, addr, parts}
  }).sort((a,b) => a.start-b.start)
  const grouped = forms.filter(v => v[0] !== 'data')
  let end = -100, length = 0
  for (const segment of data) {
    const {start,addr,parts} = segment
    const raw = parts.map(s => s.slice(1,-1)).join('')
    const bytes = raw.replace(/\\[a-fA-F0-9]{2}/g,'_')
    if (bytes.includes('\\')) throw Error('Unsupported data at ' + start)
    if (!bytes.length) {
      // Empty ranges never collide or add padding. Instantiation still
      // checks their offsets. Only the highest offset can extend the
      // required memory beyond all writes, and data is sorted by offset.
      if (segment === data.at(-1) && start > end) grouped.push(['data',addr,'""'])
      continue
    }
    if (start < end) throw Error('Unsupported or overlapping data at ' + start)
    const next = start + Buffer.byteLength(bytes)
    for (const range of reserved) {
      if (start < range.end && next > range.start)
        throw Error(`WATT data [${start}, ${next}) overlaps reserved ${range.name} [${range.start}, ${range.end})`)
    }
    const gap = start - end
    if (gap <= 9 && length + raw.length < 4096) {
      const prev = grouped.at(-1)
      prev[2] = prev[2].slice(0,-1) + '\\00'.repeat(gap) + raw + '"'
      length += gap * 3 + raw.length
    } else {
      grouped.push(['data',addr,'"' + raw + '"'])
      length = raw.length
    }
    end = next
  }
  // Parentheses delimit list tokens.
  const emit = v => (v[0] === 'func' ? expression(v) : folded(v))
    .replace(/"(?:\\.|[^"\\])*"| (?=\()|(?<=\)) /g,
      token => token === ' ' ? '' : token)
  // Balance code size while preserving a common function table.
  let used=0
  const lines=grouped.map(emit)
  const total=lines.reduce((n,line,i)=>n+(grouped[i][0]==='func'?line.length:0),0)
  const units=Array.from({length:parts},()=>[])
  const owners=new Map()
  grouped.forEach((v,i)=>{
    if(v[0]!=='func') return
    owners.set(v,Math.floor(used*parts/total))
    used+=lines[i].length
  })
  // Each partial build must also run its own embedded tests. Include
  // transitive callees for those cases. The linker checks duplicate bytes.
  const needed=units.map(()=>new Set())
  function visit(v,set) {
    if(!owners.has(v) || set.has(v)) return
    set.add(v)
    function scan(list) {
      for(let i=0;i<list.length;i++){
        if(Array.isArray(list[i])) scan(list[i])
        else if(list[i]==='call') visit(funcs[Number(calls.get(list[i+1]) ?? list[i+1])],set)
      }
    }
    scan(v)
  }
  for(const [v,owner] of owners){
    if(v.some(d=>d[0]==='test')) visit(v,needed[owner])
  }
  grouped.forEach((v,i)=>{
    const line=lines[i]
    if(v[0]!=='func'){
      for(const unit of units) unit.push(line)
      return
    }
    const owner=owners.get(v)
    const signature=v.filter((d,j)=>j===0 || j===1 && typeof d==='string' && d.startsWith('$')
      || ['param','result','export'].includes(d[0]))
    const other=emit([...signature,'unreachable'])
    units.forEach((unit,j)=>{
      if(j===owner) unit.push(line)
      else if(needed[j].has(v)) unit.push(emit(v.filter(d=>d[0]!=='test')))
      else unit.push(other)
    })
  })
  const results=units.map(unit=>unit.join('\n'))
  if (lookup) {
    const {unit, entry} = lookup
    if (results[unit] !== entry) return
    let byte = lookup.byte
    for (const [i,line] of units[unit].entries()) {
      const size = Buffer.byteLength(line)
      if (byte >= size) {
        byte -= size + 1 // newline between forms
        continue
      }
      let form = grouped[i]
      // Merged data and synthetic stubs have no unique source.
      if (form[0] === 'data') return
      if (owners.has(form) && owners.get(form) !== unit) {
        if (!needed[unit].has(form)) return
        const keep = d => d[0] !== 'test'
        const copy = form.filter(keep)
        copy.origins = form.flatMap((d,i)=>keep(d) ? [form.origins[i]] : [])
        form = copy
      }
      emitted = []
      if (emit(form) !== line) return
      let index = 0, cursor = 0, start = 0
      for (const match of line.matchAll(tokens)) {
        const t = match[0]
        if (t === '(' || t === ')') continue
        const item = emitted[index++]
        if (item?.text !== t) return
        start += Buffer.byteLength(line.slice(cursor,match.index))
        cursor = match.index
        if (byte < start) return
        if (byte < start + Buffer.byteLength(t)) return item.origin
      }
      return
    }
    return
  }
  if(parts===1) return results[0]
  // Keep the entry function index space, including import-source aliases.
  // A real definition can compile to exactly the bytes of a stub.
  return results.map((source,j)=>({
    source,
    definitions: funcs.map(v=>!owners.has(v) || owners.get(v)===j || needed[j].has(v))
  }))
}
