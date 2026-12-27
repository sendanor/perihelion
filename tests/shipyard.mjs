// Earn the berth and parts through play. Only public controls change
// flight state. Read the simulated bearings for the X01 comparison.
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p => new DataView(g.memory.buffer).getUint32(p,true)
const rig = offset => word(7103584+offset)
const duel = offset => rig(64+offset)
const scene = expected => assert.equal(g.scene.value,expected,'current scene')
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
function load(bytes) {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
function reload(bytes=save()) {
  g=fresh()
  assert.equal(load(bytes),1,'can transfer to another pilot profile')
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),bytes,'resuming must preserve all records')
}
function fixture(name) {
  if(process.argv.includes('--fixtures'))writeFileSync('build/ship-'+name+'.sav',save())
}
// Reseal the outer envelope so rejection must come from the staged records.
function invalid(offset,value) {
  const prior=save(), bytes=prior.slice(), data=new DataView(bytes.buffer)
  assert.equal(bytes[28],6)
  data.setUint32(bytes.length-4100+3584+offset,value,true)
  reseal(bytes)
  assert.equal(load(bytes),0,'reject rig+'+offset+' = '+value)
  assert.deepEqual(save(),prior,'failed import must be atomic')
}
function offered() {
  const before=save()
  g.frame(160)
  assert.deepEqual(save(),before,'drawing must preserve flight and mission records')
  return Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
}
// Poison every reused glyph tag. Only one notice may survive a redraw.
// Check the same game-provided message in the native deck and desktop pass.
function receipt(kind,expected){
  const before=save()
  g.hd.value=1
  const heap=new Uint8Array(g.memory.buffer)
  for(const mobile of [0,1]){
    g.touchUI.value=mobile
    for(let i=0;i<512;i++)heap[5308416+128*i+15]=255
    g.frame(100)
    const tagged=[]
    for(let i=0;i<g.runsDrawn.value;i++){
      const p=5308416+128*i
      if(heap[p+15])tagged.push([heap[p+15],Buffer.from(heap.subarray(p+16,p+16+heap[p+14])).toString()])
    }
    assert.equal(tagged.length,1)
    assert.equal(tagged[0][0],kind)
    assert.match(tagged[0][1],expected)
    assert.deepEqual(save(),before)
  }
  g.touchUI.value=g.hd.value=0
}
function act(id) {
  const choices=offered()
  assert.ok(choices.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+choices)
  g.touch_action(g.scene.value,id)
}
function reject(id) {
  const before=save(), s=g.scene.value
  act(id)
  scene(s)
  assert.deepEqual(save(),before,'rejected action '+id)
}
function tick(n,mask=0) {
  while(n-->0)g.update(mask)
}
function dock(port) {
  for(let n=0;n<8000 && word(44)!==port;n++)g.update(0)
  assert.equal(word(44),port)
}
function yard() {
  scene(1)
  g.key(19)
  act(106)
  scene(22)
}
function design() {
  yard()
  act(1010)
  scene(55)
}
function missions() {
  act(1018)
  scene(57)
}
function launch() {
  scene(1)
  g.key(1)
  if(word(44)===2){
    act(53)
    act(84)
  }else {act(60);act(84)}
  assert.ok(word(44)&1)
}
function thrust(bytes,mass,newtons) {
  reload(bytes)
  launch()
  assert.equal(g.refit_mass(),mass)
  assert.equal(g.refit_thrust(),newtons)
  tick(1,4)
  assert.ok(Math.abs(g.speed()-newtons/(60*mass))<1e-10,'manual acceleration')
}

// First delivery, followed by one Coast permit and extraction.
g.boot(0)
for(const key of [1,1,1,1,7]){
  g.frame(0)
  g.key(key)
}
dock(2)
g.key(1)
tick(180)
assert.equal(word(60),5)
const berth=save()

