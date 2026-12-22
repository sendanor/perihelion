// A 60 Hz trajectory test. No browser, camera path or live campaign state.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.DESCENT_WASM || 'build/descent.wasm'))
function flight(save) {
  const g = new WebAssembly.Instance(module).exports
  const bytes = new Uint8Array(g.memory.buffer, 7102304, 120)
  const data = new Float64Array(g.memory.buffer, 7102304, 14)
  if (save) bytes.set(save)
  else g.orbit()
  return {g, bytes, data,
    height: () => Math.hypot(data[0], data[1], data[2]) - 10000,
    speed: () => Math.hypot(data[3], data[4], data[5])}
}

const coast = flight()
const period = 2 * Math.PI * 12000 / Math.sqrt(150000000 / 12000)
assert.ok(Math.abs(coast.speed() - 2 * Math.PI * 12000 / period) < 1e-10)
const empty = flight()
empty.data[12] = 0
empty.g.aim(56,56)
for (let t = 0; t < Math.round(period * 60); t++) {
  if (t===Math.round(period*30)) {
    const farSide = coast.bytes.slice()
    assert.equal(coast.g.aim(0,0),0)
    assert.deepEqual(coast.bytes,farSide)
  }
  assert.equal(coast.g.tick(0,0,0), 0)
  assert.equal(empty.g.tick(0,0,0), 0)
  assert.ok(Math.abs(coast.height() - 2000) < 0.001, 'numerical orbital drift')
}
assert.deepEqual(empty.data.slice(0,6),coast.data.slice(0,6))
assert.equal(coast.data[12],500)
assert.equal(coast.data[13],0)
assert.equal(coast.g.air(1200),0)
assert.ok(coast.g.air(1199.999) < 1e-11)

const pilot = flight()
const initial = pilot.bytes.slice()
for (const x of [NaN, Infinity, -5001]) {
  assert.equal(pilot.g.aim(x,0),0)
  assert.deepEqual(pilot.bytes, initial)
}
assert.equal(pilot.g.tick(0,NaN,0),-1)
assert.deepEqual(pilot.bytes, initial)
const hot = flight()
hot.data[13] = 2200
hot.g.tick(0,8,0)
assert.ok(Math.abs((500-hot.data[12])*60 - 4)<1e-8)
assert.equal(pilot.g.aim(1500,-1200),1)
for(let t=0;t<2100;t++) pilot.g.tick(0,0,0)
assert.ok(pilot.height() < 1200 && pilot.height() > 0)
const before = pilot.data.slice()
pilot.g.manual()
assert.deepEqual(pilot.data,before)
pilot.g.tick(0,8,0)
assert.ok(pilot.data[4] > before[4])
const newPath = pilot.data.slice(0,6)
assert.equal(pilot.g.aim(56,56),1)
assert.deepEqual(pilot.data.slice(0,6),newPath)
let result = 0
for(let t=0;t<7000 && !result;t++) result=pilot.g.tick(0,0,0)
assert.equal(result,1)
assert.ok(Math.hypot(pilot.data[0]-56,pilot.data[1]-56) < 1)

function descend(east,north) {
  const auto = flight()
  const stick = flight()
  assert.equal(auto.g.aim(east,north),1)
  let resume, result = 0, previousAir = 0
  for(let t=0;t<12000 && !result;t++) {
    const old = auto.data.slice()
    result = auto.g.tick(0,0,0)
    const v = auto.data
    // Feed the same thrust request into the manual path. The stick has
    // no target at all. Both trajectories must remain bit-identical.
    assert.equal(stick.g.tick(v[9],v[10],v[11]),result)
    assert.deepEqual(stick.data.slice(0,6),v.slice(0,6))
    assert.deepEqual(stick.data.slice(12),v.slice(12))
    assert.ok(Math.hypot(v[0]-old[0],v[1]-old[1],v[2]-old[2]) < 2.2)
    assert.ok(Math.hypot(v[3]-old[3],v[4]-old[4],v[5]-old[5]) < 0.2)
    assert.ok(old[12] >= v[12] && old[12]-v[12] <= 8/60 + 1e-10)
    const density = auto.g.air(auto.height())
    assert.ok(Math.abs(density-previousAir) < 0.004)
    previousAir = density
    if (resume) {
      assert.equal(resume.g.tick(0,0,0), result)
      assert.deepEqual(resume.bytes,auto.bytes)
    } else if (density>0.1) resume=flight(auto.bytes)
  }
  assert.ok(resume)
  assert.equal(result,1)
  assert.ok(auto.speed()<=2 && auto.data[12]>0 && auto.data[13]>0)
  assert.ok(Math.abs(auto.height())<1e-8)
  const error = Math.hypot(auto.data[0]-east,auto.data[1]-north)
  assert.ok(error < 0.25, 'missed selected pad')
  const landed=auto.bytes.slice()
  assert.equal(auto.g.tick(0,0,8),1)
  assert.equal(auto.g.aim(0,0),0)
  assert.deepEqual(auto.bytes,landed)
  console.log('Site',east,north,'error (m)',error.toFixed(3),'touchdown (m/s)',auto.speed().toFixed(3))
  return auto
}

const ground = new WebAssembly.Instance(new WebAssembly.Module(
  readFileSync(process.env.FOOTPRINT_WASM || 'build/footprint.wasm'))).exports
const suggested = ground.foot_suggest(ground.foot_plan(3,3))
assert.equal(suggested,27)
const site = descend(16*(suggested%8)+8,16*(suggested>>3)+8)
descend(1500,-1200)
descend(-4500,0)
const low = flight()
low.g.aim(56,56)
low.data[12]=100
for(let t=0;t<6000 && low.g.tick(0,0,0)===0;t++) {}
assert.equal(low.g.tick(0,0,0),2)
assert.ok(low.speed()>2 && low.data[12]===0)
assert.ok(Math.hypot(low.data[0]-56,low.data[1]-56)>8, 'no target snap')

// A flat site at the pole. Use actual contact coordinates in its survey grid.
const pad = ground.foot_hit(site.data[0],site.data[1],site.height())
assert.equal(pad,ground.foot_plan(3,3))
assert.equal(ground.foot_place(pad,1),0)
assert.equal(ground.foot_place(ground.foot_plan(3,4),2),0)
assert.equal(ground.foot_place(ground.foot_hit(56,88,0),5),0)
console.log('PASS coast, continuous entry, manual thrust replay, retarget, mid-air restore, hard landing and shared pad')
