import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync('dist/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
const bytes = g => new Uint8Array(g.memory.buffer)
const transfer = (g, n) => bytes(g).slice(1024,1024+n)
const restore = (g, data) => {
  bytes(g).set(data,1024)
  return g.resume(data.length)
}
const g = fresh()
g.init(1)
g.command(1)
g.command(1)
const legacy = transfer(g,g.save())
assert.equal(restore(g,legacy),1)
assert.equal(bytes(g)[2612],3)
for(let i=0;i<8;i++) g.step(2|16|64)
const file = transfer(g,g.snapshot())
const other = fresh()
assert.equal(restore(other,file),1)
for(let i=0;i<90;i++) {
  for (const w of [g,other]) w.step(4)
}
assert.deepEqual(transfer(g,g.snapshot()), transfer(other,other.snapshot()))
const before = transfer(g,g.snapshot())
for(const bad of [file.slice(0,-1),file.slice(0,legacy.length),file.slice(0,40),
  file.map((n,i) => i===file.length-8 ? n^1 : n)]) {
  assert.equal(restore(g,bad),0)
  assert.deepEqual(transfer(g,g.snapshot()),before)
}
console.log('PASS v2 migration, mid-turn v3 restore, atomic rejection of truncation and corruption')
