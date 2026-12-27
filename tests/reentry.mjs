// A reference journey for Survey Sites. Begin on a real ascent, never
// synthesise an orbit or copy a guidance target into the flight state.
import {integratedHold,orbitFixture} from './orbit-fixture.mjs'
import {overflight} from './overflight.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {automatic,flight,stage,tick} from './lander-state.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

export function reentry(fresh,climb){
  function fly(cape,restore){
    let g
    const load=bytes=>{
      g=fresh()
      continueSave(g,bytes)
      g.touchUI.value=+restore
      assert.deepEqual(snapshot(g),bytes)
    }
    const pose=()=>{
      const values=flight(g)
      return [tick(g),...values.slice(0,6),values[12],values[13]]
    }
    const act=id=>{
      g.frame(160)
      assert(actionIds(g).includes(id),'Missing action '+id)
      const before=pose()
      g.touch_action(g.scene.value,id)
      assert.deepEqual(pose(),before,'Action '+id+' moved or replenished the lander')
    }
    load(climb)
    for(let i=0;i<2350;i++)g.update(0)
    assert.equal(stage(g),4)
    assert.equal(orbitFixture(snapshot(g)),integratedHold)
    if(!cape&&!restore&&process.argv.includes('--fixtures'))writeFileSync('build/land-reentry.sav',snapshot(g))
    if(restore)load(snapshot(g))
    const start=tick(g),reserve=flight(g)[12]
    act(998)
    assert.equal(stage(g),1)
    const control=cape?935:934
    const orbit=snapshot(g)
    const time=()=>restore?act(1180):g.key(10)
    const advance=n=>{
      const t=tick(g)
      g.update(0)
      assert.equal(tick(g)-t,n,'ticks after rejecting '+control)
    }
    time()
    time()
    act(control)
    assert.equal(automatic(g),0,'too early for descent')
    assert.deepEqual(snapshot(g),orbit,'rejected guidance must preserve the previous route')
    // These are reproducible safe windows, not the earliest possible burns.
    const coast=cape?36000:34800
    advance(1) // The rejection must cancel 4× immediately.
    time()
    advance(2) // One fresh confirmation resumes the safe orbit.
    time()
    advance(4)
    time()
    advance(32)
    time()
    advance(51) // 128× stops at the outstanding tower reply on tick 90.
    assert.equal(g.tower_wait(),0)
    advance(1)
    for(let j=0;j<4;j++)time()
    advance(128)
    time()
    advance(1)
    for(let i=220;i<coast;i++){
      if(restore&&i===18000)load(snapshot(g))
      g.update(0)
    }
    assert.equal(tick(g),start+coast)
    assert.equal(flight(g)[12],reserve)
    const direct=g
    // Leaving the notice on screen until the next pass must also allow
    // acceleration without pause, steering input or a cold start.
    load(orbit)
    act(control)
    for(let i=0;i<coast;i++)g.update(0)
    assert.deepEqual(snapshot(g),snapshot(direct))
    time()
    advance(2)
    g=direct
    act(control)
    assert.equal(automatic(g),1)
    assert.equal(flight(g)[6],cape?1500:56)
    const arrival=cape?integratedHold.cape:integratedHold.coast
    const descent=arrival.steps
    for(let i=0;i<descent;i++){
      assert.equal(stage(g),1)
      if(restore&&i===1500)load(snapshot(g))
      g.update(0)
    }
    assert.equal(stage(g),3)
    assert.equal(tick(g),start+coast+descent)
    assert.equal(tick(g),arrival.contact)
    // The rover expedition advances the atmosphere. A light mist reaches
    // Cape before touchdown while Coast is still clear on the earlier pass.
    assert.equal(g.wx_kind(),cape?1:0)
    assert.equal(Math.round(flight(g)[12]*1000),arrival.reserveMilli)
    return snapshot(g)
  }
  for(const cape of [false,true]){
    const reference=fly(cape,false)
    assert.deepEqual(fly(cape,true),reference)
    overflight(fresh,climb,cape,reference)
  }
  console.log('PASS continuous re-entry, immediate and delayed time controls after rejection, Coast and Cape windows and cold restores')
}
