// Independently integrate an impulse, a ballistic arc and a second burn.
// All coordinates are in the lander's polar plane. No UI or campaign save.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'
const fresh=await orbitalModule('transfer',process.env.TRANSFER_WASM)
const g=fresh()
const tau=2*Math.PI,mu=150000000,q=40464
const radius=p=>Math.cbrt(mu*(p/(60*tau))**2)
const r0=radius(q)
const phase=(t,p,start)=>tau*(Number(t%BigInt(p))/p+start)
function reference(p,fast){
  const r=radius(p),l=2*r*r0/(r+r0),c=(r-r0)/(r+r0),s=fast*.08
  const h=Math.sqrt(mu*l)
  let seconds=0
  for(let i=0;i<8192;i++){
    const a=Math.PI*(i+.5)/8192
    const d=l/(1+c*Math.cos(a)+s*Math.sin(a))
    seconds+=d*d/h*Math.PI/8192
  }
  return Math.round(seconds*60)
}
let maxPosition=0,maxSpeed=0,samples=0
let maxRange=0,maxRelative=0
function intercept(id,fast,p,start,epoch,inbound=0){
  const span=g.span(id,fast)
  const next=(tick,api=g)=>api.window(id,fast,inbound,tick)
  const wait=next(epoch)
  if(!inbound)assert.equal(wait,g.wait(id,fast,epoch))
  assert.ok(wait>=0 && wait<=Math.ceil(p*q/(p-q)))
  const departure=epoch+BigInt(wait)
  const arrival=departure+BigInt(span)
  const a=inbound?phase(departure,p,start):phase(departure,q,-.125)
  const b=inbound?phase(arrival,q,-.125):phase(arrival,p,start)
  const miss=Math.atan2(Math.sin(b-a-Math.PI),Math.cos(b-a-Math.PI))
  assert.ok(Math.abs(miss)<=Math.PI*(1/q-1/p)+1e-12)
  assert.equal(next(departure),0)
  assert.equal(next(departure-1n),1)
  // The next window may land beyond the unsigned clock on the return leg.
  const orbit=Math.round((1+(inbound?-1:1)*miss/tau)*p*q/(p-q))
  assert.equal(next(departure+1n),arrival+BigInt(orbit)>=(1n<<64n)?-1:orbit-1)
  assert.equal(next(epoch,fresh()),wait)
  // Reversing the flight exchanges the burn magnitudes and negates
  // their tangential signs. The radial burns still point inward.
  const source=inbound?radius(p):r0, r=inbound?r0:radius(p)
  const sign=inbound?-1:1
  const boost=sign*g.impulse(id,fast,inbound),capture=sign*g.impulse(id,fast,1-inbound)
  const radial=g.impulse(id,fast,2)
  const v=Math.sqrt(mu/source)+boost
  let x=source*Math.sin(a),z=source*Math.cos(a)
  let vx=v*Math.cos(a)-radial*Math.sin(a),vz=-v*Math.sin(a)-radial*Math.cos(a)
  const gravity=()=>-mu/Math.hypot(x,z)**3
  // Rotate the WATT local departure frame into the world plane. Sample
  // out of saved state by age alone, independent of the prior call.
  const check=(age,api=g)=>{
    const [wx,wz,svx,svz]=[0,1,2,3].map(i=>api.vector(id,fast,inbound,departure,age,i))
    maxPosition=Math.max(maxPosition,Math.hypot(wx-x,wz-z))
    maxSpeed=Math.max(maxSpeed,Math.hypot(svx-vx,svz-vz))
    if(!inbound){
      const [dx,dz,ux,uz]=[0,1,2,3].map(i=>api.arc(id,fast,age,i))
      const c=Math.cos(a),s=Math.sin(a)
      maxPosition=Math.max(maxPosition,Math.hypot(dx*c+dz*s-x,dz*c-dx*s-z))
      maxSpeed=Math.max(maxSpeed,Math.hypot(ux*c+uz*s-vx,uz*c-ux*s-vz))
    }
    samples++
  }
  assert.equal(g.arc(id,fast,-1,1),0)
  assert.equal(g.arc(id,fast,span+1,1),0)
  for(const [age,i] of [[-1,0],[span+1,1],[0,4],[0,-1]]){
    assert.equal(g.vector(id,fast,inbound,departure,age,i),0)
  }
  check(0)
  let k=gravity(),low=source
  for(let i=0;i<span;i++){
    vx+=k*x/120;vz+=k*z/120
    x+=vx/60;z+=vz/60
    low=Math.min(low,Math.hypot(x,z))
    k=gravity()
    vx+=k*x/120;vz+=k*z/120
    if(i%37===0 || i+2===span)check(i+1)
    if(i+1===Math.floor(span/2))check(i+1,fresh())
  }
  check(span)
  const speed=Math.sqrt(mu/r)
  const range=Math.hypot(x-r*Math.sin(b),z-r*Math.cos(b))
  vx+=capture*Math.cos(b)-radial*Math.sin(b)
  vz+=-capture*Math.sin(b)-radial*Math.cos(b)
  const relative=Math.hypot(vx-speed*Math.cos(b),vz+speed*Math.sin(b))
  assert.ok(low>11200,'stay clear of atmosphere')
  assert.ok(range<1.6 && relative<.02,JSON.stringify({id,fast,range,relative,inbound}))
  maxRange=Math.max(maxRange,range)
  maxRelative=Math.max(maxRelative,relative)
  assert.equal(g.cost(id,fast,inbound),Math.ceil(1000*Math.hypot(boost,radial)))
  assert.equal(g.cost(id,fast,1-inbound),Math.ceil(1000*Math.hypot(capture,radial)))
  const cost=g.cost(id,fast,0)+g.cost(id,fast,1)
  const used=1000*(Math.hypot(boost,radial)+Math.hypot(capture,radial))
  assert.ok(cost>=used && cost-used<2)
  return {wait,span,range,relative,cost}
}

