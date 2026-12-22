// Prepare contact-window.sav with node tests/lock.mjs --fixtures.
// Use the actual keyboard, page storage and game clock. No browser hooks.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
const snap=label=>page.screenshot({path:'build/traffic-'+label+'.png'})
const key=async code=>{
  await page.keyboard.press(code)
  await page.waitForTimeout(140)
}
const save=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
const state=async()=>{
  const bytes=await save()
  assert.equal(bytes.readUInt32LE(28),6)
  return {id:bytes.readUInt32LE(bytes.length-40),tick:bytes.readUInt32LE(0),
    mode:bytes.readUInt32LE(48),vx:bytes.readDoubleLE(80),fuel:bytes.readUInt32LE(100)}
}
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  const canvas=page.locator('#view canvas')
  const box=await canvas.boundingBox()
  const click=(x,y)=>canvas.click({position:{x:x*box.width/640,y:y*box.height/360}})
  await click(105,276)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),click(285,204)])
  await dialog.setFiles(resolve('build/contact-window.sav'))
  await page.waitForFunction(()=>atob(localStorage.getItem('sunwake.flight')||'').charCodeAt(44)===3)
  await key('k')
  const frozen=await save()
  await snap('list')
  await key('Escape')
  await key('n')
  await key('k')
  await key('Enter')
  const locked=await state()
  assert.equal(locked.id,0x40000008)
  assert.equal(locked.mode,0)
  assert.equal(locked.fuel,frozen.readUInt32LE(100))
  await key('f')
  await key('Escape')
  const start=await state()
  assert.equal(start.mode,2)
  await page.reload()
  await ready()
  assert.equal(await page.evaluate(()=>navigator.onLine),false)
  assert.deepEqual(await state(),start)
  await key('Enter')
  await key('t')
  await snap('following')
  const intervals=await page.evaluate(()=>new Promise(resolve=>{
    const samples=[]
    let last
    function sample(now){
      if(last)samples.push(now-last)
      last=now
      if(samples.length===240)resolve(samples.sort((a,b)=>a-b))
      else requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  }))
  console.log('Chrome frame intervals in ms, median and p95',intervals[119],intervals[227])
  // Flight saves every 300 simulation ticks. Wait for steady speed at
  // the planned standoff before issuing the independent Match command.
  await page.waitForFunction(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    const v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    if(v.getFloat64(80,true)!==75)return false
    const x=-5900+1.25*((v.getUint32(0,true)+4980)%13920)
    return Math.abs(x-v.getFloat64(64,true)-300)<1 && Math.abs(v.getFloat64(148,true)+360)<1
  },null,{timeout:270000})
  await snap('formation')
  const matched=await state()
  await key('m')
  await page.waitForTimeout(2200)
  await key('Escape')
  const coast=await state()
  assert.ok(coast.tick>matched.tick)
  assert.equal(coast.mode,1)
  assert.equal(coast.id,locked.id)
  assert.equal(coast.vx,75)
  assert.equal(coast.fuel,matched.fuel)
  assert.deepEqual(errors,[])
  console.log('PASS offline K, Escape, N → K, passive selection, pursuit across reload and inertial match',coast)
}finally{await browser.close()}
