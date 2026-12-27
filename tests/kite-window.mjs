// Probe the actual moving relay once per tick, then compare the channel's
// suggested wait with the first 61-tick connected interval at whole seconds.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const seed=fresh()
continueSave(seed,readFileSync('build/mayday.sav'))
const view=new DataView(seed.memory.buffer)
view.setFloat64(64,5600,true)
view.setFloat64(72,1200,true)
const initial=snapshot(seed)
function flight(b){
  const g=fresh()
  continueSave(g,b)
  g.hd.value=1
  assert.deepEqual(snapshot(g),b)
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(15)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
}
function mist(g){
  act(g,1139,1141)
  g.frame(15)
  assert.equal(g.aid_ship(),2)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
const reference=flight(initial),links=[]
mist(reference)
act(reference,1140)
for(let t=0;t<2940;t++){
  assert.equal(reference.aid_ship(),2)
  links.push(reference.aid_link())
  reference.update(0)
}
const fall=links.findIndex((v,i)=>i>100&&v<1&&links[i-1]===2)
assert.ok(fall>100)
for(const phase of [-64,-61,-60,-59,-30,-1,0,1,2,3,4,50]){
  const t=fall+phase
  let g=flight(initial)
  for(let n=0;n<t;n++)g.update(0)
  const b=snapshot(g)
  const wait=Array.from({length:24},(_,i)=>i).find(i=>links.slice(t+60*i,t+60*i+61).every(v=>v>0))
  assert.ok(Number.isInteger(wait))
  g=flight(b)
  const row=mist(g)
  assert.deepEqual(snapshot(g),b)
  assert.equal(actionIds(g).includes(1142),links[t]>0)
  if(links[t]<1)assert.doesNotMatch(row,/COAST ETA SEC|COAST DRIFT M/)
  assert.equal(Number(/KITE \/ WAIT SEC (\d+)/.exec(row)?.[1]||0),wait,row)
  if(phase===-30&&process.argv.includes('--fixtures'))writeFileSync('build/kite-short.sav',b)
  if(links[t]>0&&wait){
    act(g,1142)
    for(let n=0;n<60;n++)g.update(0)
    assert.equal(g.aid_stage(),6)
  }
  g=flight(b)
  for(let n=0;n<60*wait;n++)g.update(0)
  assert.doesNotMatch(mist(g),/KITE \/ WAIT/)
  act(g,1142)
  for(let n=0;n<60;n++)g.update(0)
  assert.equal(g.aid_stage(),2)
}
console.log('PASS Kite relay reply window, last working start, first loss and restored retry')

// A real departure into Mist's shadow. A short gap before the answer
// drops the call. A gap during pursuit must not suggest recovery.
const pilot=fresh()
pilot.boot(0)
for(let i=0;i<4;i++){pilot.frame(0);pilot.key(1)}
function fly(g,n,mask=0){while(n-->0)g.update(mask)}
for(const [n,mask] of [[560,4],[15,2],[12,0],[1487,4],[2100,8],[1007,0]])fly(pilot,n,mask)
const origin=snapshot(pilot)
const g=flight(origin)
mist(g)
act(g,1142)
fly(g,314)
assert.equal(g.aid_stage(),2)
assert.equal(g.aid_link(),-1)
const cold=flight(snapshot(g))
for(const ship of [g,cold]){
  act(ship,1139)
  ship.frame(15)
  const report=textRuns(ship).join(' ').replace(/\s+/g,' ')
  assert.match(report,/RADIO SHADOW.*COAST ETA SEC 6.*RESUME FLIGHT TO WAIT/)
  assert.doesNotMatch(report,/RESCUE TUG FOR RECOVERY/)
  act(ship,1140)
  fly(ship,63)
  assert.equal(ship.aid_link(),1)
  fly(ship,256)
  assert.equal(ship.aid_stage(),3)
  act(ship,1139,1144)
  fly(ship,180)
  assert.equal(ship.aid_stage(),5)
  assert.equal(new DataView(ship.memory.buffer).getUint32(100,true),7429)
}
assert.deepEqual(snapshot(g),snapshot(cold))
const late=flight(origin)
fly(late,1260)
mist(late)
act(late,1142)
fly(late,18)
assert.equal(late.aid_stage(),1)
fly(late,1)
assert.equal(late.aid_stage(),6)
console.log('PASS signal gap before reply vs pursuit, restored delivery')

// Give a new dated pilot a stationary position behind the rock. The
// selected Mill moves away, so zero lane velocity is not zero HUD speed.
const dated=fresh()
dated.boot(0)
dated.timeline_seed(4n)
for(let i=0;i<4;i++){dated.frame(0);dated.key(1)}
const state=new DataView(dated.memory.buffer)
state.setFloat64(72,1200,true)
fly(dated,22168)
for(const offset of [64,80,88,148,156])assert.equal(state.getFloat64(offset,true),0)
assert.equal(dated.lane_dated(),1)
assert.ok(dated.speed()>2)
const before=snapshot(dated)
function finch(ship){
  act(ship,1139,1141,1141)
  ship.frame(15)
  assert.equal(ship.aid_ship(),3)
  return textRuns(ship).join(' ').replace(/\s+/g,' ')
}
function sampleFinch(source,frozen){
  const ship=flight(source),memory=new DataView(ship.memory.buffer),samples=[]
  finch(ship)
  act(ship,1140)
  for(let n=0;n<=300;n++){
    if(n)ship.update(0)
    // Counterfactual only. Slide the timeline's campaign origin to hold
    // Mill at the report epoch while the campaign and Kite still advance.
    if(frozen)memory.setUint32(5451120+8,n,true)
    assert.equal(memory.getUint32(0,true),22168+n)
    assert.equal(ship.timeline_now(),22168n+BigInt(frozen?0:n))
    if(frozen)assert.equal(ship.lane_span(),dated.lane_span())
    assert.equal(ship.aid_ship(),3)
    samples.push(ship.aid_link())
  }
  return samples
}
const firstReply=samples=>[0,1,2,3,4].find(s=>samples.slice(60*s,60*s+61).every(v=>v>0))
const moving=sampleFinch(before,false),fixed=sampleFinch(before,true)
assert.equal(firstReply(moving),4)
assert.equal(firstReply(fixed),3)
assert.equal(moving[180],-1)
assert.equal(fixed[180],2)
const now=flight(before)
assert.match(finch(now),/KITE \/ WAIT SEC 4/)
assert.deepEqual(snapshot(now),before)
act(now,1142)
fly(now,39)
assert.equal(now.aid_stage(),1)
now.update(0)
assert.equal(now.aid_stage(),6)
const early=flight(before)
fly(early,180)
assert.match(finch(early),/KITE \/ WAIT SEC 1/)
assert.ok(!actionIds(early).includes(1142))
const retry=flight(before)
fly(retry,240)
assert.doesNotMatch(finch(retry),/KITE \/ WAIT/)
act(retry,1142)
fly(retry,59)
assert.equal(retry.aid_stage(),1)
retry.update(0)
assert.equal(retry.aid_stage(),2)

// Matching Mill's velocity gives zero HUD speed but moves the pilot
// through the rock's shadow. A stationary forecast would be misleading.
const matched=flight(before)
new DataView(matched.memory.buffer).setFloat64(80,matched.lane_port_vx(1),true)
assert.equal(matched.speed(),0)
assert.doesNotMatch(finch(matched),/KITE \/ WAIT/)
console.log('PASS dated Finch wait 4 s vs frozen Mill 3 s, target-relative speed control')

// At this Y coordinate the direct path clears the rock for 60 samples.
// Mill enters shadow on the 61st, the exact reply tick. A frozen socket
// and a prediction omitting the endpoint would both promise a reply.
const rim=flight(before)
new DataView(rim.memory.buffer).setFloat64(72,558.035,true)
const tangent=snapshot(rim)
const edge=sampleFinch(tangent,false)
assert.ok(edge.slice(0,60).every(v=>v===1))
assert.equal(edge[60],-1)
assert.equal(firstReply(edge),4)
assert.equal(firstReply(sampleFinch(tangent,true)),0)
const direct=flight(tangent)
const reading=finch(direct)
assert.equal(direct.aid_link(),1)
assert.deepEqual(snapshot(direct),tangent)
act(direct,1142)
fly(direct,59)
assert.equal(direct.aid_stage(),1)
direct.update(0)
assert.equal(direct.aid_stage(),6)
assert.match(reading,/DIRECT.*KITE \/ WAIT SEC 4/)
const next=flight(tangent)
fly(next,240)
assert.doesNotMatch(finch(next),/KITE \/ WAIT/)
act(next,1142)
fly(next,60)
assert.equal(next.aid_stage(),2)
console.log('PASS dated Finch direct at send, radio shadow on reply, retry after 4 s')
