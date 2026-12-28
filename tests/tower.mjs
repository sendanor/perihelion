// AT03. Fly real approaches with both founders. The radio is a paused
// decision point. Only an actual landing can affect the pilot's wallet.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {reseal} from './save-envelope.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(ship+120)
const guided=()=>word(ship+112)
const motion=()=>new Float64Array(g.memory.buffer,ship,14)
const height=()=>Math.hypot(...motion().slice(0,3))-10000
const tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function until(test){
  for(let n=0;n<7500&&!test();n++)g.update(0)
  assert.ok(test(),'unreached state after tick '+word(ship+124)+' in lander stage '+stage())
}
function cold(bytes=snapshot(g)){
  g=fresh()
  continueSave(g,bytes,'restore lander state')
  assert.deepEqual(snapshot(g),bytes)
}
function choices(){
  const before=snapshot(g)
  g.frame(100)
  assert.deepEqual(snapshot(g),before,'draw must not advance the approach')
  return actionIds(g)
}
function locate(id){
  const ids=choices(),i=ids.indexOf(id)
  assert.ok(i>=0,id+' missing from '+ids+' in scene '+g.scene.value)
  const p=10000+20*i
  return [word(p)+(word(p+8)>>1),word(p+4)+(word(p+12)>>1)]
}
function act(id){
  locate(id)
  g.touch_action(g.scene.value,id)
}
function start(founder){
  g=fresh()
  g.boot(0)
  g.frame(0)
  g.key(1)
  act(50+founder)
  g.key(1)
  g.key(1)
  g.key(7)
  until(()=>word(44)===2)
  g.key(1)
  tick(180)
  assert.equal(word(2604),founder)
  assert.equal(g.funds(),2)
  const mill=snapshot(g)
  assert.equal(mill[28],3)
  cold(mill)
  return mill
}
function channel(zone,wait){
  assert.equal(g.tower_permit(),zone,'requested district')
  assert.equal(g.tower_wait(),wait,'remaining radio ticks')
}
function launch(site,manual=false){
  g.key(19)
  act(101)
  act(930)
  if(manual)act(993+site)
  act(manual?933:930+site)
  assert.equal(g.scene.value,49)
  assert.equal(stage(),1)
  assert.equal(guided(),Number(!manual))
  assert.equal(motion()[6],site===1?56:1500)
  channel(site,90)
}
function radio(){
  assert.equal(g.scene.value,49)
  assert.ok(choices().includes(1131))
  g.key(24)
  assert.equal(g.scene.value,65)
}
function returnHome(){
  act(936)
  assert.equal(stage(),2)
  until(()=>stage()===4)
  act(1181)
  cold()
  assert.equal(stage(),0)
  assert.equal(g.scene.value,1)
}
function confirmation(){
  radio()
  const before=snapshot(g)
  const warning=locate(1136)
  g.pointer(...warning,1)
  g.pointer(...warning,2)
  g.touch_action(65,1137)
  assert.deepEqual(snapshot(g),before,'no release before drawing the warning')
  const confirm=locate(1137)
  assert.notDeepEqual(warning,confirm)
  g.pointer(...warning,1)
  g.pointer(...warning,2)
  assert.deepEqual(snapshot(g),before,'two clicks in place must not release')
  cold()
  radio()
  assert.ok(!choices().includes(1137),'never restore a pending release')
  act(1136)
  act(1137)
  assert.equal(g.scene.value,49)
  assert.equal(guided(),0)
  channel(0,0)
  const silent=snapshot(g)
  g.touch_action(65,1137)
  assert.deepEqual(snapshot(g),silent,'duplicate command after resuming')
}
function traffic(site){
  launch(site)
  tick(89)
  channel(site,1)
  const pending=snapshot(g)
  act(1131)
  tick(120,128)
  act(1132)
  assert.deepEqual(snapshot(g),pending,'listen in silence with the flight paused')
  cold()
  channel(site,1)
  radio()
  act(1133)
  assert.equal(g.tower_replied(),1)
  assert.ok(!choices().includes(1133))
  channel(site,1)
  g.key(2)
  assert.equal(g.scene.value,49)
  cold()
  assert.equal(g.tower_replied(),1)
  channel(site,1)
  tick(1)
  channel(site,0)
  cold()
  const epoch=g.berth_epoch.value
  act(935)
  channel(3-site,90)
  assert.equal(g.tower_replied(),0)
  tick(1)
  act(935)
  channel(site,90)
  assert.notEqual(g.berth_epoch.value,epoch,'same address must not restore a held command')
  tick(90)
  channel(site,0)
  confirmation()
  assert.equal(g.tower_strikes(),0)
  radio()
  act(1133)
  channel(0,0)
  act(1134)
  channel(site,90)
  assert.equal(g.scene.value,49)
  tick(90)
  channel(site,0)
  g.key(7)
  assert.equal(guided(),1)
  until(()=>stage()===3)
  assert.equal(g.tower_breach(),0)
  assert.equal(g.tower_strikes(),0)
  assert.equal(g.funds(),2)
  cold()
  returnHome()
  launch(3-site,true)
  tick(60)
  channel(3-site,30)
  act(936)
  assert.equal(stage(),2)
  until(()=>stage()===4)
  assert.equal(g.tower_strikes(),0,'abort during a pending call is legal')
  assert.equal(g.funds(),2)
  cold()
}
for(const founder of [0,1]){
  start(founder)
  traffic(1+founder)
  console.log('PASS surface call, acknowledgement, diversion, release, grant and abort for founder',founder)
}

