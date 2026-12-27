// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Boundary probes, not a fitted flight. Re-seal the tracked return fixture
// before Continue. From that point use only player controls and game saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {flight,stage,tick} from './lander-state.mjs'
import {createHash} from 'node:crypto'
import {snapshot,continueSave,actionIds,importSave,textRuns} from './game-io.mjs'
import {excursionOffset,reseal,resealFlight6} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const original=readFileSync(new URL('fixtures/return-max.sav',import.meta.url))
const packed=g=>Buffer.from(snapshot(g))
function cold(b){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,b)
  assert.ok(packed(g).equals(b),'changed on Continue')
  assert.equal(g.scene.value,49)
  return g
}
const master=cold(original),epoch=master.timeline_now()
const pose=original.length-36-64-56,inner=Buffer.from(original.subarray(0,pose))
inner[28]=9
const far=excursionOffset(inner),L=far+2304,F=original.readUInt32LE(L+124)
assert.equal(original.length,10884)
assert.deepEqual([...original.subarray(-12,-8)],[1,2,1,2])
const center=(id,e)=>[0,1,2,3].map(i=>master.system_body(id,e,i))
const radius=id=>id===2?10000:40000
const word=(g,k)=>new DataView(g.memory.buffer).getUint32(k,true)
const reserve=flight(master)[12]
function relative(g,id){
  const [x,z,u,w]=center(id,g.timeline_now())
  const [a,b,c,d,e,f]=flight(g)
  return [a-x,b,c-z,d-u,e,f-w]
}
function seed(id,height,speed,mode=3,tangent=0,wind=false){
  // At the +Y pole lunar wind vanishes. Keep both future instructions
  // for the guided coast, or clear them for the aborted or manual variant.
  const b=mode===2?Buffer.from(original):Buffer.concat([original.subarray(0,pose+56),original.subarray(-36)])
  const [x,z,u,w]=center(id,epoch)
  const r=radius(id)+height
  const p=wind?[x,0,z+r,u,0,w+speed]:[x,r,z,u+tangent,speed,w]
  p.forEach((a,i)=>b.writeDoubleLE(a,L+8*i))
  b.fill(0,pose,pose+56).writeDoubleLE(1,pose)
  b.set([mode===0?0:1,mode,1,mode===2?2:0],b.length-12)
  return seal(b)
}
function seal(b){
  resealFlight6(b.subarray(0,far+4100))
  for(const [v,end] of [[7,far+4172],[8,far+4184],[9,pose],[10,b.length]]){
    b[28]=v
    reseal(b.subarray(0,end))
  }
  return b
}
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
function choices(g){g.frame(0);return actionIds(g)}
function press(g,id){
  assert.ok(choices(g).includes(id),'missing action '+id)
  g.touch_action(g.scene.value,id)
}
function stillFlying(g){
  assert.equal(g.scene.value,49)
  assert.equal(stage(g),11)
  assert.equal(g.timeline_now()-epoch,BigInt(tick(g)-F))
  for(const k of [0,44,100,140])assert.equal(word(g,k),word(master,k)) // campaign, lane, tank, depot
  assert.equal(g.life_fault(),2)
  assert.ok(g.life_seconds()<=master.life_seconds())
  const b=packed(g)
  assert.ok(!choices(g).includes(1215))
  g.touch_action(49,1215)
  assert.ok(packed(g).equals(b),'unavailable docking command')
  return cold(b)
}

// One real forward impulse, with and without air. Check the first drift
// independently at +Y, where wind is zero and both centres are in XZ.
for(const [id,h] of [[1,600],[2,1201],[2,1200],[2,1199],[2,600]]){
  const g=cold(seed(id,h,-200,0)),r=radius(id)+h
  const drag=id===2?0.00012*200**2*Math.max(0,1-h/1200)**2:0
  const gm=[0,9.6e9,1.5e8]
  const pull=gm[id]/r**2+gm[3-id]*r/Math.hypot(283397.3478922173,r)**3
  g.update(128)
  const p=flight(g)
  close(p[1],r-200/60+(drag-pull)/7200,1e-10)
  close(p[13],flight(master)[13]*0.999+200*drag/60,1e-10)
  close(p[12],reserve-8/60,1e-12)
  assert.deepEqual([...p.slice(9,12)],[8,0,0])
  stillFlying(g)
}
// At +Z the same lunar air has a real +X wind. Weather has its own phase.
{
  const g=cold(seed(2,600,-200,3,0,true)),t=g.wx_time()
  const level=Math.floor(680*(1-Math.abs(t-81000)/24000)),a=t%240/120
  const wind=0.5*level/1000*(14+10*a*(2-a))
  assert.ok(wind>0)
  g.update(0)
  close(flight(g)[13],0.999*flight(master)[13]+0.00012*0.25*Math.hypot(200,wind)**3/60,1e-9)
  stillFlying(g)
}

