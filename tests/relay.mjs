// The original tide chart stays under the player's original agreement.
// Vell's new letters have their own permission and commissioning date.
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {actionIds,textRuns} from './game-io.mjs'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p => new DataView(g.memory.buffer).getUint32(p,true)
const put = (p,v) => new DataView(g.memory.buffer).setUint32(p,v,true)
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const load = bytes => {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
const reload = (s=save()) => {
  g=fresh()
  assert.equal(load(s),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),s)
}
const panel = () => {
  const scene = g.scene.value, before = save()
  for (const t of [10,11]) {
    g.scene.value = 34
    try { g.frame(t) } finally { g.scene.value = scene }
    assert.deepEqual(save(),before,'drawing relay panel at '+t)
  }
  const slots = new Uint32Array(g.memory.buffer,10016,g.actionCount.value*5)
  return Array.from({length:g.actionCount.value},(_,i)=>slots[i*5])
}
const act = id => {
  panel()
  g.relay_act(id)
  panel()
}
const advance = years => {
  panel()
  g.advance(years)
  panel()
}
const refuse = id => {
  const state=save()
  act(id)
  assert.deepEqual(save(),state,'unexpected change on '+id)
}
const key = k => {g.frame(1000); g.key(k)}
const enter = (index=0) => {
  while(index-->0) key(4)
  key(1)
}
const tick = n => {while(n-->0) g.update(0)}
const fly = dest => {
  key(7)
  for(let i=0;i<8000 && word(44)!==dest;i++) tick(1)
  assert.equal(word(44),dest)
}
const pilot = origin => {
  g = fresh()
  g.boot(0)
  enter()
  enter(origin)
  enter()
  enter()
  fly(2)
  enter()
  tick(180)
  refuse(550)
  refuse(551)
  enter()
  enter() // Select Echo.
  enter(1) // Explicit undock.
  fly(0)
  enter()
  enter()
  for(let i=0;i<17;i++) g.key(6)
  enter()
  assert.equal(word(2608),1)
  if(origin) enter(1) // repair before the live exchange
  enter()
  enter()
  assert.equal(word(2608),3)
  enter()
  enter()
  fly(2)
  enter()
  enter(origin)
  enter()
  tick(420)
  enter()
  enter() // Select Meridian.
  enter(1) // Explicit undock.
  fly(2)
  enter()
  enter()
  for(let i=0;i<22;i++) g.key(6)
  enter()
  enter(origin?0:1)
  assert.equal(word(2648),2+origin)
  refuse(551)
  enter()
  tick(420)
  assert.equal(word(2640),24)
  key(19)
  // Use the chart button regardless of how many other services are present.
  g.frame(1000)
  for(let p=10000;p<10320;p+=20) {
    if(word(p+16)!==108) continue
    const xy=[word(p)+4,word(p+4)+4]
    g.pointer(...xy,1)
    g.pointer(...xy,2)
    break
  }
  assert.equal(g.scene.value,23)
  assert.equal(word(2612),origin?1:3)
  if(!origin) {
    refuse(551)
    act(550)
    assert.equal(word(2612),1)
  }
  refuse(550)
  assert.equal(word(60),5)
  assert.equal(word(2668),origin)
  reload()
}
// Round 013: the generated repair offer is visible in the actual port UI.
// Let the school's scheduled tender supersede it, then test old inputs and
// fly a new, independent freight contract instead of only calling relay_act.
function staleOffer(sampled,origin){
  const show=()=>{
    g.hd.value=1
    g.touchUI.value=origin
    const before=save()
    g.frame(1000)
    assert.deepEqual(save(),before)
    return textRuns(g).join(' ')
  }
  const choose=id=>{
    show()
    const slots=actionIds(g),index=slots.indexOf(id)
    assert.ok(index>=0,'unavailable '+id+' in '+g.scene.value)
    if(origin)g.site_touch(g.scene.value,id,g.site_epoch.value)
    else{
      for(let n=0;n<slots.length && g.actionFocus.value!==index;n++)g.key(4)
      assert.equal(g.actionFocus.value,index)
      g.key(1)
    }
  }
  const openRelay=()=>{
    assert.equal(g.scene.value,1)
    key(19)
    for(const id of [108,294,611])choose(id)
    assert.equal(g.scene.value,34)
  }
  const fault=()=>word(4292),tides=()=>[4288,4292,4296,4300,4304].map(word)
  const ledger=()=>[g.funds(),word(52),word(60),word(2664),word(2700),word(2704),word(2708)]
  reload(sampled)
  const correct=553+(fault()&1),due=word(4288)+4,money=ledger()
  openRelay()
  assert.ok(word(4296)>word(4288),'actual log from the freight passage')
  while(g.year()<due-1)choose(552)
  const offer=show()
  assert.match(offer,/SCHOOL TENDER ARRIVES IN YEAR 5/)
  assert.match(offer,fault()&1?/LOG.*CELL AT ZERO/:/LOG.*RADIO LOOP OPEN/)
  assert.ok(actionIds(g).includes(correct))
  const epoch=g.site_epoch.value
  choose(552) // ordinary visible WAIT ONE YEAR, not an edited charter clock
  assert.equal(g.year(),due)
  assert.equal(word(4300),0)
  assert.equal(word(4304),due)
  assert.deepEqual(ledger(),money)
  const expired=save(),retired=tides()
  const stale=()=>{
    g.site_touch(34,correct,epoch) // delayed release from the old presentation
    g.touch_action(34,correct) // old action ID, not a fresh offer
    assert.deepEqual(save(),expired,'an obsolete repair cannot spend or record a fix')
  }
  stale()
  const withdrawn=()=>{
    const result=show()
    assert.match(result,/THE SCHOOL TENDER RESTORED THE LINK IN YEAR 5/)
    assert.doesNotMatch(result,/REWIRE.*1 CR|SEND CELL.*1 CR/)
    assert.ok(!actionIds(g).includes(553) && !actionIds(g).includes(554))
    stale()
  }
  withdrawn()
  reload(expired)
  stale() // also reject the old scene after a cold import and Continue
  openRelay()
  withdrawn()
  // The domain guard is required as well as removing the old hit target.
  g.relay_act(correct)
  assert.deepEqual(save(),expired)

  // Return from the expired panel to Haven, then fly to Kestrel and take a
  // completely new paid cargo. Cold-reload that live flight before arrival.
  for(const id of [100,100,100,100])choose(id)
  assert.equal(g.scene.value,1)
  assert.equal(word(44),0)
  key(1)
  choose(60)
  choose(84)
  fly(2)
  assert.equal(g.funds(),money[0])
  key(1)
  assert.match(show(),/FREIGHT TO HAVEN.*\+3 CR/)
  choose(53)
  choose(84)
  assert.deepEqual([word(52),word(2664),g.funds(),word(2700)],[0,1,money[0],money[4]])
  assert.match(show(),/CARGO 1/)
  const laden=save()
  g.site_touch(34,correct,epoch)
  g.touch_action(34,correct)
  assert.deepEqual(save(),laden)
  reload(laden)
  key(2)
  assert.match(show(),/RESCUE TUG.*RETURN TO LAUNCH/)
  choose(82)
  assert.equal(g.scene.value,15)
  assert.match(show(),/YOUR CARGO AND DISCOVERIES STAY ABOARD/)
  assert.ok(actionIds(g).includes(83))
  choose(52) // cancel recovery, leave the laden flight intact
  if(g.scene.value===2)choose(1)
  assert.equal(g.scene.value,1)
  assert.deepEqual(save(),laden)
  fly(0)
  assert.deepEqual([word(52),word(2664),g.funds(),word(2700)],[0,0,money[0]+3,money[4]+1])
  assert.ok(word(2704)>money[5])
  assert.equal(word(2708),money[6])
  assert.deepEqual(tides(),retired)
  reload()
  tick(120)
  assert.deepEqual([g.funds(),word(2700)],[money[0]+3,money[4]+1])
  console.log('PASS expired relay, founder',origin,'year',due,'no charge, recovery available, freight +3 CR once')
  reload(sampled) // retain the original independent repair and validation cases
}

