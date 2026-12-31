// Station contact in real campaign ticks. Start in the public flight UI,
// then isolate glancing and extreme-speed cases by setting a trajectory.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g=fresh()
const view=()=>new DataView(g.memory.buffer)
const word=p=>view().getUint32(p,true)
const real=p=>view().getFloat64(p,true)
const put=(p,n)=>view().setUint32(p,n,true)
const set=(p,n)=>view().setFloat64(p,n,true)
const setMotion=(...path)=>[64,72,148,80,88,156].forEach((p,i)=>set(p,path[i]))
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
const tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function until(test){
  for(let n=0;n<15000 && !test();n++)g.update(0)
  assert.ok(test(),'unreached at '+word(0)+' x='+real(64))
}
function act(id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'missing control '+id)
  g.touch_action(g.scene.value,id)
}
function cold(bytes=snapshot(g)){
  g=fresh()
  continueSave(g,bytes,'cold collision restore')
  assert.deepEqual(snapshot(g),bytes)
}
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/impact-'+name+'.sav',snapshot(g))
}
function checkPrediction(port,tenths,side){
  const before=snapshot(g)
  assert.equal(g.impact_port(),port,'station at '+word(0))
  assert.equal(g.impact_tenths(),tenths,'countdown at '+word(0))
  if(side!==undefined)assert.equal(g.impact_side(),side,'bearing at '+word(0))
  assert.deepEqual(snapshot(g),before)
}

function lines(){
  g.hd.value=1
  const before=snapshot(g)
  g.frame(1)
  g.frame(2)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).map(text=>text.trim())
}

// HD queues the same cells that Classic paints immediately. Check the
// last Classic pixels after Contacts has painted its opaque background.
function checkAlarmRow(countdown){
  const before=snapshot(g)
  const labels=lines()
  const ram=new Uint8Array(g.memory.buffer)
  const run=i=>5308416+128*i
  const k=labels.indexOf('BRAKE / TURN+THRUST')
  assert.ok(k>=7)
  const row=labels.slice(k-7,k+1)
  assert.deepEqual(row.slice(0,2),['IMPACT','KESTREL MILL'])
  assert.equal(row.slice(3,7).join(''),countdown)
  let right=148
  for(let i=k-7;i<=k;i++){
    const p=run(i),x=word(p)
    assert.equal(word(p+4),280)
    assert.ok(x>=right,'overlapping alarm '+labels[i])
    right=x+ram[p+13]*ram[p+14]
  }
  assert.ok(right<=496,'alarm extends past its panel to '+right)
  const x=word(run(k)),ink=word(run(k)+8)
  g.hd.value=0
  g.frame(2)
  for(const [index,ch] of [...labels[k]].entries()){
    for(let y=0;y<7;y++)for(let col=0;col<5;col++){
      const mask=ram[8192+8*ch.charCodeAt(0)+y]
      if(mask & (16>>col))assert.equal(word(65536+4*((280+y)*640+x+6*index+col)),ink,'covered '+ch)
    }
  }
  g.hd.value=1
  assert.deepEqual(snapshot(g),before)
}

g.boot(0)
for(const k of [1,1,1,1]){g.frame(0);g.key(k)}
const start=snapshot(g)
assert.equal(word(52),5)
g.key(7)
until(()=>{
  assert.equal(g.impact_port(),0,'normal controlled capture')
  return word(44)===2
})
assert.equal(word(0),4371)
checkPrediction(0,0)
g.key(1)
tick(180)
const mill=snapshot(g)
g.key(23)
assert.equal(g.course_idle(),1)
const free=snapshot(g)
g.key(22)
assert.equal(g.course_port(),3)
const home=snapshot(g)

