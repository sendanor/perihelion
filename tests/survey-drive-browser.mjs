// Stage only a parked save, then drive entirely via touch and resume from
// the game's own storage with the browser offline.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
try{
  for(const [letter,width,height] of [['A',320,568],['B',390,844]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const input=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const save=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const first=readFileSync('build/deck-'+letter+'.sav')
    const flight=excursionOffset(first)+2304
    page.setDefaultTimeout(16000)
    async function resume(expected){
      assert((await page.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.deepEqual(await save(),expected)
      await button(1).tap()
    }
    const point=async el=>{
      await el.waitFor()
      const r=await el.boundingBox()
      assert(r.height>=44&&r.width>=44)
      return {id:1,x:r.x+r.width/2,y:r.y+r.height/2}
    }
    const at=({x,y})=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.dataset.action,[x,y])
    const check=async name=>{
      for(const id of [971,972,973,939]){
        const b=button(id)
        assert.equal(await at(await point(b)),String(id))
        assert(await b.evaluate(el=>{
          const r=el.getBoundingClientRect()
          return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
            el.clientHeight>=el.scrollHeight&&el.clientWidth>=el.scrollWidth-1
        }),'clipped '+id)
      }
      await page.screenshot({path:'build/terrain-'+letter+'-'+name+'.png'})
    }
    const label=pattern=>page.getByText(pattern).first().waitFor()
    const drive=async()=>{
      await touch('touchStart',await point(page.getByRole('button',{name:'Drive',exact:true})))
    }
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),first.toString('base64'))
    await page.context().setOffline(true)
    await resume(first)
    await button(970).tap()
    const brake=await point(button(971))
    const pad=await point(page.locator('.pad'))
    await touch('touchStart',pad)
    await touch('touchMove',{...pad,x:pad.x+40})
    await page.waitForFunction(()=>Number(document.querySelectorAll('.landing-data b')[3]?.textContent)>=76)
    await touch('touchEnd')
    await drive()
    await label(/PAD EDGE/i)
    await touch('touchEnd')
    await button(973).waitFor()
    assert.equal(await at(brake),'971','old Brake centre must never select Explore')
    await check('rim')
    await page.setViewportSize({width:height,height:width})
    await check('wide')
    const explore=await point(button(973))
    await touch('touchStart',explore)
    await touch('touchCancel')
    assert(await button(973).isVisible())
    await button(973).tap()
    await label(/GUIDE TO RETURN/i)
    await drive()
    await page.waitForFunction(()=>Number(document.querySelectorAll('.landing-data b')[2]?.textContent)>=12)
    await touch('touchEnd')
    await button(971).tap()
    await button(939).tap()
    await button(1).waitFor()
    await page.waitForTimeout(300)
    const field=await save()
    assert.equal(field.readUInt32LE(flight+120),7)
    const d=Math.hypot(field.readFloatLE(flight+132),field.readFloatLE(flight+136))
    assert(d>=11.5&&d<=40)
    await resume(field)
    await label(/GUIDE TO RETURN/i)
    await page.screenshot({path:'build/terrain-'+letter+'-resume.png'})
    await button(972).tap()
    await label(/BOARD OR INSPECT/i)
    await button(971).tap()
    await button(970).waitFor()
    assert.equal(await button(1208).innerText(),'AT SITE '+letter)
    await page.waitForTimeout(300)
    const end=await save()
    assert.deepEqual(end.subarray(flight,flight+120),first.subarray(flight,flight+120))
    assert.deepEqual(end.subarray(-1032,-8),first.subarray(-1032,-8))
    assert.deepEqual(errors,[])
    console.log('PASS',letter,'touch, rotation, cancel, offline return from',d,'m')
    await page.close()
  }
}finally{await browser.close()}
