import {trafficCamera} from './traffic-camera.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// Optional before/after comparison when changing the traffic renderer.
// Pass the previous uninstrumented game.wasm followed by the candidate.
// Restrict the comparison to frames with the same simulation and motion clock.
assert.ok(process.argv[2],'Usage: node tests/traffic-frames.mjs PREVIOUS.wasm [CURRENT.wasm]')
function setup(path){
  const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(path))).exports
  return (tick,x,dir,sector,mode)=>{
    const img=trafficCamera(g.memory,dir,x,sector,tick)
    if(mode)g.hd.value=1
    const t0=performance.now()
    if(mode)g.resolve_models(tick,1800)
    else g.models(tick,1800)
    return [img,performance.now()-t0]
  }
}
const a=setup(process.argv[2]), b=setup(process.argv[3] || 'build/game.wasm')
const before=[],after=[]
const phases=[0,1,300,2985,5876,13919,13920,...[4980,5330,4450,6250,5910,6010].flatMap(p=>[13919-p,13920-p])]
for(const mode of [0,1]){
  for(const sector of [0,1,2])for(const dir of [-1,1])for(const t of phases){
    const args=[t,dir===-1?5600:0,dir,sector,mode]
    const [frame1,dt1]=a(...args)
    const [frame2,dt2]=b(...args)
    assert.equal(Buffer.compare(frame1,frame2),0,'scene '+args)
    before.push(dt1);after.push(dt2)
  }
}
const p95=arr=>arr.sort((a,b)=>a-b)[Math.floor(.95*arr.length)]
console.log('PASS identical views',before.length,'p95',p95(before),p95(after))
