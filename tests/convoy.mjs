// D4. The ship log owns one dated manifest for both ports. Every read
// of stock must agree with the physical route, even in reverse order.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actionIds, continueSave, importSave, snapshot, textRuns } from './game-io.mjs'
import { reseal } from './save-envelope.mjs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
const base = 3584
const ledger = g => new Uint8Array(g.memory.buffer, base, 128)
const valid = g => g.convoy_valid(base, g.year())
const stock = (g, expected) => {
  assert.equal(valid(g), 1)
  const before = ledger(g).slice()
  assert.deepEqual([2,1,0].map(g.convoy_stock).reverse(), expected)
  assert.deepEqual([0,1,2].map(g.convoy_stock), expected)
  assert.equal(expected.reduce((a,b) => a+b), 110)
  assert.deepEqual(ledger(g), before)
}
const refuse = g => {
  const before = ledger(g).slice()
  const balance = g.funds()
  g.convoy_act(180)
  assert.deepEqual(ledger(g), before)
  assert.equal(g.funds(), balance)
}
const late = fresh()
late.advance(3)
refuse(late)
late.advance(992)
refuse(late)
const g = fresh()
// Enumerate departures independently of the bit mask in convoy_window.
// The next scheduled year can exceed the charter's last playable year.
let departure = 2
for (let year=0;year<=999;year++) {
  if (year>departure) departure+=8
  assert.equal(g.convoy_window(year),departure,'next departure in year '+year)
}
stock(g, [100,0,10])
const pixels = new Uint32Array(g.memory.buffer,65536,640*360)
// Crop the seven glyph rows under the remote balance label.
const report = () => {
  const before = ledger(g).slice()
  g.convoy_draw(0)
  assert.deepEqual(before, ledger(g))
  return Array.from({length:7},(_,i) => pixels.slice(640*(54+i)+584,640*(54+i)+602))
}
const prior = report()
const initial = g.funds()
g.advance(1)
refuse(g)
g.advance(1)
g.convoy_act(180)
assert.equal(g.funds(),initial-1)
refuse(g)
g.advance(2)
stock(g,[80,20,10])

// Load the checkpoint into a second instance with the same calendar and
// compare its long jump to the incremental run. The whole-game save path
// is independent of this isolated route checkpoint.
const fast = fresh()
fast.advance(g.year())
ledger(fast).set(ledger(g))
const balance = fast.funds()
fast.advance(5)
assert.equal(fast.funds(), balance+4)
g.advance(1)
stock(g,[80,20,10]) // radio notice only
g.advance(1)
stock(g,[80,0,30])
assert.equal(g.funds(), initial-1, 'no payment before a return receipt')
assert.deepEqual(report(),prior,'the physical arrival cannot update the distant report')
g.advance(1)
assert.notDeepEqual(report(),prior,'the remote stock label changes on receipt')
assert.equal(g.funds(),initial+3)
g.advance(2)
assert.deepEqual(ledger(g),ledger(fast))
for(let trip=2;trip<=5;trip++) {
  g.advance(2+8*(trip-1)-g.year())
  g.convoy_act(180)
  refuse(g)
  g.advance(5)
  stock(g,[100-20*trip,0,10+20*trip])
  assert.equal(g.funds(), initial+3*trip)
}
g.advance(3)
refuse(g)
for(const [offset,bad] of [[0,6],[4,3],[8,2],[20,42],[24,4],[28,1]]) {
  const old = ledger(g)[offset]
  ledger(g)[offset] = bad
  assert.equal(valid(g),0,'reject invalid manifest offset '+offset)
  ledger(g)[offset] = old
}
assert.equal(valid(g),1)
// At the final legal departure, the payment can still reach the pilot.
const last = fresh()
last.advance(994)
last.convoy_act(180)
last.advance(5)
assert.equal(last.funds(),initial+3)
stock(last,[80,0,30])
console.log('PASS convoy windows, market conservation, dated reports, repeat dispatch and settlement')

