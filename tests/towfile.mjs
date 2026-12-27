// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Synthetic, structurally valid transactions on the maximum real v10
// campaign. No time steps here. The real planner and flight tests own
// reachability, consent and actual contact with the moving port.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,importSave,continueSave} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const saved=g=>Buffer.from(snapshot(g))
const file=name=>readFileSync(new URL('fixtures/'+name+'.sav',import.meta.url))
const original=file('return-max'), legacy=file('timeline-contact')
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(hash(original),'ea84faa5d5aaddb65e13a4403d175b8747c35b9391e823752ea6885d8a2f6912')
const inner=Buffer.concat([original.subarray(0,-100),original.subarray(-36)])
const p=inner.length, footer=p-36, pose=footer-56, far=pose-5216, ship=far+2304
const E=401738n,F=329738
assert.equal(p,10820)
assert.equal(inner.readUInt32LE(ship+124),F)
inner.set([1,0,1,0],footer+24) // extinguish pilot orders and take manual control
reseal(inner)
const sample=fresh()
assert.equal(importSave(sample,inner),1)
assert.ok(saved(sample).equals(inner))
assert.equal(sample.timeline_now(),E)
const mass=sample.refit_mass()+40*inner.readUInt32LE(52)
const [x,z,u,w]=[0,1,2,3].map(i=>sample.system_body(4,E,i))
const put=(b,at,v)=>v.forEach((v,i)=>b.writeDoubleLE(v,at+8*i))
const layers=[[2,540],[3,772],[4,1416],[6,far+4100],[7,far+4172],[8,far+4184],[9,pose],[10,p]]
function seal(b,broken=0){
  for(const [v,end] of [...layers,[11,b.length]]){
    b.writeUInt32LE(v,28)
    reseal(b.subarray(0,end))
    if(v===broken)b[end-1]^=1
  }
  return b
}
function edit(b,change){
  const copy=Buffer.from(b)
  change(copy)
  return seal(copy)
}
const meet=273530,turn=314696,gate=587696,end=598496
function order(long,age=0,coupled=false){
  const size=long?304:176
  const b=Buffer.concat([inner,Buffer.alloc(size)])
  const d=b.length-16
  b.writeBigUInt64LE(E-BigInt(age),p)
  b.writeUInt16LE(mass,p+8)
  b.writeUInt16LE(990,p+10)
  b.writeUInt16LE(inner.readUInt32LE(far+3584),p+12)
  b.set([4,1],p+14)
  const dates=long?[meet,turn,end]:[900,900,1980]
  dates.forEach((v,i)=>b.writeUInt32LE(v,p+16+i*4))
  const pending=age+1===dates[0]||age+1===(long?gate:dates[2])
  b.set([coupled?2:1,0,long?4:0,+pending],p+28)
  b.writeDoubleLE(age?600:800,p+32)
  put(b,p+40,[x,0,z,u,0,w])
  inner.copy(b,p+88,ship,ship+48)
  if(age===dates[0])inner.copy(b,p+40,ship,ship+48)
  if(coupled){
    inner.copy(b,p+40,ship,ship+48)
    if(!long){
      b.writeUInt32LE(12,ship+120)
      b.writeUInt32LE(32,far+4004)
    }
  }
  if(long){
    // Modest synthetic command magnitudes. Preserve even signed zero in
    // both active and completed orders, independent of the current age.
    const windows=[[10800,11340],[meet-735,meet],[turn,turn+1828],[gate-378,gate]]
    windows.forEach(([a,z],i)=>{
      const q=p+136+i*32
      b.writeUInt32LE(a,q)
      b.writeUInt32LE(z,q+4)
      put(b,q+8,[1,-0,0.125])
    })
  }
  if(pending)put(b,d-24,[-0.5,-0,0.5])
  b.writeUInt16LE(size,d)
  b.set([1,long?2:1],d+2)
  b.writeUInt32LE(F-age,d+4)
  b.writeUInt32LE(10,d+8)
  return seal(b)
}
const max=order(true),near=order(false),coupled=order(true,meet,true)
assert.equal(max.length,11124)
assert.equal(near.length,10996)
const nested=Buffer.from(max.subarray(0,p))
nested.writeUInt32LE(10,28)
assert.ok(inner.equals(nested))
// Rebuild a legal, fully settled stage 13. A grant authorizes only the
// addressed hull, and a still-spinning pilot cannot be at this endpoint.
const angle=Math.atan2(sample.system_axis(E,1),sample.system_axis(E,0))
const matched=edit(order(false,1980,true),b=>{
  b[p+28]=3
  b.writeUInt32LE(13,ship+120)
  b.writeUInt32LE(49,far+4004)
  b.writeBigUInt64LE(E-90n,far+4008)
  for(const a of [ship,p+40])put(b,a,[x,0,z,u,0,w])
  put(b,pose,[Math.cos(angle/2),0,-Math.sin(angle/2),0,0,sample.system_axis(E,4),0])
})
if(process.argv.includes('--fixture'))writeFileSync('build/tow-max.sav',max)
let accepted=0,rejected=0
const live=fresh()
function accept(g,b,label){
  assert.equal(importSave(g,b),1,label)
  assert.ok(Buffer.from(g.memory.buffer,5440000,b.length).equals(b),label+' source')
  assert.ok(saved(g).equals(b),label+' repack')
  accepted++
}
for(const b of [max,near,coupled,order(true,meet-1),order(true,meet),
    order(false,899),order(false,900,true),order(false,1979,true),matched]){
  accept(live,b,'replace')
  const cold=fresh()
  continueSave(cold,b)
  assert.equal(cold.scene.value,49)
  assert.ok(saved(cold).equals(b),'cold Continue')
  assert.equal(cold.timeline_now(),E)
}
// Only whole ticks count near the signed limit. The current E can still
// be legal one step after losing enough room for the promised return.
function dispatch(q,f){
  const e=q*144000n+BigInt(f)-72000n
  const [a,z,u,w]=[0,1,2,3].map(i=>sample.system_body(4,e,i))
  return edit(max,b=>{
    b.writeBigUInt64LE(q,footer)
    b.writeUInt32LE(f,ship+124)
    b.writeBigUInt64LE(e,p)
    b.writeUInt32LE(f,p+292)
    put(b,p+40,[a,0,z,u,0,w])
  })
}
const Q=64051194670548n
const edge=Number(9223372032559808767n-Q*144000n)-28826-end
const last=dispatch(Q,edge)
accept(live,last,'last full return under history limit')
assert.equal(live.timeline_now(),9223372032559808767n-100826n-BigInt(end))
accept(live,dispatch(1n,0xffffffff-end),'last full return under F limit')
const idle=g=>assert.equal(new Uint8Array(g.memory.buffer,5451352,296).some(Boolean),false)
const paused=fresh()
continueSave(paused,max)
paused.suspend()
assert.equal(paused.scene.value,2)
assert.equal(importSave(paused,matched.subarray(0,-1)),0)
assert.ok(saved(paused).equals(max))
accept(paused,original,'older while paused')
idle(paused)
accept(paused,matched,'matched while paused')
paused.init(1)
idle(paused)
for(const b of [original,legacy,file('flight-v2')]){
  accept(live,max,'set active')
  assert.equal(importSave(live,b),1,'older replacement')
  const other=fresh()
  assert.equal(importSave(other,b),1)
  assert.ok(saved(live).equals(saved(other)),'no stale tug')
  idle(live)
}
accept(live,near,'short active control')
const liveState=Buffer.from(new Uint8Array(live.memory.buffer,5451200,744))
function refuse(label,b,n=b.length){
  new Uint8Array(live.memory.buffer,5440000,b.length).set(b)
  assert.equal(live.unpack(n),0,label)
  assert.ok(Buffer.from(live.memory.buffer,5440000,b.length).equals(b),label+' caller bytes')
  assert.ok(Buffer.from(live.memory.buffer,5451200,744).equals(liveState),label+' active and scratch')
  assert.equal(live.timeline_now(),E,label+' epoch')
  assert.ok(saved(live).equals(near),label+' live state')
  rejected++
}
for(const [v] of [...layers,[11]])refuse('v'+v+' checksum',seal(Buffer.from(max),v))
for(const n of [-1,0,179,180,9344,10884,10996,11123,11125,0x7fffffff])refuse('size '+n,max,n)
for(const [i,name] of [[0,'E'],[8,'kg'],[10,'tug'],[12,'rig'],[14,'provider'],[15,'registration'],
    [16,'meeting'],[20,'turn'],[24,'end'],[28,'phase'],[29,'tariff'],[30,'count'],[31,'trim'],
    [136,'first tick'],[264,'spent trim'],[288,'size'],[290,'profile'],[291,'controller'],[292,'F'],[296,'inner']]){
  refuse(name,edit(max,b=>b[p+i]^=1))
}
for(const [at,value] of [[32,800.01],[32,-1],[32,NaN],[40,x+1],[64,NaN],[88,Infinity],
    [112,-Infinity],[144,8],[208,4],[240,-Infinity]]){
  refuse('f64 '+at,edit(max,b=>b.writeDoubleLE(value,p+at)))
}
refuse('simultaneous pilot orders',edit(max,b=>b.set([1,2,1,2],footer+24)))
refuse('aborted pilot',edit(max,b=>b[footer+25]=3))
refuse('other station',edit(max,b=>b[footer+24]=3))
refuse('one tick short in F',dispatch(1n,0x100000000-end))
refuse('one tick short in history',dispatch(Q,edge+1))
refuse('one tick lost above 2^53',edit(last,b=>b[p]^=1))
refuse('zero date',edit(near,b=>b.writeUInt32LE(0,p+16)))
refuse('negative elapsed',edit(near,b=>b.writeUInt32LE(F+1,p+164)))
refuse('early clamp',edit(near,b=>b[p+28]=2))
refuse('short with orders',edit(near,b=>b[p+30]=4))
refuse('overlapping orders',edit(max,b=>b.writeUInt32LE(11339,p+168)))
refuse('unfunded',edit(order(true,1),b=>b.writeDoubleLE(1,p+32)))
refuse('missing trim',edit(order(true,meet-1),b=>b.fill(0,p+264,p+288).writeUInt8(0,p+31)))
refuse('trim over force',edit(order(false,1979,true),b=>b.writeDoubleLE(4,p+136)))
refuse('late trim',edit(order(false,900,true),b=>b[p+31]=1))
refuse('refilled budget despite spent burns',edit(coupled,b=>b.writeDoubleLE(800,p+32)))
refuse('missed intercept',edit(order(true,meet),b=>b.writeDoubleLE(100,p+88)))
refuse('missed exit',order(true,10800))
refuse('incorrect carried motion',edit(coupled,b=>b[p+40]^=1))
refuse('incorrect measured departure',edit(coupled,b=>b[p+88]^=1))
refuse('premature receipt',edit(coupled,b=>b[p+28]=3))
refuse('unstable socket',edit(matched,b=>b.writeDoubleLE(1e-4,pose+32)))
refuse('still drifting',edit(matched,b=>{
  for(const a of [ship,p+40])b.writeDoubleLE(0.001,a+32)
}))
refuse('unsettled',edit(matched,b=>{
  for(const a of [ship,p+40])b.writeDoubleLE(0.001,a+8)
}))
refuse('late request',edit(matched,b=>b.writeBigUInt64LE(E-89n,far+4008)))
refuse('early request',edit(matched,b=>b.writeBigUInt64LE(E-1081n,far+4008)))
refuse('wrong registration',edit(matched,b=>b.writeUInt32LE(53,far+4004)))
refuse('premature stage 13',edit(matched,b=>b[p+28]=2))
console.log('PASS active tow envelopes, nested atomic reads',{accepted,rejected,max:hash(max)})
