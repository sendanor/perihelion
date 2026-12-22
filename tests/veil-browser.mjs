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
  await tap(220,334)
  await snap('veil')
  const waitFor = async (position,value,timeout=14000) => page.waitForFunction(([position,value])=>{
    const raw = atob(localStorage.getItem('sunwake.flight'))
    const v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    if(v.getUint32(28,true)!==5) return false
    return v.getUint32(position<0? -position : raw.length-4100+position,true)===value
  },[position,value],{timeout})
  await waitFor(8,1)
  await tap(489,58)
  await snap('wisp')
  await tap(419,58)
  await snap('tern')
  await tap(348,58)
  await tap(330,285)
  await snap('crew')
  await key('Escape')
  await tap(104,286)
  await snap('observations')
  await key('Enter')
  await waitFor(512,35)
  await key('Escape')
  await tap(354,115)
  await tap(370,188)
  await wait(1400)
  await snap('ferry')
  await page.reload()
  await ready()
  await key('Enter')
  await waitFor(0,1)
  await key('f')
  await key('t')
  await wait(1900)
  await snap('pell')
  await waitFor(528,1,65000)
  await snap('pell-near')
  await waitFor(-44,2,90000)
  await snap('pell-berth')
  await key('Enter')
  await tap(519,286)
  await snap('contact')
  await key('Enter')
  await waitFor(1536,2)
  await key('Escape')
  await tap(434,202)
  await waitFor(0,0)
  await waitFor(28,1)
  assert.equal((await read()).year,2)
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline v3 to v5, mid-jump reload, survey flight, first contact, return')
} finally { await browser.close() }

