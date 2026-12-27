// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Structural v10 probes. No flight tick, steering or capture in the new stages.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,importSave} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const hash=b=>createHash('sha256').update(b).digest('hex')
const contact=readFileSync(new URL('fixtures/timeline-contact.sav',import.meta.url))
assert.equal(hash(contact),'78ec9b476a0d018dc6306aeb0479f87520b34f94effc60bb3b62959605cf4438')
const far=excursionOffset(contact), land=far+2304, base=180+36*contact.readUInt32LE(128)
const pose=contact.length, first=pose+56, second=first+32, footer=second+32
const layers=[[2,base],[3,base+232],[4,base+876],[6,far+4100],[7,far+4172],[8,far+4184],[9,pose]]
const id=0xfedcba9876543210n, F=191415, E=442899n
const doubles=(b,p,v)=>v.forEach((x,i)=>b.writeDoubleLE(x,p+8*i))

// Each inner checksum sees its own version word. Optionally break one checksum,
// then repair all outer layers to isolate that precise reader.
function seal(b,broken=0){
  for(const [v,end] of [...layers,[10,b.length]]){
    b.writeUInt32LE(v,28)
    reseal(b.subarray(0,end))
    if(v===broken)b[end-1]^=1
  }
  return b
}
function edit(b,change){
  const copy=Buffer.from(b)
  change(copy)
  return seal(copy)
}

// Coast return input of system-return.mjs. The synthetic epoch is C6658 +
// Q1*144000 + H100826 + F191415. Add the moon's inertial pose and velocity at
// E442899 (docs/system-flight.md) to the local state. Pin the resulting SI
// doubles for identical bytes on each host. Footer 1 addresses body 4, Mill.
const burns=[
  [F,F+914,-2.081068239144367,7.017024843758939,0.03061376701766884],
  [F+273000-189,F+273000,-6.348925081395373,-2.8815609542004044,-0.026788385363232994],
]
function bound(stage,target,authority,commands=[],age=90n){
  const end=first+commands.length*32
  const b=Buffer.concat([contact,Buffer.alloc(end+36-pose)])
  b.writeUInt32LE(3,44)
  b.fill(0,64,100).fill(0,148,176).fill(0,base+132,base+228)
  if(stage>=10){
    b.fill(0,land,land+128).fill(0,far+4040,far+4044)
    doubles(b,land,[-273360.1008359095,64.02743115533592,44509.2682898708,
      127.99471694298137,-0.19010861336601556,146.79690056004378])
    b.writeDoubleLE(339.5951830804301,land+96)
    b.writeUInt32LE(stage,land+120)
    b.writeUInt32LE(F,land+124)
    if(stage>=12){
      b.writeUInt32LE(32|16|target,far+4004)
      b.writeBigUInt64LE(E-age,far+4008)
    }
  }else assert.equal(b.readUInt32LE(land+120),stage) // real contact and impact report
  doubles(b,pose,[0.5,-0.5,0.5,-0.5,0.01,-0.02,0.03])
  commands.forEach(([start,stop,...a],i)=>{
    const p=first+32*i
    b.writeUInt32LE(start,p)
    b.writeUInt32LE(stop,p+4)
    doubles(b,p+8,a)
  })
  b.writeBigUInt64LE(1n,end)
  b.writeBigUInt64LE(id,end+16)
  b.set([target,authority,1,commands.length],end+24)
  b.writeUInt32LE(9,end+28)
  return seal(b)
}

const live=fresh(),cold=fresh()
const packed=g=>Buffer.from(snapshot(g))
let accepted=0,rejected=0
function accept(label,b,time=E,g=cold){
  assert.equal(importSave(g,b),1,label)
  assert.equal(g.timeline_now(),time,label)
  assert.ok(packed(g).equals(b),label+' exact cold repack')
  accepted++
}
const max=bound(11,1,2,burns),local=edit(bound(3,2,4),b=>{
  b.writeUInt32LE(1,44) // different departure leg and timeline from the inertial sample
  b.writeBigUInt64LE(123n,b.length-20)
})
assert.deepEqual(local.subarray(land,land+128),contact.subarray(land,land+128))
assert.equal(max.length,10884)
assert.equal(local.length,10820)
accept('legacy',contact,-1n)
accept('Coast touchdown',local,254852n)
accept('one burn',bound(11,1,2,[burns[1]]))
const late=edit(bound(11,1,2,[[0xfffffffd,0xffffffff,0,-1,0]]),b=>b.writeUInt32LE(0xfffffffd,land+124))
accept('unsigned F and end',late,E+BigInt(0xfffffffd-F))
accept('coast',bound(11,1,2))
accept('abort',bound(11,0,3))
accept('departure',bound(10,0,1))
accept('transfer',max,E,live)
accept('transfer cold',max)
accept('return to legacy',contact,-1n)
const seed=fresh()
seed.timeline_seed(id)
seed.boot(0)
for(let i=0;i<2;i++){seed.frame(1060);seed.key(1)}
const min=packed(seed)
assert.equal(min.length,448)
accept('minimum',min,0n)

// Check the original staging bytes before pack reuses that buffer. A different
// live lunar record catches partial promotion of either the base or the plan.
accept('active lunar control',local,254852n,live)
function refuse(label,b){
  assert.equal(importSave(live,b),0,label)
  assert.ok(Buffer.from(live.memory.buffer,5440000,b.length).equals(b),label+' input')
  assert.equal(live.timeline_now(),254852n,label+' epoch')
  assert.ok(packed(live).equals(local),label+' live state')
  rejected++
}
for(const [v] of [...layers,[10]])refuse('v'+v+' checksum',seal(Buffer.from(max),v))
for(const b of [min.subarray(0,-1),max.subarray(0,-1),Buffer.concat([max,Buffer.alloc(1)])])
  refuse('length '+b.length,b)
