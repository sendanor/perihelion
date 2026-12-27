// FL06 v1, test only. Compare observations without assigning a parent orbit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const probe=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/relative-motion.wasm'))).exports
const heap=new DataView(probe.memory.buffer)
const bytes=new Uint8Array(heap.buffer)
const ship=64,point=65536-64
const zero=[0,0,0], axes=[0,1,2,3,4,5]
// Local test handles with disjoint namespaces. Never saved in a campaign.
// Frame IDs include the time convention, not just the parent body's name.
const moon=1,lane=2,craft=10,nacre=11,vesper=12,haven=13,mill=14
const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const norm=v=>Math.hypot(...v)
let count=0,rejected=0,spinChecks=0
function sample(at,id,frame,tick,xyzv) {
  heap.setUint32(at,id,true)
  heap.setUint32(at+4,frame,true)
  heap.setBigInt64(at+8,BigInt(tick),true)
  for(const i of axes)heap.setFloat64(at+16+i*8,xyzv[i],true)
}
const query=(id,t,spin=zero,a=ship,b=point)=>axes.map(i=>probe.relative(a,b,craft,id,BigInt(t),...spin,i))
function deny(...args) {
  const prior=bytes.slice()
  assert(query(...args).every(Number.isNaN))
  assert.deepEqual(bytes,prior)
  rejected++
}
function read(id,t,actual,expected,spin=zero) {
  const velocity=query(id,t,spin)
  assert(norm(sub(velocity.slice(0,3),expected.slice(0,3)))<1e-10)
  assert(norm(sub(velocity.slice(3),expected.slice(3)))<1e-10)
  assert.deepEqual(bytes,actual)
  count++
  return velocity
}
function badInputs(){
  // Both headers can look valid after one row overwrites the other's
  // velocity components. A 64-byte interval must not own two samples.
  for(const delta of [16,24,32,40,48,56,63,64,65]){
    for (const [a,b] of [[0,delta],[delta,0]]){
      for(const t of [1n,2n**31n,2n**53n+1n]){
        bytes.fill(0)
        sample(0,a===0?craft:nacre,moon,t,[1,2,3,4,5,6])
        sample(delta,a===0?nacre:craft,moon,t,[6,5,4,3,2,1])
        if(delta<64)deny(nacre,t,zero,a,b)
        else assert.deepEqual(query(nacre,t,zero,a,b),[-5,-3,-1,1,3,5].map(x=>a===0?x:-x))
      }
    }
  }
  const last=2n**63n-1n
  const p=[-13,5,21,-4,9,7],q=[12,15,0,2,1,-1]
  function bind(){
    sample(ship,craft,moon,last,p)
    sample(point,nacre,moon,last,q)
  }
  bind()
  read(nacre,last,bytes.slice(),sub(p,q))
  deny(0,last)
  deny(vesper,last)
  deny(nacre,last-1n)
  deny(nacre,-1n)
  deny(nacre,last,zero,point,ship)
  deny(nacre,last,zero,ship,point+1)
  deny(nacre,last,zero,-1,point)
  assert(Number.isNaN(probe.relative(ship,point,craft,nacre,last,...zero,6)))
  for(const pos of [ship,point]){
    for(const [offset,bad] of [[0,0],[4,0],[4,lane],[8,last-1n]]){
      bind()
      if(offset===8)heap.setBigInt64(pos+8,bad,true)
      else heap.setUint32(pos+offset,bad,true)
      deny(nacre,last)
    }
    for(const i of axes){
      for(const value of [NaN,Infinity,-Infinity]){
        bind()
        heap.setFloat64(pos+16+8*i,value,true)
        deny(nacre,last)
      }
    }
  }
  bind()
  heap.setUint32(ship,craft+100,true)
  deny(nacre,last)
  heap.setUint32(ship,nacre,true)
  deny(nacre,last)
  bind()
  for(let i=0;i<3;i++)deny(nacre,last,zero.map((x,j)=>i===j?NaN:x))
  heap.setFloat64(ship+16,Number.MAX_VALUE,true)
  heap.setFloat64(point+16,-Number.MAX_VALUE,true)
  deny(nacre,last)
}

