// Fly to Coast and excavate a two-level base through the shipping controls.
// --fixtures writes Base Ops saves for the browser checks.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'dist/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const coast=7102560, cape=coast+512
let g
const bytes=()=>new Uint8Array(g.memory.buffer)
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const save=()=>bytes().slice(5440000,5440000+g.pack())
function load(data){
  bytes().set(data,5440000)
  return g.unpack(data.length)
}
function atBase(){
  assert.equal(g.scene.value,53)
  assert.equal(word(7102304+120),9)
}
function reload(data=save()){
  g=fresh()
  assert.equal(load(data),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  atBase()
  assert.deepEqual(save(),data)
}
function fixture(name){
  atBase()
  if(process.argv.includes('--fixtures'))writeFileSync('build/deep-'+name+'.sav',save())
}
function draw(){
  const previous=save()
  g.frame(160)
  assert.deepEqual(save(),previous,'rendering must preserve campaign state')
}
function act(...actions){
  for(const id of actions){
    draw()
    const ids=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
    assert.ok(ids.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+ids)
    g.touch_action(g.scene.value,id)
  }
}
function tick(n){while(n-->0)g.update(0)}
function start(fullSurfaceLab=false){
  g=fresh()
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
  tick(7500)
  assert.equal(word(44),2)
  g.key(1)
  tick(180)
  g.key(19)
  act(101,111,114,115)
  if(!fullSurfaceLab)act(115)
  act(930,931)
  tick(4500)
  act(938,950) // D4 pad
  if(fullSurfaceLab){
    g.key(6)
    act(950)
    g.key(3)
    act(953,950)
    g.key(4)
    g.key(6)
    act(954,950)
    g.key(5)
    g.key(4)
    act(955,950)
  }
  act(957)
  tick(600)
  act(949,980)
  atBase()
  assert.equal(g.ore(),fullSurfaceLab?2:22)
  assert.equal(bytes()[coast+295],fullSurfaceLab?5:1)
  reload()
}
function forged(reason,change){
  const before=save(), broken=before.slice()
  const site=broken.length-4100+2304+256
  change(broken,site)
  let sum=0x811c9dc5
  for(const byte of broken.subarray(0,-4))sum=Math.imul(sum^byte,16777619)
  new DataView(broken.buffer).setUint32(broken.length-4,sum,true)
  assert.equal(load(broken),0,reason)
  assert.deepEqual(save(),before,'reject atomically: '+reason)
}
function open(){
  atBase()
  act(1060)
  assert.equal(g.scene.value,60)
}
function reject(reason){
  const before=save()
  act(1068)
  assert.deepEqual(save(),before,reason)
}
function build(cell,kind){
  const used=bytes()[coast+388], stock=g.ore()
  const rock=cell<64?0:2 // Upper gallery and lower bedrock on this route.
  const cost=[0,2,1,2,2,3][kind]+rock
  assert.equal(g.deep_rock(1,cell),rock)
  assert.equal(g.deep_cost(1,cell,kind),cost)
  assert.ok(cost<=stock)
  assert.equal(g.deep_kind(coast,cell),0)
  act(1068)
  assert.equal(g.ore(),stock-cost,'pay for cell '+cell)
  assert.equal(bytes()[coast+388],used+1)
  const record=coast+392+2*used
  assert.deepEqual([...bytes().slice(record,record+2)],[cell,kind])
  assert.equal(g.deep_kind(coast,cell),kind)
  assert.equal(g.deep_kind(cape,cell),0)
}
function view(){
  draw()
  return bytes().slice(65536+2560*50,65536+2560*260)
}

start()
fixture('pad')
const pad=save()

// Exactly two ore buys the shaft. An otherwise legal extension cannot be paid.
start(true)
open()
build(27,1)
assert.equal(g.ore(),0)
act(1071,1062)
reject('corridor without ore')
reload()
forged('unpaid corridor',(b,p)=>{
  b[p+388]=2
  b.set([28,2],p+394)
})

// The same origin with only a landing pad and two loads of ore.
reload(pad)
const surface=bytes().slice(coast,coast+388)
const other=bytes().slice(cape,cape+512)
open()
assert.equal(g.deep_cost(2,28,2),2,'same corridor costs more at Cape')
act(1067)
reject('no upper shaft')
act(1067,1071)
reject('no surface pad')
act(1070)
build(27,1)
reject('already sunk')
act(1071,1063)
reject('a shaft alone does not service a room')
act(1071,1062)
reject('disconnected corridor')
act(1070)
build(28,2)
act(1071,1063)
build(29,3)

const beforeView=save()
const first=view()
act(1066)
assert.ok(!Buffer.from(view()).equals(first),'plan and 3D views differ')
assert.deepEqual(save(),beforeView)
act(1070,1073,1064)
build(20,4)
act(1072,1072,1065)
build(36,5)
act(1069)
atBase()
reload()
fixture('lab')
const lab=save()
assert.equal(g.ore(),12)

// Replaying the same cells out of order must fail even with a valid checksum.
forged('count beyond capacity',(b,p)=>{b[p+388]=33})
forged('nonzero padding',(b,p)=>{b[p+391]=1})
forged('invalid level',(b,p)=>{b[p+392]=128})
forged('unknown module',(b,p)=>{b[p+393]=6})
forged('duplicate cell',(b,p)=>{b[p+400]=20})
forged('generator before link',(b,p)=>b.set([29,3,28,2],p+394))
forged('disconnected lab',(b,p)=>{b[p+400]=0})
forged('unrecorded tail',(b,p)=>{b[p+455]=1})
forged('ore spent twice',(b,p)=>{
  const ore=p-256-6980+24
  assert.equal(b[ore],g.ore())
  b[ore]++
})

open()
act(1071,1071,1067,1061)
reject('no shaft under the generator')
act(1070)
build(92,1)
act(1071,1062)
build(93,2)
reload()
assert.equal(g.ore(),5)
assert.equal(bytes()[coast+388],7)
for(const [cell,kind] of [[27,1],[28,2],[29,3],[20,4],[36,5],[92,1],[93,2]]){
  assert.equal(g.deep_kind(coast,cell),kind)
}
assert.deepEqual(bytes().slice(coast,coast+388),surface)
assert.deepEqual(bytes().slice(cape,cape+512),other)
reload(lab)
assert.equal(g.deep_kind(coast,92),0)
assert.equal(g.deep_kind(coast,93),0)
assert.equal(g.deep_kind(coast,36),5)
console.log('PASS Coast pad, two-level shaft and lab, ore funding, ordered replay, forged saves and cold resume')
