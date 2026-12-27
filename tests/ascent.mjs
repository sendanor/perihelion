// Exercise the shared 60 Hz integrator in isolation, or the linked game
// with ASCENT_WASM=build/game.wasm ASCENT_BASE=7102304.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

function standalone() {
  const cli = process.env.WATT || (existsSync('../watt/target/debug/watt') ? '../watt/target/debug/watt' : 'watt')
  const descent = readFileSync('src/descent.watt','utf8').trimEnd().slice(0,-1)
  const ascent = readFileSync('src/ascent.watt','utf8').split('(module')[1]
  mkdirSync('build',{recursive:true})
  copyFileSync('src/flight.watt','build/flight.watt')
  writeFileSync('build/ascent.watt',descent+'\n'+ascent)
  execFileSync(cli,['build','build/ascent.watt','-o','build/ascent.wasm'],{stdio:'inherit'})
  return 'build/ascent.wasm'
}

const code = new WebAssembly.Module(readFileSync(process.env.ASCENT_WASM || (process.argv.includes('--linked') ? 'build/game.wasm' : standalone())))
const base = Number(process.env.ASCENT_BASE || 7102304)
function flight(record) {
  const g = new WebAssembly.Instance(code).exports
  const state = new Uint8Array(g.memory.buffer,base,120)
  const d = new Float64Array(g.memory.buffer,base,14)
  if (record) state.set(record)
  else {
    g.orbit()
    d[12] = 800
  }
  return {g,state,d,
    height: () => Math.hypot(d[0],d[1],d[2])-10000,
    speed: () => Math.hypot(d[3],d[4],d[5])}
}

function journey(east,north,abortTick) {
  const {g,state,d,height,speed} = flight()
  assert.equal(g.aim(east,north),1)
  let t = 0, contact = 0
  while(!contact && t++ < (abortTick ?? 10000)) contact = g.tick(0,0,0)
  assert.equal(contact,abortTick ? 0 : 1)
  const old = d.slice()
  assert.equal(g.ascend(),1)
  assert.equal(d[12],old[12])
  assert.equal(d[13],old[13])
  if (contact) {
    assert.equal(speed(),0)
    assert.ok(height() > 0 && height() < 0.00002)
  } else assert.deepEqual(d,old)
  const launch = state.slice()

  let result = 0, ticks = 0, resumed
  while(!result && ticks++ < 6000) {
    const before = d.slice()
    const input = state.slice()
    result = g.climb()
    if (result === 1) {
      // The final tick is charged by both live flight and the forecast.
      // Compare all 120 bytes with an independent unpowered step.
      const coast = flight(input)
      assert.equal(coast.g.tick(0,0,0),0)
      assert.deepEqual(state,coast.state,'orbit acquisition must integrate its last tick')
      assert.equal(before[12],d[12])
      assert.equal(d[13],before[13]*0.999)
      assert.ok(Math.hypot(d[0]-before[0],d[1]-before[1],d[2]-before[2]) > 1.86)
    }
    assert.ok(Math.hypot(d[0]-before[0],d[1]-before[1],d[2]-before[2]) < 2.5)
    assert.ok(before[12] >= d[12] && before[12]-d[12] <= 8/60 + 1e-10)
    if (resumed) {
      assert.equal(resumed.g.climb(),result)
      assert.deepEqual(resumed.state,state)
    } else if (ticks===300) resumed = flight(state)
  }
  assert.ok(resumed)
  assert.equal(result,1)
  assert.ok(Math.abs(height()-2000)<0.01)
  assert.ok(Math.abs(speed()-Math.sqrt(150000000/12000))<0.002)
  assert.ok(d[12] < old[12] && d[12]>0)
  const left = d[12]
  const period = 2*Math.PI*12000/Math.sqrt(150000000/12000)
  for(let i=0;i<Math.round(60*period);i++){
    assert.equal(g.tick(0,0,0),0)
    assert.ok(Math.abs(height()-2000)<0.12,'orbital drift exceeds 12 cm')
  }
  assert.equal(d[12],left)
  return launch
}

const launch = journey(56,56)
journey(1500,-1200)
for(const when of [1000,2000,3000,3360]) journey(56,56,when)

// Exactly vertical flight at either pole has no preferred tangent.
// A right-handed fallback still spends propellant and accelerates east.
for(const sign of [-1,1]){
  const pole=flight(launch)
  pole.d.set([0,sign*10300,0,0,0,0])
  const reserve=pole.d[12]
  assert.equal(pole.g.climb(),0)
  assert.ok(pole.d[3]>0 && pole.d[4]*sign>0)
  assert.equal(pole.d[5],0)
  assert.ok(pole.d[12]<reserve)
}
// An abort started too late must report contact on this very tick.
const late=flight(launch)
late.d.set([0,0,10000.01,0,0,-12])
assert.equal(late.g.climb(),2)
assert.equal(late.state[116],2)

const dry = flight(launch)
dry.d[12]=0.05
assert.equal(dry.g.climb(),2)
assert.equal(dry.d[12],0)
const empty = dry.state.slice()
assert.equal(dry.g.ascend(),0)
assert.equal(dry.g.climb(),2)
assert.deepEqual(dry.state,empty)

const crash = flight()
crash.d[12]=100
assert.equal(crash.g.aim(56,56),1)
for(let t=0;t<6000 && !crash.g.tick(0,0,0);t++) {}
assert.equal(crash.g.tick(0,0,0),2)
crash.d[12]=300
const before = crash.state.slice()
assert.equal(crash.g.ascend(),0)
assert.equal(crash.g.climb(),2)
assert.deepEqual(crash.state,before)
console.log('PASS two launches, four aborts, ascent reload, full unpowered orbits, depletion and hard contact')
