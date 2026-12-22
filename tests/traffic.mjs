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

// Cold channel candidates. Use an explicit allowlist to check reserved
// bits, address ownership and the difference between a reply and a request.
const epoch=0xfffffff0n
for(const [port,hull,address] of ships){
  const reply=8+address, sent=16+address, both=24+address
  for(const word of [...Array(64).keys(),-1,2**31+sent]){
    const requested=[sent,both].includes(word)
    const valid=[0,reply].includes(word)||requested
    for(const stamp of [-1n,0n,epoch,epoch+91n]){
      const expected=!valid||stamp<0n||stamp>epoch+90n||(!requested && stamp!==0n)?-1
        :!requested?0:stamp===0n?3:2
      assert.equal(lane.traffic_status(port,hull,word,stamp,epoch+90n),expected)
    }
  }
  for(const acknowledge of [true,false]){
    let word=0, stamp=0n
    const frame=()=>fresh()
    const status=age=>frame().traffic_status(port,hull,word,stamp,epoch+age)
    function act(action,age,expected,shown=address){
      const next=frame().traffic_action(port,hull,word,stamp,epoch+age,shown,action)
      assert.equal(next,expected)
      if(next===-1)return
      word=next
      if(action===2)stamp=epoch+age
      if(action===3)stamp=0n
    }
    if(acknowledge)act(1,0n,reply)
    assert.equal(status(0n),0)
    act(2,0n,-1,address^2)
    act(2,0n,-1,address^4)
    act(2,0n,acknowledge?both:sent)
    act(2,89n,-1)
    assert.equal(status(89n),1)
    assert.equal(frame().admission(1,status(89n),0),0)
    act(1,90n,acknowledge?-1:both)
    assert.equal(status(90n),2)
    act(2,7289n,-1)
    assert.equal(status(7289n),2)
    assert.equal(frame().admission(1,status(7289n),0),1)
    assert.equal(status(7290n),3)
    assert.equal(frame().admission(1,status(7290n),0),0)
    act(2,7290n,both)
    act(2,7290n,-1)
    assert.equal(status(7379n),1)
    assert.equal(status(7380n),2)
    act(3,7380n,0)
    act(3,7380n,-1)
    assert.equal(status(7380n),0)
    assert.equal(frame().admission(1,status(7380n),0),0)
  }
}
console.log('PASS cold channel validation, optional reply, stale buttons, expiry, renewal and abort')
