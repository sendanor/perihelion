// Run tests/landing.mjs and tests/base.mjs with --fixtures, then serve dist/ on GAME_URL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
try {
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(10000)
  page.on('pageerror',err=>errors.push(err.message))
  // Observe the real mobile projection and centre ray. Only gestures and
  // native controls change camera pose. Exposure and weather vary with time.
  await page.addInitScript(()=>{
    const instantiate=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance?.exports
      if(g?.lens_scale)window.measureLens=()=>({
        scale:g.lens_scale.value,
        depth:new Float32Array(g.memory.buffer,2097152+(180*640+320)*4,1)[0]
      })
      return result
    }
  })
  const input=await page.context().newCDPSession(page)
  const wait=()=>page.waitForTimeout(200)
  const action=id=>page.locator('#deck [data-action="'+id+'"]')
  const tap=async id=>{await action(id).tap();await wait()}
  const brief=()=>page.locator('#deck .brief').innerText()
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const depth=()=>page.evaluate(()=>window.measureLens().depth)
  const touch=async(type,...xs)=>{
    await input.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,i)=>({x,y:110,id:i+1}))})
    await wait()
  }
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await scene(0)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  for(const name of ['snow','thunder']){
    // Leave the live base before replacing its save. A suspension during
    // reload would otherwise overwrite the next fixture with this base.
    await page.reload()
    await scene(0)
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),readFileSync('build/base-'+name+'.sav','base64'))
    await page.reload()
    await scene(0)
    await tap(1)
    await scene(53)
    for(const [width,height] of sizes){
      await tap(1001)
      await scene(54)
      await page.setViewportSize({width,height})
      await wait()
      const lab=await brief()
      assert.match(lab,name==='thunder'?/CAPE LAB 5 OF 5/:/COAST LAB 5 OF 5/)
      const {scale,view,canvas}=await page.evaluate(()=>({
        scale:window.measureLens().scale,
        view:document.querySelector('#view').getBoundingClientRect().toJSON(),
        canvas:document.querySelector('#view canvas').getBoundingClientRect().toJSON()
      }))
      // The toolbar must leave the entire old projection visible. Allow
      // rounding by a single source pixel at each window boundary.
      assert.ok(view.width===width && view.height>=height*(height>width ? .68 : .78))
      assert.ok(scale>0 && scale<=1)
      assert.ok(640*view.width/canvas.width/scale>=(height>width?366:639))
      assert.ok(360*view.height/canvas.height/scale>=285)
      assert.ok((view.top-canvas.top)*360/canvas.height>=32)
      assert.ok((view.bottom-canvas.top)*360/canvas.height<=318)
      assert.deepEqual(await page.locator('#deck button').evaluateAll(buttons=>buttons.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.left<0 || r.top<0 || r.right>innerWidth || r.bottom>innerHeight || r.width<44 || r.height<44 ||
          b.scrollWidth>b.clientWidth || !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      }).map(b=>b.textContent)),[])
      const shot=part=>page.screenshot({path:'build/lens-'+name+'-'+width+'-'+part+'.png'})
      await shot('lab')
      const back=await action(949).boundingBox()
      for(const module of ['PAD 1','CORRIDOR 2','POWER 3','STORE 4','LAB 5']){
        await tap(1003)
        assert.ok((await brief()).includes(module+' OF 5'))
        assert.deepEqual(await action(949).boundingBox(),back,'stable controls')
      }
      await tap(1002)
      assert.match(await brief(),/STORE 4 OF 5/)
      await tap(1003)
      assert.equal(await brief(),lab)
      const start=await depth()
      // Chrome delivers separate pointermove events for a shared touch
      // timestamp. Translation at constant separation must never zoom.
      for(const [x,delta] of [[40,80],[135,-80]]){
        await touch('touchStart',x,x+120)
        await touch('touchMove',x+delta,x+120+delta)
        assert.equal(await depth(),start,'translation at constant separation')
        await touch('touchEnd')
        assert.equal(await depth(),start,'both fingers released')
      }
      await tap(1004)
      const close=await depth()
      assert.ok(close>start)
      await touch('touchStart',40,280)
      await touch('touchMove',120,200)
      const far=await depth()
      assert.ok(far<start)
      await touch('touchMove',40,280)
      const near=await depth()
      assert.ok(near>far)
      assert.equal(near,close,'restore exact zoom after crossing far limit')
      await touch('touchCancel')
      assert.equal(await depth(),near)
      await tap(1005)
      const wide=await depth()
      assert.ok(wide<start)
      await touch('touchStart',120,200)
      await touch('touchMove',40,280)
      assert.ok(await depth()>wide)
      await touch('touchMove',120,200)
      await touch('touchEnd')
      assert.equal(await depth(),wide,'restore wide view after crossing near limit')
      await tap(1004)
      assert.equal(await depth(),close,'pinch did not rotate the lab')
      await touch('touchStart',70)
      await touch('touchMove',212)
      await touch('touchEnd')
      assert.notEqual(await depth(),close,'drag orbits the lab')
      await shot('side')
      await tap(949)
      await scene(53)
      console.log('PASS offline inspection',name,width,Math.round(view.height),'px, scale',scale.toFixed(3))
    }
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
