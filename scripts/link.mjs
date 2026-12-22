// Each WATT build has the same declarations, index spaces and data.
// A function owned by another part has one unreachable instruction.
// Only copy complete WATT-emitted bodies. Reject any other ABI change.
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

function leb(value, width = 1) {
  const bytes = []
  do {
    const low = value & 127
    value >>>= 7
    bytes.push(value || bytes.length+1<width ? low | 128 : low)
  } while (value || bytes.length<width)
  return Buffer.from(bytes)
}

function inspect(bytes) {
  assert.ok(WebAssembly.validate(bytes), 'Invalid WATT object')
  let pos = 8
  function uint() {
    let n=0
    for(let shift=0;shift<=28;shift+=7){
      const b=bytes[pos++]
      n |= (b&127)<<shift
      if(b<128) return n>>>0
    }
    throw Error('Bad section length')
  }
  while(pos < bytes.length) {
    const start=pos, tag=bytes[pos++], size=uint(), end=pos+size
    if(tag===10) {
      const bodies=[]
      const count=uint()
      for(let i=0;i<count;i++){
        const length=uint()
        bodies.push(bytes.subarray(pos,pos+length))
        pos+=length
      }
      assert.equal(pos,end)
      return { prefix:bytes.subarray(0,start), bodies, suffix:bytes.subarray(end) }
    }
    pos=end
  }
  throw Error('No WATT code section')
}

// The self-hosted compiler may append one i32 scratch local.
const placeholders = [Buffer.from([0,0,11]), Buffer.from([1,1,127,0,11])]
export function link(units) {
  const parts=units.map(({bytes,definitions})=>{
    const part=inspect(bytes)
    // WATT prepends the implementations of import-source libraries before
    // the entry's aliases and local functions. They must agree in all units.
    assert.ok(Array.isArray(definitions) && definitions.every(v=>typeof v==='boolean'),
      'Missing or invalid WATT ownership map')
    const libraries=part.bodies.length-definitions.length
    assert.ok(libraries>=0,'WATT ownership map exceeds code section')
    return {...part,definitions,libraries}
  })
  const {prefix,bodies,suffix}=parts[0]
  for(const p of parts.slice(1)){
    assert.ok(p.prefix.equals(prefix) && p.suffix.equals(suffix), 'Incompatible WATT declarations or data')
    assert.equal(p.bodies.length,bodies.length)
    assert.equal(p.libraries,parts[0].libraries,'Different WATT ownership map lengths')
  }
  const code=[leb(bodies.length)]
  for(let i=0;i<bodies.length;i++){
    const defs=[]
    for(const p of parts){
      const body=p.bodies[i]
      if(i<p.libraries || p.definitions[i-p.libraries]) defs.push(body)
      else assert.ok(placeholders.some(stub=>stub.equals(body)),'Unexpected implementation '+i)
    }
    assert.ok(defs.length,'Missing function '+i)
    // Imported pure WATT libraries are identical in all parts.
    assert.ok(defs.every(b=>b.equals(defs[0])),'Conflicting function '+i)
    // Preserve WATT’s five-byte patch fields for binary comparisons.
    code.push(leb(defs[0].length,5),defs[0])
  }
  const section=Buffer.concat(code)
  const result=Buffer.concat([prefix,Buffer.from([10]),leb(section.length,5),section,suffix])
  assert.ok(WebAssembly.validate(result),'Link produced invalid Wasm')
  return result
}

if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const [out,manifest,...files]=process.argv.slice(2)
  assert.ok(files.length>=2,'Usage: node scripts/link.mjs OUT PLAN.json PART1 PART2 ...')
  const plan=JSON.parse(readFileSync(manifest,'utf8'))
  writeFileSync(out,link(files.map(f=>({bytes:readFileSync(f),definitions:plan[basename(f)]}))))
}
