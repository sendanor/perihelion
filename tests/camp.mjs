// Start with the two recorded landings created by waypoint.mjs, never a
// manufactured base. Each cold start gets an independent game and memory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {checkOutcrops,legacyGrades} from './outcrop.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const old=Uint8Array.from(readFileSync('build/patch-pair.sav'))
let initial=old.slice(-4100+2512,-4100+3584)
let g,atBerth
const save=()=>snapshot(g)
const frame=()=>{g.frame(100);return textRuns(g).join(' ')}
const advance=n=>{while(n-->0)g.update(0)}
const fixture=name=>{
  if(process.argv.includes('--fixtures'))writeFileSync('build/camp-'+name+'.sav',save())
}
function cold(bytes=save()){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(save(),bytes)
  assert.deepEqual(new Uint8Array(g.memory.buffer,7102512,1072),initial)
}
function act(...ids){
  for(const id of ids){
    frame()
    assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
    g.touch_action(g.scene.value,id)
  }
}
function camp(slot){
  const b=save()
  assert.equal(b[28],9)
  const p=b.length-1032+slot*512
  return b.slice(p,p+512)
}
const expectOrder=(slot,total,paid,done,left)=>{
  const c=camp(slot)
  assert.deepEqual([...c.slice(293,298)],[total,paid,done,left,0])
  assert.deepEqual(c.slice(376,400),initial.slice(24*slot,24*slot+24))
}
function land(slot,finished=false,observe=null){
  act(930,1200,1206+slot)
  const name=(finished?'PAD ':'SURVEY ')+(slot?'B':'A')
  assert(frame().includes(name))
  act(1201)
  assert.equal(g.tower_target(),3)
  assert.equal(g.tower_wait(),90,'the pad grants no clearance')
  advance(89)
  cold()
  for(let n=0;n<50000&&stage(g)===1;n++){
    g.update(0)
    if(observe)observe()
  }
  assert.equal(stage(g),3)
  const p=flight(g)
  const target=new Float64Array(initial.buffer,24*slot,3)
  assert.deepEqual(p.slice(6,9),target)
  assert(Math.hypot(...target.map((x,i)=>x-p[i]))<.1)
  assert.equal(g.tower_strikes(),0)
  assert(frame().includes('AT SITE '+(slot?'B':'A')))
  assert.match(frame(),/SITE WORKS OR LIFT OFF/)
  assert.doesNotMatch(frame(),/WILDERNESS/)
  console.log('PASS approach',name,'tick',tick(g))
  cold()
}
function orbit(){
  act(949,936)
  advance(123)
  cold()
  for(let n=0;n<6000&&stage(g)===2;n++)g.update(0)
  assert.equal(stage(g),4)
  cold()
}
function port(){
  orbit()
  act(1181)
  assert.equal(stage(g),0)
  cold()
  if(camp(0)[295]&&camp(1)[295]){atBerth=save();fixture('port')}
  g.key(19)
  act(101)
}
function reject(edit,label){
  const before=save(),bad=before.slice()
  edit(bad,bad.length-1032)
  reseal(bad)
  assert.equal(importSave(g,bad),0,label)
  assert.equal(new DataView(g.memory.buffer).getUint32(5440028,true),9)
  assert.deepEqual(save(),before,label+' must be atomic')
}
cold(old)
g.key(19)
act(101,111,114,115)
assert.equal(g.ore(),12)
land(1)
fixture('start')
const bareSite=save()
assert.equal(save()[28],6)
act(938)
assert.equal(save().length,old.length+1032)
assert(camp(0).every(b=>!b))
cold()
assert.equal(g.scene.value,50)
g.key(6)
act(950)
assert.match(frame(),/PLACE PAD AT SURVEY MARK D4/)
expectOrder(1,0,0,0,0)
g.key(5)
act(950,958)
g.key(6)
act(950)
const clearDraft=save()
g.key(6)
act(955)
assert.match(frame(),/NEARBY SITE RESERVED/)
assert.doesNotMatch(frame(),/\bCLEAR\b/)
act(950)
expectOrder(1,2,0,0,0)
// A historical unpaid lab in F4 must remain importable but unbillable.
const conflict=clearDraft.slice(),b=conflict.length-1032+512
conflict[b+29]=5
conflict[b+293]=3
conflict[b+300]=29
reseal(conflict)
cold(conflict)
act(957)
assert.match(frame(),/NEARBY SITE RESERVED/)
assert.equal(g.ore(),12)
expectOrder(1,3,0,0,0)
act(956)
expectOrder(1,2,0,0,0)
cold(clearDraft)
act(957)
expectOrder(1,2,2,0,120)
assert.equal(g.ore(),9)
// Leave before the first paid tick. Neither flight nor a cold start
// finishes the pad. Only the parked clock can move the completed prefix.
const ordered=save()
port()
land(1)
expectOrder(1,2,2,0,120)
assert.match(frame(),/SURVEY B BUILT 0 OF 2.*LANDED.*SITE WORKS/)
fixture('unfinished')
cold(ordered)
advance(119)
cold()
expectOrder(1,2,2,0,1)
const lastTick=save()
act(949)
assert.match(frame(),/SURVEY B BUILT 0 OF 2/)
advance(1)
assert.match(frame(),/PAD B BUILT 1 OF 2/)
expectOrder(1,2,2,1,60)
checkPendingReturn(clearDraft)
cold(lastTick)
advance(1)
act(959,961)
assert.equal(g.ore(),10,'return only the unfinished corridor')
expectOrder(1,2,1,1,0)
act(957)
advance(60)
cold()
expectOrder(1,2,2,2,0)
const finishedB=camp(1)
port()
land(0)
fixture('start-a')
const beforeA=save()
// Reproduce a paid legacy order using the real debit. Temporarily
// hide A from the old order, then restore both marks before packing.
cold(conflict)
const mark=new Uint8Array(g.memory.buffer,7102512,24)
mark.fill(0)
act(957)
mark.set(initial.subarray(0,24))
advance(360)
cold()
port()
land(0)
act(938,950,957)
expectOrder(0,1,1,0,120)
expectOrder(1,3,3,3,0)
assert.equal(g.ore(),4)
cold(beforeA)
act(938,950)
g.key(5)
act(950)
assert.match(frame(),/NEARBY SITE RESERVED/,'opposing corridors occupy the same gap')
expectOrder(0,1,0,0,0)
g.key(6)
g.key(6)
act(950)
expectOrder(0,2,0,0,0) // east of A clears both B and its corridor
act(956)
g.key(5)
act(957)
advance(119)
assert.match(frame(),/SURVEY A/)
expectOrder(0,1,1,0,1)
cold()
advance(1)
assert.match(frame(),/PAD A/)
expectOrder(0,1,1,1,0)
assert.deepEqual(camp(1),finishedB)
assert.equal(g.ore(),7)
cold()
fixture('both')
for(const [offset,value] of [[27,0],[64,9],[128,9],[290,64],[292,5],[294,65],[295,4],[296,1],[298,28],
  [362,1],[372,2],[374,2],[376,91],[400,1],[511,1],[512+128,9],[512+372,1],[512+392,1],[1024,5]]){
  reject((b,p)=>{b[p+offset]=value},'offset '+offset)
}
reject((b,p)=>b.fill(0,p,p+512),'active editor with missing record')
reject((b,p)=>b.fill(0,p,p+1024),'empty extension')
reject((b,p)=>b.copyWithin(p,p+512,p+1024),'duplicate site')
// Repair both checksums to reach the campaign-wide accounting rule.
reject((b,p)=>{
  const inner=b.subarray(0,p)
  inner[28]=6
  new DataView(b.buffer).setUint32(p-4100+2304-6980+24,8,true)
  reseal(inner)
  inner[28]=9
},'spending a reserved ore twice')
const both=save()
checkOutcrops(camp(0),camp(1))
cold(legacyGrades(both))
assert.match(frame(),/PAD A/)
cold(both)
const corrupt=both.slice()
corrupt[corrupt.length-1]^=1
assert.equal(importSave(g,corrupt),0,'invalid outer checksum')
assert.deepEqual(save(),both)
assert.equal(importSave(g,both.slice(0,-1)),0)
assert.equal(importSave(g,both.slice(0,-1032)),0)
assert.deepEqual(save(),both)
orbit()
act(937,930,1200,1207)
assert.match(frame(),/PAD B/)
act(1201)
assert.equal(g.tower_wait(),90)
advance(90)
cold()
for(let n=0;n<50000&&stage(g)===1;n++)g.update(0)
assert.equal(stage(g),3)
assert.equal(g.tower_strikes(),0)
act(938)
assert.deepEqual(camp(1),finishedB)
expectOrder(0,1,1,1,0)
assert.equal(g.ore(),7)
// A second ascent after an orbital return needs more propellant than
// this sortie has. Verify the fresh dispatch from the same two-pad save.
cold(both)
port()
land(0,true)
act(938)
expectOrder(0,1,1,1,0)
assert.deepEqual(camp(1),finishedB)
assert.equal(importSave(g,old),1)
assert.deepEqual(save(),old,'legacy restore clears both remote workshops')
console.log('PASS independent pads, actual orbit return, shared budget and atomic v9 import')
assert.equal(importSave(g,both),1)
assert.deepEqual(save(),both,'v9 can be reloaded after importing a legacy game')
assert.equal(g.unpack(179),0)
assert.equal(g.unpack(10729),0)
assert.deepEqual(save(),both)

