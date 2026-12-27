// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Execute from the game root. Only the comparison binary is pinned to v47.
// No campaign edit, deployment, refitting, warning or new loss model.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const berth=file(process.env.P0_BERTH||'build/land-berth.sav')
const [old,current]=[process.env.P0_CONTROL||'build/v47.wasm',process.env.GAME_WASM||'build/game.wasm'].map(fileName=>file(fileName))
assert.equal(digest(old),'414b804418592d533ed99a8ede88695f59010786cc141f2fa63d8e0d192563bd')
assert.equal(digest(berth),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
if(process.env.P0_WASM_SHA)assert.equal(digest(current),process.env.P0_WASM_SHA)
const modules=[old,current].map(binary=>new WebAssembly.Module(binary))
for(const m of modules)assert.deepEqual(WebAssembly.Module.imports(m),[])
const names=modules.map(m=>WebAssembly.Module.exports(m).map(x=>x.name+' '+x.kind))
for(const n of names[0])assert.ok(names[1].includes(n),'lost export '+n)
console.log('P0',digest(current),'berth',digest(berth),'additional exports',names[1].filter(n=>!names[0].includes(n)))
const from=(m,bytes)=>{
  const g=new WebAssembly.Instance(m).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
  return g
}
function draw(g){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).join(' ')
}
function act(g,id){
  draw(g)
  assert.ok(actionIds(g).includes(id),'not offered '+id)
  g.touch_action(g.scene.value,id)
}
// Independently reconstruct the tangent wind profile, density and air-relative
// drag work at the tick's measured weather phase and local intensity.
function predict(g,wind=true){
  const [x,y,z,vx,vy,vz]=flight(g)
  const r=Math.sqrt(x*x+(y*y+z*z)),f=Math.max(0,Math.min(1,1-(r-10000)/1200))
  const a=(g.wx_time()%240)/120,k=wind?(g.wx_intensity()/1000)*(14+10*(a*(2-a)))/r:0
  const u=vx-f*(k*z),w=vz-f*(-k*x)
  const v=Math.sqrt(u*u+(vy*vy+w*w))
  return .999*flight(g)[13]+(.00012*(v*(f*f)))*(v*v)/60
}
let comparisons=0,files=0,negative=0,missed=0
for(const site of [0,1])for(const delay of [0,2]){
  const pair=modules.map(m=>from(m,berth))
  let [ref,g]=pair
  function equal(){
    assert.deepEqual(snapshot(g),snapshot(ref))
    assert.equal(draw(g),draw(ref))
    files++
  }
  for(const p of pair){
    p.key(19)
    for(const id of [101,930,994+site,...Array(delay).fill(1182)])act(p,id)
  }
  equal()
  const plan=draw(g),quoted=Number(plan.match(/AUTO LIFT \/ FUEL OK LIFT PEAK (\d+)/)?.[1])
  for(const p of pair)act(p,931+site)
  const peaks=[]
  let gust=0
  for(const [active,expected,end] of [[1,3,site?4157:3368],[2,4,site?7137:6348]]){
    assert.equal(stage(g),active)
    let top=flight(g)[13]
    const before=flight(g)[12]
    while(stage(g)===active&&tick(g)<end){
      const thermal=predict(g),dropWind=predict(g,false),prior=flight(g)[13]
      g.update(0)
      ref.update(0)
      assert.equal(flight(g)[13],thermal,'heat at tick '+tick(g))
      if(thermal!==dropWind)gust++
      assert.ok(Buffer.from(g.memory.buffer,7102304,208).equals(Buffer.from(ref.memory.buffer,7102304,208)))
      comparisons++
      top=Math.max(top,thermal)
      if(tick(g)===end-1){
        equal()
        g=from(modules[1],snapshot(g))
      }
      if(stage(g)===4){
        // The v44 no-op rule is a deliberate wrong control here.
        assert.notEqual(thermal,prior)
        missed++
      }
    }
    assert.deepEqual([stage(g),tick(g)],[expected,end])
    equal()
    peaks.push([top,before-flight(g)[12]])
    if(expected===3){
      assert.ok(draw(g).includes('LIFT PEAK '+quoted))
      act(g,936)
      act(ref,936)
    }
  }
  assert.equal(quoted,Math.ceil(peaks[1][0]))
  if(delay)assert.ok(gust>0)
  else assert.equal(gust,0)
  negative+=gust
  console.log('PASS',site,delay*10,'minutes',JSON.stringify({peaks,gust,quoted,save:digest(snapshot(g))}))
}
assert.equal(missed,4)
console.log('PASS',JSON.stringify({comparisons,files,droppedWind:negative,missedFinalHeat:missed}))
