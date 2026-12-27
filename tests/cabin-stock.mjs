// Use a real Mist allocation. The closed dispatch remains v7 inside v8,
// also underneath two v9 workshops. Only validation controls edit test bytes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'

const module=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const digest=b=>createHash('sha256').update(b).digest('hex')
const emit=process.argv.includes('--fixtures')
const rows=[]
let g,resumed,parked
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
let compared=0
function tick(n,m=0){
  for(let i=0;i<n;++i){
    g.update(m)
    if(resumed){
      resumed.update(m)
      assert.deepEqual(snapshot(g),snapshot(resumed),'cold continuation diverged')
      resumed=undefined
      compared++
    }
  }
}
const act=(...ids)=>{
  for(const id of ids){
    g.frame(0)
    assert(actionIds(g).includes(id),'unavailable action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function cold(b){
  g=fresh()
  continueSave(g,b)
  assert.deepEqual(snapshot(g),b)
}
function sample(name,stock,debt,camp){
  const b=snapshot(g), p=excursionOffset(b)
  const d=new DataView(b.buffer), air=b.length-(camp?1032:0)-12
  assert.equal(p,5440)
  assert.equal(d.getUint32(28,true),camp?9:8)
  if(camp)assert.equal(d.getUint32(b.length-8,true),8)
  assert.deepEqual([air,air+4,air-8,air-72,air-28].map(i=>d.getUint32(i,true)),[debt,7,6,0,stock])
  if(emit)writeFileSync('build/stock-'+name+'.sav',b)
  const reader=fresh(), ok=importSave(reader,b)
  if(ok){
    assert.deepEqual(snapshot(reader),b)
    resumed=fresh()
    continueSave(resumed,b)
  }
  console.log(name,b.length,digest(b),'restore',ok)
  rows.push({name,b,ok})
  return b
}
for(const [camp,stock] of [[false,652],[true,655]]){
  const source=Uint8Array.from(file(camp?'build/camp-port.sav':'build/air-port-3.sav'))
  cold(source)
  act(1120)
  tick(120,4)
  tick(230)
  g.key(22);g.key(22);g.key(7)
  tick(867)
  g.key(22);g.key(22)
  assert.equal(g.dock_ready(),1)
  assert.equal(10000-word(100),stock)
  act(1139,1141,1142)
  tick(620)
  assert.equal(g.aid_stage(),3)
  act(1139,1144)
  tick(180)
  assert.equal(g.aid_stage(),5)
  act(1139,1143)
  assert.equal(g.aid_stage(),0)
  assert.equal(word(7333844),stock)
  cold(snapshot(g))
  act(15,1126)
  tick(90)
  assert.equal(g.berth_status(),2)
  act(15)
  assert.deepEqual([word(0),word(44),word(100),word(7333844)],[6658,2,10000,stock])
  if(!camp)parked=snapshot(g)
  cold(snapshot(g))
  act(99,101,930,camp?931:932)
  assert.equal(g.request(),1)
  const launch=snapshot(g)
  assert.equal(importSave(fresh(),launch),1)
  if(emit)writeFileSync('build/stock-'+(camp?'coast':'cape')+'-launch.sav',launch)
  if(camp){
    tick(3367)
    act(1131,1136,1137)
    tick(1)
    assert.deepEqual([word(7102424),word(7103592)],[3,1])
    const contact=sample('coast-contact',stock,1,true)
    assert.deepEqual(contact.slice(-1032,-8),source.slice(-1032,-8))
  }else{
    tick(1)
    sample('cape-first',stock,3,false)
    assert.equal(g.request(),0)
    tick(88)
    assert.equal(g.request(),0)
    tick(1)
    assert.equal(g.request(),1,'clearance reply autosave')
    sample('cape-reply',stock,270,false)
    tick(209)
    assert.equal(g.request(),0)
    tick(1)
    assert.equal(g.request(),1,'first periodic descent save')
    sample('cape-auto',stock,900,false)
    tick(3300)
    assert.equal(g.life_fault(),4)
    sample('cape-suits',stock,10800,false)
  }
  tick(1)
}
assert.deepEqual(rows.filter(r=>!r.ok).map(r=>r.name),[],'fresh reader refused its own save')
assert.equal(compared,5)
cold(rows[3].b)
const live=snapshot(g)
let refused=0
function reject(b,label){
  assert.equal(importSave(g,b),0,label)
  assert.deepEqual(new Uint8Array(g.memory.buffer,5440000,b.length),b,label+' staged')
  assert.deepEqual(snapshot(g),live,label+' active')
  refused++
}
// Real parked v7 stock alone cannot establish an active sortie.
assert.equal(parked[28],7)
// Copy the actual citation to an inactive record as a locator trap. An
// unpeeled v7 shifts inbound +3964 onto the paid outcome at +4036.
const cited=parked.slice(), paid=rows[4].b
const q=excursionOffset(paid)+4032
cited.set(paid.subarray(q,q+8),excursionOffset(cited)+4032)
assert.equal(new DataView(cited.buffer).getUint32(excursionOffset(cited)+4036,true),1)
cited[28]=6
reseal(cited.subarray(0,-72))
cited[28]=7
reseal(cited)
const prior=fresh()
continueSave(prior,cited)
assert.deepEqual(snapshot(prior),cited)
for(const port of [parked,cited])for(const debt of [1,10800]){
  const b=new Uint8Array(port.length+12), d=new DataView(b.buffer)
  b.set(port)
  b[28]=8
  d.setUint32(parked.length,debt,true)
  d.setUint32(parked.length+4,7,true)
  reseal(b)
  reject(b,(port===parked?'parked':'paid citation')+' debt '+debt)
}
for(const {name,b} of [rows[1],rows[4]]){
  const camp=b[28]===9
  reject(b.slice(0,-1),name+' truncated')
  function invalid(label,change,broken){
    const c=b.slice(), v8=camp?c.subarray(0,-1032):c, v7=v8.subarray(0,-12)
    change(new DataView(c.buffer),v7.length-72,v7.length)
    c[28]=7
    reseal(v7)
    if(broken===7)v7[v7.length-1]^=1
    c[28]=8
    reseal(v8)
    if(broken===8)v8[v8.length-1]^=1
    if(camp){c[28]=9;reseal(c)}
    reject(c,name+' '+label)
  }
  for(const [offset,value] of [[44,3001],[48,2],[0,1],[12,1],[64,262]]){
    invalid('aid +'+offset,(d,p)=>d.setUint32(p+offset,value,true))
  }
  for(const debt of [0,10801])invalid('debt '+debt,(d,p,end)=>d.setUint32(end,debt,true))
  invalid('campaign checksum',(d,p)=>d.setUint8(p-1,d.getUint8(p-1)^1))
  for(const v of [7,8])invalid('checksum v'+v,()=>{},v)
}
assert.equal(refused,26)
console.log('PASS',compared,'cold next ticks and',refused,'atomic refusals')
