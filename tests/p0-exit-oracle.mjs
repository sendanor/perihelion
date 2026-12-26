// F01d Phase B: private replay of the actual fictional game, not a production
// forecast or a thermal damage model. Pass a known immutable game and berth.
// This optional review is deliberately separate from the normal regression.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const binary=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const berth=readFileSync(process.env.P0_BERTH||'build/land-berth.sav')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const print=value=>console.log(JSON.stringify(value))
const module=new WebAssembly.Module(binary)
const fresh=()=>new WebAssembly.Instance(module).exports
const cap=4800, cadence=30, horizon=180+cadence+1
const experimentalHeat=2400 // laboratory reading only, not a game damage threshold
print({wasm:digest(binary),berth:digest(berth),cadence,horizon,cap})
if(process.env.P0_WASM_SHA)assert.equal(digest(binary),process.env.P0_WASM_SHA)
if(process.env.P0_BERTH_SHA)assert.equal(digest(berth),process.env.P0_BERTH_SHA)

function act(g,id){
  g.frame(0)
  assert(actionIds(g).includes(id),'not offered '+id+' stage '+stage(g))
  g.touch_action(g.scene.value,id)
}
function launch(site,slot,paid=false){
  const g=fresh()
  continueSave(g,berth)
  g.key(19);act(g,101)
  if(paid)for(const id of [111,114,115])act(g,id)
  act(g,930);act(g,994+site)
  for(let n=0;n<slot;n++)act(g,1182)
  act(g,931+site)
  assert.equal(stage(g),1)
  assert.equal(tick(g),0)
  return g
}
function advance(g,to,mask=0){
  while(tick(g)<to&&stage(g)===1){
    const before=tick(g)
    g.update(mask)
    assert.equal(tick(g),before+1,'comparison must use actual 1× ticks')
  }
  assert.equal(tick(g),to)
}
function holdAndExit(g,mask,delay,ascentCap=cap){
  const start=tick(g)
  let peak=flight(g)[13],exposure=0,steps=0,contact=null
  const sample=()=>{
    const heat=flight(g)[13]
    peak=Math.max(peak,heat)
    // The existing climb can terminate without another thermal integration
    // tick. This matches the earlier lab exposure counter, not production.
    if(stage(g)!==4 && heat>=experimentalHeat)exposure++
  }
  for(let n=0;n<delay&&stage(g)===1;n++){
    const before=tick(g)
    g.update(mask);steps++;sample()
    assert.equal(tick(g),before+1)
  }
  const at=tick(g),atStage=stage(g)
  if(atStage===3)contact=at
  let cue=null
  if(atStage===1||atStage===3){
    g.hd.value=1;g.frame(0)
    assert(actionIds(g).includes(936))
    cue=atStage===1?'ABORT TO ORBIT':'LIFT OFF'
    const label=textRuns(g).find(t=>t.includes(cue))
    assert.ok(label,`action exists but no visible ${cue}: ${textRuns(g)}`)
    act(g,936)
    for(let n=0;n<ascentCap&&stage(g)===2;n++){
      g.update(0);steps++;sample()
    }
  }
  const result=stage(g),data=flight(g)
  const outcome=result===4?(contact===null?'orbit':'land-and-orbit'):
    result===5?(contact===null?'recovery':'landed-recovery'):'unknown'
  return {start,delay,at,atStage,contact,cue,final:tick(g),result,peak,exposure,reserve:data[12],steps,outcome,
    reason:result===2?'ascent-cap':result===5?'existing-recovery':result===4?'reached-orbit':'other-unknown',
    air:g.life_seconds(),fault:g.life_fault(),bytes:digest(snapshot(g))}
}