// Launch with both sites and run down the blower. A Mayday with the
// blower out exercises both optional wrappers inside a camp save.
cold(atBerth)
const offset=9540-4100
function checkLayers(outer,versions){
  const b=save()
  assert.equal(b.length,9540+1032+outer)
  assert.equal(b[28],9)
  assert.deepEqual(versions.map(([end])=>b.at(-end)),versions.map(([,v])=>v))
  assert.equal(excursionOffset(b),offset)
  assert.deepEqual(b.slice(-1032,-8),both.slice(-1032,-8))
  cold(b)
}
assert.equal(excursionOffset(old),offset)
checkLayers(0,[[8,6]])
// Cool at the berth so thermal throttling cannot mask battery depletion.
advance(1500)
g.key(23)
// Alternate thrust and brake near port. A fully recharged ship would
// otherwise reach the opposite wall before the blower shuts down.
for(let i=0;i<5200&&!g.life_fault();i++)g.update(i%20<10?4:8)
assert.equal(g.life_fault(),1)
checkLayers(12,[[8,8],[1040,6]])
g.key(25)
act(1142)
checkLayers(84,[[8,8],[1040,7],[1052,6]])
advance(60)
assert.equal(g.aid_stage(),2)
checkLayers(72,[[8,7],[1040,6]])
reject((b,p)=>{
  const aid=b.subarray(0,p)
  aid[28]=7
  aid[p-8]=5
  reseal(aid)
  aid[28]=9
},'the rescue wrapper cannot replace the underlying excursion')
for(const [size,version,start] of [[9252,6,5152],[9612,6,5512],[9324,7,5152],[9624,8,5512],[10728,9,5512]]){
  const b=new Uint8Array(size)
  b[28]=version
  if(version===9){b[size-8]=8;b[size-1040]=7;b[size-1052]=6}
  else if(version>6)b[size-8]=6
  assert.equal(excursionOffset(b),start)
}
for(const bad of [both.slice(0,10283),both.slice(1),save().slice(0,-1),both.slice()]){
  if(bad.length===both.length)bad[bad.length-8]=9
  assert.throws(()=>excursionOffset(bad),RangeError)
}
console.log('PASS v9 over v6, air, rescue and combined saves, imports in both directions')