// A rotation of the coordinate axes is a unit test, not a spin assigned
// to either platform. Differentiate the transformed offset numerically.
// Cyclic permutations exercise all three components, including cross terms.
function rotating(id,t,body,anchor,spin) {
  const d=sub(body,anchor),r=d.slice(0,3),v=d.slice(3)
  const k=norm(spin),n=spin.map(x=>x/k)
  const h=1e-4
  function offset(dt){
    const p=r.map((x,i)=>x+dt*v[i])
    const c=Math.cos(k*dt),s=Math.sin(k*dt)
    const axial=n.reduce((sum,x,i)=>sum+x*p[i],0)
    return p.map((x,i)=>{
      const j=(i+1)%3,l=(i+2)%3
      return x*c+(1-c)*n[i]*axial+s*(p[j]*n[l]-p[l]*n[j])
    })
  }
  const estimate=sub(offset(h),offset(-h)).map(v=>v/(2*h))
  const result=query(id,t,spin)
  assert(norm(sub(result.slice(3),estimate))<2e-7)
  assert.deepEqual(result.slice(0,3),r)
  spinChecks++
}
export function localOrbit(g,phase,track,pose,target,period){
  const id=track===1?nacre:vesper
  const t=BigInt(phase),p=Array.from(pose.slice(0,6))
  const save=snapshot(g)
  sample(ship,craft,moon,t,p)
  sample(point,id,moon,t,target)
  const exact=sub(p,target)
  read(id,t,bytes.slice(),exact)
  // Rotate the basis for a differential check at the measured track rate.
  const rate=2*Math.PI*60/period
  for(const w of [[rate,0,0],[0,rate,0],[0,0,rate],[rate,-rate,rate]])
    rotating(id,t,p,target,w)
  deny(track===1?vesper:nacre,t)
  deny(id,t+1n)
  deny(mill,t)
  sample(point,id,moon,t+1n,target)
  deny(id,t)
  // A known system and a docked origin do not align different frames.
  sample(point,mill,lane,t,[5600,0,0,0,0,0])
  deny(mill,t)
  sample(point,haven,lane,t,[0,0,0,0,0,0])
  deny(haven,t)
  // Galilean covariance. Use the actual platform sample as a common
  // position and velocity offset. This describes no new geography.
  sample(ship,craft,moon,t,add(p,target))
  sample(point,id,moon,t,add(target,target))
  read(id,t,bytes.slice(),exact)
  assert.deepEqual(snapshot(g),save)
}
export function localBerths(core,berth){
  const reload=data=>{
    const g=new WebAssembly.Instance(core).exports
    continueSave(g,data)
    assert.deepEqual(snapshot(g),data)
    return g
  }
  const act=(g,...ids)=>{
    for(const id of ids){
      g.frame(0)
      assert(actionIds(g).includes(id),'unavailable '+id)
      g.site_touch(g.scene.value,id,g.site_epoch.value)
    }
  }
  const compare=(g,id)=>{
    const view=new DataView(g.memory.buffer)
    const p=[64,72,148,80,88,156].map(a=>view.getFloat64(a,true))
    const t=BigInt(view.getUint32(0,true))
    const end=[id===haven?0:5600,0,0,0,0,0]
    sample(ship,craft,lane,t,p)
    sample(point,id,lane,t,end)
    const d=read(id,t,bytes.slice(),sub(p,end))
    deny(id===haven?mill:haven,t)
    return [norm(d.slice(0,3)),norm(d.slice(3))]
  }
  let g=reload(berth)
  for(const id of [haven,mill]){
    act(g,99,108,619,620,752,757)
    g.key(7)
    for(let i=0;i<4108;i++)g.update(0)
    const [range,speed]=compare(g,id)
    assert(range<2 && speed>2)
    const early=snapshot(g)
    g.key(1)
    assert.deepEqual(snapshot(g),early)
    act(g,17)
    g.update(0)
    const ready=snapshot(g)
    const close=compare(g,id)
    assert(close[0]<2 && close[1]<2)
    assert.equal(g.dock_ready(),1)
    const changed=reload(ready)
    changed.key(22)
    assert.equal(changed.dock_ready(),0)
    changed.key(22)
    assert.equal(changed.dock_ready(),1)
    assert.deepEqual(compare(changed,id),close)
    const noPermit=snapshot(changed)
    act(changed,15)
    assert.equal(changed.scene.value,64)
    assert.deepEqual(snapshot(changed),noPermit)
    g=reload(ready)
    act(g,15)
    const captured=snapshot(g)
    assert.equal(captured[44],id===haven?0:2)
    g=reload(captured)
    act(g,99,108,619,620,753)
    g=reload(snapshot(g))
    assert.equal(g.passage_cash(),id===haven?140:180)
  }
  assert.equal(count,86)
  assert.equal(spinChecks,160)
  badInputs()
  assert.equal(rejected,345)
  console.error(JSON.stringify({measurements:count,rotations:spinChecks,refusals:rejected,berths:2}))
}
