// Optical A/B probe. Generate landing, freeflight and weather --fixtures first.
// Supply a comparison module with the same campaign layout in COMPARE_WASM.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {continueSave,snapshot} from './game-io.mjs'
import {actionIds,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

// Single-module regression after landing --fixtures. Keep the original
// two-module depth and shoreline comparison below as a separate check.
if(process.argv.includes('--landmark')){
  const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
  const open=bytes=>{
    const g=new WebAssembly.Instance(module).exports
    continueSave(g,bytes)
    return g
  }
  const fixture=name=>new Uint8Array(readFileSync('build/land-'+name+'.sav'))
  const z=(x,y)=>Math.sqrt(10000**2-x*x-y*y)
  const dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0)
  // Use the physical ribs as the reference, not the HUD marker at (56,56).
  const ice=new Set([
    0xff492010,0xffaa6530,0xff7c411b,0xffa16438,0xffb27a43,0xffffe7cd,
    0xff201510,0xff613e2e,0xff874419,0xff573c1c,0xff794117,0xfffce59f,
    0xff301d0c,0xffbd9d53,0xff652f0c,0xff42321b,0xffe8c387,0xfff8f2d6,
    0xffca8947,0xffb67431,0xff8a4d25,0xff61351b,0xff9f6037,0xffeddca8
  ])
  function capture(g,hd,touch){
    g.hd.value=hd
    g.touchUI.value=touch
    g.frame(100)
    const b=g.memory.buffer
    const px=new Uint32Array(b,65536,640*360),inv=new Float32Array(b,2097152,640*360)
    const rgb=Buffer.from(b,65536,px.byteLength)
    const depth=Buffer.from(b,2097152+32*2560,286*2560)
    const pillars=[]
    for(let i=46*640;i<295*640;i++)if(inv[i]>0&&ice.has(px[i]))pillars.push(i)
    return {rgb,depth,pillars}
  }
  function paired(g,hd,touch){
    const bytes=snapshot(g),copy=open(bytes)
    const a=capture(g,hd,touch),b=capture(copy,hd,touch)
    assert.ok(a.rgb.equals(b.rgb)&&a.depth.equals(b.depth),'restored colour or depth')
    for(const instance of [g,copy])assert.deepEqual(snapshot(instance),bytes)
    assert.ok(a.pillars.length>0,'Coast ribs missing at '+tick(g))
    return a
  }
  const coast=open(fixture('air'))
  assert.equal(tick(coast),2110)
  let width=0
  for(const [t,h] of [[2539,220],[2584,200],[2630,180],[2678,160],[2729,140],[3096,30],[3368,0]]){
    for(let i=tick(coast);i<t;i++)coast.update(0)
    assert.equal(tick(coast),t)
    assert.equal(stage(coast),h?1:3)
    assert.ok(Math.abs(Math.hypot(...flight(coast).slice(0,3))-10000-h)<1)
    assert.equal(coast.wx_intensity(),0)
    for(const hd of [0,1]){
      const desk=paired(coast,hd,0),range=coast.padMetres.value,bearing=coast.padX.value
      if(h&&hd){
        const idx=textRuns(coast).indexOf('RANGE M')
        assert.ok(idx>=0)
        const left=new DataView(coast.memory.buffer).getInt32(5308416+128*idx,true)-6
        assert.ok(left>=5&&left+88<=635)
        if(h>=140)assert.equal(Math.abs(left+44-bearing),104)
      }
      const phone=paired(coast,hd,1)
      assert.equal(coast.padMetres.value,range)
      assert.equal(coast.padX.value,bearing)
      assert.ok(desk.depth.equals(phone.depth))
      assert.deepEqual(desk.pillars,phone.pillars,'label overwrites ice at '+t)
      if([200,30,0].includes(h)){
        const xs=desk.pillars.map(i=>i%640)
        const angle=i=>Math.atan((i-320)/280)*180/Math.PI
        const span=angle(Math.max(...xs)+1)-angle(Math.min(...xs))
        if(!hd){assert.ok(span>width);width=span}
        else assert.equal(span,width)
        const cost=[]
        for(let i=0;i<5;i++){
          const begin=process.threadCpuUsage()
          coast.frame(100)
          const {user,system}=process.threadCpuUsage(begin)
          cost.push(user+system)
        }
        console.log('Coast',t,h,hd,desk.pillars.length,span,'degrees, median thread us',cost.sort((a,b)=>a-b)[2])
      }
    }
  }
  assert.ok(actionIds(coast).includes(970))
  coast.touch_action(coast.scene.value,970)
  let right=640
  for(let turn=0;turn<3;turn++){
    if(turn)for(let i=0;i<3;i++)coast.update(2)
    assert.equal(stage(coast),7)
    const xs=paired(coast,1,1).pillars.map(i=>i%640)
    const middle=(Math.min(...xs)+Math.max(...xs))/2
    assert.ok(middle<right-12)
    right=middle
  }
  console.log('PASS landmark approach, original range and bearing, desktop and touch, restored rover pan')

  // Move only the test camera. Points on the two sides of the old settlement
  // cut must both see the arch. A completely buried roof cannot contribute
  // even a single depth sample. Also check each partially hidden sample
  // against the closest point on its own eye-to-pixel segment.
  const g=open(fixture('parked'))
  for(const x of [-240,-241,-312,-391,-470,-550,-900]){
    const p=new Float64Array(g.memory.buffer,7102304,3)
    p.set([x,50,z(x,50)])
    const eye=p.map(d=>d*1.00044)
    const gap=v=>{
      const t=Math.max(0,Math.min(1,-dot(eye,v)/dot(v,v)))
      return Math.hypot(...eye.map((a,i)=>a+t*v[i]))-10000
    }
    const roof=gap([74-eye[0],50-eye[1],z(74,50)+4.6-eye[2]])
    const {pillars}=capture(g,1,1)
    const axes=[0,1,2].map(j=>new Float64Array(g.memory.buffer,20000+24*j,3))
    const inv=new Float32Array(g.memory.buffer,2097152,640*360)
    const centre=[74-eye[0],50-eye[1],eye[2]-z(74,50)-2]
    const d=dot(axes[0],centre)
    let pixels=0
    for(let i=46*640;i<295*640;i++){
      if(!inv[i]||Math.abs(1/inv[i]-d)>8)continue
      const u=(i%640-320)/(280*.875),v=(Math.floor(i/640)-180)/(280*.875)
      const ray=axes[0].map((a,k)=>(a+u*axes[1][k]+v*axes[2][k])*(k===2?-1:1)/inv[i])
      assert.ok(gap(ray)>-.003,'covered face visible at '+x)
      pixels++
    }
    if(x>=-241)assert.ok(roof>0&&pixels>0&&pillars.length>0)
    if(x<=-550)assert.ok(roof<0&&!pixels&&!pillars.length)
    console.log('Horizon',x,roof,pixels,pillars.length)
  }
  console.log('PASS nearby roof, partial and full occlusion')
  process.exit(0)
}

