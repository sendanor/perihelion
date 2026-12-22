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
  await tap(223,333)
  await snap('far-gate')
  await tap(201,333)
  await snap('lume')
  const record=()=>page.evaluate(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    const words=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    return [words.getUint32(28,true),...[0,8,12,256,276,512].map(n=>words.getUint32(raw.length-4100+n,true))]
  })
  assert.deepEqual(await record(),[6,0,0,0,0,0,0])
  const p95=await page.evaluate(async ()=>{
    const times=[]
    let previous
    for(let i=0;i<121;i++){
      const now=await new Promise(r=>requestAnimationFrame(r))
      if(i)times.push(now-previous)
      previous=now
    }
    return times.sort((a,b)=>a-b)[113]
  })
  await tap(464,132)
  await snap('library')
  await tap(425,252)
  assert.equal((await record())[4],0)
  await tap(425,223)
  await tap(425,144)
  await snap('songs')
  await key('Escape')
  await tap(464,69)
  await tap(439,268)
  await snap('probe')
  await tap(439,243)
  await tap(439,268)
  await snap('seam')
  await key('Escape')
  await tap(464,197)
  await snap('voices')
  await tap(431,277)
  await key('Escape')
  await tap(463,255)
  await snap('garden')
  const before=await record()
  assert.equal(before[3],1)
  assert.deepEqual(before.slice(4,6),[60,60])
  assert.ok(before[6])
  await page.reload()
  await ready()
  await key('Enter')
  await key('b')
  await tap(226,333)
  await tap(201,333)
  await tap(461,67)
  assert.deepEqual(await record(),before)
  await key('Escape')
  await tap(310,333)
  await snap('lume-chart')
  await tap(335,115)
  await tap(370,188)
  await wait(4500)
  await key('f')
  await wait(650)
  await snap('lume-flight')
  await page.waitForFunction(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    return new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer,raw.length-8196).getUint32(0,true)===2600
  },null,{timeout:8500})
  assert.deepEqual(await record(),before)
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline v6, 65 MB rejected, 60 MB delivered, probe and radio restored. Lume callback p95',p95)
} finally { await browser.close() }
