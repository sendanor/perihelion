// Pell contact. Simulate repeated visits, silence and ownership at a berth.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
let g = fresh()
const mem = () => new DataView(g.memory.buffer)
const put = (address,n) => mem().setUint32(address,n,true)
const word = address => mem().getUint32(address,true)
const state = () => new Uint8Array(g.memory.buffer,5632,512).slice()
const check = stage => {
  assert.equal(g.pell_stage(),stage)
  assert.equal(g.contact_valid(5632,g.year()),1)
}
const refuse = id => {
  const before = state(), funds = g.funds()
  g.contact_act(id)
  assert.deepEqual(state(),before)
  assert.equal(g.funds(),funds)
}
const accept = (id,stage) => {g.contact_act(id);check(stage)}
const sample = (system,distance) => {
  put(4096,system)
  put(44,1)
  mem().setFloat64(64,distance,true)
  g.contact_tick()
  put(44,2)
}
const reload = () => {
  const copy = new Uint8Array(g.memory.buffer,0,8192).slice()
  g = fresh()
  new Uint8Array(g.memory.buffer).set(copy)
}
const reject = (offset,bad,id) => {
  const old = word(5632+offset)
  put(5632+offset,bad)
  assert.equal(g.contact_valid(5632,g.year()),0)
  if(id){
    g.request()
    refuse(id)
    assert.equal(g.request(),0)
  }
  put(5632+offset,old)
}
const radio = () => {
  const before=state()
  g.hd.value=1
  g.runsDrawn.value=0
  g.contact_draw(1200)
  assert.deepEqual(state(),before)
  return labels()
}
const labels = () => Array.from({length:g.runsDrawn.value},(_,i)=>{
  const p=5308416+128*i
  return Buffer.from(g.memory.buffer,p+16,mem().getUint8(p+14)).toString()
}).join(' ')
check(0)
assert.match(radio(),/NO LOCAL SAMPLE.*CROSS 1800 M/)
refuse(362)
sample(2,1800)
sample(1,1799)
check(0)
refuse(360) // At Pell, but short of the sample.
sample(1,1800)
check(1)
assert.match(radio(),/A MINERAL CHIME OR SOMETHING LISTENING\?.*SEND TWO FLASHES/)
// Replay the first possible return with and without the high-tide reference.
const firstSample = g
reload()
g.advance(1)
sample(1,1800)
check(1)
refuse(361)
g=firstSample
reject(4,0,360)
accept(360,2)
refuse(360)
refuse(361)
sample(1,2450)
check(2)
const silent = radio()
assert.match(silent,/NO REPLY YET\. BOTH THEORIES STILL FIT\./)
assert.doesNotMatch(silent,/SEND (TWO|THREE) FLASHES/)
const waiting = g
reload()
g.advance(1)
refuse(361) // Time alone cannot substitute for the return observation.
sample(1,1799)
check(2)
const stamp=word(5636)
put(5636,0)
const incomplete=state()
g.request()
sample(1,1800)
assert.equal(g.request(),0)
assert.deepEqual(state(),incomplete,'return without the original sample')
put(5636,stamp)
sample(1,1800)
check(3)
assert.match(radio(),/TWO TONES\. HIGH TIDE\. A DELAYED ECHO\?.*SEND THREE FLASHES AT LOW TIDE/)
g=waiting
reload()
g.advance(2)
sample(3,1800)
check(2)
assert.match(radio(),/DOCK AT PELL FOR LOCAL EXCHANGE/)
sample(1,1800)
check(3)
refuse(362)
reject(8,0,361) // Missing high-tide reference.
reject(12,1,361) // No instant reply.
accept(361,4)
reject(16,0,362) // The private feed needs the low-tide result.
refuse(361)
assert.match(radio(),/THREE TONES\. A NEW SIGN MARKS LOW TIDE\./)
refuse(366)
accept(362,5)
for (const id of [363,364,365]) refuse(id)
accept(366,6)
refuse(366)
refuse(367)
accept(368,7)
const start = new Uint8Array(g.memory.buffer,0,8192).slice()
for(const rate of [0,1,2]) {
  g=fresh()
  new Uint8Array(g.memory.buffer).set(start)
  const cash = g.funds()
  accept(369+rate,8)
  assert.equal(g.funds(),cash-rate)
  refuse(371)
  put(4096,0)
  g.advance(2)
  check(8)
  assert.equal(word(5680),2+2*rate)
  assert.equal(word(5684),6300)
  reload()
  sample(1,1800)
  check(9)
  reject(44,3)
  reject(48,100)
  reject(52,7000)
  reject(508,1)
  refuse(363)
  put(4096,0)
  refuse(372)
  put(4096,1)
  accept(372,10)
  refuse(372)
  assert.equal(g.funds(),cash-rate+3)
  g.advance(4)
  check(10)
  assert.equal(word(5680),rate===2?6:0)
  const before = state()
  g.contact_draw(1200)
  assert.deepEqual(state(),before)
}
assert.equal(g.pell_food(100),2000)
assert.equal(g.pell_food(40),800)
assert.equal(g.pell_stores(11),0)
console.log('PASS Pell delayed reference, berth, refusal, repair reserve, growing cartridges, vent telemetry and one-use consent')