// Refit replaces the list. A second Enter may focus but cannot trade.
// Both purchase rectangles must also be disjoint from the new sale target.
yard()
function refitRect(id){
  const i=offered().indexOf(id)
  assert.ok(i>=0)
  return [0,4,8,12].map(offset=>word(10000+20*i+offset))
}
const fitAreas=[refitRect(260),refitRect(261)]
for(const [mass,credits] of [[900,0],[1000,1]]){
  offered()
  g.key(1)
  const after=save()
  offered()
  g.key(1)
  assert.deepEqual(save(),after,'second Enter must only focus')
  assert.equal(g.refit_mass(),mass)
  assert.equal(g.funds(),credits)
  if(mass===900){
    const [,saleY]=refitRect(262)
    for(const [,y,,height] of fitAreas)assert.ok(y+height<=saleY)
  }
}
reload(berth)
design()
act(1014)
assert.equal(g.ore(),0)
assert.equal(g.funds(),2)
reject(1016)
receipt(3,/MINE ORE FIRST/)
reload(berth)
g.key(19)
for(const id of [101,111,114,115])act(id)
g.key(2)
g.key(2)
scene(1)
assert.equal(g.ore(),12)
assert.equal(g.funds(),3)
fixture('fresh')
const coast=save()

// Standard drive and shield leave two bus units on the Cutter. Fit the
// pulse, then try importing the same build with a three-unit tether.
reload(coast)
design()
for(const id of [1013,1014,1016])act(id)
assert.deepEqual([rig(0),rig(4),g.funds(),g.ore()],[16+64,1,1,10])
reload()
invalid(0,16+128)

// The pilot can afford the tether. Overload alone must block the purchase.
reload(coast)
design()
for(const id of [1013,1014,1014])act(id)
reject(1016)
receipt(4,/POWER OVERLOAD/)

// The gesture authorises the displayed hull and quote, even if an input
// changes the hull twice before release. Spinning the model costs nothing.
for(const input of ['Enter','canvas','Tab']){
  reload(coast)
  design()
  act(1014)
  offered()
  const click=(x,y)=>{g.pointer(x,y,1);g.pointer(x,y,2)}
  if(input==='Enter')g.key(1)
  else click(396,63)
  if(input==='Tab'){
    for(let i=0;i<5;i++)g.key(12)
    g.key(1)
  }else click(52,336)
  assert.deepEqual(save(),coast,input+' acted on an unseen quote')
  offered()
  click(52,336)
  assert.deepEqual([rig(0),rig(4),g.funds(),g.ore()],[65,1,0,8])
}
for(const changes of [1,2]){
  reload(coast)
  design()
  act(1014)
  offered()
  const held=g.site_epoch.value
  for(let i=0;i<changes;i++)act(1011)
  offered()
  g.site_touch(55,1016,held)
  assert.deepEqual(save(),coast,'retired quote after '+changes+' changes')
  const current=g.site_epoch.value
  g.frame(5700)
  g.site_touch(55,1016,current)
  assert.deepEqual([rig(0),rig(4),g.funds(),g.ore()],changes===1?[65,1,0,8]:[64,1,2,11])
  const paid=save()
  g.site_touch(55,1016,current)
  assert.deepEqual(save(),paid)
}
console.log('PASS retired workshop offers, round trip, rotation and fresh payment')
reload(coast)
thrust(coast,1000,6000)
reload(coast)
yard()
act(260)
assert.equal(g.refit_mass(),900)
assert.equal(g.funds(),1)
const rook=save()
thrust(rook,900,6000)

// Spin a Rook in the builder. Dragging locks the angle across animation
// frames. Compare the ship viewport alone, excluding the quote and menus.
reload(rook)
design()
const inspectDraft = time=>{
  g.frame(time)
  scene(55)
  const pixels=new Uint32Array(g.memory.buffer,65536,640*360)
  return pixels.slice(90*640,210*640).filter((_,i)=>i%640>=60 && i%640<260)
}
const initial=inspectDraft(1000)
g.pointer(110,140,1)
g.pointer(165,140,0)
const turned=inspectDraft(1000)
assert.notDeepEqual(turned,initial)
g.pointer(200,140,0)
g.pointer(200,140,2)
const locked=inspectDraft(1000)
assert.notDeepEqual(locked,turned)
assert.deepEqual(inspectDraft(4000),locked,'drag replaces automatic rotation')
let previous=locked
for(const id of [1011,1012,1012,1013,1013]){
  act(id)
  const next=inspectDraft(1000)
  assert.notDeepEqual(next,previous,'Manta, drive vanes and cooling fins change the mesh')
  previous=next
}
assert.deepEqual(save(),rook,'preview cannot buy the draft')

