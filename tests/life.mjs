// Ship-time endurance. Drive the real collision, controls, aid and save
// paths. Only stage initial trajectories and make adversarial file copies.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g=fresh()
const v=()=>new DataView(g.memory.buffer)
const word=p=>v().getUint32(p,true)
const put=(p,n)=>v().setUint32(p,n,true)
const save=()=>snapshot(g)
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
const debt=b=>b[28]===8?view(b).getUint32(b.length-12,true):0
function cold(bytes=save()){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(save(),bytes)
}
function tick(n,mask=0){while(n-->0)g.update(mask)}
function until(test){
  for(let i=0;i<13000&&!test();i++)g.update(0)
  assert.ok(test(),'unreached at '+word(0))
}
function frame(){
  const before=save()
  g.hd.value=1
  g.frame(15)
  assert.deepEqual(save(),before)
  return textRuns(g).map(text=>text.trim()).join(' ')
}
function act(id){
  frame()
  const scene=g.scene.value
  assert.ok(actionIds(g).includes(id),[scene,id,actionIds(g)])
  g.touch_action(scene,id)
}
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/life-'+name+'.sav',save())
}
function state(fault,seconds,crew=1){
  assert.deepEqual([g.life_fault(),g.life_seconds(),g.life_crew()],[fault,seconds,crew],'tick '+word(0))
}
function motion(x,vx){
  v().setFloat64(64,x,true)
  v().setFloat64(80,vx,true)
}
function breach(){
  motion(5743.99,20)
  tick(1)
  assert.equal(word(7103592),1,'impact damaged the hull')
  motion(2800,0)
}
g.boot(0)
for(const k of [1,1,1,1]){g.frame(0);g.key(k)}
const original=save()
assert.equal(original[28],3)
assert.match(frame(),/AIR LOOP OK \/ CREW 1/)
put(144,word(144)+word(100))
put(100,0)
tick(216000)
state(0,180)
assert.equal(word(108),10000)
assert.equal(word(52),5)
assert.equal(save()[28],3)
cold()
state(0,180)
console.log('PASS one hour with zero propellant, powered air loop, cargo intact')

cold(original)
g.key(7)
until(()=>word(44)===2)
g.key(1)
tick(180)
assert.equal(word(40),4)
const mill=save()
g.key(23)
const free=save()
assert.equal(free[28],6)
cold()
state(0,180)
// The last powered tick can occur in an accelerated pair. The first
// outage must cancel the second tick and further attempts to speed up.
put(108,120)
const clock=word(0)
g.key(10)
assert.equal(g.warp.value,2)
tick(1,4)
assert.equal(word(0),clock+1)
assert.equal(word(108),118)
state(1,180)
assert.match(frame(),/NO POWER.*RELEASE THRUST/)
assert.equal(debt(save()),1)
cold()
g.key(10)
assert.equal(g.warp.value,1)
tick(1)
state(0,180)
assert.equal(save()[28],6)
console.log('PASS power interruption, warp cutoff, cold return and automatic recharge')

