// A reference journey for Survey Sites. Begin on a real ascent, never
// synthesise an orbit or copy a guidance target into the flight state.
import assert from 'node:assert/strict'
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
    const p=7102304
    const word=offset=>new DataView(g.memory.buffer).getUint32(p+offset,true)
    const phase=()=>word(120),clock=()=>word(124)
    const state=()=>new Float64Array(g.memory.buffer,p,14).slice()
    const pose=()=>{
      const values=state()
      return [clock(),...values.slice(0,6),values[12],values[13]]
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
    assert.equal(phase(),4)
    if(restore)load(snapshot(g))
    const start=clock(),reserve=state()[12]
    act(998)
    assert.equal(phase(),1)
    const control=cape?935:934
    const orbit=snapshot(g)
    act(control)
    assert.equal(word(112),0,'too early for descent')
    assert.deepEqual(snapshot(g),orbit,'rejected guidance must preserve the previous route')
    // These are reproducible safe windows, not the earliest possible burns.
    const coast=cape?36000:34800
    for(let i=0;i<coast;i++){
      if(restore&&i===18000)load(snapshot(g))
      g.update(0)
    }
    assert.equal(clock(),start+coast)
    assert.equal(state()[12],reserve)
    act(control)
    assert.equal(word(112),1)
    assert.equal(state()[6],cape?1500:56)
    const descent=cape?4695:4847
    for(let i=0;i<descent;i++){
      assert.equal(phase(),1)
      if(restore&&i===1500)load(snapshot(g))
      g.update(0)
    }
    assert.equal(phase(),3)
    assert.equal(clock(),start+coast+descent)
    assert.equal(Math.round(state()[12]*1000),cape?112231:109961)
    return snapshot(g)
  }
  for(const cape of [false,true])assert.deepEqual(fly(cape,true),fly(cape,false))
  console.log('PASS continuous re-entry, rejected early guidance, Coast and Cape windows and cold restores')
}