function settle(status,payout) {
  scene(56)
  assert.equal(duel(0),status)
  const funds=g.funds()
  reload()
  scene(56)
  const inFlight=word(44)&1
  act(1039)
  scene(inFlight?1:57)
  assert.equal(g.funds(),funds+payout)
  assert.equal(duel(0),0)
  assert.equal(rig(28),0)
  const paid=save()
  g.touch_action(56,1039)
  assert.deepEqual(save(),paid,'a delayed tap cannot settle twice')
  reload()
  scene(1)
  if(inFlight){
    assert.equal(word(7103936),4)
    dock(word(44)===3?0:2)
    scene(1)
    assert.equal(word(7103936),0)
  }
  const berthed=save()
  design()
  missions()
  assert.deepEqual(save(),berthed,'no duplicate award on transfer')
}

// An unarmed pilot can leave, retry and guide the freighter to safety.
// Count 600 uninterrupted guide ticks, without firing a shot.
reload(coast)
design()
missions()
reject(1021)
assert.ok(!offered().includes(1027))
act(1020)
scene(56)
assert.ok(!offered().includes(1031),'unarmed ships cannot fire')
act(1038)
settle(4,0)
assert.equal(rig(20),1)
act(1020)
assert.equal(rig(28),1)
act(1032)
tick(300)
assert.equal(rig(24),301)
const midway=save()
for(const key of [3,4,5,6])g.key(key)
assert.deepEqual(save(),midway,'direction keys alone do not advance a duel')
g.key(7)
assert.equal(duel(8),0)
g.key(7)
assert.deepEqual(save(),midway)
g.key(2)
scene(2)
reload(midway)
act(1037)
scene(2)
tick(600,256)
assert.deepEqual(save(),midway,'pause freezes the encounter')
reload()
scene(56)
invalid(24,601)
invalid(28,0)
invalid(192,1)
invalid(40,1)
tick(299)
assert.equal(duel(0),1)
tick(1)
assert.equal(duel(24),100)
settle(5,3)
assert.equal(rig(12),1)
assert.equal(rig(52),1)
assert.equal(rig(40),1)
invalid(40,0)
const beacon=save()
fixture('hush')
act(1027)
scene(56)
assert.equal(rig(28),5)
invalid(52,0)
invalid(192,1)
tick(900)
assert.equal(duel(20),34)
act(1038)
settle(4,0)
assert.equal(rig(8),1)
assert.equal(rig(192),0)
act(1027)
act(1032)
tick(180)
assert.equal(rig(24),1,'arming the radio alone cannot solve the approach')
act(1038)
settle(4,0)
reload(beacon)
design()
missions()
act(1027)
fixture('approach')
act(1032)
tick(340,4)
assert.ok(rig(24)>1)
assert.equal(duel(20),100)
tick(320,8)
reload()
assert.ok(rig(24)>300)
const contact=save()
act(1032)
assert.equal(rig(24),0,'cancelling the call drops progress')
act(1030)
tick(120,2)
act(1032)
tick(1)
assert.equal(rig(24),2,'a manual pilot can restart identification in range')
tick(500,4)
assert.equal(rig(24),1,'leaving radio range resets the handshake')
// Restart the handshake too late. At tick 1800 the defense stays
// silent but the job expires before the final identification tick.
reload(contact)
act(1032)
tick(1200-duel(4),8)
act(1032)
tick(599)
assert.equal(rig(24),600)
const hull=duel(20)
tick(1)
assert.equal(duel(20),hull)
assert.equal(duel(4),1800)
settle(3,0)
assert.equal(rig(192),0)
assert.ok(offered().includes(1027))
reload(contact)
tick(320)
settle(5,0)
assert.equal(rig(192),1)
assert.equal(rig(52),1)
assert.ok(!offered().includes(1027))
invalid(192,3)
invalid(52,0)
reload()
launch()
g.key(7)
dock(0)
design()
missions()
act(1020)
tick(1800)
settle(3,0)
const hushBalance=g.funds()
assert.equal(rig(8),1)
act(1025)
assert.equal(rig(8),0)
assert.equal(g.funds(),hushBalance)
reload(beacon)
design()
missions()
reject(1020)
act(1029)
scene(55)
act(1019)
scene(22)

