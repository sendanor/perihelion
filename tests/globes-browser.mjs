// Run node tests/landing.mjs --fixtures, then serve dist/ on GAME_URL.
// Real Chrome input, including a lost capture and resize before release.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const berth=readFileSync('build/land-berth.sav','base64')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function charts(mobile){
  const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  const client=await page.context().newCDPSession(page)
  const errors=[]
  page.setDefaultTimeout(8000)
  page.on('pageerror',e=>errors.push(String(e)))
  const canvas=page.locator('#view canvas')
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await wait()
  }
  const wait=()=>page.waitForTimeout(150)
  const centre=page.locator('#deck .centre-globe')
  const action=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await wait()}
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const reset=async()=>{if(mobile){await centre.tap();await wait()}else await key('r')}
  const spot=async(x,y)=>{
    const b=await canvas.boundingBox()
    return [b.x+b.width*(x+.4)/640,b.y+b.height*(y+.4)/360]
  }
  const tap=async(x,y)=>{
    const pt=await spot(x,y)
    if(mobile)await page.touchscreen.tap(...pt)
    else await page.mouse.click(...pt)
    await wait()
  }
  const press=async(type,u,v)=>{
    const [x,y]=await spot(u||0,v||0)
    if(mobile)await client.send('Input.dispatchTouchEvent',{type,touchPoints:u?[{x,y,id:1}]:[]})
    else if(type==='touchEnd')await page.mouse.up()
    else {
      await page.mouse.move(x,y)
      if(type==='touchStart')await page.mouse.down()
    }
    await wait()
  }
  const read=async()=>page.locator('#deck .brief').textContent()
  const sample=()=>canvas.evaluate(c=>{
    const f=c.width/640
    return Array.from(new Uint32Array(c.getContext('2d').getImageData(120*f,93*f,70*f,45*f).data.buffer))
  })
  const delta=(a,b)=>a.filter((c,i)=>Math.abs((c&255)-(b[i]&255))>10).length/a.length
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(()=>{
      const start=sessionStorage.getItem('globe-fixture')
      if(start){
        localStorage.setItem('sunwake.flight',start)
        sessionStorage.removeItem('globe-fixture')
      }
    })
    await page.context().setOffline(true)
    for(const [scene,sx,sy] of [[17,124,239],[48,203,209],[23,151,157]]){
      await page.evaluate(s=>sessionStorage.setItem('globe-fixture',s),berth)
      assert.ok((await page.reload()).fromServiceWorker())
      await ready()
      assert(await page.evaluate(async()=>navigator.serviceWorker.controller && await fetch('/offline-probe').then(()=>false,()=>true)))
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),berth)
      if(mobile){
        // The first activation key on a touch title selects Continue.
        // Confirm the visible target before the separate activation.
        await key('Enter')
        assert.ok(await page.locator('#shell[data-page="0"] #deck [data-action="1"]')
          .evaluate(b=>b.matches(':focus-visible.primary')))
        assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),berth)
      }
      await key('Enter')
      if(mobile){
        await action(99)
        await action(scene===23?108:101)
        if(scene===48)await action(930)
        await centre.waitFor()
      }else{
        await key('b')
        if(scene===23)await tap(215,333)
        else await tap(420,161)
        if(scene===48)await tap(215,333)
      }
      for(const [width,height] of mobile?sizes:[[1280,720]]){
        const id=scene+'-'+width
        const shot=name=>page.screenshot({path:'build/globe-'+id+'-'+name+'.png'})
        await page.setViewportSize({width,height})
        await wait()
        await reset()
        if(mobile){
          await page.locator('#deck').evaluate(el=>{el.scrollTop=0})
          assert.equal(await page.locator('#shell').getAttribute('data-page'),String(scene))
          assert(await centre.evaluate(el=>el.offsetWidth>=44&&el.offsetHeight>=44))
          assert(await canvas.evaluate((el,[x,y])=>{
            const b=el.getBoundingClientRect()
            return document.elementFromPoint(b.left+b.width*x/640,b.top+b.height*y/360)===el
          },[sx,sy]))
        }
        await shot('front')
        const before=await sample()
        const initial=mobile?await read():null
        const unchanged=async()=>{
          if(mobile){
            assert.equal(await page.locator('#shell').getAttribute('data-page'),String(scene))
            assert.equal(await read(),initial,id)
          }
        }
        await press('touchStart',sx,sy)
        await unchanged()
        await press('touchMove',95,124)
        await press('touchEnd')
        await unchanged()
        await shot('drag')
        assert(delta(before,await sample())>.10,'drag '+id)
        await reset()
        await unchanged()
        if(scene!==23)assert(delta(before,await sample())<.005,'reset '+id)
        await press('touchStart',sx,sy)
        if(mobile){
          await press('touchCancel')
          await unchanged()
          await press('touchStart',sx,sy)
          await page.setViewportSize({width:height,height:width})
          await wait()
          await press('touchEnd')
          await unchanged()
          await page.setViewportSize({width,height})
          await wait()
        }else{
          await canvas.evaluate(el=>el.releasePointerCapture(1))
          await press('touchEnd')
        }
        await key('ArrowRight')
        assert(delta(before,await sample())>.10,'arrow '+id)
        await key('r')
        await unchanged()
        if(scene===48){
          await tap(sx,sy)
          if(mobile)assert.match((await read()).replace(/ +/g,' '),/CAPE \/ 210 DV/)
          await tap(156,168)
          await unchanged()
        }
        if(scene===17){
          await tap(sx,sy)
          if(mobile)assert.match(await read(),/TIDAL FLATS/)
          await tap(38,121)
          await unchanged()
        }
        console.log('PASS offline globe '+id)
      }
    }
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
try{await charts(false);await charts(true)}finally{await browser.close()}
