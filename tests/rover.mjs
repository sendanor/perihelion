// The only player-operated rover journey starts with a real landing and has
// continuous terrain motion, physical sample pickup, return and boarding.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {reseal} from './save-envelope.mjs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const ship=7102304,plot=7102560
const view=g=>new DataView(g.memory.buffer)
const xyz=g=>Array.from(flight(g).slice(0,3))
const roverXY=g=>Array.from(new Float32Array(g.memory.buffer,ship+132,2))
const mode=g=>view(g).getUint32(ship+148,true)
const sample=(g,site)=>view(g).getUint8(plot+site*512+362)
const reserveRecord=g=>new Uint8Array(g.memory.buffer,3300,92).slice()
const assertEmpty=g=>assert.deepEqual(reserveRecord(g),new Uint8Array(92))
const labels=g=>{g.hd.value=1;g.frame(100);return textRuns(g).join(' ')}
function act(g,id){
  g.frame(100)
  assert(actionIds(g).includes(id),'Missing action '+id+' in '+g.scene.value+' from '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
function cold(bytes){
  const g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes,'exact cold restore')
  g.hd.value=1
  return g
}
function berth(g){
  g.boot(0)
  for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
  for(let n=0;n<7500&&view(g).getUint32(44,true)!==2;n++)g.update(0)
  assert.equal(view(g).getUint32(44,true),2)
  g.key(1)
  for(let n=0;n<180;n++)g.update(0)
  g.hd.value=1
}
function survey(g){
  g.key(19)
  act(g,101);act(g,111);act(g,114)
  assert.equal(g.quarry_access(1),1)
  return snapshot(g)
}
let g=fresh()
for(const name of ['rover_act','rover_draw','rover_valid','rv_flux','rv_reserve','rv_filters','rv_fabricate'])
  assert(!Object.hasOwn(g,name),'retired minigame export '+name)
berth(g)
const claimed=survey(g),budget=g.funds()
assert.equal(claimed[28],4)
assert.match(labels(g),/LAND \/ DRIVE ROVER/)
assert(!actionIds(g).includes(107))
assert(!actionIds(g).some(id=>id>=240&&id<=251))
for(const id of [107,240,244,245,246,251])g.touch_action(17,id)
assert.equal(g.scene.value,17)
assert.deepEqual(snapshot(g),claimed,'stale old commands do nothing')
assertEmpty(g)
// Each word of the removed record is reserved. A checksum-valid nonzero
// record must not alter an active career or be interpreted as a rover.
const start=claimed.length-644+100
for(let n=0;n<92;n+=4){
  const bad=claimed.slice()
  bad[start+n]=1
  reseal(bad)
  assert.equal(importSave(g,bad),0,'Accepted former stepped record word '+n)
  assert.deepEqual(snapshot(g),claimed)
}
g=fresh();g.boot(-1)
assert.match(labels(g),/OLD\/INVALID SAVE. START A NEW FLIGHT./)
assert(!actionIds(g).includes(1),'unreadable local save must not offer Continue')
assert.equal(g.request(),0,'startup must not erase the unreadable local save')
// Optional genuine old build: obtain a real old save by actually taking
// its discarded action and first step, rather than fabricating a schema.
if(process.env.FIELD_ROVER_CONTROL){
  const old=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.FIELD_ROVER_CONTROL))).exports
  continueSave(old,claimed)
  old.key(19);act(old,101);act(old,107);act(old,240)
  assert.equal(old.scene.value,21)
  const legacy=snapshot(old)
  assert.notDeepEqual(legacy,claimed)
  g=cold(claimed)
  assert.equal(importSave(g,legacy),0)
  assert.deepEqual(snapshot(g),claimed)
}
for(const site of [0,1]){
  g=cold(claimed)
  g.touchUI.value=site
  g.key(19);act(g,101);act(g,930)
  assert.equal(g.scene.value,48)
  assert.equal(stage(g),0)
  act(g,994+site);act(g,931+site)
  assert.equal(stage(g),1)
  assert.equal(tick(g),0)
  const origin=xyz(g)
  let steps=0
  for(;steps<600;steps++)g.update(0)
  assert.equal(stage(g),1)
  assert.equal(tick(g),600)
  assert.notDeepEqual(xyz(g),origin,'not teleported to the destination')
  g=cold(snapshot(g))
  for(;steps<6000&&stage(g)===1;steps++)g.update(0)
  assert.equal(stage(g),3)
  assert.equal(tick(g),site?4157:3368)
  const touchdown=xyz(g)
  assert.equal(g.funds(),budget,'landing never takes a fieldwork fee')
  assertEmpty(g)
  act(g,970)
  assert.equal(g.scene.value,51)
  assert.equal(stage(g),7)
  const initial=roverXY(g)
  for(let n=0;n<120;n++)g.update(4)
  assert(Math.hypot(...roverXY(g).map((v,i)=>v-initial[i]))>10)
  assert.deepEqual(xyz(g),touchdown,'rover moves, not the parked lander')
  g=cold(snapshot(g))
  assert.equal(g.scene.value,51)
  act(g,973)
  let driving=0
  while(mode(g)&&driving++<6000){
    const old=roverXY(g)
    g.update(0)
    assert(Math.hypot(...roverXY(g).map((v,i)=>v-old[i]))<=.201)
    if(driving===200)g=cold(snapshot(g))
  }
  assert.equal(mode(g),0)
  assert.equal(sample(g,site),2)
  assert.equal(g.funds(),budget+1,'real field kit reward, not old 2/4 credit ledger')
  act(g,973)
  for(let n=0;n<6000&&mode(g);n++)g.update(0)
  assert.equal(mode(g),0)
  assert.equal(g.funds(),budget+1,'cannot collect twice')
  act(g,971)
  assert.equal(stage(g),3)
  act(g,936)
  for(let n=0;n<6000&&stage(g)===2;n++)g.update(0)
  assert.equal(stage(g),4)
  act(g,1181)
  assert.equal(stage(g),0)
  assert.equal(g.scene.value,17)
  assertEmpty(g)
  const archived=snapshot(g)
  g=cold(archived)
  assert.equal(sample(g,site),2)
  assert.equal(g.funds(),budget+1)
  assertEmpty(g)
  console.log('PASS actual continuous',site?'Cape':'Coast','descent, physical drive, sample, aboard return, ascent, reload')
}
console.log('PASS no retired minigame controls/exports, old fieldwork rejects without overwrite and valid saves persist')
// The real rover was never the old stepped renderer. Against a frozen old
// binary, the unchanged physical route and its sky/terrain should match
// byte-for-byte; only the retired menu and its saves differ.
if(process.env.FIELD_ROVER_CONTROL){
  const beforeModule=new WebAssembly.Module(readFileSync(process.env.FIELD_ROVER_CONTROL))
  const frameBytes=g=>{
    g.hd.value=0
    g.frame(100)
    return new Uint8Array(g.memory.buffer,65536,640*360*4).slice()
  }
  for(const site of [0,1]){
    const before=new WebAssembly.Instance(beforeModule).exports
    continueSave(before,claimed)
    const after=cold(claimed)
    for(const pilot of [before,after]){
      pilot.key(19)
      act(pilot,101);act(pilot,930);act(pilot,994+site);act(pilot,931+site)
    }
    const compare=(stageName)=>{
      assert.deepEqual(snapshot(after),snapshot(before),stageName+' save')
      assert.deepEqual(frameBytes(after),frameBytes(before),stageName+' sky/terrain pixels')
    }
    compare('orbit')
    for(let n=0;n<600;n++)for(const p of [before,after])p.update(0)
    compare('descending')
    for(let n=0;n<6000&&stage(before)===1;n++)for(const p of [before,after])p.update(0)
    assert.equal(stage(after),3)
    compare('touchdown')
    for(const p of [before,after])act(p,970)
    compare('rover deployed')
    for(let n=0;n<120;n++)for(const p of [before,after])p.update(4)
    compare('rover moving')
  }
  console.log('PASS 10 exact old/new physical route saves and full 640x360 RGBA frames')
}

