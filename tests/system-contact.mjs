// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replayReturn} from './system-return.mjs'

const module=new WebAssembly.Module(readFileSync('build/system-flight.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const ship=g=>new Float64Array(g.memory.buffer,1024,6)
const rates=[1,2,4,32,128]
const last=(1n<<63n)-1n

// Only uninterrupted free intervals can use the selected rate. The reference
// calls the original one-tick solver. Compare every burn boundary and require
// both transfers to end at the very same tick, state and impulse cost.
for(const i of [0,1]){
  const reference=replayReturn(fresh(),i)
  let edges
  for(const rate of rates){
    let coastTicks=0, intervals=0, start
    const observed=[]
    const trial=replayReturn(fresh(),i,(g,f,n)=>{
      start??=f.e
      const deadline=f.e+BigInt(n)
      coastTicks+=n
      while(f.e<deadline){
        const [steps,body,t]=g.probe_glide(f.e,deadline,rate)
        assert.equal(body,0,'unexpected contact at '+(f.e+BigInt(steps))+' part '+t)
        assert.equal(t,-1)
        assert.equal(steps,Math.min(rate,Number(deadline-f.e)))
        intervals++
        f.e+=BigInt(steps)
      }
      observed.push([f.e,ship(g).slice(),f.spent])
    })
    edges??=observed
    assert.deepEqual(observed,edges)
    assert.deepEqual(trial,reference)
    const transfer=Number(trial.e-start)
    console.log('Return',trial.body,rate,{intervals,coastTicks,
      idealSeconds:(intervals+transfer-coastTicks+10800)/60})
  }
}
console.log('PASS both return legs at all TIME rates, same burn boundaries and last state')

// Inverse transform used only to set up prescribed local chords. The
// rotating tangent adds angular transport to inertial velocity.
function place(g,body,e,[x,y,z,dx=0,dy=0,dz=0]){
  const [cx,cz,vx,vz]=g.system_center(body,e)
  const [a,b]=[0,1].map(k=>(body===4?1:-1)*g.system_axis(e,k))
  const spin=g.system_axis(e,4), X=a*x-b*z, Z=b*x+a*z
  return [cx+X,y,cz+Z,vx+a*dx-b*dz+spin*Z,dy,vz+b*dx+a*dz-spin*X]
}
const g=fresh()
const vectors=[
  [[-100,0,0],[0,0,0],0], [[143,0,0],[145,0,0],1],
  [[-14,40,0],[6,40,0],1], [[70,0,0],[70,0,58],1],
  [[158,230,0],[238,230,0],4],
]
for(const side of [-1,1]){
  vectors.push([[34,334*side,0],[36,334*side,0],4])
  // Z is asymmetric at the Mill. Only the negative side extends to 20 m.
  for(const z of [-20,20])vectors.push([[34,334*side,z],[36,334*side,z],z<0?4:0])
  vectors.push([[130,345*side,0],[132,345*side,0],3])
  // Compare a radial crossing with a clear skim. The ideal tangent can round to either
  // side when subtracting two barycentric positions near 250 km.
  for(const d of [-1e-8,1e-8]){
    const z=side*(334+d)
    vectors.push([[125,0,side*(334+1e-8)],[126,0,z],d>0?0:-2])
  }
}
let checks=0
for(const body of [3,4]){
  for(const e of [1n,575999n,725999n,1n<<53n,last-1n]){
    for(const [a,b,kind] of vectors){
      const start=place(g,body,e,a).slice(0,3)
      const end=place(g,body,e+1n,b).slice(0,3)
      const [hit,t]=g.system_contact(e,...start,...end)
      const label=JSON.stringify({body,epoch:String(e),a,b,kind,hit,t})
      assert.equal(t,g.system_entry(body,e,...start,...end),label)
      if(kind===-2){
        assert.equal(hit,body,label)
        assert(Math.abs(t-0.5)<0.005,label)
      }else if(kind===1||kind===body){
        assert.equal(hit,body,label)
        assert(Math.abs(t-0.5)<1e-8,label)
      }else assert.deepEqual([hit,t],[0,-1],label)
      checks++
    }
  }
}
console.log('PASS rotating chords, wings, bore, radial crossings and skims',checks)

// A deadline can expire exactly on the previous clear tick. A single
// caller then owns contact response, with both uncommitted endpoints.
function encounter(body,e,state,rate,limit){
  const sim=fresh()
  ship(sim).set(place(sim,body,e,state))
  for(let n=0;n<limit;){
    const [count,id,at]=sim.probe_glide(e+BigInt(n),e+BigInt(limit),rate)
    assert(count>=0&&count<=rate&&n+count<=limit)
    n+=count
    if(id){
      assert.equal(id,body)
      assert(count<rate&&n<limit&&at>=0&&at<=1)
      const ends=Buffer.from(new Uint8Array(sim.memory.buffer,1024,96))
      const trial=fresh()
      ship(trial).set(ship(sim))
      assert.equal(trial.probe_glide(e+BigInt(n),e+BigInt(n),rate)[0],0)
      assert.deepEqual(ship(trial),ship(sim))
      assert.deepEqual(trial.probe_glide(e+BigInt(n),e+BigInt(n+1),1),[0,id,at])
      assert(ends.equals(new Uint8Array(trial.memory.buffer,1024,96)))
      return {n,id,at,ends}
    }
    assert(count>0)
    assert.equal(at,-1)
  }
  return {n:limit,id:0,ends:ship(sim).slice()}
}
for(const body of [3,4]){
  const epoch=body===3?752896n:715899n
  const trials=[[-100,0,0,28],[-100,0,0,1]]
  for(const s of [-1,1])trials.push(body===3?[60,s*345,0,120]:[-50,s*334,0,120])
  for(const [k,trial] of trials.entries()){
    const single=encounter(body,epoch,trial,1,700)
    assert.equal(single.n,[522,700,body===3?35:42,body===3?35:42][k])
    assert.equal(single.id,k===1?0:body)
    for(const rate of rates.slice(1))assert.deepEqual(encounter(body,epoch,trial,rate,700),single)
    console.log('Encounter',body,trial,single.n,single.id,single.at??-1)
  }
}
const snapshot=Buffer.from(new Uint8Array(g.memory.buffer))
for(const args of [[1n,5n,3],[1n,0n,1],[-1n,5n,1],[0n,1n,0],[0n,1n,256]]){
  assert.deepEqual(g.probe_glide(...args),[0,-1,NaN])
}
assert.deepEqual(g.probe_glide(last,last,128),[0,0,-1])
for(const epoch of [-1n,last])assert.deepEqual(g.system_contact(epoch,0,0,0,0,0,0),[-1,NaN])
for(const value of [Infinity,-Infinity,NaN])for(let i=0;i<6;i++){
  const p=Array(6).fill(0)
  p[i]=value
  assert.deepEqual(g.system_contact(0n,...p),[-1,NaN])
}
assert(snapshot.equals(new Uint8Array(g.memory.buffer)))
console.log('PASS deadline, moving contact, exact clear prefix, replay and invalid inputs')
