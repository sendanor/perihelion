import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync('build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
const bytes = g => new Uint8Array(g.memory.buffer)
const transfer = (g, n) => bytes(g).slice(1024,1024+n)
const restore = (g, data) => {
  bytes(g).set(data,1024)
  return g.resume(data.length)
}
const g = fresh()
g.init(1)
g.command(1)
g.command(1)
const legacy = transfer(g,g.save())
assert.equal(restore(g,legacy),1)
assert.equal(bytes(g)[2612],3)
for(let i=0;i<8;i++) g.step(2|16|64)
// A v2 record has no fractional steering trailer. Its whole pitch must
// independently reject impossible attitudes even with a valid checksum.
for(const pitch of [-91,-90,90,91]){
  const source=fresh()
  assert.equal(restore(source,legacy),1)
  new DataView(source.memory.buffer).setInt32(164,pitch,true)
  const target=fresh()
  assert.equal(restore(target,legacy),1)
  const before=transfer(target,target.snapshot())
  const valid=Math.abs(pitch)===90
  assert.equal(restore(target,transfer(source,source.save())),Number(valid))
  if(valid)assert.equal(new DataView(target.memory.buffer).getInt32(164,true),pitch)
  else assert.deepEqual(transfer(target,target.snapshot()),before)
}
const file = transfer(g,g.snapshot())
const other = fresh()
assert.equal(restore(other,file),1)
for(let i=0;i<90;i++) {
  for (const w of [g,other]) w.step(4)
}
assert.deepEqual(transfer(g,g.snapshot()), transfer(other,other.snapshot()))
const before = transfer(g,g.snapshot())
for(const bad of [file.slice(0,-1),file.slice(0,legacy.length),file.slice(0,40),
  file.map((n,i) => i===file.length-8 ? n^1 : n)]) {
  assert.equal(restore(g,bad),0)
  assert.deepEqual(transfer(g,g.snapshot()),before)
}
console.log('PASS v2 migration, mid-turn v3 restore, atomic rejection of truncation and corruption')

// Older saves may leave the shared depot just short of a full tank.
// A rescue rolls over the fuel batch only when it cannot cover the debit.
for (const depot of [1999,2000]) {
  const pilot=fresh()
  assert.equal(restore(pilot,legacy),1)
  const w=new Uint32Array(pilot.memory.buffer)
  w[100/4]=8000
  w[140/4]=depot
  w[144/4]=92000-depot
  assert.equal(restore(pilot,transfer(pilot,pilot.save())),1)
  pilot.imported(1)
  pilot.suspend()
  pilot.frame(0)
  pilot.touch_action(2,82)
  assert.equal(pilot.scene.value,15)
  pilot.frame(1)
  pilot.touch_action(15,83)
  assert.equal(pilot.scene.value,1)
  assert.deepEqual([44,52,100,2708].map(p=>w[p/4]),[1,5,10000,1])
  assert.deepEqual([140,144,2712].map(p=>w[p/4]),depot===1999?[90000,0,1]:[0,90000,0])
  const afterTow=transfer(pilot,pilot.snapshot())
  const resumed=fresh()
  assert.equal(restore(resumed,afterTow),1)
  assert.deepEqual(transfer(resumed,resumed.snapshot()),afterTow)
}
console.log('PASS exact depot debit and rescue rollover after legacy import')

// Carry an old delivery through to a dated night-line record. Pin at
// year 40 after the freight arrives, or on the day local service resumes.
for (const repair of [false,true]) {
  const pilot=fresh()
  assert.equal(restore(pilot,legacy),1)
  pilot.imported(1)
  pilot.key(7)
  for(let i=0;i<6000;i++)pilot.update(0)
  pilot.frame(0)
  pilot.key(1)
  for(let i=0;i<180;i++)pilot.update(0)
  pilot.key(19)
  assert.equal(pilot.scene.value,16)
  if (repair) {
    for(const id of [111,114,115,115]) pilot.quarry_act(id)
    assert.equal(pilot.ore(),24)
  }
  pilot.frame(0)
  pilot.touch_action(16,104)
  assert.equal(pilot.scene.value,20)
  pilot.calendar_act(214)
  pilot.calendar_act(216)
  pilot.advance(repair?110:40)
  pilot.calendar_act(218)
  if(repair) {
    pilot.calendar_act(220)
    pilot.calendar_act(221)
    assert.equal(pilot.beacon_on(),1)
  }
  pilot.calendar_act(219)
  assert.equal(pilot.tram_cells(),repair?20:70)
  pilot.advance(repair?20:70)
  assert.equal(pilot.service(),0)
  const record=transfer(pilot,pilot.snapshot())
  const resumed=fresh()
  assert.equal(restore(resumed,record),1)
  assert.deepEqual(transfer(resumed,resumed.snapshot()),record)
  const w=new Uint32Array(resumed.memory.buffer)
  assert.deepEqual([3728,3732,3736,3740].map(p=>w[p/4]),repair?[110,111,20,111]:[110,41,70,0])
  w[3736/4]--
  const invalid=transfer(resumed,resumed.snapshot())
  assert.equal(restore(pilot,invalid),0)
  assert.deepEqual(transfer(pilot,pilot.snapshot()),record)
  assert.equal(pilot.funds(),repair?1:0)
  assert.equal(pilot.ore(),repair?20:0)
  assert.equal(pilot.beacon_on(),0)
  pilot.hd.value=1
  pilot.frame(1)
  const lines=Array.from({length:pilot.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    return new TextDecoder().decode(bytes(pilot).subarray(p+16,p+16+bytes(pilot)[p+14]))
  })
  assert.ok(lines.includes(repair?'HAVEN LEFT. FREIGHT STILL OPEN. BONUS ENDED.':
    'MINE FOUR ORE TO RESTORE LOCAL SERVICE.'))
  assert.ok(lines.includes('EARN FREIGHT CREDITS TO FUND THE LIGHT.'))
}
console.log('PASS dated night-line records, low resources and forged stock after migration')
