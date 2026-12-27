// AT00 and LS02. One dated pilot, real flight controls and receipts.
// Both branches start from the same first delivery. No memory edits.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const mem=g=>new DataView(g.memory.buffer)
const word=(g,p)=>mem(g).getUint32(p,true)
const pose=g=>[64,72,148,80,88,156].map(p=>mem(g).getFloat64(p,true))
function cold(bytes){
  const g=fresh()
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
  return g
}
function frame(g){
  const b=snapshot(g)
  g.frame(15)
  assert.deepEqual(snapshot(g),b)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(g,...ids){
  for(const id of ids){
    const text=frame(g)
    assert.ok(actionIds(g).includes(id),id+' missing in '+text)
    g.touch_action(g.scene.value,id)
  }
}
function fly(g,n,mask=0){for(let i=0;i<n;i++)g.update(mask)}
const pilot=fresh()
pilot.boot(0)
pilot.timeline_seed(4n)
for(let i=0;i<4;i++){pilot.frame(0);pilot.key(1)}
const cargo=snapshot(pilot)
pilot.key(22)
frame(pilot)
assert.ok(!actionIds(pilot).includes(1121))
pilot.touch_action(1,1121)
assert.deepEqual(snapshot(pilot),cargo)
assert.deepEqual([pilot.course_port(),word(pilot,52)],[1,5])
pilot.key(7)
for(let i=0;i<8000&&word(pilot,44)!==2;i++)pilot.update(0)
assert.equal(word(pilot,44),2)
pilot.key(1)
fly(pilot,180)
const mill=snapshot(pilot)

// Coast with the release velocity until the displayed whole speeds differ.
const ship=cold(mill)
act(ship,1120,1121,1121)
fly(ship,22168-word(ship,0))
act(ship,1124,1126)
fly(ship,90)
assert.equal(ship.timeline_now(),22258n)
for(const auto of [0,2]){
  if(auto)ship.key(7)
  const granted=snapshot(ship)
  for(const touch of [0,1]){
    const g=cold(granted)
    g.touchUI.value=touch
    const motion=()=>[g.timeline_now(),...pose(g),word(g,48),word(g,52),word(g,100)]
    const before=motion()
    assert.equal(word(g,48),auto)
    for(const i of [0,1,2]){
      if(i){
        if(touch)act(g,1121)
        else g.key(22)
      }
      const text=frame(g),haven=i===1
      assert.equal(g.course_port(),haven?3:1)
      assert.equal(g.berth_status(),i?0:2)
      assert.deepEqual(motion(),before)
      const [x,,,vx]=pose(g)
      assert.equal(g.range(),Math.abs(x-(haven?0:g.lane_span())))
      assert.equal(g.speed(),Math.abs(vx-(haven?0:g.lane_port_vx(1))))
      assert.match(text,haven?/HAVEN \/ 180 .*HAVEN STATION TARGET .*RANGE M 5765 REL M\/S 0 BRAKE MARGIN 5753/:
        /KESTREL \/ 0 .*KESTREL MILL TARGET .*RANGE M 261 REL M\/S 1 BRAKE MARGIN 248/)
      if(!touch)assert.match(text,i?/RADIO L \/ NO PERMIT/:/RADIO L \/ CLEARED/)
    }
    const back=cold(snapshot(g))
    assert.equal(back.berth_status(),0)
    act(back,1124)
    assert.match(frame(back),/DIRECT \/ KESTREL MILL .*PERMIT \/ NONE/)
  }
}
console.log('PASS dated Mill to Haven and back, HUD and permit, keyboard and touch, guided and manual')

// Sign the science team, then turn into the moving back wall.
// Read the v8 deficit inside the 36-byte ordinary lane timeline footer.
function debt(g){
  const b=snapshot(g)
  assert.equal(b[28],10)
  assert.equal(b.at(-8),8)
  return new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(b.length-36-12,true)
}
const account=g=>[g.funds(),word(g,7333848),word(g,7103836),word(g,7103592)]
const crew=cold(mill)
act(crew,99,108,291,330,100,100,100,1120)
assert.equal(crew.life_crew(),3)
fly(crew,120,2)
fly(crew,12)
fly(crew,417,4)
assert.equal(crew.timeline_now(),5101n)
assert.equal(debt(crew),3)
fly(crew,3311)
for(const [left,forecast] of [[181,/BEFORE SUITS/],[180,/LAST BREATH/],[179,/SUITS FIRST/]]){
  const g=cold(snapshot(crew))
  act(g,1139,1141,1141)
  const sent=frame(g)
  assert.match(sent,/FINCH .*COAST ETA SEC 2 .*AIR RESERVE SEC 5 CREW 3/)
  assert.match(sent,forecast)
  act(g,1142)
  fly(g,106)
  assert.equal(g.aid_stage(),2)
  g.update(0)
  assert.equal(g.aid_stage(),3)
  assert.equal(debt(g),10800-3*left)
  act(g,1139)
  const quote=frame(g)
  assert.match(quote,/1 KIT \/ 1 CR \/ 3 SEC .*PILOT APPROVAL REQUIRED/)
  assert.match(quote,forecast)
  act(g,1144)
  g.touch_action(66,1144)
  fly(g,179)
  const pending=snapshot(g),cancel=cold(pending),finish=cold(pending)
  assert.equal(finish.aid_stage(),4)
  assert.equal(finish.life_fault(),left===179?4:2)
  assert.equal(debt(finish),10800-3*(left-179))
  assert.deepEqual(account(finish),[1,0,0,1])
  act(cancel,1139,1143)
  cancel.update(0)
  assert.equal(cancel.aid_stage(),0)
  assert.equal(cancel.life_fault(),left===181?2:4)
  assert.deepEqual(account(cold(snapshot(cancel))),[1,0,0,1])
  finish.update(0)
  assert.equal(finish.aid_stage(),5)
  assert.equal(finish.life_fault(),0)
  assert.equal(debt(finish),10800-3*(left-179)-1)
  assert.deepEqual(account(finish),[0,1,1,0])
  const paid=cold(snapshot(finish))
  paid.touch_action(66,1144)
  fly(paid,60)
  assert.deepEqual(account(paid),[0,1,1,0])
  crew.update(0)
}
console.log('PASS three crew, 181/180/179 ticks left, cancel at 179 or charge one kit and credit once')
