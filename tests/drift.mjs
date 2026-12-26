// Two packet runs from the same home save. Compare the quiet passage,
// exact alert ticks and the independent drone burn to a circular solution.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const mod = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(mod).exports
let g = fresh()
const mem = () => new DataView(g.memory.buffer)
const word = p=>mem().getUint32(p,true)
const real = p=>mem().getFloat64(p,true)
const save = ()=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const resume = bytes=>{
  g=fresh()
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  assert.equal(g.unpack(bytes.length),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),bytes)
}
const choose = id=>{
  new Uint8Array(g.memory.buffer,10000,640).fill(0)
  g.frame(0)
  for(let p=10000;p<10640;p+=20) if(word(p+16)===id){
    const x=word(p)+4, y=word(p+4)+4
    g.pointer(x,y,1)
    g.pointer(x,y,2)
    return
  }
  assert.fail('missing button '+id)
}
const steps = n=>{while(n-->0)g.update(0)}
const check = ()=>assert.equal(g.drift_valid(4416,g.year()),1)
const invalid = (p,value)=>{
  const old=word(p)
  mem().setUint32(p,value,true)
  assert.equal(g.drift_valid(4416,g.year()),0)
  mem().setUint32(p,old,true)
}
g.boot(0)
for(let i=0;i<4;i++){g.frame(0);g.key(1)}
g.key(7)
for(let i=0;i<7500 && word(44)!==2;i++)steps(1)
g.key(1)
steps(180)
g.key(19)
choose(108)
choose(282)
const origin=save()
const launch = route=>{
  resume(origin)
  g.drift_act(route)
  check()
  g.key(19)
  choose(108)
  choose(285)
  choose(288)
  steps(240)
  assert.equal(g.system_id(),3)
  g.key(7)
}
const state = ()=>[word(0),word(44),word(100),word(104),word(108),real(64),real(80)]
const reach = t=>{
  steps(t-word(4424))
  assert.equal(word(4424),t)
  check()
}
// Start warp one tick into the passage. Even a partial update must stop.
const warpTo = t=>{
  steps(1)
  g.key(10)
  steps(Math.ceil((t-word(4424))/2))
  assert.equal(word(4424),t)
  check()
}
launch(582)
steps(3300)
assert.equal(word(4424),0)
const quiet=state(), base=g.funds()
launch(580)
warpTo(720)
// Hold the camera and simulation fixed. Only the projected Osprey changes.
const view = phase=>{
  mem().setUint32(4436,phase,true)
  g.frame(1000)
  return new Uint8Array(g.memory.buffer,65536+640*90*4,640*140*4).slice()
}
const approach=view(720)
assert.notDeepEqual(view(2400),approach)
assert.deepEqual(view(720),approach)
steps(1)
assert.equal(word(4424),721)
reach(1019)
assert.equal(word(4416),1)
reach(1020)
assert.equal(word(4416),2)
g.key(11)
assert.equal(word(4428),0)
warpTo(1800)
warpTo(2100)
g.key(11)
steps(1200)
assert.equal(word(4428),0)
assert.deepEqual(state(),quiet)
assert.equal(g.funds(),base)
const display = draw => {
  const before=save()
  g.hd.value=1
  g.runsDrawn.value=0
  draw()
  assert.deepEqual(save(),before)
  return Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return Buffer.from(g.memory.buffer,p+16,mem().getUint8(p+14)).toString()
  })
}
const burns=[]
// At 180 degrees Osprey is 2500 m along X and moves at 20π m/s along -Y.
// Starting at rest with 25 seconds left requires 100 m/s along X.
const rest=fresh()
assert.equal(rest.drift_burn(1800,300),Math.ceil(100+Math.hypot(100,20*Math.PI)))
assert.equal(rest.drift_burn(1800,1800),-1)
assert.equal(rest.drift_burn(1800,1801),-1)
for(const [option,t,due,reward] of [[580,720,1440,5],[581,1800,3120,3]]){
  launch(option)
  reach(t-1)
  assert.ok(display(g.drift_hud).includes('MAIL IN'))
  g.key(11)
  assert.equal(word(4428),0)
  reach(t)
  const angle=due*Math.PI/1800, dt=(due-t)/60
  const x=(3100+600*Math.cos(angle)-real(64))/dt
  const y=(600*Math.sin(angle)-real(72))/dt
  const z=-real(148)/dt
  const dv=Math.hypot(x-real(80),y-real(88),z-real(156))+
    Math.hypot(x+20*Math.PI*Math.sin(angle),y-20*Math.PI*Math.cos(angle),z)
  // Both route fixtures lie inside the same whole-m/s bins for the
  // circular solution and the simulation's approximate sine.
  const cost=Math.ceil(dv)
  assert.equal(g.drift_burn(due,t),cost,'round the combined impulses up once')
  if(option===580)choose(585)
  else g.key(11)
  assert.equal(word(4428),t)
  assert.equal(word(4432),cost,'the committed motor cost must match the quote')
  assert.ok(word(4432)<= (reward===5?540:180))
  burns.push(word(4432))
  assert.ok(display(g.drift_hud).includes('MAIL ETA'))
  invalid(4416,9)
  invalid(4420,g.year()+1)
  invalid(4424,t-1)
  invalid(4428,t+300)
  invalid(4432,541)
  invalid(4436,3600)
  invalid(4436,t+1)
  assert.equal(word(4436),t)
  invalid(4540,1)
  check()
  resume(save())
  g.key(11)
  reach(due-1)
  assert.equal(g.funds(),base)
  reach(due)
  assert.equal(g.funds(),base+reward)
  const receipt=display(()=>g.drift_draw(320))
  assert.ok(receipt.includes('OSPREY / '+(option===580?'EXPRESS':'ECONOMY')+' MAIL RECEIVED +'+reward+' CR'))
  assert.ok(receipt.includes(String(word(4432))))
  steps(3300-due)
  assert.deepEqual(state(),quiet)
  resume(save())
  g.drift_act(580)
  g.drift_act(585)
  steps(10)
  assert.equal(word(4428),t)
  assert.equal(g.funds(),base+reward)
}
assert.ok(burns[0]>burns[1])
// Calendar travel cancels a pending transmission without paying or
// consuming the remaining flight ticks as a successful intercept.
launch(580)
reach(720)
g.key(11)
assert.equal(word(4428),720)
g.advance(1)
check()
assert.deepEqual([4416,4424,4428,4432,4436].map(word),[2,2100,0,0,0])
assert.equal(g.funds(),base)
launch(581)
g.key(7) // Reject a packet beyond the motor budget.
reach(1800)
assert.ok(g.drift_burn(3120,1800)>180)
g.key(11)
assert.equal(word(4428),0)
resume(origin)
g.drift_act(580)
g.drift_act(582)
assert.equal(word(4416),0)
g.advance(2)
g.drift_act(580)
g.advance(3)
g.drift_draw(320)
assert.equal(word(4420),2)
check()
console.log('PASS Osprey, same 3300 ship ticks, packet burns',burns,'m/s, warp edges, missed windows and replay')