// Reverse the build order. The corridor fits, the next lab covers B.
function buildWest(bytes){
  initial=bytes.slice(-4100+2512,-4100+3584)
  cold(bytes)
  g.key(19)
  act(101,111,114,115)
  land(0)
  act(938,950)
  g.key(5)
  act(950)
  g.key(5)
  act(955)
}
buildWest(old)
act(950)
assert.match(frame(),/NEARBY SITE RESERVED/)
expectOrder(0,2,0,0,0)
act(957)
advance(180)
port()
land(1)
act(938,950,957)
expectOrder(1,1,1,0,120)
// With no second mark the same lab is legal. A subsequent touchdown
// one chart pixel west must leave the last survey slot available.
const single=old.slice()
single.fill(0,single.length-4100+2536,single.length-4100+2560)
reseal(single)
buildWest(single)
act(950,957)
advance(360)
expectOrder(0,3,3,3,0)
port()
act(930,1200,1206)
frame()
g.pointer(153,170,1)
g.pointer(153,170,2)
assert.match(frame(),/NO SAFE PATH/)
assert(!actionIds(g).includes(1201))
// Model a legacy flight that was cleared before the lab was visible.
// Hide its layout only during the simulated older preview and approach.
const built=new Uint8Array(g.memory.buffer,5460000+295,1)
built[0]=1
g.pointer(153,170,1)
g.pointer(153,170,2)
act(1201)
while(stage(g)===1&&Math.hypot(...flight(g).slice(0,3))>10010)g.update(0)
built[0]=3
cold()
const approach=save()
fixture('impact-approach')
function rescueNotice(kind,pattern){
  assert.match(frame(),pattern)
  const messages=textRuns(g).map((text,i)=>[text,new Uint8Array(g.memory.buffer)[5308416+128*i+15]]).filter(([,k])=>k)
  assert.equal(messages.length,1)
  assert.equal(messages[0][1],kind)
  assert.match(messages[0][0],pattern)
  assert(actionIds(g).includes(937))
}
for(const manual of [false,true]){
  cold(approach)
  if(manual)act(934)
  for(let n=0;n<600&&stage(g)===1;n++)g.update(0)
  assert.equal(stage(g),5)
  assert(Math.hypot(...flight(g).slice(0,3))>10005)
  rescueNotice(4,/HIT AN OUTPOST MODULE/)
  cold()
  rescueNotice(1,/FLIGHT ENDED .*RESCUE TUG STANDING BY/)
}
cold(approach)
const done=new Uint8Array(g.memory.buffer,5460000+295,1)
done[0]=1
for(let n=0;n<600&&stage(g)===1;n++)g.update(0)
assert.equal(stage(g),3)
done[0]=3
cold()
assert.match(frame(),/SITE BLOCKED/)
assert(!actionIds(g).includes(1205))
act(1208)
cold()
console.log('PASS neighbouring reservations, unpaid legacy lab and late survey')


