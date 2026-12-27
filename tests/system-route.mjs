// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Actual permitted release, excursion and capture. Do not initialize a pose
// or a flight stage from this test. All flight files come from the game.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {snapshot,continueSave,actionIds} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const saved=g=>Buffer.from(snapshot(g))
const memory=g=>Buffer.from(g.memory.buffer)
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
  once(g,damaged?117:4109)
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
  assert.equal(saved(g).readUInt32LE(),damaged?4668:8660)
  return saved(g)
}
const folder=process.env.SYSTEM_SAVES||(process.argv.includes('--fixtures')&&'build/system-views')
function saveControl(label,g){
  if(folder){
    mkdirSync(folder,{recursive:true})
    writeFileSync(folder+'/'+label+'.sav',saved(g))
  }
}
const haven=start(false),mill=start(true)
saveControl('initial',cold(mill))
const routes=[
  {name:'Coast',origin:haven,pin:931,port:1217,entry:289212,land:292580,hold:295560,arrival:600948},
  {name:'Cape',origin:haven,pin:932,port:1216,entry:287196,land:291353,hold:294333,arrival:551337},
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
  assert.equal(stage(g),10)
  assert.equal(reserve(g),800)
  mark('departure')
  // Carry actual orders over cold starts, including partial burns. Deliberate
  // rate changes apply to the coast only. Ignitions must interrupt a batch.
  function transfer(end){
    let last=0
    while(now(g)<end){
      const before=now(g),s=stage(g)
      const burn=memory(g)[5451147]&&u(g,5451056)===flight(g)
      if(fast&&s===11&&!burn&&before>=last){
        if(choices(g).includes(1180)){
          act(g,1180,1180,1180,1180)
          last=end
        }else last=before+120
      }
      const dv=reserve(g),n=memory(g)[5451147]
      g.update(0)
      const delta=now(g)-before
      assert.ok(delta>=1&&delta<=(s===11&&!burn&&fast?128:1),name+' time '+before+' +'+delta)
      assert.ok(reserve(g)<=dv,'free propellant')
      if(delta>1)batches++
      if(fast&&delta<128&&delta>1)last=now(g)
      if(stage(g)!==s||n!==memory(g)[5451147]||(!burn&&memory(g)[5451147]&&u(g,5451056)===flight(g))){
        mark('boundary')
        last=now(g)
      }
    }
    assert.equal(now(g),end)
  }
  transfer(entry)
  assert.equal(stage(g),1)
  const dv=reserve(g)
  once(g,land-entry-1)
  assert.equal(stage(g),1)
  mark('last descent')
  g.update(0)
  assert.equal(stage(g),3)
  assert.ok(reserve(g)<dv)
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
  assert.equal(memory(g)[5451144],port===1217?3:1)
  mark('station selected')
  const hand=cold(saved(g))
  act(hand,936)
  assert.equal(memory(hand)[5451147],0)
  assert.deepEqual(pose(hand),pose(g))
  assert.equal(reserve(hand),remaining)
  if(!fast){
    const planned=cold(saved(hand))
    act(planned,934)
    assert.equal(now(planned),hold)
    assert.deepEqual(pose(planned),pose(hand))
    assert.equal(reserve(planned),remaining)
    assert.equal(memory(planned)[5451145],2,'guidance failed to resume')
    assert.ok(memory(planned)[5451147]>0)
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
    assert.equal(memory(manual)[5451144],port===1217?1:3)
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
  once(g,660)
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
for(const plan of routes)assert.deepEqual(fly(plan,false),fly(plan,true))
