// Optical A/B against the verified predecessor. Generate freeflight,
// landing and weather fixtures first. No campaign or camera edits.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {continueSave,snapshot,actionIds} from './game-io.mjs'
assert.ok(process.env.COMPARE_WASM,'Supply the verified predecessor Wasm as COMPARE_WASM')
const modules=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(file=>
  new WebAssembly.Module(readFileSync(file)))
function pair(file){
  const bytes=readFileSync('build/'+file+'.sav')
  return modules.map(m=>{
    const game=new WebAssembly.Instance(m).exports
    continueSave(game,bytes)
    return game
  })
}
const image=g=>Buffer.from(new Uint8Array(g.memory.buffer,65536,640*360*4))
const depth=g=>Buffer.from(new Uint8Array(g.memory.buffer,2097152+32*2560,286*2560))
function frames(gs){
  const saves=gs.map(snapshot)
  for(const g of gs)g.frame(100)
  for(let i=0;i<2;i++)assert.deepEqual(snapshot(gs[i]),saves[i],'read-only frame')
  assert.deepEqual(saves[0],saves[1],'career bytes')
  assert.ok(depth(gs[0]).equals(depth(gs[1])),'occlusion depth')
  assert.deepEqual(actionIds(gs[0]),actionIds(gs[1]),'available actions')
  return gs.map(image)
}
function channel(img,x,y){const p=4*(640*y+x);return .2126*img[p]+.7152*img[p+1]+.0722*img[p+2]}
// Central grazing row of the previous water-reflection/dry control.
// Compare horizontal luminance variation independently of the mean.
function band(img){
  let mean=0,rough=0
  for(let x=230;x<=409;x++){
    const l=channel(img,x,164)
    mean+=l;rough+=Math.abs(l-channel(img,x-1,164))
  }
  return {mean:mean/180,roughness:rough/180}
}
function sameArea(a,b,x0,x1,y0,y1){
  for(let y=y0;y<y1;y++)assert.ok(a.subarray((640*y+x0)*4,(640*y+x1)*4)
    .equals(b.subarray((640*y+x0)*4,(640*y+x1)*4)),'changed outside grazing band at row '+y)
}
function changedBand(a,b,y0,y1){
  sameArea(a,b,0,640,0,y0);sameArea(a,b,0,640,y1,360)
  let n=0
  for(let i=0;i<a.length;i+=4)if(a.readUInt32LE(i)!==b.readUInt32LE(i))n++
  return n
}
for(const name of ['hand-coast-far-512-contact','hand-cape-far0-contact']){
  const [a,b]=frames(pair(name)),old=band(a),next=band(b)
  assert.ok(next.mean>150,'water reflection remains bright')
  assert.ok(Math.abs(next.mean-old.mean)<5,'foam energy changed too much')
  assert.ok(next.roughness<old.roughness*.9,'rough highlight did not improve')
  const changed=changedBand(a,b,160,182)
  assert.ok(changed>0 && changed<3000,'unexpected change in shoreline footprint')
  // The main specular reflection body is well below the grazing band.
  sameArea(a,b,440,510,182,297)
  console.log(name,changed,'changed pixels, luminance/roughness',old,next)
}
{
  const [a,b]=frames(pair('hand-cape-far-512-contact'))
  assert.ok(band(b).mean<145,'dry control acquired a white rim')
  assert.deepEqual(band(a),band(b),'dry control changed')
  changedBand(a,b,160,182)
  // The actual dry Cape frame still sees the distant water at its right
  // edge. Measure the average adjacent RGB variation in that small crop.
  const variation=img=>{
    let horizontal=0,vertical=0,n=0
    for(let y=167;y<182;y++)for(let x=503;x<640;x++)for(let c=0;c<3;c++){
      const p=4*(640*y+x)+c
      horizontal+=Math.abs(img[p]-img[p-4]);vertical+=Math.abs(img[p]-img[p-2560]);n++
    }
    return [horizontal/n,vertical/n]
  }
  const old=variation(a),next=variation(b)
  assert.ok(next[0]<old[0]*.95 && next[1]<=old[1],'oblique wet boundary did not improve')
  console.log('dry Cape distant wet edge RGB variation',old,next)
}
{
  const [a,b]=frames(pair('land-parked'))
  // Near pressure door, terrain and building shadow are unchanged. Only a
  // sparse strip at the distant skyline is allowed to change.
  sameArea(a,b,360,480,150,240)
  assert.ok(changedBand(a,b,160,170)<250)
}
for(const name of ['hand-coast-far-512-air','hand-coast-far0-contact','hand-coast-far-54-contact',
    'land-drive','weather-coast-rover','weather-cape-rover','land-orbit']){
  const [a,b]=frames(pair(name))
  assert.ok(a.equals(b),name+' invariant frame')
}
// Orbit and chart use identical world projections but must keep their
// original foam response. Exercise the real options, not scene injection.
const gs=pair('land-berth')
for(const id of [99,101,930]){
  for(const g of gs){g.frame(100);assert.ok(actionIds(g).includes(id));g.touch_action(g.scene.value,id)}
  const [a,b]=frames(gs)
  assert.ok(a.equals(b),'unchanged chart '+id)
}
console.log('PASS narrow grazing highlight, preserved dry/near/orbital/chart pixels, depth, actions and saves')
