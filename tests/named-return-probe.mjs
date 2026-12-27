// FL06 diagnostic on one frozen build. Success reproduces the boundary.
// The --require-* checks must currently fail. See docs/named-return.md.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {stage,tick as elapsed} from './lander-state.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const mode=process.argv[2]||'--observe'
assert.ok(['--observe','--require-clearance','--require-return','--require-market'].includes(mode))
assert.ok(process.argv.length<=3)
const wasm=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const berth=Uint8Array.from(readFileSync('build/land-berth.sav'))
assert.equal(sha(wasm),'c13771bb8cf7f698b0b051e150e7837c79c1ac1d6bc819e06106e1cccb8e6897')
assert.equal(sha(berth),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
const code=new WebAssembly.Module(wasm)
let g,view,loads=0
const word=p=>view.getUint32(p,true)
const real=p=>view.getFloat64(p,true)
const save=()=>snapshot(g)
const time=()=>word(0)
const pose=()=>({
  system:g.system_id(),sector:word(2600),hull:word(7103780),
  xyz:[64,72,148].map(real),velocity:[80,88,156].map(real),
  angles:[96,164,168].map(word),steering:[3000,3004,3008,3012,3016,3020].map(word)
})
const cargo=()=>[word(2664),g.tides_cargo(),word(2700),word(2704),g.funds(),g.berth_strikes()]
const tanks=()=>[word(100),word(140)]
const trace=(path,event)=>console.log(JSON.stringify({
  path,event,C:time(),port:word(44),stage:stage(g),F:elapsed(g),
  target:word(44)&1?g.course_port():null,clearance:g.berth_status(),ready:g.dock_ready(),cargo:cargo(),tanks:tanks(),sha256:sha(save())
}))
function cold(bytes=save()){
  g=new WebAssembly.Instance(code).exports
  view=new DataView(g.memory.buffer)
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(save(),bytes,'cold round trip')
  loads++
}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable '+id+' in scene '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function market(...route){
  act(...route,108,619,622)
  g.frame(0)
  assert.equal(g.scene.value,44)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function rejected(fn){
  const before=save()
  fn()
  assert.deepEqual(save(),before,'refused action changed the packed campaign')
}
function advance(t,mask=0){for(let i=0;i<t;i++)g.update(mask)}

cold(berth)
assert.match(market(99),/LOAD STEEL.*HAVEN PAYS 1 CR/)
act(811)
const loaded=save()
cold(loaded)
assert.deepEqual(cargo(),[0,1,0,0,2,0])
trace('start','steel')

// The two Haven approaches share translation, but initially differ in yaw.
// The third ship deliberately turns back with the original manifest.
function approach(path){
  cold(loaded)
  act(15)
  if(path==='independent'){
    act(1120)
    assert.equal(g.course_idle(),1)
    g.key(22)
  }else{
    act(53,84)
    assert.equal(g.berth_status(),4,'prearranged slot')
    g.key(24)
    act(1125)
    assert.equal(g.berth_status(),4)
    g.key(24)
    act(1127,1129)
  }
  assert.equal(g.course_port(),3)
  assert.equal(g.berth_status(),0)
  assert.equal(time(),4551)
  const back=path==='diverted'
  if(back){
    advance(120,4)
    const before=pose()
    g.key(22)
    assert.deepEqual(pose(),before,'retarget moved the ship')
    assert.equal(g.course_port(),1)
    assert.equal(word(44),3,'original leg')
  }
  cold()
  g.key(7)
  const hash=createHash('sha256'),attitudes=[]
  const step=()=>{
    g.update(0)
    const {angles,steering,...motion}=pose()
    hash.update(JSON.stringify([time(),motion])+'\n')
    attitudes.push(JSON.stringify([angles,steering]))
  }
  while(!g.dock_ready()&&time()<12000)step()
  assert.equal(g.dock_ready(),1)
  for(let n=0;n<300;n++)step()
  assert.equal(g.speed(),0)
  assert.equal(word(48),2)
  g.key(7) // stop guidance before requesting permission so capture stays manual
  cold()
  assert.deepEqual([time(),word(44),word(48),g.dock_ready(),g.berth_status()],
    [back?5307:8960,3,0,1,0])
  assert.deepEqual(cargo(),[Number(path!=='independent'),1,0,0,2,0])
  assert.deepEqual(tanks(),[back?9524:6829,86413])
  const trajectory=hash.digest('hex')
  console.log(JSON.stringify({path,trajectory,atHold:pose()}))
  return {bytes:save(),trajectory,attitudes,atHold:pose()}
}

function deliver(path){
  const credits=g.funds()
  assert.ok(actionIds(g).includes(814))
  act(814)
  assert.equal(g.tides_cargo(),0)
  assert.equal(g.funds(),credits+1)
  g.frame(0)
  assert.ok(!actionIds(g).includes(814))
  rejected(()=>g.touch_action(44,814))
  rejected(()=>g.tides_act(814))
  cold()
  assert.equal(g.funds(),credits+1)
  assert.equal(g.tides_cargo(),0)
  trace(path,'steel delivered')
}

// Compare without clearance, after a grant, and after explicit forced entry.
// Every commitment is made at the same tick, down to the last steering residue.
function capture(path,approach,entry){
  cold(approach.bytes)
  const back=path==='diverted',paid=Number(path==='freight')
  const forced=Number(entry==='forced'),granted=entry==='granted'
  const name=path+'/'+entry,clock=time()+90,before=cargo(),fuel=tanks()
  if(granted){g.key(24);act(1126)}
  advance(89)
  assert.equal(g.berth_status(),granted?1:0)
  assert.deepEqual(cargo(),before)
  assert.deepEqual(tanks(),fuel)
  cold()
  advance(1)
  assert.equal(time(),clock)
  assert.equal(g.berth_status(),granted?2:0)
  assert.deepEqual(pose(),approach.atHold)
  assert.deepEqual(cargo(),before)
  assert.deepEqual(tanks(),fuel)
  assert.equal(g.dock_ready(),1)
  trace(name,'before')
  if(granted)g.key(1)
  else{
    rejected(()=>g.key(1))
    assert.equal(g.scene.value,64)
    if(!forced){
      cold()
      assert.equal(word(44),3)
      assert.deepEqual(cargo(),before)
      trace(name,'held')
      return
    }
    rejected(()=>act(1128))
    act(1130)
  }
  assert.deepEqual([time(),word(44),g.berth_status()],[clock,back?2:0,-1])
  trace(name,'captured')
  // Conditional FL06 criterion. AT02 deliberately still allows physical
  // entry with a citation. This check is about the freight receipt alone.
  if(mode==='--require-clearance'&&forced&&paid){
    assert.equal(word(2700),before[2],'NO GRANT: forced entry settled the Haven freight')
    return
  }
  assert.deepEqual(cargo(),[0,1,paid,paid*clock,2+paid*3-forced,forced])
  assert.equal(g.berth_fine(),forced)
  assert.deepEqual(tanks(),[10000,fuel[1]-(10000-fuel[0])])
  rejected(()=>g.touch_action(64,1130))
  cold()
  const docked=save()
  const offer=market(99)
  if(back){
    assert.ok(!actionIds(g).includes(814))
    assert.match(offer,/RETURN STEEL TO KESTREL/)
    rejected(()=>g.tides_act(814))
    act(812)
    cold()
    assert.deepEqual(cargo(),[0,0,0,0,2-forced,forced])
    trace(name,'steel returned')
  }else{
    assert.match(offer,/HAND OVER STEEL.*1 CR/)
    deliver(name)
  }
  const once=cargo()
  advance(1)
  cold()
  assert.deepEqual(cargo(),once)
  return docked
}

const freight=approach('freight')
if(mode==='--require-clearance'){
  capture('freight',freight,'forced')
}else{
  const independent=approach('independent')
  assert.equal(freight.trajectory,independent.trajectory)
  assert.deepEqual(freight.atHold,independent.atHold)
  assert.equal(freight.attitudes.length,4409)
  assert.equal(independent.attitudes.length,4409)
  assert.equal(freight.attitudes.filter((a,i)=>a!==independent.attitudes[i]).length,128)
  assert.deepEqual(freight.attitudes.slice(128),independent.attitudes.slice(128))
  assert.notEqual(sha(freight.bytes),sha(independent.bytes))
  const diverted=approach('diverted')
  let haven,kestrel
  for(const [path,start] of Object.entries({freight,independent,diverted})){
    for(const entry of ['silent','granted','forced']){
      const bytes=capture(path,start,entry)
      if(entry==='granted'&&path==='freight')haven=bytes
      if(entry==='granted'&&path==='diverted')kestrel=bytes
    }
  }

  sortie('Haven',haven)
  sortie('Kestrel',kestrel)
  if(mode==='--observe')console.log(JSON.stringify({diagnostic:'current boundary reproduced',entries:9,sorties:2,loads,
    releaseGate:false,physicalReturn:false}))
}

// Keep the steel aboard on two already-cleared arrivals. This is a new
// surface trip. The original delivery receipt must never be paid again.
function sortie(port,bytes){
  const atHaven=port==='Haven'
  cold(bytes)
  const origin=time(),prior=cargo(),supply=tanks()
  assert.equal(word(44),atHaven?0:2)
  act(99,101,930,931)
  advance(3367)
  assert.equal(stage(g),1)
  advance(1)
  assert.equal(stage(g),3)
  act(936)
  advance(2979)
  assert.equal(stage(g),2)
  advance(1)
  assert.deepEqual([stage(g),elapsed(g),time()],[4,6348,origin])
  assert.deepEqual(cargo(),prior)
  const held=save()
  cold(held)
  g.frame(0)
  assert.ok(actionIds(g).includes(1181))
  assert.ok(!actionIds(g).includes(814))
  rejected(()=>g.touch_action(44,814))
  rejected(()=>g.site_touch(g.scene.value,814,g.site_epoch.value))
  const parked=()=>[time(),word(44),g.dock_ready(),g.berth_status(),...tanks()]
  const expected=[origin,atHaven?0:2,0,-1,...supply]
  assert.deepEqual(parked(),expected)
  trace(port,'in orbit')
  if(mode==='--require-return'){
    act(1181)
    assert.ok(stage(g)!==0,'NO RETURN: End Sortie cleared flight before a new capture')
    cold()
    assert.equal(stage(g),4)
    assert.equal(elapsed(g),6348)
    assert.deepEqual(cargo(),prior)
    assert.deepEqual(tanks(),supply)
    return
  }

  // Engine-level control only. A stale UI action above is rejected.
  // Never feed this branch back into the real menu route.
  g.tides_act(814)
  const changed=sha(save())!==sha(held)
  if(mode==='--require-market'){
    assert.equal(changed,false,'MARKET DURING FLIGHT: a parked lane anchor authorized the rule')
    return
  }
  assert.equal(changed,atHaven)
  cold()
  assert.deepEqual([stage(g),elapsed(g),time(),g.tides_cargo(),g.funds()],
    [4,6348,origin,Number(!atHaven),prior[4]+Number(atHaven)])
  trace(port,'isolated rule call')

  const receipts=[]
  for(const restart of [false,true]){
    cold(held)
    const name=port+(restart?'/reload':'/menu')
    act(1181)
    assert.equal(time(),origin)
    assert.deepEqual(cargo(),prior)
    trace(name,'after End Sortie')
    assert.deepEqual(parked(),expected)
    assert.equal(stage(g),0)
    assert.equal(elapsed(g),0)
    assert.equal(g.scene.value,17)
    assert.equal(word(44),atHaven?0:2)
    if(restart)cold()
    const label=market(restart?99:100)
    assert.equal(actionIds(g).includes(814),atHaven)
    if(atHaven){
      assert.match(label,/HAND OVER STEEL.*1 CR/)
      deliver(name)
    }else{
      assert.match(label,/RETURN STEEL TO KESTREL/)
      rejected(()=>g.touch_action(44,814))
      cold()
      assert.deepEqual(cargo(),prior)
      trace(name,'handover unavailable')
    }
    assert.equal(time(),origin)
    assert.equal(word(2700),prior[2])
    assert.equal(word(2704),prior[3])
    assert.deepEqual(parked(),expected)
    receipts.push(save())
  }
  assert.deepEqual(receipts[0],receipts[1],'restart changed the market outcome')
}
