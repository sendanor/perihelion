// The same transfer fraction must not imply the same sky, lighting or sound.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const binary=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
function flight(sector,system){
  const g=new WebAssembly.Instance(binary).exports
  const view=new DataView(g.memory.buffer)
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
  view.setInt32(2600,sector,true)
  view.setInt32(4096,system,true)
  return g
}
function music(sector,system,scene,progress){
  const g=flight(sector,system)
  return new Float32Array(g.memory.buffer,g.music(scene,progress,0),4096).slice()
}
for(const [sector,system] of [[0,0],[1,0],[2,0],[0,1],[0,2],[0,3],[0,2600],[0,20015],[0,20016]]){
  const home=!sector&&!system
  const g=flight(sector,system)
  assert.equal(g.eclipse_lane(),+home)
  const light=p=>g.model_light_at(p)
  assert.equal(light(0)>light(5000),home)
  for(const p of [100,4250,5000,5750,9900])if(!home)assert.equal(light(p),light(0))
  const a=music(sector,system,1,0),b=music(sector,system,1,5000)
  assert.equal(a.some((v,i)=>v!==b[i]),home,'shadow mix')
  g.sound()
  let cues=0
  for(let n=0;n<4500 && g.progress()<6200;n++){
    g.update(0)
    if(g.sound()===5)cues++
  }
  assert.ok(g.progress()>=6200)
  assert.equal(cues,+home,'eclipse cue '+sector+'/'+system)
}
assert.notDeepEqual(music(2,0,5,0),music(2,0,5,5000),'Observatory still demonstrates totality')

const g=flight(2,0)
const bytes=new Uint8Array(g.memory.buffer)
const state=new DataView(bytes.buffer)
const set=(p,n)=>state.setInt32(p,n,true)
// Inspect the distant background before moving foreground debris and UI.
const sky=()=>{
  const before=bytes.slice(0,8192)
  g.frame(1000)
  assert.deepEqual(bytes.slice(0,8192),before)
  return bytes.slice(3145728,3145728+921600)
}
const rgb=(b,x,y)=>Array.from(b.slice(4*(640*y+x),4*(640*y+x)+3))
const bright=(b,x,y)=>rgb(b,x,y).every(c=>c>215)
const first=sky()
assert.ok(bright(first,136,197) && bright(first,215,147),'Lyra primary and coma at departure')
state.setFloat64(64,2800,true)
const middle=sky()
assert.ok(bright(middle,136,197) && bright(middle,210,147),'uncovered star and comet parallax')
assert.ok(!bright(middle,215,147))
set(168,180)
const inverted=sky()
assert.ok(bright(inverted,504,119) && bright(inverted,430,169),'bank rotates both objects')
set(168,0)
set(96,180)
assert.ok(!bright(sky(),136,197))
set(96,0)
assert.deepEqual(sky(),middle,'return to the same bearing')
set(2600,0)
set(4096,1)
const pell=sky()
set(4096,2)
assert.notDeepEqual(sky(),pell,'same attitude and time, new system')
set(4096,1)
assert.deepEqual(sky(),pell,'stable system on return')
set(4096,3)
const wisp=sky()
set(3204,4)
assert.notDeepEqual(sky(),wisp,'same system, new drift year')
console.log('PASS local transit, sound, steady remote light, Lyra parallax, roll, route and year cache keys')
