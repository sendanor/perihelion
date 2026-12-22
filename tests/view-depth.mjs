// Compare a renderer refactor with its immediate parent using the same real
// campaign inputs. Generate fixtures with landing, base, shipyard, defence
// and collision using --fixtures. Run with the previous linked Wasm path.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
const modules=[process.argv[2],'build/game.wasm'].map(path=>new WebAssembly.Module(file(path)))
for(const [name,scene] of Object.entries({'ship-duel':56,'land-building':50,
  'land-drive':51,'land-air':49,'wing-cape':49,'base-verified':53,'impact-kestrel':1})){
  const input=file('build/'+name+'.sav')
  const runs=modules.map(code=>{
    const g=new WebAssembly.Instance(code).exports
    continueSave(g,input)
    g.hd.value=1
    assert.equal(g.scene.value,scene)
    return {g,times:[],frame:new Uint8Array(g.memory.buffer,65536,640*360*4)}
  })
  for(let i=0;i<80;i++){
    for(const run of i%2?[runs[1],runs[0]]:runs){
      const start=performance.now()
      run.g.frame(i*16)
      if(i>=16)run.times.push(performance.now()-start)
    }
    assert.deepEqual(runs[0].frame,runs[1].frame,name+' frame '+i)
    assert.deepEqual(snapshot(runs[0].g),snapshot(runs[1].g),name+' save '+i)
    for(const {g} of runs)g.update(0)
  }
  console.log(name,'80 matched frames and saves, p95 ms',...runs.map(r=>r.times.sort((a,b)=>a-b)[60].toFixed(2)))
}
