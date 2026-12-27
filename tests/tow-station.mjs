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
// Inspect the frozen Mayday report. Compare its conditional warning
// with a different instance actually releasing at precisely the same tick.
const released=new WebAssembly.Instance(code).exports
const checked=[0,0]
function preview(g){
  const before=snapshot(g)
  continueSave(released,before)
  released.hd.value=1
  assert.equal(released.impact_port(),0)
  released.frame(15)
  released.touch_action(1,1139)
  released.frame(15)
  const text=textRuns(released).join(' ').replace(/\s+/g,' ')
  assert.ok(actionIds(released).includes(1143),text)
  assert.deepEqual(snapshot(released),before)
  released.touch_action(released.scene.value,1143)
  assert.equal(released.aid_stage(),0)
  const hazard=Boolean(released.impact_port())
  const match=/CANCEL \+ COAST \/ IMPACT IN (\d+) *\. *(\d) *S/.exec(text)
  assert.equal(Boolean(match),hazard,text)
  if(match)assert.equal(10*Number(match[1])+Number(match[2]),released.impact_tenths())
  checked[Number(hazard)]++
}
const cases=[
  [239,24,0],[241,24,0],[481,24,0],
  [4.1,50,0],[6,-10,60],[15,0,-200],[9,180,270],
  [-120,0,180],[-170,300,0],[-222,0,270],[-250,0,0],
  [-250,0,-300],[-320,230,0],[-320,140,200],[-320,350,0],
  [-235,456,0],[-235,-456,0],[-200,420,150],[-200,-420,-150]
]
for(const mill of [false,true]){
  const face=mill?5600:0,sign=mill?1:-1
  const directQuotes=[]
  // Positions reached under an accepted v45 tow, just behind Haven's wings.
  const routes=mill?cases:cases.concat([[-166.3397,471.4307,0],[-162.8029,-451.4588,0]])
  for(const [out,y,z] of routes){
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
    // A direct tow covers four metres per tick. Check the displayed
    // duration on both sides of a whole second against the flown route.
    const from=pos(),delta=[-from[0],24-from[1],-from[2]]
    const direct=hit(...from,...delta,4,Number(mill))===-1
    const straightTicks=Math.ceil(Math.hypot(...delta)/4)
    if(direct)assert.equal(seconds,Math.ceil(straightTicks/60),mark+' direct tow quote')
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
      if(g.aid_stage()===4&&(ticks===3||ticks%53===0))preview(g)
    }
    assert.equal(g.aid_stage(),5,mark)
    assert.deepEqual(pos().map(n=>n||0),[0,24,0])
    assert.ok(ticks<=seconds*60,mark+' '+ticks+' vs '+seconds)
    if(direct){
      assert.equal(ticks,straightTicks,mark+' direct tow actual ticks')
      if([239,241,481].includes(out))directQuotes.push([seconds,ticks])
    }
    assert.equal(v.getUint32(100,true),0)
    assert.ok(g.berth_status()<=0)
    load(snapshot(g))
  }
  assert.deepEqual(directQuotes,[[1,60],[2,61],[3,121]])
  console.log('PASS',mill?'Kestrel':'Haven',routes.length,'tow approaches, restored, no capture')
}

assert.ok(checked.every(n=>n>0))
console.log('PASS release previews, clear and hazardous',checked)

// Optional upgrade check. Fly the v45 route and resume an accepted tow
// between adjacent Haven ribs, with the original velocity still present.
if(process.env.V45_WASM){
  const legacy=new WebAssembly.Module(read(process.env.V45_WASM))
  let restored=0
  const flights=[[88,700],[88,750],[88,780],[88,784],[88,785],[88,800],
    [88,890],[87,780],[86,870],[85,970],[84,1090],[84,1170]]
  for(const turn of [2,1])for(const [yaw,coast] of flights){
    let g=new WebAssembly.Instance(legacy).exports
    const press=id=>{
      g.frame(15)
      assert.ok(actionIds(g).includes(id))
      g.touch_action(g.scene.value,id)
    }
    const fly=(n,mask=0)=>{while(n-->0)g.update(mask)}
    g.boot(0);g.frame(15);g.key(1);press(50);g.key(1);g.key(1)
    fly(120,4);fly(yaw,turn);fly(12);fly(450,4);fly(coast);fly(420,8)
    press(1139);press(1142)
    for(let i=0;i<1000&&g.aid_stage()<3;i++)fly(1)
    press(1139);press(1144)
    const source=g
    g=new WebAssembly.Instance(code).exports
    assert.equal(source.aid_stage(),4)
    for(let n=0;n<600&&source.aid_stage()===4;n++){
      const b=snapshot(source)
      continueSave(g,b)
      assert.deepEqual(snapshot(g),b)
      const v=new DataView(g.memory.buffer)
      const point=()=>[64,72,148].map(p=>v.getFloat64(p,true))
      const start=point()
      fly(1)
      assert.notEqual(g.aid_stage(),7,[turn,yaw,coast,n,start].join(' '))
      if(yaw===88&&coast===784&&n===(turn===2?30:35)){
        assert.ok(Math.abs(start[0]-(turn===2?-166.3397:-162.8029))<0.001)
        assert.ok(point()[0]<start[0])
      }
      for(let i=0;i<600&&g.aid_stage()===4;i++)fly(1)
      assert.equal(g.aid_stage(),5)
      assert.deepEqual(point(),[0,24,0])
      restored++
      source.update(0)
    }
    assert.equal(source.aid_stage(),5)
  }
  assert.equal(restored,4047)
  console.log('PASS v45 accepted tows behind Haven wings',restored)
}
