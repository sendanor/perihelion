// Fixed 1,000 kg hull and 6,000 thrust isolate handling from the refit
// catalogue. Use the actual camera basis, steering and flight integrator.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

function functions(file, ...names) {
  const src = readFileSync('src/' + file + '.watt', 'utf8')
  return names.map(name => {
    const start = src.indexOf('  (func $' + name + ' ')
    assert.ok(start >= 0, name)
    const body = src.slice(start)
    return body.slice(0, body.search(/\n  \(func |\n\)/))
  }).join('\n')
}
const cli = process.env.WATT || (existsSync('../watt/target/debug/watt') ? '../watt/target/debug/watt' : 'watt')
mkdirSync('build', { recursive: true })
copyFileSync('src/flight.watt', 'build/flight.watt')
const src = readFileSync('src/duel.watt','utf8')
writeFileSync('build/duel.watt', src.split('(module')[0] + `(module
  (import-source "flight.watt" "advance" (func $sim_advance (param f64 f64 f64) (result f64)))
  (import-source "flight.watt" "norm" (func $sim_norm (param f64 f64) (result f64)))
  (import-source "flight.watt" "sine" (func $sim_sine (param i32) (result f64)))
  (memory (export "memory") 109 109)
  (global $rig i32 (i32.const 7103584))
  (global $steer_x (mut i32) (i32.const 0))
  (global $steer_y (mut i32) (i32.const 0))
  (global $sim_cargo i32 (i32.const 52))
  (func $minefield (result i32)
    (i32.and (i32.eq (i32.load offset=36 (global.get $rig)) (i32.const 2))
      (i32.eq (i32.load offset=28 (global.get $rig)) (i32.const 1))))
  (func $refit_thrust (result f64) (f64.const 6000))
  (func $refit_mass (result i32) (i32.const 1000))
  ${functions('sim','sim_length','sim_acceleration','steer_sine','steer_pair','steer_input')}
  ${functions('camera','fine_attitude','dot')}
  ${functions('pixels','clamp')}
  ${functions('lander','land_zero')}
  ${src.split('(module')[1].trim().slice(0,-1)}
  (func (export "start") (call $duel_start))
  (func (export "tick") (param $k i32) (call $duel_tick (local.get $k)))
  (func (export "action") (param $a i32) (call $duel_command (local.get $a)))
  (func (export "lock") (result i32) (call $duel_lock))
  (func (export "valid") (param $p i32) (param $config i32) (result i32)
    (call $duel_valid (local.get $p) (local.get $config)))
)`)
execFileSync(cli, ['build','build/duel.watt','-o','build/duel.wasm'],{stdio:'inherit'})
const code = new WebAssembly.Module(readFileSync('build/duel.wasm'))
const rig = 7103584, base = rig + 64
function flight(config, resume) {
  const g = new WebAssembly.Instance(code).exports
  const buffer = g.memory.buffer
  const m = new Int32Array(buffer, base, 14)
  const v = new Float64Array(buffer, base + 56, 9)
  const bytes = new Uint8Array(buffer,rig,192)
  const loadout = new Int32Array(buffer,rig,16)
  loadout[0] = config
  loadout[13] = 1001
  const end = new Int32Array(buffer,base + 128,1)
  end[0] = 2002
  if (resume) bytes.set(resume)
  else g.start()
  const check = () => {
    assert.equal(g.valid(base,config),1,JSON.stringify([...m]))
    assert.equal(loadout[13],1001)
    assert.equal(end[0],2002)
  }
  const run = (ticks,keys=0) => {
    for(let i=0;i<ticks;i++){
      g.tick(keys)
      check()
    }
  }
  check()
  return {g,m,v,bytes,loadout,run,check}
}

const pulse = 64, tether = 128, radiator = 32, shield = 16, manta = 1
const fire = 256, forward = 4, brake = 8

