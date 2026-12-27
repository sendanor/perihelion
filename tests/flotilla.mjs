// Fly to the same archive city with and without its radio. Exercise
// direct caravan rules and the Wisp counter through its visible button.
import {createHash} from 'node:crypto'
import {textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p => new DataView(g.memory.buffer).getUint32(p,true)
const ark = 7101280
const record = () => new Uint32Array(g.memory.buffer,ark,64).slice()
const step = n => { while (n--) g.update(0) }
const key = k => { g.frame(1000); g.key(k) }
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
// The v6 fleet starts 1280 bytes into the final 4096-byte block before the checksum.
const rejectFleetWord = (original,offset,value) => {
  const corrupt=original.slice()
  new DataView(corrupt.buffer).setUint32(corrupt.length-4-4096+1280+offset,value,true)
  reseal(corrupt)
  new Uint8Array(g.memory.buffer,5440000,corrupt.length).set(corrupt)
  assert.equal(g.unpack(corrupt.length),0)
  assert.deepEqual(save(),original)
}
const resume = bytes => {
  g = fresh()
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),bytes)
}
const select = id => {
  new Uint8Array(g.memory.buffer,10000,640).fill(0)
  g.frame(1000)
  for(let p=10000;p<10640;p+=20) {
    if(word(p+16)!==id) continue
    const xy=[word(p)+3,word(p+4)+3]
    g.pointer(...xy,1)
    g.pointer(...xy,2)
    return
  }
  assert.fail('Missing action '+id+' scene '+g.scene.value)
}
const fly = () => {
  key(7)
  for(let i=0;i<7500 && word(44)!==2;i++) step(1)
  assert.equal(word(44),2)
}
const visit = (target,fast=false) => {
  select(279+target)
  if (fast) select(285)
  select(fast?288:289)
  step(241)
  assert.equal(g.system_id(),target)
  fly()
  key(1)
  assert.equal(g.scene.value,23)
}
const home = () => {
  select(293)
  step(241)
  assert.equal(g.system_id(),0)
}
const check = () => {
  const snapshot = record()
  assert.equal(g.flotilla_valid(ark,g.year()),1)
  if (word(ark)) {
    // Residents, Tern and Pell obligations, then bells at both watches.
    assert.deepEqual([...snapshot.slice(9,13)],[48,6,4,3])
  }
  g.flotilla_draw(1000)
  assert.deepEqual(record(),snapshot)
}
const shares = () => [g.sable_lending(0),g.sable_lending(1)]
const months = () => [g.sable_months(0),g.sable_months(1)]
const act = id => { g.flotilla_act(id); check() }
const reject = id => {
  const before=save()
  act(id)
  assert.deepEqual(save(),before)
}
g.boot(0)
for(let i=0;i<4;i++) key(1)
fly()
key(1)
step(180)
key(19)
select(108)
select(613)
select(100)
const base=save()
assert.equal(base[28],6)
assert.deepEqual([1,2,3].map(g.ash_span),[10,11,13])
check()
const branch = radio => {
  resume(base)
  key(19)
  select(108)
  const origin=terms()
  assert.ok(origin.includes('THEIR ANCESTORS SPLIT ONE ARCHIVE BETWEEN TWO HULLS.'))
  assert.ok(origin.includes('BOTH STILL RING THREE BELLS AT THE CHANGE OF WATCH.'))
  act(radio?781:780)
  customs(radio,80,80)
  assert.deepEqual(shares(),[80,80])
  reject(780)
  reject(782)
  visit(2,true)
  assert.equal(word(ark+8),1)
  customs(radio,radio?80:20,80)
  assert.equal(g.sable_stores(),70)
}
// Preserve v47's exact first Wisp payments, including the original
// signed years, independent hull debts, kits and radio subscription.
const hash=()=>createHash('sha256').update(save()).digest('hex')
const terms = () => {
  const before=save()
  g.hd.value=1
  g.frame(1000)
  g.runsDrawn.value=0
  check()
  const rows=textRuns(g)
  g.hd.value=0
  assert.deepEqual(save(),before)
  return rows
}
// The pilot knows both registries before Wisp receives a trade offer.
function customs(radio,arkRate,pellRate) {
  const panel=terms()
  const bells=panel.indexOf('BOTH WATCHES   /   BELLS')
  const loans=panel.indexOf('MAP LENDERS %      ARK          PELL')
  assert.ok(bells>=0 && loans>=0)
  const linked=word(ark+20)===1
  assert.deepEqual(panel.slice(bells+1,bells+3),['3',radio?'RADIO OPEN':linked?'MAP ROUTE OPEN':'RADIO DARK'])
  assert.deepEqual(panel.slice(loans+1,loans+3),[String(arkRate),String(pellRate)])
  assert.deepEqual(shares(),[arkRate,pellRate])
  assert.deepEqual([...record().slice(9,13)],[48,6,4,3])
  return panel
}
// Start with the same actual pre-vote berth. The alternative delivers
// a proposal for 1 CR but confers no map rights, even in receipt year.
function refuseMergerSale(radio) {
  const before=save()
  const balance=g.funds()
  customs(radio,radio?80:20,80)
  act(785)
  assert.equal(g.funds(),balance+1)
  home()
  visit(3,true)
  assert.equal(g.year(),6)
  resume(save())
  const rows=customs(radio,radio?80:20,80)
  assert.doesNotMatch(rows.join(' '),/WISP|KITS PER HULL/)
  assert.equal(canDeliver(),false)
  reject(786)
  assert.deepEqual([word(ark+32),g.sable_stores(),g.sable_pell()],[0,34,50])
  resume(before)
  key(1)
}
function inTransit() {
  const rows=terms()
  const due=rows.indexOf('WISP RECEIVES THE LICENSE IN YEAR')
  assert.ok(due>=0)
  assert.equal(rows[due+1],'6')
  assert.doesNotMatch(rows.join(' '),/2 CR|KITS PER HULL|LENDS MAPS|LEND MAPS/)
  assert.equal(canDeliver(),false)
  reject(786)
}
function firstTrade(radio) {
  const council=save()
  assert.deepEqual([g.year(),word(ark+20),word(ark+24)],[4,1,4])
  const rates=radio?[80,80]:[32,74]
  customs(radio,...rates)
  inTransit()
  home()
  assert.equal(g.year(),5)
  inTransit()
  resume(save())
  inTransit()
  key(19)
  select(108)
  visit(3,true)
  assert.equal(g.year(),6)
  assert.equal(g.press_offer(),2)
  const berth=save()
  const custom=radio?'WISP   /   BOTH HULLS LEND MAPS AT THE SAME RATE.':
    'WISP   /   PELL LENDS MAPS MORE OFTEN THAN ARK 07.'
  assert.ok(terms().includes(custom))
  assert.equal(canDeliver(),true)

  // A descent preserves the port number. A stale delivery, publication
  // or license sale must not spend that port's purse over the polar ice.
  select(299)
  step(1)
  assert.deepEqual([word(44),g.scene.value],[2,49])
  const ice=save()
  for (const [command,id] of [['flotilla_act',786],['bulletin_act',490],['bulletin_act',491]]) {
    resume(ice)
    assert.equal(g.press_offer(),0)
    assert.equal(canDeliver(),false)
    g.request()
    g[command](id)
    assert.equal(g.request(),0)
    assert.deepEqual(save(),ice)
  }

  resume(berth)
  assert.equal(g.press_offer(),2)
  key(1)
  select(619)
  select(621)
  assert.ok(terms().includes(custom))
  const offer=customs(radio,...rates)
  assert.ok(offer.includes('DELIVER TO WISP   /   2 CR AND 5 KITS PER HULL'))
  assert.deepEqual([word(ark+32),g.sable_stores(),g.sable_pell()],[0,34,50])
  const funds=g.funds()
  select(786)
  assert.deepEqual([g.funds(),word(ark+32),g.sable_stores(),g.sable_pell()],[funds+2,6,39,55])
  assert.equal(hash(),radio?'8b00f9ff9b5f60460f9ca0c71b57526866da2a031cd5b23d79bdffea76093553':
    'bf06cd372b196758b8ae740573e197c3c0f9f31970559a4d179f08f75d707cf4')
  const paid=hash()
  reject(786)
  resume(save())
  const received=customs(radio,...rates)
  assert.ok(received.includes(custom))
  assert.ok(received.includes('WISP PAID. BOTH HULLS RECEIVED FIVE KITS IN YEAR'))
  assert.deepEqual([g.funds(),g.sable_stores(),g.sable_pell()],[funds+2,39,55])
  console.log('PASS Sable',radio?'radio':'blackout',rates.join('/'),custom,paid)
  assert.equal(canDeliver(),false)
  reject(786)
  resume(council)
  key(1)
}

