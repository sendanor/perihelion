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

function descend(east,north,weather) {
  const auto = flight()
  const stick = flight()
  assert.equal(auto.g.aim(east,north),1)
  let resume, result = 0, previousAir = 0
  for(let t=0;t<12000 && !result;t++) {
    // A cold restore samples the same wind at the same tick. The save
    // itself contains no weather scratch state.
    if(weather){
      const wind=weather(t)
      for(const test of [auto,stick,resume])test?.g.set_wind(...wind)
    }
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
const cape = descend(1500,-1200)
descend(-4500,0)
const squall = t=>[17*Math.sin(t/80),-8,3]
for(const approach of [site,cape]){
  const landing=descend(approach.data[6],approach.data[7],squall)
  assert.notEqual(landing.data[12],approach.data[12],'guidance compensates wind')
  assert.notEqual(landing.data[13],approach.data[13],'airspeed changes heating')
}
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

// Compare an unpowered step with the work done relative to moving air.
// Compute the gravity correction independently from both endpoint radii.
function windStep(height, ground, wind) {
  const {g, data} = flight()
  const z = 10000 + height
  data.set([0, 0, z, ...ground])
  data[13] = 100
  g.set_wind(...wind)
  assert.equal(g.tick(0,0,0), 0)
  const fraction = Math.max(0, (1200-height)/1200)
  const relative = ground.map((v,i)=>v-fraction*wind[i])
  const speed = Math.hypot(...relative)
  const drag = -0.00012 * fraction**2 * speed
  const heat = 0.00012 * fraction**2 * speed**3 / 60
  const radius = Math.hypot(...data.slice(0,3))
  const near = (a,b)=>assert.ok(Math.abs(a-b)<1e-10, a+' vs '+b)
  for(let i=0;i<3;i++){
    const origin = i===2 ? z : 0
    const gravity = -150000000 * origin/z**3
    const endGravity = -150000000 * data[i]/radius**3
    const resistance = drag*relative[i]
    near(data[i], origin + ground[i]/60 + (gravity+resistance)/7200)
    near(data[3+i], ground[i] + (resistance+(gravity+endGravity)/2)/60)
  }
  near(data[13], 99.9+heat)
  assert.equal(data[12],500)
  return data
}
const head=windStep(600,[12,0,0],[-10,0,0])
const tail=windStep(600,[12,0,0],[10,0,0])
assert.ok(head[13]>tail[13] && head[3]<tail[3])
const gust=windStep(8,[0,0,0],[9,-11,6])
assert.ok(gust[3]>0 && gust[4]<0)
windStep(150,[7,-3,6],[-8,4,9])
assert.equal(windStep(600,[3,4,0],[6,8,0])[13],99.9)
for(const height of [1200,2000]){
  assert.deepEqual(windStep(height,[6,-3,1],[9,-11,6]),windStep(height,[6,-3,1],[0,0,0]))
}

// F01d baseline. At 600 m the layer fraction is 1/2. With no wind,
// 200 m/s adds exactly 4 heat units after cooling. Test the actual
// reserve debit on this tick, independently of the displayed gauge.
for(const [height,heat,limit] of [
  [600,1999.99,8], [600,2000,8], [600,2000.01,4], [1200,1996.01,8]
]){
  const start=flight()
  start.data.set([0,0,10000+height,200,0,0])
  start.data[13]=(heat-(height===600?4:0))/0.999
  const restored=flight(start.bytes)
  for(const {g,data} of [start,restored]){
    assert.equal(g.tick(8,0,0),0)
    assert.ok(Math.abs(data[13]-heat)<1e-10)
    assert.equal(data[12],500-limit/60)
  }
  assert.deepEqual(restored.bytes,start.bytes)
}
console.log('PASS post-heating thrust boundary, layer edge and restored flight state')

// A soft landing in crosswind can have high airspeed. A hard landing
// with a matching tailwind can have near-zero airspeed.
for(const [vx,wind,expected] of [[0,20,1],[4,4,2]]){
  const {g,data}=flight()
  data.set([0,0,10000,vx,0,-0.5])
  g.set_wind(wind,0,0)
  assert.equal(g.tick(0,0,0),expected)
  assert.equal(Math.hypot(...data.slice(3,6))<=2,expected===1)
}
const clean=flight(), bad=flight()
for(const test of [clean,bad]){
  test.data.set([0,0,10005,0,0,0])
  test.g.set_wind(-4,8,-3)
}
for(const invalid of [[NaN,1,1],[1,Infinity,1],[1,1,-Infinity],[800,0,800]]){
  bad.g.set_wind(...invalid)
  for(const test of [clean,bad])assert.equal(test.g.tick(0,0,0),0)
  assert.deepEqual(bad.bytes,clean.bytes,'invalid observations preserve the last vector')
}
bad.g.orbit()
bad.data.set([0,0,10005,0,0,0])
bad.g.tick(0,0,0)
assert.equal(bad.data[13],0,'new flight clears transient wind')
console.log('PASS wind gradient, air heating, inertial drift, vacuum, stale input and ground speed')

// A pilot stationary above the chosen pad needs an upwind command
// that balances the horizontal drag exactly, even when the air moves.
for(const wind of [-20,20]){
  const {g,data}=flight()
  data.set([0,0,10002,0,0,0])
  assert.equal(g.aim(0,0),1)
  g.set_wind(wind,0,0)
  assert.equal(g.tick(0,0,0),0)
  const counter=-0.00012*(1198/1200)**4*wind*Math.abs(wind)
  assert.ok(Math.abs(data[9]-counter)<1e-12)
  assert.equal(data[3],0)
  assert.equal(data[0],0)
}
console.log('PASS upwind guidance holds the selected ground track')