const builds=[process.env.COMPARE_WASM,process.env.GAME_WASM||'build/game.wasm'].map(file=>
  new WebAssembly.Module(readFileSync(file)))
const pair=file=>builds.map(m=>{
  const g=new WebAssembly.Instance(m).exports
  continueSave(g,readFileSync('build/'+file+'.sav'))
  return g
})
const image=g=>Buffer.from(g.memory.buffer,65536,640*360*4)
const depth=g=>Buffer.from(g.memory.buffer,2097152+32*2560,286*2560)
const times=[[],[]]
let frames=0
function compare(gs,measure=false){
  for(const i of [frames%2,1-frames%2]){
    const g=gs[i],before=snapshot(g)
    const start=performance.now()
    g.frame(100)
    if(measure)times[i].push(performance.now()-start)
    assert.deepEqual(snapshot(g),before)
  }
  frames++
  assert.deepEqual(snapshot(gs[0]),snapshot(gs[1]))
  assert.ok(depth(gs[0]).equals(depth(gs[1])),'occlusion changed')
}
for(const file of ['hand-cape-far-512-contact','hand-cape-far-512-air','hand-coast-far-512-contact',
    'land-parked','land-drive','weather-cape-rover','weather-coast-rover','weather-cape-2850','land-orbit']){
  const gs=pair(file)
  compare(gs)
  if(file==='land-orbit')assert.ok(image(gs[0]).equals(image(gs[1])))
}
for(const site of ['coast','cape']){
  const camera=pair('weather-'+site+'-2850')
  // Render the same frozen storm on either side of the atmospheric cutoffs.
  const positions=camera.map(g=>new Float64Array(g.memory.buffer,7102304,3))
  const unit=positions[0].map(x=>x/Math.hypot(...positions[0]))
  const first=new Map()
  for(const h of [109,110,111,419,420,421,421,420,419,111,110,109]){
    for(const p of positions)p.set(unit.map(v=>v*(10000+h)))
    compare(camera)
    if(h>=420)assert.ok(image(camera[0]).equals(image(camera[1])),'upper limb changed')
    if(first.has(h))assert.ok(first.get(h).equals(image(camera[1])),'altitude hysteresis')
    first.set(h,Buffer.from(image(camera[1])))
  }
  const rover=pair('weather-'+site+'-rover')
  const yaw=g=>new DataView(g.memory.buffer).getUint32(7102444,true)
  const headings=new Set()
  for(let n=0;n<180;n++){
    compare(rover,n>=30)
    headings.add(yaw(rover[1]))
    for(const g of rover)g.update(1)
  }
  assert.equal(headings.size,180)
}
console.log('PASS',frames,'paired frames, identical depth and saves. Turn median/p95 ms',
  times.map(t=>[.5,.95].map(q=>t.sort((a,b)=>a-b)[Math.floor(q*t.length)].toFixed(2))))
