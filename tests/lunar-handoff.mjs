// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Continuity of a real tracked flight at both lunar handoffs.
import assert from 'node:assert/strict'
import {flight,stage} from './lander-state.mjs'

const now=g=>Number(g.timeline_now()),fuel=g=>flight(g)[12]
const pose=g=>flight(g).slice(0,6)
const norm=v=>Math.hypot(...v)
const minus=(p,q)=>p.map((x,i)=>x-q[i])

// Nonrotating axes, barycentric giant and moon. SI at 60 ticks/second.
// Compare a system vector to a local one at the SAME instant. Dropping
// the moving origin's velocity should fail even at perfect XYZ overlap.
function body(e,massRatio=64){
  const n=2*Math.PI/9600,r=massRatio/65*Math.cbrt(9.75e9/n**2)
  const angle=n*e/60,x=r*Math.sin(angle),z=r*Math.cos(angle)
  return [x,0,z,n*z,0,-n*x]
}
function translate(system,local,e){
  const gap=minus(system,local),error=minus(gap,body(e))
  const metres=norm(error.slice(0,3)),speed=norm(error.slice(3)),omitted=norm(gap.slice(3))
  assert.ok(metres<2e-8 && speed<2e-11 && omitted>180)
  console.log('PASS lunar translation',e,'m',metres,'m/s',speed,'missing moon velocity',omitted)
}

// Last coast step before 11 → 1. Both massive centres move. The final
// ascent 4 → 11 below changes origin with no elapsed time or impulse.
export function inbound(g){
  assert.deepEqual([stage(g),new Uint8Array(g.memory.buffer)[5451347]],[11,0])
  const e=now(g),state=pose(g),v=state.slice(3),reserve=fuel(g)
  function field(p,t){
    const d=minus(body(t).slice(0,3),p),b=minus(body(t,-1).slice(0,3),p)
    assert.ok(norm(d)>11200 && norm(b)>40000)
    return d.map((x,i)=>1.5e8*x/norm(d)**3+9.6e9*b[i]/norm(b)**3)
  }
  const a=field(state,e)
  const p=v.map((u,i)=>state[i]+u/60+a[i]/7200)
  const b=field(p,e+1),end=[...p,...v.map((u,i)=>u+(a[i]+b[i])/120)]
  return ship=>{
    assert.deepEqual([stage(ship),now(ship),fuel(ship)],[1,e+1,reserve])
    translate(end,pose(ship),e+1)
  }
}

export function outbound(g,held){
  assert.equal(stage(g),11)
  assert.equal(now(g),now(held))
  translate(pose(g),pose(held),now(g))
}
