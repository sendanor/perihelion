// Earn one ship identity. Compare three fairings on the same pair of legs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {actionIds} from './game-io.mjs'
import { reseal } from './save-envelope.mjs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p=>new DataView(g.memory.buffer).getUint32(p,true)
const save = ()=>new Uint8Array(g.memory.buffer,1024,g.snapshot()).slice()
const load = data=>{
  new Uint8Array(g.memory.buffer,1024,data.length).set(data)
  return g.resume(data.length)
}
const restore = data=>{
  g = fresh()
  assert.equal(load(data),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),data)
}
function rejectKiteChecks(snapshot,{due,checks,remote},wrong,reason) {
  const live=save()
  const bad=snapshot.slice()
  // The active hull sits at +260 in the 640-byte v4 charter before the file checksum.
  assert.equal(bad[28],4)
  const refit=new DataView(bad.buffer,bad.length-640-4+260,28)
  assert.equal(refit.getUint32(0,true),2,'Kite fairing')
  assert.equal(refit.getUint32(4,true),due)
  assert.equal(refit.getUint32(8,true),1,'first leg to Haven')
  assert.equal(refit.getUint32(16,true),checks)
  assert.equal(refit.getUint32(20,true),remote)
  refit.setUint32(16,wrong,true)
  reseal(bad)
  assert.equal(load(bad),0,reason)
  assert.deepEqual(save(),live,'rejected history must preserve the active career')
}
const refuse = id=>{
  const before = save()
  g.refit_act(id)
  assert.deepEqual(save(),before)
}
const key = k=>{g.frame(1000);g.key(k)}
const inspectYard=()=>{
  const before=save()
  key(19)
  new Uint8Array(g.memory.buffer,10000,640).fill(0)
  g.frame(1000)
  for(let p=10000;p<10640;p+=20)if(word(p+16)===106){
    const x=word(p)+4,y=word(p+4)+4
    g.pointer(x,y,1)
    g.pointer(x,y,2)
    break
  }
  assert.equal(g.scene.value,22)
  g.hd.value=1
  g.frame(1000)
  assert.equal(g.film_width.value,640)
  const detail=new Uint32Array(g.memory.buffer,7340032,640*472)
  const first=detail.slice()
  assert.ok(first.some((c,i)=>i%2 && c!==first[i-1]))
  g.frame(4200)
  assert.ok(detail.some((c,i)=>c!==first[i]))
  g.frame(1000)
  assert.ok(detail.every((c,i)=>c===first[i]))
  g.hd.value=0
  key(2);key(2)
  assert.equal(g.scene.value,1)
  assert.deepEqual(save(),before,'looking at the hull cannot buy or repair it')
}
const fly = port=>{
  key(7)
  const now=word(0)
  for(let i=0;i<8000 && word(44)!==port;i++) g.update(0)
  assert.equal(word(44),port)
  return word(0)-now
}
const launch = ()=>{
  const berth=word(44),before=save(),cash=g.funds(),tick=word(0)
  const pose=()=>[64,72,148,80,88,156].map(p=>new DataView(g.memory.buffer).getFloat64(p,true))
  const parked=pose()
  assert.ok(berth===0||berth===2)
  key(1)
  key(4)
  g.frame(1000)
  assert.equal(actionIds(g)[g.actionFocus.value],berth===2?53:60)
  key(1)
  g.frame(1000)
  // Both ordinary corridor directions now require a fresh deliberate Undock.
  assert.equal(g.scene.value,10)
  assert.deepEqual(actionIds(g),[64,84])
  assert.equal(g.actionFocus.value,0)
  assert.equal(word(44),berth)
  assert.deepEqual(save(),before,'route preview changed the berth or career')
  key(4)
  key(1)
  assert.equal(g.scene.value,1)
  assert.ok(word(44)&1)
  assert.equal(word(44),berth===2?3:1)
  assert.deepEqual(pose(),parked,'Undock moved the ship instantly')
  assert.equal(word(0),tick)
  assert.equal(g.funds(),cash,'departure paid freight before arrival')
}

g.boot(0)
for(let i=0;i<4;i++) key(1)
fly(2)
key(1)
for(let i=0;i<180;i++) g.update(0)
refuse(260)
g.frontier_init()
assert.equal(g.refit_mass(),1000)
assert.equal(g.funds(),2)
refuse(261)
refuse(262)
refuse(263)
for(const id of [110,114,115,115]) g.quarry_act(id)
assert.ok(g.funds()>=4)
const starting = save()
const legs = []
for(const kit of [0,1,2]) {
  restore(starting)
  if(kit) g.refit_act(259+kit)
  assert.equal(g.refit_mass(),[1000,900,780][kit])
  assert.equal(g.refit_thrust(),6000)
  assert.equal(g.refit_valid(3460),1)
  if(kit) { refuse(260);refuse(261) }
  inspectYard()
  const fitted = save()
  launch()
  refuse(262)
  g.update(4)
  assert.ok(Math.abs(g.speed()-6000/(60*g.refit_mass()))<1e-10)
  restore(fitted)
  launch()
  const out=fly(0)
  assert.equal(word(3468),1)
  assert.equal(g.refit_thrust(),kit===2?4200:6000)
  inspectYard()
  const haven=save()
  restore(haven)
  if(kit===2){
    const money=g.funds()
    g.refit_act(263)
    assert.equal(g.refit_thrust(),6000)
    assert.equal(g.funds(),money-1)
    refuse(263)
    const paid=save()
    restore(paid)
    refuse(263)
    rejectKiteChecks(haven,{due:1,checks:0,remote:0},1,'a pending inspection cannot count as completed')
    restore(haven)
    rejectKiteChecks(paid,{due:0,checks:1,remote:1},0,'paid remote service requires a completed inspection')
  } else refuse(263)
  launch()
  legs.push([out,fly(2)])
  assert.equal(g.refit_thrust(),6000)
  assert.equal(word(3468),2)
  assert.equal(word(3472),kit?2:0)
  const balance = g.funds()
  if(kit) g.refit_act(262)
  refuse(262)
  restore(save())
  assert.equal(g.funds(),balance+kit)
  assert.equal(g.refit_mass(),1000)
  assert.equal(word(3468),2)
  assert.equal(word(3472),0)
  assert.equal(word(3484),kit?1:0)
}
assert.ok(legs[2][0]<legs[1][0] && legs[1][0]<legs[0][0])
assert.ok(legs[1][1]<legs[2][1])
assert.deepEqual([0,1].flatMap(remote=>[0,1].map(kit=>g.refit_quote(kit,remote))),[220,180,230,260])
const clean=save()
new DataView(g.memory.buffer).setUint32(3464,1,true)
const bad=save()
restore(clean)
assert.equal(load(bad),0)
assert.deepEqual(save(),clean)
console.log('PASS KV-17, dry masses, service, sale and ledger. Outbound and return ticks',legs)
