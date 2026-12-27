// Two owners. Trade the original Kite at Haven, fly the second ship,
// then recover the first with the same equipment, damage and service due.
import {snapshot, importSave, continueSave, actionIds, textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p => new DataView(g.memory.buffer).getUint32(p,true)
const rig = offset => word(7103584+offset)
const register = offset => word(7103780+offset)
const scene = expected => assert.equal(g.scene.value,expected,'current scene')
const save = () => snapshot(g)
function reload(bytes=save()) {
  g=fresh()
  continueSave(g,bytes,'can transfer to another pilot profile')
  assert.deepEqual(save(),bytes,'resuming must preserve all records')
}
function fixture(name) {
  if(process.argv.includes('--fixtures'))writeFileSync('build/register-'+name+'.sav',save())
}
// Reseal the outer envelope so rejection must come from the staged records.
function edited(prior,changes) {
  const bytes=prior.slice(), data=new DataView(bytes.buffer)
  assert.equal(bytes[28],6)
  for(const [offset,value] of changes)data.setUint32(bytes.length-4100+3780+offset,value,true)
  reseal(bytes)
  return bytes
}
function reject(changes) {
  const prior=save()
  assert.equal(importSave(g,edited(prior,changes)),0,'reject registry edits '+JSON.stringify(changes))
  assert.deepEqual(save(),prior,'failed import must be atomic')
}
function invalid(offset,value) {
  reject([[offset,value]])
}
// Both hulls have completed legs. Keep the port present and the title
// change count even so only an impossible date can reject each record.
function journalDates(petrel) {
  const original=save(), peregrine=petrel===56?88:56
  assert.equal(register(0),Number(petrel===56))
  assert.equal(register(12),2)
  assert.equal(g.year(),4)
  assert.ok(register(petrel+4) && register(peregrine+4))
  const changes=(log,entries)=>entries.map(([offset,value])=>[log+offset,value])
  function accepted(log,entries) {
    const bytes=edited(original,changes(log,entries)), other=fresh()
    continueSave(other,bytes,'accept journal '+log+' '+JSON.stringify(entries))
    assert.deepEqual(snapshot(other),bytes,'preserve dates across a cold import')
  }
  // Last port and title use raw years. Rescue, fit and repair use year + 1.
  function events(year) {
    return [[8,year],[12,year+1],[16,2],[20,year],[24,year+1],[0,1],[28,year+1]]
  }
  accepted(peregrine,events(0))
  accepted(petrel,events(2))
  accepted(petrel,events(4))
  accepted(petrel,[[4,0],[8,0],[12,0],[16,0],[20,0],[24,0],[0,0],[28,0]])
  for(const year of [0,1,5]){
    const stamp=year+1
    for(const entries of [[[8,year]], [[12,stamp]], [[16,2],[20,year]], [[24,stamp]], [[0,1],[28,stamp]]]){
      reject(changes(petrel,entries))
    }
  }
  reject(changes(petrel,[[4,0],[8,2]]))
  reject(changes(petrel,[[16,0],[20,2]]))
  // Neither half of a repair can survive alone in either journal slot.
  reject(changes(petrel,[[0,1],[28,0]]))
  reject(changes(petrel,[[0,0],[28,5]]))
}
function offered() {
  const before=save()
  g.frame(160)
  assert.deepEqual(save(),before,'drawing must preserve flight and mission records')
  return actionIds(g)
}
function act(id) {
  const choices=offered()
  assert.ok(choices.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+choices)
  g.touch_action(g.scene.value,id)
}
function tick(n,mask=0) {
  while(n-->0)g.update(mask)
}
function dock(port) {
  for(let n=0;n<8000 && word(44)!==port;n++)g.update(0)
  assert.equal(word(44),port)
}
function yard() {
  scene(1)
  g.key(19)
  act(106)
  scene(22)
}
function design() {
  yard()
  act(1010)
  scene(55)
}
function missions() {
  act(1018)
  scene(57)
}
function launch() {
  scene(1)
  g.key(1)
  if(word(44)===2){
    act(53)
    act(84)
  }else {act(60);act(84)}
  assert.ok(word(44)&1)
}
function ledger() {
  act(1040)
  scene(58)
}
function inspect() {
  design()
  ledger()
}
function fly(port,restart) {
  launch()
  g.key(7)
  tick(600)
  if(restart)reload()
  dock(port)
  scene(1)
}
function unchanged(actions) {
  const before=save()
  for(const id of actions){
    act(id)
    assert.deepEqual(save(),before,'unexpected mutation on action '+id)
  }
}
function unavailable(id) {
  const before=save(), s=g.scene.value
  offered()
  g.touch_action(s,id)
  scene(s)
  assert.deepEqual(save(),before,'stale or blocked action '+id)
}
function waitTwoYears() {
  g.key(19)
  for(const id of [104,211,216])act(id)
  g.key(2)
  g.key(2)
  scene(1)
}
const fields=(offset,count)=>Array.from({length:count},(_,i)=>register(offset+i*4))
const activeGear=()=>[...Array.from({length:7},(_,i)=>word(3460+i*4)),rig(0),rig(4),rig(8)]
const storedGear=()=>fields(16,10)

function start(origin) {
  g=fresh()
  g.boot(0)
  for(const key of [1,1,1,1,7]){
    g.frame(0)
    if(g.scene.value===9)act(50+origin)
    else g.key(key)
  }
  dock(2)
  g.key(1)
  tick(180)
  assert.equal(word(2604),origin)
  assert.equal(word(60),5)
  g.key(19)
  for(const id of [101,111,114,115,115,115])act(id)
  g.key(2)
  g.key(2)
  waitTwoYears()
  assert.equal(g.year(),2)
  yard()
  for(const id of [261,1010,1014,1016])act(id)
  assert.equal(g.refit_mass(),820)
  assert.equal(g.ore(),29)
  assert.equal(g.funds(),2)
  ledger()
  unchanged([1041]) // Enough ore, too little credit.
  reload()
  fly(0,true)
  assert.equal(g.refit_thrust(),4200)
  design()
  missions()
  act(1020)
  tick(1200,256)
  act(1039)
  assert.equal(g.refit_thrust(),3360)
  assert.equal(g.funds(),8)
  assert.equal(rig(40),2)
  reload()
}

// Even an owned hull must be at the current port. Buying a second
// Kite leaves no spare credit, so proceeds alone cannot reverse a sale.
function limits(twoShips) {
  reload(twoShips)
  fly(2,false)
  inspect()
  assert.equal(register(4),1)
  assert.equal(register(8),0)
  unavailable(1042)
  reload(twoShips)
  yard()
  act(261)
  assert.equal(g.funds(),0)
  act(1010)
  ledger()
  act(1043)
  act(1044)
  assert.equal(g.funds(),3)
  assert.equal(register(4),2)
  unavailable(1045)
  reload(twoShips)
}

// Redraw between clicks so this tests new targets, not a stale action list.
function repeatRegisterPoint(id) {
  const idx=offered().indexOf(id)
  assert.ok(idx>=0)
  const pos=10000+idx*20,x=word(pos),y=word(pos+4),w=word(pos+8),h=word(pos+12)
  const press=(a,b)=>{g.pointer(a,b,1);g.pointer(a,b,2);offered()}
  press(x+(w>>1),y+(h>>1))
  const after=save()
  for(const a of [x+1,x+(w>>1),x+w-1]){
    for(const b of [y+1,y+h-1]){
      press(a,b)
      assert.deepEqual(save(),after,'second click after '+id)
    }
  }
  return offered()
}
function trade(origin) {
  start(origin)
  if(!origin)fixture('yard')
  const original=activeGear()
  assert.deepEqual(original,[2,1,1,1,0,0,1,64,1,1])
  design()
  // The workshop link shares a row with the registry. A second click
  // anywhere on that link must never commission the proposed ship.
  const link=10000+20*offered().indexOf(1040)
  const left=word(link),right=left+word(link+8)
  const before=save()
  for(const x of [left+1,(left+right)>>1,right-1]){
    assert.ok(offered().includes(1040))
    g.pointer(x,336,1)
    g.pointer(x,336,2)
    offered()
    scene(58)
    g.pointer(x,336,1)
    g.pointer(x,336,2)
    assert.deepEqual(save(),before,'registry link also bought the new hull')
    act(1047)
  }
  ledger()
  unchanged([1046,1046])
  assert.ok(repeatRegisterPoint(1041).includes(1043))
  scene(58)
  assert.equal(g.funds(),4)
  assert.equal(g.ore(),23)
  assert.deepEqual(fields(0,4),[0,1,0,2])
  reject([[112,1],[88,1],[116,1]]) // Fit and repair in year zero on the new Petrel.
  assert.deepEqual(activeGear(),original)
  const petrel=storedGear()
  assert.equal(petrel[0],0)
  assert.equal(petrel[7],513)
  unavailable(1041)
  reload()
  inspect()
  for(const [offset,value] of [[0,2],[4,3],[8,1],[12,3],[16,3],[20,1],[44,2],[52,2],
      [60,4],[64,3],[68,4],[76,3],[80,4],[84,4],[116,4]])invalid(offset,value)

  // A swap carries both hull histories but cannot unlock a second payout.
  const history=fields(56,8)
  assert.equal(register(60),1)
  assert.equal(register(64),2)
  assert.equal(register(68),3)
  assert.equal(register(80),3)
  repeatRegisterPoint(1042)
  scene(58)
  assert.equal(register(0),1)
  reject([[80,1],[56,1],[84,1]]) // Same edit after boarding the Petrel.
  assert.deepEqual(storedGear(),original)
  assert.deepEqual(activeGear(),petrel)
  assert.deepEqual(fields(88,8),history)
  assert.equal(g.refit_mass(),1225)
  assert.equal(g.refit_thrust(),6000)
  limits(save())
  design()
  missions()
  assert.equal(rig(12),1)
  assert.equal(rig(40),2)
  unchanged([1020])
  act(1029)
  ledger()
  unchanged([1043,1048])
  unavailable(1044)
  unchanged([1043])
  g.key(2)
  scene(58)
  unavailable(1044)
  g.key(2)
  scene(55)
  ledger()
  unchanged([1043])
  reload()
  inspect()
  unavailable(1044) // Confirmation never survives a reload.
  assert.ok(repeatRegisterPoint(1043).includes(1044))
  const sale=g.site_epoch.value
  const unsold=save()
  g.key(2)
  act(1043)
  offered()
  g.site_touch(58,1044,sale)
  assert.deepEqual(save(),unsold,'cancelled sale cannot approve a reopened offer')
  assert.ok(repeatRegisterPoint(1044).includes(1045))
  assert.equal(register(4),2)
  assert.equal(g.funds(),7)
  assert.equal(register(104),1)
  assert.equal(register(108),2)
  invalid(104,0)
  invalid(4,1)
  assert.deepEqual(storedGear(),original)
  unavailable(1044)
  unavailable(1042)
  if(!origin)fixture('sold')
  return save()
}

// Two legs on the Petrel. A distant owner cannot recover the Peregrine
// from Kestrel. A second escort at Haven spends the new opportunity.
function recover(sold,restart) {
  reload(sold)
  const original=storedGear(), history=fields(88,8)
  fly(2,restart)
  assert.equal(register(60),3)
  inspect()
  unavailable(1042)
  unavailable(1045)
  act(1047)
  scene(55)
  act(1019)
  g.key(2)
  g.key(2)
  waitTwoYears()
  assert.equal(g.year(),4)
  fly(0,restart)
  assert.deepEqual(storedGear(),original)
  assert.deepEqual(fields(88,8),history)
  assert.equal(register(60),1)
  assert.equal(register(64),4)
  assert.equal(word(3468),2)
  design()
  missions()
  act(1020)
  act(1032)
  tick(300)
  if(restart)reload()
  tick(300)
  act(1039)
  assert.equal(rig(12),2)
  assert.equal(rig(40),4)
  assert.equal(register(68),5)
  act(1029)
  ledger()
  const balance=g.funds()
  repeatRegisterPoint(1045)
  assert.equal(g.funds(),balance-4)
  assert.equal(register(4),1)
  unavailable(1045)
  if(!restart)journalDates(56)
  if(restart){
    reload()
    inspect()
  }
  act(1042)
  scene(58)
  assert.equal(register(0),0)
  if(!restart)journalDates(88)
  assert.deepEqual(activeGear(),original)
  assert.equal(g.refit_thrust(),3360)
  assert.equal(g.refit_mass(),820)
  assert.equal(register(24),2)
  assert.equal(register(44),513)
  assert.equal(register(68),3)
  assert.equal(register(100),5)
  assert.equal(register(72),2)
  invalid(72,1)
  assert.equal(register(76),4)
  assert.equal(rig(40),4)
  invalid(24,1) // Both ships' freight legs must support the pilot's last job.
  act(1047)
  missions()
  unchanged([1020,1021])
  act(1025)
  assert.equal(g.funds(),balance-5)
  assert.equal(g.refit_thrust(),4200)
  assert.equal(register(56),1)
  assert.equal(register(84),5)
  act(1029)
  act(1019)
  act(263)
  assert.equal(g.refit_thrust(),6000)
  assert.equal(g.funds(),balance-6)
  assert.equal(word(3480),1)
  reload()
  return save()
}

// The same career has different fit and escort dates on Petrel, and
// different arrival and trade dates on Peregrine. Each printed journal
// label has one value. Unrecorded events must leave their rows blank.
function checkJournals(bytes) {
  reload(bytes)
  inspect()
  g.hd.value=1
  function journal(hull) {
    offered()
    const runs=textRuns(g)
    assert.ok(runs.some(text=>text.endsWith(hull)),hull+' selected')
    const rows={}
    for (const [i,label] of runs.entries()) {
      if (!['REPAIRS','TITLE CHANGES','LAST PORT','YEAR','BUILT IN YEAR',
            'FIT YEAR','ESCORT YEAR','TRADE YEAR','REPAIR YEAR'].includes(label)) continue
      assert.ok(!Object.hasOwn(rows,label),hull+' duplicate '+label)
      rows[label]=runs[i+1]
    }
    return rows
  }
  assert.deepEqual(journal('PETREL'),{
    'REPAIRS':'0','TITLE CHANGES':'0','LAST PORT':'HAVEN','YEAR':'4',
    'BUILT IN YEAR':'2','FIT YEAR':'2','ESCORT YEAR':'4'
  })
  act(1046)
  assert.deepEqual(journal('PEREGRINE'),{
    'REPAIRS':'1','TITLE CHANGES':'2','LAST PORT':'HAVEN','YEAR':'2',
    'FIT YEAR':'2','ESCORT YEAR':'2','TRADE YEAR':'4','REPAIR YEAR':'4'
  })
  assert.deepEqual(save(),bytes,'reading both journals must preserve the recovered save')
}

// Both distant arrivals share terminal 2 with Kestrel. Check that the
// ship journal carries the arrival name back across the gate and reload.
function checkDestination(id,name) {
  reload()
  assert.equal(register(60),id)
  inspect()
  act(1046)
  g.hd.value=1
  offered()
  assert.ok(textRuns(g).includes(name),'ship log should identify '+name+' after returning')
}
function remoteLogs(bytes) {
  reload(bytes)
  fly(2,false)
  const kestrel=save()
  g.key(19)
  act(108)
  act(289)
  tick(241)
  assert.equal(g.system_id(),1)
  g.key(7)
  dock(2)
  assert.equal(register(60),13)
  g.key(1)
  act(293)
  tick(241)
  assert.equal(g.system_id(),0)
  checkDestination(13,'PELL')

  reload(kestrel)
  g.key(1)
  act(54)
  act(84)
  g.key(7)
  dock(0)
  assert.equal(register(60),5)
  g.key(1)
  act(55)
  for(let i=0;i<17;i++)g.key(6)
  g.frame(0)
  g.key(1)
  for(const id of [56,57,59,61])act(id)
  g.key(7)
  dock(2)
  g.key(1)
  act(65)
  act(67)
  tick(422)
  assert.equal(word(2600),2)
  g.key(1)
  act(68)
  act(84)
  g.key(7)
  dock(2)
  assert.equal(register(60),9)
  g.key(1)
  act(55)
  for(let i=0;i<22;i++)g.key(6)
  g.frame(0)
  g.key(1)
  act(70)
  act(72)
  tick(420)
  assert.equal(word(2600),0)
  checkDestination(9,'MERIDIAN')
}

for(const origin of [0,1]){
  const sold=trade(origin)
  const uninterrupted=recover(sold,false)
  assert.deepEqual(recover(sold,true),uninterrupted,'flight, escort and purchase must replay exactly')
  assert.equal(word(2604),origin)
  if(!origin){
    fixture('recovered')
    remoteLogs(uninterrupted)
  }
  checkJournals(uninterrupted)
}
console.log('PASS both pilots, journal dates, construction, swap, sale, repurchase, maintenance and shared job limits')
