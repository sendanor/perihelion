// Exercise the real host request loop with synchronous storage and a
// controllable file read. The stub writer treats every record as opaque.
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const source=readFileSync(new URL('../web/host.js',import.meta.url),'utf8')
  .replace(/^import .*?\n/,'"use strict";\n')
  .replaceAll('import.meta.url','"https://sunwake.quest/host.js"')
const slot='sunwake.flight'
const original=Buffer.alloc(10728,71), prepared=Buffer.alloc(10884,29)
const encode=b=>b.toString('base64')
const id=0xfedcba9876543210n, backup=slot+'.original.'+id

async function host(raw=encode(original),legacy=false){
  const records=new Map([[slot,raw]])
  const events=[],ids=[0n,41n,id,43n,44n]
  const h={records,events,ids,live:original,request:0,length:prepared.length,downloads:[]}
  const localStorage={
    getItem(key){
      events.push(['get',key])
      h.beforeRead?.(key)
      return records.get(key)??null
    },
    setItem(key,value){
      events.push(['set',key])
      h.beforeWrite?.(key)
      records.set(key,value)
      h.afterWrite?.(key)
    }
  }
  const memory={buffer:new ArrayBuffer(5460000)}
  const staging=new Uint8Array(memory.buffer,5440000,11124)
  let pending
  const game=h.game={
    memory,scene:{value:2},storageError:{value:0},
    volume:()=>0,sound:()=>0,display_preferences:()=>0,
    boot:valid=>h.boot=valid,
    request(){const value=h.request;h.request=0;return value},
    storage(value){
      events.push(['status',value])
      game.storageError.value=value===1?0:value===2?2:1
      h.status=value
    },
    unpack(n){events.push(['unpack']);h.live=Buffer.from(staging.subarray(0,n));return 1},
    imported(ok){h.imported=ok},
    pack(){events.push(['pack']);staging.set(h.live);return h.live.length}
  }
  if(!legacy)Object.assign(game,{
    site_epoch:{value:5},
    original_available(value){events.push(['offer',value]);h.offer=value},
    timeline_seed(value){events.push(['seed',value])},
    timeline_prepare(value){
      events.push(['prepare',value])
      pending=value
      staging.set(prepared)
      return h.length
    },
    timeline_commit(value){
      assert.equal(value,pending)
      assert.equal(records.get(slot),encode(prepared))
      assert.equal(records.get(backup),encode(original))
      assert.deepEqual(Buffer.from(staging.subarray(0,h.length)),prepared)
      events.push(['commit',value])
      h.live=prepared
    },
    timeline_cancel(){events.push(['cancel'])}
  })
  const element={style:{},classList:{toggle(){},remove(){}},click(){},addEventListener(){},
    getContext:()=>({drawImage(){},getImageData:()=>({data:[]})})}
  const picker={click(){}}
  const link=()=>({click(){h.downloads.push({name:this.download,blob:resolveObjectURL(this.href)})}})
  const context={
    URL,URLSearchParams,TextDecoder,atob,btoa,localStorage,navigator:{},Blob,setTimeout:fn=>fn(),
    crypto:{getRandomValues(a){a[0]=ids.shift()??0n;return a}},
    document:{querySelector:s=>s==='input[type=file]'?picker:element,
      getElementById:()=>element,createElement:tag=>tag==='a'?link():element,addEventListener(){}},
    window:{addEventListener(name,fn){if(name==='storage')h.changed=fn}},location:{search:'?display=classic'},
    fetch:async()=>({arrayBuffer(){}}),WebAssembly:{instantiate:async()=>({instance:{exports:game}})},
    Image:class{async decode(){}},ImageData:class{},offerInput:()=>({}),
    requestAnimationFrame(){},console:{error(e){throw e}}
  }
  await runInNewContext(source,context)
  h.send=request=>{h.request=request;context.outputs()}
  h.open=(data=original,size=data.length)=>{
    h.send(3)
    let finish
    picker.files=[{size,arrayBuffer:()=>new Promise(resolve=>{
      events.push(['read'])
      finish=resolve
    })}]
    const reading=picker.onchange()
    return ()=>{finish?.(data);return reading}
  }
  return h
}

