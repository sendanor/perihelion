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
