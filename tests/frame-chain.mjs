// Physical controls from two actual flights. Keep the local flight clock
// and lane clock in separate snapshots. No guessed system coordinates.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm=name=>new WebAssembly.Module(file('build/'+name+'.wasm'))
const gmodule=wasm('game')
const m=new WebAssembly.Instance(wasm('frame-chain')).exports
const heap=Buffer.from(m.memory.buffer)
const moon=1,lane=2,craft=3,coast=4,cape=5,haven=6,mill=7
const point=0,table=64
const I=[1,0,0,0,1,0,0,0,1],zero=[0,0,0]
const norm=a=>Math.hypot(...a)
const minus=(a,b)=>a.map((v,i)=>v-b[i])
const unit=a=>a.map(x=>x/norm(a))
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
function site(id,x,y){
  // Nonrotating sphere. Use the fixed aiming point and local east, north
  // and up from pilot.watt. The actual touchdown can be several metres away.
  const p=[x,y,Math.sqrt(10000**2-x*x-y*y)]
  const up=unit(p),east=unit([p[2],0,-p[0]]),north=cross(up,east)
  const axes=[east,north,up]
  return {id,p,axes,R:[0,1,2].flatMap(i=>axes.map(a=>a[i]))}
}
const beacons=[site(coast,56,56),site(cape,1500,-1200)]
const berths=[{id:haven,p:zero,R:I},{id:mill,p:[5600,0,0],R:I}]
let measured=0,refused=0,loads=0
function put(at,id,parent,t,data){
  heap.writeUInt32LE(id,at)
  heap.writeUInt32LE(parent,at+4)
  heap.writeBigInt64LE(t,at+8)
  data.forEach((v,i)=>heap.writeDoubleLE(v,at+16+8*i))
}
function read(root,active,target,at,expect){
  const before=Buffer.from(heap)
  const out=m.measure(point,table,2,root,active,target,at)
  assert.ok(heap.equals(before),'query wrote to caller memory')
  if(expect){
    assert(norm(minus(out,expect))<1e-9,'unexpected displacement or velocity')
    measured++
  }else{
    assert(out.every(Number.isNaN),'unresolved frame')
    refused++
  }
  return out
}
function compare(g,root,frames,at,state){
  const save=snapshot(g)
  const t=BigInt(at)
  put(point,craft,root,t,state)
  for(const [i,f] of frames.entries())put(table+160*i,f.id,root,t,[...f.p,...zero,...f.R,...zero])
  for(const {id,p,axes} of frames){
    const d=minus(state.slice(0,3),p),v=state.slice(3)
    const project=a=>axes?axes.map(axis=>dot(axis,a)):a
    const got=read(root,craft,id,t,[...project(d),...project(v)])
    // Changing the selected target cannot move the point. Invert the
    // transform independently, including the sign of the local north axis.
    for(const a of [d,v])assert(Math.abs(norm(project(a))-norm(a))<1e-9)
    if(axes){
      const other=frames.find(f=>f.id!==id)
      put(point,craft,id,t,got)
      const delta=minus(state.slice(0,3),other.p)
      read(root,craft,other.id,t,[...other.axes.map(a=>dot(a,delta)),...other.axes.map(a=>dot(a,v))])
      put(point,craft,root,t,state)
    }
    read(root,craft,id,t+1n)
    read(root,craft+100,id,t)
  }
  // The legacy planner's 0 has no physical resolver. Neither the saved
  // berth nor a shared body name supplies the missing orbital transform.
  for(const id of root===moon?[0,haven,mill]:[0,coast,cape])read(root,craft,id,t)
  assert.deepEqual(snapshot(g),save)
}
function cold(bytes){
  const g=new WebAssembly.Instance(gmodule).exports
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
  loads++
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert(actionIds(g).includes(id),'unavailable '+id)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
function step(g,n){ for(let i=0;i<n;i++)g.update(0) }
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const state=g=>Array.from(flight(g).slice(0,6))
// Exact differences only across an observed, bounded transition with no
// history wrap. The starting save does not supply an absolute system epoch.
function interval(start,g,expected){
  const elapsed=word(g,0)-start.C+word(g,7102484)-start.H+tick(g)-start.F
  assert.equal(elapsed,expected)
  return elapsed
}
function observe(g,start,expected){
  assert.equal(g.system_id(),0)
  assert([1,2,4].includes(stage(g)))
  const elapsed=interval(start,g,expected)
  compare(g,moon,beacons,elapsed,state(g))
}
const sites=[
  [931,'land-berth','97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8',3368,0],
  [932,'air-port-3','55e59ed568b6da233816a642d8c4a3676b9f1a1fdc4a8c4b990a802ff30009f1',4157,78508]
]
// The diagnostic pins the current failure. The separate negative gate
// requires preservation. Neither mode can approve a positive capture.
const strict=process.argv[2]==='--require-no-instant-return'
assert.equal(process.argv.length,strict?3:2)
const gaps=[]
const accounts=g=>[word(g,0),word(g,7102484),tick(g),word(g,100),word(g,140),word(g,144),
  g.life_seconds(),g.life_fault(),...state(g),flight(g)[12],flight(g)[13]]
for(const [launch,name,digest,down,history] of sites){
  const bytes=Uint8Array.from(file('build/'+name+'.sav'))
  assert.equal(sha(bytes),digest)
  const g=cold(bytes)
  const start={C:word(g,0),H:word(g,7102484),F:tick(g)}
  const delay=launch===931?0:72000
  assert.deepEqual(start,{C:4551,H:history-delay,F:0})
  act(g,99,101,930)
  if(launch===932){
    act(g,995,1182,1182)
    assert.deepEqual(snapshot(g),bytes)
  }
  interval(start,g,0)
  act(g,launch)
  assert.deepEqual(Array.from(flight(g).slice(6,9)),beacons[launch-931].p)
  observe(g,start,delay)
  step(g,down-1)
  assert.equal(stage(g),1)
  observe(g,start,delay+down-1)
  step(g,1)
  assert.deepEqual([stage(g),tick(g)],[3,down])
  // A landed flight retains a contact velocity report. Do not feed it
  // into a motion estimate while the ship is stationary on the surface.
  act(g,936)
  step(g,2979)
  assert.equal(stage(g),2)
  observe(g,start,delay+down+2979)
  const control=cold(snapshot(g))
  act(control,934)
  const reserve=flight(g)[12]
  step(g,1)
  step(control,1)
  assert.deepEqual(state(g),state(control))
  assert.equal(flight(g)[12],reserve)
  assert.deepEqual([stage(g),tick(g),word(g,0),word(g,7102484)],[4,down+2980,4551,history])
  assert.equal(g.wx_time(),4551+history+tick(g))
  const held=snapshot(g)
  const duration=delay+down+2980
  observe(g,start,duration)
  step(g,60)
  assert.deepEqual(snapshot(g),held)
  const manual=cold(held)
  act(manual,998)
  assert.deepEqual(state(manual),state(g))
  assert.equal(tick(manual),tick(g))
  const before=snapshot(manual)
  const resumed=cold(before)
  step(manual,1)
  step(resumed,1)
  assert.deepEqual(snapshot(resumed),snapshot(manual))
  assert.equal(tick(resumed),tick(g)+1)
  assert.equal(flight(resumed)[12],reserve)
  observe(resumed,start,duration+1)
  const exit=cold(held)
  const air=[exit.life_seconds(),exit.life_fault()]
  assert.deepEqual(air,launch===932?[0,4]:[180,0])
  const prior=accounts(exit)
  act(exit,1181)
  const immediate=accounts(exit)
  const status=stage(exit)
  const result=cold(snapshot(exit))
  assert.deepEqual(accounts(result),immediate,'immediate and restored physical records differ')
  assert.equal(stage(result),status)
  interval(start,result,duration)
  const after=[result.life_seconds(),result.life_fault()]
  const kept=[1,4].includes(status) && immediate.every((x,i)=>Object.is(x,prior[i]))
  if(!kept)gaps.push(launch)
  if(!strict){
    assert.deepEqual(immediate.slice(0,3),[4551,history+down+2980,0])
    assert.equal(status,0)
    assert.deepEqual(after,launch===932?[60,0]:[180,0])
  }
  console.log({launch,down,duration,hold:sha(held),F:tick(g),reserve,air,after,Fafter:tick(result),kept})
}
// Existing lane coordinates only. These identity axes measure the local
// velocity match. No inference about the socket's true orbital attitude.
for(const port of [0,2]){
  const g=cold(Uint8Array.from(file('build/charter-ready-'+port+'.sav')))
  // Approach IDs 3/1 refer to the current course. Port IDs 0/2 are
  // physical attachment state after an authorized capture.
  assert.equal(g.course_idle(),0)
  assert.equal(g.course_port(),port===0?3:1)
  assert.equal(g.dock_ready(),1)
  const v=new DataView(g.memory.buffer)
  const pose=[64,72,148,80,88,156].map(a=>v.getFloat64(a,true))
  compare(g,lane,berths,word(g,0),pose)
  const at=BigInt(word(g,0))
  const target=berths[port/2]
  const relative=read(lane,craft,target.id,at,[...minus(pose.slice(0,3),target.p),...pose.slice(3)])
  assert(norm(relative.slice(0,3))<2)
  assert(Math.abs(norm(relative.slice(3))-1.913357)<1e-6)
  assert.equal(g.berth_status(),4)
  act(g,15)
  assert.equal(word(g,44),port)
  assert.deepEqual(snapshot(g),Uint8Array.from(file('build/charter-arrival-'+port+'.sav')))
}
console.log({measured,refused,loads,unresolvedReturns:gaps})
assert.deepEqual([measured,refused,loads],[46,84,14])
if(strict)assert.deepEqual(gaps,[],'End Sortie bypassed a physical capture')
else assert.deepEqual(gaps,[931,932],'review the pinned negative witness')
