// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Build both dispatches from ordinary pilot actions. The elapsed clock,
// current vessel and six-vector come only from the active game.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const record=g=>Buffer.from(snapshot(g))
const now=g=>Number(g.timeline_now())
const hash=b=>createHash('sha256').update(b).digest('hex')
function cold(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  assert.ok(record(g).equals(bytes),'Continue changed the active vessel')
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    const keys=actionIds(g)
    assert.ok(keys.includes(id),'missing '+id+' from '+keys+' at '+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function until(g,e,input=0){
  const n=e-now(g)
  assert.ok(n>=0)
  for(let i=0;i<n;i++)g.update(input)
  assert.equal(now(g),e)
}

// Dispatch in the clear after an unpowered collision. Calling before
// impact cannot be assumed to prevent the bounce during the radio delay.
function nearCall(){
  const g=cold(readFileSync(new URL('fixtures/return-max.sav',import.meta.url)))
  until(g,670368)
  act(g,1214)
  until(g,677658)
  assert.equal(stage(g),12)
  act(g,1214)
  until(g,677748)
  assert.equal(stage(g),13)
  until(g,678265,128)
  assert.equal(flight(g)[12],0)
  assert.equal(g.life_fault(),4)
  until(g,678295)
  return record(g)
}

// A far-side pin leaves a live lunar orbit with insufficient reserve.
// Never issue a virtual station return to produce this checkpoint.
function farCall(){
  const g=cold(readFileSync('build/land-berth.sav'))
  act(g,15,53,84)
  g.key(7)
  for(let i=0;i<4109;i++)g.update(0)
  assert.equal(g.sync_ready(),1)
  g.request()
  g.suspend()
  g.request()
  g.storage(1)
  act(g,1210,1212)
  assert.equal(g.request(),6)
  const n=record(g).length
  assert.equal(g.timeline_prepare(456n),n+36)
  g.timeline_commit(456n)
  assert.equal(now(g),0)
  const ship=cold(record(g))
  act(ship,99,101,930,1200)
  for(let i=0;i<4;i++)ship.key(27)
  ship.pointer(90,170,1)
  ship.pointer(90,170,2)
  act(ship,1201)
  until(ship,311310)
  assert.equal(stage(ship),3)
  act(ship,936)
  until(ship,314290)
  assert.equal(stage(ship),4)
  assert.ok(Math.abs(flight(ship)[12]-178.94308622195987)<1e-8)
  act(ship,998)
  until(ship,315337)
  assert.equal(stage(ship),1)
  return record(ship)
}

export function towCalls(){
  return {near:nearCall(),far:farCall()}
}

// Issue and accept a quote from the named provider only. A 90-tick reply
// must not imply consent to dispatch, coupling or a station service.
export function dispatchTow(g,body){
  const e=now(g)
  assert.ok(body===3||body===4)
  act(g,1240,body===3?1249:1248)
  until(g,e+89)
  assert.equal(record(g).readUInt32LE(28),10)
  g.update(0)
  assert.equal(now(g),e+90)
  const offer=record(g)
  assert.equal(offer.readUInt32LE(28),10)
  let slices=0
  g.frame(0)
  while(actionIds(g).length===1 && actionIds(g)[0]===1243){
    assert.ok(++slices<6000,'no planner convergence')
    g.update(0)
    assert.equal(now(g),e+90)
    if(slices===1 || slices%64===0)
      assert.ok(record(g).equals(offer),'partial trajectories must stay out of saves')
    g.frame(0)
  }
  assert.ok(slices>0,'an estimate must be interruptible')
  g.update(0)
  assert.ok(record(g).equals(offer),'reading the quotation must freeze the pilot')
  act(g,1242)
  assert.equal(now(g),e+90)
  const accepted=record(g)
  assert.equal(accepted[28],11)
  return accepted
}

function write(name,bytes){
  writeFileSync('build/tow-'+name+'.sav',bytes)
}

// Independently fly the ordinary pilot for the quoted intercept time.
// The lunar flight exposes moon-centred coordinates, the lane is inertial.
function inertial(g){
  const v=Array.from(flight(g).slice(0,6))
  if(stage(g)===1){
    const epoch=g.timeline_now()
    for(const [field,i] of [0,2,3,5].entries())v[i]+=g.system_body(2,epoch,field)
  }
  return v
}
function vector(buf,pos){
  return Array.from({length:6},(_,i)=>buf.readDoubleLE(pos+8*i))
}

function checkPlan(name,bytes,body,meet,turn,end,fixtures){
  const g=cold(bytes),start=now(g)+90,k=turn===meet?0:4
  const accepted=dispatchTow(g,body)
  if(fixtures)write(name+'-accepted',accepted)
  const p=accepted.subarray(bytes.length)
  assert.equal(p.length,176+k*32)
  assert.equal(p.readBigInt64LE(0),BigInt(start))
  assert.equal(p.readUInt16LE(8),1000)
  assert.equal(p.readUInt16LE(10),990)
  assert.equal(p[14],body)
  assert.deepEqual([16,20,24].map(offset=>p.readUInt32LE(offset)),[meet,turn,end])
  assert.equal(p[28],1)
  assert.equal(p[30],k)
  assert.equal(p[31],0)
  assert.equal(p.readDoubleLE(32),800)
  assert.equal(p.readUInt32LE(p.length-12),tick(g))
  const free=cold(bytes)
  until(free,start)
  assert.deepEqual(flight(g),flight(free),'no pilot impulse or refill at launch')
  assert.equal(g.life_fault(),free.life_fault())
  assert.deepEqual(vector(p,40),[0,null,1,2,null,3].map(i=>i===null?0:g.system_body(body,BigInt(start),i)))
  let edge=10800,cost=0
  for(let i=0;i<k;i++){
    const o=136+32*i,a=p.readUInt32LE(o),b=p.readUInt32LE(o+4)
    if(i===2)edge=turn
    assert.ok(edge<=a && a<b && b<=(i<2?meet:end-10800))
    edge=b
    const force=Math.hypot(...[8,16,24].map(j=>p.readDoubleLE(o+j)))*(i<2?990:1990)
    assert.ok(force>0 && force<=7600,'finite tug thrust')
    cost+=force*(b-a)/(60*990)
  }
  if(k)assert.ok(cost>0 && cost<800)
  const cancelled=cold(accepted)
  act(cancelled,1240,1243)
  assert.equal(record(cancelled).readUInt32LE(28),10)
  assert.equal(now(cancelled),start)
  assert.deepEqual(flight(cancelled),flight(free),'declining support preserves motion and reserve')
  cancelled.update(0)
  free.update(0)
  assert.deepEqual(flight(cancelled),flight(free))
  until(free,start+meet)
  const actual=inertial(free),forecast=vector(p,88)
  const error=actual.map((x,i)=>Math.abs(x-forecast[i]))
  assert.ok(Math.max(...error.slice(0,3))<1e-5 && Math.max(...error.slice(3))<1e-6,
    'coasting pilot departed from the interception prediction '+error)
  console.log('PASS',name,'start',start,'meet',start+meet,'end',start+end,'forces',k,
    'coast error',Math.max(...error),'call',hash(bytes),'dispatch',hash(accepted))
  return forecast
}

function cancelEstimate(bytes){
  const g=cold(bytes),free=cold(bytes)
  act(g,1240,1249)
  const e=now(g)+90
  until(g,e)
  until(free,e)
  const expected=record(free)
  for(let i=0;i<5;i++){
    g.update(0)
    g.frame(0)
    assert.deepEqual(actionIds(g),[1243])
    assert.ok(record(g).equals(expected))
  }
  const reloaded=cold(record(g))
  act(g,1243)
  assert.equal(now(g),e)
  assert.ok(record(g).equals(expected))
  for(const copy of [g,free,reloaded])until(copy,e+120)
  assert.ok(record(g).equals(record(free)))
  assert.ok(record(reloaded).equals(record(free)))
  console.log('PASS cancellation and cold load both resume the unassisted lunar coast')
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const fixtures=process.argv.includes('--fixtures')
  const {near,far}=towCalls()
  if(fixtures){write('near',near);write('far',far)}
  cancelEstimate(far)
  const first=checkPlan('near',near,4,900,900,1980,fixtures)
  // Adjacent orders from the same drifting pilot. The next 60 Hz tick
  // takes the faster trajectory just beyond the loaded thrust envelope.
  const later=cold(near)
  until(later,686160)
  const next=checkPlan('last fast',record(later),4,900,900,1980,false)
  assert.notDeepEqual(first,next,'a new issue date must recompute the encounter')
  later.update(0)
  checkPlan('first slow',record(later),4,1800,1800,3960,false)
  checkPlan('far',far,3,273530,314696,598496,fixtures)
}