// All distinct sub-tick errors repeat when the relative period has
// advanced an integral number of ticks. Solve directly in turns and
// check the campaign capture envelope for every alignment class.
let windows=0,worstRange=0,worstSpeed=0
function alignmentClasses(id,fast,p,start,span,inbound){
  const cycle=p*q/(p-q), sign=inbound?-1:1
  const lead=(phase(inbound?0n:BigInt(span),p,start)-phase(inbound?BigInt(span):0n,q,-.125))/tau-.5
  const gcd=(a,b)=>b?gcd(b,a%b):a
  const count=(p-q)/gcd(p*q,p-q)
  const targetRadius=inbound?r0:radius(p)
  const speed=Math.sqrt(mu/targetRadius)
  const capture=sign*g.impulse(id,fast,1-inbound)
  const inward=g.impulse(id,fast,2)
  const opening=i=>BigInt(Math.round((lead-Math.floor(lead)+i)*cycle))
  for(let i=0;i<count;i++){
    const t=opening(i),arrival=t+BigInt(span)
    assert.equal(g.window(id,fast,inbound,t-1n),1)
    assert.equal(g.window(id,fast,inbound,t),0)
    assert.equal(g.window(id,fast,inbound,t+1n),Number(opening(i+1)-t)-1)
    const b=inbound?phase(arrival,q,-.125):phase(arrival,p,start)
    const c=Math.cos(b),s=Math.sin(b)
    const [x,z,vx,vz]=[0,1,2,3].map(axis=>g.vector(id,fast,inbound,t,span,axis))
    const miss=Math.hypot(x-targetRadius*s,z-targetRadius*c)
    const rel=Math.hypot(vx+(capture-speed)*c-inward*s,vz-(capture-speed)*s-inward*c)
    worstRange=Math.max(worstRange,miss)
    worstSpeed=Math.max(worstSpeed,rel)
    windows++
  }
}

