// MAP03. Use the actual chart and polar landings from tests/wisp.mjs --fixtures.
// WISP_BEFORE_DRIVE optionally tests imports on the last free-flight reader.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {editSurface} from './save-envelope.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const load=path=>new WebAssembly.Module(readFileSync(path))
const current=load(process.env.GAME_WASM||'build/game.wasm')
const before=process.env.WISP_BEFORE_DRIVE && load(process.env.WISP_BEFORE_DRIVE)
const previous=process.env.WISP_BEFORE_POLES && load(process.env.WISP_BEFORE_POLES)
const fresh=(module=current)=>new WebAssembly.Instance(module).exports
const input=name=>new Uint8Array(readFileSync('build/wisp-'+name+'.sav'))
let g
function open(bytes=snapshot(g),module=current){
  g=fresh(module)
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function draw(){
  const state=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),state)
  return textRuns(g).join(' ')
}
function act(id){
  draw()
  assert(actionIds(g).includes(id),'Unavailable action '+id)
  g.touch_action(g.scene.value,id)
}
function press(id){draw();g.key(id)}
function go(n,mask=0){for(let i=0;i<n;++i)g.update(mask)}
const wheels=()=>new DataView(g.memory.buffer,7102436,32)
const range=()=>Math.hypot(wheels().getFloat32(0,true),wheels().getFloat32(4,true))
const mode=()=>wheels().getUint32(16,true)
const speed=()=>wheels().getFloat32(12,true)
const bits=x=>new Uint32Array(new Float32Array([x]).buffer)[0]
const depth=()=>1/new Float32Array(g.memory.buffer,2097152+(150*640+320)*4,1)[0]
// Recover the point under the rover camera from the rendered axes.
// WATT stores the model axes with reflected Z. Undo its 0.075 pitch
// tangent and 0.875 projection before comparing with the physical pin.
function checkSurface(){
  const [x,y,z]=flight(g),k=Math.hypot(x,z)
  const east=[z/k,0,-x/k],north=[-x*y/k,k,-z*y/k].map(v=>v/10000)
  const u=wheels().getFloat32(0,true),v=wheels().getFloat32(4,true)
  const radial=Math.sqrt(1-(u*u+v*v)/1e8)
  const axes=new Float64Array(g.memory.buffer,20000,9)
  const delta=[x,y,z].map((p,i)=>{
    const actual=(i===2?10000:-10000)*(.075*axes[i]+axes[6+i]/.875)/Math.hypot(1,.075)
    return actual-(radial*p+east[i]*u+north[i]*v)
  })
  assert(Math.hypot(...delta)<.005,'camera registration '+delta)
}
function reject(bytes,reason){
  const retained=snapshot(g)
  assert.equal(importSave(g,bytes),0,reason)
  assert.deepEqual(snapshot(g),retained)
}
for(const side of ['near','far','plus-x','minus-x','north','south']){
  const parked=input(side)
  open(parked)
  const pose=flight(g),contact=tick(g),funds=g.funds()
  assert.equal(stage(g),3)
  const fixed=side==='north'||side==='south'
  const name=fixed?side.toUpperCase()+' ICE':'FREE PIN'
  assert.match(draw(),new RegExp('WISP '+name+'.*DRIVE ROVER'))
  if(side==='near'){press(12);press(1)}
  else act(970)
  assert.equal(stage(g),7)
  assert.equal(g.scene.value,51)
  assert.equal(range(),5)
  assert.match(draw(),/WISP ICE.*BOARD OR DRIVE/)
  assert.deepEqual(actionIds(g),[971,972,939])
  const start=snapshot(g)
  const reader=fixed && previous || before
  if(reader){
    open(parked,reader)
    reject(start)
  }
  open(start)
  // No home mine, cave, second map, crew trip or permit prompt.
  press(8)
  for(const id of [973,974,938,1205,1131,936,998])g.touch_action(51,id)
  assert.deepEqual(snapshot(g),start)
  go(140,8)
  assert(range()>11 && range()<12)
  assert.equal(speed(),-3)
  draw()
  assert(depth()>8 && depth()<10)
  const moving=snapshot(g)
  go(600,8)
  const rim=snapshot(g)
  open(moving)
  go(600,8)
  assert.deepEqual(snapshot(g),rim)
  assert(range()>39.7 && range()<=40)
  assert.equal(speed(),0)
  assert.match(draw(),/40 M LIMIT/)
  // No terrain crosses this above-horizon ray. The actual ship recedes
  // with distance, disappears on turning away and returns on guidance.
  checkSurface()
  assert(depth()>36 && depth()<38)
  if(fixed){
    open(start)
    // Both signs of a 1 mm lateral or 0.1 µm radial shift fit a free pin's
    // radius tolerance. A fixed pin must stay exactly at (0, ±10000, 0) m.
    const poleY=side==='north'?10000:-10000
    assert.equal(pose[7],poleY)
    const value=new DataView(new ArrayBuffer(8))
    for(const [offset,centre,step] of [[48,0,0.001],[56,poleY,1e-7],[64,0,0.001]]){
      for(const sign of [-1,1]){
        value.setFloat64(0,centre+sign*step,true)
        reject(editSurface(start,[[2304+offset,value.getUint32(0,true)],
          [2304+offset+4,value.getUint32(4,true)]]),`${side} pin +${offset} shifted by ${sign*step} m`)
      }
    }
  }
  const edit=(offset,value)=>editSurface(start,[[2304+offset,value]])
  for(const axis of [132,136]){
    const change=v=>editSurface(start,[[2304+132,0],[2304+axis,bits(v)]])
    for(const sign of [-1,1]){
      open(change(40*sign))
      reject(change(40.001*sign))
    }
  }
  for(const [offset,value] of [[120,8],[120,6],[132,bits(4.79)],[136,bits(NaN)],
    [140,360],[144,bits(3.001)],[148,2],[152,0],[152,997],[156,1],[168,25],[184,fixed?65538:65539],[184,65537]]){
    const bad=edit(offset,value)
    reject(bad)
    assert.equal(importSave(fresh(),bad),0)
  }
  open(start)
  go(24,2)
  go(180,8)
  assert(Math.abs(wheels().getFloat32(4,true))>5)
  draw()
  checkSurface()
  open(rim)
  go(45,2)
  draw()
  checkSurface()
  assert.equal(depth(),Infinity)
  assert.equal(g.wx_intensity(),0)
  assert.equal(g.wx_kind(),0)
  assert.equal(g.wx_ground(),0)
  assert.equal(g.tower_below(),0)
  assert.equal(g.system_id(),3)
  if(side==='far')press(7)
  else act(972)
  go(150)
  assert.equal(mode(),1)
  draw()
  checkSurface()
  const guiding=snapshot(g)
  go(1,1)
  assert.equal(mode(),0)
  open(guiding)
  let steps=0
  while(mode() && steps++<900)go(1)
  assert.equal(mode(),0)
  assert.equal(speed(),0)
  assert(range()>=5.14 && range()<=5.2)
  assert.equal(stage(g),7)
  assert.match(draw(),/BOARD OR DRIVE/)
  assert(depth()>1.5 && depth()<2.3)
  open()
  if(side==='near')press(1)
  else act(971)
  assert.equal(stage(g),3)
  assert.deepEqual(flight(g),pose)
  assert.equal(tick(g),contact)
  assert.equal(g.funds(),funds)
  // Only surface time and the trailing checksum change after boarding.
  const boarded=snapshot(g)
  const weather=boarded.length-4100+2304+180
  assert.notDeepEqual(boarded.slice(weather,weather+4),parked.slice(weather,weather+4))
  assert.deepEqual(boarded.slice(0,weather),parked.slice(0,weather))
  assert.deepEqual(boarded.slice(weather+4,-4),parked.slice(weather+4,-4))
  if(reader)open(boarded,reader)
  open(boarded)
  act(936)
  assert.equal(stage(g),2)
  go(100)
  open()
  for(let n=0;n<15000 && stage(g)===2;n++)go(1)
  assert.equal(stage(g),4)
  act(1181)
  assert.equal(g.scene.value,23)
  assert.equal(g.system_id(),3)
  if(process.argv.includes('--fixtures')){
    writeFileSync('build/wisp-'+side+'-drive.sav',moving)
    writeFileSync('build/wisp-'+side+'-rim.sav',rim)
  }
  console.log('PASS Wisp drive',side,'touchdown',contact,'return',steps+150,'ticks, orbit',reader?'and both readers':'')
}