{
  const h=await host()
  assert.equal(h.boot,1)
  assert.deepEqual(h.events.filter(([op])=>op==='seed'),[['seed',41n]])
  const finish=h.open()
  h.events.length=0
  h.send(6)
  assert.deepEqual(h.events,[
    ['get',slot],['prepare',id],['get',backup],['set',backup],['get',backup],
    ['get',slot],['set',slot],['commit',id],['offer',id],['status',1]
  ])
  await finish()
  assert.equal(h.imported,undefined)
  assert.equal(h.live,prepared)
  h.live=Buffer.alloc(448,81)
  h.send(1)
  assert.equal(h.records.get(slot),encode(h.live),'post-commit checkpoint ownership')
  assert.equal(h.records.get(backup),encode(original))
  // The download must use the exact legacy record even after a later save.
  h.events.length=0
  h.send(8)
  assert.deepEqual(h.events,[['get',slot],['get',backup]])
  assert.equal(h.offer,id)
  h.send(2)
  assert.deepEqual(h.downloads.map(d=>d.name),['sunwake-original.sav','sunwake.sav'])
  for(const [i,data] of [original,h.live].entries())
    assert.deepEqual(Buffer.from(await h.downloads[i].blob.arrayBuffer()),data)
}

// Missing storage events cannot authorize a download either. Invalidate the
// offer on activation and never fall back to exporting the active branch.
for(const [name,change] of [
  ['removed',h=>h.records.delete(backup)],
  ['truncated',h=>h.records.set(backup,encode(original.subarray(0,-1)))],
  ['replaced',h=>h.records.set(backup,encode(Buffer.alloc(original.length,72)))],
  ['denied read',h=>h.beforeRead=k=>{if(k===backup)throw Error('disabled')}],
  ['peer checkpoint',h=>h.records.set(slot,'peer')]
]){
  const h=await host()
  h.send(6)
  change(h)
  const before=new Map(h.records)
  h.events.length=0
  h.send(8)
  assert.equal(h.offer,0n,name)
  assert.deepEqual(h.events.filter(([op])=>op!=='get'),[['offer',0n]],name)
  assert.deepEqual(h.records,before,name)
  assert.equal(h.live,prepared,name)
  h.beforeRead=undefined
  h.records.set(backup,encode(original))
  h.records.set(slot,encode(prepared))
  h.send(8)
  assert.deepEqual(h.downloads,[],name)
}

for(const [name,retire] of [
  ['same-file import',h=>h.open(prepared)()],
  ['new career',h=>h.send(7)],
  ['backup event',h=>h.changed({key:backup,newValue:null})],
  ['peer event',h=>h.changed({key:slot,newValue:'peer'})],
  ['clear event',h=>h.changed({key:null})]
]){
  const h=await host()
  h.send(6)
  h.changed({key:backup+'.other',newValue:'ignored'})
  assert.equal(h.offer,id,name)
  await retire(h)
  assert.equal(h.offer,0n,name)
  h.send(8)
  assert.deepEqual(h.downloads,[],name)
  assert.equal(h.records.get(backup),encode(original),name)
}

for(const [name,setup,status=0] of [
  ['refused',h=>h.length=0],
  ['oversized copy',h=>h.length=10885],
  ['oversized staging',h=>h.length=11125],
  ['negative length',h=>h.length=-1],
  ['no ID',h=>h.ids.length=0],
  ['failed Pause save',h=>h.game.storageError.value=1],
  ['archive collision',h=>h.records.set(backup,'evidence')],
  ['different tab',h=>h.records.set(slot,'peer'),2],
  ['archive full',h=>h.beforeWrite=k=>{if(k===backup)throw Error('quota')}],
  ['readback mismatch',h=>h.afterWrite=k=>{if(k===backup)h.records.set(k,'changed')}],
  ['interrupted publish',h=>h.beforeWrite=k=>{if(k===slot)throw Error('quota')}],
  ['late peer',h=>h.afterWrite=k=>{if(k===backup)h.records.set(slot,'peer')},2]
]){
  const h=await host()
  setup(h)
  h.send(6)
  assert.equal(h.status,status,name)
  assert.deepEqual(h.events.slice(-2),[['cancel'],['status',status]],name)
  assert.ok(!h.events.some(([op])=>op==='commit'),name)
  assert.equal(h.records.get(slot),status===2?'peer':encode(original),name)
  assert.deepEqual(h.live,original,name)
  if(name==='archive collision')assert.equal(h.records.get(backup),'evidence')
  if(name==='interrupted publish'||name==='late peer')assert.equal(h.records.get(backup),encode(original))
  h.send(8)
  assert.equal(h.offer,undefined,name)
  assert.deepEqual(h.downloads,[],name)
}