// Round 092 also needs a real campaign envelope, not only a copied
// manifest. Auriga is report-only in this model; Kestrel and Haven are
// the two actual home berths from which the same route can be inspected.
const campaign=()=>new WebAssembly.Instance(module).exports
const liveWord=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const manifestAt=bytes=>{
  assert.equal(bytes[28],4,'this route uses the original v4 charter envelope')
  return bytes.length-640-4+384
}
const savedManifest=g=>{
  const bytes=snapshot(g),at=manifestAt(bytes)
  return bytes.slice(at,at+128)
}
function command(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert(actionIds(g).includes(id),'unavailable UI action '+id+' on scene '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function key(g,k){g.frame(0);g.key(k)}
function ticks(g,n){while(n-->0)g.update(0)}
function reach(g,port){
  key(g,7)
  for(let n=0;n<7500&&liveWord(g,44)!==port;n++)g.update(0)
  assert.equal(liveWord(g,44),port)
}
function route(g){
  assert.equal(g.scene.value,1,'must open the route from the actual berth menu')
  command(g,99,103)
  assert.equal(g.scene.value,19)
}
function cold(g){
  const before=snapshot(g),next=campaign()
  continueSave(next,before,'actual pack/unpack must accept the causal route')
  assert.deepEqual(snapshot(next),before)
  route(next)
  assert.deepEqual(snapshot(next),before,'opening the saved report cannot change history')
  return next
}
function wait(g,...choices){
  command(g,181)
  for(const id of choices)command(g,id,216)
  command(g,217)
}
function visit(g,port,...actions){
  command(g,100,100)
  key(g,1)
  command(g,...actions)
  reach(g,port)
  // Opening the journal is not another shipment.
  key(g,1)
  ticks(g,180)
  command(g,52)
  route(g)
}
function observe(g,year){
  assert.equal(g.year(),year)
  assert.equal(g.scene.value,19)
  // Independently enumerate the single authorized launch and the two
  // distinct physical/knowledge boundaries. Never derive the expected
  // quantities or dates from the manifest being checked.
  const launches=[2],sent=20
  const arrived=launches.filter(t=>year>=t+4).length
  const credited=launches.filter(t=>year>=t+5).length
  const expected=[100-sent,sent-20*arrived,10+20*arrived]
  const before=snapshot(g)
  assert.deepEqual([2,1,0].map(g.convoy_stock).reverse(),expected)
  assert.deepEqual([0,1,2].map(g.convoy_stock),expected)
  assert.equal(expected.reduce((a,b)=>a+b),110)
  assert.deepEqual(savedManifest(g),ledger(g))
  assert.equal(valid(g),1)
  const manifest=new DataView(savedManifest(g).buffer)
  assert.equal(manifest.getUint32(0,true),1)
  assert.equal(manifest.getUint32(4,true),2)
  assert.equal(manifest.getUint32(24,true),credited)

  const status=checkFreightReport(g,year,2,credited)
  assert(!actionIds(g).includes(180),'no second dispatch on this year')
  assert.deepEqual(snapshot(g),before,'queries and drawing may not advance the route or reveal extra goods')
  return {stock:expected,reported:10+20*credited,reportYear:credited?6:0,status,
    manifest:[...savedManifest(g)]}
}
function checkFreightReport(g,year,launch,credited){
  // Use the advertised report rather than reading a second authoritative
  // stock value with the same helper. The date describes arrival, not receipt.
  g.hd.value=1
  g.frame(0)
  const lines=textRuns(g)
  const read=label=>{
    const i=lines.indexOf(label)
    assert(i>=0,'missing report label '+label)
    return Number(lines[i+1])
  }
  assert.equal(read('KESTREL  /  CARGO'),80)
  assert.equal(read('AURIGA  /  REPORTED'),10+20*credited)
  assert.equal(read('REPORT YEAR'),credited?launch+4:0)
  assert.equal(read('DEPARTURES'),1)
  const status=year<launch+3?'NOTICE IN FLIGHT. HOLD SEALED.':
    year===launch+3?'NOTICE DUE. CARGO STILL EN ROUTE.':
    year===launch+4?'ARRIVAL DUE. AWAITING PROOF.':
    'SIGNED  +4 CR   /   AURIGA CONFIRMS DELIVERY.'
  assert(lines.includes(status),'wrong causal report at '+year)
  if(!credited){
    assert.equal(read('SENT'),launch)
    assert.equal(read('ETA'),launch+4)
    assert.equal(read('RECEIPT'),launch+5)
  }
  g.hd.value=0
  return status
}
function rejectReceipt(g,offset,value,reason){
  const before=snapshot(g),scene=g.scene.value,funds=g.funds()
  const wrong=before.slice()
  new DataView(wrong.buffer).setUint32(manifestAt(wrong)+offset,value,true)
  reseal(wrong)
  assert.equal(importSave(g,wrong),0,reason)
  assert.equal(g.scene.value,scene)
  assert.equal(g.funds(),funds)
  assert.deepEqual(snapshot(g),before,'invalid import must not replace the live campaign')
  // An unchanged control through the same actual envelope is valid.
  const restored=campaign()
  assert.equal(importSave(restored,before),1)
  assert.deepEqual(snapshot(restored),before)
  observe(g,g.year())
}
let pilot=campaign()
pilot.boot(0)
for(const k of [1,1,1,1])key(pilot,k)
reach(pilot,2)
key(pilot,1)
ticks(pilot,180)
route(pilot)
const startingFunds=pilot.funds()
const firstBerth=snapshot(pilot)
wait(pilot,211)
command(pilot,180)
assert.equal(pilot.funds(),startingFunds-1)
const launched=observe(pilot,2)
pilot=cold(pilot)
assert.deepEqual(observe(pilot,2),launched)
rejectReceipt(pilot,24,1,'a launch cannot already have a receipt')
rejectReceipt(pilot,124,1,'even the far end of the reserved manifest must remain zero')
const departureSave=snapshot(pilot)

function openDeparture(){
  const p=campaign()
  continueSave(p,departureSave)
  assert.deepEqual(snapshot(p),departureSave)
  route(p)
  assert.deepEqual(observe(p,2),launched)
  return p
}
// Both branches fly the same actual home legs. A reads Kestrel first
// at year 4; B advances while docked at Haven and reads Haven first.
// Neither is a visit to Auriga. The route knowledge is shared, but the
// physical stock is still in transit and the distant report is old.
let a=openDeparture(),b=openDeparture()
wait(a,210,210)
const kestrel=observe(a,4)
a=cold(a)
visit(a,0,53,84)
assert.deepEqual(observe(a,4),kestrel)
visit(a,2,60,84)
assert.deepEqual(observe(a,4),kestrel)
visit(b,0,53,84)
wait(b,211)
const haven=observe(b,4)
assert.deepEqual(haven,kestrel)
b=cold(b)
visit(b,2,60,84)
assert.deepEqual(observe(b,4),haven)
assert.equal(a.funds(),b.funds(),'same actual port legs must retain the same balance')
const beforeReceiptFunds=a.funds()

// Notice, physical arrival, and receipt are separate even after a cold
// restore at every decision. The direct branch jumps past them unseen.
wait(a,210)
const notice=observe(a,5)
assert.equal(a.funds(),beforeReceiptFunds)
a=cold(a)
assert.deepEqual(observe(a,5),notice)
wait(a,210)
const arrival=observe(a,6)
assert.equal(a.funds(),beforeReceiptFunds)
a=cold(a)
assert.deepEqual(observe(a,6),arrival)
rejectReceipt(a,24,1,'physical arrival is not the signed payment')
wait(a,210)
const receipt=observe(a,7)
assert.equal(a.funds(),beforeReceiptFunds+4)
a=cold(a)
assert.deepEqual(observe(a,7),receipt)
assert.equal(a.funds(),beforeReceiptFunds+4)
rejectReceipt(a,24,0,'a due receipt cannot disappear from the saved history')
wait(a,213)
assert.equal(a.funds(),beforeReceiptFunds+4)

wait(b,213,211,210)
assert.equal(b.funds(),beforeReceiptFunds+4,'absent pilot receives the same one payment')
b=cold(b)
assert.deepEqual(observe(b,57),observe(a,57))
assert.equal(a.funds(),b.funds())
console.log('PASS actual pack/unpack convoy chronology, opposite home-port view order, physical arrival versus report, and one payment after a 50-year absence')

// Round 091. The first grant arrives at Y20 while freight is in transit.
// Dispatch Kio either with that freight or two years later. In the latter
// case her 1 CR refund and the 4 CR receipt both become due at Y23.
const booked=campaign()
continueSave(booked,firstBerth)
route(booked)
wait(booked,212,211,211,211,211)
command(booked,180)
assert.equal(booked.year(),18)
assert.equal(booked.funds(),1)
const parked=liveWord(booked,0)
for(const sent of [18,20]){
  const annual=cold(booked)
  if(sent===20)wait(annual,211)
  command(annual,100,108,291,338,341,339,100,100,103)
  const jump=cold(annual)
  const reference=new Map()
  for(let year=sent;year<=sent+10;year++){
    if(year>sent)annual.advance(1)
    const refund=Number(year>=sent+3), paid=Number(year>=23)
    const cells=30-year+(year>=20?20:0)
    assert.equal(annual.year(),year)
    assert.equal(annual.funds(),refund+4*paid)
    assert.equal(liveWord(annual,0),parked)
    assert.deepEqual([3712,3720,3728].map(p=>liveWord(annual,p)),[cells,year>=20?20:0,0])
    assert.deepEqual([5152,5156,5160,5164].map(p=>liveWord(annual,p)),[1,sent+1,0,refund])
    assert.deepEqual([3584,3588,3608].map(p=>liveWord(annual,p)),[1,18,paid])
    assert.deepEqual([0,1,2].map(annual.convoy_stock),year>=22?[80,0,30]:[80,20,10])
    reference.set(year,snapshot(annual))
    if(year>=20 && year<=23){
      checkFreightReport(annual,year,18,paid)
      assert.deepEqual(snapshot(annual),reference.get(year))
    }
  }
  wait(jump,212)
  assert.deepEqual(snapshot(jump),reference.get(sent+10),'one ten-year absence')
  let restored=campaign()
  continueSave(restored,reference.get(20))
  route(restored)
  assert.deepEqual(snapshot(restored),reference.get(20))
  for(const [year,choice] of [[22,211],[23,210],[24,210]]){
    wait(restored,choice)
    assert.deepEqual(snapshot(restored),reference.get(year),'cold ledger at Y'+year)
    restored=cold(restored)
  }
  assert.equal(restored.funds(),5)
}
console.log('PASS Y20 grant, Y22 physical arrival, Y23 signed report and separate or coincident crew refund across cold and ten-year waits')