for(const [bytes,sign,port] of [[start,1,1],[home,-1,3]])for(const cutoff of [12,30,100,250]){
  cold(bytes)
  g.key(7)
  until(()=>g.range()<=cutoff)
  g.key(7)
  const speed=sign*real(80),travel=144+g.range(),elapsed=travel/speed
  const eta=Math.ceil(10*elapsed)
  const before=snapshot(g)
  if(sign===1 && cutoff===100){
    assert.equal(word(0),3995)
    almost(speed,28.303718733177032)
    checkPrediction(1,87,0)
    fixture('kestrel')
  }
  if(sign===-1 && cutoff===100)fixture('haven')
  checkPrediction(eta>100?0:port,eta>100?0:eta,0)
  const hitTick=word(0)+Math.ceil(60*elapsed)
  const centre=sign===1?5600:0
  let reference
  for(const press of [false,true]){
    cold(before)
    until(()=>g.range()<5)
    const preDock=snapshot(g)
    if(press)g.key(1)
    assert.deepEqual(snapshot(g),preDock,'a denied attempt is not an impact')
    until(()=>word(0)===hitTick-1)
    checkPrediction(port,1,0)
    cold()
    const power=word(108),heat=word(104),fuel=word(100)
    tick(1)
    almost(real(64),centre+sign*144)
    almost(real(80),-sign*speed/4)
    const loss=Math.min(8000,Math.floor(speed*100))
    assert.equal(word(108),Math.max(0,Math.min(10000,power+2)-loss))
    assert.equal(word(104),Math.min(10000,Math.max(0,heat-3)+(loss>>1)))
    assert.equal(word(100),fuel)
    assert.equal(word(44),port)
    assert.equal(word(52),sign===1?5:0)
    assert.equal(word(7103592),Number(sign<0 && speed>=12))
    assert.equal(g.berth_strikes(),0)
    checkPrediction(0,0)
    cold()
    if(reference)assert.deepEqual(snapshot(g),reference,'Dock input changed the outcome')
    reference=snapshot(g)
    const after=word(108)
    tick(60)
    assert.equal(word(108),Math.min(10000,after+120))
    almost(real(64),centre+sign*(144-speed/4))
    if(sign===1 && cutoff===100){
      g.key(7)
      until(()=>word(44)===2)
      assert.equal(word(52),5)
    }
  }
}
console.log('PASS 16 coasts with and without Dock, both walls, one charge, cold restart and recovery')

// Warnings are local to the moving ship, including roll. Keep the ship
// stationary during pause and prove that 2x changes no integrated tick.
cold(free)
setMotion(5594,0,0,15,0,0)
checkPrediction(1,100,3)
fixture('idle')
assert.ok(lines().includes('IMPACT'))
assert.equal(g.alarm_time.value,100)
checkAlarmRow('10.0S')
assert.equal(g.sound(),1,'drawing a warning never plays it')
tick(1)
assert.equal(g.sound(),8)
until(()=>g.impact_tenths()===31)
assert.equal(g.sound(),0)
until(()=>g.impact_tenths()===30)
assert.equal(g.sound(),8,'second alert when three seconds remain')
tick(8)
assert.equal(g.sound(),0)
assert.ok(g.margin()>0,'past the selected docking plane')
assert.ok(!lines().includes('BRAKE MARGIN'))
assert.ok(lines().includes('KESTREL MILL'))
assert.ok(lines().includes('BRAKE / TURN+THRUST'))
checkAlarmRow((g.alarm_time.value/10).toFixed(1)+'S')
cold(free)
setMotion(5594,0,0,15,0,0)
for(const [yaw,pitch,roll,side] of [[0,0,0,0],[90,0,0,1],[270,0,0,2],[180,0,0,3],
    [0,80,0,4],[0,-80,0,5],[90,0,90,5],[90,0,270,4]]){
  put(96,yaw)
  put(164,pitch)
  put(168,roll)
  checkPrediction(1,100,side)
}
setMotion(5593.99,0,0,15,0,0)
checkPrediction(0,0)
cold(free)
setMotion(5704,0,0,48,0,0)
const imminent=snapshot(g)
g.key(2)
const paused=snapshot(g)
tick(120)
assert.deepEqual(snapshot(g),paused)
g.key(2)
tick(50)
const struck=snapshot(g)
assert.equal(word(7103592),1)
assert.equal(g.course_idle(),1)
cold(imminent)
g.key(10)
assert.equal(g.warp.value,1,'no fast time on an existing collision course')
g.sound()
tick(1)
assert.equal(g.warp.value,1,'an imminent collision interrupts double speed')
assert.equal(g.sound(),8)
assert.equal(word(0),new DataView(imminent.buffer).getUint32(0,true)+1)
tick(48)
assert.equal(g.sound(),0,'steady warning must not repeat')
tick(1)
assert.equal(g.sound(),6,'separate impact sound')
assert.deepEqual(snapshot(g),struck)
cold(struck)
g.key(10)
assert.equal(g.warp.value,1,'pressure loss keeps warp off after the impact')
assert.ok(g.life_cause()&2)
cold(free)
setMotion(5743.999,0,0,1,0,0)
tick(1)
assert.ok(real(80)<0)
assert.equal(g.life_fault(),0)
g.key(10)
assert.equal(g.warp.value,2,'departing the wall with intact seals restores fast time')
cold(free)
setMotion(5593.99,0,0,15,0,0)
const outside=word(0)
g.key(10)
assert.equal(g.warp.value,2)
tick(1)
assert.equal(g.warp.value,1)
assert.equal(word(0),outside+1,'first warning stops the batch')
assert.equal(g.sound(),8)
until(()=>g.impact_tenths()===10)
assert.equal(g.sound(),8)
for(const retry of [()=>g.key(10),()=>act(19)]){
  retry()
  g.sound()
  const t=word(0)
  tick(1)
  assert.equal(g.warp.value,1)
  assert.equal(word(0),t+1)
  assert.equal(g.sound(),0,'no new alarm for the same danger')
}
console.log('PASS ten-second boundary, body-frame bearing, pause, 2x and targetless free flight')

