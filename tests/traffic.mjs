// Independent AT02 decision table. No scene, save bytes or money in this module.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'

const fresh=await orbitalModule('traffic',process.env.TRAFFIC_WASM)
const lane=fresh()
const ships=[[1,0,1],[3,0,3],[1,1,5],[3,1,7]]
for(const [port,hull,recipient] of ships){
  assert.equal(lane.recipient(port,hull),recipient)
  for(const [to,ship] of ships){
    const same=to===port && ship===hull
    const sent=0xfffffff0n
    for(const [age,state] of [[-1n,0],[0n,1],[89n,1],[90n,2],[7289n,2],[7290n,3],[2n**32n+90n,3]]){
      const now=sent+age
      assert.equal(fresh().permission(to,ship,recipient,now-sent),same?state:0)
    }
  }
  assert.equal(lane.permission(port,hull,0,100n),0)
}
// Columns are guidance, pilot attempt and deliberately confirmed entry.
// A late clearance wins over a warning. A late loss of alignment always holds.
const outcomes=[[0,2,3],[0,2,3],[1,1,1],[0,2,3]]
for(const ready of [-1,0,1,2])for(let state=-1;state<=4;state++)for(let cmd=-1;cmd<=3;cmd++){
  const expected=ready===1?(outcomes[state]?.[cmd]??0):0
  assert.equal(lane.admission(ready,state,cmd),expected)
}
for(const port of [-1,0,2,4,5,7])assert.equal(lane.recipient(port,0),0)
for(const ship of [-1,2,4])assert.equal(lane.recipient(3,ship),0)
console.log('PASS addressed berth responses, expiry, full clock and intentional entry table')
