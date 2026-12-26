// Start at the unmodified pre-match saves prepared by orbits.mjs --thorn.
import {actionIds,continueSave,snapshot,importSave,textRuns} from './game-io.mjs'
import {reseal,resealFlight6,excursionOffset} from './save-envelope.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const state=()=>[word(7104056)&255,word(7104056)>>8&511,word(7104056)>>>17]
const pos=()=>[0,1,2,3].map(a=>g.nav_component(3,a))
const save=()=>snapshot(g)
function cold(bytes=save()){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(save(),new Uint8Array(bytes))
}
function frame(){
  const before=save()
  g.frame(0)
  assert.deepEqual(save(),before)
  return actionIds(g)
}
function read(re){frame();assert.match(textRuns(g).join(' '),re)}
function act(...ids){
  for(const id of ids){
    assert.ok(frame().includes(id),'missing '+id+' from '+frame())
    g.touch_action(g.scene.value,id)
  }
}
function tick(n){
  for(let i=0;i<n;i++)g.update(0)
}
function check(x,z,m){
  assert.deepEqual(state(),[x,z,m])
  cold()
  assert.deepEqual(state(),[x,z,m])
}
function reject(line,now){
  const before=save(),bad=before.slice()
  new DataView(bad.buffer).setUint32(excursionOffset(bad)+4056,line,true)
  if(now!==undefined){
    const view=new DataView(bad.buffer)
    view.setUint32(0,now-1,true)
    resealFlight6(bad)
    const control=new WebAssembly.Instance(code).exports
    continueSave(control,bad)
    assert.deepEqual(snapshot(control),bad)
    view.setUint32(0,now,true)
    resealFlight6(bad)
  }else reseal(bad)
  assert.equal(importSave(g,bad),0)
  assert.deepEqual(save(),before)
}
for(const route of [0,1]){
  cold(readFileSync('build/thorn-'+route+'.sav'))
  assert.ok(!frame().includes(1222))
  reject(1<<17)
  act(1109,1220,1222)
  check(0,0,1)
  // At zero travel a fresh retract is immediate. No free tick or fuel.
  const stock=()=>[g.ore(),g.funds(),word(100),word(144),word(7103992),word(7103996)]
  const inventory=stock()
  const instant=word(0),aboard=save()
  act(1227)
  check(0,0,0)
  assert.equal(word(0),instant)
  assert.deepEqual(stock(),inventory)
  act(1220,1222)
  assert.deepEqual(save(),aboard)
  const start=word(0),anchor=pos()
  for(const bad of [1,9<<17,(6<<17),(1<<17)|181,(1<<17)|120,(1<<17)|(481<<8)])reject(bad)
  act(1225)
  tick(299);check(0,299,4)
  // Change only slow feed to fast. Three steps from 299 would skip the stop at 300.
  reject((5<<17)|(299<<8))
  tick(1);check(0,300,7)
  read(/RIM STOP/)
  assert.ok(!frame().includes(1110))
  assert.deepEqual(stock(),inventory)
  act(1227)
  tick(300);check(0,0,0)
  act(1220,1222,1224)
  tick(32);check(32,0,3)
  act(1112)
  const paused=save()
  tick(121)
  assert.deepEqual(save(),paused)
  act(1)
  tick(28);check(60,0,1)
  reject((1<<17)|(1<<8)) // stopped between legal stations
  const limit=0xfffb6b20
  reject((6<<17)|60,limit-59) // one tick short of retraction
  reject((2<<17)|60,limit-1199) // no room to begin a left trim
  act(1223);tick(59);check(1,0,2)
  tick(1);check(0,0,1)
  act(1224);tick(60)
  act(1224);tick(60);check(120,0,1)
  act(1226)
  tick(99);check(120,297,5)
  tick(1);check(120,300,8)
  read(/SPEED STOP/)
  assert.deepEqual(stock(),inventory)
  assert.ok(!frame().includes(1226))
  act(1225)
  tick(59);check(120,359,4)
  tick(1);check(120,360,4)
  reject((4<<17)|(360<<8)|60)
  tick(120);check(120,480,1)
  read(/INSIDE THORN/)
  assert.deepEqual(frame(),g.ore()>=2?[1227,1228,1112]:[1227,1112])
  assert.deepEqual(stock(),inventory)
  const inside=save()
  if(process.argv.includes('--fixtures'))writeFileSync('build/thorn-inside-'+route+'.sav',inside)
  tick(60)
  assert.deepEqual(save(),inside)
  assert.notDeepEqual(pos(),anchor)
  assert.deepEqual(pos(),[0,1,2,3].map(a=>g.nav_component(4,a)))
  assert.equal(word(0)-start,1120)
  act(1227)
  tick(481);check(119,0,6)
  tick(119);check(0,0,0)
  assert.deepEqual(stock(),inventory)
  act(1110,1111)
  assert.ok(frame().includes(1220))
  console.log('PASS Thorn tether, rim and speed stops, entry, cold reel and home plan',route)
}

// A genuine quarry load must survive both an unsafe and a successful feed.
g=new WebAssembly.Instance(code).exports
g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
for(let n=0;n<7500&&word(44)!==2;n++)tick(1)
g.key(1)
tick(180)
act(99,101,111,114,115)
assert.equal(g.ore(),12)
cold()
act(99,101,930,1100,1101,1101,1103)
function fly(){
  const phase=word(7103968)
  act(1104)
  for(let n=0;n<400&&word(7103968)===phase;n++)tick(1)
}
fly()
act(1105)
fly()
if(word(7103968)===5){act(1108);fly()}
act(1109,1220,1222)
const stock=()=>[g.ore(),g.funds(),word(100),word(144)]
const initial=stock()
assert.equal(initial[0],12)
act(1224)
tick(29)
act(1227)
tick(29)
check(0,0,0)
act(1220,1222,1225)
tick(300)
check(0,300,7)
assert.deepEqual(stock(),initial)
act(1224)
tick(60)
act(1224)
tick(60)
act(1225)
tick(180)
check(120,480,1)
assert.deepEqual(stock(),initial)
act(1227)
tick(600)
check(0,0,0)
assert.deepEqual(stock(),initial)
act(1110,1103)
fly()
act(1105)
fly()
if(word(7103968)===5){act(1108);fly()}
act(1109,1114,1115,1111)
assert.equal(g.ore(),12)
console.log('PASS real 12 ore cargo through interrupted trim, missed rim, entry and return to home')

// A second Enter on the just-replaced Scan Mouth must not deploy the pilot.
// Then use the live canvas menu all the way through the throat and back.
cold(readFileSync('build/thorn-0.sav'))
const keys=(...commands)=>{for(const key of commands){frame();g.key(key)}}
keys(1,12,1)
assert.ok(frame().includes(1222))
const matched=save()
keys(1)
assert.deepEqual(save(),matched)
keys(12,1)
assert.deepEqual(state(),[0,0,1])
keys(1,1)
tick(60)
keys(12,1)
tick(60)
keys(12,12,1)
tick(480)
read(/INSIDE THORN/)
keys(1,1)
tick(600)
check(0,0,0)
console.log('PASS keyboard deliberate EVA, passage and reel')
