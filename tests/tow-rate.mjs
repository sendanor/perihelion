// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Run after tow-plan.mjs --fixtures. Compare a continuously flown 1x
// reference with the real 1180 control. Only the latter may batch ticks.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
const record=g=>Buffer.from(snapshot(g))
const now=g=>Number(g.timeline_now())
const count=g=>new DataView(g.memory.buffer).getUint32(2708,true)
const state=g=>[now(g),tick(g),flight(g)[12],g.funds(),g.life_fault(),g.life_seconds(),count(g)]
function cold(save){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,save)
  g.hd.value=1
  assert.ok(record(g).equals(save),'start at the exact dispatch state')
  return g
}
function menu(g){
  g.frame(0)
  return actionIds(g)
}
function tap(g,...ids){
  for(const id of ids){
    const choices=menu(g)
    assert.ok(choices.includes(id),'missing '+id+' from '+choices+' at E'+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function speed(g){
  for(const rate of [1,2,4,32,128]){
    assert.ok(menu(g).includes(1180),'no fast time at E'+now(g))
    assert.ok(textRuns(g).includes('TIME X'+rate+' T'),'rate '+rate+' at E'+now(g))
    if(rate<128)g.touch_action(49,1180)
  }
}

// A held input can take over directly. Compare that tick with a deliberate
// release followed by the same input. Mask 4 spends thrust in lunar flight.
function manual(save,fast){
  const explicit=cold(save),held=cold(save)
  const before=state(explicit)
  if(fast)speed(held)
  tap(explicit,1240,1243)
  assert.deepEqual(state(explicit),before)
  assert.equal(record(explicit)[28],10)
  explicit.update(4)
  held.update(4)
  assert.equal(now(held),before[0]+1)
  assert.ok(flight(held)[12]<=before[2])
  assert.ok(record(held).equals(record(explicit)),'manual release differs at E'+before[0])
}

function run(name,meet,end,coasts){
  const bytes=file('build/tow-'+name+'-accepted.sav')
  const ref=cold(bytes),fast=cold(bytes),pair=[ref,fast]
  const start=now(ref),initial=tick(ref),rv=count(ref)
  const ask=end-91,gate=coasts.length?end-10800:meet
  const checkpoints=new Set([0,meet-2,meet-1,meet,gate-2,gate-1,gate,ask,ask+89,ask+90,end])
  const takeover=new Set(coasts.length?coasts.map(([begin])=>begin):[1,meet+1])
  if(coasts.length)checkpoints.add(10800)
  let t=0,calls=0,batches=0,comparisons=0
  const tails=[]
  let running=false
  function compare(){
    assert.equal(now(ref),start+t)
    assert.equal(now(fast),start+t)
    assert.equal(tick(fast),initial+t)
    assert.ok(record(ref).equals(record(fast)),'different records at '+name+' +'+t)
    comparisons++
  }
  while(t<end){
    if(t===meet || t===ask){
      for(const g of pair){
        const held=record(g)
        if(t===meet){
          assert.deepEqual(menu(g),[1243,1244])
          g.update(0)
          assert.ok(record(g).equals(held))
          tap(g,1244)
        }else{
          assert.equal(stage(g),12)
          tap(g,1240,1245)
        }
        assert.equal(now(g),start+t)
        assert.equal(record(g)[28],11)
      }
      compare()
    }
    const coast=coasts.find(([begin,stop])=>begin<=t && t<stop)
    if(takeover.has(t))manual(record(ref),!!coast)
    if(coast && !running){
      speed(fast)
      running=true
    }
    if(checkpoints.has(t)||coasts.some(([,stop])=>t===stop)){
      compare()
      if(!coast){
        assert.ok(!menu(fast).includes(1180),'fast time available at '+t)
        fast.key(10)
      }
    }
    let steps=0
    do{
      ref.update(0)
      steps++
    }while(coast && steps<128 && t+steps<coast[1])
    fast.update(0)
    calls++
    assert.equal(now(fast)-start-t,steps,'batch at '+name+' +'+t)
    t+=steps
    if(coast){
      batches++
      // A tug dispatched against the measured orbit remains eligible past
      // +15035, even though the pilot crosses the solo 11900 m floor.
      if(t-steps<15035 && t>=15035){
        assert.ok(Math.hypot(...flight(ref).slice(0,3))<11900)
        assert.ok(menu(fast).includes(1180))
      }
      if(t===coast[1]){
        tails.push([t,steps])
        assert.ok(!menu(fast).includes(1180),'continued past boundary '+t)
        running=false
      }
      compare()
    }
  }
  compare()
  const spans=coasts.map(([begin,stop])=>stop-begin)
  assert.equal(batches,spans.reduce((sum,n)=>sum+Math.ceil(n/128),0))
  assert.equal(calls,end-spans.reduce((sum,n)=>sum+n,0)+batches)
  for(const g of pair){
    const held=record(g)
    assert.deepEqual(menu(g),[1243,1246])
    g.update(0)
    assert.ok(record(g).equals(held))
    tap(g,1246)
    assert.deepEqual([now(g),count(g),stage(g),record(g)[28]],[start+end,rv+1,0,10])
  }
  assert.ok(record(ref).equals(record(fast)),'settled receipt')
  console.log('PASS',name,end,'ticks',calls,'updates',batches,'batches, final sizes',tails,
    comparisons,'comparisons',takeover.size,'takeovers, consent, clearance and latch')
}

// Counterfactual after dispatch. Only the pilot reserve and checksums
// change. The nested v10 order count stays zero throughout the coast.
function dry(){
  const save=file('build/tow-far-accepted.sav')
  const v10=save.length-304,v6=v10-36-56
  assert.deepEqual([save[28],save.readUInt32LE(save.length-8),save.readUInt32LE(v10-8),save[v10-9]],[11,10,6,0])
  const reserve=v6-4100+2304+96
  assert.ok(save.readDoubleLE(reserve)>80)
  save.writeDoubleLE(0,reserve)
  for(const [version,length] of [[6,v6],[10,v10],[11,save.length]]){
    save.writeUInt32LE(version,28)
    reseal(save.subarray(0,length))
  }
  const ref=cold(save),fast=cold(save)
  const start=now(ref)
  for(const g of [ref,fast]){
    for(let i=0;i<11339;i++)g.update(0)
    assert.ok(!menu(g).includes(1180))
    g.update(0)
    assert.deepEqual([now(g),flight(g)[12],record(g)[28]],[start+11340,0,11])
  }
  speed(fast)
  fast.update(0)
  for(let i=0;i<128;i++)ref.update(0)
  assert.deepEqual([now(fast),flight(fast)[12],record(fast)[v10-9]],[start+11468,0,0])
  assert.ok(record(ref).equals(record(fast)))
  tap(fast,1240,1243)
  assert.deepEqual([now(fast),flight(fast)[12],record(fast)[28]],[start+11468,0,10])
  assert.ok(!menu(fast).includes(1180),'dry solo pilot retained the dispatch speed')
  console.log('PASS dry E'+(start+11340)+' +128 ticks with zero reserve, cancelled at 1x')
}

dry()
if(!process.argv.includes('--dry-only')){
  run('near',900,1980,[])
  run('far',273530,598496,[[11340,272795],[273530,314696],[316524,587318]])
}
