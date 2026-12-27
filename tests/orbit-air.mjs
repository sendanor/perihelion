// Use the actual ascent from sortie-air.mjs --fixtures, then transfer out
// and back with a breached hull. No fabricated flight or crew records.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns,importSave} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(7103968)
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
function debt(){
  const bytes=save()
  return bytes[28]===8?new DataView(bytes.buffer).getUint32(bytes.length-12,true):0
}
function leg(){
  act(1103)
  if(stage()===1){
    const used=debt()
    act(1104)
    for(let n=0;n<400&&stage()===1;n++)tick(1)
    assert.equal(debt(),used)
  }
  assert.equal(stage(),2)
  act(1105)
  assert.equal(stage(),4)
}
function finish(inspect){
  for(let n=0;n<2000&&stage()!==6;n++){
    if(stage()===5)act(1108)
    if(g.nav_speed.value===1)act(1104)
    tick(1)
  }
  assert.equal(stage(),6)
  if(inspect)inspect()
  act(1109)
  assert.equal(stage(),7)
  cold()
}
// A press can start with air remaining and finish on a newly drawn button
// with the same ID. Only a fresh press may override the automatic stop.
function heldAcrossSuit(outbound){
  cold(outbound)
  tick(25554-word(0))
  assert.equal(word(0),25554)
  assert.equal(debt(),10794)
  const approach=save()
  tick(2)
  const suit=save()
  tick(1)
  const next=save()
  for(const id of [1104,1162,1163]){
    cold(approach)
    g.touchUI.value=1
    if(id===1163)act(1160)
    if(id===1104)act(id)
    else act(id,id,id,id)
    assert.equal(g.nav_speed.value,id===1104?256:128)
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    const pressed=g.site_epoch.value
    tick(1)
    assert.equal(word(0),25556)
    assert.equal(g.life_fault(),4)
    assert.equal(g.nav_speed.value,1)
    assert.deepEqual(save(),suit)
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.site_touch(63,id,pressed)
    assert.equal(g.nav_speed.value,1,'held speed command crossed suit stop '+id)
    assert.notEqual(g.site_epoch.value,pressed)
    tick(1)
    assert.deepEqual(save(),next)
    g.frame(0)
    g.site_touch(63,id,g.site_epoch.value)
    const speed=id===1104?256:2
    assert.equal(g.nav_speed.value,speed)
    tick(1)
    assert.equal(word(0),25557+speed)
  }
  console.log('PASS held and fresh orbital speeds at suit transition 25556')
}
for(const people of [1,3]){
  cold(Uint8Array.from(readFileSync('build/air-climb-'+people+'.sav')))
  tick(2880)
  act(1181,930,1100)
  assert.equal(debt(),0)
  const plan=save()
  const bad=new Uint8Array(plan.length+12)
  bad.set(plan)
  bad[28]=8
  bad[bad.length-8]=6
  bad[bad.length-12]=1
  reseal(bad)
  assert.equal(importSave(g,bad),0)
  assert.deepEqual(save(),plan)
  leg()
  const start=word(0)
  act(1104)
  tick(1)
  assert.equal(word(0),start+1)
  assert.equal(g.nav_speed.value,1)
  assert.equal(debt(),people)
  act(1112)
  tick(60)
  assert.equal(word(0),start+1)
  assert.equal(debt(),people)
  act(1)
  cold()
  act(1104)
  const outbound=save()
  if(process.argv.includes('--fixtures'))writeFileSync('build/orbit-air-'+people+'.sav',outbound)
  for(let n=0;n<100&&debt()!==10800;n++){
    if(stage()===5){
      assert.equal(word(0),32143,'shadow precedes suit transition')
      cold()
      act(1108,1104)
    }
    tick(1)
    assert.equal(debt(),Math.min(10800,(word(0)-start)*people))
  }
  assert.equal(word(0),start+10800/people)
  assert.equal(g.nav_speed.value,1)
  assert.equal(g.life_fault(),4)
  if(process.argv.includes('--fixtures'))writeFileSync('build/orbit-suit-'+people+'.sav',save())
  cold()
  g.hd.value=1
  g.frame(0)
  assert.match(textRuns(g).join(' '),/SUIT AIR/)
  finish()
  assert.equal(debt(),10800)
  act(1110)
  cold()
  assert.equal(debt(),10800)
  act(1111)
  cold()
  assert.equal(stage(),7)
  assert.equal(debt(),10800)
  act(1110)
  leg()
  finish()
  assert.equal(debt(),10800)
  act(1114,1115,1111)
  cold()
  assert.equal(debt(),0)
  assert.equal(word(7103592),1)
  console.log('PASS transfer, departure warning, suit boundary, match, replot and home for',people)
  if(people===3)heldAcrossSuit(outbound)
}

// An orbital transfer can exhaust the cabin before reaching Thorn.
// The pressure suit remains available, without an invented suit timer.
function cabinEmpty(){
  g.hd.value=1
  g.frame(0)
  assert.equal(debt(),10800)
  assert.equal(g.life_fault(),4)
  assert.match(textRuns(g).join(' '),/CABIN EMPTY \/ SUIT AIR/)
}
for(const people of [1,3]){
  cold(Uint8Array.from(readFileSync('build/air-climb-'+people+'.sav')))
  tick(2880)
  act(1181,930,1100,1101,1101)
  leg()
  finish(cabinEmpty)
  cabinEmpty()
  const matched=save()
  assert.equal(word(0),97979)
  act(1220)
  cabinEmpty()
  act(1222)
  for(const [id,n] of [[1224,60],[1224,60],[1225,480],[1227,600]]){
    act(id)
    tick(n-1)
    cold()
    cabinEmpty()
    tick(1)
    cold()
    cabinEmpty()
    if(id===1225){
      assert.deepEqual(actionIds(g),[1227,1112])
      if(process.argv.includes('--fixtures'))writeFileSync('build/orbit-tether-'+people+'.sav',save())
    }
  }
  assert.equal(word(0),99179)
  assert.ok(actionIds(g).includes(1110))
  // Boundary control only. Keep the actual leak but vary remaining air.
  new DataView(matched.buffer).setUint32(matched.length-12,10800-60*people,true)
  reseal(matched)
  cold(matched)
  act(1220,1222,1224)
  tick(59)
  cold()
  assert.equal(debt(),10800-people)
  g.hd.value=1
  g.frame(0)
  assert.match(textRuns(g).join(' '),/LEAK \/ AIR SEC/)
  tick(1)
  cabinEmpty()
  const stopped=save()
  tick(60)
  assert.deepEqual(save(),stopped)
  act(1227)
  tick(60)
  cold()
  cabinEmpty()
  assert.ok(actionIds(g).includes(1110))
  console.log('PASS Thorn cabin at intercept, scan, tether, last breath and reel for',people)
}
