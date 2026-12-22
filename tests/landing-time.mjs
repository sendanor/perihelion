// Exercise the actual 60 Hz scheduler with the campaign's initial Coast orbit.
// Keep the reference instance at normal speed and compare after every batch.
import assert from 'node:assert/strict'
import {reseal} from './save-envelope.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {automatic,flight,stage,tick} from './lander-state.mjs'

const height=g=>Math.hypot(...flight(g).subarray(0,3))-10000
function action(g,id){
  g.frame(100)
  assert.ok(actionIds(g).includes(id),'landing action '+id)
  g.touch_action(g.scene.value,id)
}
function advance(g,n,keys=0){
  const before=tick(g)
  g.update(keys)
  assert.equal(tick(g)-before,n,'ticks at '+before)
}

export function landingTime(fresh,orbit){
  function resume(bytes=orbit){
    const g=fresh()
    continueSave(g,bytes)
    return g
  }
  for(const cape of [false,true]){
    const ref=resume(),g=resume()
    g.touchUI.value=Number(cape)
    if(cape)for(const craft of [g,ref])action(craft,935)
    assert.equal(g.tower_wait(),90)
    const cycle=()=>cape?action(g,1180):g.key(10)
    cycle()
    cycle()
    let final=0
    while(stage(ref)===1 && tick(ref)<5000){
      const start=tick(ref)
      // Independent event boundaries. A grant or 250 m crossing stops
      // the batch even when only one of its four steps has run.
      const speed=start===90 || final?1:4
      for(let i=0;i<speed;i++){
        ref.update(0)
        if(!final && height(ref)<=250){
          final=tick(ref)
          break
        }
        if(tick(ref)===90)break
      }
      advance(g,tick(ref)-start)
      assert.deepEqual(flight(g),flight(ref),'position, velocity, target, burn, reserve and heat')
      assert.equal(stage(g),stage(ref))
      assert.equal(g.tower_wait(),ref.tower_wait())
      assert.equal(g.tower_permit(),stage(ref)===3?0:cape?2:1)
      if(tick(g)===91 || tick(g)===final){
        assert.deepEqual(snapshot(g),snapshot(ref))
        cycle()
        if(!final)cycle()
        else {
          g.frame(0)
          assert.equal(actionIds(g).includes(1180),cape,'phone retains the disabled time readout')
        }
      }
    }
    assert.equal(stage(g),3)
    assert.equal(final,cape?3193:2475)
    assert.equal(tick(g),cape?4157:3368)
    assert.deepEqual(snapshot(g),snapshot(ref))
    assert.equal(g.tower_strikes(),0)
    // T still reaches the landing controls after touchdown. It must leave
    // both sites parked, without resuming the clock or enabling fast time.
    const parked=snapshot(g)
    g.key(10)
    g.update(0)
    g.frame(100)
    assert.equal(g.scene.value,49)
    assert.equal(stage(g),3)
    assert.ok(!actionIds(g).includes(1180))
    // Landing time stops. Weather alone advances by one unaccelerated tick.
    const expected=new DataView(parked.buffer)
    const weather=parked.length-4100+2484
    expected.setUint32(weather,expected.getUint32(weather,true)+1,true)
    reseal(parked)
    assert.deepEqual(snapshot(g),parked)
    console.log('PASS '+(cape?'Cape':'Coast')+' ×4 grant 90, real time at '+final+', contact '+tick(g))
  }

  const g=resume()
  // Pointer and keyboard cycle the same button without changing the save.
  g.frame(100)
  g.pointer(475,311,1)
  g.pointer(475,311,2)
  assert.deepEqual(snapshot(g),orbit)
  advance(g,2)
  g.key(10)
  advance(g,4)
  g.key(10)
  advance(g,1)
  // F disengages guidance. Coasting in a verified orbit can speed up.
  const coast=resume()
  coast.key(10)
  coast.key(7)
  advance(coast,1)
  coast.key(10)
  advance(coast,2)
  coast.key(10)
  advance(coast,4)
  const cold=resume(snapshot(coast))
  advance(cold,1)
  coast.land_realtime()
  advance(coast,1)
  assert.deepEqual(snapshot(cold),snapshot(coast))
  for(const id of [935,936,939,1131]){
    const craft=resume()
    craft.key(10)
    action(craft,id)
    if(id===939 || id===1131){
      assert.equal(craft.scene.value,id===939?2:65)
      advance(craft,0)
      craft.key(2)
      assert.equal(craft.scene.value,49)
    }
    advance(craft,1)
  }
  for(const stick of [false,true]){
    const craft=resume()
    craft.key(10)
    if(stick)craft.touch_stick(55,0)
    advance(craft,1,stick?0:128)
    assert.equal(automatic(craft),0)
    craft.touch_stick(0,0)
    advance(craft,1)
  }
  // White-box safety boundaries use disposable instances. Deliberately
  // stale T/phone input cannot overrule low fuel, heat or an unstable orbit.
  for(const [index,value] of [[12,80],[13,1900],[3,0]]){
    const craft=resume()
    if(index===3)craft.key(7)
    craft.touchUI.value=1
    action(craft,1180)
    new Float64Array(craft.memory.buffer,7102304,14)[index]=value
    advance(craft,1)
    craft.touch_action(49,1180)
    advance(craft,1)
    const restricted=resume(snapshot(craft))
    restricted.key(10)
    advance(restricted,1)
  }
  console.log('PASS landing time controls, orbit coast, safety stops and cold resume')
}