for(const [id,p,start] of [[1,48000,0],[2,60000,.25],[3,72000,.75]]){
  const trips=[]
  for(const fast of [0,1]){
    const span=reference(p,fast)
    assert.equal(g.span(id,fast),span)
    // The epoch is unsigned. Reject a launch only if its arrival would
    // wrap, even when the injection itself still fits in the clock.
    const limit=(1n<<64n)-1n
    const end=limit-BigInt(span)
    const cycle=p*q/(p-q)
    const ahead=(phase(limit,p,start)-phase(end,q,-.125))/tau-.5
    const elapsed=Math.round((Math.ceil(ahead)-ahead)*cycle)
    const open=end-BigInt(elapsed)
    assert.ok(open+BigInt(span)<=limit)
    assert.equal(g.wait(id,fast,open-1n),1)
    assert.equal(g.wait(id,fast,open),0)
    assert.equal(g.wait(id,fast,open+1n),-1)
    assert.equal(g.wait(id,fast,limit),-1)
    // Home advances relative to the destination on return. Find the
    // last injection by the angular excess over the nearest prior turn.
    const delta=(phase(limit,q,-.125)-phase(end,p,start))/tau-.5
    const back=end-BigInt(Math.round((delta-Math.floor(delta))*cycle))
    assert.equal(g.window(id,fast,1,back-1n),1)
    assert.equal(g.window(id,fast,1,back),0)
    assert.equal(g.window(id,fast,1,back+1n),-1)
    assert.equal(g.window(id,fast,1,limit),-1)
    for(const dir of [0,1]){
      alignmentClasses(id,fast,p,start,span,dir)
      assert.notEqual(g.vector(id,fast,dir,end,span,1),0)
      assert.equal(g.vector(id,fast,dir,end+1n,0,1),0)
    }
    for(const tick of [0n,4294967296n,9007199254740993n,18446744073709000000n]){
      const trip=intercept(id,fast,p,start,tick)
      if(!tick)trips.push(trip)
      intercept(id,fast,p,start,tick+BigInt(trip.wait+span),1)
    }
  }
  const [coast,early]=trips
  assert.ok(early.wait+early.span<coast.wait+coast.span && early.cost>coast.cost)
  console.log('PASS track',id,'coast and powered arrivals',trips)
}
// Missing a window can reverse the order. The flight menu must compare
// actual arrival times and avoid promising a faster trip after this point.
assert.ok(g.wait(1,1,10906n)+g.span(1,1)>g.wait(1,0,10906n)+g.span(1,0))
for(const [id,fast] of [[0,0],[4,1],[-1,0],[1,2],[3,-1]]){
  assert.equal(g.wait(id,fast,0n),-1)
  assert.equal(g.cost(id,fast,0),-1)
  assert.equal(g.span(id,fast),0)
}
for(const t of [0n,5058n,40464n,9007199254740993n,(1n<<64n)-1n]){
  const a=phase(t,q,-.125),v=Math.sqrt(mu/r0)
  const expected=[r0*Math.sin(a),r0*Math.cos(a),v*Math.cos(a),-v*Math.sin(a)]
  for(const [i,n] of expected.entries())assert.ok(Math.abs(g.home_state(t,i)-n)<1e-9)
  assert.equal(g.home_state(t,4),0)
}
for(const [id,fast,inbound] of [[0,0,1],[4,1,1],[1,2,1],[1,1,-1],[2,1,2]]){
  assert.equal(g.window(id,fast,inbound,0n),-1)
  assert.equal(g.vector(id,fast,inbound,0n,1,0),0)
}
console.log('Bidirectional transfer samples against 60 Hz Verlet', {samples,maxPosition,maxSpeed,maxRange,maxRelative})
assert.ok(maxPosition<.001)
assert.ok(maxSpeed<.00001)
console.log('All relative alignment classes', {windows,worstRange,worstSpeed})
assert.equal(windows,2548)
assert.ok(worstRange<1.6 && worstSpeed<.02)
