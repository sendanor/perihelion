// The same world persists across landing, orbital site changes and re-entry.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const instance = new WebAssembly.Instance(module).exports
  instance.init(1)
  instance.frontier_init()
  return instance
}
let g = fresh()
const records = () => new Uint8Array(g.memory.buffer,3200,640)
const state = s => new Uint8Array(g.memory.buffer,3300+(s-1)*28,28)
// Read the v4 wire format independently of the game's record definition.
// The final 640 charter bytes precede the four-byte checksum.
const savedSites = () => {
  const length = g.snapshot()
  const file = new DataView(g.memory.buffer,1024,length)
  assert.equal(file.getUint32(28,true),4)
  const charter = file.byteOffset+length-644
  return new DataView(file.buffer,charter+100,3*28)
}
const stamps = site => {
  const sites = savedSites()
  return [4,8,12,16].map(offset=>sites.getUint32((site-1)*28+offset,true))
}
const panel = () => {
  const scene = g.scene.value, before = records().slice()
  for (const t of [10,11]) {
    g.scene.value = 21
    try { g.frame(t) } finally { g.scene.value = scene }
    assert.deepEqual(records(),before,'drawing rover panel at '+t)
  }
}
const act = id => {
  panel()
  g.rover_act(id)
  assert.equal(g.rover_valid(3300),1,'validation after action '+id)
  panel()
}
const refuse = id => {
  const old = records().slice()
  act(id)
  assert.deepEqual(records(),old)
}
const move = (id,n) => { while (n-- > 0) act(id) }
const terrain = () => {
  const old = records().slice()
  g.rover_draw(5000)
  assert.deepEqual(records(),old,'draw cannot update world')
  return new Uint32Array(g.memory.buffer,65536+640*4*73,640*146).slice()
}
const reload = () => {
  const old = records().slice()
  g = fresh()
  records().set(old)
  assert.equal(g.rover_valid(3300),1)
}
const quarry = (...actions) => actions.forEach(id=>g.quarry_act(id))
assert.equal(g.rover_valid(3300),1)
refuse(240)
quarry(111)
refuse(240)
quarry(114,115,115,115)
assert.equal(g.ore(),30)
const coast = terrain()
refuse(244)
refuse(241)
move(240,5)
move(243,2)
assert.notDeepEqual(terrain(),coast)
assert.equal(g.rv_flux(),20)
const pristine = records().slice()
act(244)
refuse(246)
act(245)
act(244)
g.advance(6)
assert.equal(g.rv_flux(),20)
assert.equal(g.rv_reserve(),70)
refuse(247)
records().set(pristine)
act(246)
assert.equal(g.rv_flux(),8)
assert.equal(g.rv_reserve(),70)
refuse(244)
// Survey in year zero, return in year one and repair in year three.
g.advance(1)
reload()
move(242,2)
move(241,5)
const pay = g.funds()
act(244)
assert.deepEqual(stamps(1),[1,0,2,0],'archive on delivery one year after collection')
assert.equal(g.funds(),pay+4)
refuse(244)
assert.notDeepEqual(terrain(),coast)
g.advance(2)
assert.equal(g.rv_reserve(),49)
act(247)
assert.deepEqual(stamps(1),[1,4,2,0],'repair keeps the original archive date')
refuse(247)
assert.equal(g.ore(),28)
g.advance(2)
assert.equal(g.rv_flux(),20)
assert.equal(g.rv_reserve(),49)

// Record shallow and destructive surveys at the very same ridge.
quarry(113,114)
const ridge = terrain()
assert.notDeepEqual(ridge,coast)
move(240,6)
move(242,3)
const site = records().slice()
act(244)
act(245)
act(244)
assert.equal(state(3)[2],3)
const scanned = terrain()
records().set(site)
act(246)
act(245)
act(244)
quarry(111)
reload()
quarry(113)
assert.equal(state(3)[2],4)
assert.deepEqual(stamps(3),[6,0,6,0],'same-year survey and archive')
assert.notDeepEqual(terrain(),scanned)
assert.equal(state(1)[2],4)
assert.equal(g.ore(),28)

// Under-ice launch requires access via orbital relay. Local technicians
// can extend operation to six years instead of three under license.
quarry(110,114,111,116,110,115,115,115,112,114)
assert.equal(g.quarry_access(2),1)
move(242,2)
move(240,4)
refuse(246)
act(244)
g.advance(2)
act(245)
act(244)
refuse(250)
act(248)
assert.equal(state(2)[3],1)
refuse(251)
act(249)
g.advance(1)
const offer = records().slice()
for(const kind of [250,251]){
  records().set(offer)
  act(kind)
  assert.deepEqual(stamps(2),[6,0,8,9],'instrument starts after the sample is archived')
  assert.equal(g.rv_filters(),6)
  refuse(kind)
  g.advance(3)
  reload()
  assert.equal(g.rv_filters(),kind===250?0:3)
  g.advance(3)
  assert.equal(g.rv_filters(),0)
}
const old = records().slice()
// The archived sample and the current year bound the installation date.
// Year 14 has stamp 15. Both ends are inclusive, even with no filters left.
const staged = savedSites()
assert.equal(g.year(),14)
for (const [stamp,valid] of [[8,1],[7,0],[15,1],[16,0]]) {
  staged.setUint32(28+16,stamp,true)
  assert.equal(g.rover_valid(staged.byteOffset),valid,'instrument stamp '+stamp+' vs range 8..15')
  assert.deepEqual(records(),old,'validate the staged dates without changing the live charter')
}
for (const [site,field,value] of [[1,0,6],[1,1,9],[1,2,5],[2,2,4],[2,3,7],[3,12,100],[3,20,1]]) {
  state(site)[field]=value
  assert.equal(g.rover_valid(3300),0)
  records().set(old)
}
console.log('PASS three rover sites, sample returns, layer damage, vent supply, consent and local maintenance')
