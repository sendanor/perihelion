// Run an owned observatory from a fresh pilot through the first fitted reading.
// --fixtures emits real saves for offline Chrome and touch runs.
import {reseal} from './save-envelope.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(code).exports
const ship=7102304, plot=7102560
let g=fresh()
const v = () => new DataView(g.memory.buffer)
const stage = () => v().getUint32(ship+120,true)
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const load = bytes => {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
const fixture = name => {
  if(process.argv.includes('--fixtures'))writeFileSync('build/base-'+name+'.sav',save())
}
function reload(bytes=save()) {
  g=fresh()
  assert.equal(load(bytes),1,'can restore save')
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),bytes)
}
function frame() {
  const prior=save()
  g.frame(160)
  assert.deepEqual(save(),prior,'draw cannot change the campaign')
}
function act(id){
  frame()
  const offered=Array.from({length:g.actionCount.value},(_,i)=>v().getUint32(10016+20*i,true))
  assert.ok(offered.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+offered)
  g.touch_action(g.scene.value,id)
}
const tick = (n,mask=0) => {while(n-->0)g.update(mask)}
function invalid(offset,value){
  const before=save(), broken=before.slice()
  const data=new DataView(broken.buffer)
  data.setUint32(broken.length-4100+2304+offset,value,true)
  reseal(broken)
  assert.equal(load(broken),0,'invalid record+'+offset)
  assert.deepEqual(save(),before)
}
function receipt(y, expected) {
  g.hd.value=1
  frame()
  const runs=Array.from({length:g.runsDrawn.value},(_,i)=>5308416+i*128)
  const text=runs.filter(p=>word(p+4)===y)
    .map(p=>Buffer.from(g.memory.buffer,p+16,v().getUint8(p+14)).toString()).join(' ')
  assert.match(text,expected)
}
function mapReceipt(expected){
  const before=save()
  g.key(12)
  assert.equal(g.scene.value,8)
  receipt(250,expected)
  g.key(12)
  assert.deepEqual(save(),before)
}
const word=p=>v().getUint32(p,true)
const at=offset=>word(plot+offset)
const watch=offset=>word(7102048+offset)
const until=fn=>{
  for(let n=0;n<8000;n++){if(fn())return;g.update(0)}
  assert.fail('timeout '+fn)
}
function freight(){
  assert.equal(g.scene.value,1)
  g.key(1)
  if(word(44)===2){
    act(53)
    act(84)
  }else {act(60);act(84)}
  g.key(7)
}
function dock(){until(()=>!(word(44)&1))}
// Divert after starting guidance so capture needs a separate command.
// Inspect the first manual write before any new simulation tick.
function samePort(inspectArrival) {
  const port=word(44)
  act(1120)
  g.key(22)
  g.key(7)
  g.key(22)
  assert.equal(g.course_hold(),1)
  act(1124)
  act(1126)
  tick(90)
  until(()=>g.dock_ready())
  const prior={clock:word(0),train:watch(4),work:at(384)}
  act(15)
  assert.deepEqual([word(44),word(0),g.sync_ready()],[port,prior.clock,1])
  inspectArrival(prior)
}
function interrupt(project){
  const before=save()
  samePort(({work,train})=>{
    if(!project){
      assert.ok(train>0 && train<720)
      assert.deepEqual([watch(0),watch(4),watch(52),at(372)],[1,0,1,1],'plate still reserved')
    }else{
      assert.ok(work>0 && work<240)
      assert.equal(at(384),project===5?work:0,'only fabrication can resume')
      assert.deepEqual([at(380),watch(4),watch(52)],[project,720,1])
    }
  })
  reload()
  reload(before)
}
function orbit(){
  act(949)
  act(936)
  tick(4200)
  act(1181)
  g.key(2)
  g.key(2)
  assert.equal(g.scene.value,1)
}
function briefing(){
  g.key(19)
  act(101)
  act(930)
}
function remote(){
  briefing()
  act(992)
  assert.equal(g.scene.value,53)
  assert.equal(stage(),0)
  inspect(false)
}
function back(){
  for(const s of [48,17,16,1]){
    g.key(2)
    assert.equal(g.scene.value,s)
  }
}
function land(){
  briefing()
  act(931)
  tick(4500)
  act(980)
  assert.equal(stage(),9)
}
function inspect(local){
  const before=save()
  act(1001)
  assert.equal(g.scene.value,54)
  const shot=()=>{
    frame()
    return Buffer.from(new Uint8Array(g.memory.buffer,65536+2560*50,2560*210))
  }
  const first=shot()
  // Directional keydown belongs to continuous camera input. Moving menu
  // focus as well would change which command Enter activates.
  const toolbar=()=>Buffer.from(new Uint8Array(g.memory.buffer,65536+2560*328,2560*28))
  const focus=toolbar()
  for(const key of [3,4,5,6]){
    g.key(key)
    assert.ok(shot().equals(first),'camera moves on simulation ticks only')
    assert.deepEqual(toolbar(),focus,'direction changed inspection focus')
  }
  // The host may deliver one finger's half of a parallel movement first.
  // Both interim values can exceed a zoom limit. Neither may move the
  // start of this gesture. Cancellation leaves the last displayed pose.
  function roundTrip(expected,dy,release){
    g.pointer(320,180,1)
    g.pointer(320,180+dy,0)
    assert.ok(!shot().equals(expected),'pinch reached opposite limit')
    g.pointer(320,180,0)
    g.pointer(320,180,release)
    g.pointer(320,180+dy,0)
    assert.ok(shot().equals(expected),'original separation restores exact radius')
  }
  roundTrip(first,-160,2)
  act(1003)
  assert.ok(!shot().equals(first))
  act(1002)
  assert.ok(shot().equals(first))
  act(1004)
  const close=shot()
  assert.ok(!close.equals(first))
  roundTrip(close,480,3)
  g.pointer(330,170,1)
  g.pointer(160,170,0)
  g.pointer(160,170,2)
  const side=shot()
  assert.ok(!side.equals(close))
  g.pointer(450,200,0)
  assert.ok(shot().equals(side),'pointer release stops orbiting')
  act(1005)
  const wide=shot()
  assert.ok(!wide.equals(side))
  roundTrip(wide,-480,2)
  // Hold the pointer at a nonzero offset during keyboard zoom. A small
  // orbit and its inverse must preserve the new range even at a limit.
  const orbitBack=()=>{
    const pose=shot()
    g.pointer(326,188,0)
    assert.ok(!shot().equals(pose),'drag still captured')
    g.pointer(320,188,0)
    assert.ok(shot().equals(pose),'horizontal drag preserves other zoom input')
  }
  g.pointer(320,170,1)
  g.pointer(320,188,0)
  tick(10,4)
  orbitBack()
  tick(10,8)
  orbitBack()
  act(1004)
  orbitBack()
  tick(5,4)
  orbitBack()
  act(1005)
  orbitBack()
  g.pointer(320,560,0)
  tick(5,8)
  const limit=shot()
  g.pointer(326,560,0)
  g.pointer(320,560,0)
  assert.ok(shot().equals(limit),'wide limit')
  g.pointer(320,560,2)
  assert.ok(!shot().equals(wide))
  if(local)g.key(2)
  else act(949)
  assert.equal(g.scene.value,53)
  // A local inspection spends 30 surface ticks. Archive views are paused.
  if(local){
    const view=new DataView(before.buffer),clock=before.length-4100+2484
    view.setUint32(clock,(view.getUint32(clock,true)+30)%144000,true)
    reseal(before)
  }
  assert.deepEqual(save(),before,'inspection must preserve a completed base')
}
function start(iris=false, cape=false, wait=false){
  g=fresh()
  g.boot(0)
  for(const k of [1,1,1,1,7]){
    g.frame(0)
    if(iris && g.scene.value===9)act(51)
    else g.key(k)
  }
  until(()=>word(44)===2)
  g.key(1)
  tick(180)
  g.key(19)
  for(const id of [101,111,114,115,930])act(id)
  if(wait){act(1182);act(1182)}
  act(cape?932:931)
  tick(4500)
  act(938)
  act(950)
  g.key(6)
  act(950)
  g.key(3)
  act(953)
  act(950)
  g.key(4)
  g.key(6)
  act(954)
  act(950)
  g.key(5)
  g.key(4)
  act(955)
  act(950)
  act(957)
  tick(120)
  act(949)
  act(980)
  reload()
  assert.equal(stage(),9)
  tick(480)
  assert.equal(g.ore(),2)
  inspect(true)
  assert.equal(at((cape?512:0)+364),iris?2:1)
}
// Sample only the diorama. Exclude titles, gauges, controls and inset.
function diorama(cape){
  const site=plot+(cape?512:0)
  const layout=new Uint8Array(g.memory.buffer,site,64).slice()
  const shots=[]
  for(const hd of [0,1]){
    g.hd.value=hd
    const basis=new Float64Array(g.memory.buffer,20000,9)
    g.attitude(124,67,24)
    const expected=basis.slice()
    frame()
    assert.deepEqual(basis,expected,'table restores all three flight camera axes')
    const rgb=new Uint32Array(g.memory.buffer,65536,640*360)
    const cell=t=>rgb[(95-6*(t>>3))*640+25+6*(t&7)]
    for(let t=0;t<64;t++)assert.equal(cell(t)===0xffb7f972,layout[t]!==0,'completed plot '+t)
    for(const t of cape?[8,47]:[13,56])assert.equal(cell(t),cape?0xffdbbe9b:0xff5589ce)
    assert.equal(rgb[76*640+20]===0xfff9e45e,!cape,'the gate belongs to Coast')
    // The survey inset and the lit modules can both differ without either
    // terrain mesh being present. Look outside their bounds at each edge.
    const count=(x,y,w,h,test)=>{
      let hits=0
      for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
        const c=rgb[640*v+u]
        if(test(c&255,c>>>8&255,c>>>16&255))hits++
      }
      return hits
    }
    const ledge=count(246,108,43,35,(r,g,b)=>g>150&&b>120)
    assert.equal(ledge>100,cape,'pale caps on the northeast basalt ledge')
    const ice=count(52,100,75,27,(r,g,b)=>b>100)
    assert.equal(ice>400,!cape,'split ice under the western survey inset')
    const gate=count(23,138,40,28,(r,g,b)=>g>140&&b>g+18&&g>r+42)
    assert.equal(gate>40,!cape,'frosted apron outside the pressure door')
    assert.ok(rgb.every(c=>c>>>24===255),'no unresolved material markers')
    shots.push(rgb.slice(100*640,250*640).filter((_,i)=>i%640<316))
  }
  g.hd.value=0
  return {layout,shots}
}
start()
const coastView=diorama(false)
const home=save()
orbit()
remote()
receipt(123,/LAND HERE TO MEET THE LOCAL TEAM/)
back()
reload(home)
const initial=g.funds()
// A dispatcher with no uncommitted funds cannot hire on the story budget.
v().setInt32(3208, v().getInt32(3208,true)-initial, true)
const broke=save()
act(983)
assert.deepEqual(save(),broke)
reload(home)
act(981)
assert.equal(at(372),1)
invalid(256+364,2)
invalid(256+368,2)
invalid(256+372,2)
invalid(256+376,2)
invalid(256+388,1)
const deposit=save()
act(984)
assert.deepEqual(save(),deposit)
act(983)
assert.equal(g.funds(),initial-1)
assert.equal(at(376),1)
act(985)
assert.equal(watch(52),1)
reload()
receipt(288,/COAST 1 ORE HELD 0 \/ 720/)
const held=save()
act(982)
for(const id of [880,881,882])g.watch_act(id)
assert.deepEqual(save(),held)
invalid(256+372,0)
invalid(256+376,0)
invalid(-256+52,2)
invalid(-256+52,3)
act(986)
act(982)
assert.equal(g.funds(),initial-1)
assert.equal(g.ore(),2)
act(981)
act(985)
orbit()
interrupt(0)
freight()
until(()=>watch(4)===719)
receipt(58,/COAST 1 ORE HELD 719 \/ 720/)
mapReceipt(/COAST 1 ORE HELD 719 \/ 720/)
reload()
receipt(58,/COAST 1 ORE HELD 719 \/ 720/)
assert.equal(at(372),1)
tick(1)
assert.equal(at(372),0)
assert.equal(watch(16),24)
assert.equal(watch(12),30)
receipt(58,/COAST 1 ORE USED 720 \/ 720/)
mapReceipt(/COAST 1 ORE USED 720 \/ 720/)
invalid(256+372,1)
dock()
remote()
receipt(288,/COAST 1 ORE USED 720 \/ 720/)
const evidence=save()
for(const id of [981,982,991])g.touch_action(53,id)
assert.deepEqual(save(),evidence)
act(988)
receipt(122,/PREDICTION +\/ +250 TICKS/)
receipt(145,/TAKE A FLIGHT TO TEST THE NEXT TEN BEATS/)
back()
interrupt(2)
freight()
dock()
assert.equal(at(380),3)
remote()
act(987)
receipt(122,/PREDICTION +\/ +240 TICKS/)
back()
interrupt(1)
freight()
tick(185)
assert.ok(at(384)>0)
reload()
invalid(256+384,241)
dock()
assert.equal(at(380),4)
remote()
act(990)
assert.equal(at(380),4)
back()
land()
fixture('verified')
act(990)
assert.equal(at(380),4)
act(981)
act(990)
assert.equal(at(380),5)
assert.equal(g.ore(),0)
const reserved=save()
act(981)
assert.deepEqual(save(),reserved)
assert.equal(at(372),0)
orbit()
interrupt(5)
freight()
tick(299)
reload()
assert.equal(at(384),299)
invalid(256+384,300)
tick(1)
assert.equal(at(380),6)
dock()
land()
fixture('ready')
act(991)
assert.equal(at(380),7)
reload()
orbit()
const vane=save()
samePort(()=>assert.equal(at(380),7))
g.request()
g.suspend()
assert.equal(g.request(),1)
g.storage(1)
act(1210)
act(1212)
assert.equal(g.request(),6)
assert.equal(g.timeline_prepare(456n),vane.length+36)
g.timeline_commit(456n)
reload()
tick(50000)
assert.equal(g.timeline_now(),50000n)
assert.ok(g.lane_span()>7300)
const cash=g.funds()
freight()
until(()=>at(380)===8)
assert.equal(word(0)%24,0)
const reading=v().getFloat64(64,true)
assert.ok(Math.abs(reading-g.lane_span()/2)<120)
assert.ok(Math.abs(reading-2800)>120)
assert.equal(g.funds(),cash+3)
reload()
assert.deepEqual([at(380),g.funds()],[8,cash+3])
console.log('PASS staffed plate, interrupted predictions, paused manufacturing and one moving vane trial')
reload(vane)
const funds=g.funds()
freight()
receipt(58,/NEXT PEAK/)
until(()=>at(380)===8)
assert.equal(g.funds(),funds+3)
assert.equal(word(0)%24,0)
assert.ok(Math.abs(v().getFloat64(64,true)-2800)<120)
reload()
dock()
remote()
assert.equal(at(380),8)
receipt(288,/COAST 1 ORE USED 720 \/ 720/)
invalid(256+380,9)
invalid(256+384,1)
// Keep a real stocked and staffed lab intact across the Veil.
reload(deposit)
act(983)
orbit()
const site=()=>new Uint8Array(g.memory.buffer,plot,512).slice()
const coast=site()
g.key(19)
for(const id of [108,285,288])act(id)
tick(241)
assert.equal(g.system_id(),1)
g.key(7)
until(()=>word(44)===2)
reload()
g.key(1)
act(293)
tick(241)
assert.equal(g.system_id(),0)
reload()
land()
assert.deepEqual(site(),coast)
assert.equal(at(372),1)
act(982)
assert.equal(g.ore(),2)
// Compare the three alternatives with the same staffed-site ledger.
for(const [id,cost,duration] of [[880,2,720],[881,1,480],[882,0,240]]){
  reload(deposit)
  act(983)
  orbit()
  const before=g.funds()
  g.watch_act(id)
  assert.equal(g.funds(),before-cost)
  assert.equal(watch(52),0)
  remote()
  g.touch_action(53,985)
  assert.equal(watch(0),id-879)
  back()
  freight()
  dock()
  assert.equal(watch(4),duration)
  assert.equal(at(372),1)
  remote()
  act(987)
  assert.equal(at(380),1)
}
start(true,true)
const capeView=diorama(true)
assert.deepEqual(capeView.layout,coastView.layout)
for(const hd of [0,1]){
  const difference=coastView.shots[hd].reduce((n,c,i)=>n+(c!==capeView.shots[hd][i]),0)
  assert.ok(difference>9000,'matching structures need distinct geological sections: '+difference)
}
act(981)
act(983)
act(985)
reload()
assert.equal(watch(52),2)
assert.equal(at(512+376),2)
assert.equal(at(372),0)
g.advance(988)
assert.equal(watch(52),0)
act(982)
assert.equal(g.ore(),2)
reload()
// Repeat construction in active weather. Both trips retain real supplies,
// a working link and a local inspection after the same cold restore.
for(const cape of [false,true]){
  start(false,cape,true)
  assert.equal(g.wx_kind(),cape?4:2)
  fixture(cape?'thunder':'snow')
  act(1001)
  frame()
  const front=Buffer.from(new Uint8Array(g.memory.buffer,65536+2560*50,2560*210))
  const phase=g.wx_time()
  tick(300)
  assert.equal(g.wx_time(),phase+300)
  frame()
  assert.ok(!front.equals(Buffer.from(g.memory.buffer,65536+2560*50,2560*210)))
  act(949)
  assert.equal(stage(),9)
  assert.equal(g.ore(),2)
}
console.log('PASS two founders, both observatories, reserved ore, rejected and confirmed forecasts, workshop resupply, fitted reading and payout')
