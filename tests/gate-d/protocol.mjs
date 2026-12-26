import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {excursionOffset} from '../save-envelope.mjs'

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
export const pins=JSON.parse(readFileSync(new URL('pins.json',import.meta.url)))
export function verified(root,name){
  const bytes=readFileSync(join(root,name))
  assert.equal(digest(bytes),pins[name],'Unexpected bytes in '+name)
  return bytes
}

// Independent zero-metre references from the same paired capture.
const arrival={
  '0':'ca6a39623cdd5396f946cf13d1bc06b6dd012d0bd92caac1670f524dbbba9a04',
  '1':'102f94a888d93b43868eab4b1732f8764d95d231e791191a2073abf066fa5039',
  unfinished:'93c2f4f6959fef607496df7cac1acb694b9e0838b5552916b11f70808e1b6230'
}
export const roster={
  P1:['0',1280,720,false],
  P2:['1',844,390,true],
  P3:['unfinished',320,568,true],
  P4:['0',390,844,true],
  P5:['unfinished',640,360,false]
}
export const questions=[
  'Which site is this?',
  'What is finished here and what remains unfinished?',
  'What can you do now?'
]
export const phases=['parked','reopened']
export const filename=id=>'cases/return-'+roster[id][0]+'-200.sav'

// Lock the observation key before collection. Recheck it when judging.
export function expected(id,parked){
  const [name]=roster[id],slot=Number(name!=='0')
  return {
    tick:(parked?[22158,22145]:[21351,21339])[slot],
    paid:1+slot,built:name==='unfinished'?0:1+slot,site:'AB'[slot],
    sha256:parked?arrival[name]:pins[filename(id)]
  }
}

export const requiredActions=[938,936,998]

// The two saved outposts follow the v6 excursion and any optional wrappers.
export function inspect(id,bytes,parked){
  const [name]=roster[id],slot=Number(name!=='0')
  const reference=expected(id,parked)
  assert.equal(digest(bytes),reference.sha256,'Wrong checkpoint')
  const flight=excursionOffset(bytes)+2304
  const tick=bytes.readUInt32LE(flight+124)
  assert.equal(bytes[28],9)
  assert.equal(bytes.readUInt32LE(flight+120),parked?3:1)
  const base=bytes.length-1032+slot*512
  const [total,paid,built]=bytes.subarray(base+293,base+296)
  assert.equal(total,paid)
  assert.deepEqual({tick,paid,built,site:'AB'[slot],sha256:digest(bytes)},reference)
  return reference
}

export function paired(marks){
  const counts=[0,0]
  let complete=0
  for(const id of Object.keys(roster)){
    const row=marks[id]??[]
    const both=phases.map((_,i)=>{
      const ok=[0,1,2].every(j=>row[3*i+j]===true)
      if(ok)counts[i]++
      return ok
    })
    if(both.every(Boolean))complete++
  }
  return {counts,complete,assigned:5,thresholdMet:complete>=4}
}