// The function is passed a byte copy, never the source live instance,
// memory or side-effect functions. No arbitrary memory writes or new model.
// Only the explicitly selected effective input at 1× is assessed. No claim
// of arbitrary piloting, future equipment or NPC response is made.
function forecast(bytes,mask,delay,ascentCap=cap){
  assert.ok(Number.isInteger(delay)&&delay>=0&&delay<=horizon)
  assert.ok(Number.isInteger(ascentCap)&&ascentCap>=0&&ascentCap<=cap)
  const start=performance.now(),trial=fresh()
  continueSave(trial,bytes)
  assert.deepEqual(snapshot(trial),bytes)
  const result=holdAndExit(trial,mask,delay,ascentCap)
  return {...result,ms:performance.now()-start}
}
const definitive=(r)=>r.outcome==='orbit'||r.outcome==='land-and-orbit'
function issue(now,after){
  if(now.outcome==='unknown'||after.outcome==='unknown')return 'unknown'
  if(after.outcome==='landed-recovery')return 'landing-without-assessed-return'
  if(after.outcome==='land-and-orbit')return 'land-and-return'
  if(now.outcome==='recovery'||now.outcome==='landed-recovery')return 'exit-unverified'
  if(after.outcome==='recovery')return 'exit-closing'
  // Experimental threshold crossing while still reaching orbit only. Never
  // advertise this as an existing failure, fatal outcome or live warning.
  if(now.exposure===0&&after.exposure>0)return 'lab-exposure'
  if(definitive(now)&&definitive(after))return 'assessed-continuation'
  return 'unknown'
}
function paired(g,mask,delay=horizon,verifyMemory=false){
  const bytes=snapshot(g)
  const baseline=verifyMemory?digest(new Uint8Array(g.memory.buffer)):null
  const immediate=forecast(bytes,mask,0)
  const continued=forecast(bytes,mask,delay)
  if(verifyMemory)assert.equal(digest(new Uint8Array(g.memory.buffer)),baseline,'private replay touched live memory')
  assert.deepEqual(snapshot(g),bytes,'private replay changed canonical bytes')
  return {status:issue(immediate,continued),immediate,continued,totalMs:immediate.ms+continued.ms}
}
function stable(r){const {ms,...rest}=r;return rest}
function comparable(g,mask,delay){
  const before=snapshot(g),memory=digest(new Uint8Array(g.memory.buffer))
  const a=forecast(before,mask,delay),b=forecast(before,mask,delay)
  assert.deepEqual(stable(a),stable(b),'cold snapshots must be deterministic')
  assert.equal(digest(new Uint8Array(g.memory.buffer)),memory,'private replay touched live memory')
  const live=holdAndExit(g,mask,delay)
  assert.deepEqual(stable(a),live,'private snapshot vs the real uninterrupted flight')
  return a
}
const rows=[]
function schedule(name,site,slot,mask,until,expected,paid=false){
  const live=launch(site,slot,paid),samples=[]
  // Check every sample of this proposed cadence from inception; do not pick
  // only the two known boundary examples. This does not schedule production.
  for(let t=0;t<=until;t+=cadence){
    advance(live,t,mask)
    const observedHeat=flight(live)[13]
    const pair=paired(live,mask,horizon,t===0||t===until)
    samples.push({tick:t,observedHeat,status:pair.status,immediate:pair.immediate,continued:pair.continued,totalMs:pair.totalMs})
    assert.notEqual(pair.status,'unknown','unexpected cap in calibration trajectory')
    rows.push(pair.totalMs)
    if(pair.status===expected){
      print({name,site,slot,samples:samples.length,firstConditionalSample:t,observedHeat,instant:pair.immediate,delayed:pair.continued})
      return {first:t,samples}
    }
  }
  assert.fail('No cue matched '+expected+' '+JSON.stringify(samples.at(-1)))
}
function boundary(site,slot,mask,last,paid=false,beforeMask=mask,change=0){
  const g=launch(site,slot,paid)
  advance(g,change,beforeMask)
  if(slot===2&&mask===64&&change===0){
    advance(g,850,mask)
    assert.equal(flight(g)[13],0)
    advance(g,851,mask)
    assert.ok(flight(g)[13]>0)
  }
  advance(g,last,mask)
  const before=snapshot(g)
  const at=forecast(before,mask,0)
  assert.equal(at.outcome,'orbit')
  g.update(mask)
  const next=forecast(snapshot(g),mask,0)
  return {at,next}
}
for(const site of [0,1]){
  const s=schedule('cold-descend',site,2,64,900,'exit-closing')
  const b=boundary(site,2,64,898)
  assert.equal(b.next.outcome,'recovery')
  assert.equal(s.samples.at(-1).observedHeat,0)
  assert.ok(898-s.first>=180,'sample window too short even before delivery latency')
  print({name:'cold-boundary',site,conditionalSample:s.first,lastKnown:898,nextKnown:899,window:898-s.first,...b})
}
// Experimental warning criterion distinguished from actual recovery.
const hot=schedule('heated-dive-laboratory',0,0,68,1260,'lab-exposure',true)
assert.equal(hot.samples.at(-1).observedHeat,0)
const h=boundary(0,0,68,1245,true)
assert.equal(h.at.exposure,0)
assert.equal(h.next.exposure,6)
assert.equal(h.next.outcome,'orbit','an experimental reading is not ship loss')
print({name:'lab-boundary',conditionalSample:hot.first,lastKnownUnexposed:1245,window:1245-hot.first,...h})

