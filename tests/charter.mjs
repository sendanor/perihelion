// Fly a single career through research, two supply chains and a century.
// Only choose actions actually offered by the WATT UI.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { reseal } from './save-envelope.mjs'
import { continueSave, snapshot } from './game-io.mjs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p=>new DataView(g.memory.buffer).getUint32(p,true)
const save = ()=>new Uint8Array(g.memory.buffer,1024,g.snapshot()).slice()
const load = bytes=>{
  new Uint8Array(g.memory.buffer,1024,bytes.length).set(bytes)
  return g.resume(bytes.length)
}
const reload = ()=>{
  const s = save()
  g = fresh()
  assert.equal(load(s),1,'resume at sector '+word(2600))
  g.boot(1)
  g.frame(200)
  g.key(1)
  assert.deepEqual(save(),s)
}
function reopenCareer(bytes=snapshot(g)) {
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
}
const step = n=>{while(n-->0)g.update(0)}
const key = k=>{g.frame(1000);g.key(k)}
const enter = ()=>key(1)
const select = id=>{
  g.frame(1000)
  const choices = []
  for(let i=0;i<g.actionCount.value;i++) {
    const p = 10000+20*i
    if(word(p+16)===id){
      const xy=[word(p)+3,word(p+4)+3]
      g.pointer(...xy,1)
      g.pointer(...xy,2)
      return
    }
    choices.push(word(p+16))
  }
  assert.fail('No action '+id+' scene '+g.scene.value+' found '+choices)
}
const arrivalBudget=7500
const finishFlight = (port,remaining=arrivalBudget)=>{
  reload()
  for(let i=0;i<remaining && word(44)!==port;i++) step(1)
  assert.equal(word(44),port)
}
function freightToHaven(){
  select(53)
  select(84)
}
const fly = port=>{
  key(7)
  step(600)
  finishFlight(port)
}
// The 68-byte foundry record starts 192 bytes into the v4 charter.
// Change only its work counter and keep the outer checksum valid.
function rejectWork(phase, ticks, invalid) {
  const active = save()
  const candidate = active.slice()
  assert.equal(candidate[28],4)
  const foundry = new DataView(candidate.buffer,candidate.length-640-4+192,68)
  assert.equal(foundry.getUint32(8,true),phase)
  assert.equal(foundry.getUint32(28,true),ticks)
  foundry.setUint32(28,invalid,true)
  reseal(candidate)
  assert.equal(load(candidate),0,'invalid work counter '+invalid+' in phase '+phase)
  assert.deepEqual(save(),active,'rejected work must preserve the active career')
}
const base = ()=>{key(19);assert.equal(g.scene.value,16)}
const back = ()=>key(2)
const wait = id=>{select(id);select(216)}
g.boot(0)
enter()
enter()
enter()
enter()
fly(2)
enter()
step(180)
assert.equal(word(60),5)
const before = save()
assert.equal(before[28],3)
if(process.argv.includes('--fixture')) writeFileSync('build/berth.sav',before)
base()
const charter = save()
assert.equal(charter[28],4)
assert.equal(g.funds(),2)
for(const invalid of [charter.slice(0,-1),charter.slice(0,before.length),charter.map((v,i)=>i===900?v^1:v)]){
  assert.equal(load(invalid),0)
  assert.deepEqual(save(),charter)
}
// Check the actual hint or missing option, and that drawing it leaves
// both the charter ledger and the stored flight untouched.
function panel(hint, absent) {
  const prior=save()
  g.hd.value=1
  g.frame(1000)
  const ram=new Uint8Array(g.memory.buffer)
  const runs=Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+i*128
    return Buffer.from(g.memory.buffer,p+16,ram[p+14]).toString()
  })
  g.hd.value=0
  assert.ok(runs.includes(hint),runs.join(' | '))
  if(absent!==undefined){
    const actions=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
    assert.ok(!actions.includes(absent))
  }
  assert.deepEqual(save(),prior)
}
function resumeCharter() {
  g=fresh()
  assert.equal(load(charter),1)
  g.boot(1)
  enter()
  base()
}

