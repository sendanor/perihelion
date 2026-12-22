// Differential proof using real trajectories from a build that allowed
// a rover to enter a landed ship or outcrop. No edits to either save.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,textRuns} from './game-io.mjs'
const builds=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(path=>
  new WebAssembly.Module(readFileSync(path)))
const word=(g,n)=>new DataView(g.memory.buffer).getFloat32(7102436+n,true)
const tick=(g,n,input=0)=>{while(n-->0)g.update(input)}
function boot(m,bytes){
  const g=new WebAssembly.Instance(m).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
  return g
}
for(const name of ['sample','unload']){
  const saved=readFileSync('build/land-brake-'+name+'.sav')
  const [old,now]=builds.map(m=>boot(m,saved))
  for(let i=0;i<350;i++){
    old.update(0)
    now.update(0)
    if(i%20===0 || i===349){
      for(const g of [old,now])g.frame(i)
      assert.deepEqual(textRuns(now),textRuns(old))
      const pixels=g=>Buffer.from(g.memory.buffer,65536,640*360*4)
      assert.ok(pixels(old).equals(pixels(now)))
      assert.deepEqual(snapshot(old),snapshot(now))
    }
  }
  const pos=new Float64Array(old.memory.buffer,7102304,9)
  const [x,y,r]=name==='sample'?[168,32,3]:[pos[0]-pos[6],pos[1]-pos[7],4.8]
  const distance=g=>Math.hypot(word(g,0)-x,word(g,4)-y)
  let t=0
  for(const time of [58,61,64]){
    tick(old,time-t,4)
    t=time
    const inside=snapshot(old)
    assert.ok(distance(old)<1,'expected legacy overlap')
    const escapes=[]
    for(const input of [4,8]){
      const g=boot(builds[1],inside)
      let last=distance(g)
      for(let i=0;i<120;i++){
        g.update(input)
        const next=distance(g)
        assert.ok(next>=Math.min(last,r)-1e-5,'must never enter or move deeper')
        last=next
      }
      assert.equal(g.scene.value,51)
      assert.equal(new DataView(g.memory.buffer).getInt32(3208,true),new DataView(old.memory.buffer).getInt32(3208,true))
      if(last>r)escapes.push(input)
    }
    assert.ok(escapes.length,'escape the old contact')
    console.log('PASS',name,'tick',time,'escape inputs',escapes)
  }
}