// One Bell reading costs 400 after the three-person loop gains one.
// Vary shore charging by single ticks to straddle the blower threshold.
cold(mill)
for(const id of [99,101,110,114,115,115,100,108,291,330,100,619,623,843,847,100,100,100,100])act(id)
const bell=save()
function measurement(charge,guided=false){
  cold(bell)
  tick(594+charge+(guided?4:0))
  g.key(23)
  tick(1649,4)
  if(guided){
    // Stage a slow approach inside Bell's radius. The actual free flight
    // is already braking too hard to offer 4x. Guidance spends four.
    motion(2800,-10)
    g.key(22)
    g.key(7)
  }
  assert.equal(word(108),charge+399+(guided?4:0))
  assert.equal(word(7101800),2)
  state(0,60,3)
  return save()
}
for(const [charge,guided] of [[119,false],[118,false],[0,false],[119,true]]){
  const approach=measurement(charge,guided)
  const at=word(0)+1, paid=g.funds()+2, used=3*(120-charge)
  let first,recovered
  for(const rate of guided?[4,2,1]:[2,1]){
    cold(approach)
    g.touchUI.value=1
    if(rate>1)g.key(10)
    if(rate===4)act(19)
    assert.equal(g.warp.value,rate)
    frame()
    assert.ok(actionIds(g).includes(19))
    const held=g.site_epoch.value
    tick(1)
    assert.deepEqual([word(0),word(108),g.warp.value],[at,charge,1])
    assert.deepEqual([word(7101800),g.funds(),debt(save())],[4,paid,3])
    state(1,60,3)
    assert.match(frame(),/NO POWER.*AIR SEC 60/)
    first??=save()
    assert.deepEqual(save(),first)
    const dark=g.site_epoch.value
    assert.notEqual(dark,held)
    tick(120-charge)
    state(0,Math.ceil((10800-used+1)/180),3)
    recovered??=save()
    assert.deepEqual(save(),recovered)
    frame()
    for(const stale of [held,dark]){
      g.site_touch(1,19,stale)
      assert.equal(g.warp.value,1,'held TIME crossed a blower transition')
    }
    g.site_touch(1,19,g.site_epoch.value)
    assert.equal(g.warp.value,2,'only a fresh TIME press can accelerate')
  }
  // The standalone step has no guild callback but still owes one air
  // interval. Neither entry point may charge a rejected control mask.
  cold(first)
  g.step(256)
  g.update(256)
  assert.deepEqual(save(),first)
  if(!guided){
    g.step(0)
    assert.deepEqual([word(0),word(108),debt(save())],[at+1,charge+1,charge===119?2:6])
  }
  cold(first)
  assert.match(frame(),/NO POWER.*AIR SEC 60/)
  g.key(10)
  assert.equal(g.warp.value,1)
  tick(119-charge)
  assert.equal(debt(save()),used)
  state(1,Math.ceil((10800-used)/180),3)
  tick(1)
  assert.deepEqual([word(108),debt(save()),g.funds()],[120,used-1,paid])
  assert.deepEqual(save(),recovered)
}
for(const charge of [120,121]){
  cold(measurement(charge))
  const at=word(0), paid=g.funds()+2
  g.key(10)
  tick(1)
  assert.deepEqual([word(0),word(108),g.warp.value],[at+2,charge+1,2])
  assert.deepEqual([word(7101800),g.funds(),debt(save())],[4,paid,0])
}
console.log('PASS Bell 0/118/119/120/121, cold air accounting, 1x/2x/4x and fresh TIME after restart')

cold(free)
breach()
assert.equal(debt(save()),1)
tick(59)
state(2,179)
const leak=save()
assert.equal(leak[28],8)
assert.equal(view(leak).getUint32(leak.length-8,true),6)
assert.match(frame(),/HULL LEAK.*AIR SEC 179.*MAYDAY Y FOR REPAIR/)
fixture('leak')
cold()
g.key(2)
tick(600,4)
assert.deepEqual(save(),leak)
act(1)
put(108,0)
state(3,179)
fixture('combined')
assert.match(frame(),/NO POWER \+ LEAK.*COAST/)
tick(60)
state(2,178)
cold(leak)
tick(10739)
state(2,1)
assert.equal(debt(save()),10799)
cold()
tick(1)
state(4,0)
fixture('suit')
const suit=save()
assert.match(frame(),/SUIT ONLY.*PAUSE > RESCUE TUG/)
const fuel=word(100)
cold()
g.key(8)
tick(120,4)
assert.equal(word(48),0)
assert.equal(word(100),fuel)
assert.equal(g.speed(),0)
assert.equal(debt(save()),10800)
assert.equal(g.follow_ready(0x40000000),0)
g.key(2)
act(82)
act(83)
state(2,180)
assert.equal(word(7103592),1,'tug did not buy a repair')
assert.equal(word(2708),1)
console.log('PASS pressure loss through real impact, pause, last tick, suit isolation and emergency tug')

// A real hull leak with a staged oxygen budget on the last feasible
// IBIS intercept. Position and velocity can still match under suit lock.
cold(leak)
tick(9551-word(0))
const approach=save()
for(const remaining of [7130,7131]){
  cold(altered(approach,-12,10800-remaining))
  assert.equal(g.lane_ready(0),remaining===7131?1:0)
}
act(1190)
act(1191)
g.key(7)
assert.equal(word(48),2)
tick(7130)
assert.equal(g.follow_matched(),0)
tick(1)
state(4,0)
assert.equal(g.follow_matched(),1)
assert.equal(word(48),0)
fixture('formation')
for(const ui of [0,1]){
  cold()
  g.touchUI.value=ui
  assert.equal(g.follow_matched(),1)
  assert.equal(g.lane_ready(0),0,'suit isolation blocks guidance in formation')
  g.key(7)
  assert.equal(word(48),0)
  act(1190)
  const report=frame()
  assert.equal((report.match(/TRACK ONLY/g)||[]).length,6)
  assert.match(report,/SELECT A SHIP TO TRACK \/ DRIVE OFF/)
  assert.doesNotMatch(report,/F TO FOLLOW/)
  g.key(2)
}
console.log('PASS final breath can match a freighter but cannot rearm guidance')