// For a radial hit the tangent is preserved at 75% and the normal
// reverses at 25%. A 3-4-5 offset exercises all three world axes.
cold(free)
setMotion(5730,201,268,12,-72,-96)
checkPrediction(1,1,4)
tick(1)
almost(real(64),5730.1)
almost(real(72),200.4)
almost(real(148),267.2)
almost(real(80),9)
almost(real(88),18)
almost(real(156),24)
cold()
const power=word(108)
tick(1)
assert.equal(word(108),Math.min(10000,power+2))
assert.ok(Math.hypot(real(72),real(148))>334)

// Fire perpendicular probes at each major sloped band of the rendered
// profile. Their tangential components are zero so the reflected vector
// must be one quarter of the incident one with its sign reversed.
for(const [x,r,dx,dr] of [
  [-4,40,1,0],[4.5,58,12,-17],[13,76,1,0],[13.5,94,0,-1],
  [30.5,111,34,-33],[70,29,6,148],[98,128,0,-1],[230.5,66,-124,-23],[242,1,-1,0],
  [92,300,1,0],[99,279.5,11,14],[99,328,12,-14],[166,310,-1,0],
  [198,228,1,0],[200,240,3,-1],[225,228,-1,0]]){
  cold(free)
  const len=Math.hypot(dx,dr),nx=dx/len,nr=dr/len
  setMotion(5600+x-0.1*nx,r-0.1*nr,0,24*nx,24*nr,0)
  checkPrediction(1,1)
  tick(1)
  almost(real(64),5600+x)
  almost(real(72),r)
  almost(real(80),-6*nx)
  almost(real(88),-6*nr)
  assert.equal(word(7103592),1)
  cold()
  tick(1)
  almost(real(80),-6*nx)
  almost(real(88),-6*nr)
}

// Approach Kestrel's secondary hoop fast enough to cross both skins
// in one tick. Test the same path on the other ship, without that hoop.
cold(free)
setMotion(5810,224,0,0,1000,0)
checkPrediction(1,1)
tick(1)
almost(real(72),226)
almost(real(88),-250)
assert.equal(word(7103592),1)
cold(free)
setMotion(-210,224,0,0,1000,0)
checkPrediction(0,0)
tick(1)
almost(real(72),224+1000/60)
almost(real(88),1000)
assert.equal(word(7103592),0)
for(const sector of [0,1,2]){
  cold(free)
  put(2600,sector)
  // Same radial skim, but only the horizontal path meets the Mill's
  // exchanger face at x=5600+39 minus the four-metre clearance.
  setMotion(5350,334,0,250,0,0)
  if(sector!==2){
    checkPrediction(1,12)
    tick(69)
    almost(real(64),5635)
    almost(real(80),-62.5)
    assert.equal(word(7103592),1)
  }else{
    checkPrediction(0,0)
    tick(150)
    almost(real(80),250)
    assert.equal(word(7103592),0)
  }
  cold(free)
  put(2600,sector)
  setMotion(5350,0,334,250,0,0)
  checkPrediction(0,0)
  tick(150)
  assert.equal(word(7103592),0)
  almost(real(80),250)
}
// Same bore, different outer structures in another system.
cold(free)
put(4096,1)
setMotion(5700,0,0,60,0,0)
checkPrediction(1,8)
tick(44)
almost(real(64),5744)
almost(real(80),-15)
console.log('PASS glancing 3D rebound, fast ring entry, wheel skim and shared pressure vessel')

