// Start with tests/landing.mjs --fixtures. Keep the two readers separate.
import assert from 'node:assert/strict'
import {readFileSync as file,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'

const load=path=>new WebAssembly.Module(file(path))
const game=load(process.env.GAME_WASM||'build/game.wasm')
const control=process.env.RETURN_CONTROL && load(process.env.RETURN_CONTROL)
const berth=file('build/land-berth.sav')
function withReserve(bytes,dv){
  const copy=bytes.slice()
  assert.equal(copy[28],6)
  // FlightState +96 is delta-v in m/s. The next f64 is thermal load.
  const state=new DataView(copy.buffer,excursionOffset(copy)+2304,120)
  state.setFloat64(96,dv,true)
  reseal(copy)
  return copy
}
function route(code,east,check){
  let g
  const checkpoints=[]
  function restore(bytes){
    g=new WebAssembly.Instance(code).exports
    continueSave(g,bytes)
    g.hd.value=1
    assert.deepEqual(snapshot(g),new Uint8Array(bytes))
  }
  function frame(){
    const before=snapshot(g)
    g.frame(0)
    assert.deepEqual(snapshot(g),before)
    return textRuns(g).join(' ')
  }
  function act(id){
    frame()
    assert(actionIds(g).includes(id),'missing '+id)
    g.touch_action(g.scene.value,id)
  }
  function until(s){
    for(let i=0;i<60000 && stage(g)!==s;i++)g.update(0)
    assert.equal(stage(g),s)
  }
  function save(label){
    const bytes=snapshot(g)
    checkpoints.push(bytes)
    if(process.argv.includes('--fixtures') && code===game)
      writeFileSync('build/return-'+label+'-'+east+'.sav',bytes)
    if(check)restore(bytes)
    return bytes
  }
  function plan(){
    restore(berth)
    g.key(19)
    for(const id of [101,930,994+east,1182,1182])act(id)
  }
  if(check && !east){
    // Identical displayed budget for both rows. Only Coast can also return.
    plan()
    act(931)
    for(let i=0;i<60;i++)g.update(0)
    act(936)
    until(4)
    new Float64Array(g.memory.buffer,7102304,14)[12]=463
    const mixed=snapshot(g)
    for(const site of [0,1]){
      restore(mixed)
      act(937)
      act(930)
      const rows=frame()
      assert.match(rows,/COAST.*LAND OK.*FUEL OK.*CAPE.*LAND OK.*NOT ENOUGH FUEL/)
      act(931+site)
      until(3)
      restore(snapshot(g))
      assert.match(frame(),site?/NOT ENOUGH FUEL/:/FUEL OK/)
      act(936)
      until(site?5:4)
    }
  }
  plan()
  if(check)assert.match(frame(),/LAND OK.*AUTO LIFT \/ FUEL OK/)
  act(931+east)
  until(3)
  save('first')
  if(check)assert.match(frame(),/AUTO LIFT \/ FUEL OK/)
  const initial=flight(g)[12]
  act(936)
  until(4)
  save('hold')
  const hold=snapshot(g)
  if(check){
    // Bracket the cost measured by actually flying the first ascent.
    const cost=initial-flight(g)[12]
    for(const delta of [-1e-6,1e-6]){
      restore(checkpoints[0])
      new Float64Array(g.memory.buffer,7102304,14)[12]=cost+delta
      restore(snapshot(g))
      assert.match(frame(),delta<0?/NOT ENOUGH FUEL/:/FUEL OK/)
      act(936)
      until(delta<0?5:4)
    }
    // Wind keeps changing on the pad. The same reserve now falls short.
    restore(checkpoints[0])
    new Float64Array(g.memory.buffer,7102304,14)[12]=cost+1e-5
    assert.match(frame(),/FUEL OK/)
    for(let i=0;i<720;i++)g.update(0)
    assert.match(frame(),/NOT ENOUGH FUEL/)
    restore(snapshot(g))
    assert.match(frame(),/NOT ENOUGH FUEL/)
    act(936)
    until(5)
    restore(hold)
  }
  act(937)
  act(930)
  const report=frame()
  if(check){
    assert.match(report,new RegExp((east?'CAPE':'COAST')+'.*?LAND OK.*?AUTO LIFT / NOT ENOUGH FUEL'))
    assert(actionIds(g).includes(933))
  }
  assert.deepEqual(snapshot(g),hold)
  act(931+east)
  assert.equal(g.pass_left(),34800)
  until(3)
  const pad=save('pad')
  const parked=frame()
  if(check){
    assert.match(parked,/AUTO LIFT \/ NOT ENOUGH FUEL/)
    const bytes=snapshot(g)
    const dv=flight(g)[12]
    act(998)
    assert.equal(stage(g),2)
    assert.equal(flight(g)[12],dv)
    restore(bytes)
  }
  act(936)
  until(5)
  assert.equal(tick(g),east?47791:46891)
  assert.equal(flight(g)[12],0)
  const tug=save('tug')
  if(check){
    // Both endpoints are legal. Reject the other phase's invalid reserve
    // without replacing the open career or losing the pending rescue.
    const full=withReserve(pad,800)
    for(const [live,incoming,expected] of [[full,tug,800],[tug,full,0]]){
      restore(live)
      assert.equal(flight(g)[12],expected)
      for(const dv of [-1e-6,800+1e-6]){
        assert.equal(importSave(g,withReserve(incoming,dv)),0,`accepted ${dv} m/s over ${expected} m/s`)
        assert.deepEqual(snapshot(g),live)
      }
    }
  }
  act(937)
  assert.equal(stage(g),0)
  checkpoints.push(snapshot(g))
  return checkpoints
}
for(const east of [0,1]){
  const expected=control && route(control,east,false)
  const actual=route(game,east,true)
  if(expected)assert.deepEqual(actual,expected)
  console.log(east?'Cape':'Coast','return forecast, reserve boundary, manual lift and rescue passed')
}
