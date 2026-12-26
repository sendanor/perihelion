// Run after mayday.mjs --fixtures. Check the same cockpit row used by touch.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
for(const x of [1800,3900]){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,readFileSync('build/berth-'+x+'.sav'))
  const v=new DataView(g.memory.buffer)
  function draw(){
    const saved=snapshot(g)
    g.hd.value=1
    g.frame(15)
    assert.deepEqual(snapshot(g),saved)
    return Array.from({length:g.runsDrawn.value},(_,i)=>{
      const p=5308416+128*i
      return Buffer.from(g.memory.buffer,p+16,v.getUint8(p+14)).toString().trim()
    })
  }
  const hint='BERTH FUEL / OPEN MAYDAY Y'
  assert.ok(draw().includes(hint))
  const stock=v.getUint32(140,true)
  v.setUint32(140,0,true)
  assert.ok(draw().includes('SERVICE COMPLETE.'))
  v.setUint32(140,stock,true)
  g.key(25)
  assert.ok(draw().includes('SERVICE COMPLETE.'))
  assert.ok(actionIds(g).includes(1145))
  g.touch_action(66,1145)
  assert.equal(v.getUint32(100,true),1500)
  assert.ok(!draw().includes(hint))
}
console.log('Emergency berth fuel hint and receipt at both ports')
