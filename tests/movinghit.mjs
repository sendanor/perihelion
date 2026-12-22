// Passage geometry is specified independently of flyby.watt and the ship
// model. Travel to Kestrel normally, then probe controlled encounter paths.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { continueSave, snapshot } from './game-io.mjs'
import { reseal } from './save-envelope.mjs'

const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(code).exports
let g = fresh()
const view = () => new DataView(g.memory.buffer)
const word = p => view().getUint32(p,true)
const put = (p,v) => view().setUint32(p,v,true)
const real = p => view().getFloat64(p,true)
const motion = (x,y,z,vx=0,vy=0,vz=0) =>
  [x,y,z,vx,vy,vz].forEach((v,i)=>view().setFloat64([64,72,148,80,88,156][i],v,true))
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
function advance(n) { while(n-- > 0) g.update(0) }
function cold(bytes=snapshot(g)) {
  g=fresh()
  continueSave(g,bytes,'passage collision')
  assert.deepEqual(snapshot(g),bytes)
}
function label(p) {
  const bytes=new Uint8Array(g.memory.buffer,p,40)
  return Buffer.from(bytes.slice(0,bytes.indexOf(0))).toString()
}
function risk(port,id,eta) {
  const before=snapshot(g)
  assert.equal(g.impact_port(),port,'first contact at tick '+word(0))
  assert.equal(g.impact_ship(),id,'passage at tick '+word(0))
  if(eta!==undefined) assert.equal(g.impact_tenths(),eta,'ETA at tick '+word(0))
  assert.deepEqual(snapshot(g),before)
}

g.boot(0)
for(const k of [1,1,1,1]) { g.frame(0); g.key(k) }
g.key(7)
advance(4371)
assert.equal(word(44),2)
g.key(1)
advance(180)
g.key(23)
assert.equal(g.course_idle(),1)
assert.equal(word(0),4551)
const free=snapshot(g)
const shield=free.slice()
const arm=new DataView(shield.buffer,shield.byteOffset+shield.length-4100)
arm.setUint32(3584,16,true)
arm.setUint32(3588,1,true)
reseal(shield)

const lanes=[
  [4980,130,-52,1], [5330,150,-98,1], [4450,-154,69,-1],
  [6250,-101,85,1], [5910,137,-74,-1], [6010,164,-101,-1]
]
const key=0x40000000
function pose(lane,t=word(0)) {
  const [offset,y,z,sign]=lanes[lane]
  const x=(sign===1?-5900:11500)+sign*1.25*((t+offset)%13920)
  return {x,y,z,sign}
}

// Six traffic lanes, collision on the nose and the engine end. Measure
// speed in the moving frame even for a slow brush at high absolute speed.
for(let lane=0;lane<6;lane++) for(const armed of [false,true]) for(const dir of [1,-1]){
  cold(armed?shield:free)
  const {x,y,z,sign}=pose(lane)
  const face=dir===1?39:-48
  const closing=dir===1?75:2
  motion(x+sign*(face+dir*closing/120),y,z,sign*(75-dir*closing))
  put(104,0); put(108,10000)
  risk(2,key+lane,1)
  cold()
  risk(2,key+lane,1)
  g.sound()
  advance(1)
  const loss=dir===1?(armed?3750:7500):0
  assert.equal(g.sound(),6)
  assert.equal(word(108),10000-loss)
  assert.equal(word(104),loss>>1)
  assert.equal(word(7103592),Number(!armed && dir===1))
  assert.equal(g.course_idle(),1)
  near(real(64),x+sign*(1.25+face))
  near(real(80),sign*(75+dir*closing/4))
  risk(0,0,0)
  cold()
  advance(60)
  assert.equal(word(108),Math.min(10000,10000-loss+120))
  near(real(80),sign*(75+dir*closing/4))
}
console.log('PASS six moving ships, bow and engines, moving-frame speed, shields, recoil and cold continuation')

// An inbound threat while the pilot is stopped. Neither the engine nor
// the pilot is moving on the local Y/Z axes. The only closing speed is
// the NPC's own X velocity. Compare alarm direction through a roll/yaw.
cold(free)
const {x,y,z}=pose(0)
motion(x+39+241*1.25,y,z)
put(96,0)
risk(2,key,41)
if(process.argv.includes('--fixtures'))writeFileSync('build/impact-traffic.sav',snapshot(g))
assert.equal(g.impact_side(),3)
put(96,180)
assert.equal(g.impact_side(),0)
put(96,90)
assert.equal(g.impact_side(),2)
put(168,90)
assert.equal(g.impact_side(),4)
put(168,0); put(96,180)
g.sound()
for(const touch of [0,1]) {
  const before=snapshot(g)
  g.touchUI.value=touch
  g.hd.value=1
  g.frame(1)
  assert.equal(g.alarm_time.value,41)
  assert.equal(label(g.alarm_name.value),'IBIS 01')
  assert.equal(label(g.alarm_bearing.value),'AHEAD')
  assert.equal(label(g.alarm_action.value),'TURN + THRUST')
  const runs=Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return Buffer.from(g.memory.buffer,p+16,view().getUint8(p+14)).toString().trim()
  })
  assert.ok(runs.includes(label(g.alarm_name.value)))
  assert.deepEqual(snapshot(g),before)
}
assert.equal(g.sound(),0)
g.key(10)
assert.equal(g.warp.value,1)
advance(1)
assert.equal(g.sound(),8)
advance(59)
assert.equal(g.sound(),0)
advance(1)
assert.equal(g.sound(),8)
risk(2,key,30)
g.key(2)
const paused=snapshot(g)
advance(120)
assert.deepEqual(snapshot(g),paused)
g.key(2)
advance(179)
risk(2,key,1)
cold()
advance(1)
assert.equal(word(7103592),1)
risk(0,0,0)
console.log('PASS relative bearing, stationary player, touch alarm, sound latch, pause and warp')

