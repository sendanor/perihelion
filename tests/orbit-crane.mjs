// Two real berths, four round trips from a new pilot. Edits are confined
// to the rejection probes. The reference build flies without a crane.
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {excursionOffset,reseal,resealFlight6} from './save-envelope.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const old=process.argv.includes('--control')
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(7103968)
const save=()=>snapshot(g)
const ticks=n=>{while(n-->0)g.update(0)}
const vector=id=>[0,1,2,3].map(a=>g.nav_component(id,a))
const slot=id=>4056+12*id
const record=id=>[0,4,8].map(n=>word(7100000+slot(id)+n))
function cold(bytes=save()){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(save(),new Uint8Array(bytes))
}
function frame(){
  const before=save()
  g.hd.value=1
  g.frame(0)
  assert.deepEqual(save(),before)
  return actionIds(g)
}
function transcript(){
  frame()
  return textRuns(g).join(' ')
}
function act(...ids){
  for(const id of ids){
    const choices=frame()
    assert.ok(choices.includes(id),id+' missing at '+word(0)+' from '+choices+' / '+textRuns(g).join(' '))
    g.touch_action(g.scene.value,id)
  }
}
function blocked(...ids){
  const before=save(),actions=frame()
  for(const id of ids.length?ids:[1231,1232,1233]){
    assert(!actions.includes(id),'unexpected '+id)
    g.touch_action(g.scene.value,id)
    assert.deepEqual(save(),before)
  }
}
// Reduce carried stock in a copy of a real extracted load. Leave both
// crane records intact, then make the reader validate the whole ledger.
function budget(bytes,ore){
  const copy=bytes.slice()
  new DataView(copy.buffer).setUint32(excursionOffset(copy)-4096-580+24,ore,true)
  resealFlight6(copy)
  cold(copy)
}
function reject(id,...pairs){
  const before=save(),bad=before.slice()
  const view=new DataView(bad.buffer)
  for(const [delta,value] of pairs)view.setUint32(excursionOffset(bad)+slot(id)+delta,value,true)
  reseal(bad)
  assert.equal(importSave(g,bad),0,'invalid record accepted '+pairs.flat())
  assert.deepEqual(save(),before)
}
function fly(){
  const phase=stage()
  for(let n=0;n<1200&&stage()===phase;n++){
    if(g.nav_speed.value===1)act(1104)
    ticks(1)
  }
  assert.notEqual(stage(),phase)
}
function transfer(target,approach){
  const prediction=vector(5),sun=g.nav_light()
  act(1103)
  fly()
  act(1105)
  fly()
  if(stage()===5){act(1108);fly()}
  assert.equal(stage(),6)
  assert.deepEqual(vector(target),prediction)
  blocked()
  if(target){
    fixture(approach)
    const before=save()
    // Synthetic out-of-range approach at capture. An offset injection
    // must not give access to a berth, alter inventory or spend fuel.
    new DataView(g.memory.buffer).setUint32(7103972,word(7103972)+600,true)
    const v=vector(4)
    assert(Math.hypot(v[0]-prediction[0],v[1]-prediction[1])>1.6)
    const bad=save()
    act(1109)
    assert.equal(stage(),6)
    assert.deepEqual(save(),bad)
    blocked()
    cold(before)
  }
  act(1109)
  assert.equal(stage(),7)
  assert.deepEqual(vector(4),prediction)
  assert.equal(g.nav_light(),sun)
  blocked()
  return word(0)
}
function picture(){
  act(1160)
  frame()
  const image=new Uint32Array(g.memory.buffer,65536,640*360).slice()
  act(1161)
  return image
}
function changed(before,after){
  let count=0
  for(let y=42;y<304;y++)for(let x=0;x<316;x++){
    if(before[y*640+x]!==after[y*640+x]){
      assert(x>158&&y<270,'unrelated change in left half or under instruments')
      assert.equal(after[y*640+x]>>>24,255,"transparent module face")
      count++
    }
  }
  return count
}
function trade(id,ore){
  const frozen=[word(0),word(100),word(144),g.funds(),...vector(4)]
  act(id)
  const after=save()
  g.touch_action(63,id)
  blocked(id)
  assert.deepEqual(save(),after)
  cold()
  assert.equal(g.ore(),ore)
  assert.deepEqual([word(0),word(100),word(144),g.funds(),...vector(4)],frozen)
}
function fixture(name){
  if(process.argv.includes('--fixtures'))writeFileSync('build/crane-'+name+'.sav',save())
}
for(const founder of [0,1]){
  g=fresh()
  g.boot(0)
  act(2,50+founder,15,15)
  g.key(7)
  for(let n=0;n<7500&&word(44)!==2;n++)ticks(1)
  g.key(1)
  ticks(180)
  if(!old){
    // No ore yet. A supply shortfall must not prevent a survey flight.
    const empty=save()
    act(99,101,930,1100)
    assert.match(transcript(),/NACRE .*SHIP ORE 0 CRANE 3 ORE SEND 2 ORE ORE SHORT 5/)
    assert(frame().includes(1103))
    blocked()
    cold(empty)
  }
  act(99,101,111,114,115)
  assert.equal(g.ore(),12)
  cold()
  const built=[],positions=[]
  let ore=12
  for(const second of [false,true])for(const port of [1,2]){
    const tag=65536*port+256*(founder+1),other=3-port
    const untouched=record(other)
    if(second&&port===1&&!old){
      const start=save()
      patchTrip(founder,ore)
      cold(start)
    }
    act(99,101,930,1100)
    if(port===2)act(1101)
    if(second)act(1102)
    if(frame().includes(1113))act(1113)
    if(!old){
      const quote=second?'CRANE BUILT TAKE 2 ORE':'CRANE 3 ORE SEND 2 ORE'
      const after=second?ore+2:ore-5
      const summary='SHIP ORE '+ore+' '+quote+' ORE AFTER '+after
      assert(transcript().includes(summary))
      if(second){
        assert.match(transcript(),/BAY 2 ORE/)
        blocked(1234)
        const plotted=save()
        if(port===1)act(1101)
        act(1101)
        assert.match(transcript(),/THORN/)
        act(1234)
        blocked(1234)
        assert.deepEqual(save(),plotted)
      }
      blocked()
      fixture('plan-'+(second?'take-':'build-')+founder+'-'+port)
      const plan=save()
      if(!second && port===1 && founder===0){
        // Having enough for the frame alone does not fund the pallet.
        for(const free of [3,4,5]){
          budget(plan,free)
          assert(transcript().includes(free===5?'ORE AFTER 0':'ORE SHORT '+(5-free)))
          blocked()
        }
      }
      cold(plan)
      assert(transcript().includes(summary))
      assert.equal(g.ore(),ore)
    }
    const tick=transfer(port,(second?'back-':'start-')+founder+'-'+port)
    const initial=save()
    act(1116,1117)
    blocked()
    cold()
    blocked()
    cold(initial)
    act(1114)
    blocked()
    act(1115)
    cold()
    assert.equal(word(7103992),3)
    reject(port,[0,1])
    if(!second){
      reject(port,[4,tick])
      reject(port,[8,tick])
    }
    if(!second){
      positions[port]=vector(port)
      built[port]=tick
      fixture(founder+'-'+port)
      if(!old){
        const legacy=save()
        for(const free of [0,2,3,4]){
          budget(legacy,free)
          if(free>=3)trade(1231,free-3)
          blocked()
        }
        cold(legacy)
        const bare=picture()
        assert.match(transcript(),/BUILD FOR 3 ORE/)
        reject(port,[0,tag+3],[4,tick]) // valid identity but unfunded
        trade(1231,ore-=3)
        assert.deepEqual(record(port),[tag+3,tick,0])
        const crane=picture()
        reject(port,[4,tick-1])
        reject(port,[3992-slot(port),2]) // permission alone cannot fund a build
        reject(port,[3992-slot(port),0])
        reject(port,[4,0])
        reject(port,[0,tag+4])
        reject(port,[0,tag+3+(founder?-256:256)])
        reject(port,[0,65536*other+256*(founder+1)+3])
        reject(port,[8,tick])
        trade(1232,ore-=2)
        assert.deepEqual(record(port),[tag+5,tick,tick])
        assert.match(transcript(),/SENT 2 ORE/)
        const full=picture()
        const structure=changed(bare,crane),cargo=changed(crane,full)
        assert(structure>1000&&cargo>500)
        console.log('PASS matched berth, crane and load',founder,port,tick,structure,cargo)
        reject(port,[8,0])
        reject(port,[8,tick-1])
        reject(port,[8,tick+1])
        if(process.env.LEGACY_WASM&&port===1){
          const reader=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.LEGACY_WASM))).exports
          continueSave(reader,legacy)
          assert.equal(importSave(reader,save()),0)
          assert.deepEqual(snapshot(reader),legacy)
        }
      }
    }else{
      const current=vector(port)
      assert(Math.hypot(current[0]-positions[port][0],current[1]-positions[port][1])>1)
      if(!old){
        assert.deepEqual(record(port),[tag+5,built[port],built[port]])
        assert.match(transcript(),founder?/IRIS .*CARGO CRANE/:/MARA .*CARGO CRANE/)
        fixture('return-'+founder+'-'+port)
        trade(1233,ore+=2)
        assert.match(transcript(),/TOOK 2 ORE/)
        assert.deepEqual(record(port),[tag+3,built[port],tick])
      }
      console.log('PASS return',founder,port,tick,'ore',g.ore())
    }
    blocked()
    act(1110)
    assert.doesNotMatch(transcript(),/SHIP ORE|CRANE|BAY 2 ORE|ORE AFTER/)
    act(1103)
    ticks(37)
    cold()
    if(!old)reject(port,[4056-slot(port),0]) // no receipt for the active visit
    act(1107,1111)
    blocked()
    act(1110)
    transfer(0)
    act(1114,1115)
    blocked()
    act(1111)
    cold()
    assert.deepEqual(record(other),untouched)
    assert.equal(g.ore(),ore)
  }
  assert.equal(ore,old?12:6)
  if(!old){
    // Both cranes are now empty. Check supply without a second build,
    // a route change and the separate EVA terms at unstaffed Thorn.
    const home=save()
    act(99,101,930,1100)
    const supply=/SHIP ORE 6 CRANE BUILT SEND 2 ORE ORE AFTER 4 BAY EMPTY/
    assert.match(transcript(),supply)
    const plan=save()
    budget(plan,1)
    assert.match(transcript(),/CRANE BUILT SEND 2 ORE ORE SHORT 1 BAY EMPTY/)
    budget(plan,2)
    assert.match(transcript(),/CRANE BUILT SEND 2 ORE ORE AFTER 0 BAY EMPTY/)
    cold(plan)
    act(1102,1101)
    assert.match(transcript(),supply)
    act(1101)
    assert.match(transcript(),/THORN/)
    assert.match(transcript(),/SHIP ORE 6 LOCKER 2 ORE STORE 1 ORE ORE AFTER 3 NO CREW/)
    if(frame().includes(1113)){
      blocked(1238)
      act(1113)
    }
    blocked(1234)
    fixture('empty-'+founder)
    const empty=save()
    // Isolate Vesper's empty crane by removing the other receipt. No new
    // ore or ownership is added, and the normal reader must still accept it.
    const vesperOnly=empty.slice()
    vesperOnly.fill(0,excursionOffset(empty)+slot(1),excursionOffset(empty)+slot(2))
    reseal(vesperOnly)
    cold(vesperOnly)
    act(1238)
    blocked(1238)
    assert.match(transcript(),/VESPER .*CRANE BUILT SEND 2 ORE ORE AFTER 4 BAY EMPTY/)
    budget(empty,1)
    blocked(1238)
    budget(empty,2)
    act(1238)
    assert.match(transcript(),/NACRE .*CRANE BUILT SEND 2 ORE ORE AFTER 0 BAY EMPTY/)
    cold(empty)
    act(1101)
    const manual=save()
    cold(empty)
    act(1238)
    assert.deepEqual(save(),manual)
    blocked(1238)
    assert.match(transcript(),supply)
    cold()
    // Revisit a paid crane and fill its empty bay without buying another.
    transfer(1,'refill-'+founder)
    act(1114,1115)
    trade(1232,4)
    act(1110)
    transfer(0)
    act(1114,1115,1111)
    cold()
    act(99,101,930,1100)
    if(frame().includes(1113))act(1113)
    act(1101)
    blocked(1238)
    act(1234)
    transfer(1,'reclaim-'+founder)
    act(1114,1115)
    trade(1233,6)
    console.log('PASS staffed resupply and collection',founder)
    cold(home)
  }
  // Two gantries, a surface pad and ship inventory must balance together.
  act(99,101,930,931)
  ticks(4800)
  act(938,950,957)
  cold()
  assert.equal(g.ore(),ore-2)
  if(!old)reject(1,[0,65536+256*(founder+1)+5])
}

