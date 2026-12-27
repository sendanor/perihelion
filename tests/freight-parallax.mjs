// Fixed-time rendering probe. Keep the actual Freight to Haven contract,
// moving only the eye along the lane and looking along either direction.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const g=new WebAssembly.Instance(code).exports
const mem=g.memory.buffer, state=new DataView(mem)
const word=p=>state.getUint32(p,true)
const eye=new Float64Array(mem,20000,12)
const depth=new Float32Array(mem,2097152,640*360)
const sky=new Uint32Array(mem,3145728,640*360) // physical backdrop before foreground ships and HUD

g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
for(let n=0;n<7500&&word(44)!==2;n++)g.update(0)
assert.equal(word(44),2)
g.key(1)
for(let n=0;n<180;n++)g.update(0)
g.key(1)
g.frame(0)
assert.ok(actionIds(g).includes(53))
g.touch_action(g.scene.value,53)
g.frame(0)
assert.ok(actionIds(g).includes(84))
g.touch_action(g.scene.value,84)
assert.equal(word(2664),1)
assert.equal(word(96),0)
assert.equal(state.getFloat64(64,true),5600)
const tick=word(0)

function view(x,dir){
  state.setFloat64(64,x,true)
  state.setUint32(96,dir<0?180:0,true)
  g.frame(0)
  assert.equal(eye[0],dir)
  assert.deepEqual([...eye.slice(9)],[x,0,0])
  assert.equal(word(0),tick)
}

// Home belt fragment 0, surveyed centre (2187.68,341.92,23.61) m.
// The projected centre must hit the near face within its 32 m long radius.
// Measure the occupied span on that scanline from reciprocal camera depth.
function rock(x,dir){
  const d=(2187.68-x)*dir
  const u=Math.round(320+320*dir*341.92/d),v=Math.round(158+320*23.61/d)
  const at=col=>1/depth[640*v+col]
  const hit=at(u)
  assert.ok(d-32<hit&&hit<d,'fragment at '+x+' m, camera depth '+hit)
  let left=u,right=u
  while(Math.abs(at(left-1)-d)<32)left--
  while(Math.abs(at(right+1)-d)<32)right++
  return [left,right,v,Math.round(hit)]
}

// At row 80 the sunlit left limb is clear of the rings. Compare the
// measured first blue peak to a tangent ray, independent of the shader.
function limb(x){
  const dx=71400-x,dy=33000,dz=-15000,v=(80-158)/320
  let rim=360,peak=0
  for(let col=360;col<400;col++){
    const blue=sky[80*640+col]>>>16&255
    if(blue>peak){rim=col;peak=blue}
  }
  const u=(rim-320)/320
  // The first saturated sample includes up to two pixels of atmospheric glow.
  const miss=Math.hypot(dy*v-dz*u,dz-dx*v,dx*u-dy)/Math.hypot(1,u,v)
  assert.ok(peak>=245&&Math.abs(miss-20000)<2*dx/320,'giant limb at '+x+' m, column '+rim)
  return rim
}

const inbound=[],lookingBack=[],edge=[]
for(const x of [5600,4320,3400,2800]){
  view(x,-1)
  inbound.push(rock(x,-1))
}
for(const x of [0,800,1440,1680,2800,3400,4320,5600]){
  view(x,1)
  if(x<2187.68)lookingBack.push(rock(x,1))
  edge.push(limb(x))
}
for(const spans of [inbound,lookingBack]){
  const width=([left,right])=>right-left+1
  assert.ok(width(spans.at(-1))>3*width(spans[0]),"approaching fragment must grow")
}
assert.ok(edge.at(-1)-edge[0]>=3,'the cached giant must move with the eye')
console.log('PASS Freight tick',tick,'fragment [left,right,row,depth m]',{inbound,lookingBack},'giant limb',edge)
