// Use real post-delivery departures, UI selection and 60 Hz guidance.
// Position and velocity expectations are independent of WATT's forecast.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g=fresh()
const v=()=>new DataView(g.memory.buffer)
const word=p=>v().getUint32(p,true)
const real=p=>v().getFloat64(p,true)
const position=()=>[64,72,148].map(real)
const velocity=()=>[80,88,156].map(real)
const save=()=>snapshot(g)
const resume=(data=save())=>{
  g=fresh()
  continueSave(g,data,'cold follow')
  assert.deepEqual(save(),data)
}
function tick(n=1,keys=0){while(n-->0)g.update(keys)}
function act(id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),id+' unavailable on screen '+g.scene.value+' with '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
const phases=[4980,5330,4450,6250,5910,6010]
const lanes=[[130,-52,75],[150,-98,75],[-154,69,-75],[-101,85,75],[137,-74,-75],[164,-101,-75]]
const idAt=(lane,t)=>0x40000000+8*Math.floor((t+phases[lane])/13920)+lane
function ship(lane,t=word(0)){
  const [y,z,u]=lanes[lane]
  const x=(u===75?-5900:11500)+u*((t+phases[lane])%13920)/60
  return [x,y,z,u]
}
function select(lane){
  const before=[...position(),...velocity(),word(0),word(100)]
  g.key(12)
  act(1190)
  assert.equal(g.scene.value,69)
  act(1191+lane)
  assert.equal(g.scene.value,1)
  assert.equal(g.lock_id(),idAt(lane,word(0)))
  assert.deepEqual([...position(),...velocity(),word(0),word(100)],before)
  assert.equal(word(48),0)
}
g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let n=0;n<7500&&word(44)!==2;n++)tick()
g.key(1)
tick(180)
assert.equal(g.follow_matched(),0)
assert.equal(g.follow_ready(idAt(0,word(0))),0)
g.key(23)
assert.equal(g.course_idle(),1)
const mill=save()
g.key(22)
act(1124)
act(1126)
g.key(7)
for(let n=0;n<7500&&word(44)!==0;n++)tick()
assert.equal(word(44),0)
g.key(23)
const haven=save()

// One clear freighter at the mill before it recedes beyond reach.
resume(mill)
const original=word(0)
assert.equal(g.follow_ready(idAt(0,original)),1)
assert.equal(g.follow_ready(idAt(0,original)+8),0)
assert.equal(g.follow_ready(1),0)
const first=save()
tick(1000)
assert.equal(g.follow_ready(idAt(0,original)),0)
resume(first)
select(0)
g.key(7)
assert.equal(word(48),2)
tick(240)
const departing=save()
tick(380)
const reference=save()
resume(departing)
tick(380)
assert.deepEqual(save(),reference,'cold replay during station clearance')
tick(1,1)
assert.equal(word(48),0,'manual override')
resume(reference)
for(let i=0;i<4300&&!g.follow_matched();i++)tick()
assert.equal(g.follow_matched(),1)
resume()
assert.equal(g.follow_matched(),1)
assert.deepEqual(velocity(),[75,0,0])
const firstBill=10000-word(100)
assert.equal(firstBill,3216)