// Boost, shield and pulse need nine bus units. A Cutter only supplies
// seven. A Manta supports the load but costs more than one extraction.
reload(coast)
design()
const untouched=save()
for(const id of [1012,1013,1014])act(id)
reject(1016)
receipt(4,/POWER OVERLOAD/)
act(1011)
reject(1016)
act(1017)
reject(1016)
receipt(1,/ALREADY INSTALLED/)
assert.deepEqual(save(),untouched)

// Fit one pulse to a Rook. The old kit and new gear both contribute
// to the actual ship. A prolonged burst overheats, then recovers.
reload(rook)
design()
act(1014)
act(1016)
receipt(2,/BUILT/)
assert.equal(g.ore(),11)
assert.equal(g.funds(),0)
assert.equal(rig(0),64)
const pulse=save()
thrust(pulse,940,6000)
reload(pulse)
yard()
act(262)
assert.equal(g.refit_mass(),1040)
assert.equal(rig(0),64)
act(1010)
missions()
act(1020)
tick(200,256)
assert.equal(duel(44),1)
assert.ok(duel(12)<1000)
reload()
tick(1000,256)
assert.equal(duel(4),901)
assert.equal(duel(20),34)
settle(2,3)
assert.equal(rig(8),1)
assert.equal(g.refit_thrust(),4800)
const impaired=save(), balance=g.funds()
act(1025)
assert.equal(g.funds(),balance-1)
assert.equal(rig(8),0)
assert.equal(g.refit_thrust(),6000)
assert.ok(!offered().includes(1025),'no repeat repair')
reload(impaired)
launch()
g.key(7)
dock(0)
assert.equal(rig(8),0)
assert.equal(g.refit_thrust(),6000)
assert.equal(rig(0),64)

// Fund a ten-unit Manta with boost, shield, tether and a new livery.
reload(coast)
g.key(19)
for(const id of [101,115,115])act(id)
g.key(2)
g.key(2)
assert.equal(g.ore(),30)
assert.equal(g.funds(),7)
design()
for(const id of [1011,1012,1013,1014,1014,1015,1016])act(id)
const manta=1+4+16+128+256
assert.equal(rig(0),manta)
assert.equal(rig(4),1)
assert.equal(g.ore(),24)
assert.equal(g.funds(),1)
reject(1016)
invalid(0,manta-1)
invalid(4,0)
invalid(8,2)
invalid(32,1)
invalid(36,3)
invalid(40,2)
invalid(52,1)
const armed=save()
fixture('armed')
thrust(armed,1460,7600)
reload(armed)
design()
act(1015)
act(1016)
assert.equal(rig(0),manta+256)
assert.equal(rig(4),2)
assert.equal(g.ore(),24)
assert.equal(g.funds(),1)

// A manual tether hit, an expired police contract and a guided retry.
reload(armed)
design()
missions()
act(1022)
assert.equal(rig(36),1)
reject(1021)
act(1020)
fixture('duel')
const encounter=save()
// A tether may hit once immediately. A second hit or any incoming
// damage before the first tick must fail independent save validation.
invalid(64+20,92)
invalid(64+24,60)
invalid(64+16,900)
invalid(64+12,1001)
invalid(64+32,1)
// Override guidance until the target is behind us, then release yaw.
tick(100,2)
assert.equal(duel(48),150*1024)
assert.equal(duel(8),1)
tick(1)
assert.equal(duel(48),150*1024-1536)
reload(encounter)
act(1030)
tick(4,2)
act(1031)
assert.equal(duel(8),0)
assert.equal(duel(48),6*1024)
assert.equal(duel(24),80)
reload(encounter)
tick(1800)
settle(3,0)
assert.equal(rig(16),1)
act(1020)
tick(1200,256)
assert.equal(duel(4),481)
assert.equal(duel(20),92)
settle(2,4)
assert.equal(rig(8),0)
reject(1020)
act(1024)
assert.equal(rig(36),0)
reject(1021)

