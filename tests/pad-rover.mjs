// Start with the workshop pair produced by camp.mjs --fixtures.
// PAD_CONTROL can instead supply the archived round 191 final approaches.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const pin=process.env.PAD_CONTROL
const load=name=>Uint8Array.from(readFileSync(name+'.sav'))
let g
function cold(bytes=snapshot(g)){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function draw(){
  g.frame(0)
  return textRuns(g).join(' ')
}
function act(...ids){
  for(const id of ids){
    draw()
    assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
    g.touch_action(g.scene.value,id)
  }
}
function go(n,keys=0){for(let i=0;i<n;++i)g.update(keys)}
const coords=()=>Array.from(new Float32Array(g.memory.buffer,7102436,2))
const radius=()=>Math.hypot(...coords())
const pair=b=>b.slice(-1032,-8)
function reject(offset,type,value){
  const before=snapshot(g),bad=before.slice()
  new DataView(bad.buffer)[type](excursionOffset(bad)+2304+offset,value,true)
  reseal(bad)
  assert.equal(importSave(g,bad),0,'Accepted '+offset+' = '+value)
  assert.deepEqual(snapshot(g),before)
}

cold(load(pin?pin+'/return-unfinished-0':'build/camp-unfinished'))
go(119)
cold()
assert.match(draw(),/SURVEY B BUILT 0 OF 2/)
assert(!actionIds(g).includes(970))
g.touch_action(49,970)
assert.equal(stage(g),3)
go(1)
assert.match(draw(),/PAD B BUILT 1 OF 2/)
act(970)
assert.equal(stage(g),7)
cold()
act(971)
assert.equal(stage(g),3)

for(const slot of [0,1]){
  const letter='AB'[slot]
  if(pin)cold(load(pin+'/return-'+slot+'-7'))
  else{
    cold(load('build/camp-port'))
    g.key(19)
    act(101,930,1200,1206+slot,1201)
  }
  while(stage(g)===1&&tick(g)<30000)go(1)
  assert.equal(stage(g),3)
  assert.equal(tick(g),[22158,22145][slot])
  assert.match(draw(),new RegExp('AT SITE '+letter))
  const parked=snapshot(g),pose=flight(g),funds=[g.funds(),g.ore()]
  const anchor=new Float64Array(parked.slice(-1032+512*slot+376).buffer,0,3)
  assert(Math.hypot(...anchor.map((v,i)=>pose[i]-v))<.2)
  assert(pose[2]<0,'far hemisphere')
  if(process.argv.includes('--fixtures'))writeFileSync('build/deck-'+letter+'.sav',parked)
  act(970)
  assert.equal(stage(g),7)
  assert.deepEqual(coords(),[5,0])
  assert.match(draw(),new RegExp('PAD '+letter))
  assert.deepEqual(actionIds(g),[971,939])
  const ready=snapshot(g)
  for(const key of [7,8])g.key(key)
  for(const id of [972,973,974,1090,1091])g.touch_action(51,id)
  assert.deepEqual(snapshot(g),ready,'no borrowed depot, guide or mine')
  for(const value of [0,4.79,7.71,NaN,Infinity])reject(132,'setFloat32',value)
  for(const value of [3.001,-3.001,NaN])reject(144,'setFloat32',value)
  for(const offset of [148,152,156])reject(offset,'setUint32',1)
  reject(140,'setUint32',360)
  reject(120,'setUint32',8)
  const drive=restore=>{
    go(28,8)
    assert(radius()>5.6)
    if(restore)cold()
    go(80,8)
    assert(radius()>7.45&&radius()<=7.7)
    assert.match(draw(),/PAD EDGE/)
    const edge=coords()
    go(20,8)
    assert.deepEqual(coords(),edge)
    act(971)
    assert.equal(stage(g),7)
    if(restore)cold()
    go(90,4)
    assert(radius()>=4.8&&radius()<5.1)
    go(15)
    act(971)
    assert.equal(stage(g),3)
    assert.deepEqual(flight(g),pose)
    assert.deepEqual(pair(snapshot(g)),pair(parked))
    assert.deepEqual([g.funds(),g.ore()],funds)
    return snapshot(g)
  }
  const uninterrupted=drive(false)
  cold(ready)
  assert.deepEqual(drive(true),uninterrupted)
  cold()
  act(938)
  assert.match(draw(),new RegExp('PAD '+letter))
  act(949,936)
  assert.equal(stage(g),2)
  cold()
  for(let n=0;n<6000&&stage(g)===2;n++)go(1)
  assert.equal(stage(g),4)
  assert.deepEqual(pair(snapshot(g)),pair(parked))
  console.log('PASS',letter,'return, cold deck drive, board, editor and orbit')
}
