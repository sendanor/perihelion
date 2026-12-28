// Start from real flight fixtures. Read the stored vector, never a JS
// replacement for flight guidance. Stage loads use fresh Wasm instances.
import {integratedHold,orbitFixture} from './orbit-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick,automatic} from './lander-state.mjs'
import {chartPin} from './chart-pin.mjs'
import {reseal,excursionOffset} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
function recordTouchdown(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/patch-'+name+'.sav',snapshot(g))
}
const berth=readFileSync('build/land-berth.sav')
const orbit=readFileSync(process.env.HELD_ORBIT_SAVE||'build/land-reentry.sav')
let g
function load(bytes,touch=0){
  g=fresh()
  continueSave(g,bytes)
  g.hd.value=1
  g.touchUI.value=touch
  assert.deepEqual(snapshot(g),new Uint8Array(bytes))
}
const frame=()=>{g.frame(100);return textRuns(g).join(' ')}
function act(id){
  frame()
  assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
function chart(from=berth,touch=0){
  load(from,touch)
  if(stage(g)===4)act(937)
  else {g.key(19);act(101);act(930)}
  assert.equal(g.scene.value,48)
  const before=snapshot(g)
  act(1200)
  assert.match(frame(),/FREE PIN/)
  assert.deepEqual(snapshot(g),before)
}
function tap(x,y){
  g.pointer(x,y,1)
  g.pointer(x,y,2)
  return frame()
}
// Reserve the complete survey button band, including when only the
// no-services notice occupies it. HD text is composited after buttons.
function liftLayout(){
  const view=new DataView(g.memory.buffer)
  const runs=textRuns(g).map((text,i)=>{
    const p=5308416+128*i
    return {text,x:view.getInt32(p,true),y:view.getInt32(p+4,true)}
  })
  for(const prefix of ['AUTO LIFT /','ESTIMATE FOR LIFT']){
    const row=runs.find(r=>r.text.startsWith(prefix))
    assert.ok(row,prefix)
    assert.ok(row.y+10<=203 || row.y>=225,'lift report overlaps survey slots')
    // The completed return peak now shares the return row. None of its
    // fixed glyph runs may overlap the fuel text, one another or a button.
    if(prefix==='AUTO LIFT /'){
      const same=runs.filter(r=>r.y===row.y && r.x>=305).sort((a,b)=>a.x-b.x)
      for(let i=0;i<same.length;i++){
        const end=same[i].x+same[i].text.length*6
        assert.ok(end<=(same[i+1]?.x??640),same[i].text+' overlaps or clips the return row')
      }
    }
    for(const other of runs)if(other!==row && other.x>=305 && other.text!=='LAND OK /' &&
      !(prefix==='AUTO LIFT /' && other.y===row.y && other.x>row.x))
      assert.ok(Math.abs(row.y-other.y)>=10,row.text+' overlaps '+other.text)
  }
}
function far(){
  for(let i=0;i<4;i++)g.key(27)
  assert.match(tap(154,170),/WATER/)
  assert(!actionIds(g).includes(1201))
  assert.match(tap(90,170),/PLANETARY.*AUTO LAND/)
}
function advance(n){for(let i=0;i<n;i++)g.update(0)}
const bases=()=>new Uint8Array(g.memory.buffer,7102560,1024).slice()
const pose=()=>[tick(g),...flight(g).slice(0,6),...flight(g).slice(12)]
function reject(offset,value,double=false){
  const before=snapshot(g),edited=before.slice()
  new DataView(edited.buffer)[double?'setFloat64':'setUint32'](excursionOffset(edited)+2304+offset,value,true)
  reseal(edited)
  assert.equal(importSave(g,edited),0,'Accepted '+offset+' = '+value)
  assert.deepEqual(snapshot(g),before)
}
chart()
const initial=frame()
for(const minutes of [10,20,30,0]){
  g.key(10)
  assert.equal(g.wx_minutes(),minutes)
  assert.match(frame(),new RegExp('DELAY '+minutes+' MIN T'))
}
assert.equal(tap(39,70),initial,'miss outside the limb')
g.pointer(154,170,1);g.pointer(190,190,3)
assert.equal(frame(),initial)
g.pointer(154,170,1);g.pointer(240,170,0);g.pointer(240,170,2)
assert.equal(frame(),initial,'drag only changes camera')
g.key(8)
assert.notEqual(frame(),initial)
g.key(2)
frame()
assert(actionIds(g).includes(994))
g.key(17)
g.key(8)
const old=g.site_epoch.value
far()
g.site_touch(48,1201,old)
assert.equal(g.scene.value,48)
act(1204)
frame()
assert(actionIds(g).includes(995))

// The exact limb has 12 integer pixels. The mint arms at offsets 7..11
// lie outside the pin disc. Check the image the pilot actually receives.
function marked(x,y){
  const pixels=new Uint32Array(g.memory.buffer,65536,640*360)
  return [7,8,9,10,11].every(i=>pixels[y*640+x+i]===0xffb7f972)
}
const sweep=process.argv.includes('--rim')
let rims=0
const angles=[[12,24]]
if(sweep)angles.push([0,0],[49,-32],[-64,44],[83,75])
for(const [dx,dy] of angles){
  chart()
  if(dx||dy){
    g.pointer(110,170,1);g.pointer(110+dx,170+dy,0);g.pointer(110+dx,170+dy,2)
  }
  const save=snapshot(g)
  for(let u=-116;u<=116;u++){
    const v=Math.sqrt(116**2-u**2)
    if(!Number.isInteger(v))continue
    for(const w of v?[-v,v]:[0]){
      if(!sweep && (u!==-84||w!==-80))continue
      const x=154+u,y=170+w
      tap(x,y)
      assert(marked(x,y),'missing tangent at '+[dx,dy,x,y])
      const epoch=g.site_epoch.value
      tap(x+Math.sign(u),y+Math.sign(w))
      assert.equal(g.site_epoch.value,epoch,'outside selects another site')
      assert(marked(x,y))
      for(let i=0;i<4;i++)g.key(27)
      frame()
      assert(!marked(308-x,y),'back-face pin')
      for(let i=0;i<4;i++)g.key(27)
      frame()
      assert(marked(x,y),'return to tangent')
      const a=x-Math.sign(u),b=y-Math.sign(w)
      tap(a,b)
      assert(marked(a,b),'inside neighbour')
      for(let i=0;i<4;i++)g.key(27)
      frame()
      assert(!marked(308-a,b),'inside neighbour now behind')
      for(let i=0;i<4;i++)g.key(27)
      frame()
      assert(marked(a,b),'inside neighbour after a full turn')
      assert.deepEqual(snapshot(g),save)
      rims++
    }
  }
}
assert.equal(rims,sweep?60:1)
console.log('PASS visible chart tangencies, outside misses, hidden back and inside neighbours',rims)

// Four exact quarter turns about the polar axis, then a point 64 px
// left of centre. Independently intersect the viewing ray and sphere.
const heldContactTick=24749
const {farCost}=orbitFixture(orbit)
let firstCamp,spentBeforeContact
for(const from of [berth,orbit]){
  let reference
  for(const accelerated of [false,true]){
    chart(from,+accelerated)
    const before=snapshot(g),start=pose()
    far()
    assert.deepEqual(snapshot(g),before)
    const lift=from===orbit?'NOT ENOUGH FUEL':'FUEL OK'
    assert.match(frame(),new RegExp('LAND OK / AUTO LIFT / '+lift+'.*PEAK.*ESTIMATE FOR LIFT AT TOUCHDOWN\\.'))
    liftLayout()
    assert.ok(actionIds(g).includes(1202))
    const pin=chartPin(g)
    act(1201)
    assert.deepEqual(flight(g).slice(6,9),pin,'launch changed the selected pin')
    if(from===orbit)assert.deepEqual(pose(),start)
    const t=7500/(145+Math.sqrt(116**2-64**2))
    const [x,y,z]=pin
    assert(Math.hypot(x-64*t,y,z+12500-87*t)<0.002)
    assert.equal(g.tower_target(),3)
    assert.equal(g.tower_permit(),3)
    assert.equal(g.tower_wait(),90)
    const wait=from===berth?18600:15000
    assert.equal(g.pass_left(),wait)
    const launch=snapshot(g),records=bases()
    reject(184,0);reject(184,1);reject(184,65538);reject(188,1);reject(252,1)
    reject(48,NaN,true);reject(64,z-0.01,true)
    reject(120,6)
    act(934)
    assert.equal(g.pass_left(),0)
    act(934)
    assert.equal(automatic(g),0,'cannot burn through the globe')
    load(launch,+accelerated)
    advance(89)
    assert.equal(g.tower_wait(),1)
    load(snapshot(g),+accelerated)
    advance(1)
    assert.equal(g.tower_wait(),0)
    if(accelerated){act(1180);act(1180);act(1180);g.update(0);assert.equal(g.pass_left(),wait-122)}
    let steps=0
    while(g.pass_left()&&steps++<wait)g.update(0)
    assert.equal(tick(g),start[0]+wait)
    assert.equal(automatic(g),1)
    load(snapshot(g),+accelerated)
    assert.deepEqual(flight(g).slice(6,9),pin,'cold ignition changed the pin')
    if(from===orbit&&!accelerated){
      // Measure actual guided consumption in m/s through the last airborne tick.
      const startFuel=flight(g)[12]
      advance(heldContactTick-1-tick(g))
      assert.equal(stage(g),1)
      spentBeforeContact=startFuel-flight(g)[12]
    }
    if(accelerated){act(1180);act(1180)}
    for(let i=0;i<6000&&stage(g)===1;i++)g.update(0)
    assert.equal(stage(g),3)
    assert.equal(g.tower_strikes(),0)
    const [a,b,c]=flight(g)
    assert(Math.hypot(a-x,b-y,c-z)<1)
    assert.equal(tick(g),from===berth?22158:heldContactTick)
    if(accelerated)assert.deepEqual(snapshot(g),reference)
    else reference=snapshot(g)
    load(reference,+accelerated)
    assert.deepEqual(flight(g).slice(6,9),pin,'touchdown replaced the pin')
    assert.match(frame(),/WILDERNESS/)
    assert.ok(frame().includes('AUTO LIFT / '+lift))
    assert.deepEqual(snapshot(g),reference)
    if(from===berth&&!accelerated){firstCamp=reference;recordTouchdown('far')}
    assert.deepEqual(actionIds(g),[1205,998,936,939])
    advance(15)
    assert.deepEqual(bases(),records)
    if(from===orbit){
      if(!accelerated && process.argv.includes('--fixtures'))writeFileSync('build/return-pin-0.sav',reference)
      load(reference,+accelerated)
      act(998)
      assert.equal(stage(g),2)
      load(reference,+accelerated)
      act(936)
      advance(3100)
      assert.equal(stage(g),5)
    }else{
      act(936)
      advance(3100)
      assert.equal(stage(g),4)
      load(snapshot(g))
      assert.deepEqual(bases(),records)
      act(1181)
      assert.equal(stage(g),0)
      assert.equal(importSave(fresh(),snapshot(g)),1)
    }
  }
  console.log('PASS far-side pin, clearance, clock, fast time and restore from',from===berth?'berth':'held orbit')
}

function orbitWithReserve(dv){
  const copy=new Uint8Array(orbit)
  new DataView(copy.buffer).setFloat64(excursionOffset(copy)+2304+96,dv,true)
  reseal(copy)
  return copy
}

// MAP02. Vary the reserve by ±1 µm/s around the last airborne tick's cost.
// Zero before contact blocks Auto Land. Zero on soft contact only warns
// that the immediate guided return lacks fuel.
for(const sign of [-1,1]){
  const copy=orbitWithReserve(spentBeforeContact+sign*1e-6)
  chart(copy)
  for(let i=0;i<4;i++)g.key(27)
  const centre=tap(154,170)
  const report=tap(90,170)
  assert.deepEqual(snapshot(g),copy)
  assert.equal(actionIds(g).includes(1201),sign>0,report)
  assert.ok(actionIds(g).includes(1202))
  // Both trials run dry before reaching the water seen at centre in far().
  assert.match(centre,/NOT ENOUGH FUEL FOR AUTO LAND/)
  if(sign<0){
    assert.match(report,/NOT ENOUGH FUEL FOR AUTO LAND/)
    g.touch_action(48,1201)
    assert.equal(g.scene.value,48)
    assert.deepEqual(snapshot(g),copy)
    continue
  }
  assert.match(report,/LAND OK \/ AUTO LIFT \/ NOT ENOUGH FUEL/)
  const pin=chartPin(g)
  act(1201)
  advance(heldContactTick-1-tick(g))
  load(snapshot(g))
  assert.deepEqual([stage(g),automatic(g)],[1,1])
  assert.ok(Math.abs(flight(g)[12]-1e-6)<1e-10)
  g.update(0)
  assert.deepEqual([tick(g),stage(g),flight(g)[12]],[heldContactTick,3,0])
  assert.deepEqual(flight(g).slice(6,9),pin)
  assert.match(frame(),/AUTO LIFT \/ NOT ENOUGH FUEL/)
}
console.log('PASS free pin distinguishes fuel exhaustion before and at soft contact')

// Measure full descent plus the guided climb from the selected hold.
// The 465 m/s run must reproduce the pinned cost before bracketing the
// fuel boundary on both sides by 1 µm/s.
{
  chart(orbitWithReserve(465))
  far()
  act(1201)
  advance(heldContactTick-tick(g))
  assert.equal(stage(g),3)
  act(936)
  advance(2980)
  assert.equal(stage(g),4)
  assert.ok(Math.abs(465-flight(g)[12]-farCost)<1e-10)
}
for(const sign of [-1,1]){
  const copy=orbitWithReserve(farCost+sign*1e-6)
  chart(copy)
  far()
  const label='AUTO LIFT / '+(sign>0?'FUEL OK':'NOT ENOUGH FUEL')
  assert.ok(frame().includes(label))
  assert.deepEqual(snapshot(g),copy)
  act(1201)
  advance(heldContactTick-tick(g))
  assert.equal(stage(g),3)
  load(snapshot(g))
  assert.ok(frame().includes(label))
  act(936)
  advance(3100)
  assert.equal(stage(g),sign>0?4:5)
}
console.log('PASS free pin return across the measured fuel boundary and cold touchdown')

// A free pin on the far hemisphere stays parked while the maritime front
// passes over it. Measure the cost by actually flying each ample-reserve
// ascent, rather than asking the forecast for its own expected answer.
// Here snow makes the departure slightly cheaper, not more expensive.
const snowWait=72000,clearWait=90000
function flownReturnCost(wait){
  load(firstCamp)
  const reserve=flight(g)[12]
  advance(wait)
  assert.equal(stage(g),3)
  act(936)
  advance(3100)
  assert.equal(stage(g),4)
  return reserve-flight(g)[12]
}
const clearCost=flownReturnCost(0),snowCost=flownReturnCost(snowWait)
assert.ok(clearCost-snowCost>0.1,'free pin weather must distinguish both outcomes')
const narrowReserve=(clearCost+snowCost)/2
const waitingPin=firstCamp.slice()
new DataView(waitingPin.buffer).setFloat64(excursionOffset(waitingPin)+2304+96,narrowReserve,true)
reseal(waitingPin)
load(waitingPin)
const contact=flight(g).slice(0,6),weatherStart=g.wx_time()
function parkedForecast(wait,kind,enough){
  assert.equal(stage(g),3)
  assert.equal(g.wx_time(),(weatherStart+wait)%144000)
  assert.equal(g.wx_kind(),kind)
  assert.deepEqual(flight(g).slice(0,6),contact)
  assert.equal(flight(g)[12],narrowReserve)
  const prior=snapshot(g)
  const report=frame()
  assert.match(report,/WILDERNESS/)
  assert.equal(report.match(/AUTO LIFT \/ (?:FUEL OK|NOT ENOUGH FUEL|UNKNOWN)/g)?.length,1)
  assert.match(report,enough?/AUTO LIFT \/ FUEL OK/:/AUTO LIFT \/ NOT ENOUGH FUEL/)
  assert(actionIds(g).includes(998),'manual departure must remain available')
  assert(actionIds(g).includes(936),'guided departure must remain available')
  assert.deepEqual(snapshot(g),prior,'forecast changed the parked save')
  return prior
}
const clearPin=parkedForecast(0,0,false)
assert.equal(g.wx_ground(),0)
advance(snowWait)
const snowPin=parkedForecast(snowWait,2,true)
assert.ok(g.wx_ground()>10,'expected a real front at the pin')
advance(clearWait-snowWait)
parkedForecast(clearWait,0,false)
assert.equal(g.wx_ground(),0)
// Independently reload the two observations, then compare with actual
// departures; restore must not reuse a quote from the other weather phase.
for(const [bytes,wait,kind,enough] of [[clearPin,0,0,false],[snowPin,snowWait,2,true]]){
  load(bytes)
  parkedForecast(wait,kind,enough)
  act(998)
  assert.equal(stage(g),2)
  assert.equal(flight(g)[12],narrowReserve)
  load(bytes)
  act(936)
  advance(3100)
  assert.equal(stage(g),enough?4:5)
  if(!enough)assert.equal(flight(g)[12],0)
}
console.log('PASS parked free pin weather, unchanged reserve, clear/snow/clear and restored guided outcomes',
  clearCost,snowCost,narrowReserve)

// Home surveys are the actual contacts, distinct from the map's original
// guesses. Only the two XYZ triples and the covering checksum may change.
const markers=()=>new Float64Array(g.memory.buffer,7102304+208,6).slice()
const separation=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
// A first chart has no saved Coast terrain yet. The centre of tile 56 is
// (84,112) m. The 5 m basalt outcrop under the gear rejects one aim point.
// Its eastern neighbour crosses the same ridge in flight and lands beyond it.
function firstRidge(){
  chart()
  const before=snapshot(g),empty=bases(),observed=markers()
  assert.match(tap(157,166),/NO SAFE PATH/)
  assert(!actionIds(g).includes(1201))
  assert(actionIds(g).includes(1202))
  g.touch_action(48,1201)
  assert.equal(g.scene.value,48)
  assert.match(tap(158,166),/FREE PIN.*AUTO LAND/)
  assert.deepEqual(bases(),empty,'preview must not create the terrain')
  assert.deepEqual(snapshot(g),before)
  const pin=new Float64Array(g.memory.buffer,7338960,3).slice()
  act(1201)
  assert.equal(bases()[64+56],1)
  let crossing=false,edges=0
  for(let n=0;n<6000&&stage(g)===1;n++){
    g.update(0)
    const [x,y,z,vx,vy,vz]=flight(g)
    // The swept gear extends 3.5 m east and 2.8 m north of the centre.
    const over=Math.abs(x-84)<=8.5&&Math.abs(y-112)<=7.8
    if(over===crossing)continue
    crossing=over
    edges++
    const r=Math.hypot(x,y,z),down=-(x*vx+y*vy+z*vz)/r
    const saved=snapshot(g)
    for(const cold of [false,true]){
      if(cold)load(saved,1)
      assert.match(frame(),/FREE PIN/)
      const runs=textRuns(g)
      const value=label=>{
        assert(runs.includes(label),label)
        return Number(runs[runs.indexOf(label)+1])
      }
      assert.equal(value('ALT M'),Math.round(r-10000))
      assert(Math.abs(value('DOWN M/S')-down)<0.051)
      assert.equal(runs.includes('AGL M'),over)
      if(over)assert.equal(value('AGL M'),Math.round(r-10000-3.9))
      assert.deepEqual(flight(g).slice(6,9),pin)
      assert.deepEqual(snapshot(g),saved)
    }
  }
  assert.equal(edges,2)
  assert.equal(stage(g),3)
  assert(separation(flight(g).slice(0,3),pin)<0.1)
  load(snapshot(g))
  assert.match(frame(),/LOG SITE A/)
  assert.deepEqual(markers(),observed,'touchdown alone must not log a survey')
  console.log('PASS first chart rejects basalt, cold overflight separates altitude, gear clearance and descent rate')
}
firstRidge()

function logHere(slot){
  const before=snapshot(g),p=flight(g).slice(0,3)
  const target=flight(g).slice(6,9)
  assert(separation(p,target)>1e-6,'use touchdown rather than aim point')
  assert.match(frame(),slot?/LOG SITE B/:/LOG SITE A/)
  act(1205)
  const saved=snapshot(g),at=markers().slice(slot*3,slot*3+3)
  assert(separation(p,at)<1e-6)
  const offset=excursionOffset(saved)+2304+208+24*slot
  const allowed=before.slice()
  allowed.set(saved.slice(offset,offset+24),offset)
  reseal(allowed)
  assert.deepEqual(saved,allowed)
  g.touch_action(49,1205) // stale, still in the last rendered list
  act(1208)
  assert.deepEqual(snapshot(g),saved,'a repeated press cannot consume the next slot')
  load(saved,slot)
  assert.match(frame(),slot?/AT SITE B/:/AT SITE A/)
  return at
}

// MAP02. Replay held keys all the way from orbit to the far pin at (90,170).
// No guidance, pass timer or feedback steering. The earlier saved hold is
// one physical step behind the current one (docs/orbit-entry.md).
function manualReturn(){
  const coast=orbitFixture(orbit)===integratedHold?16499:16500
  chart(orbit,1)
  assert.equal(stage(g),4)
  const start=pose(),sites=bases(),survey=markers()
  far()
  const pin=chartPin(g)
  assert.deepEqual(snapshot(g),new Uint8Array(orbit))
  act(1202)
  assert.deepEqual(pose(),start)
  assert.deepEqual(flight(g).slice(6,9),pin)
  assert.deepEqual([g.tower_target(),g.tower_permit(),g.tower_wait()],[3,3,90])

  // Every nonzero mask is a single axis at full thrust (8 m/s²).
  function hold(mask,steps){
    const ship=new Float64Array(g.memory.buffer,7102304,14)
    const t=tick(g)
    for(let i=1;i<=steps;i++){
      assert.equal(stage(g),1)
      assert.equal(automatic(g),0)
      assert.equal(g.pass_left(),0)
      const [x,y,z,vx,vy,vz]=ship,fuel=ship[12]
      g.update(mask)
      assert.equal(tick(g),t+i)
      assert(ship[6]===pin[0] && ship[7]===pin[1] && ship[8]===pin[2],'target drift')
      assert(Math.abs(fuel-ship[12]-(mask?8/60:0))<1e-9,'manual delta-v in m/s')
      // Drift at mean velocity. Only contact projects onto the 10 km sphere.
      // Allow a micrometre for the final half-step correction to velocity.
      const a=x+(vx+ship[3])/120,b=y+(vy+ship[4])/120,c=z+(vz+ship[5])/120
      const scale=Math.max(1,10000/Math.hypot(a,b,c))
      assert(Math.hypot(ship[0]-a*scale,ship[1]-b*scale,ship[2]-c*scale)<1e-6,'position jump')
    }
  }
  hold(0,89)
  assert.equal(g.tower_wait(),1)
  hold(0,1)
  assert.equal(g.tower_wait(),0)
  hold(0,coast-90)
  hold(8,839) // S brakes the eastward orbital motion.
  hold(1,12)  // A corrects north, then D arrests the cross-track drift.
  hold(0,2400)
  hold(2,11)
  hold(0,363)
  const brake=snapshot(g)
  hold(128,1) // R, lift against the remaining fall.
  const lifting=snapshot(g)
  hold(128,557)
  hold(0,7)
  const landed=snapshot(g)
  assert.equal(stage(g),3)
  const miss=separation(flight(g).slice(0,3),pin)
  assert(miss<1,'manual touchdown within one metre')
  assert(Math.hypot(...flight(g).slice(3,6))<=2)
  assert.deepEqual([g.tower_below(),g.tower_breach(),g.tower_strikes()],[3,0,0])
  assert.deepEqual(bases(),sites)
  load(lifting)
  hold(128,557)
  hold(0,7)
  assert.deepEqual(snapshot(g),landed)
  logHere(0)

  // Delay R by one tick. Even closer to the pin, but too fast to park.
  load(brake)
  hold(0,1)
  hold(128,534)
  assert.equal(stage(g),5)
  assert(separation(flight(g).slice(0,3),pin)<miss)
  assert(Math.hypot(...flight(g).slice(3,6))>2)
  const impact=snapshot(g)
  load(impact)
  assert.match(frame(),/RESCUE TUG STANDING BY/)
  assert(!actionIds(g).includes(1205))
  g.touch_action(49,1205)
  assert.deepEqual(snapshot(g),impact)
  assert.deepEqual(markers(),survey)
  console.log('PASS MAP02 manual orbit to far pin, cold lift, actual Site A and one-tick late impact')
}
manualReturn()

function climbHome(){
  act(936)
  for(let n=0;n<6000&&stage(g)===2;n++)g.update(0)
  assert.equal(stage(g),4)
  load(snapshot(g))
}
function backToPort(){
  climbHome()
  act(1181)
  assert.equal(stage(g),0)
  return snapshot(g)
}
function selectLog(save,id,touch){
  chart(save,touch)
  const before=snapshot(g)
  act(id)
  const p=markers().slice((id-1206)*3,(id-1205)*3)
  assert.deepEqual(new Float64Array(g.memory.buffer,7338960,3),p)
  const camera=new Float64Array(g.memory.buffer,7339048,3)
  assert(camera[0]*p[0]-camera[1]*p[1]+camera[2]*p[2]>9999.9999)
  assert.match(frame(),id===1206?/SURVEY A.*CONTROL PLANETARY.*AUTO LAND/:/SURVEY B.*CONTROL PLANETARY.*AUTO LAND/)
  liftLayout()
  assert.deepEqual(snapshot(g),before)
}
function approachSurvey(label,pixel){
  const pin=new Float64Array(g.memory.buffer,7338960,3).slice()
  const records=markers(),before=snapshot(g)
  // Rotate a logged footprint and an unlogged neighbouring point out of
  // sight and back. The near-side arm must not shine through the planet.
  assert(marked(pixel,170))
  for(const visible of [false,true]){
    for(let i=0;i<4;i++)g.key(27)
    frame()
    assert.equal(marked(visible?pixel:308-pixel,170),visible)
    assert.deepEqual(new Float64Array(g.memory.buffer,7338960,3),pin)
    assert.deepEqual(snapshot(g),before)
  }
  act(1201)
  assert.equal(g.tower_wait(),90)
  assert.equal(g.tower_target(),3)
  const wait=g.pass_left()
  assert(wait>90)
  advance(90)
  load(snapshot(g),1)
  advance(wait-90)
  assert.equal(automatic(g),1)
  load(snapshot(g),1)
  const entry=snapshot(g)
  for(const wide of [1,0]){
    g.tall_landing.value=wide
    assert.match(frame(),label)
    assert.deepEqual(flight(g).slice(6,9),pin)
    assert.deepEqual(snapshot(g),entry,'a change of scale cannot log a site')
  }
  for(let n=0;n<8000&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),3)
  assert.equal(g.tower_strikes(),0)
  assert.deepEqual(flight(g).slice(6,9),pin)
  assert.deepEqual(markers(),records,'only Log Site may add a survey')
  return flight(g).slice(0,3)
}
load(firstCamp)
const firstSite=logHere(0)
reject(208,NaN,true)
reject(224,0,true)
reject(232,1)
climbHome()
const overA=snapshot(g)
selectLog(overA,1206,0)
assert.deepEqual(snapshot(g),overA)
const missA=separation(approachSurvey(/SURVEY A/,154),firstSite)
assert(missA<0.1)
assert.match(frame(),/AT SITE A/)
load(overA)
act(1181)
selectLog(snapshot(g),1206,1)
assert.match(tap(153,170),/FREE PIN/) // one pixel west on the recentered chart
approachSurvey(/FREE PIN/,153)
recordTouchdown('log-b')
const secondSite=logHere(1)
const gap=separation(firstSite,secondSite)
assert(gap>28&&gap<30)
const twoSites=markers()
for(const test of ['duplicate','gap','invalid']){
  const before=snapshot(g),edited=before.slice()
  const at=excursionOffset(before)+2304+208
  if(test==='duplicate')edited.copyWithin(at+24,at,at+24)
  if(test==='gap')edited.fill(0,at,at+24)
  if(test==='invalid')new DataView(edited.buffer).setFloat64(at+40,Infinity,true)
  reseal(edited)
  assert.equal(importSave(g,edited),0,test)
  assert.deepEqual(snapshot(g),before)
}
const pairPort=backToPort()
// Symmetric coordinates make the chord exactly twice the only changing
// coordinate. Check the boundary on all three axes and the hidden hemisphere.
for(const axis of [0,1,2]){
  for(const delta of [-1e-6,0,1e-6]){
    const candidate=pairPort.slice(),view=new DataView(candidate.buffer)
    const offset=excursionOffset(candidate)+2304+208
    const half=8+delta
    const p=[0,0,0]
    p[axis]=half
    p[(axis+1)%3]=-Math.sqrt(10000**2-half**2)
    for(let i=0;i<3;i++){
      view.setFloat64(offset+i*8,p[i],true)
      view.setFloat64(offset+24+i*8,i===axis?-half:p[i],true)
    }
    reseal(candidate)
    assert.equal(importSave(fresh(),candidate),Number(delta>0),'survey chord '+axis+' / '+half)
  }
}
if(process.argv.includes('--fixtures'))writeFileSync('build/patch-pair.sav',pairPort)
selectLog(pairPort,1207,1)
const missB=separation(approachSurvey(/SURVEY B/,154),secondSite)
assert(missB<0.1)
assert.match(frame(),/AT SITE B/)
selectLog(pairPort,1206,0)
tap(156,170)
approachSurvey(/FREE PIN/,156)
assert.match(frame(),/LOG FULL/)
act(1208)
assert.deepEqual(markers(),twoSites)
assert.deepEqual(bases(),new Uint8Array(firstCamp.buffer,firstCamp.byteOffset+excursionOffset(firstCamp)+2304+256,1024))
console.log('PASS distinct home surveys, separation and two return errors in metres',gap,missA,missB)