// Already overlapping saves may leave the shell without a second hit.
// Test manual and assisted recovery from just past the back wall.
for(const assisted of [false,true]){
  cold(start)
  setMotion(5745,0,0,-12,0,0)
  if(assisted)g.key(7)
  cold()
  checkPrediction(0,0)
  tick(24)
  assert.ok(real(64)<5744)
  assert.equal(word(7103592),0)
  if(assisted)until(()=>word(44)===2)
}
// Even on autopilot a dry tank does not disable collision detection.
cold(start)
setMotion(5743,0,0,120,0,0)
put(144,word(144)+word(100))
put(100,0)
g.key(7)
checkPrediction(1,1)
tick(1)
almost(real(80),-30)
assert.equal(word(48),0)
assert.equal(word(100),0)
cold()
// An automatic diversion towards the opposite port cannot hide an
// imminent entry. An off-axis approach may strike the wheel as well.
cold(home)
setMotion(5743,0,0,120,0,0)
g.key(7)
checkPrediction(1,1)
tick(1)
assert.ok(real(80)<0)
cold(start)
setMotion(5691,300,0,120,0,0)
g.key(7)
checkPrediction(1,1)
tick(1)
almost(real(64),5692)
assert.ok(real(80)<0)
console.log('PASS overlapping save escape, dry autopilot, opposite target and off-axis guidance')

// Start a braking burn or complete manual docking while there is room.
cold(start)
setMotion(5556,0,0,20,0,0)
checkPrediction(1,94)
tick(300,8)
assert.equal(g.speed(),0)
checkPrediction(0,0)
cold(start)
setMotion(5588,0,0,2,0,0)
assert.equal(g.dock_ready(),1)
g.key(1)
assert.equal(word(44),2)
assert.equal(word(7103592),0)
cold()

// A paid freight departure can still have a v3 campaign. A crash
// activates the maintenance ledger without paying or closing the job.
cold(mill)
g.key(1)
act(53)
act(84)
assert.equal(snapshot(g)[28],3)
assert.equal(word(2664),1)
const reserve=g.funds()
setMotion(-143.99,0,0,-120,0,0)
put(104,9900)
put(108,20)
tick(1)
const damaged=snapshot(g)
assert.equal(damaged[28],8)
assert.equal(new DataView(damaged.buffer).getUint32(damaged.length-8,true),6,'maintenance ledger')
assert.equal(g.life_fault(),3,'impact tripped the blower and breached the hull')
cold()
assert.equal(word(7103592),1)
assert.equal(word(104),10000)
assert.equal(word(108),0)
assert.equal(g.funds(),reserve)
assert.equal(word(2664),1)
assert.equal(word(2700),0)

