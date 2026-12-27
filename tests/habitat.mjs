// Lumen Dock. Compare the three water plans and replay every compute mode.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { actionIds, textRuns, continueSave, snapshot } from './game-io.mjs'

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
  assert.ok(runs.includes('8 DAY TRIAL   /   STARTING WATER 500 KG'))
  assert.ok(!runs.includes('8 DAY TRIAL   /   500 KG WATER IN RESERVE'))
  assert.ok(runs.includes('DAILY NEEDS    CREW 600 KG    REEF FISH 400 KG'))
  const returned = runs.indexOf('RECOVERED KG   /   CREW')
  const percent = word(12) === 2 ? 95 : 90
  assert.deepEqual(runs.slice(returned + 1, returned + 4), [String(6 * percent), 'REEF', String(4 * percent)])
  const limits = runs.indexOf('DAILY LIMITS KWH   /   GRID')
  const radiator = 0.9 * 100 * 5.67e-8 * (300 ** 4 - 3 ** 4)
  // Lumen budgets in whole tens of watts before converting to daily kWh.
  const available = 10 * Math.floor((radiator - 5000) / 10)
  assert.equal(g.lum_cooling(300), available)
  assert.deepEqual(runs.slice(limits + 1, limits + 4),
    [String(24 * (30 - 5)), 'COOLING', String(Math.floor(24 * available / 1000))])
  assert.equal(runs.includes('WATER OUT. REFILL BEFORE THE NEXT SHIFT.'), kg === 0)
  const loss = [0, 100, 50, 60][word(12)]
  for (const [name, expected] of [['NET LOSS KG PER DAY', loss],
    ['DAILY RECYCLING KWH', word(12) === 2 ? 475 : 450],
    ['FULL DAYS OF WATER LEFT', Math.floor(kg / loss)]]) {
    const row = runs.indexOf(name)
    assert.ok(row >= 0, name)
    assert.equal(runs[row + 1], String(expected), name)
  }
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
assert.equal(g.lum_water(1, 4, 0), 100)
assert.equal(g.lum_water(1, 5, 0), 0)
assert.equal(g.lum_water(2, 9, 0), 50)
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
        if (mode === 0) waterPanel(500 + (day > 5 && plan === 1 ? 300 : 0) - day * [0, 100, 50, 60][plan], 406)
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

// A real pilot can see the cost and endurance before committing day one.
// Match all three signed receipts captured through these controls on v47.
const openDock = () => new WebAssembly.Instance(module).exports
const command = (...ids) => {
  for (const id of ids) {
    g.frame(0)
    assert.ok(actionIds(g).includes(id), 'unavailable Lumen command ' + id)
    g.site_touch(g.scene.value, id, g.site_epoch.value)
  }
}
function restore(bytes) {
  g = openDock()
  continueSave(g, bytes)
  assert.deepEqual(snapshot(g), bytes)
  command(99, 108, 294, 295)
}
function review(path, built = 3) {
  const prior = snapshot(g)
  g.hd.value = 1
  g.frame(0)
  const rows = textRuns(g)
  const spans = new Map()
  const view = new DataView(g.memory.buffer)
  for (let i = 0; i < rows.length; i++) {
    const p = 5308416 + 128 * i
    const x = view.getUint32(p, true), y = view.getUint32(p + 4, true)
    if (y < 45 || y > 300) continue
    const end = x + rows[i].length * view.getUint8(p + 13)
    const column = x < 333 ? 0 : 1
    assert.ok(x >= 20 && end <= (column ? 620 : 320), rows[i])
    const slot = y * 2 + column
    assert.ok(!spans.has(slot) || spans.get(slot) <= x, 'overlap ' + rows[i])
    spans.set(slot, end)
  }
  assert.deepEqual(snapshot(g), prior)
  assert.ok(rows.includes('COUNCIL DOCKS   /   8 CREW BAYS PROTECTED'))
  const year = rows.indexOf(path === 400 ? 'DRY DOCK REFIT   /   START YEAR' : 'NEW SPINE   /   START YEAR')
  assert.ok(year >= 0)
  assert.equal(rows[year + 1], String(word(4)))
  const days = rows.flatMap((label, i) => label === 'WORK DAY' ? [i] : [])
  assert.equal(days.length, built)
  for (const [i, offset] of days.entries()) {
    const lab = String(i + 1)
    const change = path === 400
      ? [String((i + 1) * 5), 'DOCK', String(9 + i), 'CLOSED   /   LAB', lab, 'OPEN']
      : [String((i + 1) * 8), 'NEW SPINE   /   LAB', lab, 'OPEN']
    assert.deepEqual(rows.slice(offset + 1, offset + 1 + change.length), change)
  }
  if (built < 3) {
    const dormant = rows.indexOf('DORMANT DOCKS')
    assert.equal(rows[dormant + 1], String(path === 400 ? 4 - built : 4))
    return rows
  }
  const history = path === 400
    ? ['REFIT   /   1 IDLE DOCK', '60', 'UNITS', '15', 'DAYS']
    : ['NEW   /   4 IDLE DOCKS', '105', 'UNITS', '24', 'DAYS']
  const index = rows.indexOf(history[0])
  assert.deepEqual(rows.slice(index, index + history.length), history)
  return rows
}
g = openDock()
g.boot(0)
const key = k => { g.frame(0); g.key(k) }
for (const k of [1, 1, 1, 1, 7]) key(k)
for (let i = 0; i < 8000 && new DataView(g.memory.buffer).getUint32(44, true) !== 2; i++) g.update(0)
key(1)
for (let i = 0; i < 180; i++) g.update(0)
// A berth alone gives no authority to spend the council's grant.
const preCharter = snapshot(g)
reject(400)
reject(401)
assert.deepEqual(snapshot(g), preCharter)
command(99, 108, 294, 295)
const berth = snapshot(g)
assert.equal(berth.length, 5444)
for (const [path, plan, pay, receipt] of [
  [400, 403, 3, '14a84a119141aa334a2a082f0baf0ae12a02951c1da86b69249f01ceafc8b0ef'],
  [400, 404, 5, '4504e671348807b399a9a9a280ced0852fc29d7a54052049d95f215c364d7693'],
  [401, 405, 6, '16bc898f1d7722a3f8889418da11e161697148d8ad10af7514a3bff62a3bdbd5']
]) {
  restore(berth)
  const initial = g.funds()
  command(path, 402, 402, 402)
  const rows = review(path)
  for (const [label, loss, available] of [['90% WORN', 100, true], ['95% RESTORED', 50, path === 400], ['90% WITH ICE', 60, true]]) {
    const row = rows.indexOf(label)
    assert.equal(row >= 0, available, label)
    if (available) assert.deepEqual(rows.slice(row + 1, row + 5), [String(loss), 'KG/DAY NET', String(Math.floor(500 / loss)), 'FULL DAYS'])
  }
  assert.equal(actionIds(g).includes(404), path === 400)
  command(plan, 406, 406, 406, 406)
  restore(snapshot(g))
  if (plan === 403) {
    waterPanel(0, 407)
    reject(406)
    command(407)
    restore(snapshot(g))
    waterPanel(200, 406)
    reject(407)
  } else command(406)
  command(406, 406)
  assert.deepEqual([word(16), word(20), g.funds()], [8, Number(plan === 403), initial])
  const finished = review(path)
  const balance = finished.indexOf('TRIAL CLOSED DAY 8   /   WATER LEFT KG')
  assert.ok(balance >= 0)
  assert.equal(finished[balance + 1], String(({403: 0, 404: 100, 405: 20})[plan]))
  unavailable(406, 407)
  command(408, 408, 410, 411)
  const paid = snapshot(g)
  assert.equal(createHash('sha256').update(paid).digest('hex'), receipt)
  restore(paid)
  assert.ok(review(path).includes('CHART DELIVERED AND PAID IN YEAR'))
  assert.equal(g.funds(), initial + pay)
  reject(407)
  reject(411)
  assert.deepEqual(snapshot(g), paid)
}
console.log('PASS Lumen projections, restored water supply, eight supervised shifts and three v47 payments')