// Cause a real Coast violation. Fly back to a stocked dock in suits,
// load one pallet and choose whether to spend it before going home.
function patchTrip(founder,ore){
  act(99,101,930,931)
  ticks(3367)
  act(1131,1136,1137)
  ticks(1)
  assert.equal(word(7103592),1)
  act(936)
  ticks(2980)
  act(1181,930,1100)
  if(founder)act(1101)
  if(frame().includes(1113))act(1113)
  const port=founder+1
  transfer(port,'damage-'+founder)
  assert.equal(g.life_fault(),4)
  blocked(1235)
  act(1114)
  blocked(1235)
  act(1115)
  blocked(1235)
  trade(1233,ore+2)
  assert.match(transcript(),/PATCH AT RETURN BURN/)
  const stock=record(port),repairs=word(7103836)
  act(1110,1103)
  if(stage()===1)fly()
  assert.equal(stage(),2)
  fixture('patch-'+founder)
  const choice=save(),fuel=word(100),spent=word(144),credits=g.funds()
  blocked(1236)
  act(1235)
  assert.match(transcript(),/REFILL AIR COST 2 ORE/)
  const cost=Number(transcript().match(/BURN FUEL (\d+)/)[1])
  act(1237)
  assert.deepEqual(save(),choice)
  act(1235)
  cold()
  blocked(1236)
  act(1105)
  cold()
  assert.equal(g.ore(),ore+2)
  assert.equal(word(7103592),1)
  assert.equal(g.life_fault(),4)
  assert.ok(fuel-word(100)>cost)
  cold(choice)
  act(1235,1236)
  assert.equal(stage(),4)
  blocked(1236)
  cold()
  blocked(1232,1233,1235,1236)
  assert.equal(word(100),fuel-cost)
  assert.equal(word(144),spent+cost)
  assert.equal(g.funds(),credits)
  assert.equal(g.ore(),ore)
  assert.equal(g.life_fault(),0)
  assert.equal(word(7103836),repairs+1)
  assert.equal(word(7103592),0)
  assert.deepEqual(record(port),stock)
  fly()
  if(stage()===5){act(1108);fly()}
  act(1109,1114,1115,1111)
  cold()
  assert.equal(word(7103836),repairs+1)
  assert.equal(g.ore(),ore)
  assert.deepEqual(record(port),stock)
  console.log('PASS pallet patch and cold return',founder,ore,cost)
}
