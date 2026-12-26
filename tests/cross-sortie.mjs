// Start at camp.mjs --fixtures with 12 mined ore, five in the two outposts.
// Exercise the real v9 -> v8 -> v6 nesting and one shared material ledger.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns,importSave} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(7103968)
const tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
const save=()=>snapshot(g)
function cold(bytes=save()){
  g=fresh()
  g.hd.value=1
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
function leg(){
  act(1103)
  if(stage()===1){
    act(1104)
    for(let n=0;n<400&&stage()===1;n++)tick(1)
  }
  assert.equal(stage(),2)
  act(1105)
  assert.equal(stage(),4)
  for(let n=0;n<2000&&stage()!==6;n++){
    if(stage()===5)act(1108)
    if(g.nav_speed.value===1)act(1104)
    tick(1)
  }
  assert.equal(stage(),6)
  act(1109)
  assert.equal(stage(),7)
  cold()
}
function report(){
  g.frame(0)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
const initial=Uint8Array.from(readFileSync('build/camp-port.sav'))
const camps=bytes=>bytes.slice(-1032,-8)
function reconcile(held){
  cold()
  const b=save()
  assert.equal(b[28],9)
  assert.deepEqual(camps(b),camps(initial))
  assert.equal(b[excursionOffset(b)+4064],held)
  assert.equal(g.ore()+held+5,12)
}

cold(initial)
act(99,108,291,330,100,100,100)
assert.equal(g.life_crew(),3)
act(99,101,930,931)
tick(3367)
act(1131,1136,1137)
tick(1)
assert.equal(g.life_fault(),2)
act(936)
tick(2980)
reconcile(0)
act(1181,930,995)
assert.match(report(),/CAPE LEAK .*SUITS BY PAD/)
act(994)
assert.match(report(),/COAST LEAK .*AT PAD 4 S/)
act(1100,1101,1101)
leg()
act(1220,1222,1224)
tick(60)
act(1224)
tick(60)
act(1225)
tick(480)
reconcile(0)
assert.equal(word(0),98579)
assert.equal(g.life_fault(),4)
assert.match(report(),/CABIN EMPTY .*SUIT AIR/)
act(1228)
reconcile(2)
// A full locker with the same five ore aboard would require 13 mined ore.
// Reseal all three envelopes and prove the unchanged control still matches.
const empty=save()
assert.equal(empty.at(-8),8)
assert.equal(empty.at(-1040),6)
for(const held of [2,3]){
  const copy=empty.slice()
  copy[excursionOffset(copy)+4064]=held
  for(const [version,length] of [[6,-1044],[8,-1032],[9,copy.length]]){
    copy[28]=version
    reseal(copy.subarray(0,length))
  }
  if(held===2)assert.deepEqual(copy,empty)
  else assert.equal(importSave(g,copy),0)
  assert.deepEqual(save(),empty)
}
act(1229)
reconcile(3)
assert.equal(g.life_fault(),4)
if(process.argv.includes('--fixtures'))writeFileSync('build/cross-locker.sav',save())
act(1227)
tick(600)
act(1110)
leg()
act(1114,1115,1111)
reconcile(3)
assert.equal(g.life_fault(),0)
g.key(19)
act(101,930,1200,1207,1201)
tick(22145)
reconcile(3)
assert.match(report(),/PAD B .*AT SITE B/)
assert.equal(g.life_fault(),4)
act(970)
tick(45,2)
tick(160,4)
act(973)
tick(180,4)
reconcile(3)
const radius=()=>Math.hypot(...new Float32Array(g.memory.buffer,7102436,2))
assert.ok(radius()>8)
if(process.argv.includes('--fixtures'))writeFileSync('build/cross-rover.sav',save())
act(972)
tick(1000)
assert.ok(radius()<=6.4)
act(971)
reconcile(3)
assert.equal(g.scene.value,49)
assert.match(report(),/PAD B .*AT SITE B/)
console.log('PASS three crew, two intact pads, breached cabin, 2+1 at Thorn and 4 aboard after B excursion')