branch(false)
act(782)
assert.equal(g.sable_stores(),52)
reject(783)
reject(784)
home()
assert.equal(g.sable_stores(),46)
assert.deepEqual(months(),[12,6])
const underway=save()
resume(underway)
key(19)
select(108)
visit(1,true)
assert.equal(g.sable_leg(),2)
assert.equal(word(ark+16),0)
reject(784)
resume(underway)
key(19)
select(108)
visit(1)
assert.equal(g.sable_leg(),3)
assert.equal(word(ark+16),4)
assert.equal(g.sable_stores(),34)
assert.deepEqual(months(),[36,18])
const reunion=save()
const wallet=g.funds()
refuseMergerSale(false)
act(784)
assert.equal(g.funds(),wallet+3)
assert.deepEqual(shares(),[32,74])
reject(785)
const allied=save()
firstTrade(false)
reject(786)
home()
visit(3)
const bid=g.funds()
// A new Wisp order appears once at this port, then disappears on delivery.
function canDeliver() {
  g.frame(1000)
  const first=g.actionCount.value
  check()
  const ids=Array.from({length:g.actionCount.value-first},(_,i)=>word(10016+20*(first+i)))
  return ids.includes(786)
}
assert.equal(canDeliver(),true)
act(786)
assert.equal(canDeliver(),false)
assert.equal(g.funds(),bid+2)
assert.deepEqual([g.sable_stores(),g.sable_pell()],[39,55])
resume(save())
reject(786)
resume(allied)
reject(784)
g.advance(7)
check()
assert.equal(word(ark+28),10)
assert.equal(g.sable_stores(),34)
assert.deepEqual(months(),[120,102])
resume(reunion)
act(785)
assert.equal(g.funds(),wallet+1)
assert.deepEqual(shares(),[20,80])
reject(784)
assert.deepEqual([g.sable_stores(),g.sable_pell()],[34,50])
key(1)
home()
visit(3)
assert.equal(canDeliver(),false)
assert.doesNotMatch(terms().join(' '),/WISP|KITS PER HULL/)
reject(786)
branch(true)
reject(783) // Radio took one of the two spare credits.
act(782)
home()
visit(1)
refuseMergerSale(true)
const radioWallet=g.funds()
act(784)
assert.equal(g.funds(),radioWallet+3)
assert.deepEqual(shares(),[80,80])
firstTrade(true)
branch(false)
act(783)
home()
visit(1,true)
act(784)
assert.equal(g.sable_stores(),40)
g.advance(8)
assert.deepEqual(months(),[120,120])
assert.equal(word(ark+28),10)
resume(save())
check()
resume(base)
act(780)
assert.equal(g.sable_dim(),0)
g.advance(10)
check()
assert.equal(g.sable_dim(),80)
assert.equal(word(ark+28),0)
g.advance(1)
check()
assert.equal(word(ark+28),10)
const closed=record()
g.advance(100)
assert.deepEqual(record(),closed)
assert.equal(g.sable_dim(),80)
resume(base)
act(780)
g.advance(111)
assert.deepEqual(record(),closed)

