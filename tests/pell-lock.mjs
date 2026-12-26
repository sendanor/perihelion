// Fly the first contract and take the direct ferry to Pell.
import {continueSave,textRuns} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p=>new DataView(g.memory.buffer).getUint32(p,true)
const save = ()=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const load = bytes=>{
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
const reload = ()=>{
  const s = save()
  g = fresh()
  assert.equal(load(s),1,'resume at sector '+word(2600))
  g.boot(1)
  g.frame(200)
  g.key(1)
  assert.deepEqual(save(),s)
}
const step = n=>{while(n-->0)g.update(0)}
const key = k=>{g.frame(1000);g.key(k)}
const enter = ()=>key(1)
const select = id=>{
  new Uint8Array(g.memory.buffer,10000,640).fill(0)
  g.frame(1000)
  const choices = []
  for(let i=0;i<32;i++) {
    const p = 10000+20*i
    if(word(p+16)===id){
      const xy=[word(p)+3,word(p+4)+3]
      g.pointer(...xy,1)
      g.pointer(...xy,2)
      return
    }
    choices.push(word(p+16))
  }
  assert.fail('No action '+id+' scene '+g.scene.value+' found '+choices)
}
const fly = port=>{
  key(7)
  step(600)
  reload()
  for(let i=0;i<7500 && word(44)!==port;i++) step(1)
  assert.equal(word(44),port)
}
const base = ()=>{key(19);assert.equal(g.scene.value,16)}

g.boot(0)
enter()
enter()
enter()
enter()
fly(2)
enter()
step(180)
base()
select(108)
select(285)
select(288)
step(241)
const initial=save()
assert.equal(initial[28],5)
assert.equal(g.system_id(),1)
assert.equal(word(2600),0)
if(process.argv.includes('--fixtures'))writeFileSync('build/pell-start.sav',initial)
const old=process.env.PELL_CONTROL&&new WebAssembly.Module(readFileSync(process.env.PELL_CONTROL))
function oldRead(bytes){
  const reader=new WebAssembly.Instance(old).exports
  new Uint8Array(reader.memory.buffer,5440000,bytes.length).set(bytes)
  return reader.unpack(bytes.length)
}
if(old)assert.equal(oldRead(initial),1)
for(let i=0;i<6;i++){
  const position=()=>[word(0),word(100),...new Uint8Array(g.memory.buffer,64,32)]
  const before=position()
  key(26)
  assert.equal(g.scene.value,69)
  select(1191+i)
  assert.deepEqual(position(),before)
  assert.equal(g.lock_lane(),i)
  const lap=Math.floor((word(0)+[4980,5330,4450,6250,5910,6010][i])/13920)
  const id=0x40400000+8*lap+i
  assert.equal(g.lock_id(),id)
  const state=save(),p=excursionOffset(state)+4060
  if(old)assert.equal(oldRead(state),0)
  for(const [offset,value] of [
    [p,id-0x400000],[p,id+8],[p,id|7],[p,id+0x800000],
    [p-60,1],[p-56,32],[p-4060-4096,0],[p-4060-4096-872,1]
  ]){
    const bad=state.slice()
    new DataView(bad.buffer).setUint32(offset,value,true)
    reseal(bad)
    assert.equal(load(bad),0)
    assert.deepEqual(save(),state)
  }
  reload()
  assert.equal(g.lock_id(),id)
  key(7)
  assert.equal(word(48),0)
  assert.equal(g.lane_ready(i),0)
}
key(8)
step(2)
assert.equal(word(48),1)
reload()
key(8)
assert.equal(word(48),0)
const expires=(Math.floor((word(0)+6010)/13920)+1)*13920-6010
step(expires-word(0)-1)
assert.equal(g.lock_lane(),5)
reload()
step(1)
assert.equal(g.lock_id(),0)
assert.equal(word(48),0)
assert.equal(load(initial),1)
g.boot(1)
enter()
key(26)
select(1191)
key(26)
select(1197)
assert.equal(g.lock_id(),0)
if(old)assert.equal(oldRead(save()),1)
fly(2)
enter()
assert.equal(g.scene.value,23)
select(293)
step(241)
assert.equal(g.system_id(),0)
assert.equal(g.lock_id(),0)
console.log('PASS six Pell passages, scoped saves, expiry, manual release and ferry home')


// Manual Match closes velocity errors without steering around the Veil Gate.
// Branch from the identical warning save, then check release and cold intent.
const scalar=p=>new DataView(g.memory.buffer).getFloat64(p,true)
for(const action of [1193,1195,1196]){
  g=fresh()
  continueSave(g,initial)
  key(26)
  select(action)
  const id=g.lock_id()
  assert.equal(g.lock_lane(),action-1191)
  key(8)
  const unchanged=save()
  assert.equal(g.impact_tenths(),70)
  assert.equal(g.impact_side(),3,'aft even before the first thrust pulse')
  assert.deepEqual(save(),unchanged)
  for(let i=0;i<130;i++){
    g.update(0)
    assert.equal(g.impact_tenths(),Math.ceil((415-i)/6))
  }
  const warning=save()
  for(const brake of [false,true]){
    g=fresh()
    continueSave(g,warning)
    g.hd.value=1
    g.frame(0)
    assert.equal(g.lock_id(),id)
    assert.equal(word(48),1)
    assert.ok(Math.abs(scalar(80)+13)<1e-8)
    assert.equal(g.impact_tenths(),48)
    assert.match(textRuns(g).join(' '),/IMPACT VEIL GATE AFT .*MATCH: BRAKE/)
    for(let i=130;i<=415;i++){
      if(!brake)assert.equal(g.impact_tenths(),Math.ceil((416-i)/6))
      g.update(brake?8:0)
      assert.equal(g.lock_id(),id)
      assert.equal(g.life_fault(),!brake&&i===415?2:0)
      assert.equal(word(48),!brake&&i<415?1:0)
    }
    assert.equal(g.impact_tenths(),0)
    if(brake){
      assert.ok(scalar(64)>-29)
      assert.equal(scalar(80),0)
    }else{
      assert.equal(scalar(64),-144)
      assert.ok(Math.abs(scalar(80)-10.4)<1e-8)
    }
    reload()
    step(60)
    assert.equal(word(48),0)
    assert.equal(g.lock_id(),id)
    assert.ok(Math.abs(scalar(80)-(brake?0:10.4))<1e-8)
  }
}
console.log('PASS three Pell Match warnings, cold braking and ignored impacts')

// Challenge the same controller with a depleted bus, limited fuel and an
// off-axis course. These probes change only the in-memory starting state.
for(const [fuel,heat,power,lateral] of [
  [5,0,10000,0],[210,0,10000,0],[9000,9999,10000,0],
  [9000,0,120,0],[9000,0,10000,10],[9000,0,10000,22]
]){
  g=fresh()
  continueSave(g,initial)
  key(26)
  select(1193)
  key(8)
  const d=new DataView(g.memory.buffer)
  d.setUint32(100,fuel,true)
  d.setUint32(104,heat,true)
  d.setUint32(108,power,true)
  d.setFloat64(88,lateral,true)
  const before=save()
  const prediction=g.impact_tenths()
  assert.deepEqual(save(),before)
  let hit=0
  for(let i=1;i<=600;i++){
    g.update(0)
    if(word(48)===0){hit=i;break}
  }
  assert.equal(prediction,Math.ceil(hit/6),JSON.stringify({fuel,heat,power,lateral,hit}))
}
console.log('PASS Match limits and off-axis projection against 60 Hz flight')