// Manual sidesteps from the same pin make two sites 17 m apart. A third
// touchdown lies in both catchments. The order of logging must not win.
function divert(save,pulses){
  chart(save)
  far()
  act(1201)
  advance(g.pass_left())
  const height=()=>Math.hypot(...flight(g).slice(0,3))-10000
  while(stage(g)===1&&height()>68)g.update(0)
  act(934)
  assert.equal(automatic(g),0)
  for(let i=0;i<1800&&stage(g)===1;i++){
    const [x,y,z,vx,vy,vz]=flight(g),h=height()
    const down=-(x*vx+y*vy+z*vz)/(h+10000)
    g.update((down>Math.sqrt(6*h+0.25)?128:0)|(i<pulses?8:0))
    if(i===149||i===309)load(snapshot(g))
  }
  assert.equal(stage(g),3)
  return flight(g).slice(0,3)
}
for(const [a,b,closest] of [[66,98,'B'],[98,66,'A']]){
  divert(berth,a)
  const pa=logHere(0)
  divert(backToPort(),b)
  const pb=logHere(1)
  assert(separation(pa,pb)>17&&separation(pa,pb)<18)
  const point=divert(backToPort(),96)
  const distances=[separation(point,pa),separation(point,pb)]
  assert(Math.max(...distances)<16&&Math.min(...distances)<1.5)
  const saved=snapshot(g)
  for(const touch of [0,1]){
    load(saved,touch)
    assert.match(frame(),new RegExp('PIN M 15.*AT SITE '+closest))
    act(1208)
    assert.deepEqual(snapshot(g),saved)
  }
  if(closest==='B')recordTouchdown('overlap')
}
console.log('PASS nearest survey after manual diversion in either logging order')

