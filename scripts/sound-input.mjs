// Private Library identifiers and credentials do not belong in the site.
// Accept only reviewed PCM exports, without renaming or resampling.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

export const masters={
  clearance:{name:'take-first-3600ms.wav',frames:172800,sha:'f682c4f1a0756161df4e2bc4d55c67e566edf6522c408601d21b7090a61717b0'},
  collision:{name:'two-pulse.wav',frames:57600,
    sha:'c0099dd70474fa50733d18bd19731c9c237d5f94c3f26351a63ec2d3c0f286ba'}
}

export function original(directory,{name,frames,sha}){
  const b=readFileSync(join(directory,name))
  if(b.length!==44+frames*4 || createHash('sha256').update(b).digest('hex')!==sha)
    throw Error('Wrong Sound master: '+name)
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,16)!=='WAVEfmt '||
     b.readUInt32LE(4)!==b.length-8||b.readUInt32LE(16)!==16||
     b.readUInt16LE(20)!==1||b.readUInt16LE(22)!==2||b.readUInt32LE(24)!==48000||
     b.readUInt16LE(32)!==4||b.readUInt16LE(34)!==16||
     b.toString('ascii',36,40)!=='data'||b.readUInt32LE(40)!==frames*4)
    throw Error('Expected stereo 48 kHz PCM16: '+name)
  return b
}
