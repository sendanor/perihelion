// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Run after landing, system-route and tow-plan --fixtures. No authored
// poses, internal command calls or scratch writes to manufacture an offer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const record=g=>Buffer.from(snapshot(g))
const now=g=>Number(g.timeline_now())
const ids=g=>{g.frame(0);return actionIds(g)}
const folder=process.env.SYSTEM_SAVES||'build/system-views'
function cold(bytes,phone){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  g.touchUI.value=phone
  assert.ok(record(g).equals(bytes),'Continue changed the flight')
  assert.equal(g.scene.value,49)
  return g
}
function act(g,...commands){
  for(const id of commands){
    const hits=ids(g)
    assert.ok(hits.includes(id),'missing '+id+' from '+hits+' at '+now(g))
    g.site_touch(49,id,g.site_epoch.value)
  }
}
function step(g,n){
  const end=now(g)+n
  for(let i=0;i<n;i++)g.update(0)
  assert.equal(now(g),end)
}
function panel(g,expected,...labels){
  assert.deepEqual(ids(g),expected)
  assert.equal(g.helm_domain(),3)
  assert.equal(g.actionFocus.value,0)
  const runs=textRuns(g)
  for(const text of ['MAYDAY  /  FLIGHT PAUSED','JADE  /  RESCUE TUG',...labels])
    assert.ok(runs.includes(text),'missing '+text+' from '+runs)
  // Test corners and labels, not just the centre of each rectangle.
  const bytes=Buffer.from(g.memory.buffer)
  for(const [i,id] of expected.entries()){
    const at=bytes.readUInt32LE(10640+4*i)
    const caption=bytes.toString('utf8',at,bytes.indexOf(0,at))
    assert.ok(caption && runs.includes(caption),'missing label '+id)
    const x=bytes.readUInt32LE(10000+20*i),y=bytes.readUInt32LE(10004+20*i)
    const w=bytes.readUInt32LE(10008+20*i),h=bytes.readUInt32LE(10012+20*i)
    assert.ok(w>=caption.length*6+8 && x+w<=640 && y+h<=360)
    for(const column of [x,x+w-1])for(const row of [y,y+h-1])
      assert.equal(g.action_at(column,row),id)
  }
}
// Do not display a powered control while the tow owns the helm.
// Desktop omits the disabled time button. Touch keeps its disabled slot.
function bar(g,request=false){
  const hits=ids(g)
  assert.deepEqual(hits.filter(id=>id!==1180),request?[1240,936,1214,939]:[1240,936,939])
  assert.equal(g.action_at(176,328),936)
  assert.equal(g.action_at(517,349),0)
  assert.equal(g.action_at(518,349),939)
  assert.equal(g.action_at(340,328),request?1214:0)
  if(g.touchUI.value)assert.ok(hits.includes(1180))
}
function paused(g){
  const bytes=record(g),commands=ids(g)
  for(const key of [7,10,24])g.key(key)
  g.update(255)
  assert.equal(g.scene.value,49)
  assert.deepEqual(ids(g),commands)
  assert.ok(record(g).equals(bytes),'helm or time leaked through a decision')
}
function value(g,label,expected){
  const rows=textRuns(g),i=rows.indexOf(label)
  assert.ok(i>=0,label)
  assert.equal(rows[i+1],String(expected),label)
}

// A carried v6 orbit has no authority for a system call. An actual v10
// hold must first be released. The adjacent landing radio remains distinct.
for(const phone of [0,1]){
  const old=cold(readFileSync('build/land-reentry.sav'),phone)
  act(old,998)
  assert.ok(!ids(old).includes(1240))
  const g=cold(readFileSync(folder+'/hold.sav'),phone)
  assert.ok(!ids(g).includes(1240))
  act(g,998)
  assert.ok(ids(g).includes(1240))
  assert.equal(g.action_at(518,295),1240)
  assert.equal(g.action_at(518,300),1131)
  const before=record(g)
  act(g,1240)
  panel(g,[1247,1241,1248,1249],'CALL FOR HELP ONLY. NO ORDER OR CHARGE.',
    'SEND YOUR POSITION, VELOCITY AND CONDITION. CARGO STAYS PRIVATE.',
    'OTHER SHIPS, INCLUDING HOSTILES, MAY HEAR YOU.')
  assert.equal(g.action_at(518,274),0,'opening the panel cannot also send a call')
  paused(g)
  g.key(1)
  assert.ok(ids(g).includes(1240))
  assert.ok(record(g).equals(before),'closing sent a call')
  act(g,1240)
  ids(g)
  g.key(12)
  assert.equal(g.actionFocus.value,1)
  g.key(1)
  bar(g)
  act(g,1240)
  panel(g,[1247,1243],'OPEN CHANNEL','END CALL')
  value(g,'REPLY ETA SEC',2)
  act(g,1243)
  assert.ok(record(g).equals(before),'ending a pending broadcast changed flight')
  for(const name of ['call','match']){
    const guided=cold(readFileSync(folder+'/'+name+'.sav'),phone)
    assert.ok(!ids(guided).includes(1240))
  }
}
console.log('PASS Mayday eligibility, radio separation, keyboard and paused open call')