// No change of hull, permission or base from a manual target alone.
chart()
act(1201)
assert.equal(automatic(g),1)
assert.equal(g.tower_target(),1)
act(934);act(934)
assert.equal(automatic(g),1)
act(935)
assert.equal(g.tower_target(),2)
assert.equal(flight(g)[6],1500)
load(snapshot(g))
chart()
tap(203,209)
const manualPin=chartPin(g)
act(1202)
assert.deepEqual(flight(g).slice(6,9),manualPin)
assert.equal(automatic(g),0)
assert.equal(g.tower_permit(),2)
chart()
far()
act(1203)
assert.equal(g.tower_permit(),0)
reject(4024-2304,0) // Erasing a modern address cannot manufacture a legacy grant.
assert.equal(automatic(g),0)
act(1131)
assert.match(frame(),/REQUEST PLANETARY/)
act(1134)
assert.equal(g.tower_permit(),3)
load(snapshot(g))

// Terrain rays and model projection must keep the same angular scale
// at either pole. The projection uses a 280 px lens on a 320 px half-frame.
function polarLens(){
  const before=snapshot(g)
  frame()
  const axes=new Float64Array(g.memory.buffer,20000,9)
  const rows=[0,3,6].map(i=>axes.slice(i,i+3))
  for(const [i,row] of rows.entries()){
    const n=Math.hypot(...row)
    assert(Math.abs(n-(i?280/320:1))<2e-6,'polar axis '+i+' length '+n)
    for(const next of rows.slice(i+1)){
      assert(Math.abs(row.reduce((sum,v,j)=>sum+v*next[j],0))<2e-6)
    }
  }
  assert.deepEqual(snapshot(g),before)
  return rows[1].map(n=>n/0.875)
}

