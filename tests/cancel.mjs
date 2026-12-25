// Confirm a live quote, retain completed modules and reclaim each reservation once.
import {textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(code).exports
const coast = 7102560
let g = fresh()
const memory = () => new Uint8Array(g.memory.buffer)
const save = () => memory().slice(5440000,5440000+g.pack())
const load = bytes => {memory().set(bytes,5440000);return g.unpack(bytes.length)}
const tick = n => {while (n-->0) g.update(0)}
const actions = () => {
  g.frame(0)
  const v = new DataView(g.memory.buffer)
  return Array.from({length:g.actionCount.value},(_,i)=>v.getUint32(10016+20*i,true))
}
const act = id => {
  assert.ok(actions().includes(id),'Unavailable action '+id)
  g.touch_action(g.scene.value,id)
}
const order = (placed,paid,built,left,ore) => {
  assert.deepEqual([...memory().slice(coast+293,coast+297),g.ore()],[placed,paid,built,left,ore])
}
function reload() {
  const prior = save()
  g = fresh()
  assert.equal(load(prior),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  assert.equal(g.scene.value,50)
  assert.deepEqual(save(),prior)
}

g.boot(0)
for (const k of [1,1,1,1,7]) {g.frame(0);g.key(k)}
for (let i=0;i<7500 && memory()[44]!==2;i++) g.update(0)
g.key(1)
tick(180)
g.key(19)
for (const id of [101,111,114,115,930,931]) act(id)
tick(4500)
act(938)
assert.equal(g.scene.value,50)
act(950) // pad
g.key(6)
act(950) // corridor
g.key(3)
act(953)
act(950) // power
g.key(4)
g.key(6)
act(955)
act(950) // lab
act(957)
order(4,4,0,120,4)
function verifyTimer(max){
  const valid=save()
  const at=valid.length-4100+2560+296
  assert.equal(new DataView(valid.buffer).getUint16(at,true),max)
  reload()
  const forged=valid.slice()
  new DataView(forged.buffer).setUint16(at,max+1,true)
  reseal(forged)
  assert.equal(load(forged),0,'queue exceeds duration of current module')
  assert.deepEqual(save(),valid,'invalid queue must preserve the live site')
}
verifyTimer(120)
tick(120)
verifyTimer(60)
tick(59) // one tick before the second module finishes
const prior = save()
act(959)
g.hd.value=1
assert.deepEqual(actions(),[960,961])
const review=textRuns(g)
assert.equal(review.filter(t=>t.includes('PARTIAL PROGRESS')).length,1)
const warning=review.indexOf('PARTIAL PROGRESS WILL RESET.')
assert(warning>=0)
assert.equal(memory()[5308416+128*warning+15],5)
g.hd.value=0
tick(180)
assert.deepEqual(save(),prior,'review pauses the quoted order')
act(960)
tick(1)
order(4,4,2,120,4)
tick(10)
act(959)
reload()
assert.ok(!actions().includes(961),'restore discards pending confirmation')
tick(1)
order(4,4,2,109,4)

// A second site claiming the same eight ore would make a refund impossible.
// Keep its own surveyed terrain. Only copy the layout and the order record.
const now = save()
const broken = now.slice()
const start = broken.length-4100+2560
broken.copyWithin(start+512,start,start+64)
broken.copyWithin(start+512+290,start+290,start+362)
reseal(broken)
assert.equal(load(broken),0,'combined reservations exceed mined stock')
assert.deepEqual(save(),now,'rejected import is atomic')

g.key(5)
g.key(4)
act(954)
act(950) // extra store, unpaid
order(5,4,2,109,4)
act(959)
act(956)
order(4,4,2,109,4)
act(950)
act(959)
act(961)
g.touch_action(50,961) // stale tap in the same frame
order(5,2,2,0,9)
assert.ok(!actions().includes(959))
g.touch_action(50,961)
tick(600)
reload()
order(5,2,2,0,9)
assert.deepEqual([...memory().slice(coast,coast+64)].filter(Boolean).sort(),[1,2,3,4,5])
act(957)
act(957)
order(5,5,2,120,2)
tick(419)
order(5,5,4,1,2)
act(959)
g.frame(0)
g.key(12) // keyboard confirmation
g.key(1)
order(5,4,4,0,4)
act(956)
reload()
order(4,4,4,0,4)
assert.ok(!actions().includes(959))
// Spend the remaining four ore on another site. Only its reservation
// belongs in the refund, even though Coast still has a finished outpost.
act(949)
act(936)
tick(4200)
act(1181)
act(930)
act(932)
tick(4500)
act(938)
act(950)
g.key(6)
act(950)
act(957)
tick(30)
reload()
order(4,4,4,0,1)
act(959)
act(961)
reload()
order(4,4,4,0,4)
assert.deepEqual([...memory().slice(coast+512+293,coast+512+297)],[2,0,0,0])
console.log('PASS paid work review, ore conservation, draft recovery, duplicate taps and interrupted orders')
