import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g=fresh()
const v=()=>new DataView(g.memory.buffer)
const word=p=>v().getUint32(p,true)
const real=p=>v().getFloat64(p,true)
const pose=()=>[...([64,72,148,80,88,156].map(real)),word(0),word(100),word(52),g.funds()]
const frame=()=>{g.frame(54);return actionIds(g)}
const act=id=>{
  assert.ok(frame().includes(id),'Missing '+id+' on '+g.scene.value+' with '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
const tick=n=>{while(n-->0)g.update(0)}
const resume=(data,ui=0)=>{
  g=fresh()
  continueSave(g,data,'restore traffic')
  g.touchUI.value=ui
  assert.deepEqual(snapshot(g),data)
}
const blips=()=>Array.from({length:6},(_,i)=>[0,4,8,12].map(j=>word(7126800+i*16+j))).filter(x=>x[0])
g.boot(0)
for(const k of [1,1,1,1,7]){frame();g.key(k)}
const fixed=snapshot(g)
g.key(26)
assert.equal(g.scene.value,1)
assert.ok(!frame().includes(1190))
assert.deepEqual(snapshot(g),fixed)
for(let i=0;i<7500&&word(44)!==2;i++)g.update(0)
g.key(1)
tick(180)
g.key(23)
assert.equal(g.course_idle(),1)
const mill=snapshot(g)
if(process.argv.includes('--fixtures')){
  tick(9551-word(0))
  writeFileSync('build/contact-window.sav',snapshot(g))
  resume(mill)
}

// Preserve time, kinematics, fuel and payload even when the previous course
// had a valid clearance. Switching back must require a new grant.
function reject(offset,value){
  const before=snapshot(g),bad=before.slice()
  new DataView(bad.buffer).setUint32(offset,value,true)
  reseal(bad)
  assert.equal(importSave(g,bad),0,'Accepted '+offset+' = '+value)
  assert.deepEqual(snapshot(g),before)
}
const select=lane=>{act(1190);act(1191+lane)}
const signs=['IBIS 01','PIPER 02','LYRA 03','ATLAS 04','OSPREY 05','SWIFT 06']
const name=i=>Buffer.from(g.memory.buffer,g.lane_name(i),16).toString().split('\0')[0]
assert.equal(g.lane_name(6),0)
for(const ui of [0,1]){
  resume(mill,ui)
  const before=pose()
  g.key(26)
  assert.equal(g.scene.value,69)
  assert.deepEqual(frame(),[1191,1192,1193,1194,1195,1196,1])
  tick(60)
  assert.deepEqual(snapshot(g),mill)
  g.key(2)
  assert.equal(g.scene.value,1)
  g.key(12);g.key(26);act(1)
  assert.equal(g.scene.value,1)
  assert.deepEqual(snapshot(g),mill)
  g.key(26);frame();g.key(1)
  assert.equal(g.lock_id(),0x40000000)
  assert.equal(g.lock_lane(),0)
  assert.deepEqual(pose(),before)
  assert.equal(g.lane_ready(6),0)
  assert.ok(frame().includes(16))
  const locked=snapshot(g)
  const ext=locked.length-4100
  assert.equal(locked[28],6)
  for(const id of [1,3,7,0x40000006,0x40400000,0x40000008,0xffffffff])reject(ext+4060,id)
  reject(ext+4000,5)
  reject(ext+4004,32)
  reject(ext-4096,1)
  reject(ext-4096-872,1)
  reject(ext-4096-808,1)
  reject(ext+4064,1)
  resume(locked,ui)
  for(const k of [1,24]){
    frame();g.key(k)
    assert.equal(g.scene.value,1)
    assert.deepEqual(snapshot(g),locked)
  }
  act(16)
  assert.equal(word(48),2)
  const following=snapshot(g)
  select(0)
  assert.deepEqual(snapshot(g),following,'same ship keeps guidance')
  frame();act(16)
  assert.equal(word(48),0)
  for(let i=0;i<6;i++){
    select(i)
    assert.equal(name(i),signs[i])
    assert.equal(g.lock_id(),0x40000000+i)
    assert.deepEqual(pose(),before)
    assert.equal(g.dock_ready(),0)
    assert.equal(g.berth_status(),-1)
    assert.ok(!frame().some(id=>[15,1124].includes(id)))
    const [y,z,vx,phase]=[[130,-52,75,4980],[150,-98,75,5330],[-154,69,-75,4450],
      [-101,85,75,6250],[137,-74,-75,5910],[164,-101,-75,6010]][i]
    const dx=(vx>0?-5900:11500)+vx*(word(0)+phase)/60-real(64)
    const range=Math.hypot(dx,y,z)
    assert.ok(Math.abs(g.lane_range(i)-range)<1e-8)
    assert.ok(Math.abs(g.lane_rate(i)-vx*dx/range)<1e-8)
    assert.equal(g.lane_bearing(i),(360+Math.round(Math.atan2(y,dx)*180/Math.PI))%360)
    assert.equal(frame().includes(16),i===0)
    if(i!==0){g.key(7);assert.equal(word(48),0)}
    resume(snapshot(g),ui)
  }
  act(1190);act(1197)
  assert.equal(g.lock_lane(),-1)
  assert.deepEqual(snapshot(g),mill)
  g.key(22);act(1124);act(1126);tick(90)
  assert.equal(g.berth_status(),2)
  const cleared=pose()
  select(0)
  resume(snapshot(g),ui)
  assert.equal(g.berth_status(),-1)
  act(1190);act(1197)
  assert.equal(g.berth_status(),0)
  assert.deepEqual(pose(),cleared)
  select(0);g.key(22)
  assert.equal(g.lock_id(),0)
  assert.deepEqual(pose(),cleared)
}
console.log('PASS six named contacts, signed rates, K, map, keyboard, clearance loss and atomic import')

// Hit-testing uses the displayed world, not a lane inferred from the
// clicked coordinate. Dragging back over a ship cannot restore a tap.
resume(mill)
frame()
const [[id,x,y]]=blips()
assert.equal(g.ship_at(x,y),id)
assert.equal(g.pick_ship(-1,y),0)
assert.equal(g.pick_ship(x,30),0)
g.pointer(x,y,1);g.pointer(x,y,3)
g.pointer(x,y,1);g.pointer(x+6,y,0);g.pointer(x,y,2)
assert.equal(g.lock_id(),0)
g.pointer(x,y,1);g.pointer(x,y,2)
assert.equal(g.lock_id(),id)
assert.equal(g.ship_at(x,y),0,'no picking before repaint')
resume(mill,1);frame()
assert.equal(g.pick_ship(x,y),1)
assert.equal(g.lock_id(),id)
frame()
resume(mill)
select(0);act(16)
tick(8939-word(0))
assert.equal(g.follow_matched(),1)
assert.equal(g.lock_id(),0x40000000)
frame()
const last=snapshot(g)
resume(last)
tick(1)
assert.equal(g.lock_id(),0)
assert.equal(word(48),0)
assert.equal(g.warp.value,1)
const lost=snapshot(g)
resume(last)
tick(1)
assert.deepEqual(snapshot(g),lost)
console.log('PASS camera pick, cancelled drag and lock expiry at slot reuse')


// A request is not a service. Keep the lock through rendezvous and offer,
// release only on accepted tow. The v7 envelope cannot smuggle it back.
resume(mill)
v().setUint32(144,word(144)+word(100),true)
v().setUint32(100,0,true)
v().setFloat64(64,3900,true)
resume(snapshot(g))
select(0)
act(1139);act(1142)
tick(60)
for(let t=0;t<3600&&g.aid_stage()===2;t++)tick(1)
assert.equal(g.aid_stage(),3)
resume(snapshot(g))
assert.equal(g.lock_lane(),0)
g.key(25);act(1144)
assert.equal(g.aid_stage(),4)
assert.equal(g.lock_id(),0)
const tow=snapshot(g)
assert.equal(tow[28],7)
assert.equal(tow.at(-8),6)
const forged=tow.slice()
const nested=forged.subarray(0,-72)
nested[28]=6
new DataView(nested.buffer).setUint32(nested.length-40,0x40000000,true)
reseal(nested)
nested[28]=7
reseal(forged)
assert.equal(importSave(g,forged),0)
assert.deepEqual(snapshot(g),tow)
resume(tow)
assert.ok(!frame().includes(1190))
console.log('PASS only accepted tow releases lock, v7 rejects conflicting control')

// At exactly the same horizontal position the vertical contact has no azimuth.
resume(mill)
v().setFloat64(64,6013.75,true)
v().setFloat64(72,130,true)
assert.equal(g.lane_bearing(0),0)

// Advance without repainting, as when multiple simulation ticks fit in
// one frame. A stale hit rectangle must never lock a replacement ship.
resume(mill)
frame()
const [old,px,py]=blips().find(([passage])=>(passage&7)===2)
assert.equal(g.ship_at(px,py),old)
tick(13920-4450-word(0))
const expired=snapshot(g)
assert.equal(g.pick_ship(px,py),0)
assert.deepEqual(snapshot(g),expired)

// Match is velocity control, not path finding. From Kestrel a positive
// X velocity enters the tunnel wall. Its warning must take priority.
for(const ui of [0,1]){
  resume(mill,ui)
  tick(9551-word(0))
  select(0)
  act(17)
  for(let n=0;n<600&&g.impact_tenths()!==100;n++)tick(1)
  frame()
  assert.equal(g.alarm_time.value,100)
  assert.equal(g.impact_port(),1)
  assert.equal(g.lock_lane(),0)
  assert.equal(word(48),1)
  resume(snapshot(g),ui)
  frame()
  assert.equal(g.alarm_time.value,100)
  for(let n=0;n<600&&word(48)===1;n++)tick(1)
  assert.equal(word(48),0)
  assert.ok(real(64)<=5744 && real(80)<0)
  assert.equal(g.lock_lane(),0)
}
console.log('PASS expired camera hit, station warning during Match, cold replay and rebound')

// A real PIPER projection can round to row -4096. That coordinate alone
// cannot distinguish a forward contact from one behind the eye.
for(const [steps,start] of [[57,16392],[58,15165]]){
  resume(mill,1)
  for(let i=0;i<steps;i++)g.update(32)
  tick(start-word(0))
  g.key(26)
  act(1192)
  for(let i=0;i<3;i++){
    if(i===1)resume(snapshot(g),1)
    g.hd.value=1
    frame()
    assert.equal(g.lock_turn.value,0,'PIPER above left at '+word(0))
    assert.ok(textRuns(g).includes('PIPER 02'))
    assert.ok(!textRuns(g).includes('SHIP AFT'))
    tick(1)
  }
}
// Switching from the far berth to the departure axis reverses the cue.
resume(mill,1)
for(let i=0;i<30;i++)g.update(2)
tick(18)
g.key(22)
frame()
assert.equal(g.course_port(),3)
assert.equal(g.lock_turn.value,3)
g.key(22)
frame()
assert.equal(g.course_port(),1)
assert.equal(g.lock_turn.value,10)
console.log('PASS forward PIPER on the clipped row, replay and berth retargeting')
