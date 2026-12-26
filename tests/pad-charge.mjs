// Independent oracle for round 191 v9 returns with v6 directly inside.
// Copy the reference, change only charge, then rebuild each nested checksum.
// Never use the candidate to choose the expected value or modify study pins.
import assert from 'node:assert/strict'
import {reseal,excursionOffset} from './save-envelope.mjs'

export function charged(reference,power){
  const copy=Buffer.from(reference)
  const base=180+36*copy.readUInt32LE(128)
  const end=excursionOffset(copy)+4100
  assert.equal(base+876+8192+4,end)
  assert.equal(end+1032,copy.length)
  assert.equal(copy.readUInt32LE(28),9)
  assert.equal(copy.readUInt32LE(copy.length-8),6)
  assert(Number.isInteger(power)&&power>=0&&power<=10000)
  copy.writeUInt32LE(power,108)
  for(const [version,length] of [[2,base],[3,base+232],[4,base+876],[6,end],[9,copy.length]]){
    copy.writeUInt32LE(version,28)
    reseal(copy.subarray(0,length))
  }
  return copy
}
