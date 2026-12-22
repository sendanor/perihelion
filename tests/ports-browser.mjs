// Run node tests/veil.mjs --fixture first to create the docked Wisp save.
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
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await snap('menu')
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  await tap(105,265)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser',{timeout:3500}),tap(275,204)])
  await dialog.setFiles(resolve('build/wisp.sav'))
  await wait(550)

  const record=()=>page.evaluate(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    const words=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer,raw.length-4100)
    return [0,2560,2572,2576,2584,3592,2064].map(n=>words.getUint32(n,true))
  })
  assert.deepEqual(await record(),[3,2,3,0,0,0,0])
  const calls=async ()=>{
    await key('b')
    await tap(343,334)
  }
  await snap('night')
  await calls()
  await snap('ports')
  await tap(430,146)
  await snap('relay')
  await tap(425,195)
  await tap(425,203)
  await tap(425,237)
  await snap('claims')
  assert.deepEqual(await record(),[3,2,8,500,1,0,0])
  await page.reload()
  await ready()
  await key('Enter')
  await calls()
  await tap(480,260)
  await snap('lantern')
  await key('Enter')
  assert.deepEqual(await record(),[3,2,8,500,1,1,0])
  await key('Escape')
  await tap(480,94)
  await snap('lumen')
  await tap(472,219)
  for(let i=0;i<7;i++)await tap(464,250)
  await snap('tide')
  assert.deepEqual(await record(),[3,2,8,500,1,1,8])
  await key('Escape')
  await tap(484,205)
  await snap('archive')
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline Wisp rescue, claims, reload, local license and Lumen water trial')
} finally { await browser.close() }
