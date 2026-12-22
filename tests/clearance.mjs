// Use the linked campaign from a new pilot. Close obstacle placements and
// velocities below are injected only to isolate the sub-tick sweep boundary.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'dist/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g=fresh()
const bytes=()=>new Uint8Array(g.memory.buffer)
const d=()=>new Float64Array(g.memory.buffer,ship,14)
const stage=()=>bytes()[ship+120]
const save=()=>bytes().slice(5440000,5440000+g.pack())
function resume(file){
  g=fresh()
  bytes().set(file,5440000)
  assert.equal(g.unpack(file.length),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),file)
}
function act(id){
  g.frame(0)
  const actions=Array.from({length:g.actionCount.value},(_,i)=>new DataView(g.memory.buffer).getUint32(10016+20*i,true))
  assert.ok(actions.includes(id),'missing button '+id)
  g.touch_action(g.scene.value,id)
}
const tick=n=>{while(n-->0)g.update(0)}
g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && bytes()[44]!==2;i++)g.update(0)
g.key(1)
tick(180)
g.key(19)
for(const id of [101,111,114,115,930,931])act(id)
const origin=save()

const pixels=()=>{
  g.frame(0)
  return new Uint32Array(g.memory.buffer,65536+640*65*4,640*230).slice()
}
const approach=(x,y,h)=>{
  g.manual()
  d().set([x,y,Math.sqrt((10000+h)**2-x*x-y*y),0,0,-0.8])
}
function result(expected) {
  g.update(0)
  assert.equal(stage(),expected)
  resume(save())
  assert.equal(stage(),expected)
}
for (const [east,north,rock] of [[56,56,13],[1500,-1200,8]]){
  const site=east===56?7102560:7103072
  const x=east+28+16*(rock%8), y=north-56+16*(rock>>3)
  resume(origin)
  if(east===1500)act(935)
  const aimed=save()
  assert.equal(d()[6],east)
  // Remove just this terrain flag in a test instance at the same camera.
  approach(x,y,30)
  const view=pixels()
  bytes()[site+64+rock]=0
  const empty=pixels()
  const changed=empty.reduce((n,p,i)=>n+(p!==view[i]),0)
  assert.ok(changed>100,'rock visible at '+east+' m, '+changed+' changed pixels')
  resume(aimed)
  approach(x,y,4.1)
  result(1)
  approach(x,y,3.8)
  result(5)
  act(937)
  assert.equal(stage(),0)
  resume(aimed)
  approach(east+168,north+(east===56?32:-40),3.8)
  result(5)

  // A low approach straight down over the mast cannot stop clear of it.
  // A refused request must preserve the pilot's controls, fuel and heat.
  resume(aimed)
  approach(east+8,north-8,7.01)
  d()[5]=-2
  const unsafe=save()
  act(934)
  assert.deepEqual(save(),unsafe)
  result(5)
  resume(aimed)
  approach(east+1,north-8,7.01)
  d()[5]=-2
  act(934)
  assert.equal(bytes()[ship+112],1)
  tick(1800)
  assert.equal(stage(),3)

  // Both ends clear the mast by >4.2 m. The swept hull must still hit.
  resume(aimed)
  approach(east+2,north-8,3)
  d()[3]=720
  result(5)
  assert.ok(d()[0]>east+12.2)
  resume(aimed)
  approach(east+2,north-8,8)
  d()[3]=720
  result(1)

  // Real paid layout D4 pad, E4 corridor, E5 power. Test a future
  // building from a fresh flight before and after the crew finishes it.
  resume(aimed)
  tick(4900)
  assert.equal(stage(),3)
  act(938)
  act(950)
  g.key(6)
  act(950)
  g.key(3)
  act(953)
  act(950)
  act(957)
  const order=save()
  for (const complete of [false,true]) {
    resume(order)
    if(complete)tick(300)
    act(949)
    act(936)
    tick(4200)
    act(937)
    act(930)
    act(east===56?931:932)
    const flight=save()
    approach(east+92,north+8,5.6)
    result(complete?5:1)
    resume(flight)
    approach(east+92,north+8,6)
    result(1)
    resume(flight)
    approach(east+92,north-8,0.75)
    result(complete?5:1)
    resume(flight)
    tick(4900)
    assert.equal(stage(),3)
  }
  console.log('PASS mast sweep, paid and finished structures, low retarget and basalt at',east,north,'rock pixels',changed)
}
for(const [x,y,expected] of [[-300,-500,5],[700,-900,3]]){
  resume(origin)
  approach(x,y,0.001)
  result(expected)
  assert.equal(bytes()[ship+116],1,'gentle vertical contact')
}
resume(origin)
g.manual()
d()[12]=1
const dry=save()
act(934)
assert.deepEqual(save(),dry)
console.log('PASS splashdown, dry touchdown and atomic fuel rejection')