// A charter can't omit its first dated mill report or claim a later
// receipt before any freight. Snapshot recomputes the checksum.
for(const [field,bad] of [[3216,0],[3220,word(3216)]]){
  const v=new DataView(g.memory.buffer)
  const old=word(field)
  v.setUint32(field,bad,true)
  const invalid=save()
  v.setUint32(field,old,true)
  assert.equal(load(invalid),0)
  assert.deepEqual(save(),charter)
}

select(104)
wait(214)
assert.equal(g.funds(),0)
wait(211)
back()
select(103)
panel('NEED 1 CR. TRY MINING OR FREIGHT.',180)
g.advance(993)
assert.equal(g.year(),995)
panel('NO MORE DEPARTURES',180)

// Come home without visiting a mine. Auditing the shortage unlocks
// resupply, but retrying empty cannot settle the station's account.
resumeCharter()
back()
enter()
freightToHaven()
fly(0)
enter()
select(60)
select(84)
fly(2)
base()
select(105)
assert.equal(word(3212),3)
assert.equal(g.ore(),0)
const empty=save()
select(105)
panel('MINE FOUR ORE FIRST. DOCK AT KESTREL TO SEND.')
assert.deepEqual(save(),empty)

resumeCharter()
select(101)
for(const [site,hint] of [[2,'OPEN ORBIT FIRST'],[3,'OPEN COAST FIRST']]){
  select(110+site)
  panel(hint)
  const blocked=save()
  select(114)
  assert.deepEqual(save(),blocked)
}
select(111)
select(114)
assert.equal(g.funds(),1)
back()
select(104)
panel('Y40 SUPPLY NEEDS 2 SPENDABLE CREDITS.',214)
back()
select(101)
select(115)
assert.equal(g.ore(),12)
reload()
assert.equal(g.site(),1)
assert.equal(g.ore(),12)
base()
select(104)
wait(211)
assert.equal(g.year(),2)
back()
select(103)
select(180)
back()
select(104)
wait(211)
reload()
assert.equal(g.year(),4)
assert.equal(g.convoy_stock(1),20)
base()
select(104)
wait(210)
assert.equal(g.convoy_stock(2),10)
wait(210)
assert.equal(g.convoy_stock(2),30)
const f = g.funds()
wait(210)
assert.equal(g.funds(),f+4)
const firstReceipt = save()
// Buy the leased lab with eight plates reserved. Test a real cold restart
// on either side of the transfer, then keep the research branch separate.
{
  const prior=g
  reload()
  base()
  select(102)
  select(140)
  select(149)
  const cash=g.funds()
  const stock=()=>[word(3392),g.forge_stock(),g.funds()]
  assert.deepEqual(stock(),[1,2,cash])
  reload()
  base()
  select(102)
  select(141)
  assert.deepEqual(stock(),[2,2,cash-5])
  const paid=save()
  reload()
  g.foundry_act(141)
  assert.deepEqual(save(),paid)
  assert.deepEqual(stock(),[2,2,cash-5])
  base()
  select(102)
  select(150)
  assert.deepEqual(stock(),[2,10,cash-4])
  console.log('PASS cold lab purchase charges five once and preserves the refundable booking')
  g=prior
  assert.deepEqual(save(),firstReceipt)
}
back()
select(102)
select(140)
select(147)
assert.equal(word(3400),2)
reload()
enter()
freightToHaven()
key(7)
step(600)
// A cached workshop address is not authority to bill the crew in flight.
// Keep the original tick-600 reload and flight budget in finishFlight.
const orderState=()=>[word(3416),g.forge_stock(),g.funds()]
function refuseOrder(){
  const file=snapshot(g)
  const before=orderState()
  g.foundry_act(149)
  assert.deepEqual(orderState(),before)
  assert.deepEqual(snapshot(g),file,'refused order must preserve the career')
}
assert.equal(word(44),3)
assert.ok(g.funds()>=1)
assert.deepEqual(orderState().slice(0,2),[0,10])
refuseOrder()
finishFlight(0)
assert.equal(word(3400),4)
assert.equal(word(3212),1)
const rumor = save()
base()
select(102)
const beforeOrder = g.funds()
select(149)
assert.deepEqual(orderState(),[1,2,beforeOrder-1])
reload()
assert.deepEqual(orderState(),[1,2,beforeOrder-1])
refuseOrder()
base()
select(102)
select(151)
assert.equal(word(3400),5)
// Try a stale fitting both at a legitimate berth and in flight.
const rejectFit = ()=>{
  const file=snapshot(g)
  g.foundry_act(152)
  assert.deepEqual(snapshot(g),file,'refused fitting must preserve the entire career')
}
const parts = ()=>[g.forge_units(),g.forge_stock(),g.forge_coils(),g.sensor()]
assert.deepEqual(parts(),[0,2,5,0])
rejectFit()
back()
back()
enter()
select(60)
select(84)
// Reload the last unfinished tick. The next tick must clear work immediately.
key(7)
step(599)
rejectWork(5,599,600)
reload()
reopenCareer()
assert.deepEqual(parts(),[1,2,3,0])
rejectFit()
step(1)
rejectWork(6,0,1)
assert.deepEqual(parts(),[2,2,1,0])
finishFlight(2)
assert.equal(word(3400),6)
assert.equal(word(3212),2)
assert.equal(word(60),5)
base()
select(105)
assert.equal(word(3212),3)
select(105)
assert.equal(word(3212),4)
assert.equal(g.ore(),8)
select(102)
assert.ok(word(108)>=1000 && word(104)<=9500,'berth has power and cooling for the compass')
const pay = g.funds()
select(152)
assert.deepEqual(parts(),[2,2,1,1])
panel('COMPASS ONLINE',152)
rejectFit()
reload()
reopenCareer()
assert.equal(g.funds(),pay)
enter()
freightToHaven()
key(7)
// The guild pays at the midpoint. The freight account pays only on arrival.
const reading = ()=>[word(3424),word(3428),word(3452),g.funds()]
const midpointBin = ()=>Math.floor(new DataView(g.memory.buffer).getFloat64(64,true)-g.lane_span()/2)
assert.deepEqual(reading(),[0,0,0,pay])
// Retain the original flight's tick-600 resume before surveying.
step(600)
reload()
// The survey and the final approach share the original post-reload budget.
let remaining=arrivalBudget
let charge,heat
const crossing=14669 // First in-band tick in the v49 Kestrel departure.
for(let tick=word(0);tick<crossing;tick++){
  assert.ok(midpointBin()>200)
  assert.equal(word(3428),0,'no reading outside the survey band')
  assert.equal(g.funds(),pay,'no payment before the crossing')
  charge=word(108)
  heat=word(104)
  assert.ok(remaining>0)
  step(1)
  remaining--
}
assert.deepEqual([word(0),midpointBin()],[crossing,200])
assert.equal(word(44),3)
assert.deepEqual(reading(),[3,1,21,pay+2])
// One crew member recharges two units and sheds three heat per tick.
const pulse=word(136)
assert.equal(word(108),Math.min(10000,charge+2)-4*pulse-1000)
assert.equal(word(104),Math.max(0,heat-3)+5*pulse+500)
reopenCareer()
assert.ok(remaining>0)
step(1)
remaining--
assert.ok(Math.abs(midpointBin())<=200)
assert.deepEqual(reading(),[3,1,21,pay+2])
finishFlight(0,remaining)
assert.equal(g.funds(),pay+5)
assert.equal(word(3428),1)
console.log('PASS cold assembly 599 to 600, one powered compass and one 2 CR reading before freight')
const funded = save()
for (const pledge of [false,true]) {
  assert.equal(load(funded),1)
  if(pledge){ base();select(104);select(214);select(216);back();back() }
  const start = save()
  while(g.year()<100) g.advance(1)
  const end = save()
  assert.equal(word(3712),pledge?10:0)
  assert.equal(load(start),1)
  g.advance(13)
  assert.equal(g.year(),20)
  reload()
  g.advance(80)
  assert.deepEqual(save(),end)
  g.advance(10)
  assert.equal(word(3728),pledge?110:50)
}
assert.equal(load(rumor),1)
assert.equal(word(3212),1)
assert.equal(load(before),1)
assert.equal(word(3200),0)
assert.deepEqual(save(),before)
console.log('PASS charter, cargo, cold reload, research, mill reports, upgraded ship and 110 years')