function agreement(a,b){
  const cosine=a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
  assert(cosine>0.999,'tangent reversal at '+tick(g)+' cosine '+cosine)
}
function checkCrossing(){
  advance(11329)
  let right=polarLens()
  for(let t=11330;t<=11332;t++){
    g.update(0)
    assert.equal(tick(g),t)
    const next=polarLens()
    agreement(right,next)
    right=next
    const saved=snapshot(g)
    load(saved)
    assert.deepEqual(polarLens(),right)
    if(t===11330){
      reject(192,Infinity,true)
      reject(200,2,true)
      const legacy=saved.slice()
      legacy.fill(0,excursionOffset(legacy)+2304+192,excursionOffset(legacy)+2304+208)
      reseal(legacy)
      for(const start of [saved,legacy])for(const mask of [1,2,4,8,16,32]){
        load(start)
        const impulses=[]
        for(let i=0;i<2;i++){
          const [,,,vx,,vz]=flight(g)
          g.update(mask)
          assert.equal(automatic(g),0)
          const state=flight(g)
          impulses.push([state[3]-vx,state[5]-vz])
          if(!i)load(snapshot(g))
        }
        agreement(...impulses)
      }
      load(saved)
    }
  }
}

// The 45-degree landing samples the overlap of XY and XZ mineral
// textures. Projection must not change water, timing or landing records.
chart()
g.key(29)
g.key(8)
act(1201)
advance(7336)
assert.equal(stage(g),1)
g.update(0)
assert.equal(stage(g),3)
assert.equal(tick(g),7337)
assert(Math.abs(flight(g)[1]-7071)<1)
const middle=snapshot(g)
assert.match(frame(),/CONTACT M\/S +1/)
assert.deepEqual(snapshot(g),middle)
recordTouchdown('middle')
load(middle,1)
advance(600)
assert.match(frame(),/CONTACT M\/S +1/)
act(998)
assert.doesNotMatch(frame(),/CONTACT M\/S/)
g.update(128)
assert.equal(stage(g),2)
assert.match(frame(),/TRACK M\/S/)
console.log('PASS 45 degree dry contact, stationary speed receipt and gear release')

