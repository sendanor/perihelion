// PANEL04. Start with a real request and lose only its incoming response.
// Recompile one compact test unit. Never change the package or its inputs.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {digest} from '../scripts/assets.mjs'
import {link} from '../scripts/link.mjs'
import {gameImports} from '../scripts/modules.mjs'
import {createBuildScratch} from '../scripts/test-scratch.mjs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const read=name=>readFileSync(join('build',name))
const game=read('game.wasm')
const seed=read('mayday-clear.sav')

function interrupt(){
  const parts=Object.entries(JSON.parse(read('game.link.json'))).map(([name,definitions])=>
    ({definitions,bytes:read(name),source:read(name.replace(/\.wasm$/,'.watt')).toString()}))
  assert.ok(link(parts).equals(game),'unaltered parts must reproduce this game')
  // Preserve the actual path calculation. On the reply tick only, the pilot
  // cannot hear either Mist directly or Kite. Leave the outgoing call and
  // the Mist-to-Kite leg intact. The ordinary state machine decides the result.
  const body=/^\(func \$aid_uplink\(.* call \$may_leg\)$/m
  const owners=parts.filter(p=>body.test(p.source))
  assert.equal(owners.length,1,'expected one compact receiver definition')
  const [unit]=owners
  const gate=' i32.const 0 i32.const 0 i32.load i32.const 5241 i32.ne'+
    ' call $aid_stage i32.const 1 i32.ne i32.or'+
    ' global.get $aid i32.load offset=12 i32.const 60 i32.ne i32.or select)'
  const scratch=createBuildScratch('receiver')
  try{
    const path=name=>join(scratch.dir,name)
    for(const lib of gameImports)copyFileSync('build/'+lib+'.watt',path(lib+'.watt'))
    const entry=path('receiver.watt'),output=path('receiver.wasm')
    writeFileSync(entry,unit.source.replace(body,line=>line.slice(0,-1)+gate),{flag:'wx'})
    const env={WATT_COMPILER_FUEL:'1000000000',...process.env,LLVM_PROFILE_FILE:path('compiler-%p.profraw')}
    delete env.WATT_BUILD_CACHE_DIR
    execFileSync(env.WATT||'watt',['build',entry,'-o',output],{env,stdio:['ignore','inherit','inherit',scratch.fd]})
    unit.bytes=readFileSync(output)
    const result=link(parts)
    assert.ok(!result.equals(game))
    console.log('Receiver probe',digest(result),'game',digest(game),'seed',digest(seed))
    return result
  }finally{scratch.close()}
}

const healthy=new WebAssembly.Module(game)
const fault=new WebAssembly.Module(interrupt())
function load(code,save){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,save)
  assert.ok(Buffer.from(snapshot(g)).equals(save))
  assert.equal(g.scene.value,1)
  g.request()
  g.sound()
  return g
}
function report(g,stage){
  const prior=snapshot(g)
  assert.equal(g.aid_stage(),stage)
  assert.equal(g.aid_link(),2,'Kite is reachable again')
  assert.equal(g.funds(),2)
  assert.equal(g.berth_status(),-1)
  assert.equal(new DataView(g.memory.buffer).getUint32(100,true),0)
  g.key(25)
  g.hd.value=1
  g.frame(0)
  assert.deepEqual(actionIds(g),[1140,1143])
  const text=textRuns(g).join(' ')
  assert.match(text,stage===6?/CONTACT LOST/:/COPY, PILOT. FLYING TO YOUR POSITION/)
  assert.doesNotMatch(text,stage===6?/FLYING TO YOUR POSITION|COPY, PILOT|ACCEPT FUEL|ALONGSIDE/:/CONTACT LOST|ACCEPT FUEL/)
  g.touch_action(66,1140)
  assert.equal(g.scene.value,1)
  assert.deepEqual(snapshot(g),prior)
}

const live=load(healthy,seed),deaf=load(fault,seed)
for(let t=5181;t<=5240;t++){
  for(const g of [live,deaf]){
    assert.equal(new DataView(g.memory.buffer).getUint32(0,true),t)
    assert.equal(g.aid_stage(),1)
    assert.equal(g.aid_link(),2)
    assert.equal(g.request(),0)
  }
  assert.deepEqual(snapshot(live),snapshot(deaf))
  live.update(0)
  deaf.update(0)
}
// TODO(PANEL02): Compare a delivered and a lost Mist reply with the same relay. Preserve uncertainty and the observation date.
for(const [g,stage] of [[live,2],[deaf,6]]){
  assert.equal(g.request(),1,'both outcomes checkpoint the report')
  assert.equal(g.sound(),3,'the local status cue alone is not a reply')
  const receipt=Buffer.from(snapshot(g))
  assert.equal(receipt.readUInt32LE(0),5241)
  const cold=load(healthy,receipt)
  for(const branch of [g,cold]){
    report(branch,stage)
    branch.update(0)
    assert.equal(new DataView(branch.memory.buffer).getUint32(0,true),5242)
    report(branch,stage)
  }
  assert.deepEqual(snapshot(g),snapshot(cold))
  if(process.argv.includes('--fixtures'))writeFileSync('build/mayday-receiver-'+stage+'.sav',receipt)
  console.log('PASS C5241 stage',stage,digest(receipt),'live and cold, C5242',digest(snapshot(g)))
}
