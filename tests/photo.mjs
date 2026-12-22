import {snapshot} from './game-io.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
for (const hd of [0,1]) {
  const g = new WebAssembly.Instance(module).exports
  const pixels = new Uint32Array(g.memory.buffer,167936,640*236)
  const film = new Uint32Array(g.memory.buffer,7340032,1280*472)
  const state = new Uint8Array(g.memory.buffer,0,8192)
  const key = id=>{g.frame(1000);g.key(id)}
  const sample = ()=>{g.frame(1700);return pixels.slice()}
  const same = (a,b)=>a.every((v,i)=>v===b[i])
  g.boot(0)
  g.hd.value=hd
  for(let i=0;i<4;i++)key(1)
  key(7)
  for(let i=0;i<2070;i++)g.update(0)
  g.frame(1000)
  const before=state.slice()
  const cockpit=sample()
  key(20)
  const sky=sample()
  assert.equal(g.scene.value,47)
  assert.equal(g.film_width.value,hd*1280)
  assert.ok(!same(cockpit,sky))
  const original=film.slice()
  if(hd){
    assert.ok(original.some((c,i)=>i%2 && c!==original[i-1]),'independent horizontal samples')
    assert.ok(original.some((c,i)=>i>=1280 && (i%2560)>=1280 && c!==original[i-1280]),'independent vertical samples')
  }
  for(let i=0;i<300;i++)g.update(5)
  assert.ok(same(sky,sample()))
  key(6)
  assert.ok(!same(sky,sample()))
  key(17)
  const rolled=sample()
  g.pointer(340,120,1);g.pointer(220,154,0);g.pointer(220,154,2)
  assert.ok(!same(rolled,sample()))
  g.pointer(90,331,1);g.pointer(90,331,2)
  assert.ok(same(sky,sample()))
  assert.ok(same(original,film))
  key(1)
  assert.equal(g.request(),4)
  assert.equal(g.request(),0)
  key(2)
  assert.ok(same(cockpit,sample()))
  assert.equal(g.film_width.value,0)
  assert.deepEqual(state,before)
  key(2)
  sample()
  g.pointer(405,173,1);g.pointer(405,173,2)
  assert.equal(g.scene.value,47)
  key(20)
  assert.equal(g.scene.value,2)
  key(2)
  g.update(0)
  assert.equal(new DataView(g.memory.buffer).getUint32(0,true),2071)
}
console.log('PASS photo drag, roll, independent samples, recenter, shutter, pause, clock and state')

// The still camera follows the rolled view. Dragging the sky to the right
// turns the camera left, unlike pushing the flight stick in that direction.
const g=new WebAssembly.Instance(module).exports
const state=new DataView(g.memory.buffer)
const axes=new Float64Array(g.memory.buffer,20000,9)
const projection=axis=>axes[0]*axis[0]+axes[1]*axis[1]+axes[2]*axis[2]
g.boot(0)
for(let i=0;i<4;i++){g.frame(1000);g.key(1)}
for(const pitch of [0,89,-90]){
  for(const bank of [0,45,90,180,270]){
    state.setInt32(164,pitch,true)
    state.setInt32(168,bank,true)
    const before=snapshot(g)
    g.key(20)
    g.frame(1000)
    const right=axes.slice(3,6),down=axes.slice(6)
    for(const [key,x,y] of [[6,1,0],[3,0,-1],[0,-1,0],[0,0,1]]){
      if(key)g.key(key)
      else {
        g.pointer(320,158,1)
        g.pointer(320-40*x,158-40*y,0)
        g.pointer(320-40*x,158-40*y,2)
      }
      g.frame(1100)
      const dx=projection(right),dy=projection(down)
      const context=JSON.stringify({pitch,bank,key,x,y,dx,dy})
      assert.ok(Math.abs(dx*x+dy*y-(key ? .07 : .12))<.003,context)
      assert.ok(Math.abs(dx*y-dy*x)<.00003,context)
      assert.deepEqual(snapshot(g),before)
      g.touch_action(47,911)
      g.frame(1100)
    }
    g.key(2)
    assert.equal(g.scene.value,1)
    assert.deepEqual(snapshot(g),before)
  }
}
console.log('PASS 60 level, rolled and polar camera turns with immutable flight saves')
