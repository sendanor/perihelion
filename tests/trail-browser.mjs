// Generate the parked coast save with node tests/landing.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>errors.push(e.message))
  const wait=ms=>page.waitForTimeout(ms)
  const snap=name=>page.screenshot({path:'build/trail-phone-'+name+'.png'})
  const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(400)}
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const action=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await wait(250)}
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await scene(0)
  }
  const read=()=>page.evaluate(()=>{
    const raw=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    const v=new DataView(raw.buffer,raw.length-4100+2304)
    return {stage:v.getUint32(120,true),x:v.getFloat32(132,true),y:v.getFloat32(136,true),
      yaw:v.getUint32(140,true),mode:v.getUint32(148,true),goal:v.getInt32(152,true)}
  })
  const checkDeck=async()=>{
    await scene(51)
    assert.deepEqual(await page.locator('#deck button').evaluateAll(buttons=>buttons.filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width && (r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight ||
        r.height<44 || r.width<44 || b.scrollWidth>b.clientWidth)
    }).map(b=>b.textContent)),[])
  }
  const pause=async()=>{
    await action(939)
    await scene(2)
    return read()
  }
  const resume=async()=>{await action(1);await checkDeck()}
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  await action(4)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),action(9)])
  await picker.setFiles(resolve('build/land-parked.sav'))
  await scene(49)
  await action(970)
  await checkDeck()
  const start=await read()
  assert.equal(start.stage,7)
  const input=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
  const point=async(selector,id)=>{
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const pad=await point('.pad',1), drive=await point('.thrust',2)
  await touch('touchStart',pad)
  await touch('touchStart',pad,drive)
  await touch('touchMove',{...pad,x:pad.x+32},drive)
  await wait(450)
  assert.equal(await page.locator('.held').count(),2)
  await snap('drive')
  await touch('touchCancel')
  assert.equal(await page.locator('.held').count(),0)
  const manual=await pause()
  assert.ok(Math.hypot(manual.x-start.x,manual.y-start.y)>0,'drive moved the rover')
  assert.notEqual(manual.yaw,start.yaw,'stick changed direction')
  await resume()

  await size(844,390)
  await checkDeck()
  await action(974)
  await scene(52)
  const b=await page.locator('canvas').boundingBox()
  const x=91,y=77
  await page.touchscreen.tap(b.x+b.width*x/640,b.y+b.height*y/360)
  await wait(250)
  await snap('map')
  await action(975)
  await checkDeck()
  await snap('guided')
  const route=await pause()
  assert.equal(route.mode,1,'guided drive')
  assert.equal(route.goal,Math.floor((311-y)/7)*52+Math.floor((x-19)/7),'chosen waypoint')
  await resume()
  const wheel=await point('.pad',1)
  await touch('touchStart',wheel)
  await touch('touchMove',{...wheel,x:wheel.x-30})
  await wait(300)
  await touch('touchEnd')
  assert.equal(await page.locator('.held').count(),0)
  assert.equal((await pause()).mode,0,'manual override')
  await resume()

  await size(320,568)
  await checkDeck()
  await action(973)
  await snap('crew')
  const crew=await pause()
  assert.equal(crew.stage,7)
  assert.equal(crew.mode,2,'crew accepted the run')
  await page.reload()
  await ready()
  await resume()
  await wait(700)
  await snap('resume')
  const restored=await pause()
  assert.equal(restored.stage,7)
  assert.equal(restored.mode,2,'crew still driving offline')
  assert.equal(restored.goal,crew.goal)
  assert.ok(restored.x!==crew.x || restored.y!==crew.y || restored.yaw!==crew.yaw,
    'crew resumed driving after reload')
  await resume()
  // The driver can leave the two-way journey to the crew. Wait for the
  // one-time receipt, then board, open the editor and return to the rover.
  await page.waitForFunction(()=>/FIELD ANALYSIS COMPLETE/.test(document.querySelector('.notice')?.textContent),
    null,{timeout:100000})
  await snap('filed')
  await action(971)
  await scene(49)
  await action(938)
  await scene(50)
  await action(949)
  await scene(49)
  await action(970)
  await checkDeck()
  const receipt=await page.evaluate(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    return raw.charCodeAt(raw.length-4100+2560+362)
  })
  assert.equal(receipt,2)
  assert.deepEqual(errors,[])
  console.log('PASS Chrome touch driving, waypoint, manual override and offline crew delivery')
} finally { await browser.close() }