// The two poles are separate locations. One has open water.
for(const key of [28,29]){
  chart()
  g.key(key);g.key(key);g.key(8)
  frame()
  const dry=key===28
  assert.equal(actionIds(g).includes(1201),dry)
  act(dry?1201:1202)
  assert(Math.abs(flight(g)[7]-(dry?-10000:10000))<0.00001)
  assert.equal(g.tower_target(),3)
  if(dry){
    checkCrossing()
    for(let i=0;i<15000&&stage(g)===1;i++)g.update(0)
    assert.equal(tick(g),11498)
    assert.equal(stage(g),3)
    assert(Math.abs(flight(g)[1]+10000)<0.01)
    polarLens()
    load(snapshot(g))
    polarLens()
    assert.match(frame(),/CONTACT M\/S +1/)
    recordTouchdown('south')
    const parked=snapshot(g)
    act(936)
    let previous=polarLens()
    for(let i=1;i<=3100&&stage(g)===2;i++){
      g.update(0)
      if(i===1||i>=858&&i<=913){
        const next=polarLens()
        if(i!==858)agreement(previous,next)
        if(i===879){
          load(snapshot(g))
          assert.deepEqual(polarLens(),next)
        }
        previous=next
      }
    }
    assert.equal(stage(g),4)
    load(snapshot(g))
    load(parked)
    // Exact poles and sub-millimetre offsets at a safe altitude. Use
    // renderer-only inputs here, never import a fabricated touchdown.
    for(const sign of [-1,1])for(const x of [0,0.00005,0.0002,0.03]){
      new Float64Array(g.memory.buffer,7102304,3).set([x,sign*10060,0])
      polarLens()
    }
  }else{
    // At the exact pole with no previous compass the first real tick
    // captures +X. A staged trajectory near the import limit sheds it.
    const pos=new Float64Array(g.memory.buffer,7102304,6)
    const grid=new Float64Array(g.memory.buffer,7102304+192,2)
    pos.set([0,12000,0,0,0,0])
    advance(1)
    assert.equal(grid[0],1)
    polarLens()
    pos.set([4000,11300,0,0,0,0])
    reject(0,4000.00001,true)
    assert.equal(importSave(fresh(),snapshot(g)),1)
    advance(1)
    assert.deepEqual([...grid],[0,0])
  }
}
console.log('PASS drag, cancel, stale launch, manual radio, beacon diversion, wet and dry poles')


