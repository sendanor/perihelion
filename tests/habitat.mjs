// Lumen Dock. Compare the three water plans and replay every compute mode.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actionIds, textRuns } from './game-io.mjs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
let g = fresh()
const base = 6144
const bytes = () => new Uint8Array(g.memory.buffer, base, 512)
const word = offset => new DataView(g.memory.buffer, base).getUint32(offset, true)
const valid = () => assert.equal(g.habitat_valid(base, g.year()), 1)
const act = id => { g.habitat_act(id); valid() }
const reject = id => {
  const state = bytes().slice(), balance = g.funds()
  act(id)
  assert.deepEqual(bytes(), state)
  assert.equal(g.funds(), balance)
}
const corrupt = (offset, value) => {
  const original = bytes()[offset]
  bytes()[offset] = value
  assert.equal(g.habitat_valid(base, g.year()), 0)
  bytes()[offset] = original
}
const reload = () => {
  const copy = new Uint8Array(g.memory.buffer, 0, 8192).slice()
  g = fresh()
  new Uint8Array(g.memory.buffer).set(copy)
  valid()
}
const draw = () => {
  const before = bytes().slice()
  g.habitat_draw(1200)
  assert.deepEqual(bytes(), before)
}
function waterPanel(kg, action) {
  const hd = g.hd.value
  g.hd.value = 1
  g.actionCount.value = g.runsDrawn.value = 0
  draw()
  g.hd.value = hd
  const runs = textRuns(g)
  const label = runs.indexOf('RESERVE KG')
  assert.notEqual(label, -1)
  assert.equal(runs[label + 1], String(kg), 'displayed water reserve in kg')
  assert.deepEqual(actionIds(g), [action], 'available water action')
}
valid()
draw()
reject(402)
corrupt(4, 1)
corrupt(511, 1)
assert.equal(g.lum_materials(1), 60)
assert.equal(g.lum_materials(2), 105)
assert.equal(g.lum_days(1, 3), 15)
assert.equal(g.lum_days(2, 3), 24)
assert.equal(g.lum_energy(2), 475)
assert.equal(g.lum_water(1, 5, 0), 0)
assert.equal(g.lum_water(2, 10, 0), 0)
assert.equal(g.lum_water(3, 8, 0), 20)
assert.equal(g.lum_limit(300), 25000)
assert.equal(g.lum_limit(200), 3160)
assert.equal(g.lum_heat(2, 25000), 20000)
assert.equal(20000 - g.lum_heat(3, 5000), 12000)
assert.equal(g.lum_heat(1, 25000), 0)
for (const [path, plan] of [[1, 1], [1, 2], [2, 3]]) {
  for (const mode of [0, 1, 2, 3]) {
    g = fresh()
    const balance = g.funds()
    act(399 + path)
    reject(401)
    act(402)
    draw()
    assert.equal(word(8), 1)
    corrupt(12, plan) // No water plan before all three construction stages.
    assert.equal(g.habitat_valid(base, 1), 0)
    if (path === 1) { act(402); act(402) }
    else { g.advance(2); reject(404) }
    assert.equal(word(8), 3)
    draw()
    reject(402)
    corrupt(12, 4)
    act(402 + plan)
    reject(403)
    for (let day = 1; day < 8; day++) {
      assert.equal(word(16), day)
      if (day === 5 && plan === 1) {
        draw()
        reload()
        if (mode === 0) waterPanel(0, 407)
        reject(406)
        act(407)
        reject(407)
      } else {
        // The tanker command also runs day six. The last two days need no refill.
        if (plan === 1 && mode === 0 && day >= 6) waterPanel(day === 6 ? 200 : 100, 406)
        act(406)
      }
    }
    assert.equal(word(20), plan === 1 ? 1 : 0)
    corrupt(20, 2)
    reject(406)
    for (let n = 0; n < mode; n++) act(408)
    draw()
    act(409)
    const rate = [3160, 25000, 25000, 5000][mode]
    assert.equal(g.lum_log(base, 0), 100000 - rate)
    reload()
    assert.equal(g.lum_log(base, 0), 100000 - rate)
    corrupt(32, 5)
    corrupt(34, 1)
    corrupt(28, 1)
    reject(411)
    act(410)
    assert.equal(g.lum_log(base, 0), 0)
    assert.equal(g.lum_log(base, 1), Math.ceil(100000 / rate))
    assert.equal(g.lum_log(base, 2), [0, 0, 80000, 160000][mode])
    reject(409)
    draw()
    act(411)
    reload()
    reject(411)
    assert.equal(g.funds(), balance + 4 + Number(path === 2) + Number(mode >= 2) - 2 * Number(plan === 1))
    g.advance(25)
    valid()
    draw()
    corrupt(508, 1)
  }
}
// After 3 or 4 cold hours at 3160 W, three full linked hours save 60000 Wh.
// The last hour puts the two jobs on opposite sides of the 75000 Wh bonus.
for (const [coldHours, leftWh, savedWh, pay] of [[3, 15520, 76416, 5], [4, 12360, 73888, 4]]) {
  g = fresh()
  // Convert the docks and restore the filters. Neither case needs a tanker.
  for (const id of [400, 402, 402, 402, 404, ...Array(7).fill(406)]) act(id)
  for (let hour = 0; hour < coldHours; hour++) act(409)
  // Switch through detached to linked at 300 K, then run three hours.
  for (const id of [408, 408, 409, 409, 409]) act(id)
  reload()
  assert.equal(g.lum_log(base, 0), leftWh)
  assert.equal(g.lum_log(base, 2), 60000)
  act(409)
  assert.equal(g.lum_log(base, 2), savedWh, 'saved Wh after ' + coldHours + ' cold hours')
  const balance = g.funds()
  act(411)
  assert.equal(g.funds() - balance, pay, 'chart payment after ' + coldHours + ' cold hours')
}
console.log('PASS Lumen Dock renewal, water trials, heat exchange, resumed modelling and once-only chart payment')