// The relay, Rill and rail are three independent instruments on the
// same flight. Use a returning pilot who can actually commission all three.
function movingPass() {
  const choose=id=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'Missing '+id+' in '+actionIds(g))
    g.touch_action(g.scene.value,id)
  }
  for(const id of [15,53,84])choose(id)
  fly(0)
  g.request()
  g.suspend()
  assert.equal(g.request(),1)
  g.storage(1)
  choose(1210)
  choose(1212)
  assert.equal(g.request(),6)
  assert.equal(g.timeline_prepare(456n),5480)
  g.timeline_commit(456n)
  reload()
  tick(50000)
  assert.equal(g.timeline_now(),50000n)
  act(551)
  advance(2)
  g.hd.value=1
  panel()
  assert.match(textRuns(g).join(' '),/AUTO READ WITHIN 400 M OF MIDPOINT/)
  for(const id of [99,108,619,620,751,755,100,622,810])choose(id)
  reload()
  const records=()=>[word(4296),word(7101540),word(7101044)]
  assert.deepEqual(records(),[0,0,1])
  for(const id of [15,60,84])choose(id)
  key(7)
  const metric=p=>new DataView(g.memory.buffer).getFloat64(p,true)
  const thresholds=[400,200,30]
  const expected=[0,0,1]
  let count=0
  for(let i=0;i<8000 && word(44)!==2;i++){
    tick(1)
    if(count===3)continue
    const x=metric(64)-g.lane_span()/2
    const distance=count===1?Math.hypot(x,metric(72),metric(148)):Math.abs(Math.floor(x))
    if(distance<=thresholds[count]){
      assert.ok(metric(64)>3200,'beyond the old relay window')
      expected[count]=[2,3,2][count]
      count++
    }
    assert.deepEqual(records(),expected,'at E'+g.timeline_now())
  }
  assert.deepEqual([word(44),count,word(7101048)],[2,3,3])
  reload()
  assert.deepEqual(records(),[2,3,2])
  console.log('PASS moving relay, Rill and rail survey with three different apertures')
}

