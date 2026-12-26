// Take the first contract and turn off axis. No pilot state edits.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
for(const sign of [-1,1])for(const turn of [84,85,86,87,88,89]){
  const g=fresh()
  const v=new DataView(g.memory.buffer)
  const real=p=>v.getFloat64(p,true)
  const tick=(n,m=0)=>{while(n-->0)g.update(m)}
  g.boot(0)
  g.frame(15)
  g.key(1)
  g.frame(15)
  assert.ok(actionIds(g).includes(50))
  g.touch_action(g.scene.value,50)
  g.key(1)
  g.key(1)
  tick(120,4)
  tick(turn,sign>0?1:2)
  tick(12)
  tick(450,4)
  const before=snapshot(g)

  const cold=fresh()
  continueSave(cold,before)
  let forecast=g.impact_port(),tenths=g.impact_tenths(),start=0
  assert.deepEqual(snapshot(g),before)
  const velocity=real(80)
  let steps=0
  while(steps<1000&&real(80)===velocity){
    if(!forecast&&g.impact_port()){
      forecast=g.impact_port()
      tenths=g.impact_tenths()
      start=steps
      if(turn===86&&process.argv.includes('--fixtures')){
        writeFileSync('build/impact-wing-'+(sign>0?'left':'right')+'.sav',snapshot(g))
      }
    }
    tick(1)
    cold.update(0)
    steps++
  }
  assert.deepEqual(snapshot(cold),snapshot(g))
  if(turn===84){
    assert.equal(forecast,0)
    assert.equal(steps,1000)
  }else{
    assert.equal(forecast,3,'Haven turn '+turn)
    assert.equal(tenths,Math.ceil((steps-start)/6))
    assert.equal(real(64),turn===89?-92:-134)
    assert.ok(real(80)>0)
    if(turn!==89){
      assert.equal(start,steps-600)
      assert.ok(Math.abs(real(72))>350&&Math.abs(real(72))<574)
    }
  }
  console.log(sign,turn,start,forecast,tenths,steps,real(64),real(72),real(80))
}
