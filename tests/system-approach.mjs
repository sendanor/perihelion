// Feed the reference half-cosine velocity curve through finite thrust.
// This clocked fixture checks motion and radio separately. It supplies
// no attitude controller, collision response or career settlement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replayReturn} from './system-return.mjs'
import {attitude} from './system-admission.mjs'

const module=new WebAssembly.Module(readFileSync('build/system-flight.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const count=10800
const speed=p=>Math.hypot(...p.slice(3))
const range=p=>Math.hypot(...p.slice(0,3))
const slot=(g,ptr)=>new Float64Array(g.memory.buffer,ptr,6)

// Generate a velocity command at E, including rotation of the offset.
// Both sockets have zero offset at their own reference point.
function wanted(g,body,e,j){
  const [, ,vx,vz]=g.system_center(body,e)
  const [x,z,dx,dz]=[0,1,2,3].map(i=>g.system_axis(e,i))
  const half=body===3?600:-600
  const w=Math.PI*60/count, phi=j*Math.PI/count
  const d=half*(1+Math.cos(phi)), rate=-w*half*Math.sin(phi)
  return [vx+dx*d+x*rate,0,vz+dz*d+z*rate]
}

function channel(g,body,start,early){
  for(const hull of [0,1]){
    const other=7-body, now=start+BigInt(early)
    const call=offset=>g.ask(body,hull,start+BigInt(offset))
    const status=(offset,at=now)=>g.system_radio(body,hull,call(offset),start+BigInt(offset),at)
    const first=count-7289, last=early-90, end=start+BigInt(count)
    assert.equal(first,3511)
    assert.equal(last,10050)
    for(const offset of [first,last]){
      assert.equal(status(offset),2)
      assert.equal(status(offset,end),2)
      assert.equal(g.checked(0,status(offset)),0)
      assert.equal(g.checked(1,status(offset)),1)
      for(const [b,h] of [[other,hull],[body,1-hull],[1,hull],[2,hull],[0,hull]]){
        const wrong=g.system_radio(b,h,call(offset),start+BigInt(offset),now)
        assert.equal(wrong,-1)
        assert.equal(g.checked(1,wrong),0)
      }
    }
    assert.equal(status(0),3)
    assert.equal(status(first-1,end),3)
    assert.equal(status(last+1),1)
    for(const reply of [status(0),status(last+1),g.system_radio(body,hull,0,0n,now)])
      assert.equal(g.checked(1,reply),0)
  }
}

for(const i of [0,1]){
  const g=fresh()
  const {e:start,ship,body,spent}=replayReturn(g,i)
  const prediction=slot(g,2048)
  const local=(j,b=body)=>g.system_aperture(b,start+BigInt(j),...ship)
  const first=local(0)
  assert(Math.abs(first[0]+1200)<0.01 && speed(first)<0.00001)
  let near,match,cold,terminal=0,maxAcceleration=0
  // One conditionally aligned observation per tick. The two requests
  // cover the first and last possible issue times for this approach.
  const calls=[3511n,10050n].map((offset,hull)=>{
    const sent=start+offset
    return {hull,sent,word:g.ask(body,hull,sent),fit:hull?513:0}
  })
  for(let j=1;j<=count;j++){
    const t=start+BigInt(j-1)
    const before=ship.slice()
    prediction.set(ship)
    assert.equal(g.system_step(2048,t,0,0,0),1)
    assert.deepEqual(ship,before)
    const a=wanted(g,body,t+1n,j).map((v,k)=>(v-prediction[k+3])*60)
    const mag=Math.hypot(...a)
    maxAcceleration=Math.max(maxAcceleration,mag)
    assert(mag<8)
    terminal+=mag/60
    assert.equal(g.system_step(1024,t,...a),1)
    assert.deepEqual(g.system_contact(t,before[0],before[1],before[2],ship[0],ship[1],ship[2]),[0,-1])
    const rel=local(j), r=range(rel), v=speed(rel)
    assert(range(local(j,7-body))>4000)
    const now=t+1n, q=attitude(g,body,now), prev=before.subarray(0,3)
    const barrier=g.system_barrier(body,now,1024,...prev,...q)
    assert.equal(barrier,r>12?1:v>2?2:0)
    for(const {hull,sent,word,fit} of calls){
      if(now<sent)continue
      const entry=command=>g.system_admission(body,hull,hull,fit,word,sent,command,now,1024,...prev,...q)
      for(const command of [0,1])assert.equal(entry(command),Number(j>=10140))
    }
    if(r<=12){
      near??=j
      if(v<=2)match??=j
    }
    // At the first matching tick the coast prediction and the ship
    // have the same valid reply. Only the ship took the last impulse.
    if(j===10140){
      const asked=start+10050n
      assert.equal(g.system_barrier(body,now,2048,...prev,...q),2)
      const coast=g.system_aperture(body,now,...prediction)
      assert(range(coast)<12 && speed(coast)>2)
      const motion=p=>Number(range(p)<=12 && speed(p)<=2)
      for(const hull of [0,1]){
        const request=g.ask(body,hull,asked)
        const reply=g.system_radio(body,hull,request,asked,now)
        const check=(ptr,rotation,cmd)=>g.system_admission(body,hull,hull,0,request,asked,cmd,now,ptr,...prev,...rotation)
        for(const command of [0,1,2]){
          assert.equal(check(2048,q,command),0)
          assert.equal(check(1024,attitude(g,body,now,0,0,10+1/1024),command),0)
          assert.equal(check(1024,attitude(g,body,now,10,10,-10),command),1)
        }
        assert.equal(reply,2)
        assert.equal(g.checked(motion(coast),reply),0)
        assert.equal(g.checked(motion(rel),reply),1)
        assert.equal(g.checked(motion(local(j,7-body)),reply),0)
        assert.equal(g.checked(motion(rel),g.system_radio(body,hull,0,0n,now)),0)
      }
    }
    if(j===10139){
      cold=fresh()
      slot(cold,1024).set(ship)
    }else if(cold){
      assert.equal(cold.system_step(1024,t,...a),1)
      assert.deepEqual(slot(cold,1024),ship)
      for(const {hull,fit,word,sent} of calls){
        assert.equal(cold.system_admission(body,hull,hull,fit,word,sent,0,now,1024,...prev,...q),1)
        assert.equal(cold.system_admission(body,hull,hull,fit,word,sent-1n,0,now,1024,...prev,...q),
          Number(now-(sent-1n)<=7289n))
      }
    }
  }
  console.log(body,{start,near,match,terminal,maxAcceleration,spent,end:local(count)})
  assert.equal(near,10112)
  assert.equal(match,10140)
  assert(range(local(count))<0.01&&speed(local(count))<0.00001)
  assert(Math.abs(terminal-[20.980,20.992][i])<0.01)
  channel(g,body,start,match)
}
console.log('PASS terminal motion, two apertures, two registered hulls and permission edges')
console.log('PASS all 21600 barriers, live requests, fresh instances and one-tick expiry')
