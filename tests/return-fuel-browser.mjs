// Serve dist on GAME_URL after generating the return-hold and return-pad fixtures.
// Use --pin after tests/waypoint.mjs --fixtures for the second far-side descent.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'

async function verify(kind,site,[width,height]){
  const mobile=width!==640
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(12000)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const save=readFileSync('build/return-'+kind+'-'+site+'.sav','base64')
  await page.goto(url)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  // Seed the offline title once. The second reload must use ordinary persistence.
  await page.addInitScript(bytes=>{
    if(!sessionStorage.returnSeeded){
      localStorage.setItem('sunwake.flight',bytes)
      sessionStorage.returnSeeded='1'
    }
  },save)
  const ax=mobile?null:await page.context().newCDPSession(page)
  const press=async(id,x,y)=>{
    if(mobile)await button(id).tap()
    else if(id===1)await page.keyboard.press('Enter')
    else await page.mouse.click(x,y)
    await page.waitForTimeout(300)
  }
  for(let pass=0;pass<2;pass++){
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    if(mobile)await button(1).waitFor()
    await page.waitForTimeout(350)
    assert.equal(await stored(),save)
    if(pass===0)continue
    await press(1)
    if(kind==='hold'){
      await press(937,90,337)
      await press(930,470,292)
    }
    const check=async()=>{
      const text=mobile?await page.locator('#deck').innerText():
        (await ax.send('Accessibility.getFullAXTree')).nodes.find(n=>n.role.value==='Canvas')?.description?.value
      if(!site)await page.screenshot({path:'build/return-'+kind+'-'+page.viewportSize().width+'.png'})
      assert(text,'Missing report')
      const report=text.replace(/\s+/g,' ').toUpperCase()
      assert.equal(report.match(/AUTO LIFT\s*\/\s*NOT ENOUGH FUEL/g)?.length,kind==='hold'?2:1,report)
      if(kind==='hold')assert.equal(report.match(/LAND OK/g)?.length,2,report)
      else if(mobile){
        assert(await button(998).isVisible())
        assert(await page.locator('#deck .tower-alert').isVisible())
      }
    }
    await check()
    if(mobile){
      await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(350)
      await check()
    }
    if(kind!=='hold'){
      await press(998,360,337)
      await page.keyboard.press('Escape')
      const at=excursionOffset(Buffer.from(save,'base64'))+2304
      await page.waitForFunction(offset=>atob(localStorage.getItem('sunwake.flight')).charCodeAt(offset+120)===2,at)
      const raw=Buffer.from(await stored(),'base64')
      const land=excursionOffset(raw)+2304
      assert.equal(raw.readUInt32LE(land+120),2,'Ascent')
      assert.equal(raw.readUInt32LE(land+132),2,'Gear locked')
    }
    console.log('PASS',kind,site,width,height)
  }
  await page.close()
}
try{
  const pin=process.argv.includes('--pin')
  for(const site of pin?[0]:[0,1])for(const kind of pin?['pin']:['hold','pad']){
    for(const size of [[640,360],[320,568],[390,844]])await verify(kind,site,size)
  }
}finally{await browser.close()}