for(const id of [1,2]){
  const r=radius(id)
  // Exact contact at 2 m/s has no damage. Only inward motion rebounds.
  for(const speed of [-2,2]){
    const g=cold(seed(id,0,speed,0))
    g.update(0)
    const [,y,,,v]=relative(g,id)
    if(speed<0){
      assert.equal(y,r)
      assert.equal(v,0.5)
    }else assert.ok(y>r&&v>1.8)
    assert.equal(word(g,108),word(master,108)+2)
    stillFlying(g)
  }
  // 15 cm above the surface, moving cross-track at 8 m/s. Compare an
  // explicit abort against pending guidance and an untargeted manual ship.
  const cancelled=cold(seed(id,0.15,-24,2,8))
  press(cancelled,936)
  assert.ok(packed(cancelled).equals(seed(id,0.15,-24,3,8)))
  for(const mode of [0,2,3]){
    const g=cold(seed(id,0.15,-24,mode,8))
    g.update(0)
    const [x,y,z,u,v,w]=relative(g,id)
    close(Math.hypot(x,y,z),r,1e-8)
    close(x,0.05,0.001)
    close(u,6,0.001)
    close(v,6,0.01)
    close(w,0,1e-6)
    assert.equal(flight(g)[12],reserve)
    assert.deepEqual([...packed(g).subarray(-12,-8)],[mode===0?0:1,3,1,0])
    const power=word(g,108),resume=stillFlying(g)
    assert.ok(power<word(master,108))
    g.update(0)
    resume.update(0)
    assert.ok(packed(resume).equals(packed(g)))
    assert.ok(relative(g,id)[1]>r && word(g,108)>power,'second debit on departure')
  }
  // With two real future burns, coast at 128x. Stop batching on the
  // first tick inside 1200 m. Check the physical hit before ignition.
  const b=seed(id,1490,-110,2),fast=cold(b),slow=cold(b)
  for(let i=0;i<4;i++)press(fast,1180)
  fast.update(0)
  assert.equal(tick(fast)-F,128)
  fast.update(0)
  const elapsed=tick(fast)-F
  assert.ok(elapsed>128&&elapsed<256)
  const height=g=>Math.hypot(...relative(g,id).slice(0,3))-r
  while(tick(slow)<tick(fast)-1)slow.update(0)
  assert.ok(height(slow)>1200)
  slow.update(0)
  assert.ok(height(slow)<=1200&&!choices(fast).includes(1180))
  assert.ok(packed(slow).equals(packed(fast)))
  const resumed=stillFlying(fast)
  fast.touch_action(49,1180) // stale fast-time control
  while(flight(slow)[4]<0 && tick(slow)-F<1000){
    slow.update(0)
    fast.update(0)
    resumed.update(0)
    assert.equal(tick(fast),tick(slow))
  }
  assert.ok(flight(slow)[4]>0)
  close(height(slow),0,1e-8)
  assert.equal(flight(slow)[12],reserve)
  assert.ok(packed(fast).equals(packed(slow)))
  assert.ok(packed(resumed).equals(packed(slow)))
  stillFlying(resumed)
  console.log('PASS swept body',id,{elapsed,contact:tick(slow)-F})
}

