// Feasibility probe only. No browser device polling or production bindings.
// Exercise the same Wasm entry points used by the shipping touch deck.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {instance}=await WebAssembly.instantiate(readFileSync('build/game.wasm'))
const g=instance.exports
const state=new Int32Array(g.memory.buffer)
const word=address=>state[address>>2]
g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
assert.equal(word(44),1)
assert.equal(word(48),2)
// TODO(H02): Restore centre, dead zone, inversion and bindings. Repeat with a physical stick.
function sample(pad,profile) {
  const valid=pad?.connected && profile &&
    [profile.x,profile.y].every(i=>Number.isFinite(pad.axes[i]))
  const axis=i=>valid?Math.round(60*Math.min(1,Math.max(-1,pad.axes[i]))):0
  g.touch_stick(axis(profile?.x),axis(profile?.y))
  g.update(valid && pad.buttons[profile.thrust]?.pressed?4:0)
}
const pad={axes:[0.02,-0.05],buttons:[{pressed:false}],connected:true}
const stick={x:0,y:1,thrust:0}
for(let n=0;n<10;n++)sample(pad,stick)
assert.equal(word(48),2,'small noise must leave autopilot engaged')
pad.axes=[1,1]
sample(pad,null)
assert.equal(word(48),2,'unknown bindings stay inert')
pad.axes=[.7,-.4]
pad.buttons[0].pressed=true
const v=g.speed()
for(let n=0;n<40;n++)sample(pad,stick)
assert.equal(word(48),0)
assert.ok(word(96)>0 && word(164)<0 && g.speed()>v)
pad.connected=false
const speed=g.speed()
for(let n=0;n<30;n++)sample(pad,stick)
assert.equal(g.speed(),speed)
assert.equal(word(3004),0)
assert.equal(word(3012),0)
console.log('PASS synthetic stick, idle noise, unmapped device, combined pitch/yaw/burn and disconnect')
