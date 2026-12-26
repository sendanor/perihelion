// F01d read-only return thermal advisory. Use landing.mjs --fixtures, then
// compare the actual controls and 60 Hz ascent, not an independent heat law.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
const load=path=>new WebAssembly.Module(file(path))
const subject=load(process.env.GAME_WASM||'build/game.wasm')
const control=process.env.RETURN_CONTROL&&load(process.env.RETURN_CONTROL)
const fixture=name=>new Uint8Array(file('build/'+name+'.sav'))
function restore(code,bytes,touch=0){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  g.touchUI.value=touch
  assert.deepEqual(snapshot(g),bytes)
  return g
}
function draw(g){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).join(' ')
}
function act(g,id){
  draw(g)
  assert(actionIds(g).includes(id),'Missing '+id)
  g.touch_action(g.scene.value,id)
}
function until(g,expected){
  let peak=flight(g)[13]
  for(let i=0;i<60000&&!expected.includes(stage(g));i++){
    g.update(0)
    peak=Math.max(peak,flight(g)[13])
  }
  assert(expected.includes(stage(g)))
  return peak
}
function peak(report){
  const m=report.match(/AUTO LIFT \/ FUEL OK (LIFT PEAK|PEAK HIGH|PEAK >2000) (\d+)/)
  assert.ok(m,report)
  return [m[1],Number(m[2])]
}
const band=h=>h>2000?'PEAK >2000':h>=1800?'PEAK HIGH':'LIFT PEAK'
function known(report,h){assert.deepEqual(peak(report),[band(h),Math.ceil(h)])}
function unknown(report){
  assert.match(report,/AUTO LIFT \/ (?:NOT ENOUGH FUEL|UNKNOWN) PEAK UNKNOWN/)
  assert.doesNotMatch(report,/(?:LIFT PEAK|PEAK HIGH|PEAK >2000) \d+/)
}
function chart(g){g.key(19);act(g,101);act(g,930)}
function ascent(g,expected){
  const t=tick(g),h=flight(g)[13]
  act(g,936)
  const top=until(g,expected)
  assert(top>=h)
  assert(tick(g)-t<=4800,'actual completed ascent within existing forecast cap')
  return top
}
function seeded(bytes,heat,reserve){
  const copy=bytes.slice(),v=new DataView(copy.buffer),p=excursionOffset(copy)+2304
  if(heat!==undefined)v.setFloat64(p+104,heat,true)
  if(reserve!==undefined)v.setFloat64(p+96,reserve,true)
  reseal(copy)
  return copy
}

// Four forecast delays and two named routes. Check each currently cached
// forecast against the flown contact and the actual immediate return.
function named(code,east,slot){
  const check=code===subject,g=restore(code,fixture('land-berth'),slot&1)
  chart(g)
  for(const id of [994+east,...Array(slot).fill(1182)])act(g,id)
  const first=draw(g)
  assert.equal(draw(g),first)
  assert.match(first,/GUIDED APPROACH .*PEAK HEAT \d+/)
  const forecast=check&&peak(first)
  act(g,931+east)
  const launch=snapshot(g),down=until(g,[3]),parked=snapshot(g)
  const cold=restore(code,parked,slot&1)
  const now=draw(cold)
  const up=ascent(cold,[4])
  if(check){assert.deepEqual(forecast,[band(up),Math.ceil(up)]);known(now,up)}
  return [launch,parked,snapshot(cold),down,up]
}
for(const east of [0,1])for(let slot=0;slot<4;slot++){
  const result=named(subject,east,slot)
  if(control)assert.deepEqual(result,named(control,east,slot))
  console.log('PASS named',east,slot*10,'min descent/return peaks',result[3],result[4])
}

