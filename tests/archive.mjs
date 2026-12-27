// One-way Lume exchange. Every history starts in a separate Wasm instance.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const instance = new WebAssembly.Instance(module).exports
  instance.init(1)
  instance.frontier_init()
  return instance
}
let g = fresh()
const base = 7100256
const bytes = () => new Uint8Array(g.memory.buffer)
const state = () => bytes().slice(base,base+256)
const view = () => new DataView(g.memory.buffer)
const put = (address,n) => view().setUint32(address,n,true)
const at = offset => view().getUint32(base+offset,true)
const valid = () => assert.equal(g.archive_valid(base,g.year()),1)
function reload() {
  valid()
  const main = bytes().slice(0,8192)
  const frontier = bytes().slice(base-256,base+256)
  g = fresh()
  bytes().set(main)
  bytes().set(frontier,base-256)
  valid()
}
function act(id,delta=0) {
  const cash = g.funds()
  g.archive_act(id)
  valid()
  assert.equal(g.funds(),cash+delta)
}
function refuse(id) {
  const before = state()
  act(id)
  assert.deepEqual(state(),before)
}
function corrupt(offset,n) {
  const original = at(offset)
  put(base+offset,n)
  assert.equal(g.archive_valid(base,g.year()),0,'corrupt offset '+offset)
  put(base+offset,original)
}
function lines() {
  const original = state()
  g.hd.value=1
  g.runsDrawn.value=0
  g.archive_draw(1250)
  assert.deepEqual(state(),original)
  const rows = []
  for (let i=0;i<g.runsDrawn.value;i++) {
    const p = 5308416+128*i
    rows.push(String.fromCharCode(...bytes().slice(p+16,p+16+bytes()[p+14])))
  }
  return rows.join('\n')
}

valid()
corrupt(252,1)
corrupt(4,1)
assert.equal(g.lume_receive(11),0)
assert.equal(g.lume_receive(13),0)
assert.equal(g.lume_receive(12),13)
assert.equal(g.lume_curve(80,1),40)
assert.equal(g.lume_curve(60,0),0)
assert.equal(g.lume_curve(60,2),40)
refuse(662)
assert.match(lines(),/OVER BY 5 MB/)
act(660)
corrupt(8,13) // A cycle. The sender would depend on its own receipt.
corrupt(8,0)
corrupt(0,65)
corrupt(12,13)
refuse(661)
refuse(664)
refuse(666)
assert.doesNotMatch(lines(),/PILOT SONG|LAMP/)
reload()
g.advance(6)
assert.equal(at(16),1)
assert.equal(at(20),55)
act(664)
refuse(665)
corrupt(24,6)
assert.match(lines(),/I KEPT THE TIDE/)
assert.match(lines(),/ONLY KEY FADED/)
assert.doesNotMatch(lines(),/RETURNING PILOT|LAMP/)
reload()
refuse(666)
const quiet = fresh()
quiet.advance(6)
assert.equal(quiet.year(),g.year())
assert.ok(new Uint8Array(quiet.memory.buffer,base,256).every(b=>!b))
assert.equal(quiet.funds(),g.funds())

for (const backup of [0,1]) {
  g=fresh()
  act(660+backup)
  assert.equal(at(20),0)
  act(663)
  assert.equal(g.year(),1)
  assert.equal(at(16),1)
  assert.equal(at(12),13)
  assert.equal(at(20),backup?60:55)
  corrupt(20,backup?55:60)
  corrupt(16,0)
  corrupt(12,12)
  corrupt(4,2)
  refuse(663)
  act(664)
  assert.doesNotMatch(lines(),/RETURNING PILOT/)
  g.advance(backup?5:4)
  act(665)
  assert.equal(at(24),backup?6:5)
  assert.match(lines(),/RETURNING PILOT/)
  assert.match(lines(),backup?/CODA MISSING/:/I KEPT THE TIDE/)
  refuse(666)
  refuse(669)
  reload()
  g.boundary_act(630)
  g.boundary_act(631)
  g.advance(3)
  refuse(666)
  g.advance(1)
  assert.equal(g.funds(),1)
  assert.equal(g.seam_ready(),1)
  reload()
  act(666)
  assert.equal(at(36),30)
  corrupt(-244,0)
  corrupt(32,g.year()-1)
  corrupt(36,40)
  refuse(669)
  act(667+backup)
  assert.equal(at(40),backup?60:40)
  assert.equal(at(44),41)
  corrupt(40,0)
  corrupt(40,41) // Neither the fit nor the doubled observation.
  corrupt(44,42)
  refuse(668-backup)
  act(669,-1)
  reload()
  refuse(669)
  const armed = state()
  put(0,1234)
  put(44,backup?3:1)
  put(4096,backup)
  view().setFloat64(64,2699,true)
  g.archive_tick()
  view().setFloat64(64,2800,true)
  put(108,999)
  g.archive_tick()
  put(104,9501)
  put(108,1000)
  g.archive_tick()
  assert.deepEqual(state(),armed)
  put(104,9500)
  // Start each probe with the armed sensor and exactly enough power and
  // cooling. The lane coordinate is truncated to whole metres before use.
  const midpoint = g
  for (const [x,hit] of [[2699.75,false],[2700,true],[2900.75,true],[2901,false]]) {
    reload()
    view().setFloat64(64,x,true)
    g.archive_tick()
    const heat = view().getUint32(104,true), power = view().getUint32(108,true)
    assert.deepEqual([at(52),heat,power,g.funds()],
      hit ? [1234,10000,0,3] : [0,9500,1000,0], 'dust scan at x = '+x+' m')
    g = midpoint
  }
  g.archive_tick()
  assert.equal(at(52),1234)
  assert.equal(at(56),backup?30:40)
  assert.equal(at(104-base),10000)
  assert.equal(at(108-base),0)
  assert.equal(g.funds(),3)
  corrupt(48,0)
  corrupt(56,0)
  reload()
  put(108,10000)
  put(104,0)
  g.archive_tick()
  assert.equal(g.funds(),3)
  assert.match(lines(),backup?/THIN DUST/:/DENSE DUST/)
}

g=fresh()
g.advance(999)
assert.match(lines(),/TOO LATE FOR DELIVERY WITHIN THE CHARTER/)
refuse(660)
console.log('PASS Lume receipt order, independent histories, fading key, two models and two dust surveys')
