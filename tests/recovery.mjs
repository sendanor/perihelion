// Exercise a powerless ship, rescue, freight settlement and an expired survey.
import {textRuns} from './game-io.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync('build/ledger.wasm'))
const g = new WebAssembly.Instance(module).exports
const view = new DataView(g.memory.buffer)
const word = p=>view.getUint32(p,true)
const key = k=>{g.frame(1000);g.key(k)}
const enter = (index=0)=>{while(index-->0) key(4); key(1)}
const tick = n=>{while(n-->0) g.update(0)}
const load = ()=>assert.equal(g.resume(g.snapshot()),1)
const saved = ()=>new Uint8Array(g.memory.buffer,1024,g.snapshot()).slice()
function rejectField(offset,value) {
  const before = saved()
  const original = word(offset)
  view.setUint32(offset,value,true)
  const length = g.snapshot() // Correct checksum, impossible transaction.
  view.setUint32(offset,original,true)
  assert.equal(g.resume(length),0)
  assert.deepEqual(saved(),before)
}
const fly = port=>{
  key(7)
  for(let i=0;i<8000 && word(44)!==port;i++) tick(1)
  assert.equal(word(44),port)
}
g.boot(0)
enter()
enter()
enter()
enter()
// Simulate an empty tank with its corresponding debit in the fuel account.
view.setUint32(100,0,true)
view.setUint32(144,10000,true)
load()
key(2)
enter(7)
assert.equal(g.scene.value,15)
enter(1)
assert.equal(word(100),10000)
assert.equal(word(140),80000)
assert.equal(word(2708),1)
assert.equal(word(52),5)
load()
fly(2)
enter()
tick(180)
assert.equal(g.balance(),12)
const history=saved()
key(18)
assert.equal(g.scene.value,14)
key(18)
assert.deepEqual(saved(),history,'review leaves dated entries unchanged')
for(const [field,value] of [[2612,0],[2616,4],[2636,1],[2648,3],[2652,1],[2652,2],[2652,3],[2660,101],[2668,1]])
  rejectField(field,value)
for(let i=1;i<=2;i++) {
  enter()
  enter(1) // Select freight at Kestrel.
  enter(1) // Confirm before saving and reloading the departure.
  load()
  fly(0)
  assert.equal(word(2700),i)
  assert.equal(g.balance(),12+3*i)
  load()
  tick(120)
  assert.equal(word(2700),i)
  enter()
  enter(1) // Select Kestrel.
  enter(1) // Explicit undock.
  fly(2)
}
enter()
enter() // Select Echo.
enter(1) // Explicit undock.
fly(0)
enter()
enter()
for(let i=0;i<17;i++) key(6)
enter()
enter()
enter()
assert.equal(word(2608),3)
enter()
enter(2)
assert.equal(word(2620),1)
const active = saved()
assert.equal(g.trigger(),0)
g.act(61) // Another launch during a manual survey.
assert.deepEqual(saved(),active)
key(11)
assert.equal(word(2628),0,'manual exposure outside the window rejected')
tick(5400)
assert.equal(word(2620),4)
assert.equal(word(2632),0)
load()
fly(2)
enter()
enter() // Select Echo.
enter(1) // Explicit undock.
fly(0)
enter()
enter()
enter()
fly(2)
assert.equal(word(2620),3)
const received = saved()
assert.equal(g.trigger(),0)
assert.deepEqual(saved(),received)
assert.equal(word(2612),3)
key(18)
assert.equal(g.scene.value,14)
load()
// Both lab options leave enough for a round trip even without extra freight.
const atMill = saved()
for (const lab of [1,2]) {
  new Uint8Array(g.memory.buffer,1024,atMill.length).set(atMill)
  assert.equal(g.resume(atMill.length),1)
  view.setUint32(2700,0,true)
  g.act(64+lab)
  g.act(67-lab) // A second purchase would otherwise switch labs.
  assert.equal(g.balance(),12-4*lab)
  assert.equal(word(2636),lab)
  g.act(67)
  load()
  assert.equal(g.balance(),10-4*lab)
  tick(420)
  assert.equal(g.balance(),10-4*lab)
}
console.log('PASS rescue, freight, invalid saves, duplicate requests, expiry, retry and fares')

