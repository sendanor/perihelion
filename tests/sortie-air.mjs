import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,importSave,actionIds,textRuns} from './game-io.mjs'
import {reseal,excursionOffset} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(7102424)
const clock=()=>word(7102428)
const tick=n=>{while(n-->0)g.update(0)}
const save=()=>snapshot(g)
function cold(bytes=save()){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(save(),bytes)
}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),id+' missing from '+actionIds(g)+' in '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function embark(team){
  g=fresh()
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
  for(let n=0;n<8000&&word(44)!==2;n++)tick(1)
  g.key(1)
  tick(180)
  if(team)act(99,108,291,330,100,100,100)
  assert.equal(g.life_crew(),team?3:1)
  act(99,101,930,931)
  tick(3367)
  act(1131,1136,1137)
  tick(1)
  assert.equal(stage(),3)
  assert.equal(clock(),3368)
  assert.equal(word(7103592),1)
}
function debt(bytes=save()){
  const end=bytes.length-(bytes[28]===9?1032:0)
  return (end===bytes.length?bytes[28]:bytes.at(-8))===8?new DataView(bytes.buffer).getUint32(end-12,true):0
}
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/air-'+name+'.sav',save())
}
function reject(bytes){
  const before=save()
  assert.equal(importSave(g,bytes),0)
  assert.deepEqual(save(),before)
}
function withDebt(bytes,missing){
  assert.equal(bytes[28],6)
  const out=new Uint8Array(bytes.length+12)
  out.set(bytes)
  out[28]=8
  out[out.length-8]=6
  new DataView(out.buffer).setUint32(bytes.length,missing,true)
  reseal(out)
  return out
}
function reserve(people,elapsed){
  const used=Math.min(10800,people*elapsed)
  assert.equal(debt(),used)
  assert.equal(g.life_fault(),used===10800?4:2)
  assert.equal(g.life_seconds(),Math.ceil((10800-used)/(people*60)))
}
for(const people of [1,3]){
  embark(people===3)
  reserve(people,1)
  fixture('park-'+people)
  cold()
  tick(120)
  reserve(people,1)
  act(970)
  tick(40)
  cold()
  act(971)
  cold()
  reserve(people,1)
  act(936)
  tick(100)
  cold()
  reserve(people,101)
  fixture('climb-'+people)
  tick(2880)
  assert.equal(stage(),4)
  assert.equal(clock(),6348)
  cold()
  tick(200)
  reserve(people,2981)
  const orbit=save()
  act(998)
  const until=10800/people-2981
  tick(until-1)
  assert.equal(stage(),1)
  reserve(people,10800/people-1)
  cold()
  tick(1)
  reserve(people,10800/people)
  fixture('suit-'+people)
  const empty=save()
  tick(129)
  const coast=save()
  cold(orbit)
  act(998)
  const accelerate=()=>{for(let i=0;i<4;i++)g.key(10)}
  accelerate()
  tick(1)
  assert.equal(clock(),6348+90,'tower reply interrupts the first request')
  accelerate()
  tick(Math.ceil((until-90)/128))
  assert.deepEqual(save(),empty,'suit isolation must end the current batch')
  tick(1)
  assert.equal(clock(),6348+until+1,'no implicit rearm')
  accelerate()
  tick(1)
  assert.deepEqual(save(),coast,'explicit suited coast retains debt, leak, heat and reserve')
  cold(empty)
  console.log('PASS 128x stops at suit, explicit coast matches 1x', people, clock())
  g.hd.value=1
  g.frame(0)
  assert.match(textRuns(g).join(' '),/SUIT AIR/)
  cold()
  tick(1)
  reserve(people,10800/people+1)
  cold(orbit)
  act(1181)
  assert.equal(stage(),0)
  assert.equal(debt(),0)
  assert.equal(g.life_fault(),0)
  assert.equal(word(7103592),1,'berth air does not repair the hull')
  cold()
  const port=save()
  reject(withDebt(port,1))
  reject(withDebt(port,10800))
  // Legacy v6 has no air history. Preserve it until the first live tick.
  const legacy=orbit.slice(0,-12)
  legacy[28]=6
  cold(legacy)
  assert.equal(debt(),0)
  act(998)
  tick(1)
  reserve(people,1)
  reject(withDebt(legacy,10801))
  reject(withDebt(legacy,0))
  console.log('PASS wearer count',people)
}
// The same air envelope nests under camp data. A real paired-site save can
// charge the same battery and leave both workshop records byte-exact.
if(process.argv.includes('--camps')){
  cold(Uint8Array.from(readFileSync('build/camp-port.sav')))
  const port=save()
  g.key(19)
  act(101,930,931)
  tick(3367)
  act(1131,1136,1137)
  tick(1)
  assert.equal(stage(),3)
  reserve(g.life_crew(),1)
  const nested=save()
  assert.equal(nested[28],9)
  assert.equal(nested.at(-8),8)
  assert.equal(nested.at(-1040),6)
  assert.equal(excursionOffset(nested),excursionOffset(port))
  assert.deepEqual(nested.slice(-1032,-8),port.slice(-1032,-8))
  cold()
  console.log('PASS nested workshop and air')
}
