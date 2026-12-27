// Isolated Chrome input experiment only. No injected code in the hosted game.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const runtime=require.resolve('iwer/build/iwer.js')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,200))})
  const url='http://127.0.0.1:4173/'
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'}))
  await page.route(url+'game.wasm',route=>route.fulfill({body:readFileSync('build/game.wasm'),contentType:'application/wasm'}))
  await page.goto(url)
  await page.addScriptTag({path:runtime})
  const result=await page.evaluate(async()=>{
    const check=(v,why)=>{if(!v)throw Error(why)}
    const binary=await (await fetch('/game.wasm')).arrayBuffer()
    const {instance}=await WebAssembly.instantiate(binary)
    const g=instance.exports, words=new Int32Array(g.memory.buffer)
    const read=p=>words[p>>2]
    g.boot(0)
    const hardware=typeof navigator.getGamepads
    let sample=null
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,sample]})
    const frames=n=>new Promise(resolve=>{
      function next(){if(--n===0)resolve();else requestAnimationFrame(next)}
      requestAnimationFrame(next)
    })
    let last=false,active=false
    function apply(x,y,thrust,roll=false){
      g.touch_stick(Math.round(60*x),Math.round(60*y))
      g.update((thrust?4:0)|(roll?128:0))
    }
    function loss(){
      g.touch_stick(0,0)
      g.suspend()
      active=false
    }
    // TODO(H01): Verify one delivery with a standard pad, release on loss and rearm only from neutral. Record real hardware separately.
    function poll(){
      const pad=navigator.getGamepads().find(p=>p?.connected && p.mapping==='standard')
      if(!pad){if(active)loss();return}
      active=true
      if(pad.buttons[0].pressed && !last){g.frame(0);g.key(1)}
      last=pad.buttons[0].pressed
      apply(pad.axes[0],pad.axes[1],pad.buttons[7].pressed,pad.buttons[5].pressed)
    }
    const pad={index:1,connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false}))}
    sample=pad
    for(let i=0;i<4;i++){
      pad.buttons[0].pressed=true
      poll();await frames(1);poll()
      pad.buttons[0].pressed=false
      poll()
    }
    check(g.scene.value===1 && read(44)===1,'single press across frames must launch once')
    pad.axes=[.68,-.5,0,0]
    pad.buttons[7].pressed=pad.buttons[5].pressed=true
    for(let i=0;i<30;i++){await frames(1);poll()}
    const standard=[read(96),read(164),read(168),g.speed()]
    check(standard[0]>0 && standard[1]<0 && standard[2]>0 && standard[3]>0,'pad pitch, yaw, roll, burn')
    sample=null
    poll()
    check(g.scene.value===2,'pause after removal')
    pad.axes=[0,0,0,0]
    pad.buttons[7].pressed=pad.buttons[5].pressed=false
    sample=pad
    poll()
    check(g.scene.value===2,'neutral reconnect cannot resume')
    pad.buttons[0].pressed=true
    poll()
    check(g.scene.value===1,'explicit resume')
    // A nonstandard stick needs an explicit profile. Exercise a reversed
    // pitch axis, remapped yaw and a trigger at button 0 in the same flight.
    sample={connected:true,mapping:'',axes:[0,-.8,0,.65],buttons:[{pressed:true}]}
    const profile={yaw:3,pitch:1,sign:-1,thrust:0}
    const startSpeed=g.speed()
    for(let i=0;i<24;i++){
      await frames(1)
      const stick=navigator.getGamepads()[1]
      apply(stick.axes[profile.yaw],profile.sign*stick.axes[profile.pitch],stick.buttons[profile.thrust].pressed)
    }
    const joystick=[read(96),read(164),g.speed()]
    check(joystick[0]>standard[0] && joystick[1]>standard[1] && joystick[2]>startSpeed,'remapped stick and trigger')
    delete navigator.getGamepads

    const device=new IWER.XRDevice(IWER.metaQuest3)
    device.installRuntime({forceInstall:true})
    // TODO(H03): Require one clock, a controller-only delivery and safe recovery on the existing seated career.
    const session=await navigator.xr.requestSession('immersive-vr')
    const gl=document.querySelector('canvas').getContext('webgl2',{xrCompatible:true})
    check(gl,'WebGL2 required for simulated XR layer')
    session.updateRenderState({baseLayer:new XRWebGLLayer(session,gl)})
    const space=await session.requestReferenceSpace('local')
    let selects=0,eyes=0,mapping,ray=false
    // TODO(H05): Verify tracked-controller loss and exit first. Keep hand gestures gated on actual headset results.
    session.addEventListener('select',e=>{if(e.inputSource.handedness==='right')selects++})
    const frame=()=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('missing emulated XR frame')),4000)
      session.requestAnimationFrame((t,f)=>{
        clearTimeout(timer)
        try {
          const sources=Array.from(session.inputSources)
          const left=sources.find(s=>s.handedness==='left'), right=sources.find(s=>s.handedness==='right')
          eyes=f.getViewerPose(space).views.length
          if(left && right){
            mapping=left.gamepad.mapping
            ray=Boolean(f.getPose(right.targetRaySpace,space))
            apply(left.gamepad.axes[2],left.gamepad.axes[3],right.gamepad.buttons[0].pressed)
          }else if(active)loss()
          resolve()
        }catch(e){reject(e)}
      })
    })
    try{
      const {left,right}=device.controllers
      left.updateAxes('thumbstick',-.8,.75)
      right.updateButtonValue('trigger',1)
      const before=[read(96),read(164),g.speed()]
      for(let n=0;n<28;n++)await frame()
      const after=[read(96),read(164),g.speed()]
      check(mapping==='xr-standard' && ray && eyes===2,'two views, tracked ray and XR axes')
      check(after[0]!==before[0] && after[1]>before[1] && after[2]>before[2],'two-handed XR burn')
      right.updateButtonValue('trigger',0)
      await frame();await frame()
      check(selects===1,'exactly one trigger selection')
      right.updateButtonValue('trigger',1)
      await frame()
      right.connected=false
      await frame();await frame()
      check(g.scene.value===2,'tracking loss releases and pauses')
      return {hardware,standard,joystick,mapping,eyes,ray,selects,before,after}
    } finally {await session.end();device.uninstallRuntime()}
  })
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'test-only virtual input',result)
} finally {await browser.close()}
