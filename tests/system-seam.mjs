// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Stage the two sides of the physical wheel seam through the ordinary
// v10 reader. No writing directly to an active game or steering its clock.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
import {flight,stage} from './lander-state.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const bytes=file(process.env.GAME_WASM||'build/game.wasm'),code=new WebAssembly.Module(bytes)
const source=file(new URL('./fixtures/timeline-contact.sav',import.meta.url))
const far=excursionOffset(source),land=far+2304,base=180+36*source.readUInt32LE(128)
const layers=[[2,base],[3,base+232],[4,base+876],[6,far+4100],[7,far+4172],[8,far+4184],[9,source.length]]
const e=442899n
const fresh=()=>new WebAssembly.Instance(code).exports
const g=fresh()
const save=g=>Buffer.from(snapshot(g))
function cold(b){
 const game=fresh()
 continueSave(game,b)
 assert.ok(save(game).equals(b))
 return game
}
function pose(ship,body,e){
 const [cx,cz,vx,vz]=[0,1,2,3].map(i=>g.system_body(body,e,i))
 const [a,b]=[0,1].map(i=>(body===4?1:-1)*g.system_axis(e,i))
 const spin=g.system_axis(e,4)
 const [x,y,z,dx,dy,dz]=ship
 const r=x-cx,s=z-cz,h=dx-vx-spin*s,k=dz-vz+spin*r
 return [a*r+b*s,y,-b*r+a*s,a*h+b*k,dy,-b*h+a*k]
}
function world(body,e,x,z){
 const [cx,cz]=[0,1].map(i=>g.system_body(body,e,i))
 const [a,b]=[0,1].map(i=>(body===4?1:-1)*g.system_axis(e,i))
 return [cx+a*x-b*z,0,cz+b*x+a*z]
}
function at(body,z0,z1){
 const p=world(body,e,125,z0),q=world(body,e+1n,126,z1)
 const gravity=accel(p,e)
 return [...p,...q.map((f,i)=>60*(f-p[i])-gravity[i]/120)]
}
function make(values){
 const p=source.length,h=p+56,b=Buffer.concat([source,Buffer.alloc(92)])
 b.writeUInt32LE(3,44)
 b.fill(0,64,100).fill(0,148,176).fill(0,base+132,base+228)
 b.fill(0,land,land+128).fill(0,far+4040,far+4044)
 values.forEach((v,i)=>b.writeDoubleLE(v,land+8*i))
 b.writeDoubleLE(339.5951830804301,land+96)
 b.writeUInt32LE(11,land+120)
 b.writeUInt32LE(191415,land+124)
 b.writeDoubleLE(1,p)
 b.writeBigUInt64LE(1n,h);b.writeBigUInt64LE(0xfedcba9876543210n,h+16)
 b.set([0,3,1,0],h+24);b.writeUInt32LE(9,h+28)
 for(const [version,end] of [...layers,[10,b.length]]){
  b.writeUInt32LE(version,28)
  reseal(b.subarray(0,end))
 }
 return b
}
function accel(p,t){
 const a=[0,0,0]
 for(const [id,gm] of [[1,9.6e9],[2,1.5e8]]){
  const [x,z]=[0,1].map(i=>g.system_body(id,t,i))
  const k=gm/Math.hypot(x-p[0],z-p[2])**3
  a[0]+=k*(x-p[0]);a[2]+=k*(z-p[2])
 }
 return a
}
function predict(p,t){
 const h=accel(p,t).map((a,i)=>p[i+3]+a/120)
 const q=h.map((v,i)=>p[i]+v/60)
 return [...q,...accel(q,t+1n).map((a,i)=>h[i]+a/120)]
}
const near=(x,v,d=1e-9)=>assert.ok(Math.abs(x-v)<d,x+' != '+v)
const power=g=>new DataView(g.memory.buffer).getUint32(108,true)
const entry=(body,t,p,q)=>g.system_entry(body,t,...p.slice(0,3),...q.slice(0,3))
function run(body,test,z0,z1){
 const iv=at(body,z0,z1),b=make(iv),a=cold(b),next=predict(iv,e)
 assert.equal(a.timeline_now(),e)
 assert.equal(stage(a),11)
 const f=entry(body,e,iv,next)
 const start=pose(iv,body,e),end=pose(next,body,e+1n)
 near(start[2],z0);near(end[2],z1)
 assert.equal(entry(7-body,e,iv,next),-1)
 const initial=power(a)
 a.update(0)
 const hit=save(a),pos=flight(a),actual=pose(pos,body,e+1n)
 assert.equal(a.timeline_now(),e+1n)
 if(test==='clear'){
  assert.equal(f,-1)
  end.forEach((v,i)=>near(actual[i],v))
 }else{
  near(f,(z0-334)/(z0-z1),test==='graze'?.005:1e-8)
  const contact=start.map((x,i)=>x+f*(end[i]-x))
  near(actual[0],contact[0]);near(actual[2],334)
  near(actual[3],contact[3]*.75)
  near(actual[5],-contact[5]*.25)
  assert.ok(actual[5]>0)
  assert.equal(power(a),initial+2-(test==='hard'?Math.floor(100*Math.abs(contact[5])):0))
  if(process.argv.includes('--wrong'))assert.equal(f,-1,'wrongly expected no moving contact')
 }
 const once=power(a),restart=cold(hit)
 // The next two chords leave the +Z side. Re-entering on the opposite
 // side is a different physical trajectory, not a separating control.
 for(let i=1n;i<=2n;i++){
  const t=e+i,prev=flight(a),free=predict(prev,t)
  assert.equal(entry(body,t,prev,free),-1)
  a.update(0);restart.update(0)
  assert.ok(save(a).equals(save(restart)))
  assert.equal(a.timeline_now(),t+1n)
  assert.equal(power(a),once+Number(i)*2)
  free.forEach((v,k)=>near(flight(a)[k],v))
  assert.ok(pose(flight(a),body,t+1n)[2]>334)
 }
 console.log(JSON.stringify({body,test,f,actual,power:[initial,once,power(a)],before:hash(b),first:hash(hit),separated:hash(save(a))}))
}
console.log('Wasm',hash(bytes))
for(const body of [4,3]){
 run(body,'graze',334+1e-8,334-1e-8)
 run(body,'clear',334+1e-8,334+1e-8)
 run(body,'hard',334.2,333.9)
}
console.log('PASS six moving seam chords and twelve separating cold steps')
