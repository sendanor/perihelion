// Real browser clock, player inputs and normal saves only. Fly all four legs.
import { createRequire } from 'node:module'
import { watchFrame, frameText } from './hd-frame.mjs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  const ready = async () => {
    await page.waitForSelector('#status',{state:'hidden',timeout:8000})
    await page.waitForTimeout(300)
  }
  const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(260) }
  const enter = async (i=0) => {
    while(i-->0) await key('ArrowDown')
    await key('Enter')
  }
  const snap = label => page.screenshot({path:'build/expedition-'+label+'.png'})
  const read = () => page.evaluate(() => {
    const data = new Uint32Array(Uint8Array.from(atob(localStorage.getItem('sunwake.flight')), c=>c.charCodeAt(0)).buffer)
    const p = 46 + data[32]*9
    return {phase:data[10],port:data[11],pulse:data[29],origin:data[p+1],sector:data[p],
      proof:data[p+2],probe:data[p+5],lab:data[p+9],years:data[p+10],ending:data[p+12]}
  })
  const wait = async (field,value,limit=80000) => {
    const end = Date.now()+limit
    while ((await read())[field] !== value) {
      if(Date.now()>end) {await snap('failure');assert.fail(field+' expected '+value+' '+JSON.stringify(await read()))}
      await page.waitForTimeout(180)
    }
    await page.waitForTimeout(220)
  }
  // A journal choice opens a preview. Cancel is selected until the pilot
  // deliberately moves down to the separate undock action.
  const depart = async (label,port) => {
    await watchFrame(page)
    await enter()
    const preview = await frameText(page)
    assert.ok(preview.includes('CANCEL') && preview.includes(label),preview)
    assert.equal((await read()).port,port)
    await enter(1)
    assert.equal((await read()).port,port+1)
  }
  const fly = async (dest,leg) => {
    await key('f')
    await key('t')
    if(leg==='mill') { await wait('pulse',1); await key('t') }
    if(leg==='science') {
      await wait('probe',3)
      await snap('received')
      await page.reload()
      await ready()
      await enter()
      await key('t')
    }
    await wait('port',dest)
    console.log(leg,await read())
    await snap(leg)
  }
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  if (process.argv.includes('--resume')) {
    await page.touchscreen.tap(210,530)
    await page.waitForTimeout(300)
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'),page.touchscreen.tap(550,408)])
    await chooser.setFiles(resolve('build/echo.sav'))
    await page.waitForTimeout(500)
    await wait('sector',1,4000)
    await wait('port',0,4000)
  } else {
    await enter()
    await enter(1)
    await wait('origin',1,2000)
    await enter()
    await enter()
    await fly(2,'mill')
    await enter()
    await wait('phase',4,7000)
    await enter()
    await depart('UNDOCK TO ECHO',2)
    await fly(0,'relay')
    const [file] = await Promise.all([page.waitForEvent('download'),page.mouse.click(490,678)])
    await file.saveAs('build/echo.sav')
  }
  if (process.argv.includes('--outbound')) {
    console.log('PASS offline delivery, investigation and export at Echo')
  } else {
    await enter()
    await enter()
    const tune = async x => {
      await page.mouse.click(2*(96+14*x),280)
      await page.waitForTimeout(240)
      await enter()
    }
    await tune(21)
    await wait('proof',1,2000)
    await enter(1)
    await enter()
    await enter()
    await snap('researcher')
    await enter()
    await enter()
    await fly(2,'science')
    await enter()
    await enter(1)
    await wait('lab',2,2000)
    await enter()
    await page.waitForTimeout(3100)
    await snap('jump')
    await wait('years',12,13000)
    await enter()
    await depart('UNDOCK TO MERIDIAN',0)
    await fly(2,'lyra')
    await enter()
    await enter()
    await tune(26)
    await enter()
    await wait('ending',3,3000)
    await snap('pathfinder')
    await enter()
    await wait('years',24,15000)
    await key('j')
    await snap('history')
    assert.deepEqual(errors,[])
    console.log('PASS offline expedition, spectrum, Lark, reload, Lyra and homecoming',browser.version())
  }
} finally { await browser.close() }