// Compare an idle navy pilot and one who burns clear of the mine.
reload(coast)
design()
missions()
act(1023)
assert.equal(rig(36),2)
act(1020)
act(1032)
const mine=save()
tick(379)
assert.equal(rig(24),0)
assert.equal(duel(12),0)
assert.equal(rig(60),120)
reload()
invalid(36,1)
tick(119)
assert.equal(rig(60),1)
assert.equal(duel(12),0)
reload()
tick(1)
assert.equal(rig(60),0)
assert.equal(duel(12),2,'the capacitor can recover exactly when the stun ends')
act(1032)
assert.equal(rig(24),1,'the pilot can restart guidance')
reload(mine)
tick(240,4)
assert.equal(rig(24),241)
reload()
tick(360)
assert.equal(rig(56),2)
settle(5,5)
assert.equal(rig(52),1)

// Disabling the autonomous defense permanently seals the facility.
reload(armed)
design()
missions()
act(1020)
act(1032)
tick(600)
settle(5,3)
act(1027)
tick(190,256)
assert.ok(duel(24)<100)
assert.ok(!offered().includes(1032))
invalid(24,1)
reload()
tick(700,256)
settle(2,3)
assert.equal(rig(192),2)
assert.ok(!offered().includes(1027))
assert.equal(rig(44),0)
console.log('PASS hidden beacon, guard, retreat, offline approach, free repair and permanent lockdown')

// Raid, escape the police and raid again. The next flight escalates
// to the navy. Surrender at either port clears the corresponding fine.
function raid() {
  act(1021)
  scene(56)
  assert.equal(rig(28),2)
  assert.ok(!offered().includes(1032),'raids cannot use the escort radio')
  tick(200,256)
  reload()
  invalid(24,1)
  tick(1000,256)
  settle(2,6)
  assert.equal(rig(40),word(3468)+1)
  reject(1020)
  reject(1021)
  assert.ok(!offered().some(id=>id===1022 || id===1023),'wanted pilots cannot join a service')
}
function pursuit(level,port) {
  assert.equal(rig(32),level)
  assert.equal(rig(44),level)
  reload()
  launch()
  g.key(7)
  tick(600)
  fixture(level===1?'pre-pursuit':'pre-navy')
  reload()
  for(let n=0;n<6000 && g.scene.value===1;n++)g.update(0)
  scene(56)
  assert.equal(word(44),port===0?3:1,'intercept before capture')
  assert.equal(word(7103936),2)
  assert.equal(rig(28),level+2)
  assert.ok(!offered().includes(1032),'pursuits cannot use the escort radio')
  assert.equal(rig(0),manta)
  reload()
  invalid(36,1)
  invalid(32,0)
}
reload(armed)
design()
missions()
raid()
const wanted=save(), loot=g.funds()
act(1026)
assert.equal(g.funds(),loot-4)
assert.equal(rig(32),0)
reload()
launch()
g.key(7)
dock(0)
scene(1)
assert.equal(duel(0),0)
// Emulate an older v6 final approach without a dispatch record.
// The wanted pilot must meet police at the berth and pay exactly once.
reload(wanted)
launch()
g.key(7)
for(let n=0;n<8000 && g.scene.value===1;n++)g.update(0)
scene(56)
tick(1200,256)
assert.equal(duel(0),2)
g.key(2)
scene(1)
for(let n=0;n<8000 && g.range()>500;n++)g.update(0)
assert.equal(word(44),3)
assert.equal(word(7103936),4)
const legacy=save()
const patrol=legacy.length-4100+3932
legacy.fill(0,patrol,patrol+16)
reseal(legacy)
reload(legacy)
dock(0)
scene(56)
assert.equal(rig(28),3)
assert.equal(g.dispatch_level(),0)
act(1038)
settle(4,-4)
assert.equal(rig(32),0)
g.key(2)
scene(55)
g.key(2)
scene(22)
reload(wanted)
pursuit(1,0)
const police=save()
act(1038)
settle(4,-4)
assert.equal(rig(32),0)
function flee(level) {
  act(1030)
  tick(120,2)
  tick(1550,4)
  assert.equal(duel(24),100)
  settle(4,0)
  assert.equal(rig(32),level)
  assert.equal(rig(48),level)
}
reload(police)
flee(1)
reload(police)
tick(1200,256)
settle(2,0)
assert.equal(rig(48),1)
raid()
pursuit(2,2)
const navy=save()
flee(2)
reload(navy)
act(1038)
settle(4,-8)
assert.equal(rig(32),0)
assert.equal(rig(0),manta)
assert.equal(word(60),5)
console.log('PASS KV-17 builds, thrust, recovery, rescue, patrols, raids, escalation and one settlement per job')

