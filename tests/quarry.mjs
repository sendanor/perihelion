// The same site IDs and body coordinates drive both scales of the chart.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
const g = fresh()
const cells = instance => new Uint32Array(instance.memory.buffer,3264,32)
const state = cells(g)
const act = id => {
  g.quarry_act(id)
  assert.equal(g.quarry_valid(3264,0),1,'reachable state validates')
}
const surveyed = (instance, order) => {
  const map = []
  for (const id of order) {
    instance.quarry_act(110+id)
    assert.equal(instance.site(),id)
    map[instance.site()] = cells(instance)[2+id]
  }
  return map
}
assert.deepEqual(surveyed(g,[0,1,2,3]),[40,30,20,10])
// Test prerequisites before any seam is depleted. A missing mining
// permit would otherwise reject the record for a second reason.
const orbit=1, coast=2, ice=4, ridge=8
function validWith(mask) {
  const saved=state[1]
  state[1]=mask
  const result=g.quarry_valid(3264,0)
  state[1]=saved
  return result
}
assert.equal(validWith(orbit | ice),1)
assert.equal(validWith(coast | ridge),1)
assert.equal(validWith(coast | ice),0,'Ice requires Orbit')
assert.equal(validWith(orbit | ridge),0,'Ridge requires Coast')
assert.equal(validWith(0b1111),1)
assert.equal(validWith(0b11111),0,'only four site permits exist')
assert.equal(g.funds(),2)
act(114)
act(115)
assert.equal(g.funds(),2,'ridge inaccessible before coast')
assert.equal(g.ore(),0)
act(111)
act(114)
act(114)
assert.equal(g.funds(),1,'one surface fee')
act(115)
assert.equal(g.funds(),3)
assert.equal(g.ore(),12)
assert.equal(state[7],4,'two energy spent')
assert.deepEqual(surveyed(g,[0,1,2,3]),[40,18,20,10])
assert.equal(validWith(orbit | ice),0,'mined Coast needs its own permit')
// Destroy the terrain cache by rebuilding the instance from the site record.
const restored = fresh()
cells(restored).set(state)
assert.deepEqual(surveyed(restored,[3,2,1,0]),[40,18,20,10])
const tile = (i,x,y) => g.quarry_height(i*8 + x/8, y/8)
for(let i=-6;i<6;i++) for(let y=-30;y<=30;y++) {
  assert.equal(tile(i,64,y),tile(i+1,0,y))
  assert.equal(tile(i,64,y),restored.quarry_height((i+1)*8,y/8))
}
const sample = g.quarry_height(-18,50)
new Uint32Array(restored.memory.buffer,32,1)[0]=2
assert.notEqual(sample,restored.quarry_height(-18,50),'seed affects terrain')
for(const [field,bad] of [[0,4],[1,8],[2,39],[3,19],[6,13],[7,7],[8,2]]) {
  const before = state[field]
  state[field]=bad
  assert.equal(g.quarry_valid(3264,0),0)
  state[field]=before
}
act(114)
assert.equal(g.quarry_access(3),0,'insufficient funds')
act(111)
act(115)
act(115)
act(115)
assert.equal(g.ore(),30,'last load capped by remaining seam')
assert.equal(state[7],0)
assert.equal(g.funds(),7,'no reward for empty seam')
act(113)
act(114)
act(115)
assert.equal(g.ore(),30,'zero grid blocks extraction')
act(116)
act(116)
act(115)
assert.equal(g.ore(),40)
assert.equal(g.funds(),8,'recharge costs one credit')
console.log('PASS site order, tile continuity, depletion, rejected claims and power limits')
