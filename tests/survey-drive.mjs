// Use the completed real return flights from pad-rover.mjs --fixtures.
// No simulated action edits. Only invalid import specimens are resealed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'
import {legacyGrades} from './outcrop.mjs'
import {flight,stage} from './lander-state.mjs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
let g
const open=(bytes=snapshot(g))=>{
  g=fresh()
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
const draw=()=>{
  g.frame(0)
  return textRuns(g).join(' ')
}
const act=id=>{
  draw()
  assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
const go=(n,mask=0)=>{for(let i=0;i<n;++i)g.update(mask)}
const wheels=()=>new DataView(g.memory.buffer,7102436,32)
const pos=()=>[0,4].map(i=>wheels().getFloat32(i,true))
const distance=()=>Math.hypot(...pos())
const mode=()=>wheels().getUint32(16,true)
const speed=()=>wheels().getFloat32(12,true)

function candidate(bytes,x,y,goal){
  const copy=bytes.slice(),view=new DataView(copy.buffer),p=excursionOffset(copy)+2304
  view.setFloat32(p+132,x,true)
  view.setFloat32(p+136,y,true)
  if(goal!==undefined)view.setUint32(p+152,goal,true)
  function seal(layer){
    const version=layer[28],size={9:1032,8:12,7:72}[version]
    if(size){
      layer[28]=layer.at(-8)
      seal(layer.subarray(0,-size))
      layer[28]=version
    }else assert.equal(version,6)
    reseal(layer)
  }
  seal(copy)
  return copy
}
function reject(bad){
  const before=snapshot(g)
  assert.equal(importSave(g,bad),0)
  assert.deepEqual(snapshot(g),before)
  assert.equal(importSave(fresh(),bad),0,'fresh import must not need live anchors')
}
function guide(restore){
  const before=distance()
  assert(before>7.7)
  const epoch=g.site_epoch.value
  if(restore)act(972)
  else g.key(7)
  assert.equal(mode(),1)
  let steps=0
  while(mode()&&steps<1000){
    const old=distance()
    go(1)
    ++steps
    if(restore&&steps===100)open()
    assert(distance()<=old+.00001&&distance()>=old-.051)
  }
  assert(steps<1000)
  assert.equal(speed(),0)
  assert(distance()>=5.14&&distance()<=5.2)
  assert.match(draw(),/BOARD OR INSPECT/)
  if(!restore){
    g.site_touch(51,971,epoch)
    assert.equal(stage(g),7,'release cannot board')
  }
  act(971)
  assert.equal(stage(g),3)
  return snapshot(g)
}

for(const letter of ['A','B']){
  const parked=Uint8Array.from(readFileSync('build/deck-'+letter+'.sav'))
  // Revision 191 has the same anchors but uses grade zero without outcrops.
  for(const slot of [0,1])assert.equal(parked.at(-1032+512*slot+400),2,
    'Need edition 2 on both pads. Regenerate landing, waypoint, camp and pad-rover with --fixtures and no PAD_CONTROL.')
  open(parked)
  const pose=flight(g)
  act(970)
  go(45,2)
  go(160,4)
  assert.match(draw(),/PAD EDGE/)
  assert.equal(speed(),0)
  assert.deepEqual(actionIds(g),[971,972,973,939])
  const rim=snapshot(g),epoch=g.site_epoch.value
  go(20,8)
  go(80,4)
  draw()
  assert(actionIds(g).includes(973))
  g.site_touch(51,973,epoch)
  assert.equal(wheels().getUint32(20,true),0,'stale rim selection')
  open(rim)
  if(letter==='A'){
    draw()
    g.key(12);draw()
    g.key(12);draw()
    g.key(1) // Tab twice from Brake, then Enter on Explore
  }else act(973)
  go(180,4)
  assert(distance()>12,letter+' '+pos()+' '+draw())
  assert.equal(stage(g),7)
  assert.equal(wheels().getUint32(20,true),996)
  assert.match(draw(),/SURVEY/)
  assert.deepEqual(flight(g),pose)
  const field=snapshot(g)
  assert.deepEqual(candidate(field,...pos()),field)
  reject(candidate(field,...pos(),0))
  reject(candidate(field,...pos(),995))
  for(const x of [40.00001,NaN,Infinity,-Infinity])reject(candidate(field,x,0))
  // The actual equatorial touches are 28.78 m apart. E4 lies 16 m east of B.
  // B's E4 walkway also cuts a radial return from the far side of the plot.
  const neighbor=candidate(field,letter==='A'?-28.78:28.78,0)
  reject(neighbor)
  if(letter==='A'){
    const empty=neighbor.slice()
    empty.fill(0,empty.length-520,empty.length-8)
    reseal(empty)
    assert.equal(importSave(fresh(),empty),1,'same point without the neighboring workshop')
    const previous=snapshot(g)
    assert.equal(importSave(g,empty),1,'ignore the live workshop during import')
    reject(neighbor)
    open(previous)
  }
  reject(candidate(field,letter==='A'?-12.78:16,0))
  open()
  assert.match(draw(),new RegExp('PAD '+letter))
  act(972)
  go(10)
  go(1,1)
  assert.equal(mode(),0,'override')
  open(field)
  go(850,4)
  assert.match(draw(),/40 M LIMIT/)
  const limit=pos(),atStop=snapshot(g)
  assert(distance()<=40)
  go(60,4)
  assert.deepEqual(pos(),limit)
  assert.equal(speed(),0)
  open(atStop)
  const returned=guide(false)
  open(atStop)
  assert.deepEqual(guide(true),returned)
  assert.deepEqual(flight(g),pose)
  assert.deepEqual(returned.slice(-1032,-8),parked.slice(-1032,-8))
  act(938)
  assert.match(draw(),new RegExp('PAD '+letter))
  console.log('PASS',letter,'north stop',limit,'cold guide, explicit board and workshop')

  // Same outcrop from both signed meridians. A sees it on the left,
  // B on the right. Reconstruct the lattice location in double precision.
  open(rim)
  act(973)
  go(letter==='A'?18:15,letter==='A'?1:2)
  go(700,4)
  const [x,y,z]=pose, k=Math.hypot(x,z)
  const east=[z/k,0,-x/k],north=[-x*y/k/10000,k/10000,-z*y/k/10000]
  const stone=[1997,28,-9792].map(v=>v*10000/Math.hypot(1997,28,9792))
  const project=axis=>axis.reduce((sum,v,i)=>sum+v*stone[i],0)
  const u=project(east),v=project(north)
  const [e,n]=pos(),clearance=Math.hypot(e-u,n-v)
  assert(clearance>=3.5&&clearance<=3.75)
  const rockStop=snapshot(g),rockRange=distance()
  // MAP02. Wheel offsets are metres east and north of touchdown. Both
  // approaches miss their map pin by about 12 mm. Recover the point under
  // the camera by undoing its pitch, lens scale and reflected Z together.
  const radial=Math.sqrt(1-(e*e+n*n)/1e8)
  const ground=[x,y,z].map((p,i)=>radial*p+east[i]*e+north[i]*n)
  function checkGround(phase){
    const axes=new Float64Array(g.memory.buffer,20000,9)
    const error=Math.hypot(...ground.map((p,i)=>{
      const down=(.075*axes[i]+axes[6+i]/.875)/Math.hypot(1,.075)
      return (i===2?10000:-10000)*down-p
    }))
    assert(error<.005,`pad ${letter} ${phase} camera offset ${error} m`)
    assert.deepEqual(flight(g),pose)
    assert.deepEqual(snapshot(g),rockStop)
  }
  assert.match(draw(),/ROCK AHEAD/)
  checkGround('live')
  reject(candidate(rockStop,u,v))
  const legacy=legacyGrades(candidate(rockStop,u,v))
  assert.equal(importSave(fresh(),legacy),1,'do not invent a rock on a legacy workshop')
  // Drive the same line through an older landscape, without adding a rock.
  open(legacyGrades(rim))
  act(973)
  go(letter==='A'?18:15,letter==='A'?1:2)
  go(700,4)
  assert.doesNotMatch(draw(),/ROCK AHEAD/)
  assert(distance()>rockRange+1,'old terrain should permit travel past the modern stop')
  const back=guide(true)
  assert.deepEqual(back.slice(-1032,-8),legacyGrades(parked).slice(-1032,-8))
  open(rockStop)
  // The obstacle warning is transient. The same pad and wheel position persist.
  assert.match(draw(),new RegExp('PAD '+letter))
  checkGround('restored')
  guide(false)
  console.log('PASS',letter,'shared rock, clearance',clearance)

  if(letter==='B'){
    open(parked)
    act(970)
    go(150,8)
    act(973)
    go(140,8)
    assert.match(draw(),/SITE AHEAD/)
    assert(distance()<=7.7)
    assert.equal(speed(),0)
    act(972)
    go(200)
    act(971)
    assert.equal(stage(g),3)
  }
}


// Find a shoreline from the ordinary free-pin map, then build a pad there.
// The camera shares its dry/wet test with the wheels and the flight solver.
open(Uint8Array.from(readFileSync('build/land-berth.sav')))
g.key(19)
for(const cmd of [101,111,114,115,930,1200])act(cmd)
for(let i=0;i<4;i++)g.key(27)
g.pointer(107,170,1)
g.pointer(107,170,2)
act(1201)
for(let n=0;n<30000&&stage(g)===1;n++)go(1)
assert.equal(stage(g),3)
for(const cmd of [1205,938,950,957])act(cmd)
go(120)
act(949)
act(970)
go(160,8)
act(973)
go(900,8)
assert.match(draw(),/SHORE/)
assert(distance()>22&&distance()<22.5)
reject(candidate(snapshot(g),25,0))
open()
guide(true)
console.log('PASS shore stop and dry return')

// The existing polar crossing must keep the original signed basis even
// while more than 30 m from the touchdown on the far side of the pole.
open(Uint8Array.from(readFileSync('build/deck-polar-drive.sav')))
go(160,4)
act(973)
go(960,4)
assert.match(draw(),/40 M LIMIT/)
assert(pos()[1]<-39)
open()
guide(true)
console.log('PASS polar excursion and return')