// These entry points live only in the ledger build, alongside balance and
// trigger. Exercise production fallbacks without new in-game commands.
const client = new WebAssembly.Module(readFileSync('build/game.wasm'))
const publicExports = WebAssembly.Module.exports(client).map(e=>e.name)
for (const name of ['deck_end','catalog_at','estimate','attempt','route_warning'])
  assert.ok(!publicExports.includes(name),name+' leaked into the public build')
const probe = new WebAssembly.Instance(module).exports
const mem = new Uint8Array(probe.memory.buffer)
const base = 7102560
for(const deck of [0,1]){
  mem.set([deck<<6,3,deck<<6,4,(1-deck)<<6,5],base+392)
  assert.equal(probe.deck_end(base,deck,0),0)
  assert.equal(probe.deck_end(base,1-deck,2),0)
  assert.equal(probe.deck_end(base,deck,3),2)
  assert.equal(probe.deck_end(base,1-deck,3),3)
}
for(const [rank,code] of [0,3,4,7,8,-1].entries())
  assert.equal(probe.catalog_at(rank),code)
assert.equal(probe.catalog_at(0xffffffff),-1)
for(const pin of [931,932]){
  const flight = new WebAssembly.Instance(module).exports
  const bytes = new Uint8Array(flight.memory.buffer)
  flight.boot(0)
  flight.scene.value=48
  bytes.fill(0x5a,7102303,7102433)
  const before=bytes.slice(7102432,7104096)
  flight.attempt(pin,1)
  assert.equal(flight.scene.value,48)
  assert.equal(flight.route_warning(),7148000)
  assert.equal(bytes[7102303],0x5a)
  assert.deepEqual(bytes.slice(7102304,7102432),new Uint8Array(128))
  assert.deepEqual(bytes.slice(7102432,7104096),before)
  flight.hd.value=1
  assert.equal(flight.estimate(pin-931,1),0)
  assert.ok(textRuns(flight).includes('NO SAFE PATH / SELECT ANOTHER PAD'))
  assert.equal(flight.estimate(pin-931,800),pin===931?3368:4157)
  assert.deepEqual(bytes.slice(7102304,7102432),new Uint8Array(128))
  assert.deepEqual(bytes.slice(7102432,7104096),before)
  flight.attempt(pin,800)
  assert.equal(flight.scene.value,49)
  assert.equal(flight.route_warning(),0)
  assert.equal(bytes[7102424],1)
}
console.log('PASS empty and mixed decks, exhausted catalog and low-reserve launch at both sites')

for(const name of ['clear_depth','save_axes','restore_axes'])
  assert.ok(!publicExports.includes(name))
const depth=2097152+40*640*4,end=2097152+276*640*4
mem.fill(0x5a,depth-1,end+1)
const colour=mem.slice(65536,65536+640*360*4)
probe.clear_depth()
assert.equal(mem[depth-1],0x5a)
assert.equal(mem[end],0x5a)
assert.deepEqual(mem.subarray(depth,end),new Uint8Array(end-depth))
assert.deepEqual(mem.slice(65536,65536+640*360*4),colour)
const live=20000,scratch=7291200
const axes=new Float64Array(mem.buffer,live,9)
axes.set([0.6,-0.8,0,0.8,0.6,-0,0,0,1])
const original=axes.slice()
for(const p of [live,scratch])mem[p-1]=mem[p+72]=0xa5
probe.save_axes()
axes.fill(99)
probe.restore_axes()
assert.deepEqual(axes,original)
for(const p of [live,scratch])assert.deepEqual([mem[p-1],mem[p+72]],[165,165])
console.log('PASS cockpit depth row limits, preserved colour and nine restored camera entries')
