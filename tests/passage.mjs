// Home dispatches, competing offers and the two station launch profiles.
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const book = 7101024
const view = () => new DataView(g.memory.buffer)
const word = p => view().getUint32(p,true)
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const load = bytes => {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
const reload = (s=save()) => {
  g=fresh()
  assert.equal(load(s),1)
  g.boot(1)
  g.frame(200)
  g.key(1)
  assert.deepEqual(save(),s)
}
const step = n => { while(n-->0) g.update(0) }
const key = k => { g.frame(1000); g.key(k) }
const act = id => {
  const bearing=word(96), docked=!(word(44)&1)
  g.passage_act(id)
  if(id===757 && docked){
    assert.equal(word(96),bearing,'launch from rest must preserve the berth heading')
    assert.equal(g.speed(),0)
  }
}
const cash = n => {
  assert.equal(g.passage_cash(),n)
  assert.equal(g.passage_valid(book,g.year()),1)
}
const denied = id => {
  const s=save()
  act(id)
  assert.deepEqual(save(),s,'blocked '+id)
}
function report(){
  const before=save()
  g.hd.value=1
  g.frame(1000)
  g.runsDrawn.value=0
  g.passage_draw(380)
  g.hd.value=0
  assert.deepEqual(save(),before)
  return Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return Buffer.from(g.memory.buffer,p+16,view().getUint8(p+14)).toString()
  }).join('\n')
}
const fly = port => {
  const start = word(0)
  key(7)
  step(600)
  reload()
  for(let i=0;i<6000 && word(44)!==port;i++) step(1)
  assert.equal(word(44),port)
  return word(0)-start
}
g.boot(0)
for(let i=0;i<4;i++) key(1)
fly(2)
key(1)
step(180)
assert.equal(word(60),5)
g.frontier_init()
// Existing Veil destination and v6 opt-in, as set by opening both pages.
view().setUint32(4104,1,true)
view().setUint32(7104092,1,true)
const start=save()
assert.equal(start[28],6)
reload()
cash(100)
g.passage_draw(380)
assert.deepEqual(save(),start)
denied(758)
act(752)
cash(80)
denied(752)
denied(753)
act(751)
denied(754)
reload()
act(757)
denied(750)
fly(0)
assert.equal(word(2700),1,'ordinary ship freight still paid')
denied(753)
act(750)
denied(752)
act(753)
cash(140)
const haven=save()
act(752)
cash(120)
act(757)
const standard=fly(2)
act(753)
cash(180)
denied(753)
act(751)
act(755)
denied(755)
denied(756)
cash(150)
act(757)
fly(0)
cash(150)
assert.equal(word(book+20),2)
reload()
act(756)
cash(70)
denied(756)
reload()
act(758)
assert.equal(view().getFloat64(80,true),130)
const fitted=fly(2)
cash(70)
act(758)
assert.equal(view().getFloat64(80,true),-130)
fly(0)
cash(70)

reload(haven)
act(752)
act(758)
cash(100)
assert.equal(view().getFloat64(80,true),110)
const hired=fly(2)
assert.ok(fitted<hired && hired<standard)
act(753)
cash(160)

// Only docked pilots can order work. Hiring the second rail crosses
// the 80-credit fitting threshold on the trip back to Haven.
reload(haven)
act(751)
act(755)
act(758)
assert.match(report(),/DOCK AT HAVEN OR KESTREL/)
denied(757)
fly(2)
cash(90)
assert.doesNotMatch(report(),/INSUFFICIENT TRADING CREDIT/)
act(758)
fly(0)
cash(70)
assert.match(report(),/INSUFFICIENT TRADING CREDIT/)
denied(756)
assert.equal(word(book+20),2)

// A competitor takes only an unclaimed seal. Compare a copy run to a
// previously reserved delivery and a forfeited handling fee.
reload(start)
g.advance(2)
act(752)
act(757)
fly(0)
act(753)
cash(115)
reload()
denied(753)
reload(start)
act(752)
g.advance(2)
act(751)
act(755)
reload()
act(757)
fly(0)
act(750)
act(753)
cash(110)
reload(start)
act(752)
act(754)
cash(80)
reload()
denied(752)
denied(753)
denied(758)

// Recompute the file checksum to exercise staged record validation.
for(const [offset,value] of [[0,4],[4,2],[8,1],[16,2],[20,3],[24,1],[28,1],[252,1]]) {
  const original=save()
  const data=original.slice()
  const v=new DataView(data.buffer)
  v.setUint32(data.length-4100+1024+offset,value,true)
  reseal(data)
  assert.equal(load(data),0,'reject field '+offset)
  assert.deepEqual(save(),original)
}
console.log('Free Traders: home dispatches, career switch, rival and rail launch ticks', {standard,hired,fitted})