// The last legal call starts its own season. The light meter saturates
// one year before the berth closes and the last report is dated.
resume(base)
g.advance(980)
act(780)
assert.equal(word(ark),981)
g.advance(1)
assert.equal(g.sable_dim(),8)
// At year 981 this stamp is current, but beyond the enrollment window.
rejectFleetWord(save(),0,982)
g.advance(8)
resume(save())
assert.equal(g.sable_dim(),72)
g.advance(1)
assert.deepEqual([g.year(),g.sable_dim(),word(ark+28)],[990,80,0])
g.advance(1)
assert.deepEqual([g.year(),g.sable_dim(),word(ark+28)],[991,80,990])
resume(base)
g.advance(981)
reject(780)

resume(allied)
// A well-formed file with a false debt must fail atomically.
rejectFleetWord(allied,40,5)

const candidate=new Uint32Array(g.memory.buffer,ark,64)
for(let i=0;i<64;i++){
  const old=candidate[i]
  candidate[i]=0xffffffff
  assert.equal(g.flotilla_valid(ark,g.year()),0,'bad word '+i)
  candidate[i]=old
}
check()
console.log('Caravan migration and dome, two clocks, radio, alliance, refusal, Wisp trade, ashfall and reload passed')

// Two Pell flights earn a berth. Both wet routes are legal nursery
// records, but a v6 import must match the pilot who actually flew it.
for (const iris of [0,1]) {
  g=fresh()
  g.boot(0)
  key(1)
  if(iris) select(51)
  else key(1)
  key(1)
  key(1)
  fly()
  key(1)
  step(180)
  key(19)
  select(108)
  select(613)
  select(100)
  visit(1)
  g.contact_act(360)
  home()
  visit(1)
  for(const id of [361,362,366]) g.contact_act(id)
  assert.equal(g.pell_stage(),6)
  for(const id of [720,722,724,730]) g.garden_act(id)
  const route=7100788
  assert.equal(word(route),2+iris)
  const original=save()
  assert.equal(original[28],6)
  resume(original)
  const v=new DataView(g.memory.buffer)
  v.setUint32(route,3-iris,true)
  assert.equal(g.garden_valid(7100768,g.year()),1)
  const invalid=save()
  v.setUint32(route,2+iris,true)
  new Uint8Array(g.memory.buffer,5440000,invalid.length).set(invalid)
  assert.equal(g.unpack(invalid.length),0)
  assert.deepEqual(save(),original)
}
console.log('PASS Pell route and staged founder identity for Mara and Iris')
