// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

import assert from 'node:assert/strict'

// Both old starts turned 180° to face the berth at zero linear speed.
// The first entry into the angle window (117) still has substantial yaw.
// Keep that exact checkpoint and stop at the first physically settled tick.
export function settleAtOrigin(g,port,clock){
  const v=new DataView(g.memory.buffer)
  const rates=()=>[3004,3012,3020].map(p=>v.getInt32(p,true))
  const state=()=>[v.getUint32(0,true),v.getUint32(44,true),g.sync_ready()]
  for(let i=1;i<=128;i++){
    g.update(0)
    assert.deepEqual(state(),[clock+i,port+1,0])
    if(i===117||i===128){
      assert.deepEqual(rates(),[i===117?-1488:-301,0,0])
      assert.equal(g.speed(),0)
      assert.equal(g.dock_ready(),0)
    }
  }
  g.update(0)
  assert.deepEqual(state(),[clock+129,port,1])
  assert.deepEqual(rates(),[0,0,0])
  console.log('PASS guided turn at port',port,'still moving at 117 and 128, settled at',clock+129)
}
