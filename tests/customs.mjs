// Earn the berth and disembark with an unarmed ship. Exercise only
// visible actions. A sealed lot belongs to the site, a warrant to the pilot.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'dist/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g=fresh()
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const rig=n=>word(7103584+n)
const save=()=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
function load(bytes) {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
function resume(bytes=save()){
  g=fresh()
  assert.equal(load(bytes),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),bytes)
}
function invalid(offset,value){
  const before=save(), bytes=before.slice(), data=new DataView(bytes.buffer)
  data.setUint32(bytes.length-4100+offset,value,true)
  let sum=0x811c9dc5
  for(const b of bytes.subarray(0,-4))sum=Math.imul(sum^b,16777619)
  data.setUint32(bytes.length-4,sum,true)
  assert.equal(load(bytes),0,'invalid record at '+offset)
  assert.deepEqual(save(),before)
}
function offered(){
  g.frame(0)
  return Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
}
function act(id){
  const choices=offered()
  assert.ok(choices.includes(id),id+' missing from '+choices)
  g.touch_action(g.scene.value,id)
}
const tick=n=>{while(n-->0)g.update(0)}
function land(site){
  g.key(19)
  for(const id of [101,930,930+site])act(id)
  tick(4500)
  assert.equal(word(7102424),3)
}
function leave(){
  act(936)
  tick(4300)
  act(937)
  resume()
  assert.equal(g.scene.value,1)
}
g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && word(44)!==2;i++)g.update(0)
g.key(1)
tick(180)
g.key(19)
for(const id of [101,111,114,115])act(id)
resume()
const berth=save()
for(const site of [1,2]){
  resume(berth)
  land(site)
  const parked=save(),funds=g.funds()
  if(process.argv.includes('--fixtures'))writeFileSync('build/customs-'+site+'.sav',parked)
  invalid(3948,site)
  invalid(3952,site)
  act(1006)
  assert.deepEqual(offered(),[1007,1008])
  act(1007)
  assert.deepEqual(save(),parked)
  act(1006)
  g.key(2)
  assert.ok(offered().includes(1006))
  assert.deepEqual(save(),parked)
  act(1006)
  resume()
  assert.ok(!offered().includes(1008),'cannot restore a pending confirmation')
  act(1006)
  act(1008)
  const taken=save()
  g.touch_action(49,1008)
  assert.deepEqual(save(),taken)
  assert.equal(g.funds(),funds+3)
  assert.equal(rig(32),1)
  assert.equal(rig(40),1)
  assert.equal(rig(44),1)
  assert.equal(word(7103948),site)
  assert.equal(word(7103952),site)
  assert.ok(!offered().includes(1006))
  invalid(3948,3)
  invalid(3952,3-site)
  invalid(3584+32,0)
  resume()
  leave()
  if(process.argv.includes('--fixtures'))writeFileSync('build/customs-wanted-'+site+'.sav',save())
  land(3-site)
  assert.ok(!offered().includes(1006),'one job between flights')
  leave()
  g.key(19)
  for(const id of [106,1010,1018,1026])act(id)
  assert.equal(g.funds(),funds-1)
  assert.equal(rig(32),0)
  assert.equal(word(7103952),0)
  assert.equal(word(7103948),site,'paying the fine does not replace the shipment')
  resume()
}
resume(berth)
g.key(19)
for(const id of [106,1010,1018,1022])act(id)
resume()
land(1)
assert.ok(!offered().includes(1006),'no theft in uniform')
console.log('PASS Coast and Cape consent, civil service, payment, job limit, warrant and permanent missing cargo')
