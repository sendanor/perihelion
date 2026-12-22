// WATT's compiler uses a fixed token arena. Folded instructions cost two
// extra tokens apiece. Emit equivalent stack syntax for straight-line code
// in the assembled entry, retaining the readable source files for editing.
// Preserve all declarations, test expressions and structured control.
export function compact(source) {
  const forms = [], stack = [forms]
  for (const [t] of source.matchAll(/;;[^\n]*|\(;[^]*?;\)|"(?:\\.|[^"\\])*"|[()]|[^\s()"]+/g)) {
    if (t.startsWith(';;') || t.startsWith('(;')) continue
    if (t === '(') {
      const list = []
      stack.at(-1).push(list)
      stack.push(list)
    } else if (t === ')') {
      if (stack.length === 1) throw Error('Unexpected closing parenthesis')
      stack.pop()
    } else stack.at(-1).push(t)
  }
  if (stack.length !== 1) throw Error('Incomplete WATT expression')
  // Resolve only direct calls and globals in the generated entry. WATT
  // numbers imported source functions in the caller's local namespace.
  // This avoids repeated linear name lookups in the guest compiler.
  const globals = forms.filter(v => v[0] === 'global')
  const funcs = forms.map(v => v[0] === 'import-source' ? v.at(-1) : v)
    .filter(v => v[0] === 'func')
  const indices = list => new Map(list.map((v,i) => [v[1],String(i)]))
  const calls = indices(funcs), slots = indices(globals)
  function resolve(v) {
    for(let i=0;i<v.length;i++) {
      if(Array.isArray(v[i])) resolve(v[i])
      else if(v[i]==='call' && calls.has(v[i+1])) v[i+1]=calls.get(v[i+1])
      else if((v[i]==='global.get' || v[i]==='global.set') && slots.has(v[i+1]))
        v[i+1]=slots.get(v[i+1])
    }
  }
  resolve(forms)
  const folded = v => Array.isArray(v) ? '(' + v.map(folded).join(' ') + ')' : v
  const declarations = new Set(['export','import','type','param','result','local','test'])
  const control = new Set(['if','loop','block','then','else'])
  function expression(v) {
    if (!Array.isArray(v)) return v
    const [op,...args] = v
    if (declarations.has(op)) return folded(v)
    if (control.has(op)) {
      // The condition of a folded if is itself a folded expression.
      return '(' + op + ' ' + args.map(a =>
        op === 'if' && !['then','else'].includes(a[0]) ? folded(a) : expression(a)
      ).join(' ') + ')'
    }
    const operands = args.filter(Array.isArray)
    const immediate = args.filter(a => !Array.isArray(a))
    return [...operands.map(expression),op,...immediate].join(' ')
  }
  return forms.map(v => v[0] === 'func'
    ? '(func ' + v.slice(1).map(expression).join('\n  ') + ')'
    : folded(v)).join('\n')
}