// Count consequences by the normal component, independent of the
// station gun. Cargo, berth history, funds and spare stock stay put.
function shield(bytes){
  const copy=bytes.slice(),v=new DataView(copy.buffer)
  assert.equal(copy[28],6)
  v.setUint32(copy.length-4100+3584,16,true)
  v.setUint32(copy.length-4100+3588,1,true)
  reseal(copy)
  return copy
}
for(const armed of [false,true])for(const speed of [2,2.01,11.99,12,1000]){
  cold(armed?shield(free):free)
  setMotion(-143.99,0,0,-speed,0,0)
  put(108,9998)
  put(104,3)
  const funds=g.funds()
  tick(1)
  const loss=speed<=2?0:Math.floor(Math.min(8000,speed*100)/(armed?2:1))
  const outcome=speed<=2?'CONTACT / REBOUND':armed?'IMPACT / SHIELDS HIT':
    speed>=12?'IMPACT / HULL DAMAGE':'IMPACT / POWER LOSS'
  const display=lines()
  assert.ok(display.includes(outcome),display.join(' '))
  assert.equal(g.alarm_time.value,-1)
  assert.equal(word(108),10000-loss)
  assert.equal(word(104),loss>>1)
  almost(real(80),speed/4)
  assert.equal(word(7103592),Number(!armed && speed>=12))
  assert.equal(g.funds(),funds)
  assert.equal(g.berth_strikes(),0)
  assert.equal(g.course_idle(),1)
  cold()
  const battery=word(108)
  tick(1)
  assert.equal(word(108),Math.min(10000,battery+2))
}
console.log('PASS manual avoidance, capture, normal speed thresholds, field shield and cold damage')

// Mist decides from the current coast at reply. At 550 m/s the pursuit
// starts before impact. At 650 m/s the later rebound needs a new call.
function callMist(){
  act(1139)
  act(1141)
  assert.equal(g.aid_ship(),2)
  act(1142)
  tick(59)
  assert.equal(g.aid_stage(),1)
  tick(1)
}
for(const speed of [550,650]){
  cold(free)
  const startTick=word(0),balance=g.funds()
  setMotion(2000,0,0,speed,0,0)
  put(144,word(144)+word(100))
  put(100,0)
  callMist()
  const reply=speed===650?6:2
  assert.equal(g.aid_stage(),reply)
  assert.ok(g.aid_link()>0)
  cold()
  until(()=>real(80)<0)
  assert.equal(word(0)-startTick,Math.ceil((5744-2000)*60/speed))
  almost(real(80),-speed/4)
  assert.equal(word(7103592),1)
  cold()
  assert.equal(g.aid_stage(),reply)
  if(reply===6){
    act(1139)
    assert.match(lines().join(' '),/NO INTERCEPT AT REPLY/)
    assert.deepEqual(actionIds(g),[1140,1143])
    act(1143)
    callMist()
    assert.equal(g.aid_stage(),2)
    tick(439)
    assert.equal(g.aid_stage(),2)
    tick(1)
    assert.equal(g.aid_stage(),3)
  }else until(()=>g.aid_stage()===3)
  assert.equal(g.aid_ship(),2)
  assert.equal(word(100),0)
  assert.equal(word(7103592),1)
  assert.equal(g.funds(),balance)
  act(1139)
  act(1143)
  cold()
}
setMotion(2000,0,0,0,0,0)
const money=g.funds()
act(1139)
act(1141)
act(1141)
assert.equal(g.aid_ship(),3)
act(1142)
until(()=>g.aid_stage()===3)
act(1139)
act(1144)
tick(179)
assert.equal(word(7103592),1)
cold()
tick(1)
assert.equal(word(7103592),0)
assert.equal(g.funds(),money-1)
cold()
console.log('PASS centreline rebound preserves pursuit or requires a fresh call, no automatic service, later repair succeeds')

// Synthetic geometry, independent of the two campaign steering replays.
// A straight velocity brake with no centring hits the lip at 32.1 m.
// The nearly tangent pair straddles the opening/closing classification.
for(const port of [1,3])for(const [axial,offset,vx,vy] of [
  [30,31.9,30,0],[30,32.1,30,0],[500,0,-0.0001,8],[500,0,0.0001,8]
]){
  cold(home)
  if(port===1)g.key(22)
  assert.equal(g.course_port(),port)
  const dir=port===1?1:-1
  setMotion((port===1?5600:0)-dir*axial,offset,0,vx*dir,vy,0)
  g.key(7)
  assert.equal(word(48),2)
  until(()=>word(48)!==2 || Boolean(g.dock_ready()))
  assert.equal(g.dock_ready(),1)
  assert.equal(word(44),3,'no permission granted by aiming')
  assert.equal(word(48),2)
}
console.log('PASS mirrored lip and near-tangent guidance holds short of capture')
