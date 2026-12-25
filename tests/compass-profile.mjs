// Pass the pre-compass Wasm. Exercise both display paths at identical ticks.
// Preserve every desktop pixel and all phone pixels outside the two tape rows.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot,textRuns} from './game-io.mjs'
const modules=[process.argv[2],'build/game.wasm'].map(path=>new WebAssembly.Module(readFileSync(path)))
const pixels=g=>Buffer.from(g.memory.buffer,65536,640*360*4)
let changed=0
for(const [touch,half,top,row] of [[0,320,0,40],[1,70,0,62],[1,320,79,83]]){
  const pair=modules.map(m=>new WebAssembly.Instance(m).exports)
  for(const g of pair){
    g.boot(0)
    for(let i=0;i<4;i++){g.frame(0);g.key(1)}
    g.touchUI.value=touch
    g.hd.value=1
    g.rover_half.value=half
    g.rover_top.value=top
    g.toolbar_right.value=touch?310:0
    g.toolbar_bottom.value=touch?58:0
  }
  for(const mask of [1,2,2,2,2,2,2]){
    for(const g of pair){
      g.update(mask)
      for(let i=0;i<18;i++)g.update(0)
      g.frame(100)
    }
    const [before,after]=pair.map(pixels)
    assert.deepEqual(snapshot(pair[0]),snapshot(pair[1]))
    assert.deepEqual(textRuns(pair[0]),textRuns(pair[1]))
    if(!touch)assert(before.equals(after))
    else{
      assert(!before.equals(after))
      for(const [a,b] of [[0,40],[50,row],[row+10,360]])
        assert(before.subarray(a*2560,b*2560).equals(after.subarray(a*2560,b*2560)))
      changed++
    }
  }
}
console.log('PASS desktop retained, phone changes confined to compass rows',changed)
