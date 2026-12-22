// Repeated immediate launches from a working mill. Follow the actual
// power and heat left after waiting for the berth, with no fixture edits.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const g=new WebAssembly.Instance(module).exports
const data=new DataView(g.memory.buffer)
const word=p=>data.getUint32(p,true)
function act(id){
  g.frame(0)
  const controls=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
  assert.ok(controls.includes(id),id+' missing from '+controls)
  g.touch_action(g.scene.value,id)
}
g.boot(0)
g.frame(0)
g.key(1)
act(50)
g.key(1)
g.key(1)
g.key(7)
for(let i=0;i<8000 && word(44)!==2;i++)g.update(0)
assert.equal(word(44),2)
g.key(1)
for(let i=0;i<180;i++)g.update(0)
const legs=[]
for(const port of [0,2,0]){
  act(1120)
  g.key(22)
  const power=word(108),heat=word(104)
  g.key(7)
  const fuel=word(100)
  let ticks=0,over=0
  for(;ticks<16000&&!g.dock_ready();ticks++){
    g.update(0)
    const x=data.getFloat64(64,true)
    over=Math.max(over,port?x-5600:-x)
  }
  assert.ok(g.dock_ready())
  for(let i=0;i<300;i++)g.update(0)
  assert.equal(g.speed(),0)
  assert.equal(word(44)&1,1)
  legs.push({port,power,heat,ticks,over,used:fuel-word(100)})
  g.key(24)
  act(1126)
  for(let i=0;i<90;i++)g.update(0)
  assert.equal(word(44),port)
}
console.log('Approaches',legs)
assert.ok(legs.some(leg=>leg.power<2000),'low power not exercised')
for(const leg of legs){
  assert.ok(leg.over<=12,'autopilot passed the capture sphere')
  assert.ok(leg.ticks<7200,'missed the two-minute window on a stock keel')
}
console.log('PASS three free approaches without overshoot or stationkeeping drift')