// Held fire without waiting for initial lock wastes a shot. The
// radiator avoids a thermal trip, but not the energy limit.
for (const [config, finish, hull] of [
  [pulse, 901, 34], [pulse | radiator, 381, 78],
  [tether, 481, 78], [tether | manta | shield, 481, 92]
]) {
  const pilot = flight(config)
  assert.equal(pilot.g.lock(),0)
  pilot.run(200,fire)
  assert.equal(pilot.m[11],Number(config === pulse))
  const restored = flight(config,pilot.bytes)
  for (let t=201;t<=finish;t++) {
    pilot.run(1,fire)
    restored.run(1,fire)
    assert.deepEqual(restored.bytes,pilot.bytes)
    assert.equal(pilot.m[0], t === finish ? 2 : 1)
  }
  assert.equal(pilot.m[6],0)
  assert.equal(pilot.m[5],hull)
  pilot.run(5,fire)
  for (const id of [1030,1031,1032,1038]) pilot.g.action(id)
  assert.deepEqual(pilot.bytes,restored.bytes)
}

// Local inertial frame. Turn after the burn. Coasting preserves the
// velocity vector and braking cancels it, independent of attitude.
{
  const {g,m,v,run,check} = flight(pulse)
  g.action(1030)
  run(60,forward)
  assert.ok(Math.abs(v[0]-3)<1e-10)
  assert.ok(Math.abs(v[3]-6)<1e-10)
  run(60,2 | 64)
  assert.equal(m[12],90*1024)
  assert.equal(m[13],-90*1024)
  assert.ok(Math.abs(v[0]-9)<1e-10)
  assert.equal(v[1],0)
  assert.equal(v[2],0)
  g.action(1031)
  assert.deepEqual([...m.slice(3,10)],[840,210,100,100,36,16,0])
  g.action(1031)
  assert.equal(m[3],840)
  run(61,brake)
  assert.ok(Math.abs(v[0]-12)<1e-10)
  assert.equal(v[3],0)
  g.action(1030)
  run(110)
  assert.equal(g.lock(),1)
  assert.equal(m[3],1000)
  assert.equal(m[4],0)
  g.action(1031)
  assert.equal(m[6],90)
  check()
  run(60,forward)
  assert.ok(v[4] !== 0 && v[5] !== 0)
}

// Direct aiming. An input overrules an active servo. At the same
// bearing, the tether can catch a drive outside the pulse cone.
for (const config of [pulse,tether]) {
  const {g,m,run} = flight(config)
  run(4,2)
  assert.equal(m[12],6*1024)
  g.action(1030)
  g.action(1031)
  assert.equal(m[6],config===pulse ? 100 : 80)
  run(36)
  assert.equal(m[12],6*1024)
  g.action(1038)
  run(1,fire)
  assert.equal(m[0],4)
}

// Manual flight using the projected bearing as a pilot would. Only fire
// after alignment. No controller writes to the encounter record.
for (const config of [pulse,tether]) {
  const {g,m,v,run} = flight(config)
  g.action(1030)
  for (let t=0;t<1200 && m[0]===1;t++) {
    const x = v[6]-v[0], y = v[7]-v[1], z = v[8]-v[2]
    const degrees = 180/Math.PI
    const yaw = (m[12]/1024+180)%360-180
    const dx = Math.atan2(y,x)*degrees-yaw
    const dy = Math.atan2(z,Math.hypot(x,y))*degrees-m[13]/1024
    const keys = (dx>0.75 ? 2 : dx< -0.75 ? 1 : 0) | (dy>0.75 ? 128 : dy< -0.75 ? 64 : 0)
    run(1,keys | (Math.hypot(dx,dy)<2 ? fire : 0))
  }
  assert.equal(m[0],2)
  assert.equal(m[2],0)
}

