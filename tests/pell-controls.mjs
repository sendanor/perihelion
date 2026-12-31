// Prepare once with node tests/pell-controls.mjs --prepare.
// Reuse those bytes with node tests/pell-controls.mjs path/to/game.wasm.
// The original pell-match suite and its frozen ten cases remain separate.
import assert from 'node:assert/strict'
import {textRuns} from './game-io.mjs'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const build = fileURLToPath(new URL('../build/',import.meta.url))
const reference = build + 'pell-controls.wasm'
const input = process.argv[2]
assert.ok(process.argv.length <= 3, 'Usage: node tests/pell-controls.mjs [--prepare|game.wasm]')
if (input === '--prepare') {
  const sibling = fileURLToPath(new URL('../../watt/target/debug/watt',import.meta.url))
  const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
  const source = fileURLToPath(new URL('pell-controls.watt',import.meta.url))
  mkdirSync(build, {recursive:true})
  const options = {stdio:'inherit', env:{...process.env, LLVM_PROFILE_FILE:build+'compiler-%p.profraw'}}
  execFileSync(cli, ['test', source], options)
  execFileSync(cli, ['build', source, '-o', reference], options)
  process.exit(0)
}

const load = path => new WebAssembly.Module(readFileSync(path))
const {wall_tick} = new WebAssembly.Instance(load(reference)).exports
const game = load(input || process.env.GAME_WASM || build + 'game.wasm')
// Lane phases in ticks and signs of the axial target speeds. A replacement
// consumes the lock before the next burn, even on the same display row.
const phases = [4980,5330,4450,6250,5910,6010]
const directions = [1,1,-1,1,-1,-1]
const lap = 13920
const expiry = lap - phases[2]
const starts = [
  // Axial metres and m/s. These paths stay outside both survey windows.
  {x:0, vx:0, lane:2},
  {x:-14.08, vx:-13, lane:2, tick:4682},
  {x:-14.08, vx:-13, lane:2, tick:4682+lap},
  {x:-96, vx:-6, lane:2},
  {x:-96, vx:-6, lane:1},       // Match arrests the same closing motion
  {x:-130, vx:-14, lane:0},     // too close to stop before the wall
  {x:100, vx:-8, lane:4},
  {x:50, vx:5, lane:5},         // reverse before entry
  {x:5631, vx:8, lane:1},
  {x:5680, vx:6, lane:3},
  {x:5150, vx:60, lane:0},      // reach passage speed before entry
  {x:156, vx:0, lane:2},        // exactly ten seconds
  {x:156.01, vx:0, lane:2},     // one centimetre past the horizon
  // One pulse suffices to reach the wall within ten seconds.
  {x:-14.5, vx:-12.9, lane:2, fuel:1},
  {x:-14.5, vx:-12.9, lane:2, fuel:0},
  {x:-14.5, vx:-12.9, lane:2, tick:expiry-2},
  {x:-14.5, vx:-12.9, lane:2, tick:expiry-1},
]
const modes = ['coast', 'locked', 'match', 'toggle', 'release']

function flightAt(x, vx, tick, fuel) {
  const g = new WebAssembly.Instance(game).exports
  g.init(0)
  g.scene.value = 1
  const view = new DataView(g.memory.buffer)
  // Settled delivery, empty stock ship outbound in Pell.
  for (const [at,value] of [[0,tick],[40,4],[44,1],[60,5],[100,fuel],[4096,1]])
    view.setUint32(at,value,true)
  view.setFloat64(64,x,true)
  view.setFloat64(80,vx,true)
  return {g,view}
}

