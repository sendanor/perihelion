// Continue the coast fixture in the desktop canvas using only real keys.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  page.setDefaultTimeout(30000)
  const bytes=readFileSync('build/thorn-0.sav')
  const address=excursionOffset(bytes)+4056
  const keys=async(...codes)=>{
    for(const code of codes){
      await page.keyboard.press(code)
      await page.waitForTimeout(240)
    }
  }
  const expectLine=async(x,z,mode)=>page.waitForFunction(([address,expected])=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    return (raw.charCodeAt(address)+(raw.charCodeAt(address+1)<<8)+(raw.charCodeAt(address+2)<<16))===expected
  },[address,x+(z<<8)+(mode<<17)])
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.locator('#status').waitFor({state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes.toString('base64'))
  await page.context().setOffline(true)
  assert((await page.reload()).fromServiceWorker())
  await page.locator('#status').waitFor({state:'hidden'})
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes.toString('base64'))
  await keys('Enter','Enter','Tab','Enter','Enter')
  await expectLine(0,0,0)
  await keys('Tab','Enter')
  await expectLine(0,0,1)
  await keys('Enter','Enter')
  await expectLine(60,0,1)
  await keys('Tab','Enter')
  await expectLine(120,0,1)
  await keys('Tab','Tab','Enter')
  await expectLine(120,480,1)
  await page.screenshot({path:'build/thorn-inside-640.png'})
  await keys('Enter','Enter')
  await expectLine(0,0,0)
  console.log('PASS 640 x 360 keyboard, explicit tether, entry, retraction')
}finally{await browser.close()}