// Take over at the flare and coast the last quarter metre by hand.
// Check the fee after real contact and again after each surface activity.
function unfiledArrival(site,count,starting,fixture){
  launch(site)
  until(()=>height()<=0.25)
  assert.equal(stage(),1)
  assert.equal(g.tower_below(),site)
  channel(site,0)
  const flare=motion().slice()
  confirmation()
  assert.deepEqual(motion(),flare)
  cold()
  channel(0,0)
  assert.equal(g.tower_strikes(),count-1)
  assert.equal(g.funds(),starting)
  if(fixture&&process.argv.includes('--fixtures'))writeFileSync('build/tower-'+fixture+'.sav',snapshot(g))
  until(()=>stage()===3)
  const paid=Math.min(1,starting)
  function receipt(){
    assert.equal(stage(),3)
    assert.equal(g.tower_breach(),site)
    assert.equal(g.tower_strikes(),count)
    assert.equal(g.tower_fine(),paid?1:2)
    assert.equal(g.funds(),starting-paid)
    assert.equal(g.berth_strikes(),0,'no orbital charge for a surface offence')
    channel(0,0)
  }
  receipt()
  cold()
  tick(120)
  receipt()
  act(970)
  assert.equal(stage(),7)
  act(971)
  receipt()
  act(938)
  assert.equal(stage(),6)
  act(949)
  receipt()
  act(998)
  assert.equal(stage(),2)
  assert.ok(!choices().includes(1131),'gear is still locked')
  cold()
  act(935)
  receipt()
  cold()
  receipt()
}
const mill=start(0)
for(const [site,count,starting,fixture] of [[1,1,2,'coast'],[2,2,1,'cape'],[1,3,0]]){
  unfiledArrival(site,count,starting,fixture)
  returnHome()
  assert.equal(g.tower_strikes(),count)
  assert.equal(g.tower_breach(),0,'no current receipt after departure')
  assert.equal(g.funds(),Math.max(0,starting-1))
  assert.equal(word(7103948),0,'no missing ore')
  assert.equal(word(7103952),0,'no ground warrant')
}
console.log('PASS three unlicensed landings, two payments, one waiver and no duplicate on return')

// Issue the real ground warrant, then keep every theft and patrol field
// intact when the next landing violates the other district's rules.
cold(mill)
launch(1)
until(()=>stage()===3)
act(1006)
act(1008)
returnHome()
const warrant=()=>[7103948,7103952,7103616,7103624,7103628].map(word)
assert.deepEqual(warrant(),[1,1,1,1,1])
assert.equal(g.funds(),5)
unfiledArrival(2,1,5)
assert.deepEqual(warrant(),[1,1,1,1,1])
returnHome()
assert.deepEqual(warrant(),[1,1,1,1,1])
assert.equal(g.funds(),4)
console.log('PASS separate surface citation with an outstanding Coast warrant')

