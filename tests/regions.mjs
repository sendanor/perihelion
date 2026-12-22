// Matched gameplay views for the M03 visual review. Use --capture to
// present the HD layers in Chrome without the host's label pass.
import {actionIds,snapshot} from './game-io.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

// Optional visual change check. Compare every pick and the unmodified
// floor plan against a separately built predecessor at both locations.
const survey=process.argv.includes('--survey')
if(survey)assert.ok(process.env.COMPARE_WASM && !process.argv.includes('--state-only'))
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
function expedition(cape,module=code){
  const g=new WebAssembly.Instance(module).exports
  const mem=new Uint8Array(g.memory.buffer)
  const word=offset=>new DataView(mem.buffer).getUint32(offset,true)
  const save=()=>snapshot(g)
  const frames=[]
  function view(name){
    const before=save()
    g.frame(160)
    assert.deepEqual(save(),before,name+' must be read only')
    if(process.argv.includes('--bench') && (!survey || name==='construction')){
      const times=[],cpu=[]
      for(let i=0;i<180;i++){
        const usage=process.cpuUsage(),start=performance.now()
        g.frame(160+16*i)
        if(i>=60){
          times.push(performance.now()-start)
          cpu.push(process.cpuUsage(usage).user/1000)
        }
      }
      const p95=samples=>samples.sort((a,b)=>a-b)[113].toFixed(2)
      console.log(cape?'Cape':'Coast',name,'p95 ms',p95(times),'user CPU',p95(cpu))
      assert.deepEqual(save(),before)
      g.frame(160)
    }
    const width=g.film_width.value
    const base=Buffer.from(mem.slice(65536,65536+640*360*4))
    const layer=Buffer.from(mem.slice(112*65536,112*65536+width*472*4))
    frames.push({name,base,layer,width,checkpoint:before})
    if(name==='wide' && g.lens_scale){
      const pixels=()=>Buffer.from(mem.buffer,65536,base.length)
      for(const ratio of [.2,.5,.75]){
        g.lens_scale.value=ratio
        g.frame(160)
        assert.ok(!base.equals(pixels()),'inspector responds to focal ratio')
        const first=Buffer.from(pixels())
        g.frame(160)
        assert.ok(first.equals(pixels()),'projection independent of last frame')
        assert.deepEqual(save(),before)
      }
      for(const ratio of [0,-1,NaN,Infinity,1]){
        g.lens_scale.value=ratio
        g.frame(160)
        assert.ok(base.equals(pixels()),'default lens for invalid or full width')
      }
    }
    if(name==='rover' && g.lens_scale){
      g.lens_scale.value=.4
      g.frame(160)
      assert.ok(base.equals(Buffer.from(mem.buffer,65536,base.length)),'rover keeps its own projection')
      g.lens_scale.value=1
    }
  }
  function act(...ids){
    for(const id of ids){
      g.frame(160)
      const offered=actionIds(g)
      assert.ok(offered.includes(id),'missing '+id+' in '+g.scene.value+' with '+offered)
      g.touch_action(g.scene.value,id)
    }
  }
  function tick(n,keys=0){while(n-->0)g.update(keys)}
  g.hd.value=1
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
  tick(7500)
  assert.equal(word(44),2)
  g.key(1)
  tick(180)
  g.key(19)
  act(101,111,114,115,930,cape?932:931)
  tick(4500)
  act(938,950)
  g.key(6)
  act(950)
  g.key(3)
  act(953,950)
  g.key(4)
  g.key(6)
  act(954,950)
  g.key(5)
  g.key(4)
  act(955,950,957)
  tick(600)
  const site=cape?7103072:7102560
  assert.deepEqual([...mem.slice(site+298,site+303)],[27,28,36,29,20])
  assert.equal(g.ore(),2)
  view('construction')
  if(survey){
    const terrain=frames[0]
    terrain.depth=mem.slice(2097152+40*2560,2097152+276*2560)
    terrain.picks=mem.slice(7300000+29*201,7300000+147*201)
    act(958)
    g.frame(160)
    terrain.plan=mem.slice(65536,65536+640*360*4)
    act(958)
    g.frame(160)
    assert.deepEqual(save(),terrain.checkpoint,'floor plan round trip')
    assert.deepEqual(mem.slice(7300000+29*201,7300000+147*201),terrain.picks)
  }
  act(949,936)
  tick(4200)
  act(1181,930,cape?932:931)
  const position=new Float64Array(mem.buffer,7102304,3)
  for(let n=0;n<4500 && Math.hypot(...position)>10270;n++)g.update(0)
  assert.equal(word(7102304+120),1)
  view('approach')
  tick(4500)
  act(980)
  view('operations')
  act(1001)
  view('wide')
  act(1004)
  view('close')
  tick(20,2)
  view('turn')
  g.key(2)
  act(949,970)
  view('rover')
  // Revisit the same world direction after a full turn. Weather may
  // advance, but the three terrain profiles must return to the same heights.
  if(process.argv.includes('--turn')){
    const profile=()=>new Float32Array(mem.buffer,6988000,960).slice()
    const origin=profile()
    for(let i=1;i<=180;i++){
      tick(1,1)
      g.frame(160)
      const ranges=profile()
      assert.ok(ranges.every(Number.isFinite))
      if(i<180)assert.notDeepEqual(ranges,origin)
      else assert.deepEqual(ranges,origin)
    }
    console.log('PASS 360 degree profile',cape?'Cape':'Coast')
  }
  tick(30,2)
  view('bearing')
  return frames
}
const left=expedition(false),right=expedition(true)
if(process.env.COMPARE_WASM){
  const checkImages=!process.argv.includes('--state-only')
  const prior=new WebAssembly.Module(readFileSync(process.env.COMPARE_WASM))
  for(const [cape,frames] of [[false,left],[true,right]]){
    const previous=expedition(cape,prior)
    for(const [i,current] of frames.entries()){
      if(checkImages){
        if(survey && current.name==='construction'){
          const old=previous[i]
          for(const field of ['depth','picks','plan'])assert.deepEqual(current[field],old[field],field)
          let changed=0
          for(let offset=0;offset<old.base.length;offset+=4){
            if(current.base.readUInt32LE(offset)===old.base.readUInt32LE(offset))continue
            const x=offset/4%640,y=Math.floor(offset/2560)
            assert.ok(x<402 && y>=58 && y<294,'change outside survey')
            changed++
          }
          assert.ok(changed>20000,'expected new surface material')
          console.log(cape?'Cape':'Coast',changed,'new ground pixels, same depth, picks and plan')
        }else assert.ok(current.base.equals(previous[i].base),current.name+' pixels')
        assert.ok(current.layer.equals(previous[i].layer),current.name+' geometry')
      }
      assert.deepEqual(current.checkpoint,previous[i].checkpoint,current.name+' save')
    }
  }
  console.log(survey?'PASS terrain-only changes, all saves, plan and seven other views per location':checkImages?'PASS matching region frames, geometry and saves in both builds':'PASS matching regional saves only')
}
for(let i=0;i<left.length;i++){
  const a=left[i],b=right[i]
  assert.equal(a.name,b.name)
  // Compare only the central scene. The labels are separate WATT runs.
  const region=f=>f.base.subarray(80*2560,240*2560)
  const same=region(a).equals(region(b)) && a.layer.equals(b.layer)
  console.log(a.name,same?'identical':'different',a.width,b.width)
  if(!process.argv.includes('--baseline'))assert.ok(!same,a.name)
  if(['rover','wide'].includes(a.name)){
    for(const frames of [left,right]){
      const current=frames[i+(a.name==='wide'?1:0)]
      const turn=frames[i+(a.name==='wide'?2:1)]
      assert.ok(!region(current).equals(region(turn)),a.name+' camera')
    }
  }
}
if(process.argv.includes('--capture')){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:left.length*230}})
    await page.setContent('<style>body{margin:0;background:#040910}canvas{display:block}</style><canvas width="1280" height="'+left.length*230+'"></canvas>')
    for(const [col,frames] of [left,right].entries()){
      for(const [row,f] of frames.entries()){
        await page.evaluate(({col,row,base,layer,width,name})=>{
          const pixels=(encoded,w,h)=>{
            const bytes=Uint8ClampedArray.from(atob(encoded),c=>c.charCodeAt(0))
            const c=document.createElement('canvas')
            c.width=w
            c.height=h
            c.getContext('2d').putImageData(new ImageData(bytes,w,h),0,0)
            return c
          }
          const ctx=document.querySelector('canvas').getContext('2d')
          const x=col*640,y=row*230
          const image=pixels(base,640,360)
          // Isolate each miniature from the desktop command panel.
          if(name==='construction')ctx.drawImage(image,0,45,400,240,x+135,y,370,222)
          else if(name==='operations')ctx.drawImage(image,0,42,316,210,x+154,y,332,222)
          else ctx.drawImage(image,0,45,640,222,x,y,640,222)
          if(width)ctx.drawImage(pixels(layer,width,472),0,10,width,444,x,y,width/2,222)
        },{col,row,name:f.name,base:f.base.toString('base64'),width:f.width,layer:f.layer.toString('base64')})
      }
    }
    await page.screenshot({path:'build/regions.png'})
  }finally{await browser.close()}
}