for(const b of [min,max]){
  const alias=Buffer.from(b)
  alias[29]=1
  reseal(alias)
  refuse('high version byte',alias)
}
// The outer checksum remains valid despite truncating or padding the inner payload.
for(const length of [-1,1]){
  const changed=Buffer.concat([local.subarray(0,pose+length),local.subarray(pose)])
  reseal(changed)
  refuse('inexact inner size',changed)
}
const raw=Buffer.from(max)
raw[pose]^=1
refuse('unsealed attitude',raw)
for(const [i,name] of ['target','authority','binding','count'].entries()){
  const b=Buffer.from(min)
  b[b.length-12+i]=1
  reseal(b)
  refuse('unbound '+name,b)
}
const bad=(label,fn,source=max)=>refuse(label,edit(source,fn))
bad('wrapped burn end',b=>b.writeUInt32LE(1,first+4),late)
const unbound=Buffer.concat([contact,local.subarray(-36)])
unbound.fill(0,unbound.length-12,unbound.length-8)
refuse('local moon still requires binding',seal(unbound))
for(const [p,value] of [
  [footer+28,0x109],[footer+28,10],[pose-8,9],[pose-8,7],[far+4184-8,8],[far+4172-8,7],
  [44,2],[48,1],[64,1],[136,1],[148,1],[172,1],[base+132,1],[base+4,1],[far-4096,3],
  [far+3612,1],[far+3936,1],[far+3956,1],[far+4000,1],[far+4004,49],[far+4024,1],
  [far+4040,1],[far+4060,1],[far+4100,1],[far+4172,10801],
  [land+112,1],[land+116,1],[land+120,0],[land+120,12],[land+128,0],[land+172,1],
  [land+176,1],[land+180,144000],[land+184,65539],[footer+12,144000],
  [first,F-1],[first+4,F],[second,F+913],[second+4,0],[second+4,0xffffffff],
])bad('word '+p+' = '+value,b=>b.writeUInt32LE(value,p))
for(const [i,value] of [[0,0],[0,6],[1,0],[1,3],[2,0],[2,2],[3,1],[3,3]])
  bad('descriptor '+i+' = '+value,b=>{b[footer+24+i]=value})
for(const [p,value] of [[land,NaN],[land+40,Infinity],[land+48,-0],[land+72,8.01],
  [land+96,133.45],[land+104,NaN],[pose,0.50001],[pose+8,NaN],[pose+32,Infinity],
  [pose+48,NaN],[first+8,8],[second+16,-Infinity],[second+24,NaN]])
  bad('double '+p+' = '+value,b=>b.writeDoubleLE(value,p))
bad('future campaign origin',b=>b.writeUInt32LE(6659,footer+8))
bad('future weather origin',b=>{b.writeBigUInt64LE(0n,footer);b.writeUInt32LE(100827,footer+12)})
bad('clock multiplication overflow',b=>b.writeBigUInt64LE(1n<<57n,footer))
bad('empty identity',b=>b.writeBigUInt64LE(0n,footer+16))
bad('zero burn',b=>b.fill(0,second+8,second+32))
bad('wrong fixed pin',b=>{b[b.length-12]=4},local)
bad('Wisp tag',b=>b.writeUInt32LE(65539,land+184),local)
const pair=edit(bound(11,1,2,[[F,F+60,8,0,0],[F+60,F+120,-8,0,0]]),b=>b.writeDoubleLE(16,land+96))
accept('adjacent, opposing burns at budget',pair)
bad('opposite thrust still costs fuel',b=>b.writeDoubleLE(15.999,land+96),pair)
for(const age of [89n,90n,7289n,7290n]){
  const farAway=bound(13,1,1,[],age)
  refuse('valid stamp cannot secure far from Mill '+age,farAway)
  const b=edit(farAway,bytes=>{
    const [x,z,vx,vz]=[0,1,2,3].map(i=>cold.system_body(4,E,i))
    const angle=Math.atan2(cold.system_axis(E,1),cold.system_axis(E,0))
    doubles(bytes,land,[x,0,z,vx,0,vz])
    doubles(bytes,pose,[Math.cos(angle/2),0,-Math.sin(angle/2),0,0,0,0])
  })
  bad('moving too fast '+age,bytes=>bytes.writeDoubleLE(2.01,land+32),b)
  bad('wrong roll '+age,bytes=>doubles(bytes,pose,[0,1,0,0]),b)
  if(age===89n||age===7290n)refuse('unpermitted securing '+age,b)
  else accept('permitted securing '+age,b)
}
const free=edit(bound(10,5,1),b=>{
  b.writeUInt32LE(65537,land+184)
  doubles(b,land+48,[6000,0,-8000])
})
accept('free lunar pin',free)
bad('off sphere',b=>b.writeDoubleLE(-8001,land+64),free)
bad('Wisp free pin',b=>b.writeUInt32LE(131075,land+184),free)
const approach=bound(12,3,1)
accept('Haven radio',approach)
for(const word of [19,49,55])bad('radio '+word,b=>b.writeUInt32LE(word,far+4004),approach)
bad('future stamp',b=>b.writeBigUInt64LE(E+1n,far+4008),approach)
accept('recovered after refusals',max,E,live)
if(process.argv.includes('--fixtures'))writeFileSync('build/timeline-max.sav',max)
console.log('PASS timeline envelope', {accepted,rejected,length:max.length,sha256:hash(max)})