// AT03. Release the Cape permit below 7 m. One more unpowered tick
// changes whether Abort can reach orbit. Both paths must retain the record.
launch(2)
until(()=>height()<7)
channel(2,0)
confirmation()
const released=snapshot(g),reserve=motion()[12]
function stillWanted(){
  assert.deepEqual(warrant(),[1,1,1,1,1])
  assert.deepEqual([g.tower_strikes(),g.tower_fine(),g.tower_breach(),
    g.berth_strikes(),g.funds()],[1,1,0,0,4])
}
for(const [ticks,final] of [[27,4],[28,5]]){
  cold(released)
  tick(ticks)
  assert.deepEqual([stage(),guided(),motion()[12]],[1,0,reserve])
  channel(0,0)
  stillWanted()
  cold()
  act(936)
  assert.equal(stage(),2)
  until(()=>stage()!==2)
  assert.equal(stage(),final)
  stillWanted()
  cold()
  stillWanted()
  if(final===5){
    act(937) // Accept the waiting tug and check the returned pilot.
    assert.equal(stage(),0)
    stillWanted()
    cold()
    stillWanted()
  }
}
console.log('PASS Coast warrant and Cape citation survive glide, abort and accepted rescue')

// Stage only the physical coordinates and velocity above the ground.
// The campaign owns the target, clearance, contact test, penalty and save.
function position(x,y,h,v=-0.8){
  motion().set([x,y,Math.sqrt((10000+h)**2-x*x-y*y),0,0,v])
}
function underOtherTower(target,x,y){
  cold(mill)
  launch(target)
  tick(90)
  channel(target,0)
  position(x,y,150)
  const alternate=3-target
  assert.equal(g.tower_below(),alternate)
  radio()
  act(1135)
  assert.equal(guided(),0)
  channel(alternate,90)
  tick(90)
  channel(alternate,0)
  cold()
  const epoch=g.berth_epoch.value
  act(935)
  assert.equal(motion()[6],x)
  assert.equal(guided(),1)
  assert.notEqual(g.berth_epoch.value,epoch,'new plan even if the district was already filed')
  channel(alternate,90)
  cold()
  until(()=>stage()===3)
  assert.equal(g.tower_strikes(),0)
}
underOtherTower(1,1500,-1200)
underOtherTower(2,56,56)

function diversion(x,y,zone,asked,ticks,final,breach,v=-0.8){
  cold(mill)
  launch(zone===1?2:1,true)
  tick(90)
  position(x,y,150)
  assert.equal(g.tower_below(),zone)
  if(asked){
    radio()
    act(1135)
    tick(ticks)
    channel(zone,90-ticks)
    cold()
  }
  position(x,y,0.001,v)
  choices()
  assert.equal(g.tower_strikes(),0)
  g.update(0)
  assert.equal(stage(),final)
  assert.equal(word(ship+116),v===-0.8?1:2)
  assert.equal(g.tower_breach(),breach)
  assert.equal(g.tower_strikes(),Number(!!breach))
  assert.equal(g.funds(),breach?1:2)
  cold()
  assert.equal(g.tower_breach(),breach)
  assert.equal(g.tower_strikes(),Number(!!breach))
}
for(const [x,y,zone] of [[56,56,1],[1500,-1200,2],[700,-900,3]]){
  diversion(x,y,zone,false,0,3,zone)
  diversion(x,y,zone,true,88,3,zone)
  diversion(x,y,zone,true,89,3,0)
}
diversion(-300,-500,3,false,0,5,0) // Soft contact, then splashdown.
diversion(700,-900,3,false,0,5,0,-12) // Hard contact.
console.log('PASS both changed addresses, remote land, permit edge at contact and two recoveries')

// Exactly 16 m in the field's inertial coordinates. Keep the off-axis
// change inside the same control area so only the request delay differs.
cold(mill)
launch(1)
confirmation()
const silent=snapshot(g)
for(const [distance,delay] of [[15.999,0],[16,0],[16.001,90]]){
  cold(silent)
  const pad=motion().slice(6,9)
  motion().set([pad[0],pad[1],pad[2]+distance,0,0,-0.8])
  radio()
  act(1134)
  channel(1,delay)
  assert.equal(guided(),0,'request alone must not engage guidance')
  cold()
  channel(1,delay)
}

