// The first crossing has two independent, blinded records. Verify their
// visible glyph runs as well as the authority, even after a cold start.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'dist/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const bytes = (p,n) => new Uint8Array(g.memory.buffer,p,n)
const read = p => new DataView(g.memory.buffer).getUint32(p,true)
const put = (p,x) => new DataView(g.memory.buffer).setUint32(p,x,true)
const state = () => bytes(4160,128).slice()
const save = () => bytes(5440000,g.pack()).slice()
const restore = data => {
  g=fresh()
  bytes(5440000,data.length).set(data)
  assert.equal(g.unpack(data.length),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),data)
  g.sound()
}
const key = k => {g.frame(1000);g.key(k)}
const pick = id => {
  bytes(10000,640).fill(0)
  g.frame(1000)
  for(let p=10000;p<10640;p+=20) if(read(p+16)===id){
    const x=read(p)+4, y=read(p+4)+4
    g.pointer(x,y,1)
    g.pointer(x,y,2)
    return
  }
  assert.fail('Missing action '+id+' in scene '+g.scene.value)
}
const fly = port => {
  key(7)
  for(let i=0;i<7500 && read(44)!==port;i++) {
    g.update(0)
    if(i===600)restore(save())
  }
  assert.equal(read(44),port)
}
const check = (...expect) => {
  assert.deepEqual(Array.from({length:5},(_,i)=>read(4160+4*i)),expect)
  assert.equal(g.sight_valid(4160,g.year()),1)
}
const reject = (offset,bad) => {
  const p=4160+offset, old=read(p)
  put(p,bad)
  assert.equal(g.sight_valid(4160,g.year()),0,'corrupt offset '+offset)
  put(p,old)
}
const map = () => {
  const before=state()
  g.hd.value=1
  g.runsDrawn.value=0
  g.sight_draw(1200)
  const log = Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+i*128
    return Buffer.from(bytes(p+16,bytes(p+14,1)[0])).toString()
  }).join(' ')
  assert.deepEqual(state(),before)
  assert.equal(g.sound(),0,'reading the map gives no extra audio')
  return log
}
const act = id => g.sight_act(id)
const launch = port => {key(1);pick(port===0?53:60);fly(port);g.sound()}

g.boot(0)
key(1);key(1);key(1);key(1)
fly(2)
key(1)
for(let t=0;t<180;t++)g.update(0)
key(19)
pick(108)
restore(save())
assert.deepEqual([0,1].map(profile=>[0,1].map(site=>g.sight_signal(profile,site))),[[74,26],[26,74]])
act(521)
act(523)
check(0,0,0,0,0)
act(520)
act(524)
check(0,0,0,0,0)
act(520)
check(1,0,0,0,0)
const armed=save()
put(4096,1)
put(44,1)
new DataView(g.memory.buffer).setFloat64(64,2800,true)
g.sight_tick()
check(1,0,0,0,0)
restore(armed)
launch(0)
check(0,1,0,0,0)
reject(0,1)
reject(4,2)
reject(8,2)
reject(16,3)
reject(124,1)
reject(20,2771)
reject(24,2829)
assert.match(map(),/MOTH.*2770.*WARM PLUME/)
assert.doesNotMatch(map(),/LYRE|RIDGE|2830|K17/)
const privateLog=save()
// A bad estimate in a checksummed save cannot replace a live flight.
const altered=privateLog.slice()
const v=new DataView(altered.buffer)
v.setUint32(altered.length-4100+64+24,2770,true)
let sum=0x811c9dc5
for(const byte of altered.subarray(0,-4))sum=Math.imul(sum^byte,16777619)
v.setUint32(altered.length-4,sum,true)
bytes(5440000,altered.length).set(altered)
assert.equal(g.unpack(altered.length),0)
assert.deepEqual(save(),privateLog)
key(2)
pick(4)
pick(10);pick(10);pick(12)
assert.equal(g.volume(),0)
g.sound()
assert.doesNotMatch(map(),/LYRE|RIDGE|2830|K17/)
check(0,1,0,0,0)
restore(privateLog)
launch(2)
assert.match(map(),/LYRE.*2830.*RIDGE HALL R3/)
assert.doesNotMatch(map(),/MOTH|WARM PLUME|2770|K17/)
act(521)
act(522)
check(0,1,1,0,0)
const released=save()
g.advance(1)
act(521)
act(523)
check(0,1,1,0,0)
assert.doesNotMatch(map(),/MOTH|WARM PLUME/)
launch(0)
assert.match(map(),/MOTH.*LYRE|LYRE.*MOTH/)
g.advance(1)
assert.match(map(),/ORBIT FORECAST.*3250/)
restore(released)
g.advance(2)
assert.match(map(),/MOTH.*LYRE/)
act(522)
check(3,1,1,0,0)
launch(0)
check(0,1,1,3075,0)
reject(12,3074)
reject(12,4099)
reject(16,3075)
assert.match(map(),/EMPTY FIELD IN YEAR 2/)
act(523)
check(4,1,1,3075,0)
launch(2)
check(0,1,1,3075,4099)
reject(0,4)
reject(4,0)
reject(8,0)
reject(16,4100)
restore(save())
act(523)
check(0,1,1,3075,4099)
assert.match(map(),/MOTH.*2770.*LYRE.*2830.*RECOVERED K17/)
assert.equal(read(60),5)
assert.deepEqual([read(4180),read(4184)],[2770,2830])
// Site permits and survey data are distinct. Sampling and archiving R3
// confirms the map without changing the historical estimate or ore count.
restore(privateLog)
for(const id of [111,114,115,113,114]) g.quarry_act(id)
assert.equal(g.quarry_access(3),1)
assert.equal(g.ore(),12)
for(const id of [240,240,240,240,240,240,242,242,242,244,245,244]) g.rover_act(id)
assert.equal(read(3368),1)
restore(save())
assert.doesNotMatch(map(),/RIDGE HALL|ROVER LOG/)
launch(2)
assert.match(map(),/RIDGE HALL R3.*ROVER LOG MATCH/)
for(const site of [3,2,1,0])g.quarry_act(110+site)
restore(save())
assert.deepEqual([3272,3276,3280,3284].map(read),[40,18,20,10])
assert.deepEqual([read(4180),read(4184)],[2770,2830])
assert.match(map(),/RIDGE HALL R3.*ROVER LOG MATCH/)
console.log('PASS private maps, muted cues, separate review dates, lost fix, K17 recovery, ridge identity and cold flights')
