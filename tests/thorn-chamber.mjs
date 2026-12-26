// Use genuine pre-match and loaded quarry saves from the existing Thorn
// fixtures. LEGACY_WASM optionally compares every action, byte and pixel
// against the preceding build, without running a different game route.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const prior=process.env.LEGACY_WASM&&new WebAssembly.Module(readFileSync(process.env.LEGACY_WASM))
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const state=g=>{const line=word(g,7104056);return [line&255,(line>>>8)&511,line>>>17]}
function cold(code,save){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,save)
  g.hd.value=1
  assert.deepEqual(snapshot(g),new Uint8Array(save))
  return g
}
function frame(g){
  const before=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),before,'rendering the chamber cannot change the expedition')
  return {
    actions:actionIds(g),
    text:textRuns(g).join(' '),
    pixels:new Uint32Array(g.memory.buffer,65536,640*360).slice()
  }
}
function pair(start){
  let g=cold(code,start),old=prior&&cold(prior,start)
  const equal=()=>{
    if(old)assert.deepEqual(snapshot(g),snapshot(old),'view-only change must retain identical save bytes')
  }
  const act=(...ids)=>{
    for(const id of ids){
      const live=frame(g).actions
      assert(live.includes(id),'missing visible action '+id)
      if(old)assert.deepEqual(frame(old).actions,live)
      g.touch_action(g.scene.value,id)
      if(old)old.touch_action(old.scene.value,id)
      equal()
    }
  }
  const tick=n=>{
    for(let i=0;i<n;i++){g.update(0);if(old)old.update(0)}
    equal()
  }
  return {act,tick,equal,get g(){return g},get old(){return old},reload(){
    g=cold(code,snapshot(g))
    if(old)old=cold(prior,snapshot(old))
    equal()
  }}
}

// Independent geometric oracle: for a ray from the actual pilot
// position to reach the neck, both its entry and neck coordinates must
// be inside the circular bore. Their intersection defines a convex
// segment, regardless of the far chamber shading.
function aperture(i,j,x,z){
  const u=(i-158)/145, v=(j-173)/145
  const side=(x-120)/60, lip=(360-z)/60, neck=lip+6
  const r=t=>(side+t*u)**2+(t*v)**2
  const entry=lip>0?r(lip):side*side
  return {entry,end:r(neck)}
}
function picture(pair,name){
  const v=frame(pair.g),o=pair.old&&frame(pair.old)
  const [x,z]=state(pair.g)
  if(o)assert.deepEqual(v.actions,o.actions)
  let changed=0,opening=0
  const colors=new Set()
  for(let j=42;j<304;j++)for(let i=0;i<316;i++){
    // The reticle is drawn after the ray trace.
    if((j===173&&i>=151&&i<166)||(i===158&&j>=166&&j<181))continue
    const {entry,end}=aperture(i,j,x,z)
    const p=j*640+i
    if(entry<.999 && end<.999){
      opening++
      colors.add(v.pixels[p])
      assert.equal(v.pixels[p]>>>24,255,'opaque geological surface')
    }
    if(o&&v.pixels[p]!==o.pixels[p]){
      assert(entry<=1.001&&end<=1.001,'chamber changed an occluding bore or external rim ray')
      changed++
    }
  }
  if(opening>50){
    assert(colors.size>8,'the connected opening must show a textured finite rock surface')
    if(o)assert(changed>.9*opening,'formerly unrendered chamber rays should now hit rock')
  }
  if(process.argv.includes('--captures')){
    const namePath='build/thorn-chamber-'+name
    writeFileSync(namePath+'.rgba',Buffer.from(v.pixels.buffer))
    if(o)writeFileSync(namePath+'-before.rgba',Buffer.from(o.pixels.buffer))
  }
  return {opening,changed,colors:colors.size}
}
for(const route of [0,1]){
  const p=pair(readFileSync('build/thorn-'+route+'.sav'))
  p.act(1109,1220,1222)
  assert.deepEqual(state(p.g),[0,0,1])
  const outside=picture(p,'outside-'+route)
  p.act(1225);p.tick(300)
  assert.deepEqual(state(p.g),[0,300,7])
  assert.match(frame(p.g).text,/RIM STOP/)
  const miss=picture(p,'miss-'+route)
  p.act(1224);p.tick(60);p.act(1224);p.tick(60)
  assert.deepEqual(state(p.g),[120,300,1])
  const aligned=picture(p,'aligned-'+route)
  p.act(1225);p.tick(60)
  assert.deepEqual(state(p.g),[120,360,4])
  const lip=picture(p,'lip-'+route)
  p.tick(120)
  assert.deepEqual(state(p.g),[120,480,1])
  const inside=picture(p,'inside-'+route)
  assert(inside.opening>lip.opening&&lip.opening>aligned.opening,'apparent chamber opening grows approaching it')
  assert.match(frame(p.g).text,/INSIDE THORN.*CHAMBER AHEAD CM 400 OUT OF REACH/s)
  assert(!frame(p.g).actions.some(id=>id===1225||id===1226),'the chamber remains beyond the inward rail limit')
  const stock=p.g.ore()
  p.tick(60)
  assert.equal(p.g.ore(),stock)
  p.reload()
  assert.deepEqual(picture(p,'restore-'+route),inside)
  p.act(1227);p.tick(600)
  assert.deepEqual(state(p.g),[0,0,0])
  assert.equal(p.g.ore(),stock)
  console.log('PASS actual matched approach, missed rim, opening parallax, unchanged rail and cold reel',route,
    {outside,miss,aligned,lip,inside})
}
for(const founder of [0,1]){
  const p=pair(readFileSync('build/thorn-build-'+founder+'.sav'))
  assert.deepEqual(state(p.g),[120,480,1])
  assert.equal(p.g.ore(),12)
  const before=picture(p,'bare-'+founder)
  p.act(1228);assert.equal(p.g.ore(),10)
  const empty=picture(p,'locker-'+founder)
  assert.deepEqual(empty,before,'locker remains in the nearer wall, not the chamber rays')
  p.act(1229);assert.equal(p.g.ore(),9)
  p.reload()
  const full=picture(p,'loaded-'+founder)
  assert.deepEqual(full,before,'cargo window remains in the nearer wall')
  p.act(1230);assert.equal(p.g.ore(),10)
  assert.equal(word(p.g,7104064),(founder+1)*256+2)
  console.log('PASS original owner, locker transactions, and unchanged geometry',founder)
}
