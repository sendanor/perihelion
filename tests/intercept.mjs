// Prototype comparison only. Fly real home traffic with public controls,
// sampling the same position each tick that the camera will see.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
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
const code=moduleAt(process.env.GAME_WASM || 'dist/game.wasm')
const patrol=new WebAssembly.Instance(moduleAt(process.env.INTERCEPT_WASM || 'build/intercept.wasm')).exports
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
function track(level,turn,rejoin=false) {
  let g=restore(readFileSync(level===1?'build/ship-pre-pursuit.sav':'build/ship-pre-navy.sav'))
  let m=new DataView(g.memory.buffer)
  const port=m.getUint32(44,true), law=m.getUint32(7103616,true)
  assert.equal(port,level===1?3:1)
  assert.equal(law,level)
  let launch=-1,hit=-1,closest=Infinity
  for(let n=0;n<8000 && g.scene.value===1;n++){
    const range=g.range()
    assert.equal(patrol.sortie(port,0,range),0,'no patrol for a civilian')
    if(launch<0 && patrol.sortie(port,law,range))launch=n
    const age=launch<0?-1:n-launch
    // Restore the ship after returning to pilot guidance. The test owns
    // the launch clock until the campaign gains a dispatch record.
    if(rejoin && age===600) {
      g=restore(new Uint8Array(g.memory.buffer,5440000,g.pack()).slice())
      m=new DataView(g.memory.buffer)
    }
    if(age>=0 && age<1800){
      const p=[64,72,148].map(a=>m.getFloat64(a,true))
      const distance=Math.hypot(...p.map((x,i)=>x-patrol.axis(port,law,age,i)))
      closest=Math.min(closest,distance)
      const contact=patrol.contact(port,law,age,...p)
      assert.equal(Boolean(contact),distance<=(level===1?160:240))
      if(hit<0 && contact)hit=age
    }
    // Turn for one second, burn sideways for 6.5 s, then resume guidance.
    if(turn && age===450)g.key(7)
    g.update(!turn || age<0 ? 0 : age<60 ? turn : age<450 ? 4 : 0)
  }
  assert.ok(launch>0)
  assert.equal(g.scene.value,56,'current game still intercepts at the berth')
  return {hit,closest,launch}
}
for(const level of [1,2]) {
  const direct=track(level,0)
  assert.ok(direct.hit>=720 && direct.hit<1080,'12 to 18 seconds to react')
  const yaw=track(level,1),pitch=track(level,16)
  assert.equal(yaw.hit<0,level===1,'same yaw clears police but enters Navy reach')
  assert.equal(pitch.hit,-1)
  assert.deepEqual(track(level,16,true),pitch)
  console.log('PASS route prototype', {level,warningTicks:direct.hit,yaw:Math.round(yaw.closest),pitch:Math.round(pitch.closest)})
}
