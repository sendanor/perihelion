// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// After tests/tow-plan.mjs --fixtures, replay the coasting lunar caller
// from ordinary saves. Only the addressed station(s) with a path in both
// directions may answer. A reply is never an accepted tow.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from '../tests/game-io.mjs'
import {flight,stage} from '../tests/lander-state.mjs'

const game = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const record = g=>Buffer.from(snapshot(g))
function cold(saved){
  const g = new WebAssembly.Instance(game).exports
  continueSave(g,saved)
  g.hd.value = 1
  assert.ok(record(g).equals(saved))
  return g
}
function act(g,id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'unavailable command '+id)
  g.touch_action(g.scene.value,id)
}
const coast = cold(readFileSync('build/tow-far.sav'))
const body = (id,e)=>[coast.system_body(id,e,0),0,coast.system_body(id,e,1)]
const sub = (a,b)=>a.map((v,i)=>v-b[i])
const len = a=>Math.hypot(...a)
const dot = (a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const cross = ([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const reach = 299792458/(4*Math.PI*450000000)*1e7
assert.ok(Math.abs(coast.tow_link_metres(450000000,1,1e-14)-reach)<1e-8)
assert.equal(coast.tow_link_metres(450000000,0,1e-14),0)
assert.equal(coast.tow_visible(-250000,40000,0,500000,0,0,40000),1)
assert.equal(coast.tow_visible(-250000,39999.999999,0,500000,0,0,40000),0)

// Independent ray-to-limb distance from triangle area and segment ends.
// Moon-relative coordinates become inertial exactly once, at observation.
function mask(g){
  assert.equal(stage(g),1)
  const e = g.timeline_now(), moon = body(2,e)
  const p = Array.from(flight(g).slice(0,3),(x,i)=>x+moon[i])
  let answer = 0
  for(const id of [4,3]){
    const to = body(id,e), d = sub(to,p)
    let gap = reach-len(d)
    for(const primary of [1,2]){
      const center = body(primary,e), a = sub(p,center), b = sub(to,center)
      const nearest = dot(a,d)>=0?len(a):dot(b,d)<=0?len(b):len(cross(a,b))/len(d)
      gap = Math.min(gap,nearest-coast.system_radius(primary))
    }
    assert.ok(Math.abs(gap)>0.001)
    if(gap>0)answer |= id===4?1:2
  }
  return answer
}
function advance(g,to){
  while(g.timeline_now()<BigInt(to)){
    const before = g.timeline_now()
    g.update(0)
    assert.equal(g.timeline_now(),before+1n)
  }
  assert.equal(g.timeline_now(),BigInt(to))
}

// Adjacent send ticks cross first the rising, then the setting limb.
// Mill = 1, Haven = 2, both = 3. Report responders, not eavesdroppers.
const providers = ['','KESTREL MILL','HAVEN','KESTREL MILL AND HAVEN']
let count = 0
for(const [e,sent,reply] of [[315385,2,2],[315386,2,3],[315476,3,3],
    [344212,3,3],[344213,3,1],[344386,1,1],[344387,1,0],[344477,0,0]]){
  advance(coast,e)
  const seed = record(coast), control = cold(seed)
  assert.equal(mask(control),sent)
  advance(control,e+89)
  const waiting = record(control)
  advance(control,e+90)
  assert.equal(mask(control),reply)
  const after = record(control)
  for(const [command,target] of [[1241,3],[1248,1],[1249,2]]){
    const g = cold(seed), expected = sent & reply & target
    act(g,1240)
    act(g,command)
    advance(g,e+89)
    assert.ok(record(g).equals(waiting))
    advance(g,e+90)
    g.frame(0)
    assert.ok(record(g).equals(after))
    const rows = textRuns(g), mark = rows.findIndex(s=>/^(HEARD BY|REPLY FROM)$/.test(s))
    assert.equal(rows.includes('NO REPLY'),expected===0,JSON.stringify({e,command,rows}))
    if(expected)assert.equal(rows[mark+1],providers[expected],JSON.stringify({e,command,rows}))
    else assert.equal(mark,-1)
    act(g,1243)
    assert.ok(record(g).equals(after))
    ++count
  }
}
console.log('PASS',count,'lunar distress calls across both radio horizons with exact coasting saves')