// Full manual thrust while turning. At F329763 v47 wrote a force one
// spacing above 8 and could no longer read the flight it had just saved.
const reader=new WebAssembly.Instance(code).exports
const hash=b=>createHash('sha256').update(b).digest('hex')
function roundTrip(bytes){
  assert.equal(importSave(reader,bytes),1,'refused own save at F'+bytes.readUInt32LE(L+124))
  assert.ok(packed(reader).equals(bytes),'repacked new bytes')
}
function reject(g,b){
  const before=packed(g)
  assert.equal(importSave(g,b),0)
  assert.ok(Buffer.from(g.memory.buffer,5440000,b.length).equals(b),'rejected input changed')
  assert.ok(packed(g).equals(before),'live flight changed')
}
for(const mask of [129,130,149,154,85]){
  const g=cold(original)
  let spent=0
  for(let i=1;i<=300;i++){
    g.update(mask)
    const b=packed(g),[x,y,z]=flight(g).slice(9,12)
    if(i===25&&mask===129){
      // Reconstruct the exact archived record with the v47 report.
      const old=Buffer.from(b)
      const burn=[4.705032497885739,-4.355053667836598,4.784994957583769]
      burn.forEach((v,j)=>old.writeDoubleLE(v,L+72+j*8))
      seal(old)
      assert.equal(hash(old),'47653104f711f5348a87daa2bdc8a05ed3652b132c4c32ffc138ee3f7314517f')
      roundTrip(old)
      const tooMuch=Buffer.from(old).fill(0,L+72,L+96)
      tooMuch.writeDoubleLE(8.000000000000004,L+72)
      reject(g,seal(tooMuch))
      const warm=cold(old),fresh=cold(b)
      warm.update(0)
      fresh.update(0)
      assert.ok(packed(warm).equals(packed(fresh)))
    }
    const a=Math.sqrt(x*x+(y*y+z*z))
    assert.ok(a<=8&&a>7.99999999999998,'incorrect delivered thrust at '+tick(g))
    spent+=a/60
    close(flight(g)[12],reserve-spent,1e-11)
    assert.equal(tick(g),F+i)
    roundTrip(b)
  }
}
console.log('PASS five manual takeovers, 1500 cold reads and v47 one-spacing report')

// Opposite orders with exactly enough reserve. Each partial burn must
// remain payable after a cold read. No historical tolerance on commands.
function exactPair(a,f=F){
  const b=Buffer.from(original)
  b.writeUInt32LE(f,L+124)
  b.writeDoubleLE(4*a,L+96)
  for(const [p,t,x] of [[pose+56,f,a],[pose+88,f+120,-a]]){
    b.fill(0,p,p+32)
    b.writeUInt32LE(t,p)
    b.writeUInt32LE(t+120,p+4)
    b.writeDoubleLE(x,p+8)
  }
  return seal(b)
}
for(const a of [7,7.25,8]){
  const b=exactPair(a)
  let g=cold(b)
  const short=Buffer.from(b)
  short.writeDoubleLE(4*a-4e-15,L+96)
  reject(g,seal(short))
  reject(g,exactPair(8.000000000000002))
  for(let i=1;i<=240;i++){
    g.update(0)
    const data=packed(g)
    assert.equal(tick(g),F+i)
    assert.equal(data.at(-9),i<120?2:i<240?1:0)
    assert.equal(flight(g)[12],a*(240-i)/60)
    close(Math.hypot(...flight(g).slice(9,12)),a,1e-13)
    roundTrip(data)
    if([4,119,120,121,239,240].includes(i))g=cold(data)
  }
  assert.deepEqual([...packed(g).subarray(-12,-8)],[1,3,1,0])
  g.hd.value=1
  assert.ok(!choices(g).includes(934))
  assert.ok(textRuns(g).some(s=>s.includes('DRIVE EMPTY')))
  assert.ok(!textRuns(g).some(s=>s.includes('THRUST')))
  const dry=packed(g),coast=cold(dry)
  g.key(7)
  g.touch_action(49,934)
  assert.ok(packed(g).equals(dry),'restored guidance without fuel')
  g.update(128)
  coast.update(0)
  assert.deepEqual(flight(g),flight(coast))
  assert.equal(flight(g)[12],0)
  assert.equal(tick(g),F+241)
  assert.deepEqual([word(g,100),word(g,140)],[word(master,100),word(master,140)])
}
// The current tick fits both files. Only the earlier plan finishes before
// the signed clock reserve runs out. Use H from the actual inner record.
const end=3*144000+32767-original.readUInt32LE(L+180)
function limit(f){
  const b=exactPair(7,f)
  b.writeBigUInt64LE(64051194670551n,b.length-36)
  return seal(b)
}
const edge=cold(limit(end-240))
reject(edge,limit(end-239))
for(let i=0;i<240;i++)edge.update(0)
assert.equal(tick(edge),end)
const stopped=packed(edge)
edge.update(0)
assert.equal(edge.scene.value,2)
assert.ok(packed(edge).equals(stopped))
roundTrip(stopped)
console.log('PASS 720 partial and completed burns, dry coasting, last recordable burn')