// Leave the same skyline behind twice. The Y40 service contract buys 60 years.
// Both timelines may reopen the line from local ore after the first shutdown.
let unpaidSkyline
const skyline = () => {
  g.frame(1000)
  return Array.from({length:210},(_,y)=>new Uint32Array(g.memory.buffer,65536+4*((y+55)*640+20),295).slice())
}
for(const pledge of [false,true]){
  g=fresh()
  assert.equal(load(charter),1)
  g.boot(1)
  enter()
  base()
  select(101);select(111);select(114);select(115);back()
  select(104);select(218);select(219)
  const pin = skyline()
  select(218)
  assert.equal(word(3732),1)
  assert.equal(word(3736),30)
  if(pledge) wait(214)
  wait(213);wait(213)
  reload()
  assert.equal(g.tram_cells(),pledge?10:0)
  assert.equal(g.service(),Number(pledge))
  base();select(104)
  // Match frontages above the rail, where only development can replace sky.
  const lots = skyline().slice(90,144)
  if(pledge){
    assert.notDeepEqual(lots,unpaidSkyline)
  } else unpaidSkyline=lots
  select(218)
  assert.deepEqual(skyline(),pin,'dated skyline survives cold start')
  select(218)
  if(pledge) wait(212)
  select(218);select(220)
  assert.equal(g.ore(),8)
  assert.equal(g.tram_cells(),20)
  if(!pledge) select(221)
  reload()
  assert.equal(word(3728),pledge?110:50)
  assert.equal(word(3736),30)
  assert.equal(g.service(),1)
  if(!pledge){
    assert.equal(g.funds(),1)
    enter();freightToHaven();fly(0)
    assert.equal(g.funds(),5,'three freight plus one Harbor Light credit')
    const first = save()
    for(const early of [false,true]){
      assert.equal(load(first),1)
      base();select(104)
      if(early){select(218);select(222);select(218)}
      wait(212);wait(211)
      assert.equal(g.beacon_on(),Number(early))
      if(!early){select(218);select(222);select(218)}
      assert.equal(g.funds(),early?4:2)
      wait(212)
      reload()
      assert.equal(g.beacon_on(),1)
      assert.equal(g.tram_cells(),0)
      assert.equal(g.service(),0)
    }
  }
}
console.log('PASS pinned night line, two centuries, local restart, light lapse, replacement and freight bonus')

