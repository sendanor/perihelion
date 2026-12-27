// Tern observatory. Simulate a Veil arrival and exercise the shipping adapter.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actionIds, continueSave, snapshot as packed, textRuns } from './game-io.mjs'

const mod = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const instance = new WebAssembly.Instance(mod).exports
  instance.init(1)
  instance.frontier_init()
  return instance
}
let g = fresh()
const mem = () => new DataView(g.memory.buffer)
const put = (address,n) => mem().setUint32(address,n,true)
const word = offset => mem().getUint32(7168+offset,true)
const state = () => new Uint8Array(g.memory.buffer,7168,512).slice()
const snapshot = () => new Uint8Array(g.memory.buffer,0,8192).slice()
const restore = data => {
  g = fresh()
  new Uint8Array(g.memory.buffer).set(data)
}
const check = stage => {
  assert.equal(g.relic_stage(),stage)
  assert.equal(g.relic_valid(7168,g.year()),1)
  const copy = state()
  new Uint8Array(g.memory.buffer,20000,512).set(copy)
  assert.equal(g.relic_valid(20000,g.year()),1)
  g.relic_draw(2480)
  assert.deepEqual(state(),copy)
}
const refuse = id => {
  const before = state(), funds = g.funds()
  g.relic_act(id)
  assert.deepEqual(state(),before)
  assert.equal(g.funds(),funds)
}
const warning = (id,text) => {
  refuse(id)
  g.hd.value=1
  g.runsDrawn.value=0
  check(g.relic_stage())
  const lines=Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return Buffer.from(g.memory.buffer,p+16,mem().getUint8(p+14)).toString()
  })
  assert.ok(lines.some(line=>line.startsWith(text)),text)
  g.hd.value=0
}
const act = (id,stage) => {g.relic_act(id);check(stage)}
const reject = (offset,bad) => {
  const was = word(offset)
  put(7168+offset,bad)
  assert.equal(g.relic_valid(7168,g.year()),0)
  put(7168+offset,was)
}
const sample = (system,distance) => {
  put(4096,system)
  put(44,1)
  mem().setFloat64(64,distance,true)
  g.relic_tick()
}
const rom = 0x54672310
for (const [phase,code] of [0,1,3,2,6,7,5,4].entries()) {
  assert.equal(g.relic_phase(rom,1,code,6),phase)
  assert.equal(g.relic_phase(rom,1,code,2),Math.min(4,phase))
}
for (const args of [[0,1,4,6],[rom,0,4,6],[rom,1,8,2],[rom,1,-1,6],[rom,1,0,4]]) {
  assert.equal(g.relic_phase(...args),-1)
}
check(0)
reject(44,rom)
reject(508,1)
g.advance(2)
sample(3,3500)
sample(2,3499)
check(0)
sample(2,3500)
check(1)
refuse(461)
put(44,2)
warning(460,'NO RADIO PORT')
refuse(463)
act(461,2)
warning(462,'CALIBRATION FAILED')
act(463,3)
assert.equal(word(44),rom)
assert.equal(word(48),rom)
reject(4,4)
reject(48,rom+1)
put(4096,0)
refuse(464)
put(4096,2)
const start = snapshot()
put(3208,-g.funds())
warning(465,'RETURN WITH 1 CR')

for (const kg of [2,6]) {
  restore(start)
  const funds = g.funds()
  act(kg === 2 ? 464 : 465,4)
  assert.equal(word(52),kg)
  reject(52,3)
  assert.equal(g.funds(),funds-1)
  refuse(464)
  warning(466,'OVERLOAD')
  warning(467,'OVERHEAT')
  act(468,5)
  assert.equal(g.funds(),funds+(kg === 2 ? 1 : 3))
  refuse(468)
  const powered = snapshot()
  g.advance(10)
  check(5)
  assert.equal(word(56),8) // Years 2 through 7, three windows.
  const final = state()
  restore(powered)
  for (let i = 0; i < 10; i++) {
    g.advance(1)
    if (i===2) restore(snapshot())
    check(5)
  }
  assert.deepEqual(state(),final)
  restore(powered)
  g.advance(2)
  act(469,6)
  g.advance(3)
  assert.equal(word(56),6) // One spare was already fitted before isolation.
  act(470,7)
  restore(powered)
  act(469,6)
  refuse(469)
  for (let i=0; i<(10-kg)/2; i++) {
    refuse(470)
    g.advance(3)
    restore(snapshot())
    assert.equal(word(56),g.year()-1)
    act(470,7+i)
    assert.equal(word(44),rom)
    assert.equal(word(48),rom)
    assert.equal(word(56),g.year()+1)
  }
  reject(28,word(24)+1)
  reject(60,8)
  reject(56,0)
  g.advance(200)
  refuse(470)
  check(kg === 2 ? 10 : 8)
  if (kg===2) reject(52,6)
}
console.log('PASS Tern optical calibration, budgets, dated readings, supply isolation, finite repairs and offline copy')

