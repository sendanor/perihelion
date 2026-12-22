// Independent corridor reference. Never infer motion from rendered pixels.
// A cold module must recover the same passage from just the saved ID and tick.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'

const fresh=await orbitalModule('flyby',process.env.FLYBY_WASM)
const {lane_contact:id,flyby_age:age,lane_component:state}=fresh()
const rows=[
  [4980,130,-52,75,1], [5330,150,-98,75,0], [4450,-154,69,-75,0],
  [6250,-101,85,75,1], [5910,137,-74,-75,1], [6010,164,-101,-75,0]
]
const length=232*60
const last=2**32-1
let samples=0
for(const [lane,[offset,y,z,speed,freight]] of rows.entries()){
  const birth=length-offset
  for(const first of [birth,birth+length,birth+length*Math.floor((last-birth)/length)]){
    const old=id(lane,first-1)
    const next=id(lane,first)
    assert.notEqual(old,next)
    assert.equal(age(old,first-1),length-1)
    assert.equal(age(old,first),-1)
    assert.equal(age(next,first-1),-1)
    assert.equal(age(next,first),0)
    const record=new DataView(new ArrayBuffer(8))
    record.setUint32(0,old,true)
    record.setUint32(4,first-1,true)
    const reloaded=fresh()
    const saved=record.getUint32(0,true), tick=record.getUint32(4,true)
    assert.equal(reloaded.lane_contact(lane,tick),saved)
    assert.equal(reloaded.flyby_age(saved,tick+1),-1)
    for(let i=0;i<7;i++)assert.equal(reloaded.lane_component(saved,tick+1,i),0)
    // The replacement is over 17 km away. It cannot be the old one's
    // next endpoint for collision checks or a continuing pursuit.
    assert.equal(Math.abs(state(next,first,0)-state(old,first-1,0)),17398.75)
  }
  for(const start of [0,last-length+1]){
    for(let t=start;t<start+length;t++){
      const target=id(lane,t),elapsed=(t+offset)%length
      assert.equal(age(target,t),elapsed)
      const x=(speed>0?-5900:11500)+elapsed*speed/60
      for(const [field,want] of [x,y,z,speed,0,0,freight].entries()){
        assert.equal(state(target,t,field),want)
      }
      if(t<last && elapsed<length-1){
        assert.equal(id(lane,t+1),target)
        assert.equal(60*(state(target,t+1,0)-x),speed)
      }
      samples++
    }
  }
}
for(const t of [0,8940,13920,last]){
  const ids=new Set(rows.map((_,lane)=>id(lane,t)))
  assert.equal(ids.size,6)
  for(const invalid of [-1,6,7,9])assert.equal(id(invalid,t),0)
  for(const other of [0,1,2,3,7,-1])assert.equal(age(other,t),-1)
  assert.equal(state(id(0,t),t,7),0)
}
console.log('PASS',samples,'ship poses, all 18 passage changes and isolated ID restores')
