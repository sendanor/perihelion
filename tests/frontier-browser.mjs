// Run node tests/charter.mjs --fixture first to create the unextended save.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const {chromium} = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  const wait = ms=>page.waitForTimeout(ms)
  const key = async k=>{await page.keyboard.press(k);await wait(180)}
  const tap = async (x,y)=>{await page.touchscreen.tap(x*2,y*2);await wait(220)}
  const ready = async ()=>{
    await page.waitForSelector('#status',{state:'hidden',timeout:8500})
    await wait(350)
  }
  const snap = label=>page.screenshot({path:'build/hd-'+label+'.png'})
  const read = ()=>page.evaluate(()=>{
    const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    const words=new Uint32Array(bytes.buffer)
    const start=103+9*words[32]
    return {schema:words[7],year:words[start+1],ore:words[start+22],site:words[start+16]}
  })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await snap('menu')
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  await tap(105,265)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser',{timeout:3500}),tap(275,204)])
  await dialog.setFiles(resolve('build/berth.sav'))
  await wait(550)
  await snap('mill')
  await tap(189,275)
  await snap('charter')
  assert.equal((await read()).schema,4)
  await key('Enter')
  await key('ArrowDown')
  await key('Enter')
  await tap(430,201)
  await tap(365,229)
  await snap('sites')
  assert.deepEqual(await read(),{schema:4,site:1,ore:12,year:0})
  await page.reload()
  await ready()
  await key('Enter')
  await key('b')
  await tap(480,190)
  await snap('research')
  await key('Escape')
  await tap(480,250)
  await key('ArrowDown')
  await key('Enter')
  await snap('wait')
  await tap(540,277)
  await snap('district')
  await key('Escape')
  await tap(460,220)
  await snap('routes')
  await key('Enter')
  assert.deepEqual(await read(),{schema:4,site:1,ore:12,year:2})
  await key('Escape')
  await key('Escape')
  await key('Enter')
  await key('ArrowDown')
  await key('Enter')
  await key('f')
  await wait(1100)
  await snap('cruise')
  await page.setViewportSize({width:844,height:390})
  await snap('phone')
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline v3 to v4, touch mine, reload, year 2 shipping and flight')
} finally { await browser.close() }

