// Transport fixture only. Two seconds of zero-valued mono PCM16 at 24 kHz.
// Never include this in a release or count it as an audible NPC line.
import {writeFileSync} from 'node:fs'
const rate=24000
const samples=2*rate
const wav=Buffer.alloc(44+2*samples)
wav.write('RIFF',0)
wav.writeUInt32LE(wav.length-8,4)
wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20)
wav.writeUInt16LE(1,22)
wav.writeUInt32LE(rate,24)
wav.writeUInt32LE(2*rate,28)
wav.writeUInt16LE(2,32)
wav.writeUInt16LE(16,34)
wav.write('data',36)
wav.writeUInt32LE(2*samples,40)
writeFileSync('build/silent-berth.wav',wav)