function sample({x, vx, lane, tick=3234, fuel=10000}, mode) {
  const {g,view} = flightAt(x,vx,tick,fuel)
  const flight = new Uint8Array(g.memory.buffer,0,176)
  const initial = flight.slice()
  const generation = Math.floor((tick+phases[lane])/lap)
  const lock = 0x40400000 + 8*generation + lane
  const lifetime = (generation+1)*lap - phases[lane] - tick - 1
  function select(action) {
    g.key(26)
    g.frame(0)
    g.touch_action(69,action)
    assert.equal(g.scene.value,1)
  }
  if (mode !== 'coast') {
    select(1191+lane)
    assert.equal(g.lock_id(),lock)
  }
  if (mode === 'match' || mode === 'toggle' || mode === 'release') {
    g.command(3)
    assert.equal(view.getUint32(48,true),1)
    if (mode !== 'match') {
      // Read the active warning first. A cached ETA must expire on the
      // command itself, even before another flight tick or cockpit frame.
      g.impact_port()
      g.impact_tenths()
      if (mode === 'toggle') g.command(3) // leave the contact selected
      else select(1197) // release the contact itself
    }
  }

  const held = mode === 'match'
  const locked = mode !== 'coast' && mode !== 'release'
  initial[48] = Number(held)
  const direction = held ? directions[lane] : 0
  const budget = Math.min(fuel,lifetime)
  // Both engines must start from the same representable position and speed.
  const cm = Math.round(x*100)
  const dmPerSecond = Math.round(vx*10)
  assert.equal(cm/100,x)
  assert.equal(dmPerSecond/10,vx)
  const crossing = wall_tick(cm,dmPerSecond,direction,budget)
  // This ship faces +X. Use the direction at entry, even after a reversal.
  const expectedPort = crossing < 0 ? 3 : 1
  const expectedSide = crossing < 0 ? 3 : 0
  const expected = crossing
    ? [expectedPort, Math.ceil(Math.abs(crossing)/6), 0, expectedSide]
    : [0, 0, 0, null]
  const port = g.impact_port()
  const actual = [port,g.impact_tenths(),g.impact_ship(),port ? g.impact_side() : null]
  assert.deepEqual(flight,initial,'command or forecast changed flight state')
  assert.equal(g.lock_id(),locked ? lock : 0)

  // One actual step checks that the controller still applies the order.
  // An alarm must neither dodge the wall nor keep a released burn active.
  g.step(0)
  const impulse = budget && vx*direction < 75 ? direction : 0
  assert.equal(view.getUint32(0,true),tick+1)
  assert.equal(view.getUint32(48,true),Number(held && lifetime>0))
  assert.ok(Math.abs(view.getFloat64(80,true)-(vx+impulse/10)) < 1e-9)
  assert.ok(Math.abs(view.getFloat64(64,true)-(x+vx/60+impulse/1200)) < 1e-9)
  for (const axis of [72,88,148,156]) assert.equal(view.getFloat64(axis,true),0)
  assert.equal(view.getUint32(100,true),fuel-Math.abs(impulse))
  assert.equal(g.lock_id(),locked && lifetime ? lock : 0)
  return {expected,actual}
}

for (const mode of modes) {
  let failed = 0
  for (const start of starts) {
    const {expected,actual} = sample(start,mode)
    if (expected.every((value,i) => value === actual[i])) continue
    console.error('FAIL',mode,start,'expected [port, tenths, ship, side]',expected,'got',actual)
    failed++
  }
  console.log(mode, (starts.length-failed)+'/'+starts.length)
  if (failed) process.exitCode = 1
}

// Synthetic Pell rollover. At C8940 the new Ibis is 39.75 m behind us.
// Its 39 m nose closes at (75−15)/60 = 1 m per tick. Miss by moving off lane.
for (const y of [130,175]) {
  const {g,view} = flightAt(-5860.5,15,8939,10000)
  view.setFloat64(72,y,true)
  view.setFloat64(148,-52,true)
  g.hd.value = 1
  g.key(26)
  g.frame(0)
  g.touch_action(69,1191)
  g.command(3)
  for (const tick of [8939,8940]) {
    assert.equal(view.getUint32(0,true),tick)
    assert.equal(g.lock_id(),tick === 8939 ? 0x40400000 : 0)
    assert.equal(view.getUint32(48,true),tick === 8939 ? 1 : 0)
    if (y === 130) {
      assert.deepEqual([g.impact_port(),g.impact_tenths(),g.impact_ship(),g.impact_side()],
        [2,1,0x40000008,3], 'replacement approaches from aft at C'+tick)
      g.frame(0)
      assert.match(textRuns(g).join(' '),/IMPACT\s+IBIS 01\s+AFT/)
    } else assert.equal(g.impact_port(),0)
    g.step(0)
  }
  assert.equal(view.getUint32(0,true),8941)
  assert.equal(view.getUint32(100,true),10000)
  assert.equal(view.getFloat64(80,true),y === 130 ? 90 : 15)
  assert.equal(g.impact_port(),0)
}
console.log('PASS Pell Match replacement bearing, contact and near miss')
