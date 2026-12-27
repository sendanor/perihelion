// Start on the public title. Use the actual hit rectangles and simulated
// clock for the comparison, never a patched or imported cargo manifest.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const word=(g,n)=>new DataView(g.memory.buffer).getUint32(n,true)
const state=g=>[40,44,48,52,56,60,100].map(n=>word(g,n))
function area(g){
  const i=actionIds(g).indexOf(15)
  assert.ok(i>=0)
  return [0,4,8,12].map(j=>word(g,10000+i*20+j))
}
function pointer(g,x,y){
  g.pointer(x,y,1)
  g.pointer(x,y,2)
}
function center(g,rect){
  const [x,y,w,h]=rect
  pointer(g,x+(w>>1),y+(h>>1))
}
function ready(pilot){
  const g=fresh()
  g.boot(0)
  for(const id of [2,pilot]){
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  g.frame(0)
  assert.deepEqual(state(g),[0,0,0,0,0,0,10000])
  return g
}
function restored(bytes){
  const g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
  return g
}
const failures=[]
for(const pilot of [50,51]){
  const reference=ready(pilot)
  reference.key(1)
  const loaded=snapshot(reference)
  assert.deepEqual(state(reference),[1,0,0,5,0,0,10000])
  for(const gap of [-1,0,11,45]){
    const g=ready(pilot)
    const accept=area(g)
    center(g,accept)
    assert.deepEqual(snapshot(g),loaded)
    if(gap>=0){
      for(let i=0;i<gap;i++)g.update(0)
      g.frame(gap*1000/60)
    }
    const before=snapshot(g)
    center(g,accept)
    if(!Buffer.from(snapshot(g)).equals(before)){
      failures.push([pilot,gap,accept,state(g)])
      continue
    }
    assert.deepEqual(state(g),[1,0,0,5,0,0,10000])
    g.frame(800)
    const depart=area(g)
    assert.ok(accept[0]+accept[2]<=depart[0] || accept[1]+accept[3]<=depart[1],
      'the two actions share a target')
    for(const x of [accept[0],accept[0]+accept[2]-1]){
      for(const y of [accept[1],accept[1]+accept[3]-1])pointer(g,x,y)
    }
    assert.deepEqual(snapshot(g),before)
    const cold=restored(before)
    cold.frame(0)
    assert.deepEqual(area(cold),depart)
    const key=restored(before)
    key.frame(0)
    key.key(1)
    center(g,depart)
    center(cold,depart)
    assert.deepEqual(state(g),[2,1,0,5,0,0,10000])
    assert.deepEqual(snapshot(g),snapshot(key))
    assert.deepEqual(snapshot(g),snapshot(cold))
    const after=restored(snapshot(g))
    for(let i=0;i<600;i++){
      after.update(0)
      g.update(0)
    }
    assert.deepEqual(snapshot(g),snapshot(after))
    assert.deepEqual(state(g),[2,1,0,5,0,0,10000])
    for(const at of [64,80])assert.equal(new DataView(g.memory.buffer).getFloat64(at,true),0)
    console.log('PASS initial mouse',pilot,gap,accept,depart)
  }
}
assert.deepEqual(failures,[],'repeat of Accept departed from Haven')
