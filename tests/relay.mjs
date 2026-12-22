// The original tide chart stays under the player's original agreement.
// Vell's new letters have their own permission and commissioning date.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p => new DataView(g.memory.buffer).getUint32(p,true)
const put = (p,v) => new DataView(g.memory.buffer).setUint32(p,v,true)
const save = () => new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
const load = bytes => {
  new Uint8Array(g.memory.buffer,5440000,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}
const reload = (s=save()) => {
  g=fresh()
  assert.equal(load(s),1)
  g.boot(1)
  key(1)
  assert.deepEqual(save(),s)
}
const panel = () => {
  const scene = g.scene.value, before = save()
  for (const t of [10,11]) {
    g.scene.value = 34
    try { g.frame(t) } finally { g.scene.value = scene }
    assert.deepEqual(save(),before,'drawing relay panel at '+t)
  }
  const slots = new Uint32Array(g.memory.buffer,10016,g.actionCount.value*5)
  return Array.from({length:g.actionCount.value},(_,i)=>slots[i*5])
}
const act = id => {
  panel()
  g.relay_act(id)
  panel()
}
const advance = years => {
  panel()
  g.advance(years)
  panel()
}
const refuse = id => {
  const state=save()
  act(id)
  assert.deepEqual(save(),state,'unexpected change on '+id)
}
const key = k => {g.frame(1000); g.key(k)}
const enter = (index=0) => {
  while(index-->0) key(4)
  key(1)
}
const tick = n => {while(n-->0) g.update(0)}
const fly = dest => {
  key(7)
  for(let i=0;i<8000 && word(44)!==dest;i++) tick(1)
  assert.equal(word(44),dest)
}
const pilot = origin => {
  g = fresh()
  g.boot(0)
  enter()
  enter(origin)
  enter()
  enter()
  fly(2)
  enter()
  tick(180)
  refuse(550)
  refuse(551)
  enter()
  enter()
  fly(0)
  enter()
  enter()
  for(let i=0;i<17;i++) g.key(6)
  enter()
  assert.equal(word(2608),1)
  if(origin) enter(1) // repair before the live exchange
  enter()
  enter()
  assert.equal(word(2608),3)
  enter()
  enter()
  fly(2)
  enter()
  enter(origin)
  enter()
  tick(420)
  enter()
  enter()
  fly(2)
  enter()
  enter()
  for(let i=0;i<22;i++) g.key(6)
  enter()
  enter(origin?0:1)
  assert.equal(word(2648),2+origin)
  refuse(551)
  enter()
  tick(420)
  assert.equal(word(2640),24)
  key(19)
  // Use the chart button regardless of how many other services are present.
  g.frame(1000)
  for(let p=10000;p<10320;p+=20) {
    if(word(p+16)!==108) continue
    const xy=[word(p)+4,word(p+4)+4]
    g.pointer(...xy,1)
    g.pointer(...xy,2)
    break
  }
  assert.equal(g.scene.value,23)
  assert.equal(word(2612),origin?1:3)
  if(!origin) {
    refuse(551)
    act(550)
    assert.equal(word(2612),1)
  }
  refuse(550)
  assert.equal(word(60),5)
  assert.equal(word(2668),origin)
  reload()
}
const codes = Array.from({length:12},(_,i)=>i).filter(i=>g.relay_candidate(i))
assert.deepEqual(codes,[0,3,4,7,8])
for(const origin of [0,1]) {
  pilot(origin)
  const cash=g.funds()
  const unpaid=save()
  // Isolate catalog dispatch from the validator. A full-range sample ID
  // is a component input, not a claim that the campaign can reach that tick.
  for(const sample of [0,1,2,3,4,0xfffffffb,0xfffffffc,0xfffffffd,0xfffffffe,0xffffffff]){
    put(2628,sample)
    g.relay_act(551)
    assert.equal(word(4292),codes[sample%5])
    assert.equal(g.funds(),cash-1)
    reload(unpaid)
  }
  assert.ok(panel().includes(551))
  put(3208,word(3208)-cash)
  assert.equal(g.funds(),0)
  assert.ok(!panel().includes(551))
  refuse(551)
  reload(unpaid)
  advance(9)
  assert.equal(word(4288),0)
  assert.equal(word(4304),0)
  assert.equal(word(2668),origin)
  reload(unpaid)
  act(551)
  assert.equal(g.funds(),cash-1)
  assert.equal(word(4288),1)
  assert.equal(word(4304),0)
  // Test each first-receipt bound before a sighting or repair could reject it.
  for(const [year,first,allowed] of [[994,995,1],[995,996,0],[0,2,0]]) {
    put(4288,first)
    assert.equal(g.relay_valid(4288,year),allowed)
  }
  put(4288,1)
  const fault=codes[word(2628)%5]
  assert.equal(word(4292),fault)
  refuse(551)
  reload()
  act(552)
  assert.equal(word(4304),1)
  advance(1)
  assert.equal(word(4304),1)
  refuse(553)
  refuse(554)
  assert.equal(word(4296),0)
  reload()
  enter()
  enter(1) // freight home still pays and samples the repeater en route
  fly(0)
  assert.equal(g.funds(),cash+2)
  assert.equal(word(4296),2)
  const sampled=save()
  g.relay_draw(0)
  g.relay_draw(9000)
  assert.deepEqual(save(),sampled)
  const action=553+(fault&1)
  advance(3)
  refuse(action)
  assert.equal(word(4300),0)
  assert.equal(word(4304),5)
  reload(sampled)
  refuse(554-(fault&1))
  assert.equal(word(4292),fault)
  act(action)
  assert.equal(g.funds(),cash+1)
  assert.equal(word(4300),2)
  assert.equal(word(4304),2)
  advance(4)
  assert.equal(word(4304),6)
  reload()
  refuse(action)
  assert.equal(word(2668),origin)
  // Recompute the file checksum to exercise domain validation on import.
  const valid=save()
  for(const [offset,bad] of [[0,0],[0,996],[0,g.year()+2],[4,(fault+4)%12],[8,1],[12,5],[16,5],[124,1]]) {
    const data=valid.slice()
    const view=new DataView(data.buffer)
    view.setUint32(data.length-4100+192+offset,bad,true)
    let sum=0x811c9dc5
    for(const byte of data.slice(0,-4)) sum=Math.imul(sum^byte,16777619)
    view.setUint32(data.length-4,sum,true)
    assert.equal(load(data),0,'invalid record at '+offset)
    assert.deepEqual(save(),valid)
  }
  // Vary the original exposure tick in a fixture to cover every binding.
  for(const [rank,code] of codes.entries()) {
    reload(unpaid)
    put(2628,10000+rank)
    act(551)
    assert.equal(word(4292),code)
    advance(2)
    put(44,3)
    const sample = x => {
      new DataView(g.memory.buffer).setFloat64(64,x,true)
      g.relay_tick()
    }
    sample(2399)
    put(4096,1)
    sample(2400)
    assert.equal(word(4296),0)
    put(4096,0)
    sample(2400)
    put(44,2)
    refuse(554-(code&1))
    act(553+(code&1))
    assert.equal(word(4300),2)
    assert.equal(g.relay_valid(4288,2),1)
  }
}
console.log('PASS both research returns, funded tide letters, 5 of 12 incidents, freight log, early or independent fix, save rejection')
