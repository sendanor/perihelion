// The 3D terrain picker and floor plan issue identical WATT commands.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const code = new WebAssembly.Module(readFileSync(process.env.FOOTPRINT_WASM || 'build/footprint.wasm'))
function site() {
  const g = new WebAssembly.Instance(code).exports
  // In the instrumented game the standalone site still owns the first page.
  const memory = new Uint8Array(g.memory.buffer,0,65536)
  memory.fill(0,0,290)
  const height = new DataView(g.memory.buffer,128,162)
  const vertex = (x,y,dm) => height.setInt16(2*(9*y+x),dm,true)
  memory.fill(0xa5,290)
  return {g,memory,vertex}
}

// Compare all memory for preview and rejected commands. Success changes one byte.
function act({g,memory},tile,kind,status) {
  const expected = memory.slice()
  assert.equal(g.foot_check(tile,kind),status)
  assert.deepEqual(memory,expected)
  assert.equal(g.foot_place(tile,kind),status)
  if (status===0) expected[tile]=kind
  assert.deepEqual(memory,expected)
}

const survey = site()
survey.memory[64+27]=1
const untouched=survey.memory.slice()
assert.equal(survey.g.foot_suggest(27),19) // first of four equal distances
assert.deepEqual(survey.memory,untouched)
survey.vertex(3,3,5) // plots 19 and 26 now have too much relief
assert.equal(survey.g.foot_suggest(27),28)
survey.memory.fill(1,64,128)
assert.equal(survey.g.foot_suggest(27),-1)
assert.equal(survey.g.foot_suggest(64),-1)

const map = site(), world = site()
for (const s of [map,world]) {
  // A planar incline crossing zero at the centre of plot (3,3).
  for (let y=0;y<=8;y++) for (let x=0;x<=8;x++) s.vertex(x,y,3*x+y-14)
  s.memory[64+13]=1
  s.vertex(6,5,45)
}
const commands = [
  [3,3,2,6], [3,3,1,0], [3,3,1,2], [4,3,1,5],
  [4,3,3,6], [4,4,2,6], [4,3,2,0], [4,3,5,2],
  [4,4,3,0], [3,4,2,0], [3,5,4,0], [5,3,2,0],
  [5,4,5,4], [5,2,2,0], [5,1,5,3], [6,2,5,0]
]
for (const [x,y,kind,status] of commands) {
  const tile = map.g.foot_plan(x,y)
  const pick = world.g.foot_hit(x*16+8,y*16+8,(3*x+y-12)/10)
  assert.equal(tile,8*y+x)
  assert.equal(pick,tile)
  act(map,tile,kind,status)
  act(world,pick,kind,status)
  assert.deepEqual(world.memory,map.memory)
}
const restored = site()
restored.memory.set(world.memory.slice(0,290))
act(restored,21,2,2)
act(restored,23,3,6)
act(restored,20,3,0)

// A nonplanar plot distinguishes the two triangle faces from a bilinear surface.
const corner = site()
corner.vertex(7,7,-4)
corner.vertex(8,7,0)
corner.vertex(7,8,4)
corner.vertex(8,8,16)
assert.equal(corner.g.foot_hit(116,114,-0.2),63)
assert.equal(corner.g.foot_hit(126,124,1.05),63)
assert.equal(corner.g.foot_hit(120,120,0.2),63)
assert.equal(corner.g.foot_hit(120,120,0.4),-1)
act(corner,63,1,4)

// A valid preview cannot authorize a build after the terrain changes.
const yard = site()
yard.vertex(0,0,-5)
act(yard,0,1,4)
yard.vertex(0,0,-4)
act(yard,0,1,0)
yard.vertex(2,0,16)
assert.equal(yard.g.foot_check(1,2),0)
yard.vertex(2,0,17)
act(yard,1,2,4)
yard.vertex(2,0,16)
act(yard,1,2,0)

const {g}=site()
for (let t=0;t<64;t++) {
  const x=t%8, y=t>>3
  assert.equal(g.foot_plan(x,y),t)
  assert.equal(g.foot_hit(16*x,16*y,0),t)
  assert.equal(g.foot_hit(16*x+15.99,16*y+15.99,0),t)
}
for (const v of [-1,8,0x7fffffff]) {
  assert.equal(g.foot_plan(v,0),-1)
  assert.equal(g.foot_plan(0,v),-1)
}
for (const v of [-0.01,128,NaN,Infinity,-Infinity]) {
  assert.equal(g.foot_hit(v,0,0),-1)
  assert.equal(g.foot_hit(0,v,0),-1)
}
assert.equal(g.foot_hit(0,0,NaN),-1)
for (const k of [0,6,-1]) act(map,0,k,1)
for (const t of [-1,64,256]) act(map,t,2,1)

// Exhaust every pair of pad and prospective connector tiles, including row ends.
for (let root=0;root<64;root++) {
  const s=site()
  act(s,root,1,0)
  for (let t=0;t<64;t++) {
    const distance=Math.abs(root%8-t%8)+Math.abs((root>>3)-(t>>3))
    assert.equal(s.g.foot_check(t,2),distance===0 ? 2 : distance===1 ? 0 : 6)
  }
}
console.log('PASS matching terrain and floor plan layouts, slope, exclusions, connectors and atomic placement')