function quotation(name,phone,station,command,meet,end){
  const g=cold(readFileSync('build/tow-'+name+'.sav'),phone)
  const start=now(g)
  act(g,1240)
  const original=g.site_epoch.value
  act(g,command)
  step(g,89)
  act(g,1240)
  panel(g,[1247,1243],station)
  value(g,'REPLY ETA SEC',1)
  act(g,1247)
  step(g,1)
  const decision=record(g)
  assert.equal(decision.readUInt32LE(28),10)
  let batches=0
  while(ids(g).length===1 && actionIds(g)[0]===1243){
    if(!batches)panel(g,[1243],'CHECKING A SAFE INTERCEPT FOR JADE...','END CALL')
    assert.ok(++batches<=8192,'no final answer')
    g.update(0)
  }
  assert.equal(now(g),start+90)
  panel(g,[1247,1243,1242],'TOW OFFER','ACCEPT TOW')
  value(g,'TOW TO',station)
  value(g,'REPLY FROM',station)
  value(g,'PRICE CR',0)
  value(g,'TUG ETA SEC',Math.ceil(meet/60))
  value(g,'PORT ETA SEC',Math.ceil(end/60))
  g.site_touch(49,1242,original)
  paused(g)
  assert.ok(record(g).equals(decision),'stale press dispatched the tug')
  console.log('PASS',station,'offer',meet,end,'solver updates',batches)
  return g
}
const far=quotation('far',1,'HAVEN',1249,273530,598496)
const before=record(far)
act(far,1247)
assert.ok(ids(far).includes(1240) && record(far).equals(before))
const near=quotation('near',0,'KESTREL MILL',1248,900,1980)
act(near,1242)
bar(near)
act(near,1240)
panel(near,[1247,1243],'JADE INBOUND')
act(near,1247)
step(near,900)
const dock=cold(record(near),1)
panel(dock,[1243,1244],'JADE ALONGSIDE')
paused(dock)
act(dock,1244)
bar(dock,true)
act(dock,1240)
panel(dock,[1247,1243,1245],'REQUEST DOCKING CLEARANCE')
value(dock,'PORT ETA SEC',18)
act(dock,1245)
bar(dock)
step(dock,90)
bar(dock)
act(dock,1240)
panel(dock,[1247,1243],'CLEARED FOR DOCKING')
value(dock,'PERMIT LEFT SEC',120)
value(dock,'PORT ETA SEC',17)
assert.ok(!textRuns(dock).some(line=>line.includes('EXPIRES BY ARRIVAL')))
act(dock,1247)
step(dock,990)
const latch=cold(record(dock),0)
panel(latch,[1243,1246],'LATCH AT PORT')
paused(latch)
act(latch,1246)
assert.equal(latch.scene.value,1)
assert.equal(now(latch),680365)
console.log('PASS Jade waits at link and latch, independent clearance and cold resume')

// Reuse the already flown Haven approach, when provided. The two
// neighbouring requests display the same seconds after the reply, but
// only the later one covers arrival. Neither one docks the ship.
{
  const terminal=readFileSync(process.env.TOW_TERMINAL||'build/tow-terminal.sav')
  for(const wait of [0,3510,3511]){
    const g=cold(terminal,Number(wait===0))
    assert.equal(now(g),903123)
    step(g,wait)
    bar(g,true)
    act(g,1240)
    panel(g,[1247,1243,1245],'REQUEST DOCKING CLEARANCE')
    value(g,'PORT ETA SEC',Math.ceil((10800-wait)/60))
    act(g,1245)
    step(g,90)
    bar(g)
    const expires=wait<=3510
    assert.equal(textRuns(g).some(line=>/EXPIRES BY ARRIVAL|RENEW ON EXPIRY/.test(line)),expires)
    act(g,1240)
    panel(g,[1247,1243],'CLEARED FOR DOCKING')
    value(g,'PERMIT LEFT SEC',120)
    value(g,'PORT ETA SEC',wait?120:179)
    assert.equal(textRuns(g).some(line=>line.includes('EXPIRES BY ARRIVAL')),expires)
    if(wait===0){
      act(g,1247)
      step(g,7199)
      bar(g)
      step(g,1)
      bar(g,true)
      act(g,1240)
      panel(g,[1247,1243,1245],'CLEARANCE EXPIRED. REQUEST AGAIN.')
      value(g,'PORT ETA SEC',59)
      act(g,1245)
      step(g,90)
      act(g,1240)
      panel(g,[1247,1243],'CLEARED FOR DOCKING','RESUME FLIGHT TO REACH THE DOCK.')
      value(g,'PORT ETA SEC',57)
    }
  }
  console.log('PASS Haven tow expiry at and one tick beyond arrival, with independent renewal')
}
