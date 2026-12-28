// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Serve dist locally. The host, renderer, GL shaders, input adapter, audio
// and worker are real. XR device, poses and callback times are synthetic.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try {
  for(const [width,height] of [[1280,720],[844,390]]){
    const touch=width===844
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
    page.setDefaultTimeout(7500)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      const x=window.room={windows:new Map(),sessions:[],instances:0,draws:0,errors:[],eyes:[],audio:[]}
      const pad={index:0,id:'Standard pad',connected:true,mapping:'standard',axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
      x.ordinary=(on,triggerOnly=false)=>{for(const n of triggerOnly?[7]:[0,7])pad.buttons[n]={pressed:on,value:Number(on)}}
      x.polls=0
      Object.defineProperty(navigator,'getGamepads',{value:()=>{x.polls++;return [pad]}})
      const original=WebAssembly.instantiate
      WebAssembly.instantiate=async(...args)=>{
        const result=await original(...args)
        if(result.instance?.exports.xr_pilot){x.g=result.instance.exports;x.instances++}
        return result
      }
      const Audio=window.AudioContext
      window.AudioContext=class extends Audio {
        constructor(...args){super(...args);x.audio.push(this)}
      }
      const raf=window.requestAnimationFrame.bind(window)
      const caf=window.cancelAnimationFrame.bind(window)
      let n=0
      window.requestAnimationFrame=cb=>{
        if(cb.name!=='draw')return raf(cb)
        x.windows.set(--n,cb)
        return n
      }
      window.cancelAnimationFrame=id=>id<0?x.windows.delete(id):caf(id)
      x.window=ms=>{
        if(x.windows.size!==1)throw Error('window callbacks '+x.windows.size)
        const [id,cb]=x.windows.entries().next().value
        x.windows.delete(id)
        cb(ms)
      }
      const proto=WebGLRenderingContext.prototype
      proto.makeXRCompatible=async()=>{}
      const draw=proto.drawArrays,upload=proto.texSubImage2D
      proto.texSubImage2D=function(...args){
        if(args.at(-1) instanceof Uint8Array)x.eyes.push(args.at(-1).slice())
        else x.board=args.at(-1)
        upload.apply(this,args)
      }
      proto.drawArrays=function(...args){
        draw.apply(this,args)
        x.draws++
        x.gl=this
      }
      const matrix=(a=0,b=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,a,b,0,1]
      const pose={transform:{matrix:matrix()},views:['left','right'].map((eye,i)=>({
        eye,transform:{matrix:matrix(i ? .032 : -.032)},
        projectionMatrix:[1,0,0,0,0,1,0,0,0,0,-1.001,-1,0,0,-.2,0]
      }))}
      const source=handedness=>({handedness,targetRayMode:'tracked-pointer',targetRaySpace:{matrix:matrix()}})
      const r=source('right'),l=source('left')
      class Session extends EventTarget {
        visibilityState='visible'
        inputSources=[l,r]
        frame={session:this,getViewerPose:()=>pose,getPose:ray=>({transform:ray})}
        requestAnimationFrame(fn){this.next=fn}
        updateRenderState(s){this.state=s}
        async requestReferenceSpace(){return new EventTarget()}
        async end(){this.ended=true;this.dispatchEvent(new Event('end'))}
        step(ms){
          const fn=this.next
          this.next=null
          if(!fn)throw Error(document.querySelector('#headset').title)
          // The synthetic frame clock covers callback cost as well as
          // session timestamps. Software WebGL can block on a shader
          // compile. Record that real cost separately, outside the clock.
          const now=performance.now.bind(performance)
          const start=now()
          performance.now=()=>ms
          try {fn(ms,this.frame)}
          finally {
            delete performance.now
            x.longest=Math.max(x.longest||0,now()-start)
          }
        }
        point(id,source=r){
          const g=x.g
          if(Array.isArray(id)){source.targetRaySpace.matrix=matrix((id[0]-320)/250,(220-id[1])/250);return}
          for(let i=0;i<g.actionCount.value;i++){
            const [a,b,w,h,k]=new Uint32Array(g.memory.buffer,10000+i*20,5)
            if(k===id)return this.point([a+w/2,b+h/2],source)
          }
          throw Error('Missing button '+id+' on '+g.scene.value)
        }
        trigger(type,source=r){this.dispatchEvent(Object.assign(new Event(type),{inputSource:source,frame:this.frame}))}
        pick(id,ms,source=r){
          this.point(id,source)
          for(const name of ['selectstart','selectend','select'])this.trigger(name,source)
          this.step(ms)
        }
      }
      window.XRWebGLLayer=class {
        framebuffer=null
        getViewport(view){return {x:view.eye==='left'?0:150,y:0,width:150,height:150}}
      }
      const xr=new EventTarget()
      xr.isSessionSupported=async kind=>kind==='immersive-vr'
      xr.requestSession=async kind=>{
        if(kind!=='immersive-vr' || x.deny)throw Error('No session')
        const s=new Session()
        x.sessions.push(s)
        if(x.delay)await new Promise(resolve=>{x.grant=resolve})
        return s
      }
      Object.defineProperty(navigator,'xr',{value:xr})
      x.slot=()=>localStorage.getItem('sunwake.flight')
      x.clock=()=>new Uint32Array(x.g.memory.buffer,0,1)[0]
      x.fly=()=>{
        const s=x.sessions.at(-1)
        s.step(0)
        s.pick(2,1,l)
        s.step(2)
        s.pick(50,3)
        s.step(4)
        x.g.storage(0)
        s.pick([220,420],5)
        s.step(6)
        const warning=x.board.toDataURL()
        const text=x.board.getContext('2d').getImageData(0,720,1280,80).data
        if(!text.some((v,i)=>i%4===0 && v>215))throw Error('Missing save warning')
        x.g.storage(1)
        s.pick([220,420],7)
        s.step(8)
        s.pick(15,9,l)
        s.step(10)
        s.pick(15,11,r)
        s.step(12)
        s.point(32)
        s.trigger('selectstart')
        s.step(17)
        if(x.clock()!==1 || !x.g.speed())throw Error('No burn at launch')
        const checkpoint=btoa(String.fromCharCode(...new Uint8Array(x.g.memory.buffer,5440000,x.g.pack())))
        s.inputSources=[l]
        s.step(34)
        s.dispatchEvent(new Event('end'))
        // Read GL errors and hash uploaded eye bytes outside the timed frame.
        const error=x.gl.getError()
        if(error)x.errors.push(error)
        const eyes=x.eyes.map(bytes=>bytes.reduce((n,b)=>(Math.imul(n,31)+b)|0,0))
        return {warning,longest:x.longest,instances:x.instances,draws:x.draws,eyes,errors:x.errors,tick:x.clock(),
          windows:x.windows.size,scene:x.g.scene.value,checkpoint,slot:x.slot(),touch:x.g.touchUI.value}
      }
    })
    const wait=fn=>page.waitForFunction(fn,null,{polling:20,timeout:6000})
    const ready=async()=>{
      await wait(()=>room.windows.size===1)
      await page.evaluate(()=>room.window(0))
      await page.locator('#headset').waitFor({state:'visible'})
    }
    const click=()=>touch?page.locator('#headset').tap():page.locator('#headset').click()
    try {
      await page.goto(url)
      await ready()
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      assert.ok((await page.reload()).fromServiceWorker())
      await ready()
      await page.screenshot({path:'build/headset-title-'+width+'.png'})
      await page.evaluate(()=>{room.deny=true})
      await click()
      await wait(()=>room.windows.size===1 && !document.querySelector('#shell').inert)
      await page.evaluate(()=>{room.deny=false;room.delay=true})
      await click()
      await wait(()=>!!room.grant)
      assert.equal(await page.evaluate(()=>room.windows.size),0)
      await click()
      await page.evaluate(()=>{room.delay=false;room.grant()})
      await wait(()=>room.sessions[0].ended)
      assert.equal(await page.evaluate(()=>room.slot()),null)
      const polls=await page.evaluate(()=>{room.window(0);return room.polls})
      assert.ok(polls>0,'ordinary pad armed before headset session')
      await click()
      await wait(()=>!!room.sessions[1]?.next)
      const after=await page.evaluate(()=>{room.ordinary(true);return room.fly()})
      assert.equal(await page.evaluate(()=>room.polls),polls,'ordinary pad polled in headset')
      writeFileSync('build/headset-warning-'+width+'.png',Buffer.from(after.warning.split(',')[1],'base64'))
      await page.screenshot({path:'build/headset-pause-'+width+'.png'})
      assert.equal(after.instances,1)
      assert.equal(after.draws,28)
      assert.deepEqual(after.errors,[])
      assert.equal(after.eyes.length,4)
      assert.notEqual(after.eyes[0],after.eyes[1])
      assert.deepEqual([after.tick,after.scene,after.windows,after.touch],[1,2,1,Number(touch)])
      assert.equal(after.slot,after.checkpoint)
      const control=new WebAssembly.Instance(code).exports
      continueSave(control,Buffer.from(after.slot,'base64'))
      assert.deepEqual(Buffer.from(snapshot(control)),Buffer.from(after.slot,'base64'))
      await wait(()=>room.audio[0]?.state==='suspended')
      // A held standard Confirm and Thrust cannot resume on reattachment.
      assert.deepEqual(await page.evaluate(()=>{
        room.window(5000);room.window(5000)
        return [room.g.scene.value,room.clock(),room.g.speed()]
      }),[2,1,control.speed()])
      if(touch)await page.locator('#deck button[data-action="1"]').tap()
      else await page.keyboard.press('Enter')
      await wait(()=>room.audio[0]?.state==='running')
      const ticks=await page.evaluate(()=>[5000,5017].map(ms=>{room.window(ms);return room.clock()}))
      assert.deepEqual(ticks,[1,2])
      control.update(0)
      assert.equal(await page.evaluate(()=>room.g.speed()),control.speed(),'held standard trigger diverged from one neutral step')
      assert.ok(await page.evaluate(()=>{
        room.ordinary(false);room.window(5034)
        const speed=room.g.speed()
        room.ordinary(true,true);room.window(5051)
        return room.g.speed()>speed
      }),'standard pad did not rearm after neutral')

      // Re-enter from a real pause. The two tracked rays straddle the
      // Pause / Exit border. Reverse the release order on the phone.
      await page.evaluate(()=>{room.ordinary(false);room.window(5068)})
      await page.keyboard.press('Escape')
      await wait(()=>room.g.scene.value===2)
      // The window clock is manual. Paint the pause menu before re-entry.
      const checkpoint=await page.evaluate(()=>{room.window(5085);return room.slot()})
      await click()
      await wait(()=>!!room.sessions[2]?.next)
      const restored=await page.evaluate(reverse=>{
        const s=room.sessions[2],[a,b]=s.inputSources
        let at=100
        const send=(source,type)=>{
          const event=Object.assign(new Event(type),{inputSource:source,frame:s.frame})
          Object.defineProperty(event,'timeStamp',{value:at++})
          s.dispatchEvent(event)
        }
        const release=source=>{send(source,'selectend');send(source,'select')}
        room.ordinary(true)
        s.step(0)
        s.point(1,a)
        send(a,'selectstart');release(a)
        s.step(1);s.step(2)
        if(room.g.scene.value!==1)throw Error('Missing XR resume')
        s.point([478,420],a)
        send(a,'selectstart');release(a)
        s.step(3);s.step(4)
        if(room.g.scene.value!==2)throw Error('Missing XR pause')
        s.point(1,a);s.point([482,420],b)
        at+=100
        const order=reverse?[b,a]:[a,b]
        for(const source of order)send(source,'selectstart')
        s.step(5)
        for(const source of order)release(source)
        s.step(6)
        return [s.ended,room.instances,room.windows.size,room.g.scene.value,room.slot(),
          document.querySelector('#headset').title,document.querySelector('#shell').inert]
      },touch)
      assert.deepEqual(restored,[true,1,1,2,checkpoint,'Exit VR',false])
      await wait(()=>room.audio[0]?.state==='suspended')
      const tick=await page.evaluate(()=>{
        room.window(6000);room.window(6000)
        if(room.g.scene.value!==2)throw Error('Held standard input resumed the career')
        room.ordinary(false);room.window(6000)
        return room.clock()
      })
      if(touch)await page.locator('#deck button[data-action="1"]').tap()
      else await page.keyboard.press('Enter')
      await wait(()=>room.audio[0]?.state==='running')
      assert.deepEqual(await page.evaluate(()=>[6000,6017].map(ms=>{room.window(ms);return room.clock()})),[tick,tick+1])
      assert.deepEqual(errors,[])
      console.log('PASS offline controller launch, two eyes, pause and recovery',browser.version(),width,height,'synthetic time, longest real callback ms',after.longest)
    } finally {await page.close()}
  }
} finally {await browser.close()}