// The pin is 1.923 mm outside Cape. The original descent settled 7.664 mm
// inside. Reject this automatic route before spending time, filing or firing.
function border(from=berth){
  chart(from)
  g.pointer(110,170,1);g.pointer(96,169,0);g.pointer(96,169,2)
}
border()
const prior=snapshot(g)
assert.match(tap(118,197),/PLANETARY.*BORDER/)
assert(!actionIds(g).includes(1201))
g.touch_action(48,1201)
assert.equal(g.scene.value,48)
assert.deepEqual(snapshot(g),prior)
act(1202)
assert.equal(g.tower_permit(),3)
assert.equal(automatic(g),0)
for(const [x,y] of [[117,197],[119,197],[118,196],[118,198]]){
  border()
  tap(x,y)
  act(1201)
  advance(90)
  load(snapshot(g))
  for(let n=0;n<6000&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),3)
  assert.equal(g.tower_target(),g.tower_below())
  assert.equal(g.tower_strikes(),0)
}
// Opposite direction on the return orbit. A pin inside Cape would come
// down outside. Neither the rejected preview nor a stale launch may
// spend the ascent reserve. Adjacent pins still have different owners.
for(const dx of [0,-1,1]){
  chart(orbit,1)
  const before=snapshot(g)
  g.pointer(110,170,1);g.pointer(100,167,0);g.pointer(100,167,2)
  const report=tap(142+dx,185)
  assert.deepEqual(snapshot(g),before)
  if(!dx){
    assert.match(report,/CAPE.*BORDER/)
    assert(!actionIds(g).includes(1201))
    g.touch_action(48,1201)
    assert.equal(g.scene.value,48)
    assert.deepEqual(snapshot(g),before)
    continue
  }
  assert.match(report,dx<0?/PLANETARY.*AUTO LAND/:/CAPE.*AUTO LAND/)
  act(1201)
  const coast=dx<0?37200:37800
  assert.equal(g.tower_target(),dx<0?3:2)
  advance(coast-1)
  load(snapshot(g),1)
  for(let n=0;n<6000&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),3)
  assert.equal(g.tower_below(),dx<0?3:2)
  assert.equal(g.tower_strikes(),0)
}
console.log('PASS both directions across Cape control rejected, all six neighbours land with clearance')

