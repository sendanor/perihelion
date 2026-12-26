// Use untouched exports from the build immediately before orbital cranes.
// Keep the original file and check both directions with fresh readers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {continueSave,importSave,snapshot} from './game-io.mjs'

const prior=process.argv[2]
assert.ok(prior,'Pass the previous build directory containing cross-sortie fixtures')
const compile=dir=>new WebAssembly.Module(readFileSync(join(dir,'game.wasm')))
const old=compile(prior),current=compile('build')
const read=(dir,name)=>Uint8Array.from(readFileSync(join(dir,name+'.sav')))
function restore(module,bytes){
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
  return g
}
for(const name of ['camp-port','deck-A','cross-locker','cross-rover']){
  const original=read(prior,name)
  const exported=snapshot(restore(current,original))
  const previous=restore(old,exported)
  for(const pilot of [0,1])for(const port of [1,2]){
    const withCrane=read('build','crane-return-'+pilot+'-'+port)
    restore(current,withCrane)
    assert.equal(importSave(previous,withCrane),0)
    assert.deepEqual(snapshot(previous),original)
  }
  assert.deepEqual(read(prior,name),original)
  console.log('PASS unchanged export and four rejected crane imports',name)
}
