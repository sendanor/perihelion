// Generate campaign checkpoints with node tests/landing.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
try {
  for(const mobile of [false,true]){
    const viewport=mobile?{width:390,height:844}:{width:1280,height:720}
    const page=await browser.newPage({viewport,hasTouch:true,isMobile:mobile})
    page.setDefaultTimeout(18000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const wait=ms=>page.waitForTimeout(ms)
    const snap=name=>page.screenshot({path:'build/landing-'+(mobile?'phone-':'')+name+'.png'})
    const click=async(x,y)=>{
      const b=await page.locator('canvas').boundingBox()
      await page.touchscreen.tap(b.x+b.width*x/640,b.y+b.height*y/360)
      await wait(230)
    }
    const action=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await wait(250)}
    const ready=async()=>{
      await page.waitForSelector('#status',{state:'hidden'})
      await wait(400)
    }
    const read=offset=>page.evaluate(offset=>{
      const raw=atob(localStorage.getItem('sunwake.flight'))
      return raw.charCodeAt(raw.length-4100+offset)
    },offset)
    const stage=()=>read(2304+120)
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    const restore=async name=>{
      await page.reload()
      await ready()
      if (mobile)await action(4)
      else await click(105,276)
      const [picker]=await Promise.all([page.waitForEvent('filechooser'),mobile?action(9):click(285,204)])
      await picker.setFiles(resolve('build/land-'+name+'.sav'))
      await wait(550)
      await snap(name)
      assert.deepEqual(errors,[])
    }
    if (!mobile) {
      await restore('berth')
      await page.keyboard.press('b')
      await wait(200)
      await click(420,161)
      await snap('survey')
      await click(215,333)
      await snap('brief')
      await click(70,333)
      await snap('orbit')
      assert.equal(await stage(),1)
      await page.keyboard.down('KeyD')
      await wait(180)
      await page.keyboard.up('KeyD')
      await page.keyboard.press('Escape')
      await wait(240)
      assert.equal(await read(2304+112),0)
      for (const name of ['air','flare','draft','built','climb','revisit','drive','guided','dock','yard','route'])await restore(name)
      await restore('plan')
      await click(510,162)
      await wait(250)
      await page.reload()
      await ready()
      await page.keyboard.press('Enter')
      await wait(500)
      await snap('resumed')
      assert.equal(await stage(),6)
    } else {
      await restore('air')
      const input=await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
      const point=async(selector,id)=>{
        const b=await page.locator(selector).boundingBox()
        return {id,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      const pad=await point('.pad',1), lift=await point('.thrust',2)
      await touch('touchStart',pad)
      await touch('touchStart',pad,lift)
      await touch('touchMove',{...pad,x:pad.x+32},lift)
      await wait(300)
      await touch('touchCancel')
      assert.equal(await page.locator('.held').count(),0)
      await wait(300)
      assert.match(await page.locator('.notice').textContent(),/MANUAL/i)
      await action(934)
      await page.setViewportSize({width:844,height:390})
      await wait(380)
      await snap('wide')
      await restore('flare')
      await action(938)
      await action(950)
      await action(958)
      await click(215,190)
      await action(950)
      await snap('edited')
      await action(957)
      await page.waitForFunction(()=>/BUILT\s+2\s+OF\s+2/.test(document.querySelector('.brief')?.textContent))
      await action(958)
      await page.setViewportSize({width:320,height:568})
      await wait(400)
      await snap('small')
      assert.equal(await read(2560+295),2,'pad and corridor finished on Coast')
      await action(949)
      await action(936)
      assert.equal(await stage(),2)
      await action(939)
      await page.reload()
      await ready()
      await action(1)
      await wait(300)
      await snap('small-climb')
      assert.equal(await stage(),2)
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('PASS Chrome desktop entry, landing controls, touch build, rotation and offline ascent resume')
} finally { await browser.close() }
