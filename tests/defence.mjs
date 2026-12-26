// Home defences. Fly to each port and approach the inhabited world.
// Control the trajectory for exact encounter boundaries, never the engagement.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {reseal} from './save-envelope.mjs'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g=fresh()
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(ship+120)
const motion=()=>new Float64Array(g.memory.buffer,ship,14)
const height=()=>Math.hypot(...motion().slice(0,3))-10000
const tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function until(test){
  for(let n=0;n<16000&&!test();n++)g.update(0)
  assert.ok(test(),'unreached state after tick '+word(0)+' in lander stage '+stage())
}
function cold(bytes=snapshot(g)){
  g=fresh()
  continueSave(g,bytes,'restore defence encounter')
  assert.deepEqual(snapshot(g),bytes)
}
function act(...ids){
  for(const id of ids){
    g.frame(100)
    assert.ok(actionIds(g).includes(id),'missing control '+id+' in scene '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/wing-'+name+'.sav',snapshot(g))
}
function edit(bytes,offset,value){
  assert.equal(bytes[28],6)
  const copy=bytes.slice()
  new DataView(copy.buffer).setUint32(copy.length-4100+offset,value,true)
  reseal(copy)
  return copy
}
function reject(offset,value){
  const before=snapshot(g)
  assert.equal(importSave(g,edit(before,offset,value)),0,'reject v6+'+offset+' = '+value)
  assert.deepEqual(snapshot(g),before,'bad encounter import changed live flight')
}
// A registered Cutter with just the field shield, no prior damage.
const shield=bytes=>edit(edit(bytes,3584,16),3588,1)
function wing(zone,age){
  const before=snapshot(g)
  g.hd.value=1
  g.touchUI.value=1
  g.frame(age)
  g.touchUI.value=0
  g.frame(age)
  assert.deepEqual(snapshot(g),before,'rendering the pursuit changed the save')
  assert.deepEqual([g.wing_zone(),g.wing_age()],[zone,age],'interceptors in district '+zone)
}
function hull(power,damage){
  assert.equal(word(108),power,'ship battery')
  assert.equal(word(7103592),damage,'active hull damage')
}
function record(zone=0){
  assert.equal(g.tower_breach(),zone)
  assert.equal(g.tower_strikes(),Number(!!zone))
  assert.equal(g.berth_strikes(),0)
  assert.equal(g.funds(),zone?1:2)
}

g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
until(()=>word(44)===2)
g.key(1)
tick(180)
const mill=snapshot(g)
record()

// Stage only the physical position and velocity at a chosen point under the
// tower. Use actual gravity, thrust and contact resolution from here on.
function position(x,y,h,v=0){
  motion().set([x,y,Math.sqrt((10000+h)**2-x*x-y*y),0,0,v])
}
function land(){
  for(let i=0;i<1200&&stage()===1;i++){
    const h=height(),[x,y,z,vx,vy,vz]=motion()
    const down=-(x*vx+y*vy+z*vz)/(h+10000)
    g.update(down>Math.sqrt(4*h+0.25)?128:0)
  }
  assert.equal(stage(),3,'manual soft landing')
  wing(0,0)
}

for(const [zone,x,y,cost] of [[1,56,56,3000],[2,1500,-1200,6000],[3,700,-900,3000]]){
  cold(mill)
  const power=10000,left=power-cost
  g.key(19)
  act(101,930,zone===2?932:931)
  until(()=>height()<145)
  assert.equal(g.tower_below(),zone===2?2:1)
  wing(0,0)
  hull(power,0)
  act(1131,1136,1137) // Release the tower permit and take manual control.
  assert.equal(g.tower_permit(),0)
  assert.equal(word(ship+112),0)
  position(x,y,151)
  tick(1)
  wing(0,0)
  position(x,y,145)
  tick(1)
  wing(zone,1)
  tick(150,128)
  assert.ok(height()>150)
  wing(0,0)
  hull(power,0)
  record()

  position(x,y,100)
  cold()
  const hover=snapshot(g)
  assert.equal(g.tower_below(),zone)
  tick(1)
  wing(zone,1)
  if(zone!==3)fixture(zone===1?'coast':'cape')
  for(const district of [0,zone===1?2:1,4])reject(4044,district)
  for(const age of [0,241,0xffffffff])reject(4048,age)
  cold()
  wing(zone,1)
  tick(178)
  wing(zone,179)
  hull(power,0)
  record()
  const warning=snapshot(g)
  act(1131)
  tick(120)
  wing(zone,179)
  act(1132)
  assert.deepEqual(snapshot(g),warning,'radio must freeze the encounter')
  cold()
  tick(1)
  wing(zone,180)
  reject(4052,zone)
  const fired=snapshot(g)
  const firedTick=word(ship+124)
  // The crew's net generation resumes after the one-time strike.
  const recovered=()=>Math.min(10000,left+2*(word(ship+124)-firedTick))
  for(const wait of [0,90]){
    cold(fired)
    // Well outside the fast grant envelope. Allow the same patrol to
    // disengage, then arrive just before or after actual clearance.
    position(zone===3?x:x-54,y,0.12,-0.5)
    act(1131,zone===3?1135:1134)
    assert.equal(g.tower_wait(),90)
    wing(0,0)
    cold()
    reject(4052,zone===1?2:1)
    if(wait){
      position(x,y,60)
      tick(wait)
      assert.equal(g.tower_wait(),0)
    }
    land()
    cold()
    hull(recovered(),1)
    record(wait?0:zone)
  }
  cold(fired)
  hull(left,1)
  record()
  cold()
  tick(59)
  wing(zone,239)
  tick(1)
  wing(zone,240)
  tick(10)
  wing(zone,240)
  hull(recovered(),1)
  record()
  land()
  cold()
  hull(recovered(),1)
  record(zone)
  tick(120)
  hull(recovered(),1)
  record(zone)

  // A request sent on the last warning tick stands the wing down immediately.
  cold(warning)
  act(1131,zone===3?1135:1134)
  assert.equal(g.tower_permit(),zone)
  assert.equal(g.tower_wait(),90)
  wing(0,0)
  tick(90)
  assert.equal(g.tower_wait(),0)
  wing(0,0)
  land()
  hull(power,0)
  record()

  cold(warning)
  g.key(7) // Resume assisted approach to the selected beacon.
  assert.equal(word(ship+112),1)
  wing(0,0)
  tick(3)
  wing(0,0)
  hull(power,0)
  record()

  cold(warning)
  act(936)
  assert.equal(stage(),2)
  wing(0,0)
  tick(120)
  hull(power,0)
  record()

  cold(hover)
  position(x,y,0.001,-12)
  tick(1)
  assert.equal(stage(),5,'failed contact enters recovery')
  wing(0,0)
  record()

  // A short final approach cannot skip the shot. Preserve a shielded
  // commander's damage-free hull, but still apply the district's citation.
  for(const protectedHull of [false,true]){
    cold(protectedHull?shield(hover):hover)
    position(x,y,0.001,-0.8)
    tick(1)
    assert.equal(stage(),3)
    wing(0,0)
    hull(protectedHull?power-cost/2:left,Number(!protectedHull))
    record(zone)
    cold()
    record(zone)
  }
}
console.log('PASS three districts, climb-out, radio, interception, landing, shields and cold restores')

// From the same hold, try a normal request, then two confirmed overrides.
// Continue the next leg from the legal branch to isolate each station.
cold(mill)
for(const [port,cost,damage] of [[0,3000,1],[2,6000,0]]){
  act(1120)
  g.key(22)
  g.key(7)
  until(()=>g.dock_ready())
  tick(5400)
  hull(10000,0)
  assert.ok(g.dock_ready())
  assert.equal(g.berth_status(),0)
  fixture(port===0?'haven':'kestrel')
  const hold=snapshot(g),wallet=g.funds()
  assert.equal(importSave(g,edit(edit(hold,4044,1),4048,1)),0,'no planetary pursuit in orbit')
  assert.deepEqual(snapshot(g),hold)
  g.key(24)
  act(1126)
  tick(90)
  assert.equal(word(44),port)
  assert.equal(g.berth_strikes(),0)
  assert.equal(g.funds(),wallet)
  hull(9996,0) // Four units used for final alignment.
  const legal=snapshot(g)
  for(const protectedHull of [false,true]){
    cold(protectedHull?shield(hold):hold)
    g.key(24)
    act(1128)
    g.hd.value=1
    g.frame(100)
    const terms=Array.from({length:g.runsDrawn.value},(_,i)=>{
      const p=5308416+128*i
      return Buffer.from(g.memory.buffer,p+16,new DataView(g.memory.buffer).getUint8(p+14)).toString()
    }).join(' ')
    assert.match(terms,port===2?/ION FIRE/:protectedHull?/CANNON FIRE . SHIELD/:/CANNON FIRE . HULL/)
    assert.equal(terms.includes('HULL AND POWER LOSS'),port===0&&!protectedHull)
    hull(10000,0)
    assert.equal(g.berth_strikes(),0)
    act(1130)
    assert.equal(word(44),port)
    hull(10000-(protectedHull?cost/2:cost),protectedHull?0:damage)
    assert.equal(g.berth_strikes(),1)
    assert.equal(g.tower_strikes(),0)
    assert.equal(g.funds(),wallet-1)
    const receipt=snapshot(g)
    g.frame(15)
    g.frame(16)
    g.touch_action(64,1130)
    assert.deepEqual(snapshot(g),receipt,'duplicate force dock')
    assert.equal(g.sound(),6,'weapon sound survives arrival')
    tick(89)
    g.frame(18)
    tick(1)
    g.frame(19)
    // The full 90-tick flash costs no further energy. Docked cells recharge two per tick.
    hull(10000+90*2-(protectedHull?cost/2:cost),protectedHull?0:damage)
    assert.equal(g.berth_strikes(),1)
    assert.equal(g.funds(),wallet-1)
    cold()
  }
  cold(legal)
}
console.log('PASS Haven cannon and Kestrel ion fire, shield absorption, permitted docking and duplicate input')
