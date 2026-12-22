// After tests/register.mjs --fixtures, exercise desktop ledger and cancel a sale.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const wait=ms=>page.waitForTimeout(ms)
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  const canvas=page.locator('canvas').first()
  const b=await canvas.boundingBox()
  const click=async(x,y)=>{
    await canvas.click({position:{x:b.width*x/640,y:b.height*y/360}})
    await wait(350)
  }
  const snap=name=>canvas.screenshot({path:'build/registry-desktop-'+name+'.png'})
  await click(105,276)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),click(285,204)])
  await picker.setFiles(resolve('build/register-yard.sav'))
  await wait(600)
  const expect=async(offset,value)=>page.waitForFunction(([offset,value])=>{
    const encoded=localStorage.getItem('sunwake.flight')
    if(!encoded)return false
    const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    return new DataView(raw.buffer).getUint32(raw.length-4100+3780+offset,true)===value
  },[offset,value],{timeout:30000})
  await page.keyboard.press('KeyB')
  await wait(350)
  await click(354,333)
  await click(314,332)
  await click(234,336)
  await snap('plans')
  await click(324,336)
  await expect(4,1)
  await click(229,336)
  await expect(0,1)
  await snap('moored')
  await click(375,336)
  await page.keyboard.press('Escape')
  await wait(300)
  await click(380,336)
  await snap('offer')
  await click(445,336)
  await expect(4,2)
  await snap('sold')
  await click(330,336)
  await expect(4,1)
  await click(225,336)
  await expect(0,0)
  await click(88,336)
  await snap('back')
  await expect(72,2)
  assert.deepEqual(errors,[])
  console.log('PASS desktop registration, Escape cancels sale, repurchase and ship change')
} finally { await browser.close() }
