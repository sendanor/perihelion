// Private Library identifiers and credentials do not belong in the site.
// Accept only the two original PCM masters, without renaming or resampling.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

export const masters={
  clearance:{name:'music-2.4s-c1b7cd87df31.wav',frames:115200,
    sha:'cff8881c083bd398d45849f6034a36c8815b8960332c08c01a68c8ad212c581c'},
  collision:{name:'music-1.2s-d85c0f6300ab.wav',frames:57600,
    sha:'6ea6c893c715070f54c61c7c7604748dc62fb4aed7297174c699564b070da885'}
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
