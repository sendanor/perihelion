// AT03. Fly real approaches with both founders. The radio is a paused
// decision point. Only an actual landing can affect the pilot's wallet.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(ship+120)
const guided=()=>word(ship+112)
const motion=()=>new Float64Array(g.memory.buffer,ship,14)
const height=()=>Math.hypot(...motion().slice(0,3))-10000
const tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function until(test){
  for(let n=0;n<7500&&!test();n++)g.update(0)
  assert.ok(test(),'unreached state after tick '+word(ship+124)+' in lander stage '+stage())
}
function cold(bytes=snapshot(g)){
  g=fresh()
  continueSave(g,bytes,'restore lander state')
  assert.deepEqual(snapshot(g),bytes)
}
function choices(){
  const before=snapshot(g)
  g.frame(100)
  assert.deepEqual(snapshot(g),before,'draw must not advance the approach')
  return actionIds(g)
}
function locate(id){
  const ids=choices(),i=ids.indexOf(id)
  assert.ok(i>=0,id+' missing from '+ids+' in scene '+g.scene.value)
  const p=10000+20*i
  return [word(p)+(word(p+8)>>1),word(p+4)+(word(p+12)>>1)]
}
function act(id){
  locate(id)
  g.touch_action(g.scene.value,id)
}
function start(founder){
  g=fresh()
  g.boot(0)
  g.frame(0)
  g.key(1)
  act(50+founder)
  g.key(1)
  g.key(1)
  g.key(7)
  until(()=>word(44)===2)
  g.key(1)
  tick(180)
  assert.equal(word(2604),founder)
  assert.equal(g.funds(),2)
  const mill=snapshot(g)
  assert.equal(mill[28],3)
  cold(mill)
  return mill
}
function channel(zone,wait){
  assert.equal(g.tower_permit(),zone,'requested district')
  assert.equal(g.tower_wait(),wait,'remaining radio ticks')
}
function launch(site,manual=false){
  g.key(19)
  act(101)
  act(930)
  if(manual)act(993+site)
  act(manual?933:930+site)
  assert.equal(g.scene.value,49)
  assert.equal(stage(),1)
  assert.equal(guided(),Number(!manual))
  assert.equal(motion()[6],site===1?56:1500)
  channel(site,90)
}
function radio(){
  assert.equal(g.scene.value,49)
  assert.ok(choices().includes(1131))
  g.key(24)
  assert.equal(g.scene.value,65)
}
function returnHome(){
  act(936)
  assert.equal(stage(),2)
  until(()=>stage()===4)
  act(937)
  cold()
  assert.equal(stage(),0)
  assert.equal(g.scene.value,1)
}
function confirmation(){
  radio()
  const before=snapshot(g)
  const warning=locate(1136)
  g.pointer(...warning,1)
  g.pointer(...warning,2)
  g.touch_action(65,1137)
  assert.deepEqual(snapshot(g),before,'no release before drawing the warning')
  const confirm=locate(1137)
  assert.notDeepEqual(warning,confirm)
  g.pointer(...warning,1)
  g.pointer(...warning,2)
  assert.deepEqual(snapshot(g),before,'two clicks in place must not release')
  cold()
  radio()
  assert.ok(!choices().includes(1137),'never restore a pending release')
  act(1136)
  act(1137)
  assert.equal(g.scene.value,49)
  assert.equal(guided(),0)
  channel(0,0)
  const silent=snapshot(g)
  g.touch_action(65,1137)
  assert.deepEqual(snapshot(g),silent,'duplicate command after resuming')
}
function traffic(site){
  launch(site)
  tick(89)
  channel(site,1)
  const pending=snapshot(g)
  act(1131)
  tick(120,128)
  act(1132)
  assert.deepEqual(snapshot(g),pending,'listen in silence with the flight paused')
  cold()
  channel(site,1)
  radio()
  act(1133)
  assert.equal(g.tower_replied(),1)
  assert.ok(!choices().includes(1133))
  channel(site,1)
  g.key(2)
  assert.equal(g.scene.value,49)
  cold()
  assert.equal(g.tower_replied(),1)
  channel(site,1)
  tick(1)
  channel(site,0)
  cold()
  const epoch=g.berth_epoch.value
  act(935)
  channel(3-site,90)
  assert.equal(g.tower_replied(),0)
  tick(1)
  act(935)
  channel(site,90)
  assert.notEqual(g.berth_epoch.value,epoch,'same address must not restore a held command')
  tick(90)
  channel(site,0)
  confirmation()
  assert.equal(g.tower_strikes(),0)
  radio()
  act(1133)
  channel(0,0)
  act(1134)
  channel(site,90)
  assert.equal(g.scene.value,49)
  tick(90)
  channel(site,0)
  g.key(7)
  assert.equal(guided(),1)
  until(()=>stage()===3)
  assert.equal(g.tower_breach(),0)
  assert.equal(g.tower_strikes(),0)
  assert.equal(g.funds(),2)
  cold()
  returnHome()
  launch(3-site,true)
  tick(60)
  channel(3-site,30)
  act(936)
  assert.equal(stage(),2)
  until(()=>stage()===4)
  assert.equal(g.tower_strikes(),0,'abort during a pending call is legal')
  assert.equal(g.funds(),2)
  cold()
}
for(const founder of [0,1]){
  start(founder)
  traffic(1+founder)
  console.log('PASS surface call, acknowledgement, diversion, release, grant and abort for founder',founder)
}
