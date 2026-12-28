// MAP02 / AT03. Run tests/veil.mjs --wisp and tests/customs.mjs --fixtures first.
// WISP_CONTROL can name a pre-Wisp Wasm to exercise the old reader too.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {editSurface} from './save-envelope.mjs'
import {flight,stage,tick,automatic} from './lander-state.mjs'
import {chartPin} from './chart-pin.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const old=process.env.WISP_CONTROL && new WebAssembly.Module(readFileSync(process.env.WISP_CONTROL))
const fresh=(module=code)=>new WebAssembly.Instance(module).exports
const read=name=>new Uint8Array(readFileSync('build/'+name+'.sav'))
const sector=read('wisp-orbit')
let g
const at=p=>new DataView(g.memory.buffer).getUint32(p,true)
const height=()=>Math.hypot(...flight(g).slice(0,3))-10000
const records=()=>new Uint8Array(g.memory.buffer,7102304+208,1280-208).slice()
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/wisp-'+name+'.sav',snapshot(g))
}
function reload(bytes=snapshot(g)){
  g=fresh()
  continueSave(g,bytes,'Wisp import')
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function frame(){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).map(s=>s.trim()).join(' ')
}
function act(...ids){
  for(const id of ids){
    const caption=frame(),i=actionIds(g).indexOf(id)
    assert.ok(i>=0,'missing '+id+' scene '+g.scene.value+' '+actionIds(g)+' '+caption)
    const p=10000+20*i,x=at(p)+3,y=at(p+4)+3
    g.pointer(x,y,1)
    g.pointer(x,y,2)
  }
}
function key(id){frame();g.key(id)}
function until(done,limit=15000){
  for(let i=0;i<limit&&!done();i++)g.update(0)
  assert.ok(done(),frame())
}
// MAP02. One 60 Hz tick separates clearing the ice from touching it
// during a climb. The same late descent can still land under manual control.
function missedApproach(lastSafe){
  const flare=snapshot(g),pin=flight(g).slice(6,9),sites=records()
  const history=()=>[g.system_id(),at(7102304+184),g.funds(),at(7103952),g.tower_strikes()]
  const before=history()
  until(()=>tick(g)===lastSafe,127)
  const early=snapshot(g)
  g.update(0)
  const late=snapshot(g)
  for(const [start,outcome,cue] of [
    [early,4,/ORBIT HELD/],[late,5,/RESCUE TUG STANDING BY/],[late,3,/LANDED/]
  ]){
    const manual=outcome===3,id=manual?934:936
    let first
    for(const touch of [0,1]){
      reload(start)
      const state=flight(g),time=tick(g)
      assert.deepEqual([stage(g),automatic(g)],[1,1])
      assert(height()>0 && height()<0.5,'airborne despite a zero metre gauge')
      g.touchUI.value=touch
      frame()
      assert(actionIds(g).includes(id))
      if(touch)g.site_touch(49,id,g.site_epoch.value)
      else if(manual)g.key(7) // F
      else {g.key(12);key(1)} // Tab, Enter
      assert.deepEqual([stage(g),automatic(g),tick(g)],[manual?1:2,0,time])
      assert.deepEqual(flight(g),state,'airborne command moved the ship or changed its reserve')
      g.update(manual?128:0) // One tick of lift on the manual final.
      assert.equal(tick(g),time+1)
      if(manual)assert(Math.abs(state[12]-flight(g)[12]-8/60)<1e-9,'lift debit in m/s')
      if(touch)assert.deepEqual(snapshot(g),first,'keyboard and touch diverged')
      else first=snapshot(g)
    }
    // Both inputs produced the same save. Resume that flight once.
    reload(first)
    until(()=>stage(g)>2,3100)
    assert.equal(stage(g),outcome,'Wisp final at '+(start===early?lastSafe:lastSafe+1))
    reload()
    assert.deepEqual(flight(g).slice(6,9),pin)
    assert.deepEqual(history(),before)
    assert.deepEqual(records(),sites)
    assert.match(frame(),cue)
    assert.equal(actionIds(g).includes(970),manual,'only the landed pilot can drive')
    // Even soft contact ends an aborted climb. Only a descent can park.
    assert.equal(at(7102304+116),outcome===4?0:1)
    if(outcome===4)assert(Math.abs(height()-2000)<0.01)
    if(manual){
      const xyz=flight(g).slice(0,3)
      assert(Math.hypot(...pin.map((v,i)=>v-xyz[i]))<0.1,'manual touchdown within 10 cm')
    }
  }
  reload(flare)
}
function orbitLog(){
  if(g.scene.value===1)key(1)
  assert.equal(g.scene.value,23)
  assert.equal(g.system_id(),3)
  assert.match(frame(),/WISP ICE \/ NO PERMIT NEEDED/)
}
function exempt(){
  assert.equal(g.scene.value,49)
  assert.equal(g.system_id(),3)
  assert.equal(g.wx_intensity(),0)
  assert.deepEqual([g.tower_target(),g.tower_below(),g.tower_permit(),g.tower_wait(),
    g.tower_breach(),g.wing_zone()],[0,0,0,0,0,0])
  const state=snapshot(g)
  frame()
  const forbidden=[1131,1205,938,980,1006]
  if(stage(g)!==3)forbidden.push(970)
  else assert(actionIds(g).includes(970))
  if(stage(g)===1)forbidden.push(935)
  if(stage(g)===4)assert(actionIds(g).includes(937))
  for(const id of forbidden){
    assert(!actionIds(g).includes(id))
    g.touch_action(49,id)
    // Inject only a stale menu entry. The command itself must still
    // refuse even with a valid hit and the matching scene number.
    const action=new DataView(g.memory.buffer,10016,4),prior=action.getUint32(0,true)
    action.setUint32(0,id,true)
    g.touch_action(49,id)
    action.setUint32(0,prior,true)
    assert.equal(g.scene.value,49,'blocked '+id)
    assert.deepEqual(snapshot(g),state,'stale '+id)
  }
  g.key(24) // L cannot open Kestrel's tower
  assert.equal(g.scene.value,49)
  assert.deepEqual(snapshot(g),state)
}
function malformed(){
  const state=snapshot(g)
  // Home tag, altered pole, invalid stage, ghost clearance, reply and pursuit.
  for(const [offset,value] of [[2304+184,65537],[2304+48,1],[2304+56,1],[2304+64,1],
                            [2304+120,6],[4024,3],[4028,1],[4044,1]]){
    assert.equal(importSave(g,editSurface(state,[[offset,value]])),0,'accepted '+offset)
    assert.deepEqual(snapshot(g),state)
  }
}
function returnToBerth(expectedOrbit){
  act(936)
  assert.equal(stage(g),2)
  g.update(0)
  reload()
  exempt()
  until(()=>stage(g)!==2)
  assert.equal(stage(g),4)
  if(expectedOrbit)assert.equal(tick(g),expectedOrbit)
  reload()
  exempt()
  assert(actionIds(g).includes(937))
  act(1181)
  orbitLog()
  reload()
  orbitLog()
}
function ferry(){
  act(293)
  until(()=>g.system_id()===0,241)
  assert.equal(g.scene.value,23)
  frame()
  assert(!actionIds(g).includes(299)&&!actionIds(g).includes(625))
  reload()
}
assert.equal(sector[28],5)
for(const [id,pole,y] of [[299,'south',-10000],[625,'north',10000]]){
  reload(sector)
  orbitLog()
  if(id===625){
    g.touchUI.value=1
    frame()
    const slot=actionIds(g).indexOf(id)
    assert.ok(slot>=0)
    const label=at(10640+4*slot)
    assert.equal(new TextDecoder().decode(new Uint8Array(g.memory.buffer,label,31)),
      'LAND NORTH ICE\nNO PERMIT NEEDED')
    g.touch_action(23,id)
    g.touchUI.value=0
  }else act(id)
  assert.equal(stage(g),1)
  assert.equal(automatic(g),1)
  assert.deepEqual(Array.from(flight(g).slice(6,9)),[0,y,0])
  assert.match(frame(),new RegExp('WISP '+pole.toUpperCase()+' ICE'))
  assert(!actionIds(g).includes(935))
  exempt()
  malformed()
  const departure=snapshot(g)
  if(old){
    const previous=fresh(old)
    continueSave(previous,sector)
    assert.equal(importSave(previous,departure),0)
    assert.deepEqual(snapshot(previous),sector)
  }
  // Manual takeover, pause and explicit resumption of guidance.
  until(()=>tick(g)===6400)
  g.update(1)
  assert.equal(automatic(g),0)
  reload()
  key(7)
  assert.equal(automatic(g),1)
  act(939)
  const pause=snapshot(g)
  for(let i=0;i<12;i++)g.update(0)
  assert.deepEqual(snapshot(g),pause)
  reload(departure)
  until(()=>tick(g)===11371)
  assert(height()>6 && height()<8)
  fixture(pole+'-flare')
  const flare=snapshot(g)
  until(()=>stage(g)!==1)
  const parked=snapshot(g)
  assert.equal(stage(g),3)
  assert.equal(tick(g),11498)
  assert.ok(Math.abs(flight(g)[1]-y)<0.001)
  assert.match(frame(),/LANDED.*LIFT OFF/)
  assert.doesNotMatch(frame(),/BUILD|CRYSTAL|SITE WORKS|CITATION/)
  fixture(pole)
  reload(flare)
  missedApproach(11498-6)
  until(()=>stage(g)!==1)
  assert.deepEqual(snapshot(g),parked)
  exempt()
  reload()
  exempt()
  const ground=records()
  act(998)
  reload()
  act(935)
  assert.equal(stage(g),3)
  returnToBerth()
  assert.deepEqual(records(),ground)
  if(old){
    const previous=fresh(old)
    continueSave(previous,snapshot(g))
    assert.deepEqual(snapshot(previous),snapshot(g))
  }
  ferry()

  // Unpowered fall from seven metres is unsafe despite the exemption.
  reload(flare)
  act(934)
  reload()
  until(()=>stage(g)!==1)
  assert.equal(stage(g),5)
  reload()
  exempt()
  act(937)
  orbitLog()
  assert.equal(g.tower_strikes(),0)
  console.log('PASS Wisp',pole,'guided contact 11498, manual takeover, orbit, ferry and tug')
}

