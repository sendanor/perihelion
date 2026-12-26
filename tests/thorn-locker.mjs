// A clean delivery and a real quarry extraction pay for a physical cache.
// Both visits use the live menu. Only isolated boundary probes edit bytes.
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {excursionOffset,reseal,resealFlight6} from './save-envelope.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const old=process.argv.includes('--control')
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const state=()=>word(7104064)
const stage=()=>word(7103968)
const save=()=>snapshot(g)
const position=()=>[0,1,2,3].map(a=>g.nav_component(3,a))
const ticks=n=>{while(n-->0)g.update(0)}
function cold(bytes=save()){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(save(),new Uint8Array(bytes))
}
function frame(){
  const before=save()
  g.hd.value=1
  g.frame(0)
  assert.deepEqual(save(),before)
  return actionIds(g)
}
function act(...ids){
  for(const id of ids){
    const choices=frame()
    assert.ok(choices.includes(id),id+' missing at '+word(0)+' from '+choices+' / '+textRuns(g).join(' '))
    g.touch_action(g.scene.value,id)
  }
}
function blocked(...ids){
  for(const id of ids){
    const before=save()
    assert(!frame().includes(id),'unexpected '+id)
    g.touch_action(g.scene.value,id)
    assert.deepEqual(save(),before)
  }
}
function reject(value,offset=4064){
  const before=save(),bad=before.slice()
  new DataView(bad.buffer).setUint32(excursionOffset(bad)+offset,value,true)
  reseal(bad)
  assert.equal(importSave(g,bad),0,'invalid record accepted '+value)
  assert.deepEqual(save(),before)
}
function fly(){
  const phase=stage()
  act(1104)
  for(let n=0;n<400&&stage()===phase;n++)ticks(1)
  assert.notEqual(stage(),phase)
}
function transfer(){
  act(1103)
  fly()
  act(1105)
  fly()
  if(stage()===5){act(1108);fly()}
  act(1109)
}
function home(){
  act(1227)
  blocked(1228,1229,1230)
  ticks(600)
  act(1110)
  transfer()
  act(1114,1115,1111)
  assert.equal(g.scene.value,48)
  cold()
}
function enter(miss){
  act(1220,1222)
  if(miss){
    act(1225)
    ticks(300)
    blocked(1228,1229,1230)
    assert.equal(g.ore(),12)
  }
  for(let n=0;n<2;n++){
    act(1224)
    ticks(60)
  }
  act(1225)
  ticks(miss?179:479)
  blocked(1228,1229,1230)
  cold()
  ticks(1)
  cold()
  frame()
  assert.match(textRuns(g).join(' '),/INSIDE THORN/)
}
function picture(){
  frame()
  return new Uint32Array(g.memory.buffer,65536,640*360).slice()
}
function changed(before,after){
  let count=0
  for(let y=42;y<304;y++)for(let x=0;x<316;x++){
    if(before[y*640+x]!==after[y*640+x]){
      assert(x>158,'unrelated change in left half of visor')
      assert.equal(after[y*640+x]>>>24,255,"transparent locker face")
      count++
    }
  }
  return count
}
function trade(id,held,ore){
  const frozen=[word(0),word(100),word(144),g.funds(),...position()]
  act(id)
  const after=save()
  g.touch_action(63,id)
  blocked(id)
  assert.deepEqual(save(),after)
  cold()
  assert.equal(g.ore(),ore)
  assert.equal(state(),held)
  assert.deepEqual([word(0),word(100),word(144),g.funds(),...position()],frozen)
}
for(const founder of [0,1]){
  g=fresh()
  g.boot(0)
  act(2,50+founder,15,15)
  g.key(7)
  for(let n=0;n<7500&&word(44)!==2;n++)ticks(1)
  g.key(1)
  ticks(180)
  act(99,101,111,114,115)
  assert.equal(g.ore(),12)
  cold()
  act(99,101,930,1100,1101,1101)
  if(!old){
    blocked(1234)
    assert.match(textRuns(g).join(' '),/SHIP ORE 12 LOCKER 2 ORE STORE 1 ORE ORE AFTER 9 NO CREW/)
  }
  const installed=(founder+1)*256+2
  // A real owner and enough ore still require a matching survey.
  reject(installed)
  transfer()
  const first=position(),start=word(0)
  enter(true)
  const bare=picture()
  const base=save()
  if(process.argv.includes('--fixtures'))writeFileSync('build/thorn-build-'+founder+'.sav',base)
  assert.equal(state(),0)
  reject(installed)
  if(!old){
    for(const ore of [0,1,2]){
      const budget=base.slice()
      new DataView(budget.buffer).setUint32(excursionOffset(base)-4096-580+24,ore,true)
      resealFlight6(budget)
      cold(budget)
      if(ore===2)trade(1228,installed,0)
      blocked(1228,1229,1230)
    }
    cold(base)
    frame()
    assert.match(textRuns(g).join(' '),/BUILD COST.*2 ORE/)
    trade(1228,installed,10)
    const empty=picture()
    assert.match(textRuns(g).join(' '),founder?/IRIS .*THORN LOCKER/:/MARA .*THORN LOCKER/)
    assert(changed(bare,empty)>1000)
    reject(installed+1)
    reject((2-founder)*256+2)
    reject(installed-1)
    reject(installed+2)
    reject(0xffffffff)
    reject(1,4068)
    trade(1229,installed+1,9)
    if(process.env.LEGACY_WASM){
      const legacy=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.LEGACY_WASM))).exports
      continueSave(legacy,base)
      const before=snapshot(legacy)
      assert.equal(importSave(legacy,save()),0)
      assert.deepEqual(snapshot(legacy),before)
    }
    const loaded=picture()
    const delta=changed(empty,loaded)
    assert(delta>100)
    cold(base)
    assert.equal(state(),0)
    assert.equal(g.ore(),12)
    trade(1228,installed,10)
    trade(1229,installed+1,9)
    console.log('PASS install and stow, right wall pixels',changed(bare,empty),delta)
  }
  home()
  assert.equal(g.ore(),old?12:9)
  act(99,101,930,1100)
  if(old)act(1101,1101)
  else{
    if(frame().includes(1113)){
      blocked(1234)
      act(1113)
    }
    const before=save()
    // Isolate the last fuel unit. Preserve the depot invariant.
    const short=before.slice(),view=new DataView(short.buffer)
    view.setUint32(100,9999,true)
    view.setUint32(140,view.getUint32(140,true)+1,true)
    resealFlight6(short)
    cold(short)
    blocked(1234)
    act(1113)
    assert(frame().includes(1234))
    cold(before)
    if(process.argv.includes('--fixtures'))writeFileSync('build/thorn-find-'+founder+'.sav',before)
    act(1234)
    blocked(1234)
    assert.match(textRuns(g).join(' '),/SHIP ORE 9 LOCKER BUILT TAKE 1 ORE ORE AFTER 10 NO CREW/)
    const picked=save()
    cold(before)
    act(1101,1101)
    assert.deepEqual(save(),picked)
  }
  act(1102)
  if(frame().includes(1113))act(1113)
  transfer()
  const second=position()
  assert(Math.hypot(second[0]-first[0],second[1]-first[1])>1)
  if(!old){
    assert.equal(state(),installed+1)
    blocked(1228,1229,1230)
  }
  enter(false)
  if(!old){
    assert.match(textRuns(g).join(' '),/STORED .*1 ORE/)
    assert.match(textRuns(g).join(' '),founder?/IRIS .*THORN LOCKER/:/MARA .*THORN LOCKER/)
    blocked(1228,1229)
    trade(1230,installed,10)
    frame()
    assert.match(textRuns(g).join(' '),/EMPTY .*HOLDS 1 ORE/)
  }
  console.log('PASS two matches',founder,start,word(0)-600,'remaining ore',g.ore())
  home()
  assert.equal(state(),old?0:installed)
  assert.equal(g.ore(),old?12:10)
  if(!old){
    const base=save()
    act(99,101,930,1100)
    if(frame().includes(1113))act(1113)
    if(process.argv.includes('--fixtures'))writeFileSync('build/thorn-empty-'+founder+'.sav',save())
    const empty=save()
    act(1101,1101)
    const manual=save()
    cold(empty)
    act(1238)
    assert.deepEqual(save(),manual)
    blocked(1234,1238)
    assert.match(textRuns(g).join(' '),/SHIP ORE 10 LOCKER BUILT STORE 1 ORE ORE AFTER 9 NO CREW/)
    cold()
    transfer()
    enter(false)
    trade(1229,installed+1,9)
    home()
    assert.equal(state(),installed+1)
    assert.equal(g.ore(),9)
    console.log('PASS unstaffed resupply and return',founder)
    cold(base)
  }
  // Initialize a previously empty lander and pay for a real surface pad.
  // Both paid sites must remain funded after loading.
  act(99,101,930,931)
  ticks(4800)
  act(938,950,957)
  cold()
  assert.equal(g.ore(),old?10:8)
  reject(installed+1)
}