// Branch from the first paid receipt. Keep the dates on real departure
// windows and the checksum valid so only the chronology is wrong.
function rejectLaunches(expected, replacement, reason) {
  const before = save()
  const candidate = before.slice()
  // v4 ends with the 640-byte charter and a four-byte checksum.
  // The 128-byte manifest begins 384 bytes into that charter.
  assert.equal(candidate[28],4)
  const manifest = new DataView(candidate.buffer,candidate.length-640-4+384,128)
  assert.equal(manifest.getUint32(0,true),expected.length)
  assert.equal(manifest.getUint32(24,true),expected.length,'all launches paid')
  for (const [i,year] of expected.entries()) {
    assert.equal(manifest.getUint32(4+4*i,true),year)
    manifest.setUint32(4+4*i,replacement[i],true)
  }
  reseal(candidate)
  assert.equal(load(candidate),0,reason)
  assert.deepEqual(save(),before,'failed import must preserve the active career')
  assert.equal(load(before),1,'unchanged manifest must still load')
}
g = fresh()
assert.equal(load(firstReceipt),1)
assert.equal(g.year(),7)
rejectLaunches([2],[10],'a future launch cannot already have a receipt')
const firstPaymentBalance = g.funds()
g.boot(1)
enter()
base()
select(104)
wait(211)
wait(210)
assert.equal(g.year(),10)
back()
select(103)
select(180)
select(181)
wait(211)
wait(211)
wait(210)
assert.equal(g.year(),15)
assert.equal(g.funds(),firstPaymentBalance-1+4,'second departure costs 1 CR and earns 4 CR')
rejectLaunches([2,10],[10,2],'distinct launch years must be ordered')
console.log('PASS paid convoy history rejects future and reversed departures without changing the saved career')

