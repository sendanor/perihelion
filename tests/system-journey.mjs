// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// FL06L/N. Run after landing.mjs --fixtures. No synthetic poses or save
// edits. One pilot owns two outfitted hulls, only one of which may fly.
// Compare uninterrupted 1× to the same elapsed ticks under each rate.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {settleAtOrigin} from './berth-turn.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {inbound,outbound} from './lunar-handoff.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const bytes=g=>Buffer.from(g.memory.buffer)
const word=(g,p)=>bytes(g).readUInt32LE(p)
const now=g=>Number(g.timeline_now())
const reserve=g=>bytes(g).readDoubleLE(7102400)
const header=5451320, orders=5451256
const descriptor=g=>Array.from(bytes(g).subarray(header+24,header+28))
const saved=g=>Buffer.from(snapshot(g))
const equal=(g,b,why)=>assert.equal(hash(saved(g)),hash(b),why)
const rates=[1,2,4,32,128]
function cold(b){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,b)
  equal(g,b,'cold restore changed the checkpoint')
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    const offered=actionIds(g)
    assert.ok(offered.includes(id),'missing '+id+' in '+offered+' at '+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function run(g,n,mask=0){
  assert.ok(n>=0)
  for(let i=0;i<n;i++)g.update(mask)
}

// Build the same pair as the registry test. Escort damage belongs to the
// original ship. Pay for a shipment before the last undated lane flight.
function fleet(){
  let g=cold(readFileSync('build/land-berth.sav'))
  act(g,99,101,111,114,115,115,115)
  g.key(2);g.key(2)
  act(g,99,104,211,216)
  g.key(2);g.key(2)
  act(g,99,106,261,1010,1014,1016)
  g=cold(saved(g))
  act(g,15,53,84)
  g.key(7)
  run(g,8429-word(g,0))
  assert.equal(word(g,44),0)
  act(g,99,106,1010,1018,1020)
  run(g,1200,256)
  act(g,1039)
  g=cold(saved(g))
  act(g,99,106,1010,1040,1041)
  g=cold(saved(g))
  assert.equal(g.funds(),4)
  act(g,99,103,180)
  manifest(g,2)
  return saved(g)
}
function manifest(g,year){
  const paid=Number(year>=7)
  assert.deepEqual([g.year(),word(g,3584),word(g,3588),word(g,3608),g.funds()],[year,1,2,paid,3+4*paid])
  assert.deepEqual([0,1,2].map(g.convoy_stock),year>=6?[80,0,30]:[80,20,10])
}
function enroll(pair,hull){
  let g=cold(pair)
  if(hull){
    act(g,99,106,1010,1040,1042)
    g=cold(saved(g))
  }
  act(g,1120)
  g.key(22);g.key(22)
  act(g,1124,1126)
  run(g,90)
  assert.equal(g.berth_status(),2)
  g.key(7)
  settleAtOrigin(g,0,8519)
  manifest(g,2)
  const original=saved(g)
  assert.equal(now(g),-1)
  g.request();g.storage(1)
  g.suspend()
  g.request();g.storage(1)
  act(g,1210,1212)
  assert.equal(g.request(),6)
  const id=0x5deeda2d117471n+BigInt(hull)
  assert.equal(g.timeline_prepare(id),original.length+36)
  g.timeline_commit(id)
  g.storage(1)
  assert.equal(now(cold(original)),-1)
  assert.deepEqual([now(g),word(g,header+8),word(g,header+12),bytes(g).readBigUInt64LE(header+16)],[0,8648,0,id])
  manifest(g,2)
  return saved(g)
}
// The charter years and dated flight ticks are distinct. The same
// booking must deliver in Y6 and pay in Y7 on both sides of consent.
function calendar(b){
  let g=cold(b)
  const e=now(g)
  for(let y=3;y<=12;y++){
    g.advance(1)
    if(y===6||y===7)g=cold(saved(g))
    manifest(g,y)
    assert.equal(now(g),e)
  }
  const jump=cold(b)
  act(jump,99,103,181,212,216,217)
  equal(jump,saved(g),'annual and ten-year payment histories diverged')
  const paid=cold(saved(jump))
  paid.convoy_act(180)
  equal(paid,saved(g),'duplicate payment or departure')
  return saved(g)
}

// Only the active journal may get a new port. Preserve the other ship's
// identity, title, equipment, damage and all eight journal words.
function moored(g){
  const b=bytes(g)
  return Buffer.concat([b.subarray(7103784,7103836),b.subarray(7103868,7103900)])
}
function takeover(b){
  const cut=cold(b),pilot=cold(b)
  const e=now(cut),dv=reserve(cut)
  act(cut,936)
  assert.deepEqual(flight(cut),flight(pilot))
  assert.deepEqual(descriptor(cut).slice(1),[3,descriptor(pilot)[2],0])
  assert.deepEqual(bytes(cut).subarray(5451200,orders),bytes(pilot).subarray(5451200,orders))
  const coast=cold(saved(cut))
  coast.update(0)
  assert.deepEqual([now(coast),reserve(coast)],[e+1,dv])
  // A direct manual impulse must first discard every remaining order.
  pilot.update(128)
  const manual=cold(saved(pilot))
  assert.equal(now(manual),e+1)
  assert.deepEqual(descriptor(manual).slice(1),[0,descriptor(cut)[2],0])
  assert.ok(Math.abs(dv-reserve(manual)-8/60)<1e-10)
  manual.update(0)
  assert.equal(reserve(manual),reserve(pilot),'held thrust survived Continue')
}
function journey(origin,hull,rate){
  const started=performance.now()
  let g=cold(origin),batches=0
  const other=moored(g),trace=[],motion=[]
  const tank=ship=>[100,140,144].map(p=>word(ship,p))
  const main=tank(g)
  // Compare complete saved bytes at equal epochs. The baseline pilot
  // never stops or reloads. Accelerated pilots resume every checkpoint.
  function mark(e,s){
    assert.deepEqual([now(g),tick(g),stage(g),word(g,0),g.wx_time()],[e,e,s,8648,(8648+e)%144000])
    assert.deepEqual([word(g,7103780),word(g,7103584),word(g,7103592),g.refit_mass(),g.refit_thrust()],
      hull?[1,513,0,1225,6000]:[0,64,1,820,3360])
    assert.deepEqual(tank(g),main)
    assert.deepEqual(moored(g),other)
    manifest(g,2)
    const b=saved(g)
    const [target,owner,binding,count]=descriptor(g)
    assert.equal(binding,hull+1)
    assert.equal(target,e<295560||s===4?2:1)
    // v10 payload is the live rotation plus the unconsumed order prefix.
    const extra=92+32*count
    const debt=hull?0:Math.min(e,10800)
    assert.equal(b.readUInt32LE(b.length-8),debt?8:6)
    if(debt)assert.equal(b.readUInt32LE(b.length-extra-12),debt)
    assert.equal(g.life_fault(),hull?0:e<10800?2:4)
    trace.push([e,s,owner,count,reserve(g),debt,hash(b)])
    motion.push([e,s,hash(bytes(g).subarray(7102304,7102416)),hash(bytes(g).subarray(5451200,orders))])
    const c=cold(b)
    if(rate!==1)g=c
    return b
  }
  function advance(end){
    run(g,end-now(g))
    assert.equal(now(g),end)
  }
  // Let WATT stop the last partial group at ignition or a hazard. Stop manually
  // only when sampling the preceding tick of a weather wrap.
  function coast(end,wrap=false){
    const from=now(g),dv=reserve(g),n=rates.indexOf(rate)
    if(rate===128)act(g,1180,1180,1180,1180)
    else for(let i=0;i<n;i++)g.key(10)
    const groups=(wrap?Math.floor:Math.ceil)((end-from)/rate)
    run(g,groups)
    if(rate>1)batches+=groups
    if(wrap){
      assert.equal(now(g),from+rate*groups)
      if(n)for(let i=n;i<rates.length;i++)g.key(10)
      advance(end)
    }
    assert.deepEqual([now(g),reserve(g)],[end,dv])
  }
  function drift(ignition){
    for(let edge=144000-(8648+now(g))%144000+now(g);edge<ignition;edge+=144000){
      coast(edge-1,true)
      mark(edge-1,11)
      advance(edge)
      mark(edge,11)
    }
    if(rate===1){
      advance(ignition-1)
      const pre=cold(saved(g))
      pre.update(0)
      g.update(0)
      equal(g,saved(pre),'pre-ignition restore changed the first eligible tick')
    }else coast(ignition)
  }
  function burn(start,end,remaining){
    const e=start+Math.floor((end-start)/2)
    const launch=mark(start,11)
    const a=bytes(g)
    assert.deepEqual([word(g,orders),word(g,orders+4),descriptor(g)[3]],[start,end,remaining])
    const cost=Math.hypot(...[8,16,24].map(p=>a.readDoubleLE(orders+p)))/60
    const before=reserve(g)
    advance(e)
    const mid=mark(e,11)
    assert.equal(word(g,orders),e)
    assert.ok(Math.abs(before-reserve(g)-(e-start)*cost)<1e-9)
    if(rate===1){
      takeover(mid)
      const paused=cold(mid)
      paused.suspend()
      run(paused,3,128)
      equal(paused,mid,'pause spent time or fuel')
      act(paused,1)
      run(paused,end-e)
      advance(end)
      equal(g,saved(paused),'mid-burn continuation')
      const fromStart=cold(launch)
      run(fromStart,end-start)
      equal(g,saved(fromStart),'ignition continuation')
    }else advance(end)
    assert.ok(Math.abs(before-reserve(g)-(end-start)*cost)<1e-9)
    assert.equal(descriptor(g)[3],remaining-1)
    mark(end,end===600948?12:11)
  }

  act(g,99,101,111,930,994)
  equal(g,origin,'chart preview changed a booking or the ship')
  act(g,931)
  mark(0,10)
  assert.equal(reserve(g),800)
  advance(10799)
  const prior=cold(mark(10799,10))
  prior.update(0)
  g.update(0)
  equal(g,saved(prior),'air cutoff and terminal exit')
  burn(10800,11267,2)
  if(rate>1){
    // Outbound from Haven, the first free coast cuts through Mill's
    // 1,200 m exclusion zone. Keep the final partial group and check
    // that the selected rate does not resume when the hazard clears.
    const real=cold(saved(g))
    const range=()=>{
      const [x,y,z]=flight(g)
      return Math.hypot(x-g.system_body(4,g.timeline_now(),0),y,z-g.system_body(4,g.timeline_now(),1))
    }
    const offered=()=>{g.frame(0);return actionIds(g).includes(1180)}
    coast(14760)
    run(real,14760-11267)
    equal(g,saved(real),'extra ticks on entry to the Mill zone')
    assert.ok(range()<1200&&!offered())
    g.touch_action(49,1180)
    advance(17264)
    assert.ok(range()<1200&&!offered())
    advance(17265)
    assert.ok(range()>1200&&offered())
    advance(17266)
    run(real,17266-14760)
    equal(g,saved(real),'time advanced without a new choice')
    console.log('PASS',rate+'x','Mill stopped E14760, still 1x on leaving E17265')
  }
  const departure=performance.now()
  drift(283154)
  const outgoing=performance.now()
  burn(283154,283800,1)
  advance(289211)
  mark(289211,11)
  const check=inbound(g)
  g.update(0)
  check(g)
  mark(289212,1)
  assert.equal(g.tower_wait(),90)
  advance(289301)
  mark(289301,1)
  assert.equal(g.tower_wait(),1)
  advance(289302)
  mark(289302,1)
  assert.equal(g.tower_permit(),1)
  advance(292520)
  const impact=cold(saved(g))
  run(impact,24,64)
  assert.deepEqual([stage(impact),now(impact)],[5,292544])
  const wreck=saved(impact)
  trace.push(['impact',hash(wreck)])
  const broken=cold(wreck)
  for(const id of [937,1181,1215])broken.touch_action(49,id)
  equal(broken,wreck,'hard contact allowed service')
  advance(292579)
  mark(292579,1)
  advance(292580)
  mark(292580,3)
  act(g,936)
  mark(292580,2)
  advance(295559)
  mark(295559,2)
  advance(295560)
  const hold=mark(295560,4),held=cold(hold)
  act(g,1181)
  equal(g,hold,'picker returned the ship')
  act(g,1216)
  outbound(g,held)
  assert.equal(reserve(g),reserve(held))
  mark(295560,11)
  const returnStart=performance.now()
  drift(327948)
  burn(327948,328862,2)
  drift(600759)
  burn(600759,600948,1)
  const incoming=performance.now()

  function radio(age,status){
    const sent=bytes(g).readBigUInt64LE(7104008)
    const address=word(g,7104004)
    assert.equal(address,hull?53:49)
    assert.equal(now(g)-Number(sent),age)
    assert.equal(g.system_radio(4,hull,address&31,sent,g.timeline_now()),status)
  }
  act(g,1214)
  advance(601037)
  mark(601037,12)
  radio(89,1)
  advance(601038)
  const granted=mark(601038,12)
  radio(90,2)
  const away=cold(granted)
  act(away,936,1213,1217)
  const back=cold(saved(away))
  act(back,1213,1216)
  assert.deepEqual(flight(back),flight(g))
  assert.equal(now(back),now(g))
  back.update(0)
  back.frame(0)
  assert.ok(actionIds(back).includes(1214),'A–B–A reused a grant')
  advance(608237)
  mark(608237,12)
  radio(7289,2)
  advance(608238)
  mark(608238,12)
  radio(7290,3)
  act(g,1214)
  advance(611088)
  mark(611088,13)
  radio(2850,2)
  advance(611748)
  mark(611748,13)
  const left=reserve(g)
  assert.ok(Math.abs(left-22.0235474476)<1e-7)
  act(g,1215)
  assert.deepEqual([stage(g),word(g,44),word(g,7103840),g.life_seconds(),word(g,7103592)],[0,2,3,180,1-hull])
  assert.deepEqual([now(g),word(g,0),bytes(g).readBigUInt64LE(header),word(g,7102484),tick(g)],[611748,8648,4n,35748,0])
  assert.deepEqual(moored(g),other)
  manifest(g,2)
  const receipt=saved(g)
  g.touch_action(49,1215)
  equal(g,receipt,'duplicate attachment')
  const paid=calendar(receipt)
  trace.push(['secure',hash(receipt)],['Y12',hash(paid)])
  if(rate>1)assert.ok(batches>0)
  const ms=[departure-started,outgoing-departure,returnStart-outgoing,incoming-returnStart,performance.now()-incoming]
  console.log('Flight ms (departure, outward drift, landing and lift, return, approach and records)',ms.map(Math.round))
  if(rate===1)console.log('E, stage, authority, orders, m/s, air debt, save SHA-256',JSON.stringify(trace))
  console.log('PASS',hull?'Petrel':'Peregrine',rate+'x',{batches,checkpoints:trace.length,left,
    receipt:hash(receipt),motion:hash(JSON.stringify(motion)),trace:hash(JSON.stringify(trace))})
  return {trace,motion}
}
const pair=fleet()
calendar(pair)
const first=enroll(pair,0),second=enroll(pair,1)
const baseline=journey(first,0,1)
for(const rate of rates.slice(1))assert.deepEqual(journey(first,0,rate).trace,baseline.trace)
assert.deepEqual(journey(second,1,1).motion,baseline.motion)
console.log('PASS four burns, Y2 dispatch, Y6 arrival, Y7 receipt, both hulls, five rates')