// Fly the same trace after cancelling, pausing one tick short or finishing
// the paid corridor. All three are real orders in separate cold instances.
function checkPendingReturn(draft){
  const frames=[]
  for(const branch of ['cancel','pending','finished']){
    cold(draft)
    // All depart after 180 ticks so weather and surface lighting agree.
    // Order one tick later to leave the last construction tick pending.
    if(branch==='pending')advance(1)
    act(957)
    advance(120)
    if(branch==='cancel')act(959,961)
    advance(branch==='pending'?59:60)
    const order=camp(1),ore=g.ore()
    port()
    const heights=[200,30,7,0]
    const progress={cancel:'1 OF 1',pending:'1 OF 2',finished:'2 OF 2'}[branch]
    let i=0
    land(1,true,()=>{
      if(stage(g)===1 && (!heights[i]||Math.hypot(...flight(g).slice(0,3))>10000+heights[i]))return
      assert.equal(stage(g),heights[i]?1:3)
      cold()
      assert.deepEqual(camp(1),order)
      assert.equal(g.ore(),ore)
      const text=frame()
      assert(text.includes('PAD B BUILT '+progress),text)
      const pixels=new Uint32Array(g.memory.buffer,65536+64*2560,640*224).slice()
      if(branch==='cancel')frames.push([tick(g),pixels])
      else{
        const [at,control]=frames[i]
        assert.equal(tick(g),at)
        const changed=pixels.reduce((n,x,k)=>n+(x!==control[k]),0)
        assert(branch==='pending'?changed===0:changed>20,branch+' '+heights[i]+' m changed '+changed)
      }
      i++
    })
    assert.equal(i,4)
    if(branch==='pending'){
      advance(1)
      expectOrder(1,2,2,2,0)
      assert.equal(g.ore(),ore)
    }
  }
  console.log('PASS cancelled and unfinished corridor invisible until the last parked tick')
}

// Shift a real parked survey around one known world node. Keep the
// physical exclusion byte even where the gear clearance hides the stone.
const normal=a=>a.map(v=>v*10000/Math.hypot(...a))
const node=normal([1997,28,-9792]),east=normal([node[2],0,-node[0]])
for(const distance of [-19,-11,-10,-9,9,10,11,19]){
  initial=bareSite.slice(-4100+2512,-4100+3584)
  cold(bareSite)
  const point=normal(node.map((v,i)=>v-distance*east[i]/10000))
  for(const p of [7102304,7102352,7102512])new Float64Array(g.memory.buffer,p,3).set(point)
  new Float64Array(g.memory.buffer,7102536,3).fill(0)
  initial=new Uint8Array(g.memory.buffer,7102512,1072).slice()
  cold()
  act(938,950,952)
  g.key(distance>0?6:5)
  cold()
  const t=distance>0?28:26
  assert.equal(camp(0)[64+t],1)
  if(Math.abs(distance)>16){
    assert.match(frame(),/ROCK .*CHOOSE CLEAR/)
    new Float64Array(g.memory.buffer,7102536,3).set(node)
    initial=new Uint8Array(g.memory.buffer,7102512,1072).slice()
    cold()
  }
  for(const projection of [0,1]){
    if(projection)act(958)
    const before=save(),clear=Math.abs(distance)<10||Math.abs(distance)>16
    assert.match(frame(),clear?/PAD CLEARANCE|NEARBY SITE RESERVED/:/ROCK .*CHOOSE CLEAR/)
    const image=()=>new Uint32Array(g.memory.buffer,65536+40*2560,640*236).slice()
    g.key(distance>0?5:6)
    frame()
    const withStone=image(),flags=new Uint8Array(g.memory.buffer,5460064,64)
    flags[t]=0
    frame()
    assert.equal(image().every((v,i)=>i%640>=402||v===withStone[i]),clear,[distance,projection].join(","))
    flags[t]=1
    g.key(distance>0?6:5)
    act(950)
    assert.deepEqual(save(),before)
  }
}
console.log('PASS both editor views preserve clearance at ±9 m, rocks at ±10 and ±11 m and late neighbour reservations')