// The final 128 bytes of the v4 charter hold the district ledger. Its
// pledge is dated year + 1, but the freight slot records the delivery year.
function rejectNextPledgeYear({year, stamp, freight}, reason) {
  const valid = save()
  assert.equal(valid[28],4)
  assert.equal(g.year(),year)
  const candidate = valid.slice()
  const district = new DataView(candidate.buffer,candidate.length-4-128,128)
  assert.equal(district.getUint32(4,true),stamp)
  assert.equal(district.getUint32(12,true),freight)
  district.setUint32(4,stamp+1,true)
  reseal(candidate)

  g = fresh()
  assert.equal(load(valid),1)
  assert.deepEqual(save(),valid)
  assert.equal(load(charter),1)
  assert.equal(load(candidate),0,reason)
  assert.deepEqual(save(),charter,'a rejected pledge must leave the unfunded career intact')
}
resumeCharter()
select(104)
wait(214)
rejectNextPledgeYear({year:0, stamp:1, freight:0},'a year-zero save cannot contain a year-one pledge')
resumeCharter()
g.advance(39)
select(104)
wait(214)
wait(210)
rejectNextPledgeYear({year:40, stamp:40, freight:40},'the pledge window closed before the year-40 delivery')
console.log('PASS first and last night-line pledges, future and late dates rejected after reload')

// A single signed career links council construction, the team, Kio's cap,
// a shipment and a loan. Compare the full file rather than the v4 district
// prefix. No ship time passes while charter years elapse.
function openHistory(bytes) {
  reopenCareer(bytes)
  base()
}
resumeCharter()
for (const id of [
  108,294,296,431,432,100, // borrow four
  295,400,402,100,100,     // refit one lab, council finishes during absence
  291,330,100,100,         // hire Nia and Tavi
  104,211,216,100,103,180,100, // depart Y2
  108,291,338,342,100,100 // two-credit cap
]) select(id)
const orders=snapshot(g)
assert.equal(orders.length,5444)
assert.deepEqual([g.year(),g.funds(),word(6152),word(6160),word(5156)],[2,2,3,0,3])
const parked=word(0)
for (const funded of [false,true]) {
  const cash=funded?0:2
  const stop=funded?110:50
  const reference=new Map()
  for (const annual of [true,false]) {
    openHistory(orders)
    if (funded) { select(104); wait(214); back() }
    const compare=(year)=>{
      assert.equal(word(0),parked)
      if (annual) reference.set(year,snapshot(g))
      else assert.deepEqual(snapshot(g),reference.get(year),'complete career in Y'+year)
    }
    const until=year=>{
      assert.ok(year>g.year())
      do { g.advance(annual?1:year-g.year()) } while(g.year()<year)
      assert.equal(g.year(),year)
    }
    if (annual) {
      until(4)
      // The note cannot spend either predicted payment.
      const before=snapshot(g)
      for (const id of [108,294,296,431,433,100,100,100]) select(id)
      assert.deepEqual(snapshot(g),before)
      until(5)
      assert.deepEqual([word(5164),g.funds(),word(3608),g.convoy_stock(1)],[4,cash+5,0,20])
      until(6)
      assert.deepEqual([g.convoy_stock(2),word(3608),g.funds()],[30,0,cash+5])
    }
    until(7)
    assert.deepEqual([word(3608),g.funds()],[1,cash+9])
    for (const id of [108,294,296,431,433,100,100,100]) select(id)
    assert.deepEqual([word(6692),word(6696),g.funds()],[8,0,cash+4])
    compare(7)
    if (annual) {
      until(10)
      assert.equal(word(6696),0)
      until(11)
      assert.equal(word(6696),12)
    }
    until(20)
    compare(20)
    if (!annual) openHistory(snapshot(g))
    for (const id of [108,291,335,336]) select(id)
    assert.deepEqual([word(5132),word(6696),word(3720)],[21,12,20])
    for (const year of [100,110,999]) {
      until(year)
      assert.deepEqual([g.tram_cells(),word(3728),g.funds(),word(6160)],
        [Math.max(0,stop-year),year>=stop?stop:0,cash+4,0])
      compare(year)
    }
    const final=snapshot(g)
    openHistory(final)
    g.advance(1)
    g.beacon_act(433)
    g.crew_act(336)
    assert.deepEqual(snapshot(g),final)
  }
}
console.log('PASS Y5 skiff, Y7 freight and repayment, Y11 bank, Y20 succession, independent tram stops through Y999')