// Advance the calendar independently, then fly with a signed science team.
cold(mill)
g.frontier_init()
g.crew_act(330)
state(0,60,3)
g.key(23)
cold()
state(0,60,3)
const crewShip=save()
put(108,9000)
tick(1)
assert.equal(word(108),9001)
breach()
assert.equal(debt(save()),3)
const year=g.year(),t=word(0)
g.advance(20)
assert.equal(g.year(),year+20)
assert.equal(word(0),t)
assert.equal(debt(save()),3)
tick(3598)
state(2,1,3)
cold()
tick(1)
state(4,0,3)
assert.equal(debt(save()),10800)
cold()
state(4,0,3)
console.log('PASS team scrubber load, air on ship time only, three-person cutoff at 60 s')

// Sum physical stopping distances under each power duty cycle.
for(const gain of [1,2])for(const a of [3,6,8])for(const speed of [1,60,120]){
  for(const charge of [0,1,300,1200,2400,3600,10000]){
    const tail=Math.max(0,speed-charge*a/((4-gain)*60))
    const expected=(speed**2-tail**2)/(2*a)+tail**2/(2*a*gain/4)
    assert.ok(Math.abs(speed**2/(2*g.brake_profile(a,speed,charge,gain))-expected)<1e-8)
  }
}
for(const charge of [120,200,4752,10000]){
  cold(crewShip)
  put(108,charge)
  for(const port of [0,2]){
    if(port===2)g.key(23)
    g.key(22)
    g.key(7)
    const begin=word(0)
    until(()=>{
      assert.ok(word(108)>=120,'automated burn stole blower power')
      state(0,60,3)
      if(word(0)===begin+1800)cold()
      return g.dock_ready()
    })
    assert.ok(Math.abs(v().getFloat64(64,true)-(port?5600:0))<=12)
    assert.equal(word(7103592),0)
    g.key(24)
    act(1126)
    tick(90)
    assert.equal(word(44),port)
  }
}
console.log('PASS two power duty cycles and crewed low-charge approach')

function workshop(){
  act(1139)
  act(1141)
  act(1141)
  assert.equal(g.aid_ship(),3)
  assert.match(frame(),/ETA SEC 6 .*AIR RESERVE SEC/)
  act(1142)
  tick(60)
  assert.equal(g.aid_stage(),2)
  until(()=>g.aid_stage()===3)
  act(1139)
  assert.match(frame(),/HULL PATCH SEALS AIR LEAK/)
}
cold(leak)
const credits=g.funds()
workshop()
const contact=word(0)-view(leak).getUint32(0,true)
assert.equal(Math.ceil(contact/60),6)
assert.equal(g.funds(),credits)
act(1143)
assert.equal(word(7103592),1)
assert.equal(g.funds(),credits)
assert.equal(word(7333848),0)
for(const remaining of [179,180,181]){
  cold(leak)
  tick(10740-contact-remaining)
  workshop()
  assert.equal(debt(save()),10800-remaining)
  act(1144)
  g.touch_action(66,1144)
  assert.equal(g.aid_stage(),4)
  cold()
  tick(179)
  cold()
  assert.equal(g.life_fault(),remaining===179?4:2)
  assert.equal(g.funds(),credits)
  assert.equal(word(7333848),0)
  assert.equal(word(7103836),0)
  tick(1)
  assert.equal(g.aid_stage(),5)
  state(0,1)
  assert.equal(debt(save()),Math.min(10800,10800-remaining+179)-1)
  assert.equal(word(7333848),1)
  assert.equal(word(7103836),1,'one repair in active hull log')
  assert.equal(word(7103864),g.year()+1)
  assert.equal(g.funds(),credits-1)
  cold()
  tick(10800)
  state(0,180)
  assert.equal(save()[28],7)
  assert.equal(g.funds(),credits-1)
  assert.equal(word(7103836),1)
}
console.log('PASS no service until approved, one kit and one credit before, at and after isolation')

