// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Actual permitted release, excursion and capture. Do not initialize a pose
// or a flight stage from this test. All flight files come from the game.
import assert from 'node:assert/strict'
import {settleAtOrigin} from './berth-turn.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
import {datedSurface} from './dated-surface.mjs'
import {inbound,outbound} from './lunar-handoff.mjs'
const phase=globalThis[Symbol.for('sunwake.timing')]?.phase??((label,task)=>task())
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const saved=g=>Buffer.from(snapshot(g))
// Borrow only a live view. A cold start swaps the instance and a memory
// growth can replace its backing buffer. Snapshots above still own their bytes.
let owner,view
function memory(g){
  const buffer=g.memory.buffer
  if(owner!==g||view.buffer!==buffer){
    view=Buffer.from(buffer)
    owner=g
  }
  return view
}
const u=(g,i)=>memory(g).readUInt32LE(i)
const reserve=g=>memory(g).readDoubleLE(7102400)
const stage=g=>u(g,7102424)
const flight=g=>u(g,7102428)
const now=g=>Number(g.timeline_now())
const pose=g=>memory(g).subarray(7102304,7102352)
const hash=b=>createHash('sha256').update(b).digest('hex')
const equal=(g,b,label)=>assert.equal(hash(saved(g)),hash(b),label)
function cold(bytes){
  const g=fresh()
  continueSave(g,bytes)
  equal(g,bytes,'Continue changed the flight')
  return g
}
function choices(g){
  g.frame(0)
  return actionIds(g)
}
function act(g,...ids){
  for(const id of ids){
    const hits=choices(g)
    assert.ok(hits.includes(id),'missing '+id+' from '+hits+' at '+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function once(g,ticks){
  for(let i=0;i<ticks;i++)g.update(0)
}
function start(damaged){
  const g=cold(readFileSync('build/'+(damaged?'air-port-3':'land-berth')+'.sav'))
  if(damaged)act(g,1120,1121,1121,1124,1126)
  else act(g,15,53,84)
  g.key(7)
  if(damaged)settleAtOrigin(g,2,4551)
  else once(g,4109)
  assert.equal(g.sync_ready(),1)
  g.request()
  g.suspend()
  g.request()
  g.storage(1)
  act(g,1210,1212)
  assert.equal(g.request(),6)
  const before=saved(g).length
  assert.equal(g.timeline_prepare(456n),before+36)
  g.timeline_commit(456n)
  assert.equal(now(g),0)
  assert.equal(saved(g).readUInt32LE(),damaged?4680:8660)
  return saved(g)
}
const folder=process.env.SYSTEM_SAVES||(process.argv.includes('--fixtures')&&'build/system-views')
function saveControl(label,g){
  if(folder){
    mkdirSync(folder,{recursive:true})
    writeFileSync(folder+'/'+label+'.sav',saved(g))
  }
}

// From the Cape leak orbit the far pin is behind the limb at the 5400-tick
// sample and visible at 6000. The forecast clock expires during the coast
// or on the first descent step. Only the original trial runs out of fuel.
function farPinClock(held){
  for(const left of [null,5999,6000]){
    const sample=cold(held)
    if(left!==null)memory(sample).writeUInt32LE(0xffffffff-left,7102428)
    const input=saved(sample),c=cold(input)
    c.hd.value=1
    act(c,937,1200)
    for(let i=0;i<4;i++)c.key(27)
    c.pointer(90,170,1)
    c.pointer(90,170,2)
    const ids=choices(c),runs=textRuns(c)
    assert.ok(!ids.includes(1201)&&ids.includes(1202)&&ids.includes(1203))
    const cue=left===null?'NOT ENOUGH FUEL FOR AUTO LAND':'FORECAST LIMIT / DESCENT UNKNOWN'
    assert.ok(runs.includes(cue),`F${flight(c)} expected ${cue}, got ${runs.join(' ')}`)
    equal(c,input,'far pin preview changed the held orbit')
    c.touch_action(48,1201)
    assert.equal(c.scene.value,48)
    equal(c,input,'refused far pin changed the held orbit')
  }
}

// FL06Q. Branch at the last Haven correction without touching the parent
// flight. A permitted manual coast still has relative motion at the socket.
function finalReadings(last){
  const before=cold(last)
  assert.equal(now(before),677656)
  for(const manual of [true,false]){
    const ship=cold(last)
    if(manual)act(ship,934)
    ship.update(0)
    const b=saved(ship),restored=cold(b)
    assert.equal(now(restored),677657)
    assert.equal(stage(restored),13)
    for(const touch of [0,1]){
      restored.touchUI.value=touch
      restored.hd.value=1
      const ids=choices(restored),runs=textRuns(restored)
      const value=label=>runs[runs.indexOf(label)+1]
      assert.equal(value('RANGE M'),manual?'0.000025':'0.000000')
      assert.equal(value('REL M/S'),manual?'0.003047':'0.000000')
      if(manual)assert.equal(value('OPENING M/S'),'0.003047')
      assert.equal(ids.includes(1215),!manual)
      if(manual)restored.touch_action(49,1215)
      equal(restored,b,'reading or stale latch changed the held ship')
    }
  }
}

const haven=start(false),mill=start(true)
saveControl('initial',cold(mill))
const routes=[
  {name:'Coast',origin:haven,pin:931,port:1217,entry:289212,land:292580,hold:295560,arrival:600948},
  {name:'Cape',origin:haven,pin:932,port:1216,entry:287196,land:291353,hold:294333,arrival:551337},
  {name:'Free pin',origin:haven,pin:1200,port:1217,entry:289212,land:292571,hold:295551,arrival:600938},
  {name:'Cape leak',origin:mill,pin:932,port:1217,entry:394601,land:398758,hold:401738,arrival:666857}
]
function fly(plan,fast){
  const {name,origin,pin,port,entry,land,hold,arrival}=plan
  const damaged=origin===mill
  let g=cold(origin),batches=0
  const delay=damaged?72000:0
  const main=[u(g,100),u(g,140)]
  const trace=[]
  function mark(label){
    const b=saved(g)
    const e=now(g)
    assert.equal(e,delay+flight(g),label)
    assert.deepEqual([u(g,100),u(g,140)],main,label)
    if(damaged&&flight(g)>=3600){
      assert.deepEqual([g.life_seconds(),g.life_fault()],[0,4],label)
    }
    const restore=cold(b)
    trace.push([label,e,hash(b)])
    if(fast)g=restore
  }
  act(g,99) // Opening the charter for the first time initializes its record.
  const charter=saved(g)
  act(g,101,930)
  if(damaged)act(g,1182,1182)
  equal(g,charter,'preview committed a departure')
  act(g,pin)
  if(pin===1200){
    // A real chart pixel, outside the 16 m Coast beacon radius.
    g.pointer(155,169,1)
    g.pointer(155,169,2)
    act(g,1201)
  }
  assert.equal(stage(g),10)
  assert.equal(reserve(g),800)
  mark('departure')
  // Carry actual orders over cold starts, including partial burns. Deliberate
  // rate changes apply to the coast only. Ignitions must interrupt a batch.
  function transfer(end){
    // Reuse the post-update clock until a checkpoint can replace the pilot.
    let last=0,before=now(g)
    while(before<end){
      const s=stage(g)
      const burn=memory(g)[5451347]&&u(g,5451256)===flight(g)
      if(fast&&s===11&&!burn&&before>=last){
        if(choices(g).includes(1180)){
          act(g,1180,1180,1180,1180)
          last=end
        }else last=before+120
      }
      const dv=reserve(g),n=memory(g)[5451347]
      g.update(0)
      const after=now(g),delta=after-before
      const valid=delta>=1&&delta<=(s===11&&!burn&&fast?128:1)
      assert.ok(valid,valid?undefined:name+' time '+before+' +'+delta)
      assert.ok(reserve(g)<=dv,'free propellant')
      if(delta>1)batches++
      if(fast&&delta<128&&delta>1)last=after
      before=after
      const orders=memory(g)[5451347]
      if(stage(g)!==s||n!==orders||(!burn&&orders&&u(g,5451256)===flight(g))){
        mark('boundary')
        before=now(g)
        last=before
      }
    }
    assert.equal(now(g),end)
  }
  // Branch only at already reached 1× states. Keep the 128× replay
  // independent and compare its full trace with the original flight.
  const dated=!fast&&(damaged||pin===1200)
  if(dated)transfer(entry-1)
  const check=dated?inbound(g):null
  transfer(entry)
  assert.equal(stage(g),1)
  if(dated){
    check(g)
    datedSurface(g,cold,act,once,damaged)
  }
  if(!fast&&!damaged&&pin===932)saveControl('cape-entry',g)
  const dv=reserve(g)
  once(g,land-entry-1)
  assert.equal(stage(g),1)
  mark('last descent')
  g.update(0)
  assert.equal(stage(g),3)
  assert.ok(reserve(g)<dv)
  if(pin===1200){
    const xyz=new Float64Array(g.memory.buffer,7102304,9)
    assert.ok(Math.hypot(xyz[0]-56,xyz[1]-56)>16)
    assert.ok(Math.hypot(xyz[0]-xyz[6],xyz[1]-xyz[7],xyz[2]-xyz[8])<1)
    assert.ok(choices(g).includes(1205),'expected an unserviced survey site')
  }
  mark('contact')
  act(g,936)
  assert.equal(stage(g),2)
  once(g,hold-land-1)
  mark('last climb')
  const last=Buffer.from(pose(g))
  g.update(0)
  assert.ok(!pose(g).equals(last))
  assert.equal(stage(g),4)
  mark('orbit')
  if(damaged)saveControl('hold',g)
  const held=saved(g),remaining=reserve(g)
  if(damaged&&!fast)farPinClock(held)
  act(g,1181)
  assert.deepEqual(choices(g),[1218,1216,1217])
  equal(g,held,'opening the station picker cannot end the flight')
  const recovered=cold(saved(g))
  assert.equal(stage(recovered),4)
  assert.equal(now(recovered),hold)
  assert.equal(reserve(recovered),remaining)
  if(damaged)assert.deepEqual([recovered.life_seconds(),recovered.life_fault(),u(recovered,7103592)],[0,4,1])
  if(process.argv.includes('--require-no-instant-return')){
    recovered.touch_action(49,1215)
    equal(recovered,held,'stale latch in orbit')
    act(recovered,937)
    equal(recovered,held,'survey view reconnected a berth')
    cold(saved(recovered))
  }
  g.update(0)
  equal(g,held,'picker advanced flight or served the ship')
  act(g,1218)
  equal(g,held,'cancelled station selection')
  g=cold(held)
  act(g,1181,port)
  assert.equal(stage(g),11)
  assert.equal(reserve(g),remaining)
  assert.equal(memory(g)[5451344],port===1217?3:1)
  if(dated)outbound(g,recovered)
  mark('station selected')
  const hand=cold(saved(g))
  act(hand,936)
  assert.equal(memory(hand)[5451347],0)
  assert.deepEqual(pose(hand),pose(g))
  assert.equal(reserve(hand),remaining)
  if(!fast){
    const planned=cold(saved(hand))
    act(planned,934)
    assert.equal(now(planned),hold)
    assert.deepEqual(pose(planned),pose(hand))
    assert.equal(reserve(planned),remaining)
    assert.equal(memory(planned)[5451345],2,'guidance failed to resume')
    assert.ok(memory(planned)[5451347]>0)
    cold(saved(planned))
  }
  const manual=cold(saved(hand))
  manual.update(128)
  assert.equal(now(manual),hold+1)
  assert.ok(!pose(manual).equals(pose(hand)))
  transfer(arrival)
  assert.equal(stage(g),12)
  mark('approach')
  if(!fast){
    const no=cold(saved(g))
    once(no,10800)
    const before=saved(no)
    assert.equal(stage(no),12)
    assert.ok(!choices(no).includes(1215))
    no.touch_action(49,1215)
    equal(no,before,'capture without permission')
    cold(before)
  }
  once(g,6999)
  if(damaged)saveControl('call',g)
  act(g,1214)
  once(g,89)
  mark('pending')
  g.update(0)
  mark('reply')
  if(!fast){
    // Retarget twice in manual mode without spending a tick. The old
    // grant must not survive, even when we point back to the same port.
    const manual=cold(saved(g))
    const inertial=Buffer.from(pose(g))
    act(manual,936,1213,port===1217?1216:1217)
    assert.equal(stage(manual),11)
    assert.equal(memory(manual)[5451344],port===1217?1:3)
    const diverted=cold(saved(manual))
    act(diverted,1213,port)
    assert.deepEqual(pose(diverted),inertial)
    assert.equal(now(diverted),now(g))
    const back=cold(saved(diverted))
    back.update(0)
    assert.equal(stage(back),12)
    assert.ok(choices(back).includes(1214),'diversion retained the old grant')
    assert.ok(!choices(back).includes(1215))
  }
  once(g,10139-7089)
  assert.equal(stage(g),12)
  mark('speed mismatch')
  g.update(0)
  assert.equal(stage(g),13)
  assert.ok(!choices(g).includes(1215))
  mark('matching')
  once(g,659)
  if(damaged&&!fast)finalReadings(saved(g))
  g.update(0)
  mark('ready')
  if(damaged)saveControl('match',g)
  const e=now(g),dvLeft=reserve(g)
  assert.equal(e,arrival+10800)
  assert.ok(dvLeft>0&&dvLeft<remaining)
  // Restoring shore air must never hide a free hull repair, even across ports.
  const repairs=u(g,7103836)
  if(damaged)assert.equal(u(g,7103592),1)
  act(g,1215)
  assert.equal(stage(g),0)
  assert.equal(g.scene.value,1)
  assert.equal(u(g,44),port===1217?0:2)
  assert.equal(now(g),e)
  if(damaged)assert.deepEqual([g.life_seconds(),g.life_fault(),u(g,7103592),u(g,7103836)],[60,0,1,repairs])
  const receipt=saved(g)
  g.touch_action(49,1215)
  equal(g,receipt,'duplicate receipt')
  g=cold(receipt)
  assert.equal(now(g),e)
  assert.equal(g.sync_ready(),0)
  if(damaged){
    assert.deepEqual([u(g,7103592),u(g,7103836)],[1,repairs])
    act(g,1120)
    g.update(0)
    assert.equal(u(g,7103592),1)
    assert.equal(u(g,7103836),repairs)
    assert.equal(g.life_fault(),2,'the existing leak must consume air after departure')
    assert.equal(now(g),e+1)
  }
  if(fast)assert.ok(batches>0)
  console.log('PASS',name,{fast,batches,e,dvLeft,receipt:hash(receipt)})
  return [...trace,['capture',e,hash(receipt)]]
}
for(const plan of routes){
  const normal=phase('system-route '+plan.name+' 1x',()=>fly(plan,false))
  const fast=phase('system-route '+plan.name+' fast',()=>fly(plan,true))
  assert.deepEqual(normal,fast)
}

// A free pin on the far hemisphere cannot arm an immediate burn. Use
// the actual drift from Haven, including the moving giant's tide. Both
// the selected point and the orbital wait must survive a cold restart.
function farPin(){
  const g=cold(haven)
  act(g,99,101,930,1200)
  const chart=saved(g)
  for(let i=0;i<4;i++)g.key(27)
  for(const x of [154,90]){
    g.pointer(x,170,1)
    g.pointer(x,170,2)
    assert.equal(choices(g).includes(1201),x===90,'water vs dry pin')
    equal(g,chart,'a map selection spent time or fuel')
  }
  act(g,1201)
  assert.equal(stage(g),10)
  const pin=ship=>memory(ship).subarray(7102352,7102376)
  const point=Buffer.from(pin(g))
  assert.ok(point.readDoubleLE(16)<-9800)
  once(g,289211)
  assert.equal(stage(g),11)
  const before=saved(g)
  // Taking over one tick before entry must produce the same physical
  // handoff without either an automatic ignition or a transmission.
  const hand=cold(before)
  act(hand,934)
  hand.update(0)
  assert.deepEqual([stage(hand),hand.pass_left(),hand.tower_permit()],[1,0,0])
  const ship=cold(before)
  ship.update(0)
  g.update(0)
  equal(ship,saved(g),'the restored pin differed from the chart selection')
  assert.deepEqual(pin(ship),point)
  assert.deepEqual(pose(ship),pose(hand))
  assert.equal(reserve(ship),reserve(hand))
  assert.deepEqual([stage(ship),now(ship),ship.pass_left(),ship.tower_wait()],[1,289212,17400,90])
  assert.equal(ship.tower_target(),3)
  const coast=saved(ship)
  const cut=cold(coast)
  act(cut,934)
  assert.equal(cut.pass_left(),0)
  once(cut,18000)
  assert.ok(Math.hypot(...new Float64Array(cut.memory.buffer,7102304,3))<11900)
  assert.ok(!choices(cut).includes(1180),'the next chart sample must fail the orbit check')
  // The preceding ten-second sample is still a valid starting point.
  // Request the same clearance explicitly and light the drive at 1×.
  act(hand,1131,1134)
  once(hand,17400)
  act(hand,934)
  once(hand,4698)
  assert.equal(stage(hand),3)
  const parked=saved(hand)
  for(const fast of [false,true]){
    let c=cold(coast)
    once(c,89)
    assert.equal(c.tower_wait(),1)
    c=cold(saved(c))
    c.update(0)
    assert.deepEqual([c.tower_wait(),c.tower_permit()],[0,3])
    if(fast)act(c,1180,1180,1180,1180)
    else once(c,17309)
    if(!fast){
      assert.equal(c.pass_left(),1)
      c=cold(saved(c))
    }
    for(let i=0;c.pass_left()&&i<200;i++)c.update(0)
    assert.deepEqual([now(c),c.pass_left(),u(c,7102416)],[306612,0,1])
    assert.equal(reserve(c),reserve(ship))
    c=cold(saved(c))
    once(c,4697)
    assert.equal(stage(c),1)
    c.update(0)
    assert.deepEqual([now(c),stage(c),c.wx_time(),c.tower_strikes()],[311310,3,31970,0])
    equal(c,parked,'landing differed from the explicitly timed approach')
    assert.deepEqual(pin(c),point)
    const error=Math.hypot(...[0,8,16].map(i=>pose(c).readDoubleLE(i)-point.readDoubleLE(i)))
    assert.ok(Math.abs(error-0.06438006998123427)<1e-8,'v47 explicit approach error in metres')
    assert.ok(Math.abs(reserve(c)-419.13074606020314)<1e-8)
  }
  const up=cold(parked)
  up.hd.value=1
  choices(up)
  assert.ok(textRuns(up).includes('WILDERNESS / LIFT TO ORBIT'))
  assert.ok(textRuns(up).includes('AUTO LIFT / FUEL OK'))
  act(up,936)
  once(up,2980)
  assert.deepEqual([now(up),stage(up)],[314290,4])
  assert.ok(Math.abs(reserve(up)-178.94308622195987)<1e-8)
  choices(up)
  assert.match(textRuns(up).join(' '),/ORBIT HELD +\/ +CHECK RETURN ROUTE/)
  // A viable ascent does not promise a station transfer. Neither
  // destination admits a fit at this exact point in time.
  const hold=saved(up)
  for(const port of [1216,1217]){
    const c=cold(hold)
    c.hd.value=1
    act(c,1181,port)
    assert.deepEqual(choices(c),[1218,1216,1217])
    assert.ok(textRuns(c).includes('NO SAFE FIT / COURSE KEPT'))
    act(c,1218)
    equal(c,hold,'declined station flight spent reserve or lost the pin')
  }
  // The actual remaining reserve cannot pay for the centre pin.
  // Separately saturate only the flight clock on a copy. A forecast that
  // cannot advance even one tick must not report a measured fuel deficit.
  for(const capped of [false,true]){
    const sample=cold(hold)
    if(capped)memory(sample).writeUInt32LE(0xffffffff,7102428)
    const input=saved(sample),c=cold(input)
    c.hd.value=1
    c.touchUI.value=Number(capped)
    act(c,937,1200)
    if(capped){
      // A point on this side of the moon permits an immediate trial.
      for(let i=0;i<4;i++)c.key(27)
      c.pointer(90,170,1)
      c.pointer(90,170,2)
    }
    const ids=choices(c)
    assert.ok(!ids.includes(1201)&&ids.includes(1202)&&ids.includes(1203))
    assert.ok(textRuns(c).includes(capped?'FORECAST LIMIT / DESCENT UNKNOWN':'NOT ENOUGH FUEL FOR AUTO LAND'))
    c.touch_action(c.scene.value,1201)
    equal(c,input,'a refused chart action changed the orbit')
  }
  console.log('PASS tracked far pin, real tide, pre-ignition coast limit, 1× and 128×, cold takeover and ascent')
}
phase('system-route far pin',farPin)