// A real customs warrant, separate landing citation and a saved home
// point almost exactly coincident with the southern pin on Wisp.
reload(read('customs-wanted-1'))
key(19)
act(101,930,1200)
key(28);key(28);key(8)
act(1201)
until(()=>tick(g)===11480)
act(1131,1136,1137)
until(()=>stage(g)!==1)
assert.equal(g.tower_breach(),3)
act(1205,936)
until(()=>stage(g)===4)
act(1181)
key(2)
act(108,282,289)
until(()=>g.system_id()===3,241)
key(7)
until(()=>at(44)===2)
orbitLog()
fixture('wanted')
const wanted=snapshot(g)
const funds=g.funds(),home=records()
assert.equal(at(7103952),1)
assert.equal(g.tower_strikes(),1)
act(299)
until(()=>height()<0.2)
act(934)
reload()
assert.equal(automatic(g),0)
until(()=>stage(g)!==1)
assert.equal(stage(g),3)
exempt()
assert.equal(g.funds(),funds)
assert.equal(at(7103952),1)
assert.equal(g.tower_strikes(),1)
assert.deepEqual(records(),home)
returnToBerth()
assert.deepEqual(records(),home)
ferry()
assert.equal(g.tower_strikes(),1)
assert.equal(at(7103952),1)
assert.deepEqual(records(),home)
key(19)
act(101,930,1200)
assert.match(frame(),/SURVEY A/)
console.log('PASS Wisp manual landing with a home warrant, citation and Survey A preserved')