// Releasing a real clearance is still a choice. On the last 55 metres
// fly by hand, applying only radial lift against gravity. The interception
// hits once even when reloaded immediately before and after the salvo.
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const height=()=>Math.hypot(...flight(g).slice(0,3))-10000
for(const site of [1,2]){
  chart()
  if(site===2)tap(203,209)
  act(1201)
  for(let i=0;i<8000&&height()>55;i++)g.update(0)
  assert.equal(g.tower_below(),site)
  const power=word(108),funds=g.funds(),startTick=tick(g)
  assert.equal(power,10000)
  for(const id of [1131,1136,1137])act(id)
  assert.equal(g.tower_permit(),0)
  assert.equal(automatic(g),0)
  const hit=Math.max(0,power-(site===2?6000:3000))
  for(let i=1;i<=1800 && stage(g)===1;i++){
    const [x,y,z,vx,vy,vz]=flight(g),h=height()
    const down=-(x*vx+y*vy+z*vz)/(h+10000)
    g.update(down>Math.sqrt(6*h+0.25)?128:0)
    if(i===179||i===180){
      load(snapshot(g))
      assert.equal(g.wing_age(),i)
      assert.equal(g.wing_zone(),site)
      assert.equal(word(108),i===179?power:hit)
      assert.equal(word(7103592),i===179?0:1)
      assert.equal(g.tower_strikes(),0)
    }
  }
  load(snapshot(g))
  assert.equal(stage(g),3)
  assert.equal(g.tower_breach(),site)
  assert.equal(g.tower_strikes(),1)
  assert.equal(g.funds(),funds-1)
  assert.equal(word(108),Math.min(10000,hit+2*(tick(g)-startTick-180)))
}
console.log('PASS two manual free-pin finals with pursuit, one salvo and one citation each')

