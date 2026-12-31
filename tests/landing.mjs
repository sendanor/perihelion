// Start a new career or import a v3 berth. Drive only the actual UI actions.
// --fixtures emits real saves for offline Chrome and touch runs.
import {reentry} from './reentry.mjs'
import {landingTime} from './landing-time.mjs'
import {laneTime} from './lane-time.mjs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {excursionOffset,reseal,resealFlight6} from './save-envelope.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(code).exports
const ship=7102304, plot=7102560
let g=fresh()
const v = () => new DataView(g.memory.buffer)
const stage = () => v().getUint32(ship+120,true)
const count = () => v().getUint8(plot+295)
const save = () => snapshot(g)
const load=bytes=>importSave(g,bytes)
const fixture = name => {
  if(process.argv.includes('--fixtures'))writeFileSync('build/land-'+name+'.sav',save())
}
function reload(bytes=save()) {
  g=fresh()
  continueSave(g,bytes,'can restore save')
  assert.deepEqual(save(),bytes)
}
function frame() {
  const prior=save()
  g.frame(160)
  assert.deepEqual(save(),prior,'draw cannot change the campaign')
}
function readout(expected){
  g.hd.value=1
  frame()
  assert.match(textRuns(g).join(' '),expected)
}
function act(id){
  frame()
  const offered=actionIds(g)
  assert.ok(offered.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+offered)
  g.touch_action(g.scene.value,id)
}
const tick = (n,mask=0) => {while(n-->0)g.update(mask)}
function invalid(offset,value){
  const before=save(), broken=before.slice()
  const data=new DataView(broken.buffer)
  data.setUint32(broken.length-4100+2304+offset,value,true)
  reseal(broken)
  assert.equal(load(broken),0,'invalid record+'+offset)
  assert.deepEqual(save(),before)
}
g.boot(0)
for (const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && v().getUint32(44,true)!==2;i++)g.update(0)
g.key(1)
tick(180)
assert.equal(save()[28],3)
fixture('berth')
reload()
g.key(19)
for(const id of [101,111,114,115])act(id)
assert.equal(g.ore(),12)
act(930)
assert.equal(g.scene.value,48)
act(931)
assert.equal(save()[28],6)
assert.equal(stage(),1)
fixture('orbit')
landingTime(fresh,save())
laneTime(fresh)
tick(2110)
frame()
fixture('air')
const entry=save()
for(const off of [4,28,48,68,100,108,112,116,120,128,136,256+64,256+128,1280]) invalid(off,0xffffffff)
tick(100)
const continuation=save()
reload(entry)
tick(100)
assert.deepEqual(save(),continuation)
g.suspend()
assert.equal(g.scene.value,2)
tick(20)
assert.deepEqual(save(),continuation)
act(1)
assert.equal(g.scene.value,49)
tick(10,128|2)
assert.equal(v().getUint32(ship+112,true),0)
act(934)
assert.equal(v().getUint32(ship+112,true),1)
tick(960)
fixture('flare')
const flare=save()
tick(1200)
assert.equal(stage(),3)
fixture('parked')
const parked=save()
const mode=()=>v().getUint32(ship+148,true)
const px=()=>v().getFloat32(ship+132,true), py=()=>v().getFloat32(ship+136,true)
const core=(site=0)=>v().getUint8(plot+site*512+362)
const money=()=>v().getInt32(3208,true)
const before=money()
function finishRoute(){
  let n=0
  while(mode() && ++n<6000){
    const x=px(),y=py()
    tick(1)
    assert.ok(Math.hypot(px()-x,py()-y)<=0.201,'continuous travel')
  }
  assert.equal(mode(),0,'rover reaches destination')
  return n
}
function retrySpent(receipt){
  assert.ok(Math.hypot(168-px(),32-py())<7)
  const depleted=save(), totals=[core(),core(1),money(),g.ore()]
  act(971)
  assert.deepEqual(save(),depleted,'second pickup cannot change the site or inventory')
  act(973)
  finishRoute()
  reload()
  readout(receipt)
  assert.deepEqual([core(),core(1),money(),g.ore()],totals,'no second analysis')
}
// On a stopped rover the map may change the scene, but it never settles a claim.
// Check the entire reward line so a fresh quote cannot pass as an earned receipt.
function checkMapReward(expected){
  const driving=save(), hd=g.hd.value
  const totals=()=>[core(),money(),g.funds(),g.ore()]
  const before=totals()
  act(974)
  const opened=save()
  for(const cold of [false,true]){
    if(cold)reload(opened)
    assert.equal(g.scene.value,52)
    g.hd.value=1
    frame()
    const labels=textRuns(g).map(s=>s.replace(/ +/g,' '))
    assert.deepEqual(labels.filter(s=>/\bCR\b/.test(s)),[expected])
    assert.equal(labels.includes('SPENT CRYSTAL'),before[0]!==0)
    assert.deepEqual(totals(),before)
    assert.deepEqual(save(),opened)
  }
  act(979)
  assert.deepEqual(save(),driving,'Back from the map restores the stopped drive')
  g.hd.value=hd
}
// A rock-stop can leave the rover in a traversable part of a cell
// whose centre is inside the outcrop. Depart from the wheels instead.
function departRock(site){
  const origin=save()
  act(972)
  finishRoute()
  tick(105,4)
  readout(/ROCK STOP/)
  act(971)
  assert.equal(core(site),1)
  const cargo=save(),balance=money()
  if(!site){
    // West of the crystal, nearest grid centre is inside it. The west
    // neighbour is too far for one saved leg. Leave north, then turn.
    v().setFloat32(ship+132,167.5,true)
    v().setFloat32(ship+136,35.4,true)
    reload()
    act(972)
    assert.equal(mode(),1)
    assert.equal(v().getUint32(ship+156,true),1505)
    tick(15)
    reload()
    finishRoute()
    assert.ok(Math.hypot(px(),py())<7)
  }
  for(const order of [972,973,975]){
    reload(cargo)
    if(order===975){
      act(974)
      act(977)
      readout(/ROUTE OPEN/)
    }
    act(order)
    assert.notEqual(mode(),0,'depart directly with the core')
    tick(1)
    reload()
    tick(80)
    reload()
    finishRoute()
    assert.ok(Math.hypot(px(),py())<7)
    assert.equal(core(site),order===973?2:1)
    assert.equal(money(),balance+Number(order===973))
  }
  reload(origin)
  console.log('PASS outcrop exit with Guide, Crew and map',site)
}
// A stop must not trade, board or collect. Exercise both directions after
// loading, with the original cargo still in place.
reload(parked)
act(970)
departRock(0)
for(const shipStop of [false,true]){
  act(972)
  finishRoute()
  const arrived=save(), cargo=core()
  const radius=shipStop?4.8:3
  const range=()=>shipStop?Math.hypot(px()-(v().getFloat64(ship,true)-56),py()-(v().getFloat64(ship+8,true)-56))
    :Math.hypot(px()-168,py()-32)
  assert.ok(range()<=6.4 && range()>radius)
  for(const key of [4,8]){
    reload(arrived)
    if(key===8)tick(90,1)
    let braking=false
    for(let i=0;i<110;i++){
      tick(1,key)
      const stopped=v().getFloat32(ship+144,true)===0
      if(braking)assert.ok(stopped,'continuing to hold the wheel cannot restart motion')
      braking=stopped
      assert.ok(range()>=radius,'stop outside obstacle at tick '+i)
    }
    const stop=range()
    assert.ok(stop<radius+0.21)
    assert.equal(v().getFloat32(ship+144,true),0)
    readout(shipStop?/LANDER STOP/:/ROCK STOP/)
    reload()
    tick(60,key)
    assert.equal(range(),stop)
    assert.equal(money(),before)
    assert.equal(core(),cargo)
    assert.equal(g.scene.value,51)
    tick(40,key===4?8:4)
    assert.ok(range()>stop+2,'reverse out from stop')
  }
  // The waypoint on the opposite side needs a route around the object.
  reload(arrived)
  act(974)
  act(shipStop?977:976)
  if(shipStop){g.key(5);g.key(5);g.key(5)}else g.key(6)
  readout(/ROUTE OPEN/)
  const destination=v().getUint32(ship+152,true)
  const x=(destination%52)*4-30,y=Math.floor(destination/52)*4-74
  act(975)
  assert.equal(mode(),1)
  for(let i=0;mode()&&i<1500;i++){
    if(i===90)reload()
    tick(1)
    assert.ok(range()>=radius)
  }
  assert.equal(mode(),0)
  assert.ok(Math.hypot(px()-x,py()-y)<0.02,'reach opposite waypoint '+destination)
  assert.equal(core(),cargo)
  assert.equal(money(),before)
  reload(arrived)
  act(971)
}
console.log('PASS rover stops at landing gear and crystal both ways, cold restart and escape')
// A held Brake is not consent to collect, sell or board after arrival.
// Use the original touch revision, with and without a newly drawn frame.
for(const redraw of [false,true]){
  reload(parked)
  act(970)
  for(const [next,expectedCore] of [['SAMPLE',1],['UNLOAD',2]]){
    act(972)
    tick(949)
    if(redraw)fixture('brake-'+next.toLowerCase())
    assert.equal(mode(),1)
    readout(/BRAKE/)
    const epoch=g.site_epoch.value
    finishRoute()
    const arrived=save()
    if(redraw)readout(new RegExp(next))
    g.site_touch(51,971,epoch)
    if(!redraw)g.touch_action(51,971)
    assert.deepEqual(save(),arrived,'held Brake cannot become '+next)
    assert.equal(money(),before)
    readout(new RegExp(next))
    const pressed=g.site_epoch.value
    g.site_touch(51,971,pressed)
    assert.equal(core(),expectedCore)
    const settled=save()
    frame()
    g.site_touch(51,971,pressed)
    assert.deepEqual(save(),settled)
    assert.equal(g.scene.value,51)
  }
  assert.equal(money(),before+1)
}
reload(parked)
act(970)
readout(/BOARD/)
const boardEpoch=g.site_epoch.value
tick(12,4)
readout(/BRAKE/)
const braking=g.site_epoch.value
tick(30)
readout(/BOARD/)
for(const old of [braking,boardEpoch]){
  g.site_touch(51,971,old)
  assert.equal(g.scene.value,51,'Board after motion needs a new press')
}
const sameBoard=g.site_epoch.value
tick(5)
g.site_touch(51,971,sameBoard)
assert.equal(g.scene.value,49)
reload(parked)
console.log('PASS held Brake never samples, unloads or boards, including Board to Brake to Board')
// Take over during the flare, use actual held steering and vertical
// thrust inputs to land north of the beacon. Return to this contact
// point and verify that the stowed ship has never moved.
reload(flare)
const d=new Float64Array(g.memory.buffer,ship,14)
for(let t=0;t<500 && stage()===1;t++){
  const h=Math.hypot(...d.slice(0,3))-10000
  const side=t>=90&&t<222?(t<156?1:2):0
  g.update(side|(d[5]<-Math.min(4,0.65+0.38*h)?128:0))
}
assert.equal(stage(),3)
const offX=d[0]-d[6], offY=d[1]-d[7]
assert.ok(offY>7 && offY<9)
const impact=d.slice()
act(970)
assert.ok(Math.abs(py()-offY)<0.001)
act(973)
finishRoute()
assert.ok(Math.hypot(px()-offX,py()-offY)<=7)
assert.equal(core(),2)
assert.deepEqual(d,impact)
act(971)
reload(parked)
act(970)
assert.equal(stage(),7)
assert.equal(g.scene.value,51)
assert.ok(Math.abs(px()-5)<0.2)
assert.ok(Math.abs(py())<0.2)
fixture('drive')
for (const off of [132,136,140,144,148,152,156,256+362]) invalid(off,0xffffffff)
// Compare the keyboard map, guide and pause commands against the same drive.
const drive=save()

