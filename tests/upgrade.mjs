// A real export from build 285d02b21a068b9d, generated at tick 2300 by
// init(1), command(1), command(1), command(2), 2300 step(0), command(5), save().
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const legacy = readFileSync(new URL('fixtures/flight-v2.sav',import.meta.url))
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/')
  await page.waitForSelector('#status',{state:'hidden',timeout:8000})
  const canvas = page.locator('canvas').first()
  const bounds = await canvas.boundingBox()
  const click = (x,y) => canvas.click({position:{x:bounds.width*x/640,y:bounds.height*y/360}})
  await click(105,276)
  await page.waitForTimeout(500)
  await page.screenshot({path:'build/up-set.png'})
  await page.waitForTimeout(300)
  const [dialog] = await Promise.all([page.waitForEvent('filechooser'),click(285,204)])
  await dialog.setFiles({name:'flight.sav',mimeType:'application/octet-stream',buffer:legacy})
  await page.waitForFunction(()=>localStorage.getItem('sunwake.flight'),null,{timeout:4000})
  const save = Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  assert.equal(save.readUInt32LE(28),3)
  assert.equal(save.readUInt32LE(52),5)
  assert.equal(save.readUInt32LE(116),3)
  assert.deepEqual(save.subarray(176,legacy.length-4),legacy.subarray(176,legacy.length-4))
  console.log('PASS original v2 flight imported and preserved cargo, signal and full event prefix')
} finally { await browser.close() }
