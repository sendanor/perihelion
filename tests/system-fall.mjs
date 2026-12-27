// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Boundary probes, not a fitted flight. Re-seal the tracked return fixture
// before Continue. From that point use only player controls and game saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {flight,stage,tick} from './lander-state.mjs'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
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