// Turn two degrees per tick from an aligned stop. These are native canvas
// pixels before the HD compositor resamples the scene for the browser.
function compass(colour){
  const start=save()
  for(const [half,first,step,top] of [[320,0,15,57],[69,46,10,57],[320,91,15,97]]){
    for(const [turn,offset] of [[-40,90],[-5,40],[0,0],[5,-40],[40,-90]]){
      reload(start)
      tick(Math.abs(turn),turn>0?2:1)
      g.rover_half.value=half
      g.rover_top.value=first
      frame()
      const pixels=new Uint32Array(g.memory.buffer,65536,640*360)
      for(let i=-6;i<=6;i++)assert.equal(pixels[(top+9)*640+320+i*step],0xffedfafc)
      const centre=320+Math.trunc(offset*step/15)
      for(let y=0;y<6;y++){
        const row=(top+y)*640
        for(let dx=y-5;dx<=5-y;dx++)assert.equal(pixels[row+centre+dx],colour)
      }
    }
  }
  reload(start)
}
compass(0xfff9e45e)
g.key(8)
assert.equal(g.scene.value,52)
g.key(2)
assert.equal(g.scene.value,51)
assert.deepEqual(save(),drive)
g.key(7)
assert.equal(mode(),1)
g.key(2)
assert.equal(g.scene.value,2)
const paused=save()
tick(30)
assert.deepEqual(save(),paused)
reload(drive)
// Reverse into the hull, then take a clear line around it to the west edge.
tick(80,8)
readout(/LANDER STOP/)
assert.ok(px()>4.7)
reload(drive)
tick(40,1)
tick(70,4)
act(971)
tick(40,2)
fixture('edge-drive')
let edgeStop
for(let step=0;step<450;step++){
  tick(1,8)
  if(v().getFloat32(ship+144,true)===0)edgeStop??=px()
  if(edgeStop!==undefined)assert.equal(px(),edgeStop,'remain stopped at the boundary')
}
assert.ok(px()>=-32 && px()<-31)
tick(1)
assert.equal(v().getFloat32(ship+144,true),0)
readout(/EDGE OF SURVEY/)
reload(drive)
tick(841,4)
act(971)
assert.ok(Math.hypot(168-px(),32-py())<7,'direct drive to crystal')
fixture('crystal')
// The Coast crystal at (168, 32) m is reachable at exactly 7 m.
// One f32 step west at x=161 spans 32 steps at a radius of 7.
// An exact north offset adds 2^-18 to the squared range. Its rounded
// distance is the first representable f32 above 7 m.
const manualDrive=g
for(const [east,north,range,label,aboard] of [
  [161-2**-16,32,7+2**-16,'BRAKE',0],
  [161,32+2**-9,7+2**-21,'BRAKE',0],
  [161,32,7,'SAMPLE',1]
]){
  const stopped=snapshot(manualDrive)
  const lander=excursionOffset(stopped)+2304
  const pose=new DataView(stopped.buffer)
  pose.setFloat32(lander+132,east,true)
  pose.setFloat32(lander+136,north,true)
  reseal(stopped)
  reload(stopped)
  assert.equal(px(),east)
  assert.equal(py(),north)
  assert.equal(Math.fround(Math.hypot(168-px(),32-py())),range)
  g.hd.value=1
  frame()
  assert.ok(textRuns(g).includes(label),'Expected '+label+' at range '+range+' m')
  act(971)
  assert.equal(core(),aboard,'Sample at range '+range+' m')
  assert.equal(money(),before,'Only unloading pays')
  if(!aboard)assert.deepEqual(save(),stopped)
}
g=manualDrive
act(971)
assert.equal(core(),1)
assert.equal(money(),before)
reload()
act(971)
assert.equal(core(),1,'one core only')
tick(90,1)
tick(835,4) // brake about six metres out, before the landing feet
act(971)
assert.ok(Math.hypot(px(),py())<7,'turned around and drove back')
act(971)
assert.equal(core(),2)
assert.equal(money(),before+1)
act(971)
assert.equal(stage(),3)
reload(parked)
act(970)
checkMapReward('FIELD KIT 1 CR')
act(974)
assert.equal(stage(),8)
reload()
assert.equal(g.scene.value,52)
const selected=()=>v().getUint32(ship+152,true)
const mapSave=save()
// Opening the map brakes even a manual drive. Reject ±0.8 m/s with
// guidance off and no steering leg. Both signs of zero mean stopped.
invalid(144,0x3f4ccccd)
invalid(144,0xbf4ccccd)
const negativeZero=mapSave.slice()
new DataView(negativeZero.buffer).setFloat32(excursionOffset(negativeZero)+2304+144,-0,true)
reseal(negativeZero)
reload(negativeZero)
// A Drive Here press owns the displayed destination, even across a round trip.
for(const change of [()=>g.key(6),()=>g.key(5),()=>g.key(3),()=>g.key(4),
  ()=>{g.key(6);g.key(5)},()=>g.pointer(110,174,1)]){
  reload(mapSave)
  act(976)
  frame()
  const e=g.site_epoch.value
  change()
  const moved=save()
  g.touch_action(52,975)
  assert.equal(g.scene.value,52,'no route from an unpresented destination')
  frame()
  g.site_touch(52,975,e)
  assert.equal(g.scene.value,52,'no route from an earlier press')
  assert.deepEqual(save(),moved)
}
reload(mapSave)
act(976)
frame()
const routeEpoch=g.site_epoch.value
assert.equal(selected(),1454)
g.pointer(19+7*(1454%52),311-7*Math.floor(1454/52),1)
assert.equal(g.site_epoch.value,routeEpoch,'same waypoint preserves press')
g.site_touch(52,975,routeEpoch)
assert.equal(g.scene.value,51)
assert.equal(mode(),1)
reload(mapSave)
const initial=selected()
for(const [key,offset] of [[3,52],[5,51],[4,-1],[6,0]]){
  g.key(key)
  assert.equal(selected(),initial+offset)
}
g.pointer(265,248,1) // Coast rock F2
const rock=selected()
act(975)
assert.equal(stage(),8,'blocked waypoint refused')
g.pointer(92,77,1)
act(975)
assert.equal(stage(),7)
tick(30)
assert.equal(mode(),1)
invalid(156,1976)
invalid(156,rock)
invalid(256+364,1)
tick(1,2)
assert.equal(mode(),0,'immediate override')
act(974)
act(976)
act(975)
const guided=finishRoute()
fixture('guided')
assert.ok(Math.hypot(168-px(),32-py())<7)
act(971)
act(972)
finishRoute()
fixture('dock')
compass(0xff72bdff)
assert.equal(core(),1,'guidance leaves unloading to the driver')
checkMapReward('FIELD KIT 1 CR')
// Unload range is measured from the touchdown, not the beacon. Move only
// the stopped rover, from 7 m east of the ship to the next f32 outside.
const dockedCore=save()
const homeEast=Math.fround(v().getFloat64(ship,true)-v().getFloat64(ship+48,true))
const homeNorth=Math.fround(v().getFloat64(ship+8,true)-v().getFloat64(ship+56,true))
for(const range of [7,7+2**-21]){
  const copy=dockedCore.slice(), lander=excursionOffset(copy)+2304
  const pose=new DataView(copy.buffer)
  pose.setFloat32(lander+132,homeEast+range,true)
  pose.setFloat32(lander+136,homeNorth,true)
  reseal(copy)
  reload(copy)
  assert.equal(Math.fround(px()-homeEast),range)
  assert.equal(py(),homeNorth)
  readout(range===7?/FIELD KIT UNLOAD/:/BRAKE/)
  act(971)
  if(range===7)assert.deepEqual([core(),money(),g.ore()],[2,before+1,12])
  else assert.deepEqual(save(),copy,'outside unload range the core stays aboard')
}
reload(dockedCore)
act(971)
assert.equal(money(),before+1)
reload(parked)
act(970)
act(973)
tick(492)
assert.equal(mode(),2)
readout(/CREW DRIVING +\/ +SAMPLE AND RETURN/)
invalid(152,6) // Crew can't drive a forged route.
const crew=save()
tick(400)
const replay=save()
reload(crew)
// A stale fieldwork action cannot interrupt a real crew drive.
frame()
assert.equal(g.scene.value,51)
for(const id of [107,240,241,242,243,244,245,246,247,248,249,250,251]){
  assert(!actionIds(g).includes(id))
  g.touch_action(51,id)
}
assert.deepEqual(save(),crew)
// The v6 excursion follows the chart (4096 bytes) and the v4 charter
// (640 bytes plus checksum). Each byte of charter [100,192) is reserved.
// Reseal the stationary rover's save so only the field can cause rejection.
const charter=excursionOffset(drive)-4096-4-640
for(let offset=100;offset<192;offset++){
  const bad=drive.slice()
  assert.equal(bad[charter+offset],0)
  bad[charter+offset]=1
  resealFlight6(bad)
  assert.equal(load(bad),0,'Accepted reserved charter byte +'+offset)
  assert.deepEqual(save(),crew)
}
assert.equal(g.scene.value,51)
tick(400)
assert.deepEqual(save(),replay)
for(let i=0;i<2000 && mode()===2 && !core();i++)tick(1)
assert.equal(core(),1)
readout(/CREW RETURNING TO SHIP/)
// Resume the loaded crew in motion. The first 971 must brake, not unload.
const returning=save()
reload(returning)
const from=[px(),py()]
tick(90)
assert.ok(Math.hypot(px()-from[0],py()-from[1])>1)
assert.deepEqual([stage(),mode(),core(),money()],[7,2,1,before])
act(971)
const stoppedAt=[px(),py()]
tick(10)
assert.deepEqual([px(),py()],stoppedAt)
assert.deepEqual([stage(),mode(),core(),money()],[7,0,1,before])
reload()
act(973)
assert.equal(mode(),2)
assert.ok(finishRoute()>1)
assert.deepEqual([core(),money()],[2,before+1])
reload()
act(973)
finishRoute()
assert.deepEqual([core(),money()],[2,before+1])
console.log('PASS cold crew return, 971 stop with core and one delivery')
reload(returning)
finishRoute()
assert.equal(core(),2)
assert.equal(money(),before+1)
act(973)
finishRoute()
assert.equal(money(),before+1,'spent marker cannot be harvested again')
act(971)
assert.equal(stage(),3)
reload(parked)
reload()
act(938)
assert.equal(g.scene.value,50)
const blank=save()
g.pointer(240,57,1)
g.pointer(240,294,1)
assert.deepEqual(save(),blank,'outside ground view leaves selection unchanged')
act(956)
assert.deepEqual(save(),blank,'nothing to undo')
readout(/NO DRAFT/)
act(950) // D4 pad
act(958)
g.key(6)
act(950) // E4 corridor
g.key(3)
act(953)
act(950) // E5 power
g.key(4)
g.key(6)
act(954)
act(950) // F4 storage
g.key(5)
g.key(4)
act(955)
act(950) // E3 lab
act(956)
act(950)
fixture('plan')
assert.equal(g.ore(),12)
act(958)
fixture('draft')
invalid(256,2) // Unlisted corridor must fail build-order replay.
// Mirror east at the same radius. Site Works cannot stay open this far away.
invalid(4,v().getUint32(ship+4,true)^0x80000000)
const draft=save()
act(949)
act(970)
act(973)
finishRoute()
assert.equal(core(),2,'unpaid lab cannot analyse a sample')
// A later lab must not upgrade a field-kit receipt. Revisit the actual
// crystal via the map. Crew alone targets the ship once a core is filed.
assert.deepEqual([money(),g.ore()],[before+1,12])
checkMapReward('FIELD ANALYSIS COMPLETE / 1 CR EARNED')
act(971)
act(938)
act(957)
tick(599)
reload()
assert.equal(count(),4)
tick(1)
reload()
assert.equal(count(),5)
act(949)
act(970)
readout(/FIELD ANALYSIS COMPLETE +\/ +1 CR EARNED/)
checkMapReward('FIELD ANALYSIS COMPLETE / 1 CR EARNED')
act(974)
readout(/SPENT CRYSTAL/)
act(976)
act(975)
finishRoute()
reload()
assert.deepEqual([core(),money(),g.ore()],[2,before+1,2])
retrySpent(/FIELD ANALYSIS COMPLETE +\/ +1 CR EARNED/)
reload(draft)
assert.equal(g.scene.value,50)
act(957)
act(957)
assert.equal(g.ore(),2)
tick(92)
assert.equal(count(),0)
fixture('building')
invalid(256+294,0xffffffff)
invalid(256+298,0)
reload()
tick(507)
assert.equal(count(),4)
const labPending=save()
assert.equal(v().getUint8(plot+294),5,'All five placements are paid')
assert.equal(v().getUint16(plot+296,true),1,'One construction tick remains')
tick(1)
assert.equal(count(),5)
assert.equal(g.ore(),2)
fixture('built')
// The incoming Coast lab must be complete, even if the live lab is ready.
// Site byte 362 records field analysis (2) or laboratory analysis (3).
function withAnalysis(bytes,result){
  const copy=bytes.slice()
  const coast=excursionOffset(copy)+2304+256
  copy[coast+362]=result
  reseal(copy)
  return copy
}
const labReady=save()
assert.equal(load(withAnalysis(labPending,3)),0,'A paid lab cannot analyse before completion')
assert.deepEqual(save(),labReady)
for(const valid of [withAnalysis(labPending,2),withAnalysis(labReady,3)]){
  const reader=fresh()
  assert.equal(importSave(reader,valid),1)
  assert.deepEqual(snapshot(reader),valid)
}
act(949)
act(970)
fixture('yard')
checkMapReward('LAB REWARD 3 CR')
function view(){
  frame()
  // Compare just the 3D horizon and ground. Exclude cockpit and compass.
  return new Uint32Array(g.memory.buffer,65536+640*80*4,640*215).slice()
}
const yard=view()
tick(3,2) // Aim at the power unit
fixture('yard-drive')
let haltedAt
for(let step=0;step<540;step++){
  tick(1,4)
  if(v().getFloat32(ship+144,true)===0)haltedAt??=px()
  if(haltedAt!==undefined){
    assert.equal(px(),haltedAt,'stay stopped at the power unit while Drive is held')
    assert.equal(v().getFloat32(ship+144,true),0)
  }
}
assert.ok(haltedAt>83)
readout(/PATH BLOCKED/)
assert.ok(px()<85,'power unit blocks a straight-line drive')
act(974)
fixture('route')
act(976)
act(975)
finishRoute()
assert.ok(Math.hypot(168-px(),32-py())<7,'guide passed the power unit')
const unmined=view()
act(971)
const marker=view()
assert.ok(marker.reduce((n,p,i)=>n+(p!==unmined[i]),0)>100,'visible change at collection')
reload()
assert.deepEqual([core(),money(),g.ore()],[1,before,2])
checkMapReward('LAB REWARD 3 CR')
act(973)
finishRoute()
assert.equal(money(),before+3)
assert.equal(core(),3)
assert.equal(core(1),0)
reload()
readout(/LAB ANALYSIS COMPLETE +\/ +3 CR EARNED/)
checkMapReward('LAB ANALYSIS COMPLETE / 3 CR EARNED')
act(971)
assert.equal(stage(),3)
act(936)
tick(630)
assert.equal(stage(),2)
fixture('climb')
reentry(fresh,save())
reload()
tick(3600)
assert.equal(stage(),4)
frame()
assert.deepEqual(actionIds(g),[998,937,1181,939])
// Two Tabs from Manual Re-entry reach End Sortie. Enter must leave flight.
for(const key of [12,12,1]){
  g.key(key)
  frame()
}
assert.equal(g.scene.value,17)
assert.equal(stage(),0)
reload()
assert.equal(g.scene.value,1)
g.key(19)
for(const id of [101,930,932])act(id)
tick(4500)
assert.equal(stage(),3)
act(938)
assert.equal(v().getUint8(plot+512+293),0,'separate Cape site')
act(949)
act(970)
departRock(1)
act(973)
finishRoute()
assert.equal(core(1),2)
assert.equal(core(),3)
assert.equal(money(),before+4)
act(971)
act(936)
tick(4200)
act(1181)
act(930)
act(933)
tick(90,64)
assert.equal(v().getUint32(ship+112,true),0)
act(935)
assert.equal(v().getFloat64(ship+48,true),1500)
act(935)
tick(2650)
fixture('revisit')
// Compare the same camera and altitude with and without finished pieces.
// Restore the real site before advancing any clock or packing another save.
const overhead=view()
v().setUint8(plot+295,0)
const emptySky=view()
v().setUint8(plot+295,5)
const visible=overhead.reduce((n,p,i)=>n+(emptySky[i]!==p),0)
assert.ok(visible>100,'outpost visible from the returning ship: '+visible)
assert.deepEqual(view(),overhead)
console.log('Outpost and shadows from above:',visible,'changed pixels')
tick(2100)
assert.equal(stage(),3)
act(938)
assert.equal(count(),5)
assert.equal(g.ore(),2)
assert.equal(core(),3)
assert.equal(core(1),2)
act(949)
act(970)
act(973)
finishRoute()
assert.equal(money(),before+4,'spent on revisit')
act(971)
act(936)
tick(4200)
act(1181)
reload()
const district=()=>new Uint8Array(g.memory.buffer,plot,1024).slice()
const districtBefore=district()
const departureYear=g.year()
g.key(19)
for(const id of [108,285,288])act(id)
tick(241)
assert.equal(g.system_id(),1)
g.key(7)
for(let i=0;i<7500 && v().getUint32(44,true)!==2;i++)g.update(0)
assert.equal(v().getUint32(44,true),2)
reload()
g.key(1)
act(293)
tick(241)
assert.equal(g.system_id(),0)
reload()
g.key(19)
for(const id of [101,930,931])act(id)
tick(4500)
act(970)
assert.deepEqual(district(),districtBefore,'both sites after travel and fresh instance')
assert.equal(g.year(),departureYear+2)
const livedIn=view()
const difference=livedIn.reduce((n,p,i)=>n+(yard[i]!==p),0)
// Slightly different flare and spent crystal, same terrain and outpost.
assert.ok(difference<yard.length*0.01,'revisited surface should match within 1%')
reload()
const viewAgain=view()
assert.ok(livedIn.every((p,i)=>viewAgain[i]===p),'reloaded ground view')
act(974)
readout(/SPENT CRYSTAL/)
reload()
act(976)
act(975)
finishRoute()
fixture('spent')
const spent=view()
reload()
const reloadedSpent=view()
assert.ok(spent.every((p,i)=>reloadedSpent[i]===p),'spent marker persists across fresh reload')
assert.equal(core(),3)
assert.equal(count(),5)
assert.equal(g.ore(),2)
retrySpent(/LAB ANALYSIS COMPLETE +\/ +3 CR EARNED/)
console.log('PASS rover direct drive, guided ticks',guided,'crew, analysis, paid obstacles, Cape and revisit')
reload(entry)
act(936)
tick(4200)
assert.equal(stage(),4)
reload(entry)
tick(6000,64)
assert.equal(stage(),5)
reload()
act(937)
assert.equal(stage(),0)
console.log('PASS campaign entry, divergence, reload, two views, staged construction, orbit, second site, return, abort and rescue')
