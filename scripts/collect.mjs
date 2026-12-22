// Loaded only by the diagnostic runner in a separate Node process.
// Keep the probe bytes across fresh-instance save and restore tests.
import {writeFileSync} from 'node:fs'
const seen=[]
const hit=new Uint8Array(Number(process.env.LINE_COUNT))
WebAssembly.Instance=class extends WebAssembly.Instance {
  constructor(...args) {
    super(...args)
    if(this.exports.frame)seen.push(new Uint8Array(this.exports.memory.buffer,7300000,hit.length))
  }
}
process.on('exit',()=>{
  for(const bytes of seen)bytes.forEach((v,i)=>{hit[i]|=v})
  writeFileSync('build/hits.bin',hit)
})

