// Start with the workshop pair produced by camp.mjs --fixtures.
// PAD_CONTROL can instead supply the archived round 191 final approaches.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {excursionOffset,reseal} from './save-envelope.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const pin=process.env.PAD_CONTROL
const load=name=>Uint8Array.from(readFileSync(name+'.sav'))
let g
function cold(bytes=snapshot(g)){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function draw(){
  g.frame(0)
  return textRuns(g).join(' ')
}
function act(...ids){
  for(const id of ids){
    draw()
    assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
    g.touch_action(g.scene.value,id)
  }
}
function go(n,keys=0){for(let i=0;i<n;++i)g.update(keys)}
const coords=()=>Array.from(new Float32Array(g.memory.buffer,7102436,2))
const radius=()=>Math.hypot(...coords())
const pair=b=>b.slice(-1032,-8)
function reject(offset,type,value){
  const before=snapshot(g),bad=before.slice()
  new DataView(bad.buffer)[type](excursionOffset(bad)+2304+offset,value,true)
  // Reseal every layer so the semantic checks see the modified rover.
  function seal(bytes){
    const size={9:1032,8:12,7:72}[bytes[28]]
    if(size){
      const version=bytes[28]
      bytes[28]=bytes.at(-8)
      seal(bytes.subarray(0,-size))
      bytes[28]=version
    }else assert.equal(bytes[28],6)
    reseal(bytes)
  }
  const control=before.slice()
  seal(control)
  assert.deepEqual(control,before)
  seal(bad)
  assert.equal(importSave(g,bad),0,'Accepted '+offset+' = '+value)
  assert.deepEqual(snapshot(g),before)
}

cold(load(pin?pin+'/return-unfinished-0':'build/camp-unfinished'))
go(119)
cold()
assert.match(draw(),/SURVEY B BUILT 0 OF 2/)
assert(!actionIds(g).includes(970))
g.touch_action(49,970)
assert.equal(stage(g),3)
go(1)
assert.match(draw(),/PAD B BUILT 1 OF 2/)
act(970)
assert.equal(stage(g),7)
cold()
act(971)
assert.equal(stage(g),3)

for(const slot of [0,1]){
  const letter='AB'[slot]
  if(pin)cold(load(pin+'/return-'+slot+'-7'))
  else{
    cold(load('build/camp-port'))
    g.key(19)
    act(101,930,1200,1206+slot,1201)
  }
  while(stage(g)===1&&tick(g)<30000)go(1)
  assert.equal(stage(g),3)
  assert.equal(tick(g),[22158,22145][slot])
  assert.match(draw(),new RegExp('AT SITE '+letter))
  const parked=snapshot(g),pose=flight(g),funds=[g.funds(),g.ore()]
  const anchor=new Float64Array(parked.slice(-1032+512*slot+376).buffer,0,3)
  assert(Math.hypot(...anchor.map((v,i)=>pose[i]-v))<.2)
  assert(pose[2]<0,'far hemisphere')
  if(process.argv.includes('--fixtures'))writeFileSync('build/deck-'+letter+'.sav',parked)
  act(970)
  assert.equal(stage(g),7)
  assert.deepEqual(coords(),[5,0])
  assert.match(draw(),new RegExp('PAD '+letter))
  assert.deepEqual(actionIds(g),[971,972,939])
  const ready=snapshot(g)
  g.key(8)
  for(const id of [973,974,1090,1091])g.touch_action(51,id)
  assert.deepEqual(snapshot(g),ready,'no borrowed depot, guide or mine')
  for(const value of [0,4.79,7.71,NaN,Infinity])reject(132,'setFloat32',value)
  for(const value of [3.001,-3.001,NaN])reject(144,'setFloat32',value)
  reject(148,'setUint32',2)
  for(const offset of [152,156])reject(offset,'setUint32',1)
  reject(140,'setUint32',360)
  reject(192,'setFloat64',1) // unit heading far beyond the polar cylinder
  reject(120,'setUint32',8)
  const drive=restore=>{
    go(28,8)
    assert(radius()>5.6)
    if(restore)cold()
    go(80,8)
    assert(radius()>7.45&&radius()<=7.7)
    assert.match(draw(),/PAD EDGE/)
    const edge=coords()
    go(20,8)
    assert.deepEqual(coords(),edge)
    act(971)
    assert.equal(stage(g),7)
    if(restore)cold()
    go(90,4)
    assert(radius()>=4.8&&radius()<5.1)
    go(15)
    act(971)
    assert.equal(stage(g),3)
    assert.deepEqual(flight(g),pose)
    assert.deepEqual(pair(snapshot(g)),pair(parked))
    assert.deepEqual([g.funds(),g.ore()],funds)
    return snapshot(g)
  }
  // Turn north and travel off-axis to the rim. F and the touch control
  // guide through the same actual positions, including across cold starts.
  const mode=()=>new DataView(g.memory.buffer).getUint32(7102452,true)
  const speed=()=>new DataView(g.memory.buffer).getFloat32(7102448,true)
  go(45,2)
  go(160,4)
  assert(coords()[1]>5)
  assert(radius()<=7.7)
  const side=snapshot(g)
  const guide=restore=>{
    cold(side)
    if(restore)act(972)
    else g.key(7)
    assert.equal(mode(),1)
    assert.match(draw(),/RETURNING/)
    const epoch=g.site_epoch.value
    let moving=false
    for(let n=0;n<150&&mode();n++){
      const last=radius()
      go(1)
      assert(radius()<=last)
      assert(last-radius()<=.051,'fixed step, no snap')
      assert(speed()>=0&&speed()<=3)
      if(restore&&n===2)cold()
      if(!moving&&speed()>=2){
        moving=true
        if(restore)cold()
      }
    }
    assert(moving)
    assert.equal(mode(),0)
    assert.equal(speed(),0)
    assert(radius()<=5.2&&radius()>5.14)
    assert.equal(stage(g),7,'guide never boards')
    assert.match(draw(),/BOARD OR INSPECT/)
    if(!restore){
      g.site_touch(51,971,epoch)
      assert.equal(stage(g),7,'held brake cannot turn into Board')
    }
    act(971)
    assert.equal(stage(g),3)
    assert.deepEqual(pair(snapshot(g)),pair(parked))
    return snapshot(g)
  }
  assert.deepEqual(guide(false),guide(true))
  cold(side)
  act(972)
  go(1)
  act(971)
  assert.equal(mode(),0)
  assert.equal(stage(g),7)
  act(972)
  go(1,1)
  assert.equal(mode(),0,'manual override')
  cold(ready)
  go(10,8)
  reject(148,'setUint32',1)
  cold(ready)
  const uninterrupted=drive(false)
  cold(ready)
  assert.deepEqual(drive(true),uninterrupted)
  cold()
  act(938)
  assert.match(draw(),new RegExp('PAD '+letter))
  act(949,936)
  assert.equal(stage(g),2)
  cold()
  for(let n=0;n<6000&&stage(g)===2;n++)go(1)
  assert.equal(stage(g),4)
  assert.deepEqual(pair(snapshot(g)),pair(parked))
  console.log('PASS',letter,'return, cold deck drive, board, editor and orbit')
}

// A real polar landing with ore from the existing coastal mine. Cross the
// zero-Z meridian on wheels and compare the camera and local wind against
// an independent planet-space reconstruction on both sides.
if(!pin){
  cold(load('build/land-berth'))
  g.key(19)
  act(101,111,114,115,930,1200)
  g.key(28);g.key(28);g.key(8)
  act(1201)
  go(11498)
  assert.equal(stage(g),3)
  const pose=flight(g)
  const [x,y,z]=pose
  assert(Math.abs(y+10000)<.01)
  act(1205,938,950,957)
  const editor=snapshot(g)
  assert.equal(stage(g),6)
  if(process.argv.includes('--fixtures'))writeFileSync('build/deck-polar-editor.sav',editor)
  cold(editor)
  reject(192,'setFloat64',NaN)
  reject(200,'setFloat64',2)
  reject(120,'setUint32',8)
  go(120)
  act(949,970)
  assert.equal(stage(g),7)
  const k=Math.hypot(x,z)
  const east=[z/k,0,-x/k],north=[-x*y/k/10000,k/10000,-z*y/k/10000]
  const checkFrame=sign=>{
    cold()
    const before=snapshot(g)
    draw()
    assert.deepEqual(snapshot(g),before)
    const [u,v]=coords()
    const pos=[x,y,z].map((p,i)=>p*Math.sqrt(1-(u*u+v*v)/1e8)+east[i]*u+north[i]*v)
    assert.equal(Math.sign(pos[2]),sign)
    const t=g.wx_time(),d=pos[0]-pos[1],delta=Math.abs(t-81000+1.5*d-.6*(10000-pos[2]))
    const level=Math.floor(1000*(1-delta/24000))
    assert(level>950)
    assert.equal(g.wx_intensity(),level)
    const a=t%240/120,gust=level/1000*(14+10*a*(2-a))
    assert(Math.abs(g.wx_wind()-gust*pos[2]/10000)<1e-6)
    assert(Math.abs(g.wx_ground()-gust*Math.hypot(pos[0],pos[2])/10000)<1e-6)
    const yaw=new DataView(g.memory.buffer).getUint32(7102444,true)*Math.PI/180
    const lens=new Float64Array(g.memory.buffer,20000,3)
    for(let i=0;i<3;i++){
      const expected=(east[i]*Math.cos(yaw)+north[i]*Math.sin(yaw)-.075*pos[i]/10000)/Math.hypot(1,.075)
      assert(Math.abs(expected-(i===2?-lens[i]:lens[i]))<1e-5)
    }
  }
  cold()
  reject(192,'setFloat64',Infinity)
  reject(200,'setFloat64',-2)
  go((72000-g.wx_time()+144000)%144000)
  checkFrame(-1)
  go(45,1)
  go(75,4)
  checkFrame(1)
  if(process.argv.includes('--fixtures'))writeFileSync('build/deck-polar-drive.sav',snapshot(g))
  act(972)
  go(150)
  act(971)
  assert.equal(stage(g),3)
  assert.deepEqual(flight(g),pose)
  console.log('PASS polar pad editor, cold drive, signed wind and camera across Z=0')
}