// Match the contact's speed for transverse tests. Enter a freighter's
// side, pass through a wing in one step and skim just beyond its tip.
cold(free)
motion(x,y+29.1,z+8,75,-12)
risk(2,key,1)
advance(1)
near(real(72),y+29)
near(real(88),3)
near(real(80),75)
assert.equal(word(7103592),1)
cold(free)
const scout=pose(1)
motion(scout.x,scout.y+29.1,scout.z+8,75,-12)
risk(2,key+1,12)
advance(1)
assert.equal(word(7103592),0,'scout lacks the freighter side pod')
near(real(88),-12)
cold(free)
motion(x,y+32.1,z,75,-12)
risk(2,key,1)
advance(1)
near(real(72),y+32)
near(real(88),3)
cold(free)
motion(x-24,y+36,z-12.5,75,0,990)
risk(2,key,1)
advance(1)
near(real(156),-247.5)
near(real(148),z-12)
assert.equal(word(7103592),1)
for(const offset of [44,44.001]){
  cold(free)
  motion(x-24,y+offset,z-12.5,75,0,990)
  risk(0,0,0)
  advance(1)
  near(real(156),990)
  assert.equal(word(7103592),0)
}
cold(free)
motion(x+39,y,z,76)
risk(0,0,0)
advance(5)
assert.equal(word(7103592),0)
cold(free)
motion(x+39,y,z,75)
risk(0,0,0)
advance(5)
assert.equal(word(7103592),0)
// Imported older flight already inside a freighter. Leave through the
// overlapping keel, wing roots and pods without striking an internal face.
cold(free)
motion(x-24,y,z,75,45)
cold()
advance(80)
assert.equal(word(7103592),0)
near(real(88),45)
console.log('PASS transverse entry, through-wing sweep, tangent, near miss, matching and receding')

// Both obstacles on the same vector, one at a time in each order.
cold(free)
motion(6100,109,-52,-120)
risk(2,key)
advance(30)
assert.equal(word(7103592),1)
assert.ok(real(64)>6000)
cold(free)
motion(5400,-90,85,400)
risk(1,0)
advance(60)
assert.equal(word(7103592),1)
assert.ok(real(64)<5700)

// The last tick of a ship's lifetime is still physical. No sweep
// across replacement or warning extrapolated past its disappearance.
cold(free)
advance(8938-word(0))
motion(11497.5+39+1.25,y,z)
risk(2,key,1)
advance(1)
assert.equal(word(7103592),1)
cold(free)
advance(8939-word(0))
const last=snapshot(g)
for(const px of [2800,11498.75+39.5,11498.75+40,11498.75+300]){
  cold(last)
  motion(px,y,z)
  risk(0,0,0)
  advance(1)
  assert.equal(word(7103592),0)
  near(real(80),0)
}
motion(-5900+40,y,z)
risk(2,key+8,1)
advance(1)
assert.equal(word(7103592),1)
console.log('PASS earliest ship/station, last valid segment and no phantom sweep at lane replacement')

// Compare in sweep fractions. Multiplying 21/600 back by 600 rounds
// slightly above 21, but the ship is still solid at the end of tick 21.
cold(free)
advance(8918-word(0))
motion(11537.75,130,-52)
cold()
for(let left=21; left>0; left--){
  risk(2,key,Math.ceil(left/6))
  advance(1)
}
assert.equal(word(0),8939)
assert.equal(word(7103592),1)
near(real(80),93.75)

// Every possible remaining duration in the ten-second window, for all
// six ships. Probe one micrometre either side without a tolerance band.
for(let lane=0;lane<6;lane++){
  cold(free)
  advance(13919-lanes[lane][0]-600-word(0))
  for(let n=600;n>0;n--){
    const {x,y,z,sign}=pose(lane)
    for(const shift of [-1e-6,0,1e-6]){
      motion(x+sign*(39+1.25*n+shift),y,z)
      const context='lane '+lane+' ticks '+n+' shift '+shift
      assert.equal(g.impact_port(),shift>0?0:2,context)
      assert.equal(g.impact_ship(),shift>0?0:key+lane,context)
      assert.equal(g.impact_tenths(),shift>0?0:Math.ceil(n/6),context)
    }
    advance(1)
  }
  assert.equal(word(7103592),0)
}
console.log('PASS 10,800 forecasts across all six final approaches at exact and ±1 µm offsets')
