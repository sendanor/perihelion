// Fly to each pad. Isolate geometry by changing only the completed
// prefix in a disposable rendering copy of the exact same approach.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
function open(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  return g
}
function draw(g){
  g.frame(100)
  return new Uint32Array(g.memory.buffer,65536+64*2560,640*224).slice()
}
const diff=(a,b)=>a.reduce((n,c,i)=>n+(c!==b[i]),0)
for(const slot of [0,1]){
  const g=open(readFileSync('build/camp-port.sav'))
  g.key(19)
  for(const id of [101,930,1200,1206+slot,1201]){
    draw(g)
    assert(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  for(const height of [200,30,0]){
    while(stage(g)===1 && (!height||Math.hypot(...flight(g).slice(0,3))>10000+height)){
      assert(tick(g)<30000)
      g.update(0)
    }
    assert.equal(stage(g),height?1:3)
    const bytes=snapshot(g),copy=open(bytes)
    const actual=draw(g)
    assert.deepEqual(snapshot(g),bytes)
    assert.deepEqual(draw(copy),actual)
    const mem=new Uint8Array(copy.memory.buffer),done=5460000+slot*512+295
    assert.equal(mem[done],slot+1)
    if(!slot && !height){
      // Recreate B's old completed F4 lab 3.22 m from A. Only this
      // disposable drawing copy changes. The view must stay unobstructed.
      const legacy=open(bytes),b=new Uint8Array(legacy.memory.buffer,5460512,512)
      b[29]=5
      b[300]=29
      b.fill(3,293,296)
      assert.equal(diff(draw(legacy),actual),0)
      assert.equal(b[295],3)
    }
    mem[done]=1
    const pad=draw(copy)
    mem[done]=0
    const prepaid=draw(copy)
    mem[done-1]=0
    assert.deepEqual(draw(copy),prepaid)
    const visible=diff(pad,prepaid)
    console.log('Site',slot+1,'height',height,'pad pixels',visible,'corridor',diff(actual,pad))
    if(process.argv.includes('--bench')&&slot){
      mem[done-1]=2
      const samples=[[],[]]
      for(let i=0;i<140;i++)for(const built of [i&1,1-(i&1)]){
        mem[done]=2*built
        const start=process.cpuUsage()
        copy.frame(100)
        const ms=process.cpuUsage(start).user/1000
        if(i>=20)samples[built].push(ms)
      }
      console.log(height,'B only toggled, user CPU p95 ms',samples.map(s=>s.sort((a,b)=>a-b)[113]))
    }
    assert(visible>(height===200?100:1000))
    if(slot)assert(diff(actual,pad)>20)
  }
}

// These are renderer probes only. Keep the parked camera and target
// fixed while the plot origin moves between hemispheres.
const parked=open(readFileSync('build/patch-south.sav'))
const record=readFileSync('build/camp-both.sav').subarray(-1032,-520)
const memory=parked.memory.buffer
new Uint8Array(memory,5460000,512).set(record)
const anchor=new Float64Array(memory,5460376,3)
const eye=new Float64Array(memory,7102304,3)
const prefix=new Uint8Array(memory,5460295,1)
for(const axis of [[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[.48,.8,-.36]]){
  eye.set(axis.map(x=>10030*x))
  prefix[0]=0
  const bare=draw(parked)
  const axes=new Float64Array(memory,20000,9).slice()
  anchor.set(axis.map(x=>-10000*x))
  prefix[0]=1
  assert.deepEqual(draw(parked),bare,'hidden beyond the horizon')
  anchor.set(axis.map(x=>10000*x))
  assert(diff(draw(parked),bare)>5000,'near pad at '+axis)
  assert.deepEqual(new Float64Array(memory,20000,9),axes)
}
console.log('PASS signed survey frames, both poles, horizon and camera restoration')