// A second Enter after Release can only move focus. The pilot must
// explicitly select Confirm on the newly rendered screen.
cold(mill)
launch(2)
radio()
const release=choices().indexOf(1136)
assert.ok(release>0)
for(let i=0;i<release;i++)g.key(12)
g.key(1)
g.key(1)
assert.deepEqual(choices(),[1132,1137])
g.key(1)
assert.equal(g.scene.value,65)
channel(2,90)
g.key(12)
g.key(1)
assert.equal(g.scene.value,49)
channel(0,0)
tick(10)
g.key(7)
channel(2,90)
assert.equal(guided(),1)
tick(30)
g.key(7)
assert.equal(guided(),0)
g.key(7)
channel(2,60)
assert.equal(guided(),1)
until(()=>stage()===3)
assert.equal(g.tower_strikes(),0)
act(936)
tick(630)
assert.equal(stage(),2)
channel(0,0)
radio()
act(1134)
channel(2,90)
cold()
tick(90)
channel(2,0)
confirmation()
assert.equal(word(ship+132),1,'release must hand climb over to the pilot')
act(935)
assert.equal(stage(),1)
channel(2,90)
until(()=>stage()===3)
assert.equal(g.funds(),2)
assert.equal(g.tower_strikes(),0)
console.log('PASS 16 m final call, repeated Enter, guidance resume and return from ascent')

// The last centimetres can lie just outside the normal 16 m shortcut.
// A legal route reaches the pad in two ticks. The old 90-tick delay
// charged the player despite guidance being in control at touchdown.
function shortFinal(x,h,vx,vz,eta,remaining=90){
  cold(silent)
  if(remaining){
    radio()
    act(1134)
    tick(90-remaining)
    channel(1,remaining)
  }
  position(x,56,h,vz)
  motion()[3]=vx
  const flight=motion().slice()
  g.key(7)
  assert.equal(guided(),1)
  assert.deepEqual(motion(),flight,'flight preview must not consume fuel or move the ship')
  channel(1,eta<=remaining?0:remaining)
  cold()
  tick(eta-1)
  assert.equal(stage(),1)
  tick(1)
  assert.equal(stage(),3)
  assert.equal(g.tower_strikes(),0)
  assert.equal(g.funds(),2)
}
shortFinal(39.999,0.015,0.1,-0.5,2,0)
shortFinal(39.999,0.015,0.1,-0.5,2,1)
shortFinal(39.999,0.015,0.1,-0.5,2,2)
shortFinal(39.999,0.015,0.1,-0.5,2,3)
shortFinal(39.999,0.015,0.1,-0.5,2)
shortFinal(56,2.5,2,-3,89)
shortFinal(56,8,5,-9,90)
shortFinal(55,1.75,0,-2,91)
console.log('PASS short assisted finals at two ticks and both sides of the radio deadline')

// v31 had 20 reserved bytes at +4024. Acknowledge the tower before
// the very first live tick, while a legacy save is still byte-exact.
// Previously this produced a file the game rejected on the next boot.
for(const [site,manual] of [[1,false],[2,true]]){
  cold(mill)
  launch(site,manual)
  tick(manual?1:2100)
  const legacy=snapshot(g)
  assert.equal(legacy[28],6)
  const start=legacy.length-4100+4024
  legacy.fill(0,start,start+20)
  reseal(legacy)
  cold(legacy)
  channel(site,0)
  radio()
  const buttons=choices()
  assert.ok(buttons.includes(1136))
  assert.ok(!buttons.includes(1134))
  act(1132)
  assert.deepEqual(snapshot(g),legacy,'listen without rewriting the legacy record')
  radio()
  act(1133)
  assert.equal(g.tower_replied(),1)
  act(1132)
  channel(site,0)
  cold()
  channel(site,0)
  assert.equal(g.tower_replied(),1)
  assert.equal(guided(),Number(!manual))
  if(manual)g.key(7)
  assert.equal(guided(),1)
  until(()=>stage()===3)
  assert.equal(g.tower_strikes(),0)
  assert.equal(g.funds(),2)
  cold(legacy)
  tick(1)
  channel(site,0)
  assert.equal(g.tower_replied(),0)
  cold()
}
console.log('PASS legacy Coast and Cape requests, including a reply before the first tick')