// The new spine reserves all 105 materials up front. A cold second lab
// cannot free 45 for filters, but the worn plan still allows one tanker.
restore(berth)
const start = g.funds()
command(401, 402, 402)
restore(snapshot(g))
g.hd.value = 1
g.frame(0)
const partial = textRuns(g)
assert.deepEqual([word(0), word(8), word(12)], [2, 2, 0])
for (const [label, value] of [['WORK DAYS', '16'], ['UNRESERVED MATERIALS', '0']]) {
  const i = partial.indexOf(label)
  assert.ok(i >= 0 && partial[i + 1] === value, label)
}
function unavailable(...ids) {
  const before = snapshot(g)
  g.frame(0)
  g.request()
  for (const id of ids) {
    assert.ok(!actionIds(g).includes(id), 'unexpected Lumen choice ' + id)
    reject(id)
    assert.equal(g.request(), 0, 'rejected Lumen write ' + id)
  }
  assert.deepEqual(snapshot(g), before)
}
unavailable(400, 403, 404, 405)
command(402)
review(401)
unavailable(402, 404)
command(403, 406, 406, 406)
unavailable(407)
const held = [g.scene.value, 406, g.site_epoch.value]
command(406)
waterPanel(0, 407)
unavailable(406, 410, 411)
command(407)
const supplied = snapshot(g)
waterPanel(200, 406)
unavailable(407)
g.site_touch(...held) // The day-four button is visible again on day six.
assert.equal(g.request(), 0)
assert.deepEqual(snapshot(g), supplied)
restore(supplied)
waterPanel(200, 406)
unavailable(407)
command(406, 406)
assert.deepEqual([word(16), word(20), g.funds()], [8, 1, start])
unavailable(406, 407, 411)
command(410, 411)
restore(snapshot(g))
assert.equal(g.funds(), start + 3) // 4 for the chart + 1 for the spine - 2 for the tanker.
unavailable(407, 411)
console.log('PASS Lumen spine reservation, stale shift after delivery and one net 3 CR payment')

// The council can finish the original reservation in the pilot's absence.
// The first two completed labs keep their dates and occupancy stays unsupervised.
for (const path of [400, 401]) {
  restore(berth)
  g.advance(2)
  command(path, 402)
  restore(snapshot(g))
  review(path, 1)
  unavailable(400, 401, 403, 404, 405)
  command(402)
  restore(snapshot(g))
  review(path, 2)
  const partial = snapshot(g)
  command(402)
  const finishedByPilot = bytes().slice()
  restore(partial)
  g.advance(3)
  restore(snapshot(g))
  assert.deepEqual([g.year(), word(4), word(8), word(12), word(16)], [5, 2, 3, 0, 0])
  assert.deepEqual(bytes(), finishedByPilot)
  review(path)
  unavailable(400, 401, 402, 407)
}
console.log('PASS Lumen council records retain all three openings and original work days across absence and reload')
