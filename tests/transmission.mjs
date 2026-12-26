// Run life.mjs --fixtures and mayday.mjs --fixtures first.
// Only the initial three-axis drift is synthetic. The channel, impact,
// relay loss, air draw and all orders go through the ordinary game.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const control=!process.env.LINE_COUNT&&process.env.DISTRESS_CONTROL&&new WebAssembly.Module(readFileSync(process.env.DISTRESS_CONTROL))
const file=name=>Uint8Array.from(readFileSync('build/'+name+'.sav'))
let g
function cold(bytes){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function checkpoint(){
  const bytes=snapshot(g)
  if(control){
    const old=new WebAssembly.Instance(control).exports
    continueSave(old,bytes)
    assert.deepEqual(snapshot(old),bytes)
  }
  return bytes
}
function frame(){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(...ids){
  for(const id of ids){
    frame()
    assert.ok(actionIds(g).includes(id),[g.scene.value,id,actionIds(g)])
    g.touch_action(g.scene.value,id)
  }
}
function tick(n,mask=0){while(n-->0)g.update(mask)}
function load(bytes){
  assert.equal(importSave(g,bytes),1)
  g.imported(1)
  assert.deepEqual(snapshot(g),bytes)
}
const missing=/SENT AIR NOT SAVED.*SENT VECTOR NOT SAVED/
const archived=/SENT AIR SEC|SENT V[XYZ] CM\/S/
function absent(){
  assert.doesNotMatch(frame(),archived)
  assert.doesNotMatch(frame(),missing)
}
function restored(reading=/SENT TANK 10000 SENT SPEED M\/S 13 SENT SEC/){
  act(1139)
  const report=frame()
  assert.match(report,missing)
  assert.match(report,reading)
  assert.doesNotMatch(report,archived)
  act(1140)
}
function packet(){
  const report=frame()
  assert.match(report,/SENT AIR SEC 9 SENT VX CM\/S - 1235 SENT VY CM\/S 525 SENT VZ CM\/S 0/)
  assert.doesNotMatch(report,missing)
  assert.deepEqual(actionIds(g),[1140,1143])
  return report
}
cold(file('life-leak'))
tick(10220)
const drift=new DataView(g.memory.buffer)
for(const [offset,n] of [[80,-12.348],[88,5.25],[156,-0.002]])drift.setFloat64(offset,n,true)
const start=checkpoint()
cold(start)
const v=new DataView(g.memory.buffer)
if(process.argv.includes('--fixtures'))writeFileSync('build/transmission.sav',start)
const credits=g.funds()
act(1139,1141,1141)
absent()
act(1142)
const sent=checkpoint()
act(1139)
assert.match(packet(),/FINCH.*AWAITING REPLY/)
act(1140)
tick(59,4)
act(1139)
assert.match(packet(),/AWAITING REPLY.*AIR RESERVE SEC 8/)
act(1140)
tick(1,4)
const reply=checkpoint()
act(1139)
assert.match(packet(),/FLYING TO YOUR POSITION.*AIR RESERVE SEC 8/)
assert.notEqual(v.getFloat64(80,true),-12.348)
assert.equal(v.getUint32(100,true),9940)
const bad=reply.slice()
bad[bad.length-1]^=1
assert.equal(importSave(g,bad),0)
assert.deepEqual(snapshot(g),reply)
packet()
act(1143)
assert.equal(g.funds(),credits)
assert.equal(v.getUint32(7333848,true),0)
act(1139)
absent()
act(1141,1141,1142,1139)
assert.match(frame(),/SENT AIR SEC 8/)
assert.doesNotMatch(frame(),/SENT VX CM\/S - 1235/)
act(1143)

// A same-instance import at the identical send tick must invalidate the
// copy too. Neither a restored reply nor a later live estimate recreates it.
load(start)
act(1139,1141,1141,1142)
assert.deepEqual(snapshot(g),sent)
load(sent)
restored()
tick(60)
restored()
cold(reply)
restored()
load(start)
act(1139)
absent()
act(1142)
load(file('mayday'))
act(1139)
absent()
act(1142)
g.suspend()
act(2,13,51,15,15,1139)
absent()
act(1142,1139)
assert.match(frame(),/SENT AIR SEC 180/)
assert.doesNotMatch(frame(),/SENT VX CM\/S - 1235/)

// Slow three-axis flight is different from rest despite the same v7
// whole-speed field. Restoring that value gives no evidence of motion.
cold(file('life-leak'))
tick(10655)
tick(14,34)
tick(10,4)
assert.ok(g.speed()>0&&g.speed()<1)
act(1139,1141,1141)
assert.match(frame(),/SPEED M\/S <1/)
act(1142)
const slow=checkpoint()
act(1139)
const drifting=/SENT SPEED M\/S <1 .*SENT VX CM\/S - 72 SENT VY CM\/S - 24 SENT VZ CM\/S 24/
assert.match(frame(),drifting)

// One tick of cabin air remains at the reply. The original two-second
// reading survives suit isolation until the pilot calls again in motion.
act(1140)
tick(60)
assert.equal(g.aid_stage(),2)
assert.equal(g.life_seconds(),1)
tick(1)
act(1139)
assert.match(frame(),/SENT AIR SEC 2 .*SUIT ONLY AIR RESERVE SEC 0 /)
act(1143,1139,1141,1141,1142)
const retry=checkpoint()
act(1139)
const live=frame()
assert.match(live,/SENT AIR SEC 0 /)
assert.match(live,drifting)

// A same-instance restore must discard the vector just like a cold start.
// Both v7 records retain only the whole speed, truncated to zero m/s.
const recorded=/SENT TANK 9990 SENT SPEED M\/S 0 SENT SEC/
load(retry)
restored(recorded)
cold(retry)
restored(recorded)
cold(slow)
restored(recorded)

// A live empty bottle is a measurement. It cannot be encoded as missing.
cold(file('life-suit'))
act(1139,1141,1141,1142,1139)
assert.match(frame(),/SENT AIR SEC 0 /)
assert.doesNotMatch(frame(),missing)

// Re-send over the real closing relay before its last clear tick.
cold(file('mayday-cut'))
act(1139,1143,1139,1141,1142,1139)
assert.match(frame(),/SENT AIR SEC 180/)
act(1140)
tick(30)
assert.equal(g.aid_stage(),6)
act(1139)
assert.match(frame(),/CONTACT LOST/)
absent()
assert.deepEqual(actionIds(g),[1140,1143])
console.log('PASS send vector and cabin, reply, import isolation, cancellation, retry, new career and relay loss')