// A real 6 kg vane leaves two local windows. Take the direct ferry back
// at each two-year expiry. No memory edits or calendar jumps on this route.
const key = k => { g.frame(0); g.key(k) }
const choose = (...ids) => {
  for (const id of ids) {
    g.frame(0)
    assert.ok(actionIds(g).includes(id), 'missing choice ' + id)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
const step = n => { while (n--) g.update(0) }
function dock() {
  key(7)
  for (let i=0; i<7500 && mem().getUint32(44,true)!==2; i++) step(1)
  assert.equal(mem().getUint32(44,true),2)
  key(1)
}
function visit(year) {
  choose(281,285,288)
  step(240)
  assert.deepEqual([g.system_id(),g.year()],[2,year])
  dock()
  choose(294,297)
}
function home() {
  choose(100,100,293)
  step(240)
  assert.equal(g.system_id(),0)
}
function reopen(file=packed(g)) {
  g = new WebAssembly.Instance(mod).exports
  continueSave(g,file)
  assert.deepEqual(packed(g),file)
  key(1)
  choose(294,297)
}
function panel(kg,made,year,phase) {
  assert.deepEqual([word(44),word(48)],[rom,rom])
  g.hd.value=1
  g.frame(0)
  const rows=textRuns(g)
  for (const [label,value] of [['GLASS KG',kg],['WINDOWS MADE',made],['LAST YEAR',year],['PHASE',phase]]) {
    const i=rows.indexOf(label)
    assert.ok(i>=0 && rows[i+1]===String(value),label)
  }
  return rows
}
function unavailable(id) {
  const file=packed(g)
  assert.ok(!actionIds(g).includes(id))
  g.request()
  g.relic_act(id)
  assert.equal(g.request(),0)
  assert.deepEqual(packed(g),file)
}
g = new WebAssembly.Instance(mod).exports
g.boot(0)
for (let i=0; i<4; i++) key(1)
dock()
step(180)
key(19)
choose(108)
visit(1)
choose(461,463)
const balance=g.funds()
choose(465)
assert.equal(g.funds(),balance-1)
choose(468)
const commissioned=packed(g)
choose(469)
assert.equal(g.funds(),balance+3)
home()
const first=word(60)
visit(3)
panel(4,0,2,first)
choose(470)
panel(2,1,3,3)
unavailable(470)
home()
const second=word(60)
visit(5)
panel(2,1,4,second)
const wallet=g.funds()
choose(470)
assert.equal(g.funds(),wallet)
panel(0,2,5,5)
unavailable(470)
reopen()
panel(0,2,5,5)
home()
const last=word(60)
assert.equal(word(56),7) // The year-six observation is stored as year + 1.
visit(7)
for (let pass=0; pass<2; pass++) {
  if (pass) reopen()
  assert.deepEqual([word(56),word(60)],[7,last])
  assert.ok(panel(0,2,6,last).includes('NO GLASS LEFT. THE FINAL READING IS SAFE.'))
  unavailable(470)
}
console.log('PASS Tern last 2 kg spent once, year-six phase retained and no repair live or cold at year seven')

// Keep the tender from the very same commissioning. Its two preloaded
// windows are separate from the 4 kg the outpost can cast locally.
reopen(commissioned)
let afterFirst
for (const [year,spares,reading,phase] of [[1,2,1,3],[3,1,3,3],[5,0,5,5],[7,0,6,last]]) {
  if (year>1) {
    home()
    visit(year)
  }
  const file=packed(g)
  if (year===3) afterFirst=file
  for (let pass=0; pass<2; pass++) {
    if (pass) reopen(file)
    const rows=panel(4,0,reading,phase)
    const i=rows.indexOf('TENDER SPARES LEFT')
    assert.ok(i>=0 && rows[i+1]===String(spares))
    assert.ok(rows.includes(year===7 ? 'DARK   /   OPTICAL WINDOW ERODED' : 'ADAPTER ONLINE   /   WINDOW LIFE 2 YEARS'))
    unavailable(470)
    g.relic_time(year-1,year)
    assert.deepEqual(packed(g),file)
  }
}

// Release the tender after its first replacement. The remaining spare
// leaves with it. At year five only a local repair can end the outage.
reopen(afterFirst)
choose(469)
panel(4,0,3,3)
unavailable(469)
unavailable(470)
home()
visit(5)
reopen()
assert.ok(panel(4,0,4,second).includes('DARK   /   OPTICAL WINDOW ERODED'))
const beforeRepair=g.funds()
choose(470)
reopen()
panel(2,1,5,5)
assert.equal(g.funds(),beforeRepair)
unavailable(469)
unavailable(470)
console.log('PASS Tern tender 2/1/0/0, release after one spare, year-five outage and one local repair')
