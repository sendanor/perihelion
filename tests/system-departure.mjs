// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Actual first deliveries, departure decisions and the manual terminal exit.
// The lunar flight and the returning capture are covered in system-route.mjs.
import assert from 'node:assert/strict'
import {settleAtOrigin} from './berth-turn.mjs'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const saved=g=>Buffer.from(snapshot(g))
const memory=g=>Buffer.from(g.memory.buffer)
const u=(g,i)=>memory(g).readUInt32LE(i)
const reserve=g=>memory(g).readDoubleLE(7102400)
const stage=g=>u(g,7102424)
const flight=g=>u(g,7102428)
const now=g=>Number(g.timeline_now())
const ledger=g=>[40,52,56,60].map(i=>u(g,i))
const unsafe=/NO SAFE ARC \/ CHANGE DEPARTURE TIME/
function cold(bytes){
  const g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(saved(g),bytes,'Continue changed the flight')
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    const hits=actionIds(g)
    assert.ok(hits.includes(id),'missing '+id+' from '+hits+' at '+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function message(g){
  g.hd.value=1
  g.frame(0)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function tick(g,n,mask=0){
  for(let i=0;i<n;i++)g.update(mask)
}
function lane(g,port){
  const start=now(g)
  g.key(7)
  g=cold(saved(g))
  let n=0
  while((u(g,44)&1)&&n<20000){
    g.update(0)
    if(n++%300===0)g=cold(saved(g))
  }
  assert.ok(n>0)
  assert.deepEqual([u(g,44),now(g)],[port,start+n])
  return cold(saved(g))
}
function released(g,e,assisted){
  assert.deepEqual([g.scene.value,stage(g),flight(g),now(g),g.wx_minutes()],[49,10,0,e,0])
  assert.deepEqual([reserve(g),memory(g)[5451345],memory(g)[5451347]],[800,assisted,0])
  return cold(saved(g))
}
function refused(g,base,e){
  assert.deepEqual([g.scene.value,stage(g),u(g,44),now(g)],[48,0,2,e])
  assert.match(message(g),unsafe)
  assert.deepEqual(saved(g),base,'unsafe departure changed the career')
}
function wait(g,base,e,minutes){
  act(g,1182)
  assert.deepEqual([g.wx_minutes(),now(g)],[minutes,e])
  assert.doesNotMatch(message(g),unsafe)
  assert.deepEqual(saved(g),base,'preview charged the wait')
}

for(const id of [50,51]){
  let g=fresh()
  g.boot(0)
  g.timeline_seed(456n)
  act(g,2,id,15,15)
  assert.equal(now(g),0)
  assert.deepEqual(ledger(g),[2,5,0,0])
  g=lane(g,2)
  act(g,15)
  assert.deepEqual(ledger(g),[3,0,5,0])
  const arrival=now(g)
  tick(g,180)
  g=cold(saved(g))
  assert.equal(now(g),arrival+180)
  assert.equal(u(g,2604),id-50)
  assert.deepEqual(ledger(g),[4,0,0,5])

  // Branch from the actual first delivery. Neither branch gets an edited pose.
  const c=cold(saved(g))
  act(c,99)
  const base=saved(c),e=now(c),pin=id===50?931:932
  act(c,101,930)
  let d=0
  for(;d<4;d++){
    if(d)wait(c,base,e,d*10)
    act(c,pin)
    if(stage(c))break
    refused(c,base,e)
  }
  assert.equal(stage(c),10,'no departure in four windows for '+id)
  assert.equal(memory(c)[5451344],pin===931?2:4)
  released(c,e+d*36000,1)

  act(g,15,53,84)
  g=lane(g,0)
  assert.deepEqual(ledger(g),[4,0,0,5])
  assert.equal(u(g,2604),id-50)
  console.log('PASS first delivery and return',id,arrival,now(g),'departure',pin,now(c))
}

// Establish the same lawful Mill witness as system-route.mjs. Its legacy
// predecessor must remain independently loadable without a dated origin.
function mill(){
  const g=cold(readFileSync('build/air-port-3.sav'))
  act(g,1120,1121,1121,1124,1126)
  g.key(7)
  settleAtOrigin(g,2,4551)
  assert.equal(g.sync_ready(),1)
  g.request()
  g.suspend()
  g.request()
  g.storage(1)
  const original=saved(g)
  act(g,1210,1212)
  assert.equal(g.request(),6)
  assert.equal(g.timeline_prepare(456n),original.length+36)
  g.timeline_commit(456n)
  assert.deepEqual([now(g),u(g,0),u(g,44)],[0,4680,2])
  const legacy=cold(original)
  assert.deepEqual([legacy.timeline_active(),now(legacy),legacy.sync_ready()],[0,-1,0])
  return saved(g)
}
const initial=mill()
for(const pin of [931,932]){
  const g=cold(initial)
  act(g,99)
  const base=saved(g)
  act(g,101,930,pin)
  refused(g,base,0)
  if(pin===932){
    wait(g,base,0,10)
    wait(g,base,0,20)
    act(g,pin)
    const launched=released(g,72000,1)
    assert.equal(memory(launched)[5451344],4)
    assert.equal(now(launched),72000)
  }
}
console.log('PASS Mill rejects both immediate arcs and opens Cape after 20 minutes')

const g=cold(initial)
act(g,99,101,930,933)
const hand=released(g,0,0)
tick(hand,1039,64)
assert.deepEqual([stage(hand),now(hand),flight(hand)],[10,1039,1039])
const before=saved(hand),resumed=cold(before),coast=cold(before)
hand.update(64)
resumed.update(64)
coast.update(0)
assert.deepEqual(saved(resumed),saved(hand),'manual exit diverged after Continue')
assert.deepEqual([stage(hand),now(hand),flight(hand),memory(hand)[5451345]],[11,1040,1040,0])
assert.ok(reserve(hand)<reserve(coast)&&reserve(coast)<800,'reverse thrust must spend reserve')
cold(saved(hand))
console.log('PASS manual reverse leaves the terminal on tick 1040, including cold restart')
