// Two signed cross-track forces from attractive pairs. The reading is
// independent of the pilot's forecast. A direct crossing samples both.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
let g = fresh()
const dv = () => new DataView(g.memory.buffer)
const word = p=>dv().getUint32(p,true)
const put = (p,v)=>dv().setUint32(p,v,true)
const setFloat = (p,v)=>dv().setFloat64(p,v,true)
const fields = ()=>new Uint8Array(g.memory.buffer,4608,512)
const valid = ()=>assert.equal(g.survey_valid(4608,g.year()),1)
const act = id=>{g.survey_act(id);valid()}
const gate = (x,id=1,direct=1)=>{
  put(4096,id)
  put(4100,direct)
  put(44,1)
  setFloat(64,x)
}
const tick = x=>{
  setFloat(64,x)
  put(0,word(0)+1)
  g.survey_tick()
  valid()
}
const reload = ()=>{
  // Module checkpoint. Separate integration tests own the full save format.
  const snapshot = new Uint8Array(g.memory.buffer,0,8192).slice()
  g=fresh()
  new Uint8Array(g.memory.buffer).set(snapshot)
  valid()
}
assert.equal(g.survey_gap(1000,20,1060,10),1)
assert.equal(g.survey_gap(1000,20,1015,10),0)
assert.equal(g.survey_gap(1000,20,970,10),0)
assert.equal(g.survey_gap(8,0,2,1),1)
assert.equal(g.survey_gap(35,0,36,2),0)
// At z = 20 m the signed distances from the two lenses in 40 m radii
// are (0, 1) at A and (-3/2, 5/2) at B. Evaluate the bell derivative
// at those points independently of the game's profile and force exports.
const restoring = -((6/7)**4)
const diverging = 1.5*(8/11)**4 - 2.5*(24/49)**4
// Weight is 1 at the centre, 3/4 halfway out and zero at either edge.
// The fractional sample distinguishes the ship position from whole track metres.
const windowSamples = [
  [-500,0], [-250,0.75], [0,1], [125.5,1-0.251**2], [250,0.75], [500,0], [500.5,0]
]
for (const [id,scale] of [[1,0.16],[2,0.26]]) {
  for (const [buoy,centre,gradient] of [[1,1600,restoring],[2,4000,diverging]]) {
    const peak = scale * gradient
    assert.ok(Math.abs(g.survey_field(id,buoy,20)-peak) < 1e-14, 'field at 20 m, buoy '+buoy)
    for (const [dx,weight] of windowSamples) {
      gate(centre+dx,id)
      const expected = peak * weight
      const actual = g.survey_force(20)
      const label = 'system '+id+' at x = '+(centre+dx)+' m'
      assert.ok(weight === 0 ? actual === 0 : Math.abs(actual-expected) < 1e-14,
        label+' expected '+expected+' m/s², got '+actual)
      setFloat(148,20)
      setFloat(156,0)
      g.step(0)
      assert.ok(Math.abs(dv().getFloat64(156,true)-expected/60) < 1e-15, label+' after one coast tick')
    }
  }
}
g = fresh()
for(const id of [1,2,3,43677,1000000000]){
  for (const [x,sign] of [[1600,-1],[4000,1]]){
    gate(x,id)
    assert.ok(g.survey_force(0)===0)
    assert.ok(g.survey_force(1)*sign>0)
    assert.equal(g.survey_force(20),-g.survey_force(-20))
    for(let z=0;z<401;z++) assert.ok(Math.abs(g.survey_force(z))<0.35)
    // Let an unpowered vessel drift from a small displacement.
    setFloat(148,20)
    g.step(0)
    assert.ok(dv().getFloat64(156,true)*sign>0)
    setFloat(156,0)
  }
  gate(1600,id,0)
  assert.equal(g.survey_force(1),0)
}
gate(4000,0)
assert.equal(g.survey_force(20),0)
for(const id of [1,2]) {
  for(const plan of [300,301]){
    g=fresh()
    act(plan)
    const forecast=fields().slice()
    act(303)
    reload()
    assert.equal(word(4632),1)
    act(303)
    assert.deepEqual(fields(),forecast)
    const credit=g.funds()
    act(plan===300?301:300)
    assert.equal(word(4608),plan===300?35:42)
    gate(1600,id,0)
    tick(1600)
    assert.equal(word(4616),0)
    gate(1600,id)
    tick(4000)
    assert.equal(word(4620),0)
    setFloat(72,301)
    tick(1600)
    assert.equal(word(4616),0)
    setFloat(72,0)
    tick(1600)
    assert.ok(word(4616)>0)
    reload()
    assert.equal(g.funds(),credit)
    tick(4000)
    assert.equal(word(4644),id===1?36:41)
    assert.equal(word(4648),id===1?2:8)
    assert.equal(word(4656),word(4648))
    assert.equal(g.funds(),credit+60)
    const report=fields().slice()
    tick(4000)
    g.survey_draw(300)
    assert.deepEqual(fields(),report)
    for (const [p,v] of [[4608,31],[4612,0],[4616,0],[4620,1],[4624,0],[4644,11],[4648,3],[4656,0],[5116,7]]) {
      const was=word(p)
      put(p,v)
      assert.equal(g.survey_valid(4608,g.year()),0)
      put(p,was)
    }
    put(44,2)
    act(302)
    act(304)
    assert.equal(word(4636),id)
    assert.equal(word(4608),0)
    act(plan)
    gate(1600,id)
    tick(1600)
    g.survey_time(0,1)
    tick(4000)
    assert.equal(word(4620),0)
    tick(1600)
    tick(4000)
    assert.equal(g.funds(),credit+60)
  }
}
console.log('PASS opposing lens gradients, detour, two forecasts, null report, epoch and one funded payout')
