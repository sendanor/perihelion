// Exercise the offline desktop shipyard after tests/shipyard.mjs --fixtures.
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
  const snap=name=>canvas.screenshot({path:'build/yard-desktop-'+name+'.png'})
  await click(105,276)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),click(285,204)])
  await picker.setFiles(resolve('build/ship-armed.sav'))
  await wait(600)
  const expect=async(offset,value)=>page.waitForFunction(([offset,value])=>{
    const encoded=localStorage.getItem('sunwake.flight')
    if(!encoded)return false
    const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    return new DataView(raw.buffer).getUint32(raw.length-4100+3584+offset,true)===value
  },[offset,value],{timeout:30000})
  await page.keyboard.press('KeyB')
  await wait(350)
  await click(354,333)
  await click(314,332)
  const design=await snap('design')
  await page.mouse.move(b.x+b.width*.2,b.y+b.height*.4)
  await page.mouse.down()
  await page.mouse.move(b.x+b.width*.39,b.y+b.height*.4,{steps:10})
  await page.mouse.up()
  await wait(350)
  assert.ok(!(await snap('drag')).equals(design))
  await click(403,337)
  await click(158,240)
  await snap('police')
  await expect(36,1)
  await click(160,207)
  await expect(64,1)
  await page.keyboard.press('KeyF')
  await expect(72,0)
  await page.keyboard.press('KeyF')
  await expect(72,1)
  await page.keyboard.down('Space')
  await wait(800)
  await snap('patrol')
  await expect(64,2)
  await page.keyboard.up('Space')
  await click(308,320)
  await expect(12,1)
  await expect(64,0)
  assert.deepEqual(errors,[])
  console.log('PASS offline desktop yard, enlistment, manual and assisted aim, keyboard fire and payout')
} finally { await browser.close() }