// WISP_POLES is the previous reader which already knows the two fixed pins.
const polar=process.env.WISP_POLES && new WebAssembly.Module(readFileSync(process.env.WISP_POLES))
const marker=()=>at(7102304+184)
function chart(start){
  reload(start)
  orbitLog()
  act(626)
  assert.equal(g.scene.value,48)
  assert.match(frame(),/FREE PIN.*WISP ICE \/ NO PERMIT NEEDED/)
  assert.doesNotMatch(frame(),/BEACONS|REQUEST|SURVEY [AB]|PLANETARY|DELAY/)
  assert.deepEqual(actionIds(g),[1200,1204,1201,1202])
  key(10)
  assert.equal(g.wx_minutes(),0)
  assert.deepEqual(snapshot(g),start)
}
function tap(x,y){
  frame()
  g.pointer(x,y,1)
  g.pointer(x,y,2)
  return frame()
}
for(const pole of [299,625]){
  chart(sector)
  tap(115,116)
  if(pole===299)key(2)
  else act(1204)
  orbitLog()
  assert.deepEqual(snapshot(g),sector)
  act(pole)
  assert.equal(marker(),65539)
  if(polar){
    const reader=fresh(polar)
    continueSave(reader,snapshot(g))
    assert.deepEqual(snapshot(reader),snapshot(g))
    reader.update(0)
    reload(snapshot(reader))
  }
}

