// Rook Survey observes a returning lander. No map transmission is requested.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const ship=7102304, coast=ship+256, cape=coast+512
let g=fresh()
const bytes=()=>new Uint8Array(g.memory.buffer)
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const stage=()=>word(ship+120)
const save=()=>bytes().slice(5440000,5440000+g.pack())
function load(file){
  bytes().set(file,5440000)
  return g.unpack(file.length)
}
function resume(file=save()){
  g=fresh()
  assert.equal(load(file),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.deepEqual(save(),file,'cold resume preserves all observations')
}
function reject(offset,value){
  const before=save(),file=before.slice()
  file[file.length-4100+2304+offset]=value
  let sum=0x811c9dc5
  for(const byte of file.subarray(0,-4))sum=Math.imul(sum^byte,16777619)
  new DataView(file.buffer).setUint32(file.length-4,sum,true)
  assert.equal(load(file),0,'invalid trace offset '+offset+' value '+value)
  assert.deepEqual(save(),before,'reject atomically')
}
function act(...ids){
  for(const id of ids){
    g.frame(160)
    const actions=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
    assert.ok(actions.includes(id),'missing action '+id+' among '+actions)
    g.touch_action(g.scene.value,id)
  }
}
function tick(n,mask=0){while(n-->0)g.update(mask)}
function land(which=931){
  act(930,which)
  tick(4500)
  assert.equal(stage(),3)
}
function pad(){
  act(938,950,957)
  tick(120)
  act(949)
}
function report(...expected){
  assert.deepEqual([...bytes().slice(ship+164,ship+168)],expected)
  for(const site of [coast,cape]){
    assert.deepEqual([...bytes().slice(site+456,site+462)],[0,0,0,0,0,0],'Lark receives no survey')
  }
}
function orbit(...expected){
  const prior=word(ship+164), layouts=bytes().slice(coast,cape+512)
  act(936)
  tick(4200)
  assert.equal(stage(),4)
  assert.equal(word(ship+164),prior,'no reading until orbital handoff')
  act(937)
  assert.equal(g.scene.value,17)
  assert.deepEqual(bytes().slice(coast,cape+512),layouts,'observer cannot change either site')
  report(...expected)
}
function dig(...ids){
  act(980,1060,...ids,1069,949)
}

g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
tick(7500)
assert.equal(word(44),2)
g.key(1)
tick(180)
g.key(19)
act(101,111,114,115,115)
land()
orbit(0,0,0,0)
reject(164,1) // no completed pad
land()
pad()
orbit(1,0,0,0) // residual heat alone is a false lead
reject(163,1)
reject(164,2)
reject(165,1)
reject(166,1)
reject(167,1)
reject(168,1)
land()
dig(1068) // shaft
report(1,0,0,0)
const beforePass=save()
act(936)
tick(900)
act(935)
tick(6000,64)
assert.equal(stage(),5)
act(937)
report(1,0,0,0) // rescue uses the same button but has no orbital pass
resume(beforePass)
orbit(2,1,0,0)
reject(164,0)
reject(164,3)
reject(165,3)
land()
const shaft=save()
dig(1071,1062,1068,1071,1063,1068) // one upper generator
assert.equal(g.deep_kind(coast,29),3)
report(2,1,0,0)
orbit(3,2,0,0)
reject(164,4)
reject(165,3)
land()
orbit(3,2,0,0) // repeat keeps previous distinct spectrum
land(932)
pad()
orbit(3,2,1,0)
resume()
report(3,2,1,0)
g.key(19)
act(101)
land(932)
dig(1068,1071,1062,1068,1071,1063,1068)
assert.equal(g.deep_kind(cape,29),3)
orbit(3,2,3,1)
resume()
report(3,2,3,1)
reject(166,4)
reject(167,3)

// Same shaft with a deeper grid. One generator does not penetrate the cover.
resume(shaft)
dig(1067,1068,1072,1062,1068,1071,1063,1068)
assert.equal(g.deep_kind(coast,100),3)
orbit(2,1,0,0)
reject(164,3)
land()
dig(1067,1072,1072,1063,1068)
assert.equal(g.deep_kind(coast,107),3)
report(2,1,0,0)
orbit(3,2,0,0)
resume()
report(3,2,0,0)
console.log('PASS passive orbital traces, false lead, depth attenuation, distinct history and both sites without Lark maps')