// Neither silence nor the pair proves a response. Apply each pattern to
// both sources at the same age. Only the changed low-tide return diverges.
for(const years of [0,1,2])for(const flashes of [2,3]){
  const trial=source=>[g.pell_tones(years,flashes,source),g.pell_distinct(years,flashes,source)]
  assert.deepEqual(trial(0),[years && flashes===2 ? 2 : 0,0])
  assert.deepEqual(trial(1),[years ? flashes : 0,years && flashes===3 ? 1 : 0])
  assert.deepEqual(trial(2),[0,0])
}

// Start both return trips at the same real Pell dock. The mineral model is
// a prediction on the hydrophone. Only the flight and flash observations
// may write the record or offer the private feed.
function cold(bytes=snapshot(g)){
  g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
  g.hd.value=1
}
function choose(id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'unavailable '+id)
  g.touch_action(g.scene.value,id)
}
function visit(before,after){
  choose(285)
  choose(288)
  for(let i=0;i<241;i++)g.update(0)
  assert.equal(g.system_id(),1)
  g.key(7)
  for(let i=0;i<1500;i++)g.update(0)
  cold()
  assert.ok(mem().getFloat64(64,true)<1800)
  check(before)
  g.update(0)
  assert.ok(mem().getFloat64(64,true)>=1800)
  check(after)
  for(let i=0;i<6000 && word(44)!==2;i++)g.update(0)
  assert.equal(word(44),2)
  cold()
}
function panel(tones,choices){
  const saved=snapshot(g)
  g.frame(0)
  const rows=textRuns(g)
  assert.deepEqual(actionIds(g),[...choices,100])
  // Count separated bursts on the actual 640 x 360 trace at phase zero.
  // Ignore the central band of continuous low-amplitude sound.
  let bursts=0,last=-100
  for(let x=21;x<283;x++)for(let y=85;y<140;y++){
    if(word(65536+4*(640*y+x))!==0xfff9e45e)continue
    if(x-last>28)bursts++
    last=x
    break
  }
  assert.equal(bursts,tones)
  assert.deepEqual(snapshot(g),saved)
  if(tones){
    const i=rows.indexOf('MINERAL MODEL / HIGH TIDE')
    assert.deepEqual(rows.slice(i,i+4),['MINERAL MODEL / HIGH TIDE','2','LOW TIDE','0'])
    let right=307
    for(let n=i;n<i+4;n++){
      const p=5308416+128*n,x=word(p)
      assert.equal(word(p+4),105)
      assert.ok(x>=right)
      right=x+mem().getUint8(p+13)*rows[n].length
    }
    assert.ok(right<=617)
  }else assert.doesNotMatch(rows.join(' '),/MINERAL MODEL|TWO TONES|THREE TONES/)
  return rows.join(' ')
}
cold(Uint8Array.from(readFileSync('tests/fixtures/charter-key-docked.sav')))
choose(99)
choose(108)
visit(0,1)
const arrival=snapshot(g)
for(const sent of [false,true]){
  cold(arrival)
  g.key(1)
  choose(292)
  if(sent){
    choose(360)
    assert.match(panel(0,[]),/BOTH THEORIES STILL FIT.*A YEAR AWAY/)
  }
  g.key(2)
  choose(293)
  for(let i=0;i<241;i++)g.update(0)
  visit(sent?2:1,sent?3:1)
  assert.equal(g.year(),3)
  g.key(1)
  choose(292)
  if(!sent){
    assert.match(panel(0,[360]),/A MINERAL CHIME OR SOMETHING LISTENING/)
    refuse(361)
    continue
  }
  const pair=panel(2,[361])
  assert.match(pair,/TWO TONES\. HIGH TIDE\. A DELAYED ECHO\?/)
  assert.doesNotMatch(pair,/THREE TONES|PRIVATE FEED/)
  refuse(362)
  choose(361)
  const triple=panel(3,[362])
  assert.match(triple,/THREE TONES\. A NEW SIGN MARKS LOW TIDE\./)
  assert.deepEqual([4,8,12,16,20].map(o=>word(5632+o)),[2,2,4,4,0])
  cold()
  g.key(1)
  choose(292)
  assert.equal(panel(3,[362]),triple)
  refuse(361)
}
console.log('PASS Pell cold returns with and without a reference, mineral prediction, two high tones and three low tones before consent')

// A controlled contact at 250 m. A real pulse spends the same charge on
// hit and miss, but only a hit should lower the target drive reading.
for(const touch of [0,1]) for(const [charge,lateral,result] of [
  [159,0,'RECHARGE'],[160,0,'HIT'],[160,120,'MISS']
]) {
  g=fresh()
  g.boot(0)
  g.scene.value=56
  g.hd.value=1
  g.touchUI.value=touch
  const p=7103648
  put(7103584,64) // Pulse emitter.
  put(p,1)
  put(p+12,charge)
  put(p+20,100)
  put(p+24,100)
  mem().setFloat64(p+104,250,true)
  mem().setFloat64(p+112,lateral,true)
  g.frame(199)
  assert.ok(Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i)).includes(1031))
  g.touch_action(56,1031)
  const record=()=>new Uint8Array(g.memory.buffer,p,128).slice()
  const before=record()
  g.frame(200)
  assert.deepEqual(record(),before)
  assert.ok(labels().split(' ').includes(result),labels())
  assert.equal(word(p+12),charge===159?159:0)
  assert.equal(word(p+24),result==='HIT'?90:100)
}
console.log('PASS contact glass, pulse charge threshold, hit and miss in keyboard and touch views')
