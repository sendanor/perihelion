// Optical A/B probe. Generate landing, freeflight and weather --fixtures first.
// Supply a comparison module with the same campaign layout in COMPARE_WASM.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {continueSave,snapshot} from './game-io.mjs'
const builds=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(file=>
  new WebAssembly.Module(readFileSync(file)))
const pair=file=>builds.map(m=>{
  const g=new WebAssembly.Instance(m).exports
  continueSave(g,readFileSync('build/'+file+'.sav'))
  return g
})
const image=g=>Buffer.from(g.memory.buffer,65536,640*360*4)
const depth=g=>Buffer.from(g.memory.buffer,2097152+32*2560,286*2560)
const times=[[],[]]
let frames=0
function compare(gs,measure=false){
  for(const i of [frames%2,1-frames%2]){
    const g=gs[i],before=snapshot(g)
    const start=performance.now()
    g.frame(100)
    if(measure)times[i].push(performance.now()-start)
    assert.deepEqual(snapshot(g),before)
  }
  frames++
  assert.deepEqual(snapshot(gs[0]),snapshot(gs[1]))
  assert.ok(depth(gs[0]).equals(depth(gs[1])),'occlusion changed')
}
for(const file of ['hand-cape-far-512-contact','hand-cape-far-512-air','hand-coast-far-512-contact',
    'land-parked','land-drive','weather-cape-rover','weather-coast-rover','weather-cape-2850','land-orbit']){
  const gs=pair(file)
  compare(gs)
  if(file==='land-orbit')assert.ok(image(gs[0]).equals(image(gs[1])))
}
for(const site of ['coast','cape']){
  const camera=pair('weather-'+site+'-2850')
  // Render the same frozen storm on either side of the atmospheric cutoffs.
  const positions=camera.map(g=>new Float64Array(g.memory.buffer,7102304,3))
  const unit=positions[0].map(x=>x/Math.hypot(...positions[0]))
  const first=new Map()
  for(const h of [109,110,111,419,420,421,421,420,419,111,110,109]){
    for(const p of positions)p.set(unit.map(v=>v*(10000+h)))
    compare(camera)
    if(h>=420)assert.ok(image(camera[0]).equals(image(camera[1])),'upper limb changed')
    if(first.has(h))assert.ok(first.get(h).equals(image(camera[1])),'altitude hysteresis')
    first.set(h,Buffer.from(image(camera[1])))
  }
  const rover=pair('weather-'+site+'-rover')
  const yaw=g=>new DataView(g.memory.buffer).getUint32(7102444,true)
  const headings=new Set()
  for(let n=0;n<180;n++){
    compare(rover,n>=30)
    headings.add(yaw(rover[1]))
    for(const g of rover)g.update(1)
  }
  assert.equal(headings.size,180)
}
console.log('PASS',frames,'paired frames, identical depth and saves. Turn median/p95 ms',
  times.map(t=>[.5,.95].map(q=>t.sort((a,b)=>a-b)[Math.floor(q*t.length)].toFixed(2))))