// Optional compatibility gate for the current frozen release's actual
// generated saves. Unaffected careers must still unpack and repack
// exactly; former grid records must fail closed without changing an
// already valid career. Read all saved fixtures rather than cherry-pick.
if(process.env.FIELD_ROVER_FIXTURES){
  assert(process.env.FIELD_ROVER_CONTROL,'Provide the frozen matching control Wasm')
  const beforeModule=new WebAssembly.Module(readFileSync(process.env.FIELD_ROVER_CONTROL))
  const directory=process.env.FIELD_ROVER_FIXTURES
  const files=readdirSync(directory).filter(name=>name.endsWith('.sav')).sort()
  assert(files.length>0,'Expected actual frozen save fixtures')
  let accepted=0,rejected=0
  for(const name of files){
    const bytes=new Uint8Array(readFileSync(join(directory,name)))
    const before=new WebAssembly.Instance(beforeModule).exports
    assert.equal(importSave(before,bytes),1,'Frozen control '+name)
    assert.deepEqual(snapshot(before),bytes,'Frozen exact '+name)
    const retired=reserveRecord(before).some(value=>value!==0)
    if(retired){
      const after=cold(claimed)
      assert.equal(importSave(after,bytes),0,'Retired grid data '+name)
      assert.deepEqual(snapshot(after),claimed,'Rejected data changed active career '+name)
      rejected++
    }else{
      const after=fresh()
      assert.equal(importSave(after,bytes),1,'Valid current career '+name)
      assert.deepEqual(snapshot(after),bytes,'Current exact '+name)
      accepted++
    }
  }
  console.log('PASS frozen fixture compatibility: '+accepted+' exact unaffected, '+rejected+' retired-grid rejected')
}