for(const [x,y,turns,wait,contact,orbital] of [[115,116,0,0,3410,6390],[175,180,4,20400,23885,26865]]){
  chart(wanted)
  const prior=frame()
  assert.equal(tap(40,70),prior,'miss beyond the limb')
  for(let i=0;i<turns;i++)key(27)
  const report=tap(x,y)
  assert.match(report,/LAND OK .*AUTO LIFT .*FUEL OK.*ESTIMATE FOR LIFT AT TOUCHDOWN/)
  assert.match(report,new RegExp('WISP ICE / NO PERMIT NEEDED COAST SEC '+wait/60+' DESCENT SEC '+Math.ceil((contact-wait)/60)))
  assert.deepEqual(snapshot(g),wanted)
  const pin=chartPin(g)
  // Four turns reverse X and Z. Y is north on both sides of the globe.
  const side=turns?-1:1,scale=87/(12500-side*pin[2])
  assert(Math.hypot(154+side*pin[0]*scale-x,170-pin[1]*scale-y)<0.001)
  act(1201)
  assert.deepEqual(flight(g).slice(6,9),pin,'launch changed the Wisp pin')
  assert.equal(marker(),131075)
  exempt()
  assert.equal(g.pass_left(),wait)
  const drop=snapshot(g)
  assert.ok(Math.abs(Math.hypot(...pin)-10000)<1e-6)
  assert.ok(turns?pin[1]<0&&pin[2]<0:pin[1]>0&&pin[2]>0)
  if(polar){
    const reader=fresh(polar)
    continueSave(reader,wanted)
    assert.equal(importSave(reader,drop),0)
    assert.deepEqual(snapshot(reader),wanted)
  }
  for(const [offset,value] of [[2304+184,65537],[2304+184,65539],[2304+184,131073],
          [2304+52,0x7ff80000],[2304+60,0],[2304+120,6],[4024,3],[4040,1]]){
    assert.equal(importSave(g,editSurface(drop,[[offset,value]])),0,'accepted '+offset)
    assert.deepEqual(snapshot(g),drop)
  }
  until(()=>stage(g)!==1,26000)
  const landed=snapshot(g)
  fixture(turns?'far':'near')
  assert.equal(stage(g),3)
  assert.equal(tick(g),contact)
  assert.deepEqual(flight(g).slice(6,9),pin,'touchdown replaced the Wisp pin')
  assert.ok(Math.hypot(...pin.map((v,i)=>v-flight(g)[i]))<0.02)
  assert.match(frame(),/WISP FREE PIN.*LANDED.*AUTO LIFT .*FUEL OK/)
  assert.doesNotMatch(frame(),/SURVEY [AB]|CITATION/)
  assert.ok(actionIds(g).includes(970))
  assert.deepEqual(records(),home)
  reload(drop)
  if(wait){
    until(()=>g.pass_left()===1,wait)
    reload()
    assert.deepEqual(flight(g).slice(6,9),pin,'last coast tick')
    g.update(0)
    assert.equal(automatic(g),1)
    reload()
    assert.deepEqual(flight(g).slice(6,9),pin,'first guided tick')
  }
  until(()=>tick(g)===contact-127)
  fixture(turns?'far-flare':'near-flare')
  reload()
  missedApproach(contact-7)
  until(()=>stage(g)!==1)
  assert.deepEqual(snapshot(g),landed)
  exempt()
  reload()
  returnToBerth(orbital)
  assert.deepEqual(records(),home)
  if(polar){
    const reader=fresh(polar)
    continueSave(reader,snapshot(g))
    assert.deepEqual(snapshot(reader),snapshot(g))
  }
  console.log('PASS Wisp pin',x,y,'wait',wait,'contact',contact)
}

console.log('PASS Wisp near, far and both poles: last abort, next-tick tug and manual landing by keys and touch')
chart(sector)
const manualPin=chartPin(g)
act(1202)
assert.deepEqual(flight(g).slice(6,9),manualPin)
assert.equal(automatic(g),0)
assert.equal(marker(),131075)
reload()
exempt()
act(936)
until(()=>stage(g)!==2)
assert.equal(stage(g),4)
act(1181)
orbitLog()
console.log('PASS manual Wisp departure, abort and both fixed routes after chart cancellation')

// Looking down either X axis also exposes the XZ projection edge-on.
// Keep the two 90-degree equatorial views for surface-profile --wisp.
for(const [turns,sign,contact] of [[2,-1,33560],[6,1,13509]]){
  chart(sector)
  for(let i=0;i<turns;i++)key(27)
  key(8)
  act(1201)
  assert.equal(flight(g)[6],sign*10000)
  until(()=>stage(g)!==1,contact)
  assert.equal(stage(g),3)
  assert.equal(tick(g),contact)
  fixture(sign<0?'minus-x':'plus-x')
  reload()
  exempt()
}
console.log('PASS Wisp equatorial contact and cold restore on both X faces')
