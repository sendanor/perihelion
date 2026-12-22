// Browser callback intervals for the public compositing path, including WATT
// and real HUD text. These are not compositor presentation times.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const {chromium} = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden',timeout:12000})
  const key = async k=>{await page.keyboard.press(k);await page.waitForTimeout(300)}
  await page.waitForTimeout(600)
  for(const k of ['Enter','Enter','Enter','Enter','f']) await key(k)
  assert.equal(await page.locator('canvas').getAttribute('width'),'1280')
  await page.waitForTimeout(10000)
  const timing = await page.evaluate(async ()=>{
    const intervals=[]
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const start=await tick()
    let last=start
    while(last-start<30000){
      const t=await tick()
      intervals.push(t-last)
      last=t
    }
    intervals.sort((a,b)=>a-b)
    return {count:intervals.length,p95:intervals[Math.ceil(intervals.length*.95)-1],max:intervals.at(-1)}
  })
  console.log('HD assisted flight',browser.version(),timing)
  await page.screenshot({path:'build/display.png'})
} finally { await browser.close() }