// Unarmed rescue, cancellation and reacquisition, including an exact
// restore while the rival is still interfering with the transmitter.
for (const config of [0,pulse,shield | manta]) {
  const pilot = flight(config)
  pilot.g.action(1032)
  pilot.run(50,fire)
  pilot.g.action(1032)
  assert.equal(pilot.loadout[6],0)
  pilot.g.action(1032)
  pilot.run(250,fire)
  const restored = flight(config,pilot.bytes)
  restored.run(349,fire)
  assert.equal(restored.m[0],1)
  restored.run(1)
  pilot.run(350)
  assert.deepEqual(pilot.bytes,restored.bytes)
  assert.equal(pilot.m[0],5)
  assert.equal(pilot.m[6],100)
  assert.equal(pilot.m[3],1000)
  assert.equal(pilot.loadout[6],601)
}

// Damage impairs thrust. No automatic attack, even under pressure.
// A shield postpones shutdown until the freighter's own deadline.
{
  const {g,m,v,run} = flight(0)
  run(900,fire)
  assert.equal(m[5],34)
  g.action(1030)
  assert.equal(m[6],100)
  run(60,forward)
  assert.ok(Math.abs(Math.hypot(...v.slice(3,6))-3)<1e-10)
  run(540)
  assert.equal(m[0],3)
  assert.equal(m[5],0)
  const defended = flight(shield)
  defended.run(1800)
  assert.equal(defended.m[0],3)
  assert.equal(defended.m[5],28)
}

// Check staged bytes without borrowing live guide, charge or position.
{
  const {g,bytes,run} = flight(pulse)
  run(200,fire)
  const original = bytes.slice()
  const staged = 60000
  const candidate = new Uint8Array(g.memory.buffer, staged-64, 192)
  const fields = new DataView(g.memory.buffer,staged-64,192)
  assert.equal(g.valid(staged,0),1)
  candidate.set(bytes)
  assert.equal(g.valid(staged,pulse),1)
  assert.equal(g.valid(staged,0),0)
  for (const [offset,bad] of [
    [-40,601],[0,2],[4,1801],[8,2],[12,1001],[16,1001],[20,0],
    [24,91],[28,37],[32,17],[36,2],[40,31],[44,2],[48,-1],[52,92161]
  ]) {
    candidate.set(bytes)
    fields.setInt32(64+offset,bad,true)
    assert.equal(g.valid(staged,pulse),0,'invalid offset '+offset)
  }
  for (let i=56;i<128;i+=8) {
    candidate.set(bytes)
    fields.setFloat64(64+i,NaN,true)
    assert.equal(g.valid(staged,pulse),0)
  }
  assert.deepEqual(bytes,original)
}
// Only the military escort meets the drifting field. Its initial line
// intersects a stationary hull. A burn under guidance passes clear.
for (const config of [0,pulse]) {
  const pilot = flight(config)
  pilot.loadout[7] = 1
  pilot.loadout[9] = 2
  pilot.g.action(1032)
  pilot.run(378)
  assert.equal(pilot.loadout[14],0)
  pilot.run(1)
  assert.equal(pilot.loadout[14],1)
  assert.equal(pilot.loadout[15],120)
  assert.equal(pilot.m[3],0)
  pilot.g.action(1032)
  assert.equal(pilot.loadout[6],0)
  const restored = flight(config,pilot.bytes)
  restored.run(120,fire)
  pilot.run(120,fire)
  assert.deepEqual(restored.bytes,pilot.bytes)
  assert.equal(pilot.loadout[15],0)
  pilot.g.action(1032)
  pilot.run(600)
  assert.equal(pilot.m[0],5)
  assert.equal(pilot.m[3],1000)
  pilot.loadout[9] = 1
  assert.equal(pilot.g.valid(base,config),0)
}
for (const manual of [true,false]) {
  const pilot = flight(0)
  pilot.loadout[7] = 1
  pilot.loadout[9] = 2
  if (manual) {
    pilot.g.action(1030)
    pilot.run(20,2)
  }
  pilot.g.action(1032)
  pilot.run(240,forward)
  pilot.run(360)
  assert.equal(pilot.loadout[14],2)
  assert.equal(pilot.m[0],5)
  assert.equal(pilot.m[3],1000)
}

console.log('Encounter: inertial flight, thermal limits, guidance, rescue, impairment, mine and staged replay passed')
