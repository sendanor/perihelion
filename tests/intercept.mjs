// Compare public flight controls and campaign dispatch against the independent
// patrol module, including a full export and restore before contact.
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {checkPatrolFrame} from './dispatch-frame.mjs'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const sibling='../watt/target/debug/watt'
const cli=process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
if(!process.env.INTERCEPT_WASM) {
  for(const args of [['build','-o','build/intercept.wasm'],['test'],['lint','--strict']]){
    execFileSync(cli,[args[0],'src/intercept.watt',...args.slice(1)],{
      stdio:'inherit',env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
    })
  }
}
const moduleAt=file=>new WebAssembly.Module(readFileSync(file))
const code=moduleAt(process.env.GAME_WASM || 'build/game.wasm')
const patrol=new WebAssembly.Instance(moduleAt(process.env.INTERCEPT_WASM || 'build/intercept.wasm')).exports

// The two flight saves pair Haven with police and Kestrel with the Navy.
// Check both patrols at both ports using fixed inspection points in metres.
// Deriving these from axis() would let the same direction error pass twice.
function checkInspectionPoints(name,api) {
  for(const [port,law,x,y,z,radius] of [
    [1,1,4200,-40,-24,160],
    [3,1,1400, 40,-24,160],
    [1,2,3840,-40, 64,240],
    [3,2,1760, 40, 64,240]
  ]){
    const label=`${name} port ${port} law ${law}`
    assert.equal(api.contact(port,law,1799,x,y,z+radius),1,label+' on the boundary')
    assert.equal(api.contact(port,law,1799,x,y,z+radius+1),0,label+' one metre outside')
    assert.equal(api.contact(port,law,1800,x,y,z),0,label+' expired at the centre')
  }
}
checkInspectionPoints('patrol',patrol)
checkInspectionPoints('game',new WebAssembly.Instance(code).exports)

function restore(bytes) {
  const g=new WebAssembly.Instance(code).exports
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.equal(g.scene.value,1)
  return g
}
const save=g=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
function reject(g,offset,value){
  const before=save(g),bytes=before.slice()
  const data=new DataView(bytes.buffer)
  data.setUint32(bytes.length-4100+3932+offset,value,true)
  reseal(bytes)
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length),0,'reject staged dispatch offset '+offset+' = '+value)
  assert.deepEqual(save(g),before)
}
function track(level,turn,rejoin=false) {
  let g=restore(readFileSync(level===1?'build/ship-pre-pursuit.sav':'build/ship-pre-navy.sav'))
  let m=new DataView(g.memory.buffer)
  const word=addr=>m.getUint32(addr,true)
  const port=word(44),law=word(7103616),escapes=word(7103632)
  assert.equal(g.sortie(2,law,0),0,'never dispatch on a docked code')
  assert.equal(g.contact(port,law,1800,0,0,0),0,'expired patrol cannot intercept')
  assert.equal(port,level===1?3:1)
  assert.equal(law,level)
  let launch=-1,hit=-1,closest=Infinity
  for(let n=0;n<8000 && (word(44)&1);n++){
    const range=g.range()
    assert.equal(patrol.sortie(port,0,range),0,'no patrol for a civilian')
    if(launch<0 && patrol.sortie(port,law,range))launch=n
    const age=launch<0?-1:n-launch
    if(rejoin && [0,600,1801].includes(age)) {
      const prior=save(g)
      g=restore(prior)
      m=new DataView(g.memory.buffer)
      assert.deepEqual(save(g),prior,'resume preserves flight and launch clock')
    }
    if(!turn && age===570){
      checkPatrolFrame(code,save(g),age,level)
      if(process.argv.includes('--fixtures'))writeFileSync(level===1?'build/dispatch-police.sav':'build/dispatch-navy.sav',save(g))
    }
    if(age>=0 && age<1800){
      assert.equal(g.dispatch_age(),age)
      const p=[64,72,148].map(a=>m.getFloat64(a,true))
      const distance=Math.hypot(...p.map((x,i)=>x-patrol.axis(port,law,age,i)))
      closest=Math.min(closest,distance)
      const contact=patrol.contact(port,law,age,...p)
      assert.equal(Boolean(contact),distance<=(level===1?160:240))
      if(contact){
        assert.equal(g.scene.value,56)
        assert.equal(word(7103936),2)
        assert.equal(word(7103612),level+2)
        reject(g,4,1)
        reject(g,0,word(0))
        hit=age
        break
      }
      assert.equal(g.dispatch_level(),level)
      if(age===600 && !turn){
        reject(g,0,word(0)+1)
        reject(g,-3932-4096-872,1) // Echo sector, outside the home lane
        for(const phase of [0,2,3,5])reject(g,4,phase)
        reject(g,8,3-level)
        reject(g,12,4-port)
      }
    } else assert.equal(g.dispatch_level(),0)
    assert.equal(g.scene.value,1)
    // Turn for one second, burn sideways for 6.5 s, then resume guidance.
    if(turn && age===450)g.key(7)
    g.update(!turn || age<0 ? 0 : age<60 ? turn : age<450 ? 4 : 0)
  }
  assert.ok(launch>0)
  if(hit<0) {
    assert.equal(g.scene.value,1,'no repeat interception at the berth')
    assert.equal(word(44),port===3?0:2)
    assert.equal(word(7103936),0)
    assert.equal(word(7103616),law,'evasion does not clear a warrant')
    assert.equal(word(7103632),escapes+1,'credit exactly one evasion')
    restore(save(g))
  }
  return {hit,closest,launch,save:save(g)}
}
for(const level of [1,2]) {
  const direct=track(level,0)
  assert.ok(direct.hit>=720 && direct.hit<1080,'12 to 18 seconds to react')
  const yaw=track(level,1),pitch=track(level,16)
  assert.equal(yaw.hit<0,level===1,'same yaw clears police but enters Navy reach')
  assert.equal(pitch.hit,-1)
  assert.deepEqual(track(level,16,true),pitch)
  assert.deepEqual(track(level,0,true),direct)
  console.log('PASS in-flight dispatch', {level,warningTicks:direct.hit,yaw:Math.round(yaw.closest),pitch:Math.round(pitch.closest)})
}