const codes = Array.from({length:12},(_,i)=>i).filter(i=>g.relay_candidate(i))
assert.deepEqual(codes,[0,3,4,7,8])
for(const origin of [0,1]) {
  pilot(origin)
  const cash=g.funds()
  const unpaid=save()
  if(!origin){movingPass();reload(unpaid)}
  // Isolate catalog dispatch from the validator. A full-range sample ID
  // is a component input, not a claim that the campaign can reach that tick.
  for(const sample of [0,1,2,3,4,0xfffffffb,0xfffffffc,0xfffffffd,0xfffffffe,0xffffffff]){
    put(2628,sample)
    g.relay_act(551)
    assert.equal(word(4292),codes[sample%5])
    assert.equal(g.funds(),cash-1)
    reload(unpaid)
  }
  assert.ok(panel().includes(551))
  put(3208,word(3208)-cash)
  assert.equal(g.funds(),0)
  assert.ok(!panel().includes(551))
  refuse(551)
  reload(unpaid)
  advance(9)
  assert.equal(word(4288),0)
  assert.equal(word(4304),0)
  assert.equal(word(2668),origin)
  reload(unpaid)
  act(551)
  assert.equal(g.funds(),cash-1)
  assert.equal(word(4288),1)
  assert.equal(word(4304),0)
  // Test each first-receipt bound before a sighting or repair could reject it.
  for(const [year,first,allowed] of [[994,995,1],[995,996,0],[0,2,0]]) {
    put(4288,first)
    assert.equal(g.relay_valid(4288,year),allowed)
  }
  put(4288,1)
  const fault=codes[word(2628)%5]
  assert.equal(word(4292),fault)
  refuse(551)
  reload()
  act(552)
  assert.equal(word(4304),1)
  advance(1)
  assert.equal(word(4304),1)
  refuse(553)
  refuse(554)
  assert.equal(word(4296),0)
  g.hd.value=1
  panel()
  assert.match(textRuns(g).join(' '),/AUTO READ AT 2400 TO 3200 M/)
  reload()
  enter()
  enter(1) // Select freight home.
  enter(1) // Undock and sample the repeater en route.
  fly(0)
  assert.equal(g.funds(),cash+2)
  assert.equal(word(4296),2)
  const sampled=save()
  staleOffer(sampled,origin)
  g.relay_draw(0)
  g.relay_draw(9000)
  assert.deepEqual(save(),sampled)
  const action=553+(fault&1)
  advance(3)
  refuse(action)
  assert.equal(word(4300),0)
  assert.equal(word(4304),5)
  reload(sampled)
  refuse(554-(fault&1))
  assert.equal(word(4292),fault)
  act(action)
  assert.equal(g.funds(),cash+1)
  assert.equal(word(4300),2)
  assert.equal(word(4304),2)
  advance(4)
  assert.equal(word(4304),6)
  reload()
  refuse(action)
  assert.equal(word(2668),origin)
  // Recompute the file checksum to exercise domain validation on import.
  const valid=save()
  for(const [offset,bad] of [[0,0],[0,996],[0,g.year()+2],[4,(fault+4)%12],[8,1],[12,5],[16,5],[124,1]]) {
    const data=valid.slice()
    const view=new DataView(data.buffer)
    view.setUint32(data.length-4100+192+offset,bad,true)
    reseal(data)
    assert.equal(load(data),0,'invalid record at '+offset)
    assert.deepEqual(save(),valid)
  }
  // Vary the original exposure tick in a fixture to cover every binding.
  for(const [rank,code] of codes.entries()) {
    reload(unpaid)
    put(2628,10000+rank)
    act(551)
    assert.equal(word(4292),code)
    advance(2)
    put(44,3)
    const sample = x => {
      new DataView(g.memory.buffer).setFloat64(64,x,true)
      g.relay_tick()
    }
    sample(2399)
    put(4096,1)
    sample(2400)
    assert.equal(word(4296),0)
    put(4096,0)
    sample(2400)
    put(44,2)
    refuse(554-(code&1))
    act(553+(code&1))
    assert.equal(word(4300),2)
    assert.equal(g.relay_valid(4288,2),1)
  }
}
console.log('PASS both research returns, funded tide letters, 5 of 12 incidents, freight log, early or independent fix, save rejection')
