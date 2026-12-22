// The WATT solver intersects swept surfaces. These references use closest
// approach for ships and a sampled occupancy field for the station.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'

const fresh=await orbitalModule('impact',process.env.IMPACT_WASM)
const {impact_sphere:sphere,impact_station:station}=fresh()
const add=(a,b)=>a.map((n,i)=>n+b[i])
const sub=(a,b)=>a.map((n,i)=>n-b[i])
const scale=(a,k)=>a.map(n=>n*k)
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
let seed=0x5ca1ab1e
const rand=limit=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**31-1)*limit
const vector=limit=>[rand(limit),rand(limit),rand(limit)]
function compare(actual,expected,input){
  assert.ok(expected===-1?actual===-1:Math.abs(actual-expected)<1e-10,
    JSON.stringify({actual,expected,input}))
}

function firstSphere(p,d,r){
  const length=Math.hypot(...d)
  if(!length || Math.hypot(...p)<r)return -1
  const axis=scale(d,1/length)
  const along=-dot(p,axis)
  if(along<=0)return -1
  const closest=Math.hypot(...add(p,scale(axis,along)))
  if(closest>=r)return -1
  const t=(along-Math.sqrt(r*r-closest*closest))/length
  return t<=1?t:-1
}

for(let i=0;i<4096;i++){
  const pilot=vector(100),target=vector(100),p=sub(pilot,target)
  const drift=vector(130),burn=add(drift,add(scale(p,-1.2),vector(40)))
  const d=sub(burn,drift),r=4+Math.abs(rand(30))
  const expected=firstSphere(p,d,r)
  for(const sign of [-1,1]){
    const query=[...scale(p,sign),...scale(d,sign),r]
    compare(sphere(...query),expected,query)
  }
}
for(const shift of [0,-1e-6,1e-6]){
  // Closest point (1,2,2), perpendicular direction (2,1,-2).
  const start=[-1999,-998,2002],drift=[4000,2000,-4000]
  const t=sphere(...start,...drift,3+shift)
  if(shift<=0)assert.equal(t,-1)
  else assert.ok(t>0.499999 && t<0.5)
}
console.log('PASS 8192 relative ship sweeps and oblique grazing offsets')

// Intersect the actual vessel extent with each station part in isolation.
// A positive overlap is material. An exact brush has no penetration.
function solid(x,y,z,r,style){
  const near=x-r,far=x+r,low=Math.hypot(y,z)-r,high=low+2*r
  if(far>0 && near<238){
    const outside=far<17?48+12*far/17:far<18?90:far<51?90+34*(far-18)/33:
      near>215?124*(238-near)/23:124
    if(low<outside && (far>148 || high>36-6*far/148))return true
  }
  if(style<=1 && far>96 && near<162){
    const bevel=Math.max(0,110-far)/14
    if(high>278+11*bevel && low<330-12*bevel)return true
  }
  return style===1 && far>202 && near<221 && high>230 && low<Math.min(239,230+3*(far-202))
}

function firstStation([x,y,z,dx,dy,dz,r,style]){
  const inside=t=>solid(x+t*dx,y+t*dy,z+t*dz,r,style)
  const steps=Math.ceil(Math.hypot(dx,dy,dz)*8)
  let occupied=inside(0)
  for(let i=1;i<=steps;i++){
    const next=inside(i/steps)
    if(next && !occupied){
      let lo=(i-1)/steps,hi=i/steps
      for(let j=0;j<46;j++){
        const mid=(lo+hi)/2
        if(inside(mid))hi=mid
        else lo=mid
      }
      return hi
    }
    occupied=next
  }
  return -1
}

let contacts=0
for(let i=0;i<2048;i++){
  const x=i%3===0?rand(200)+100:i%3===1?-250:400
  const p=[x,rand(400),rand(400)]
  const d=sub([rand(180)+120,rand(400),rand(400)],p)
  const query=[...p,...d,5+rand(4),i%4]
  const expected=firstStation(query)
  compare(station(...query),expected,query)
  if(expected>=0)contacts++
}
console.log('PASS 2048 station sweeps with',contacts,'entries')

// Probe exactly on the joins, where an infinite cone or cylinder alone
// can predict contact even though its finite section has already ended.
for(const style of [0,1])for(const sign of [-1,1]){
  for(const y of [0,4,26,32,52,64,94,128,226,234,243,274,285,322,334]){
    const query=[100-sign*400,y,0,sign*800,0,0,4,style]
    compare(station(...query),firstStation(query),query)
  }
  for(const x of [-4,13,14,47,92,106,144,166,198,201,219,225,242]){
    const query=[x,sign>0?0:400,0,0,400*sign,0,4,style]
    compare(station(...query),firstStation(query),query)
  }
}

for(const r of [2,4,8]){
  // Front and rear caps, open approach, ordinary undocking and both
  // radial skins. An exact tangent may pass the wheel in either direction.
  for(const lateral of [0,12,24]){
    assert.equal(station(-100,lateral,0,100,0,0,r,0),-1)
    assert.equal(station(0,lateral,0,-100,0,0,r,1),-1)
  }
  for(const side of [-1,1]){
    for(const y of [124+r,230-r,239+r,278-r,330+r]){
      assert.equal(station(150-side*500,y,0,side*1000,0,0,r,1),-1)
    }
    assert.equal(station(130,0,side*(330+r),0,0,side*40,r,0),-1)
    assert.equal(station(130,0,side*(330+r),0,0,-side*40,r,0),0)
    assert.equal(station(130,0,side*(278-r),0,0,-side*40,r,0),-1)
    assert.equal(station(130,0,side*(278-r),0,0,side*40,r,0),0)
  }
}
console.log('PASS 112 seam probes, clearance, grazing at profile seams, inward and departing contacts')

// Reproduce the 28.304 m/s coast through Kestrel. Test both endpoints,
// with a second instance starting just before the collision.
for(const sign of [-1,1]){
  const centre=sign===1?5600:0
  const from=centre-sign*99.665,step=sign*28.304/60
  const impactTime=(99.665+148-4)/(28.304/60)
  const predict=(f,x,n)=>f(sign*(x-centre),0,0,step*sign*n,0,0,4,sign===1?1:0)
  compare(predict(station,from,600)*600,impactTime,sign)
  let f=station
  for(let tick=0;tick<=Math.floor(impactTime);tick++){
    if(tick===500)f=fresh().impact_station
    const t=predict(f,from+step*tick,1)
    if(tick<Math.floor(impactTime))assert.equal(t,-1)
    else compare(tick+t,impactTime,sign)
  }
}
console.log('PASS coast from 99.665 m at 28.304 m/s, both stations and cold solver restart')
