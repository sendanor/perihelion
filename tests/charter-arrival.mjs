// Pin both timestamps to physical capture. No later tick, menu refresh or
// save repair may be needed to observe the new charter report.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const seed=Uint8Array.from(readFileSync('build/land-berth.sav'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(sha(seed),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const market=[99,108,619,620]
let g,v
const word=p=>v.getUint32(p,true)
const save=()=>snapshot(g)
function cold(bytes){
  g=new WebAssembly.Instance(module).exports
  v=new DataView(g.memory.buffer)
  continueSave(g,bytes)
  assert.deepEqual(save(),bytes)
}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable '+id+' on '+g.scene.value)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
function key(id){g.frame(0);g.key(id)}

// v3 run count and payment date, v4 shortfall, original report, halt and return.
function ledger(bytes){
  const packed=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  return [572,576,712,716,720,724].map(p=>packed.getUint32(p,true))
}
function arrival(port,time,depot,spent,cash){
  const receipt=save()
  assert.deepEqual([word(0),word(44),word(100),word(140),word(144),g.passage_cash()],
    [time,port,10000,depot,spent,cash])
  assert.deepEqual(ledger(receipt),[2700,2704,3212,3216,3220,3224].map(word))
  cold(receipt)
  act(...market,753)
  assert.equal(g.passage_cash(),cash+60)
  const paid=save()
  assert.deepEqual(ledger(paid),ledger(receipt))
  cold(paid)
  g.passage_act(753)
  assert.deepEqual(save(),paid,'duplicate dispatch payment')
  return {receipt,paid}
}

const differences=[]
function leg(start,port,time,depot,spent,cash){
  cold(start)
  act(...market,752,757)
  assert.equal(g.berth_status(),4)
  key(7)
  for(let i=0;i<4108;i++)g.update(0)
  assert.equal(word(0),time-1)
  assert.ok(g.speed()>2)
  assert.equal(g.dock_ready(),0)
  const fast=save()
  g.update(0)
  const guided=arrival(port,time,depot,spent,cash)
  assert.deepEqual(ledger(guided.receipt),[1,8660,port===0?1:2,4551,8660,port===0?0:12769])

  cold(fast)
  key(1)
  assert.deepEqual(save(),fast,'capture above two metres per second')
  act(17)
  g.update(0)
  assert.deepEqual([word(0),g.dock_ready(),g.berth_status()],[time,1,4])
  const ready=save()
  if(process.argv.includes('--fixtures')){
    writeFileSync('build/charter-ready-'+port+'.sav',ready)
    writeFileSync('build/charter-arrival-'+port+'.sav',guided.receipt)
  }
  assert.deepEqual(ledger(ready),ledger(fast),'no arrival at velocity match alone')
  // The target, clearance and velocity are all correct, but the ship is free.
  g.passage_act(753)
  assert.equal(g.passage_cash(),cash)
  assert.deepEqual(save(),ready,'no payment before the physical latch')
  key(22)
  assert.equal(g.dock_ready(),0)
  const wrong=save()
  act(15)
  assert.deepEqual(save(),wrong,'capture at the wrong station')
  cold(wrong)
  key(22)
  assert.deepEqual([g.dock_ready(),g.berth_status()],[1,0])
  const silent=save()
  key(1)
  assert.equal(g.scene.value,64)
  assert.deepEqual(save(),silent,'capture without a permit')
  cold(silent)

  cold(ready)
  act(15)
  const manual=arrival(port,time,depot,spent,cash)
  // Compare whole records as well as readable dates. Keep the guided
  // result as the next leg's seed to isolate the two failure modes.
  for(const part of ['receipt','paid']){
    const a=guided[part],b=manual[part]
    if(sha(a)!==sha(b))differences.push({time,part,guided:ledger(a),manual:ledger(b),
      offsets:Array.from(a.keys()).filter(i=>a[i]!==b[i])})
  }
  return guided.paid
}
const haven=leg(seed,0,8660,83262,6738,80)
leg(haven,2,12769,80059,9941,120)
assert.deepEqual(differences,[],'manual and guided capture must commit the same dated report')
console.log('PASS charter shortage at 8660, observation at 12769, Seal and Key once each')

// Saved by the previous reader after a manual first leg. The old
// timestamp is historical. Capture must add only the new observation.
function previous(label,hash){
  const b=Uint8Array.from(readFileSync('tests/fixtures/charter-key-'+label+'.sav'))
  assert.equal(sha(b),hash)
  cold(b)
}
previous('docked','94d12405abc987173a4cea9c9e54c99873be9f0b06664315b89aa21f14c1e2a3')
assert.deepEqual(ledger(save()),[1,8660,1,4551,8661,0])
previous('approach','5c172a26fba396026012dc9ffdd35b6ce3af59b491608f83aebf58fb9832c9a0')
assert.deepEqual(ledger(save()),[1,8660,1,4551,8661,0])
act(15)
const resumed=arrival(2,12769,80059,9941,120)
assert.deepEqual(ledger(resumed.receipt),[1,8660,2,4551,8661,12769])
console.log('PASS existing report date 8661 preserved',sha(resumed.receipt),sha(resumed.paid))
