// Fly a single career through research, two supply chains and a century.
// Only choose actions actually offered by the WATT UI.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'dist/game.wasm'))
const fresh = () => new WebAssembly.Instance(module).exports
let g = fresh()
const word = p=>new DataView(g.memory.buffer).getUint32(p,true)
const save = ()=>new Uint8Array(g.memory.buffer,1024,g.snapshot()).slice()
const load = bytes=>{
  new Uint8Array(g.memory.buffer,1024,bytes.length).set(bytes)
  return g.resume(bytes.length)
}
const reload = ()=>{
  const s = save()
  g = fresh()
  assert.equal(load(s),1,'resume at sector '+word(2600))
  g.boot(1)
  g.frame(200)
  g.key(1)
  assert.deepEqual(save(),s)
}
const step = n=>{while(n-->0)g.update(0)}
const key = k=>{g.frame(1000);g.key(k)}
const enter = ()=>key(1)
const select = id=>{
  g.frame(1000)
  const choices = []
  for(let i=0;i<32;i++) {
    const p = 10000+20*i
    if(word(p+16)===id){
      const xy=[word(p)+3,word(p+4)+3]
      g.pointer(...xy,1)
      g.pointer(...xy,2)
      return
    }
    choices.push(word(p+16))
  }
  assert.fail('No action '+id+' scene '+g.scene.value+' found '+choices)
}
const fly = port=>{
  key(7)
  step(600)
  reload()
  for(let i=0;i<7500 && word(44)!==port;i++) step(1)
  assert.equal(word(44),port)
}
const base = ()=>{key(19);assert.equal(g.scene.value,16)}
const back = ()=>key(2)
const wait = id=>{select(id);select(216)}
g.boot(0)
enter()
enter()
enter()
enter()
fly(2)
enter()
step(180)
assert.equal(word(60),5)
const before = save()
assert.equal(before[28],3)
if(process.argv.includes('--fixture')) writeFileSync('build/berth.sav',before)
base()
const charter = save()
assert.equal(charter[28],4)
assert.equal(g.funds(),2)
for(const invalid of [charter.slice(0,-1),charter.slice(0,before.length),charter.map((v,i)=>i===900?v^1:v)]){
  assert.equal(load(invalid),0)
  assert.deepEqual(save(),charter)
}
select(101)
select(111)
select(114)
select(115)
assert.equal(g.ore(),12)
reload()
assert.equal(g.site(),1)
assert.equal(g.ore(),12)
base()
select(104)
wait(211)
assert.equal(g.year(),2)
back()
select(103)
select(180)
back()
select(104)
wait(211)
reload()
assert.equal(g.year(),4)
assert.equal(g.convoy_stock(1),20)
base()
select(104)
wait(210)
assert.equal(g.convoy_stock(2),10)
wait(210)
assert.equal(g.convoy_stock(2),30)
const f = g.funds()
wait(210)
assert.equal(g.funds(),f+4)
back()
select(102)
select(140)
select(147)
assert.equal(word(3400),2)
reload()
enter()
select(53)
fly(0)
assert.equal(word(3400),4)
assert.equal(word(3212),1)
const rumor = save()
base()
select(102)
select(149)
reload()
assert.equal(g.forge_stock(),2)
base()
select(102)
select(151)
assert.equal(word(3400),5)
back()
back()
enter()
select(60)
fly(2)
assert.equal(word(3400),6)
assert.equal(word(3212),2)
assert.equal(word(60),5)
base()
select(105)
assert.equal(word(3212),3)
select(105)
assert.equal(word(3212),4)
assert.equal(g.ore(),8)
select(102)
select(152)
assert.equal(g.sensor(),1)
reload()
const pay = g.funds()
enter()
select(53)
fly(0)
assert.equal(g.funds(),pay+5)
const funded = save()
for (const pledge of [false,true]) {
  assert.equal(load(funded),1)
  if(pledge){ base();select(104);select(214);select(216);back();back() }
  const start = save()
  while(g.year()<100) g.advance(1)
  const end = save()
  assert.equal(word(3712),pledge?10:0)
  assert.equal(load(start),1)
  g.advance(13)
  assert.equal(g.year(),20)
  reload()
  g.advance(80)
  assert.deepEqual(save(),end)
  g.advance(10)
  assert.equal(word(3728),pledge?110:50)
}
assert.equal(load(rumor),1)
assert.equal(word(3212),1)
assert.equal(load(before),1)
assert.equal(word(3200),0)
assert.deepEqual(save(),before)
console.log('PASS charter, cargo, cold reload, research, mill reports, upgraded ship and 110 years')


// Leave the same skyline behind twice. The Y40 service contract buys 60 years.
// Both timelines may reopen the line from local ore after the first shutdown.
let unpaidSkyline
const skyline = () => {
  g.frame(1000)
  return Array.from({length:210},(_,y)=>new Uint32Array(g.memory.buffer,65536+4*((y+55)*640+20),295).slice())
}
for(const pledge of [false,true]){
  g=fresh()
  assert.equal(load(charter),1)
  g.boot(1)
  enter()
  base()
  select(101);select(111);select(114);select(115);back()
  select(104);select(218);select(219)
  const pin = skyline()
  select(218)
  assert.equal(word(3732),1)
  assert.equal(word(3736),30)
  if(pledge) wait(214)
  wait(213);wait(213)
  reload()
  assert.equal(g.tram_cells(),pledge?10:0)
  assert.equal(g.service(),Number(pledge))
  base();select(104)
  // Match frontages above the rail, where only development can replace sky.
  const lots = skyline().slice(90,144)
  if(pledge){
    assert.notDeepEqual(lots,unpaidSkyline)
  } else unpaidSkyline=lots
  select(218)
  assert.deepEqual(skyline(),pin,'dated skyline survives cold start')
  select(218)
  if(pledge) wait(212)
  select(218);select(220)
  assert.equal(g.ore(),8)
  assert.equal(g.tram_cells(),20)
  if(!pledge) select(221)
  reload()
  assert.equal(word(3728),pledge?110:50)
  assert.equal(word(3736),30)
  assert.equal(g.service(),1)
  if(!pledge){
    assert.equal(g.funds(),1)
    enter();select(53);fly(0)
    assert.equal(g.funds(),5,'three freight plus one Harbor Light credit')
    const first = save()
    for(const early of [false,true]){
      assert.equal(load(first),1)
      base();select(104)
      if(early){select(218);select(222);select(218)}
      wait(212);wait(211)
      assert.equal(g.beacon_on(),Number(early))
      if(!early){select(218);select(222);select(218)}
      assert.equal(g.funds(),early?4:2)
      wait(212)
      reload()
      assert.equal(g.beacon_on(),1)
      assert.equal(g.tram_cells(),0)
      assert.equal(g.service(),0)
    }
  }
}
console.log('PASS pinned night line, two centuries, local restart, light lapse, replacement and freight bonus')
