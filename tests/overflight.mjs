// Compare an actual ascent and scheduled return to a separate manual pilot.
// Use only the game controls for successful journeys. Synthetic states below
// isolate unavailable passes and rejection of forged countdowns.
import {integratedHold} from './orbit-fixture.mjs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
import {automatic,flight,stage,tick} from './lander-state.mjs'
import {reseal} from './save-envelope.mjs'

export function overflight(fresh,climb,cape,reference){
  let g
  function load(bytes){
    g=fresh()
    continueSave(g,bytes)
    g.touchUI.value=+cape
    assert.deepEqual(snapshot(g),bytes)
  }
  function advance(n){for(let i=0;i<n;i++)g.update(0)}
  function pose(){
    const a=flight(g)
    return [tick(g),...a.slice(0,6),a[12],a[13]]
  }
  function act(id){
    const before=pose()
    g.frame(200)
    assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
    g.touch_action(g.scene.value,id)
    assert.deepEqual(pose(),before,'command moved the craft '+id)
  }
  // The touchscreen uses the same physical range as the desktop marker,
  // even when the view is too narrow to show the pad itself.
  function checkRange(){
    const a=flight(g)
    const metres=Math.round(Math.hypot(a[0]-a[6],a[1]-a[7],a[2]-a[8]))
    const before=snapshot(g)
    for(const mode of [0,1]){
      g.touchUI.value=mode
      g.frame(200)
      assert.equal(g.padMetres.value,metres)
      assert(g.padX.value>=49 && g.padX.value<=591)
      assert.deepEqual(snapshot(g),before)
    }
    // 400 columns of the original 640 preserve angular positions in Wide.
    const original=g.padX.value
    g.tall_landing.value=1
    g.frame(200)
    assert.equal(g.padMetres.value,metres)
    assert(g.padX.value>=151&&g.padX.value<=489)
    assert(Math.abs(g.padX.value-320-(original-320)*400/640)<=1)
    assert.deepEqual(snapshot(g),before)
    g.tall_landing.value=0
    g.touchUI.value=+cape
  }
  const time=()=>cape?act(1180):g.key(10)
  const plan=()=>{act(937);act(930)}
  function unchanged(bytes){
    advance(15)
    g.frame(201)
    assert.deepEqual(snapshot(g),bytes)
  }
  load(climb)
  advance(2350)
  const hold=snapshot(g)
  load(hold)
  assert.equal(stage(g),4)
  act(937)
  assert.equal(g.scene.value,48)
  unchanged(hold)
  assert(!actionIds(g).some(i=>[1100,931,932,1181].includes(i)))
  act(995)
  act(930)
  unchanged(hold)
  if(cape)act(940)
  else g.key(2)
  assert.equal(g.scene.value,49)
  unchanged(hold)
  plan()
  act(cape?932:931)
  const delay=cape?36000:34800
  assert.equal(g.pass_left(),delay)
  assert.equal(automatic(g),0)
  assert.equal(g.tower_permit(),cape?2:1)
  const order=snapshot(g)
  const begin=tick(g)
  const stock=flight(g)[12]
  // A 128-tick request must stop at a 90-tick reply and the pending
  // ignition, even on a frame that could have entered the next phase.
  const orbitAt=n=>{
    load(order)
    advance(n)
    return snapshot(g)
  }
  const reply=orbitAt(90), ignition=orbitAt(delay), first=orbitAt(delay+1)
  load(order)
  const longCoast=()=>{ for(let i=0;i<4;i++)time() }
  longCoast()
  advance(1)
  assert.deepEqual(snapshot(g),reply)
  longCoast()
  advance(Math.ceil((delay-90)/128))
  assert.deepEqual(snapshot(g),ignition)
  advance(1)
  assert.deepEqual(snapshot(g),first)
  // Even the unchanged Time button can span a scheduled ignition.
  for(const accelerated of [false,true]){
    load(order)
    advance(delay-(accelerated?2:1))
    if(accelerated)longCoast()
    g.frame(0)
    const held=g.site_epoch.value
    advance(1)
    assert.deepEqual(snapshot(g),ignition)
    g.frame(0)
    g.site_touch(49,1180,held)
    advance(1)
    assert.deepEqual(snapshot(g),first,'old lift cannot restart acceleration at ignition')
  }
  load(order)
  longCoast()
  g.update(128)
  const takeover=snapshot(g)
  load(order)
  g.update(128)
  assert.deepEqual(snapshot(g),takeover)
  console.log('PASS 128x scheduled coast, takeover, reply and exact ignition',begin,delay)
  load(order)
  checkRange()
  time();time();time()
  advance(3)
  assert.equal(tick(g)-begin,90,'32x must stop on the exact reply')
  assert.equal(g.tower_wait(),0)
  advance(1)
  assert.equal(tick(g)-begin,91)
  time();time();time()
  advance(500)
  assert.equal(tick(g)-begin,16091)
  assert.equal(g.pass_left(),delay-16091)
  load(snapshot(g))
  advance(1)
  assert.equal(tick(g)-begin,16092,'restore at 1x')
  time();time();time()
  while(g.pass_left()&&tick(g)<begin+delay)g.update(0)
  assert.equal(tick(g),begin+delay)
  assert.equal(flight(g)[12],stock)
  assert.equal(automatic(g),1)
  checkRange()
  assert.equal(g.pass_left(),0)
  advance(1)
  assert.equal(tick(g),begin+delay+1,'1x at ignition')
  advance(1499)
  load(snapshot(g))
  const arrival=cape?integratedHold.cape:integratedHold.coast
  advance(arrival.steps-1501)
  assert.equal(stage(g),1)
  advance(1)
  assert.equal(tick(g),arrival.contact)
  assert.equal(stage(g),3)
  g.frame(200)
  assert.equal(g.padX.value,0,'touchdown clears marker')
  assert.deepEqual(snapshot(g),reference,'same touchdown as manually timed burn')
  load(order)
  for(const [offset,value] of [[2480,1],[2484,144000],[2484,0xffffffff],[2488,1],[2476,60001],[2476,0xffffffff],[2416,1],[4024,0],[4024,(cape?1:2)]]){
    const edited=order.slice()
    new DataView(edited.buffer).setUint32(edited.length-4100+offset,value,true)
    reseal(edited)
    assert.equal(importSave(g,edited),0,'invalid schedule at '+offset)
    assert.deepEqual(snapshot(g),order)
  }
  act(935)
  assert.equal(g.pass_left(),cape?34800:36000)
  assert.equal(g.tower_permit(),cape?1:2)
  advance(360)
  act(936)
  assert.equal(stage(g),4)
  assert.equal(g.pass_left(),0)
  assert.equal(g.tower_permit(),0)
  const aborted=snapshot(g)
  load(aborted)
  unchanged(aborted)
  plan()
  act(cape?932:931)
  assert(g.pass_left()>0)
  g.key(7)
  assert.equal(g.pass_left(),0)
  assert.equal(automatic(g),0)
  load(order)
  g.update(128)
  assert.equal(g.pass_left(),0)
  assert.equal(automatic(g),0)
  assert(flight(g)[12]<stock)
  load(hold)
  act(937);act(995);act(cape?933:1138)
  assert.equal(automatic(g),0)
  assert.equal(g.tower_permit(),cape?2:0)
  assert.equal(flight(g)[6],1500)
  load(snapshot(g))
  if(!cape){
    // A lower reserve can fund one pass but not the other. The forecast
    // must not depend on the original 800 m/s launch budget.
    load(hold)
    new Float64Array(g.memory.buffer,7102304,14)[12]=200
    const light=snapshot(g)
    load(light)
    plan()
    act(932)
    assert.equal(g.scene.value,48)
    unchanged(light)
    act(931)
    assert.equal(g.pass_left(),35400)
    const onlyCoast=snapshot(g)
    act(935)
    assert.deepEqual(snapshot(g),onlyCoast,'unavailable diversion keeps current guidance')
    // Re-plan on a later pass while the other approach is already visible.
    load(hold)
    plan()
    act(932)
    advance(34800)
    act(936)
    const near=snapshot(g)
    plan()
    unchanged(near)
    act(931)
    assert.equal(automatic(g),1)
    assert.equal(g.pass_left(),0)
    advance(integratedHold.coast.steps)
    assert.deepEqual(snapshot(g),reference,'immediate burn from live orbit')
    // A valid but exhausted save cannot authorize a burn on stale advice.
    load(order)
    advance(delay-1)
    new Float64Array(g.memory.buffer,7102304,14)[12]=0
    load(snapshot(g))
    advance(1)
    assert.equal(automatic(g),0)
    assert.equal(g.pass_left(),0)
    assert.equal(stage(g),1)
  }
  console.log('PASS '+(cape?'Cape':'Coast')+' live orbit, coast '+delay+', ×32, abort, cold restores and manual comparison')
}
