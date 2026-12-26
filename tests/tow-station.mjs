// Use the independently compiled surface solver from impact.mjs. Seed
// position only, then dispatch, accept, coast under tow and reload normally.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(read(process.env.GAME_WASM||'build/game.wasm'))
const {impact_station:hit}=new WebAssembly.Instance(new WebAssembly.Module(read('build/impact.wasm'))).exports
const idle=read('build/mayday.sav')
// Inspect every point where a tow leg crosses a face of a rendered box.
// Unlike the game's slab entry calculation, sample the midpoints between
// all plane intersections to detect any open interval inside the casing.
function checkMill(a,d,mark){
  for(const [x,y,z,l,w,h] of [
    [63,310,-99,179,133,198],[53,326,-94,171,101,188],
    [48,311,-41,79,134,82],[41,319,-27,12,116,54],
    [39,326,-19,5,103,33],[97,355,-244,94,37,451],[115,447,-180,59,35,338]
  ])for(const s of [-1,1]){
    const limits=[[x-4,x+l+4],[y-4,y+w+4],[z-4,z+h+4]]
    const p=[a[0],s*a[1],a[2]],v=[d[0],s*d[1],d[2]]
    const times=[0,1]
    limits.forEach((pair,i)=>{
      if(v[i])for(const face of pair){
        const t=(face-p[i])/v[i]
        if(t>0&&t<1)times.push(t)
      }
    })
    times.sort((a,b)=>a-b)
    for(let i=1;i<times.length;i++){
      const t=(times[i]+times[i-1])/2
      assert.ok(limits.some(([lo,hi],k)=>{
        const value=p[k]+t*v[k]
        return value<=lo+1e-8||value>=hi-1e-8
      }),mark+' entered casing '+[x,y,z])
    }
  }
}
const cases=[
  [4.1,50,0],[6,-10,60],[15,0,-200],[9,180,270],
  [-120,0,180],[-170,300,0],[-222,0,270],[-250,0,0],
  [-250,0,-300],[-320,230,0],[-320,140,200],[-320,350,0],
  [-235,456,0],[-235,-456,0],[-200,420,150],[-200,-420,-150]
]
for(const mill of [false,true]){
  const face=mill?5600:0,sign=mill?1:-1
  for(const [out,y,z] of cases){
    let g,v
    const load=bytes=>{
      g=new WebAssembly.Instance(code).exports
      v=new DataView(g.memory.buffer)
      continueSave(g,bytes)
      assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
    }
    load(idle)
    const mark=JSON.stringify({mill,out,y,z})
    for(const [p,a] of [[64,face-sign*out],[72,y],[148,z]])v.setFloat64(p,a,true)
    const pos=()=>[sign*(v.getFloat64(64,true)-face),v.getFloat64(72,true),v.getFloat64(148,true)]
    const frame=()=>{g.hd.value=1;g.frame(15)}
    function act(id){
      frame()
      assert.ok(actionIds(g).includes(id),mark+' missing '+id+' '+textRuns(g).join(' '))
      g.touch_action(g.scene.value,id)
    }
    load(snapshot(g))
    act(1139)
    act(1142)
    for(let n=0;n<800&&g.aid_stage()!==3;n++)g.update(0)
    assert.equal(g.aid_stage(),3,mark)
    act(1139)
    frame()
    const label=textRuns(g).join(' ').replace(/\s+/g,' ')
    const seconds=Number(/TOW SEC(?: EST)? (\d+)/.exec(label)?.[1])
    assert.ok(seconds>0,mark+' '+label)
    act(1144)
    let ticks=0
    while(g.aid_stage()===4&&ticks<1000){
      const a=pos()
      g.update(0)
      const delta=pos().map((n,i)=>n-a[i])
      assert.ok(Math.hypot(...delta)<=4+1e-8,mark)
      assert.equal(hit(...a,...delta,4,Number(mill)),-1,mark+' leg '+ticks+' '+a+' '+delta)
      if(mill)checkMill(a,delta,mark)
      ticks++
      if(ticks===3)load(snapshot(g))
    }
    assert.equal(g.aid_stage(),5,mark)
    assert.deepEqual(pos().map(n=>n||0),[0,24,0])
    assert.ok(ticks<=seconds*60,mark+' '+ticks+' vs '+seconds)
    assert.equal(v.getUint32(100,true),0)
    assert.ok(g.berth_status()<=0)
    load(snapshot(g))
  }
  console.log('PASS',mill?'Kestrel':'Haven',cases.length,'tow approaches, restored, no capture')
}
