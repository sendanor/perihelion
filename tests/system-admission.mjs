// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Build an inertial orientation from unrounded steering inputs. Do not
// read camera memory or invert the display sine approximation.
function product([a,b,c,d],[e,f,g,h]){
  return [a*e-b*f-c*g-d*h, a*f+b*e+c*h-d*g, a*g-b*h+c*e+d*f, a*h+b*g-c*f+d*e]
}
function axis(k,angle){
  const q=[Math.cos(angle/2),0,0,0]
  q[k]=Math.sin(angle/2)
  return q
}
export function attitude(g,body,e,yaw=0,pitch=0,roll=0){
  const rad=Math.PI/180
  const phi=Math.atan2(g.system_axis(e,1),g.system_axis(e,0))
  return [axis(2,-phi),axis(3,rad*(yaw+(body===3?180:0))),
    axis(2,-rad*pitch),axis(1,rad*roll)].reduce(product)
}

function basisChecks(g){
  const delta=1/1024
  const angles=[0,10-delta,10,10+delta,-10+delta,-10,-10-delta]
  const last=(1n<<63n)-1n
  let poses=0
  for(const body of [3,4]){
    for(const e of [0n,575999n,576000n,726039n,763036n,1n<<53n,last]){
      for(const yaw of angles)for(const pitch of angles)for(const roll of angles){
        const q=attitude(g,body,e,yaw,pitch,roll)
        const inside=Number(Math.max(...[yaw,pitch,roll].map(Math.abs))<=10)
        const label=[body,e,yaw,pitch,roll].join('/')
        assert.equal(g.system_alignment(body,e,...q),inside,label)
        assert.equal(g.system_alignment(body,e,...q.map(v=>-v)),inside,label)
        poses++
      }
      for(const off of [[180,0,0],[0,90,0],[0,0,180]]){
        assert.equal(g.system_alignment(body,e,...attitude(g,body,e,...off)),0)
      }
      const aligned=attitude(g,body,e)
      assert.equal(g.system_alignment(7-body,e,...aligned),0)
      for(const malformed of [[0,0,0,0],aligned.map(v=>2*v),[NaN,0,0,0],[1,0,Infinity,0]])
        assert.equal(g.system_alignment(body,e,...malformed),0)
    }
  }
  console.log('PASS compound angles and both quaternion signs',poses)
}

function limits(g,body,e,hull){
  const state=new Float64Array(g.memory.buffer,1024,6)
  const [x,z,u,v]=g.system_center(body,e)
  const [px,pz]=g.system_center(body,e-1n)
  const start=[px,0,pz]
  const q=attitude(g,body,e)
  const fit=hull?513:0
  const sent=e-90n
  const order=g.ask(body,hull,sent)
  const allow=(changes={})=>{
    const {target=body,owner=hull,active=hull,gear=fit,word=order,when=sent,
      command=0,ptr=1024,previous=start,rotation=q}=changes
    return g.system_admission(target,owner,active,gear,word,when,command,e,ptr,...previous,...rotation)
  }
  // Pole components isolate the two inclusive thresholds from cancellation
  // in the moving centres. The neighbouring doubles really differ.
  for(const [y,vy,barrier] of [[12,2,0],[-12,-2,0],[12+2**-49,0,1],[0,2+2**-51,2]]){
    state.set([x,y,z,u,vy,v])
    assert.equal(g.system_barrier(body,e,1024,...start,...q),barrier)
    for(const command of [0,1,2])assert.equal(allow({command}),+(barrier===0))
  }
  state.set([x,0,z,u,0,v])
  const clean=Buffer.from(new Uint8Array(g.memory.buffer))
  for(const gear of [0,80,145,513])assert.equal(allow({gear}),1)
  for(const gear of [2,12,144,768,1024,-1])assert.equal(allow({gear}),0)
  for(const change of [
    {target:7-body,word:g.ask(7-body,hull,sent),rotation:attitude(g,7-body,e)},
    {target:7-body},{active:1-hull},{owner:1-hull},{owner:2,active:2,word:0,when:0n},
    {word:g.ask(7-body,hull,sent)},{word:g.ask(body,1-hull,sent)},{word:order|32},
    {when:e+1n},{word:0},{previous:[NaN,0,0]},{ptr:-1},{ptr:65536-47},
    {rotation:attitude(g,body,e,0,0,10+1/1024)},
    {rotation:attitude(g,7-body,e)},{target:0},{target:2}
  ]){
    for(const command of [0,1,2])assert.equal(allow({...change,command}),0)
  }
  for(const [age,due] of [[89n,false],[90n,true],[7289n,true],[7290n,false]]){
    const when=e-age
    assert.deepEqual([0,1,2].map(command=>allow({when,command})),due?[1,1,1]:[0,2,3])
  }
  for(const word of [0,order-8]){
    assert.deepEqual([0,1,2].map(command=>allow({word,when:0n,command})),[0,2,3])
  }
  for(const command of [-1,3])assert.equal(allow({command}),0)
  // End at exactly the opening and granted, yet the lateral chord passed
  // through the hull. Even a confirmed breach cannot authorize a collision.
  const a=g.system_axis(e-1n,0),b=g.system_axis(e-1n,1),sign=body===4?1:-1
  const previous=[px+sign*70*a,500,pz+sign*70*b]
  assert.equal(g.system_contact(e-1n,...previous,x,0,z)[0],body)
  for(const command of [0,1,2])assert.equal(allow({previous,command}),0)
  assert.equal(allow(),1)
  assert(clean.equals(new Uint8Array(g.memory.buffer)))
  for(const index of [0,1,2,3,4,5]){
    const old=state[index]
    for(const bad of [NaN,-Infinity,Infinity]){
      state[index]=bad
      assert.equal(allow(),0)
    }
    state[index]=old
  }
  assert.equal(allow(),1)
}

export function checkAdmission(){
  const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/system-flight.wasm'))).exports
  basisChecks(g)
  for(const body of [3,4])for(const hull of [0,1]){
    for(const e of [576000n,(1n<<53n)+89n,(1n<<63n)-1n])limits(g,body,e,hull)
  }
  console.log('PASS aperture, fit, hull, address, expiry, contact and unchanged sources')
}
if(import.meta.main)checkAdmission()