// Valid boundary inputs are test fixtures, not a way to set heat in play.
// A cold restore of the actual landed record exercises the initial peak;
// the read-only caution uses the existing >=1800 and strict >2000 limits.
const park=fixture('land-parked')
for(const h of [1799,1800,2000,2000.0001,1000000]){
  const bytes=seeded(park,h)
  const g=restore(subject,bytes),report=draw(g),actual=ascent(g,[4])
  assert.equal(actual,h)
  known(report,actual)
  if(control){const old=restore(control,bytes);assert.equal(ascent(old,[4]),actual);assert.deepEqual(snapshot(g),snapshot(old))}
}
// After a valid prior report, there is no completed peak from a depleted
// forecast. The manual lift option is still present and unchanged.
const g=restore(subject,park)
known(draw(g),ascent(restore(subject,park),[4]))
new Float64Array(g.memory.buffer,7102304,14)[12]=0
unknown(draw(g))
assert(actionIds(g).includes(998))
const dry=snapshot(g)
unknown(draw(restore(subject,dry,1)))

// Free-pin chart and actual contact on the far side use the same return
// peak field even when the weather changes between departure offers.
function pin(code){
  const g=restore(code,fixture('land-berth'))
  chart(g);act(g,1200)
  for(let i=0;i<4;i++)g.key(27)
  g.pointer(90,170,1);g.pointer(90,170,2)
  act(g,1182);act(g,1182)
  const briefing=draw(g),forecast=code===subject&&peak(briefing)
  act(g,1201)
  const launched=snapshot(g)
  until(g,[3])
  const parked=snapshot(g),cold=restore(code,parked),report=draw(cold),actual=ascent(cold,[4])
  if(code===subject){assert.deepEqual(forecast,[band(actual),Math.ceil(actual)]);known(report,actual)}
  return [launched,parked,snapshot(cold),actual]
}
const travel=pin(subject)
if(control)assert.deepEqual(travel,pin(control))
console.log('PASS far-side pin peak',travel[3])

// Wisp's actual contact still has a return trajectory, not fake weather.
const wisp=fixture('wisp-south'),remote=restore(subject,wisp),remoteReport=draw(remote),remotePeak=ascent(remote,[4])
known(remoteReport,remotePeak)
if(control){const old=restore(control,wisp);assert.equal(ascent(old,[4]),remotePeak);assert.deepEqual(snapshot(remote),snapshot(old))}
console.log('PASS remote contact peak',remotePeak)

// Held orbit offers both routes on independently cached rows. A valid
// test budget (same measured orbit as return-fuel.mjs) lets only Coast
// complete its immediate return. Cape must not borrow Coast's peak.
function mixed(code){
  const g=restore(code,fixture('land-berth'))
  chart(g);act(g,994);act(g,1182);act(g,1182);act(g,931)
  for(let n=0;n<60;n++)g.update(0)
  act(g,936);until(g,[4])
  return seeded(snapshot(g),undefined,463)
}
const held=mixed(subject)
if(control)assert.deepEqual(held,mixed(control))
for(const east of [0,1]){
  const g=restore(subject,held)
  act(g,937);act(g,930)
  const report=draw(g)
  assert.match(report,/COAST.*LAND OK.*LIFT PEAK \d+.*CAPE.*LAND OK.*NOT ENOUGH FUEL PEAK UNKNOWN/)
  const forecast=peak(report)
  act(g,931+east);until(g,[3])
  const parked=draw(g),up=ascent(g,east?[5]:[4])
  if(east)unknown(parked)
  else{known(parked,up);assert.deepEqual(forecast,[band(up),Math.ceil(up)])}
}
console.log('PASS threshold, uncompleted return, independent orbital rows and actual remote ascent')

// Optional targeted control: cap only the private ascent trial early.
// A real successful launch must still be identical, but the incomplete
// estimate cannot display a numeric peak.
if(process.env.RETURN_CAPPED_CONTROL){
  const capped=restore(load(process.env.RETURN_CAPPED_CONTROL),park)
  const normal=restore(subject,park)
  assert.match(draw(capped),/AUTO LIFT \/ UNKNOWN PEAK UNKNOWN/)
  unknown(draw(capped))
  const measured=ascent(normal,[4])
  assert.equal(ascent(capped,[4]),measured)
  assert.deepEqual(snapshot(capped),snapshot(normal))
  console.log('PASS capped trial reports unknown, actual flight remains identical')
}
