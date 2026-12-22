// AT04, no browser network. A route is recalculated from one snapshot.
// The oracle solves for segment / sphere crossings instead of projecting.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'
const fresh=await orbitalModule('radiopath',process.env.RADIOPATH_WASM)
const radio=fresh()
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
const sub=(a,b)=>a.map((v,i)=>v-b[i])

function oracle(a,b,r,reach){
  const delta=sub(b,a)
  const A=dot(delta,delta),B=2*dot(a,delta),C=dot(a,a)-r*r
  if(reach<=0||A>reach*reach)return 0
  if(!A)return C<0?-1:1
  const discriminant=B*B-4*A*C
  if(discriminant<=0)return 1
  const root=Math.sqrt(discriminant)
  return (-B-root)<2*A && (-B+root)>0?-1:1
}

function leg(g,a,b,r,reach){
  const code=g.radio_leg(...a,...sub(b,a),r,reach)
  assert.equal(code,oracle(a,b,r,reach),JSON.stringify({a,b,r,reach}))
  return code
}
const anchors=[[0,0,0],[10,0,0],[-10,0,0],[0,10,0],[0,0,-10],[3,4,0],[4,-3,-5],[-4,3,5]]
let checks=0
for(const a of anchors)for(const b of anchors)for(const r of [0,4,5,10])for(const reach of [0,5,10,20]){
  assert.equal(leg(radio,a,b,r,reach),leg(radio,b,a,r,reach))
  checks++
}
for(const direct of [-1,0,1])for(const up of [-1,0,1])for(const down of [-1,0,1]){
  const expected=direct===1?1:up===1&&down===1?2:direct
  assert.equal(radio.radio_route(direct,up,down),expected)
}
console.log('PASS',checks,'bidirectional paths, tangent and endpoint contacts and 27 route combinations')

// A 10 m obstacle blocks the direct path. A repeater crosses the gap
// above the limb for nine ticks, then passes behind it. Repeat after a cold start.
function sweep(g,from,to){
  const a=[-20,0,0],b=[20,0,0],path=[]
  for(let t=from;t<=to;t++){
    const relay=[t,0,14]
    const direct=leg(g,a,b,10,45)
    const up=leg(g,a,relay,10,32),down=leg(g,relay,b,10,32)
    assert.equal(direct,-1)
    path.push(g.radio_route(direct,up,down))
  }
  return path
}
const route=sweep(radio,-30,30)
assert.deepEqual([...sweep(fresh(),-30,0),...sweep(fresh(),1,30)],route)
// The farther leg must clear the sphere. By similar triangles its
// length is at most 20 * 14 / 10 = 28. Horizontal span ≤ sqrt(588),
// or 24 whole metres, so the repeater can drift four metres either way.
assert.equal(leg(radio,[-20,0,0],[5,0,14],10,32),-1)
assert.equal(leg(radio,[-20,0,0],[9,0,14],10,32),0)
assert.deepEqual(route,Array.from({length:61},(_,i)=>Math.abs(i-30)<=4?2:-1))
console.log('PASS moving relay acquisition, loss and cold retry')

// Exact oblique tangents and points displaced by one micrometre.
// The signed distance to 3x+4y=50000 is independent of ray orientation.
// Use a slightly longer range for displaced cases to isolate occultation.
function horizon(a,b,r,reach){
  for(const shift of [0,-1e-6,1e-6]){
    const move=([x,y,z])=>[x+0.6*shift,y+0.8*shift,z]
    const first=move(a),last=move(b)
    for(const [p,q] of [[first,last],[last,first]]){
      const code=radio.radio_leg(...p,...sub(q,p),r,shift?reach+1:reach)
      assert.equal(code,shift<0?-1:1,JSON.stringify({p,q,r,shift}))
      assert.equal(radio.radio_route(code,1,1),shift<0?2:1)
    }
  }
}
horizon([-33,31,0],[23,-11,0],5,70)
for(let a=200;a<=25400;a+=200)for(let b=200;b<=25400;b+=200){
  horizon([6000-4*a,8000+3*a,0],[6000+4*b,8000-3*b,0],10000,5*(a+b))
}
// Hit all three components of the cross product on an inclined tangent.
// Normal (1,2,2), direction (2,1,-2) and the radial length is 3.
for(const [a,b] of [[[1,2,2],[5,4,-2]], [[-3,0,6],[5,4,-2]]]){
  for(const r of [2.999999,3,3.000001]){
    assert.equal(leg(radio,a,b,r,12),r>3?-1:1)
    assert.equal(leg(radio,b,a,r,12),r>3?-1:1)
  }
}
console.log('PASS 16130 oblique tangent pairs in both directions, 1 µm offsets and relay selection')