// Preserve file bytes on failure and prove that the *inner* validators
// run even when a test file carries the correct outer checksum.
function reject(bytes){
  const before=save()
  assert.equal(importSave(g,bytes),0)
  assert.deepEqual(new Uint8Array(g.memory.buffer,5440000,bytes.length),bytes)
  assert.deepEqual(save(),before)
}
function altered(bytes,offset,value){
  const file=bytes.slice()
  view(file).setUint32(offset<0?file.length+offset:offset,value,true)
  reseal(file)
  return file
}
cold(leak)
for(const [p,n] of [[-12,0],[-12,10801],[-12,0xffffffff],[-8,2],[-8,8],[44,2],[0,30]])reject(altered(leak,p,n))
const broken=leak.slice()
broken[broken.length-1]^=1
reject(broken)
for(const size of [0,179,180,411,423,leak.length-12,leak.length-1])reject(leak.slice(0,size))
assert.equal(g.unpack(9697),0)
assert.deepEqual(save(),leak)
for(const key of [7,8]){
  cold(leak)
  g.key(22)
  g.key(key)
  assert.equal(word(48),key===7?2:1)
  const guided=save()
  cold()
  reject(altered(guided,-12,10800))
}
cold(free)
put(108,0)
tick(1)
const low=save()
const powerless=altered(low,-12,10800)
cold(powerless)
state(4,0)
tick(59)
state(0,1)
cold(low)
tick(59)
state(0,180)
reject(altered(save(),-12,10800))
// A powered first-flight v3 with a partially refilled bottle has no hull
// ledger. A valid checksum cannot turn it into an isolated, breached cabin.
cold(original)
put(108,0)
tick(60)
const early=save()
assert.equal(early[28],8)
assert.equal(view(early).getUint32(early.length-8,true),3)
assert.equal(debt(early),58)
cold()
reject(altered(early,-12,10800))
reject(altered(altered(early,-8,6),-12,10800))
cold(suit)
assert.equal(importSave(g,original),1)
assert.deepEqual(save(),original)
state(0,180)
console.log('PASS v8 boundaries, isolated helm, nested checksums, v3 promotion and atomic rejection')

// From a real crew contract, the auxiliary scrubber can stretch a slow
// crossing beyond the local radio slot. Renewal stays a human decision.
cold(mill)
for(const id of [99,108,291,330,100,100,100])act(id)
state(0,60,3)
g.key(23)
state(0,60,3)
const contracted=save()

// Unmodified first delivery and Wisp contract. Keep burning clear of the
// station until the blower and bottle have both run out, without a leak.
tick(700,4)
tick(58,6)
tick(4386,4)
state(4,0,3)
assert.equal(word(7103592),0)
assert.equal(word(108),0)
assert.match(frame(),/SUIT ONLY.*RELEASE THRUST/)
fixture('blower')
const exhausted=save()
const remaining=word(100),drift=g.speed()
for(const key of [4,8]){
  cold(exhausted)
  tick(119,key)
  assert.equal(word(108),119)
  state(4,0,3)
  cold()
  tick(1,key)
  assert.equal(word(108),120,'blower gets the first recovered charge')
  assert.equal(word(100),remaining)
  assert.equal(word(136),0)
  assert.equal(g.speed(),drift)
  state(0,1,3)
  assert.equal(debt(save()),10799)
  // Releasing and pressing again can spend the final breath. The tick
  // afterwards starts in suits again and must allow steering only.
  tick(1)
  tick(1,key)
  assert.equal(word(100),remaining-1)
  state(4,0,3)
  const angle=word(96)
  tick(1,key|2)
  state(4,0,3)
  tick(1,key|2)
  assert.notEqual(word(96),angle)
  assert.equal(word(100),remaining-1)
  state(0,1,3)
  tick(240,key)
  assert.equal(word(100),remaining-1,'held drive stays off after recovery')
  assert.equal(word(108),360)
  state(0,2,3)
  tick(1)
  tick(1,key)
  assert.equal(word(100),remaining-2,'fresh press works after release')
}
console.log('PASS healthy hull, blower recovery before thrust and brake, last breath and suit steering')

for(const charge of [4752,120]){
  cold(contracted)
  put(108,charge)
  g.key(22)
  if(charge===120){
    g.key(24)
    act(1126)
  }
  g.key(7)
  const start=word(0)
  if(charge===120){
    tick(7289)
    assert.equal(g.berth_status(),2)
    cold()
    tick(1)
    assert.equal(g.berth_status(),3)
    assert.equal(g.dock_ready(),0)
    assert.match(frame(),/RADIO L.*EXPIRED/)
  }
  until(()=>g.dock_ready())
  state(0,60,3)
  assert.equal(word(0)-start,charge===120?7656:6076)
  tick(40)
  assert.equal(word(44),3)
  assert.equal(g.berth_strikes(),0)
  g.key(24)
  if(charge===120)assert.match(frame(),/SLOT EXPIRED.*REQUEST A NEW BERTH/)
  act(1126)
  tick(90)
  assert.equal(word(44),0)
  assert.equal(word(7103592),0)
  assert.equal(g.berth_strikes(),0)
}
console.log('PASS team signed through Base, low power extends journey, slot renewal only on request')