// A held action belongs to the command shown at press time. The same
// numeric ID can switch meaning while steering without a menu event.
function heldControl(id=934){
  frame()
  assert(actionIds(g).includes(id))
  const rev=g.site_epoch.value
  return ()=>{frame();g.site_touch(49,id,rev)}
}
const launchMode=()=>new DataView(g.memory.buffer).getUint32(7102304+132,true)
for(const route of [931,932,1201]){
  chart(berth,1)
  if(route!==1201)act(1204)
  act(route)
  const descent=snapshot(g)
  const takeover=heldControl()
  advance(4)
  takeover()
  assert.equal(automatic(g),0,'unchanged long press takes over')
  for(const mask of [1,4,128]){
    load(descent,1)
    const release=heldControl()
    g.update(mask)
    assert.equal(automatic(g),0)
    const manual=snapshot(g)
    release()
    assert.deepEqual(snapshot(g),manual,'stale Manual must not engage Auto '+route+'/'+mask)
    const resume=heldControl()
    g.update(0)
    resume()
    assert.equal(automatic(g),1,'fresh Auto after override '+route+'/'+mask)
  }
  load(descent,1)
  const keyboard=heldControl()
  g.key(7)
  assert.equal(automatic(g),0)
  keyboard()
  assert.equal(automatic(g),0)
  if(route===1201)continue
  load(descent,1)
  for(let n=0;n<5000&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),3)
  const pad=snapshot(g)
  act(936)
  advance(630)
  const ascent=snapshot(g)
  for(const mask of [1,4,128]){
    load(ascent,1)
    assert.equal(launchMode(),0)
    const release=heldControl()
    g.update(mask)
    assert.equal(launchMode(),1)
    release()
    assert.equal(launchMode(),1,'stale Manual during ascent')
    heldControl()()
    assert.equal(launchMode(),0)
  }
  load(pad,1)
  act(998)
  assert.equal(launchMode(),2)
  const standDown=heldControl(935)
  g.update(128)
  const airborne=snapshot(g)
  standDown()
  assert.deepEqual(snapshot(g),airborne)
  assert.equal(launchMode(),1)
}
console.log('PASS held Manual, fresh Auto, keyboard and gear release across descent and ascent')

// Ascent mode shares storage with rover X. Continuous travel must not
// retire a held map button when only the rover position changes.
load(readFileSync('build/land-parked.sav'),1)
act(970)
frame()
const mapPress=g.site_epoch.value
const roverX=()=>new DataView(g.memory.buffer).getFloat32(7102304+132,true)
const initialX=roverX()
for(let i=0;i<30;i++)g.update(4)
assert.notEqual(roverX(),initialX)
frame()
g.site_touch(51,974,mapPress)
assert.equal(g.scene.value,52,'a moving rover keeps the same map action')
console.log('PASS rover map press survives motion in shared ascent storage')
