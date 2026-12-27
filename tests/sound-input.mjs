// TODO(AUD07): Reject substitutions and check both channels for existing clips. Keep optional pack approval and rollback gated.
// Reject damaged or substituted files before packaging. The negative
// controls never enter dist. Passing them cannot approve a recording.
import {createScratch} from '../scripts/test-scratch.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {masters,original} from '../scripts/sound-input.mjs'
import {digest,inventory} from '../scripts/assets.mjs'
if(process.argv.includes('--recordings'))assert.ok(process.env.SOUND_INPUT,'Set SOUND_INPUT to reviewed recordings')
const scratch=createScratch('sound-invalid')
const temp=scratch.dir
try{
  for(const entry of Object.values(masters)){
    const path=join(temp,entry.name)
    assert.throws(()=>original(temp,entry),{code:'ENOENT'})
    for(const n of [44,44+entry.frames*4]){
      writeFileSync(path,Buffer.alloc(n,0xff))
      assert.throws(()=>original(temp,entry),/Wrong Sound master/)
    }
  }
}finally{scratch.close()}
console.log('PASS missing, truncated and substituted masters rejected')
if(process.env.SOUND_INPUT){
  const host=readFileSync('dist/'+inventory('dist')['host.js'],'utf8')
  for(const entry of Object.values(masters)){
    const bytes=original(process.env.SOUND_INPUT,entry)
    assert.equal(host.split(bytes.toString('base64')).length,2)
    const channels=[0,1].map(channel=>{
      let squares=0,peak=0
      for(let i=0;i<entry.frames;i++){
        const s=bytes.readInt16LE(44+4*i+2*channel)/32768
        squares+=s*s
        peak=Math.max(peak,Math.abs(s))
      }
      const rms=Math.sqrt(squares/entry.frames)
      assert.ok(peak>=0.01&&rms>=0.001,'Silent or very quiet channel')
      return {peak,rms}
    })
    console.log('Verified',entry.name,bytes.length,digest(bytes),channels)
  }
}