// Manual takeover can be abrupt. A proposed prediction at the instant of
// input does not guarantee 180 ticks. These bounds are actual state traces.
for(const [change,last] of [[1900,2092],[2100,2262]]){
  const g=launch(0,0,true)
  advance(g,change,0)
  const guided=paired(g,0)
  const onChange=paired(g,64,horizon,true)
  assert.equal(onChange.status,'exit-closing')
  assert.notEqual(guided.status,'exit-closing','unexpected false alarm on original control')
  const b=boundary(0,0,64,last,true,0,change)
  assert.equal(b.next.outcome,'recovery')
  print({name:'abrupt-takeover',change,last,window:last-change,guided:guided.status,newInput:onChange.status,qualifies:last-change>=180,...b})
}
// Preserve the genuinely successful normal guided landing-and-return.
for(const [site,near,contact,orbital] of [[0,3300,3368,6348],[1,4090,4157,7137]]){
  const g=launch(site,2)
  advance(g,near)
  const p=paired(g,0,horizon,true)
  assert.equal(p.status,'land-and-return')
  assert.equal(p.continued.contact,contact)
  assert.equal(p.continued.final,orbital)
  assert.equal(p.continued.outcome,'land-and-orbit')
  assert.deepEqual(stable(p.continued),stable(comparable(g,0,horizon)))
  print({name:'healthy-final',site,at:near,status:p.status,flight:p.continued})
}
// Four actual departure windows for both named pads. The +20 fixtures above
// assert exact known ticks; the other windows use an independent continuous
// guided flight to discover actual contact, then compare the private result.
function descend(g){
  for(let n=0;n<6000&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),3)
}
function lift(g){
  act(g,936)
  for(let n=0;n<cap&&stage(g)===2;n++)g.update(0)
  assert.ok(stage(g)===4||stage(g)===5)
}
for(const site of [0,1])for(const slot of [0,1,3]){
  const actual=launch(site,slot)
  descend(actual)
  const contact=tick(actual)
  lift(actual)
  assert.equal(stage(actual),4)
  const orbital=tick(actual),final=digest(snapshot(actual))
  const review=launch(site,slot)
  advance(review,contact-60)
  const pair=paired(review,0,horizon,true)
  assert.equal(pair.status,'land-and-return')
  assert.equal(pair.continued.contact,contact)
  assert.equal(pair.continued.final,orbital)
  assert.equal(pair.continued.bytes,final)
  print({name:'healthy-window',site,slot,contact,orbital,bytes:final,status:pair.status})
}
// Do not label a successfully reached surface as an exit failure. A real
// second sortie from held orbit consumes the remaining return reserve; no
// edited fuel fixture or memory is needed. The landing fits but lift does not.
for(const site of [0,1]){
  const g=launch(site,2)
  descend(g);lift(g)
  assert.equal(stage(g),4)
  act(g,937);act(g,930);act(g,931+site)
  assert.equal(g.pass_left(),34800)
  let prior=null
  for(let n=0;n<60000&&stage(g)===1;n++){
    if(g.pass_left()===0&&tick(g)%60===0)prior=snapshot(g)
    g.update(0)
  }
  assert.equal(stage(g),3)
  const contact=tick(g)
  assert.ok(prior)
  lift(g)
  assert.equal(stage(g),5)
  assert.equal(flight(g)[12],0)
  const final=digest(snapshot(g))
  const review=fresh()
  continueSave(review,prior)
  assert.ok(contact-tick(review)<=60)
  const pair=paired(review,0,horizon,true)
  assert.equal(pair.status,'landing-without-assessed-return')
  assert.equal(pair.continued.outcome,'landed-recovery')
  assert.equal(pair.continued.contact,contact)
  assert.equal(pair.continued.bytes,final)
  print({name:'landing-without-return',site,start:tick(review),contact,final:tick(g),status:pair.status,return:pair.continued})
}

// Force the existing cap path without changing game state or binary.
{
  const g=launch(0,2)
  advance(g,690,64)
  const bytes=snapshot(g),memory=digest(new Uint8Array(g.memory.buffer))
  const known=forecast(bytes,64,0)
  const unknown=forecast(bytes,64,0,1)
  assert.equal(known.outcome,'orbit')
  assert.equal(unknown.outcome,'unknown')
  assert.equal(unknown.reason,'ascent-cap')
  assert.equal(issue(known,unknown),'unknown')
  assert.equal(issue(unknown,known),'unknown')
  assert.equal(digest(new Uint8Array(g.memory.buffer)),memory)
  print({name:'capped-control',known,unknown})
  comparable(g,64,0)
}
rows.sort((a,b)=>a-b)
print({name:'private-replay-cost',pairs:rows.length,p50Ms:rows[Math.ceil(rows.length*.5)-1],p95Ms:rows[Math.ceil(rows.length*.95)-1],maxMs:rows.at(-1),linearMemoryBytes:fresh().memory.buffer.byteLength,qualification:'Node test oracle, not per-tick production preview or device evidence'})
console.log('PASS conditional actual 1x game oracle, known/capped, original stable snapshots, cold and uninterrupted paths; no live warning shipped')
