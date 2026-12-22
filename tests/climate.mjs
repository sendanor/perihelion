import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'
const {field,kind,gust}=(await orbitalModule('weather',process.env.WEATHER_WASM))()
const profiles=[]
for(const world of [0,2,1,3]){
  let wet=0,total=0
  const types=new Set()
  for(let t=0;t<144000;t++){
    const level=field(world,t,1500,-1200,Math.sqrt(96310000))
    const span=[0,24000,8000,30000][world]
    const distance=Math.abs(t-(76950+0.6*(10000-Math.sqrt(96310000))))
    const expected=span?Math.max(0,span-distance)*(world===2?700:1000)/span:0
    assert.ok(Math.abs(level-expected)<1)
    assert.equal(field(world,t+144000,1500,-1200,Math.sqrt(96310000)),level)
    const wind=gust(t,level)
    assert.ok(Math.abs(wind-level*(24-10*((t%240-120)/120)**2)/1000)<1e-12)
    types.add(kind(world,level,-1200))
    if(level)wet++
    total+=level
  }
  assert.deepEqual([...types],[[0],[0,1,3,4],[0,5],[0,1,3,4]][world])
  if(profiles.length){
    const previous=profiles.at(-1)
    assert(wet>previous.wet && total>previous.total)
  }
  profiles.push({world,wet,total})
}
console.log('PASS equal 40 minute climate intervals',profiles)
