// MAP03 coordinate checks only. The game still reserves Site Works and
// the rover for the two named outposts. No edits to either site record.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {orbitalModule} from './orbital-module.mjs'
import {continueSave,snapshot} from './game-io.mjs'
import {flight,stage} from './lander-state.mjs'

const fresh=await orbitalModule('siteframe',process.env.SITEFRAME_WASM)
const g=fresh()
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const scale=(a,k)=>a.map(v=>v*k)
const normalize=a=>scale(a,1/Math.hypot(...a))
const xyz=[0,1,2]
const world=(module,anchor,offset)=>xyz.map(i=>module.patch_world(i,...anchor,...offset))
const local=(module,anchor,point)=>[0,1].map(i=>module.patch_local(i,...anchor,...point))
const cold=fresh()
let points=0,worst=0

function survey(origin,right){
  const anchor=[...origin,...right],r=Math.hypot(...origin)
  // Use the transpose of a separately constructed orthonormal frame as
  // an oracle. Orthogonalize camera right against the radial direction.
  const up=normalize(origin)
  const left=normalize(up.map((v,i)=>v*dot(up,right)-right[i]))
  const forward=xyz.map(i=>left[(i+1)%3]*up[(i+2)%3]-left[(i+2)%3]*up[(i+1)%3])
  for(const north of [-164,-48,-1,0,1,48,164]){
    for(const east of [-80,-16,0,16,80,168,288]){
      const offset=[east,north]
      const point=world(g,anchor,offset)
      assert(Math.abs(Math.hypot(...point)-r)<2e-8)
      assert(dot(up,point)>0)
      const independent=[dot(forward,point),dot(left,point)]
      const recovered=local(cold,anchor,point)
      worst=Math.max(worst,dist(independent,offset),dist(recovered,offset))
      assert(worst<2e-8,'coordinate error '+worst)
      assert(local(g,anchor,scale(point,-1)).every(Number.isNaN))
      points++
    }
  }
}

for(const radius of [10000,6371000]){
  for(const sign of [-1,1]){
    for(const position of [[0,0,sign],[0,sign,0],[sign,0,0],[1e-10,sign,-2e-11],[.15,-.12,sign]]){
      const o=scale(normalize(position),radius)
      for(const right of [[.5,-.4,.7],[1,.1,-.2],[-1,1,.04]])survey(o,right)
    }
  }
}
const anchor=[0,0,5,0,-1,0]
assert.deepEqual(world(g,anchor,[3,4]),[3,4,0])
assert.deepEqual(local(g,anchor,[3,4,0]),[3,4])
assert(world(g,anchor,[3,4.000001]).every(Number.isNaN))
assert(world(g,[0,0,0,1,0,0],[0,0]).every(Number.isNaN))
assert(world(g,[0,0,5,0,0,1],[0,0]).every(Number.isNaN))
assert(Number.isNaN(g.patch_world(3,...anchor,0,0)))
assert(Number.isNaN(g.patch_local(2,...anchor,0,0,5)))
if(process.argv.includes('--landings')){
  const game=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
  for(const name of ['south','far']){
    const lander=new WebAssembly.Instance(game).exports
    const saved=readFileSync('build/patch-'+name+'.sav')
    continueSave(lander,saved)
    assert.equal(stage(lander),3)
    lander.frame(0)
    const right=Array.from(new Float64Array(lander.memory.buffer,20024,3))
    right[2]=-right[2]
    const state=flight(lander)
    const origin=Array.from(state.slice(0,3))
    survey(origin,right)
    assert(dist(world(g,[...origin,...right],[0,0]),origin)<1e-9)
    assert(dist(origin,state.slice(6,9))>0.001,'actual contact differs from the planned pin')
    assert.deepEqual(snapshot(lander),Uint8Array.from(saved))
    console.log('PASS real contact anchor',name,origin)
  }
}
console.log('PASS survey round trips',points,'worst error in metres',worst)
for(let x=1;x<=20;x++)for(let y=1;y<=20;y++)for(let z=1;z<=20;z++){
  const parallel=[x,y,z,x,y,z]
  assert(world(g,parallel,[1,0]).every(Number.isNaN))
  assert(local(g,parallel,[x,y,z]).every(Number.isNaN))
}
let rims=0
for(let x=1;x<10000;x++){
  const y=Math.sqrt(1e8-x*x)
  if(!Number.isInteger(y))continue
  const basis=[x,y,0,0,0,1]
  for(const sign of [-1,1]){
    const tangent=[sign*y,-sign*x,0]
    const uv=[sign*10000,0]
    assert(dist(local(g,basis,tangent),uv)<1e-9)
    const generated=world(g,basis,uv)
    assert(dist(generated,tangent)<1e-9)
    assert(dist(local(g,basis,generated),uv)<1e-9)
    for(const delta of [-1e-6,1e-6]){
      const near=tangent.map((v,i)=>v+delta*basis[i]/10000)
      assert(local(g,basis,near).every(delta<0?Number.isNaN:Number.isFinite))
    }
    rims++
  }
}
assert.equal(rims,16)
console.log('PASS 8000 parallel axes rejected and 16 exact horizons with micrometre neighbours')
