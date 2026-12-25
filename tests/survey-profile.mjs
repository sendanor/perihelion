// Optional regression against a pre-log or early survey build. Generate
// its real lander and waypoint fixtures with that revision's own scripts.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {continueSave,snapshot,actionIds} from './game-io.mjs'
const compile=path=>new WebAssembly.Module(readFileSync(path+'/game.wasm'))
const current=compile('build')

function open(module,bytes,touch){
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  g.hd.value=1
  g.touchUI.value=touch
  assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
  return g
}
// Keep the whole view between the two HUD strips. Only the free-pin
// range caption and the new receipt/record action should differ at rest.
const view=g=>Buffer.from(g.memory.buffer,65536+46*2560,(297-46)*2560)
const controls=g=>{
  const ids=actionIds(g)
  return ids.filter(id=>id!==1205&&id!==1208&&!(id===938&&ids.includes(1208)))
}
const sources=process.argv.slice(2)
assert(sources.length,'Supply at least one previous build directory')
for(const prior of sources){
  const old=compile(prior)
  const files=readdirSync(prior).filter(n=>/^(land|patch)-.*\.sav$/.test(n))
  for(const name of ['land-reentry','land-yard','patch-far','patch-south']){
    assert(files.includes(name+'.sav'),'Missing fixture '+name)
  }
  let scenes=0,steps=0
  for(const file of files)for(const touch of [0,1]){
    const bytes=readFileSync(prior+'/'+file)
    const a=open(old,bytes,touch),b=open(current,bytes,touch)
    for(const n of [0,1,59,120]){
      for(let i=0;i<n;i++){
        a.update(0)
        b.update(0)
        steps++
      }
      a.frame(n)
      b.frame(n)
      const label=file+' touch '+touch+' interval '+n
      assert.equal(a.scene.value,b.scene.value,label)
      assert.deepEqual(snapshot(a),snapshot(b),label)
      assert(view(a).equals(view(b)),label)
      assert.deepEqual(controls(a),controls(b),label)
      scenes++
    }
  }
  console.log('PASS',files.length,'older lander saves,',scenes,'camera pairs, controls and',steps,'steps')
}