// X01. Compare a test-only shortcut with the very same escort flown
// three ways. No input is a human trial. A manual controller samples
// the pilot's bearing every 100 ms and issues ordinary held keys.
function shortcut(damage) {
  // One flat incident before safe delivery, no aim, motion or heat.
  return {ticks:600,hull:100-damage,pay:3,repair:0}
}
function track() {
  const view=new DataView(g.memory.buffer)
  const [x,y,z]=[0,8,16].map(k=>view.getFloat64(7103648+104+k,true)-view.getFloat64(7103648+56+k,true))
  const degrees=180/Math.PI
  return [Math.atan2(y,x)*degrees,Math.atan2(z,Math.hypot(x,y))*degrees].map((angle,i)=>{
    const error=(angle-(duel(48+i*4)|0)/1024+540)%360-180
    return Math.max(-6,Math.min(6,Math.round(error/1.5)))
  })
}
function compare(bytes,mode,restart) {
  reload(bytes)
  design()
  missions()
  act(1020)
  if(mode==='manual')act(1030)
  if(mode==='radio')act(1032)
  let changes=0,previous=0
  while(duel(0)===1) {
    if(restart && duel(4)===240)reload()
    const [yaw,pitch]=mode==='manual'?track():[0,0]
    for(let i=0;i<6 && duel(0)===1;i++){
      const mask=(mode==='radio'?0:256) |
        (i<Math.abs(yaw)?yaw>0?2:1:0) |
        (i<Math.abs(pitch)?pitch>0?128:64:0)
      if(mask!==previous)changes++
      previous=mask
      g.update(mask)
    }
  }
  const status=duel(0),ticks=duel(4),hull=duel(20)
  const pay=status===2||status===5?3:0
  settle(status,pay)
  return {status,ticks,hull,pay,repair:rig(8),changes}
}
for(const [name,bytes,damage] of [['Cutter',pulse,22],['Manta',armed,8]]) {
  const abstract=shortcut(damage)
  console.log(name,'shortcut',abstract)
  let assisted
  for(const mode of ['radio','assisted','manual']){
    const result=compare(bytes,mode,false)
    assert.deepEqual(compare(bytes,mode,true),result)
    console.log(name,mode,JSON.stringify(result))
    assert.equal(result.status,mode==='radio'?5:2)
    assert.equal(result.pay,abstract.pay)
    if(mode==='radio'){
      assert.equal(result.ticks,abstract.ticks)
      assert.equal(result.hull,100-2*damage)
      assert.equal(result.repair,0)
    }
    if(mode==='assisted'){
      assert.equal(result.repair,name==='Cutter'?1:0)
      assert.notEqual(result.ticks,abstract.ticks)
      assisted=result
    }
    if(mode==='manual'){
      assert.ok(result.changes>assisted.changes)
      assert.deepEqual({...result,changes:assisted.changes},assisted)
    }
  }
}
