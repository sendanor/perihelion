// Acceptance boundaries of the v6 surface log. Recompute the checksum
// independently so malformed records actually reach the semantic checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g=fresh()
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
function act(id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'missing control '+id)
  g.touch_action(g.scene.value,id)
}
function cold(bytes){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
}
function edit(bytes,fields){
  const copy=bytes.slice(),v=new DataView(copy.buffer)
  assert.equal(bytes[28],6)
  for(const [offset,value] of fields)v.setUint32(bytes.length-4100+offset,value,true)
  reseal(copy)
  return copy
}
function reject(fields){
  const before=snapshot(g)
  assert.equal(importSave(g,edit(before,fields)),0,'accepted '+JSON.stringify(fields))
  assert.deepEqual(snapshot(g),before)
}
g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && word(44)!==2;i++)g.update(0)
g.key(1)
for(let i=0;i<180;i++)g.update(0)
g.key(19)
act(101)
act(930)
act(995)
act(1138)
assert.equal(g.scene.value,49)
assert.equal(word(ship+112),0)
assert.equal(g.tower_target(),2)
assert.equal(g.tower_permit(),0)
assert.equal(g.tower_wait(),0)
assert.equal(g.tower_replied(),0)
const silent=snapshot(g)
cold(silent)
for(const [p,n] of [[4024,16],[4024,96],[4024,40],[4024,0xffffffff],[4028,1],
  [4032,1],[4036,1],[4040,1],[4044,1]])reject([[p,n]])
reject([[4024,0],[4028,1]])
reject([[4032,65536],[4036,1]])
reject([[4032,1],[4036,3]])
reject([[4032,1],[4036,1],[4040,g.tower_below()]])
for(let i=0;i<95;i++)g.update(0)
assert.equal(g.tower_permit(),0,'silence is not a legacy descent')
act(1131)
act(1133)
act(1132)
assert.equal(g.tower_replied(),1)
assert.equal(g.tower_permit(),0)
cold(snapshot(g))
act(1131)
act(1134)
assert.equal(g.tower_permit(),2)
assert.equal(g.tower_wait(),90)
assert.equal(g.tower_replied(),1)
reject([[4028,91]])
g.key(7)
assert.equal(word(ship+112),1)
reject([[4024,33]])
reject([[4024,32],[4028,0]])
for(let i=0;i<90;i++)g.update(0)
const active=snapshot(g)
console.log('PASS silent manual from Cape, independent response and atomic rejection of malformed calls')

// Test altitude scaling on both sides of the Cape boundary. Keep
// actual position and the pilot's chosen authority through a cold start.
for(const [x,h,district] of [[1500,2000,2],[1740,100,2],[1240,100,3]]){
  cold(active)
  g.manual()
  const k=1+h/10000
  new Float64Array(g.memory.buffer,ship,6).set([x*k,-1200*k,Math.sqrt(1e8-x*x-1440000)*k,0,0,0])
  for(let i=0;i<2;i++){
    assert.equal(g.tower_below(),district)
    g.hd.value=1
    g.frame(0)
    const labels=Array.from({length:g.runsDrawn.value},(_,j)=>{
      const p=5308416+128*j
      return Buffer.from(g.memory.buffer,p+16,new DataView(g.memory.buffer).getUint8(p+14)).toString()
    }).join(' ')
    assert.equal(labels.includes('WRONG ZONE'),district===3)
    act(1131)
    g.frame(0)
    assert.equal(actionIds(g).includes(1135),district===3)
    act(1132)
    cold(snapshot(g))
  }
}

// A saturated history is not a free pass. Both counters are at their
// maximum and only the active authority can change its assessment.
cold(edit(silent,[[4016,65535],[4020,2],[4032,65535],[4036,2]]))
const before=g.funds()
assert.ok(before>0)
const x=1500,y=-1200
new Float64Array(g.memory.buffer,ship,6).set([x,y,Math.sqrt(10000.001**2-x*x-y*y),0,0,-0.8])
g.update(0)
assert.equal(word(ship+120),3)
assert.equal(g.tower_breach(),2)
assert.equal(g.tower_strikes(),65535)
assert.equal(g.tower_fine(),1)
assert.equal(g.berth_strikes(),65535)
assert.equal(g.berth_fine(),2)
assert.equal(g.funds(),before-1)
cold(snapshot(g))
reject([[4040,1]])
reject([[4024,34]])
reject([[4032,0],[4036,0]])
for(let i=0;i<90;i++)g.update(0)
assert.equal(g.funds(),before-1)
console.log('PASS radial projection, both warnings, saturated charge and isolated station history')