function check(lane){
  const before=save(),id=idAt(lane,word(0)),departure=word(44)
  assert.equal(g.follow_ready(id),1)
  assert.deepEqual(save(),before,'forecast modified the flight')
  select(lane)
  const fuel=word(100),start=word(0)
  g.key(7)
  let distance=Infinity,max=0
  for(let n=0;n<13920&&!g.follow_matched();n++){
    assert.equal(word(48),2,'guidance abandoned a predicted safe intercept')
    const old=velocity()
    tick()
    const delta=velocity().map((c,i)=>c-old[i])
    max=Math.max(max,Math.hypot(...delta))
    const [x,y,z]=position()
    // Track the entire path against all six moving lanes, including each
    // replacement passage. The closest lane centre stays at least 100 m away.
    for(let i=0;i<6;i++){
      const [tx,ty,tz]=ship(i)
      distance=Math.min(distance,Math.hypot(x-tx,y-ty,z-tz))
    }
    if(x<4||x>5596)assert.ok(Math.hypot(y,z)<26||Math.hypot(y,z)>334)
    if(n===1400)resume()
  }
  assert.ok(max<=0.100000001,'acceleration exceeded 6 m/s²')
  assert.ok(distance>=100)
  assert.equal(g.follow_matched(),1)
  assert.equal(g.lock_id(),id)
  assert.equal(word(44),departure,'no automatic docking')
  const [tx,ty,tz,u]=ship(lane),[x,y,z]=position()
  assert.ok(Math.abs(tx-4*u-x)<=1)
  assert.ok(Math.hypot(y,z+360)<=1)
  assert.deepEqual(velocity(),[u,0,0])
  const paid=fuel-word(100)
  assert.ok(paid>0)
  // Hold in formation without stationkeeping thrust. Instrument angles
  // are degrees and positive pitch is down in this corridor frame.
  resume()
  tick(100)
  assert.equal(g.follow_matched(),1)
  assert.equal(word(100),fuel-paid)
  assert.ok(Math.abs(real(64)-x-u*100/60)<1e-6)
  const yaw=Math.atan2(ty-y,tx-x)*180/Math.PI
  const pitch=Math.atan2(tz-z,Math.hypot(ty-y,tx-x))*180/Math.PI
  assert.ok(Math.abs((word(96)-yaw+540)%360-180)<=1)
  assert.ok(Math.abs(v().getInt32(164,true)-pitch)<=1)
  // At speed, Match references the locked ship. Braking still references
  // the station frame. Neither control closes the formation's 4 s gap.
  const coast=save()
  if(lane%2)act(17)
  else g.key(8)
  assert.equal(word(48),1)
  resume()
  tick(120)
  assert.deepEqual(velocity(),[u,0,0])
  assert.equal(word(100),fuel-paid)
  assert.equal(g.follow_matched(),1)
  assert.equal(g.lock_id(),id)
  resume(coast)
  tick(1,8)
  assert.equal(word(48),0)
  assert.ok(Math.abs(velocity()[0])<75)
  assert.equal(word(100),fuel-paid-1)
  if(lane===0 || lane===2){
    resume(before)
    select(lane)
    act(17)
    tick(120)
    assert.ok(Math.abs(velocity()[0]-Math.sign(u)*12)<1e-8)
    assert.deepEqual(velocity().slice(1),[0,0])
    assert.equal(word(100),fuel-120)
    resume(coast)
    act(17)
    const last=13919-phases[lane]+13920
    tick(last-word(0))
    assert.equal(g.lock_id(),id)
    assert.equal(word(48),1)
    const reserve=word(100)
    tick(1)
    assert.equal(g.lock_id(),0)
    assert.equal(word(48),0)
    assert.equal(word(100),reserve)
  }
  console.log('PASS lane',lane,'leg',departure,'at',start,'fuel',paid,'closest',distance.toFixed(1),'m')
}
for(const base of [mill,haven]){
  resume(base)
  tick(9551-word(0))
  const common=save()
  for(let lane=0;lane<6;lane++){
    resume(common)
    check(lane)
  }
}

// Inject failure margins independently of the real flight cases above.
resume(mill)
select(0)
const locked=save(),id=g.lock_id()
for(const [field,value] of [[72,45.01],[80,210.01],[64,5731],[80,51]]){
  resume(locked)
  v().setFloat64(field,value,true)
  assert.equal(g.follow_ready(id),0)
}
for(const [field,value,expected] of [[100,0,0],[100,firstBill-1,0],[100,firstBill,1],[104,10000,0],[108,1,0]]){
  resume(locked)
  v().setUint32(field,value,true)
  assert.equal(g.follow_ready(id),expected)
  g.key(7)
  assert.equal(word(48),expected*2)
}
tick(1)
assert.equal(word(48),0)
resume(locked)
v().setUint32(100,firstBill,true)
g.key(7)
// Keeping 120 units for the air circuit delays the last impulse.
tick(4115)
assert.equal(g.follow_matched(),0)
tick()
assert.equal(word(108),120)
assert.equal(g.follow_matched(),1)
assert.equal(word(100),0)
tick(60)
assert.equal(g.follow_matched(),1)
assert.equal(word(48),2,'dry matched ship can coast')
resume(locked)
g.key(7)
v().setUint32(100,0,true)
tick()
assert.equal(word(48),0)
resume(locked)
g.key(7)
v().setFloat64(72,52,true)
tick()
assert.equal(word(48),0)
resume(locked)
g.key(7)
const [x,y]=ship(0)
v().setFloat64(64,x,true)
v().setFloat64(72,y,true)
v().setFloat64(148,-400,true)
tick()
assert.equal(word(48),2,'directly overhead bearing is well-defined')
console.log('PASS forecast, expired passage, thermal budget, manual override and obstacle guards')