{
  const h=await host('!unreadable!')
  assert.equal(h.boot,-1)
  h.send(6)
  assert.equal(h.status,0)
  assert.equal(h.records.get(slot),'!unreadable!')
  h.send(7)
  const key=[...h.records.keys()].find(k=>k.startsWith(slot+'.unreadable.'))
  assert.equal(h.records.get(key),'!unreadable!')
  assert.equal(h.records.get(slot),encode(original))
  assert.deepEqual(h.events.slice(-2),[['status',1],['seed',43n]])
  h.beforeWrite=()=>{throw Error('quota')}
  h.send(7)
  assert.deepEqual(h.events.slice(-2),[['status',0],['seed',44n]])
}
{
  const h=await host()
  const finish=h.open()
  h.game.site_epoch.value++ // Open the confirmation inside the same Pause scene.
  h.send(0)
  await finish()
  assert.equal(h.imported,undefined)
  await h.open()()
  assert.equal(h.imported,1)
  const old=await host(encode(original),true)
  await old.open()()
  assert.equal(old.imported,1)
}
console.log('PASS timeline backup and original file, 5 read failures, 5 withdrawals, slot conflicts, delayed imports, startup and new career seeds')

// The host transports opaque records. WATT checks each format and the
// permitted combinations of inner versions, crew, contracts and burns.
const long=Buffer.from(Array.from({length:11124},(_,i)=>(i*31+29)&255))
assert.equal(encode(long).length,14832)
for(const size of [10884,10996,11124]){
  const bytes=long.subarray(0,size)
  const h=await host()
  await h.open(bytes)()
  assert.equal(h.imported,1,'file read '+size)
  assert.ok(h.live.equals(bytes))
  assert.ok(h.records.get(slot)===encode(bytes))
  const cold=await host(h.records.get(slot))
  assert.equal(cold.boot,1,'startup '+size)
  assert.ok(cold.live.equals(bytes))
  cold.send(2)
  assert.equal(cold.downloads[0].name,'sunwake.sav')
  assert.ok(Buffer.from(await cold.downloads[0].blob.arrayBuffer()).equals(bytes))
}

// Even a valid record followed by ignorable base64 whitespace exceeds
// the storage limit. Keep the original unreadable bytes for recovery.
const tooLong=Buffer.concat([long,Buffer.of(1)])
for(const raw of [encode(long)+' ',encode(tooLong)]){
  const h=await host(raw)
  assert.equal(h.boot,-1)
  assert.ok(!h.events.some(([op])=>op==='unpack'))
  assert.ok(h.records.get(slot)===raw)
}
for(const size of [11125,11124]){
  const h=await host(encode(long))
  h.events.length=0
  await h.open(tooLong,size)()
  assert.equal(h.imported,0)
  assert.equal(h.events.some(([op])=>op==='read'),size===11124)
  assert.ok(!h.events.some(([op])=>['unpack','pack','set'].includes(op)))
  assert.ok(h.live.equals(long))
  assert.ok(h.records.get(slot)===encode(long))
}
for(const length of [-1,0,11125,11188]){
  const h=await host(encode(long))
  h.game.pack=()=>length
  h.events.length=0
  h.send(1)
  h.send(2)
  assert.deepEqual(h.events,[['status',0],['status',0]])
  assert.equal(h.downloads.length,0)
  assert.ok(h.records.get(slot)===encode(long))
}
{
  const h=await host()
  h.live=long
  h.beforeWrite=()=>{throw Error('quota')}
  h.send(1)
  assert.equal(h.status,0)
  assert.ok(h.records.get(slot)===encode(original))
  h.send(2)
  assert.ok(Buffer.from(await h.downloads[0].blob.arrayBuffer()).equals(long))
}
console.log('PASS host 10884/10996/11124 bytes, base64, declared and actual overflow, pack failure, quota recovery')
