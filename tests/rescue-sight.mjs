// Take two views at the same tick. The second pilot ends the call before
// drawing. Compare station depth and pixels without the cockpit overlays.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const start=readFileSync('build/mayday.sav')
function restore(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  return g
}
function act(g,id){
  g.frame(15)
  assert.ok(actionIds(g).includes(id))
  g.touch_action(g.scene.value,id)
}
const tick=(g,n)=>{while(n-->0)g.update(0)}
function render(g,dir,hd,eye=[2800,0,0]){
  const save=snapshot(g)
  const memory=g.memory.buffer
  const camera=new Float64Array(memory,20000,12)
  const pixel=new Uint32Array(memory,65536,640*360)
  const depth=new Float32Array(memory,2097152,pixel.length)
  const now=new DataView(memory).getUint32(0,true)
  const basis=dir?[dir,0,0,0,dir,0,0,0,1]:[0,0,-1,0,1,0,1,0,0]
  camera.set([...basis,...eye])
  const prior=camera.slice()
  pixel.fill(0)
  g.hd.value=hd
  if(hd)g.resolve_models(now,0)
  else g.models(now,0)
  assert.deepEqual(camera,prior)
  assert.deepEqual(snapshot(g),save)
  return {pixel:pixel.slice(),depth:depth.slice()}
}
const silhouettes=new Set()
for(const kind of [1,2,3]){
  const g=restore(start)
  act(g,1139)
  while(g.aid_ship()!==kind)act(g,1141)
  act(g,1142)
  const name=['','JADE','MIST','FINCH'][kind]
  function identify(expected){
    const bytes=snapshot(g)
    for(const pilot of [g,restore(bytes)]){
      pilot.hd.value=1
      pilot.frame(15)
      const labels=textRuns(pilot).filter(t=>/INBOUND|ALONGSIDE/.test(t))
      assert.deepEqual(labels,expected?[expected]:[])
      assert.deepEqual(snapshot(pilot),bytes)
    }
  }
  const dir=kind===3?1:-1
  function compare(direction,hd=0){
    const bytes=snapshot(g),other=restore(bytes)
    act(other,1139)
    act(other,1143)
    const control=render(other,direction,hd)
    const a=render(g,direction,hd)
    assert.deepEqual(render(restore(bytes),direction,hd).pixel,a.pixel)
    let count=0,solid=0,top=360,bottom=0
    for(let i=40*640;i<276*640;i++){
      if(a.pixel[i]!==control.pixel[i])count++
      if(a.depth[i]>control.depth[i]){
        solid++
        top=Math.min(top,Math.floor(i/640))
        bottom=Math.max(bottom,Math.floor(i/640))
      }
    }
    return {count,solid,top,bottom}
  }
  tick(g,59)
  identify(null)
  assert.equal(compare(dir).count,0,'no response before acknowledgement')
  tick(g,261)
  assert.equal(g.aid_stage(),2)
  identify("REPLY / "+name+" INBOUND")
  const far=compare(dir)
  assert.ok(far.solid>25,'inbound hull should write depth '+JSON.stringify({kind,far}))
  assert.equal(compare(-dir).count,0,'no projection behind camera')
  tick(g,10)
  const near=compare(dir)
  assert.ok(near.solid>far.solid*2)
  assert.ok(near.bottom<far.bottom)
  assert.ok(compare(dir,1).count>100)
  if(process.argv.includes('--fixtures'))writeFileSync('build/sight-'+kind+'.sav',snapshot(g))
  tick(g,10)
  assert.equal(g.aid_stage(),3)
  identify(name+" ALONGSIDE / MAYDAY Y")
  const above=compare(0)
  assert.ok(above.solid>1000,'look up to see the responder alongside')
  silhouettes.add(above.solid)
  // Look up with normal controls and stop turning before saving. No camera
  // or physics edits are needed to see the service lights in flight.
  for(let n=0;n<62;n++)g.update(16)
  tick(g,18)
  assert.ok(new DataView(g.memory.buffer).getInt32(164,true)<=-85)
  if(process.argv.includes('--fixtures'))writeFileSync('build/overhead-'+kind+'.sav',snapshot(g))
  act(g,1139)
  act(g,1143)
  assert.equal(g.aid_stage(),0)
  identify(null)
  console.log('PASS responder',kind,far.solid,near.solid,above.solid)
}
assert.equal(silhouettes.size,3)

// A tug called from behind the axial bulkhead is still radio-only on
// the opposite side. A camera in the bore must not see the cutter dive
// through the end wall. Once outside, the same dispatch becomes visible.
for(const sign of [-1,1]){
  const face=sign===1?5600:0
  const pilot=restore(start)
  new DataView(pilot.memory.buffer).setFloat64(64,face+sign*250,true)
  const g=restore(snapshot(pilot))
  act(g,1139)
  act(g,1142)
  tick(g,60)
  assert.equal(g.aid_stage(),2)
  const axial=()=>sign*(new DataView(g.memory.buffer).getFloat64(7333816,true)-face)
  while(axial()<100)tick(g,1)
  assert.ok(axial()<120)
  const closed=restore(snapshot(g))
  act(closed,1139)
  act(closed,1143)
  const eye=[face-sign*24,0,-20]
  const reference=render(closed,sign,1,eye).depth
  const depth=render(g,sign,1,eye).depth
  assert.ok(depth.every((d,i)=>d===reference[i]),'bulkhead blocks dispatch')
  while(g.aid_stage()===2)tick(g,1)
  assert.equal(g.aid_stage(),3)
  const view=[face+sign*250,0,0]
  assert.ok(render(g,0,1,view).depth.some(d=>d>0.03),'visible at rendezvous')
}
