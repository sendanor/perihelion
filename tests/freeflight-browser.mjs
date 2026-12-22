// Create the offline saves with landing.mjs --fixtures and freeflight.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
const errors=[]

async function offline(width,height,isMobile) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:isMobile,isMobile})
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  return page
}

// Inspect only saves written by the game. Use the displayed instruments to fly.
function readShip() {
  const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
  const ship=new DataView(bytes.buffer,bytes.length-4100+2304)
  return {z:ship.getFloat64(16,true),stage:ship.getUint32(120,true),mode:ship.getUint32(132,true),tick:ship.getUint32(124,true),
    fuel:ship.getFloat64(96,true),height:Math.hypot(...[0,8,16].map(i=>ship.getFloat64(i,true)))-10000}
}

async function desktop() {
  const page=await offline(1280,720,false)
  const click=async(x,y)=>{
    const b=await page.locator('canvas').boundingBox()
    await page.mouse.click(b.x+b.width*x/640,b.y+b.height*y/360)
  }
  await page.reload()
  await page.waitForSelector('#status',{state:'hidden'})
  await page.waitForTimeout(300)
  await click(105,276)
  await page.waitForTimeout(250)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),click(285,204)])
  // Resume at 1821 m, already coasting. Begin braking once the import completes.
  await picker.setFiles(resolve('build/hand-coast-coast.sav'))
  const waitStage=stage=>page.waitForFunction(stage=>{
    const raw=atob(localStorage.getItem('sunwake.flight') || '')
    return raw.charCodeAt(raw.length-4100+2304+120)===stage
  },stage,{timeout:15000})
  await waitStage(2)
  await page.keyboard.down('KeyQ')
  assert.equal((await page.evaluate(readShip)).mode,1)
  await page.screenshot({path:'build/freeflight-desktop-brake.png'})
  await waitStage(4)
  await page.keyboard.up('KeyQ')
  const orbit=await page.evaluate(readShip)
  assert.ok(Math.abs(orbit.height-2000)<=100)
  await page.screenshot({path:'build/freeflight-desktop-orbit.png'})
  for(const key of ['Tab','Tab','Enter'])await page.keyboard.press(key)
  await waitStage(0)
  await page.close()
}

async function phone() {
  const page=await offline(320,568,true)
  const input=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
  const point=async(selector,id)=>{
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const action=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const snap=name=>page.screenshot({path:'build/freeflight-'+name+'.png'})
  const restore=async name=>{
    await page.reload()
    await scene(0)
    await action(4)
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),action(9)])
    await picker.setFiles(resolve('build/'+name+'.sav'))
    await scene(49)
  }
  const atLeast=(index,value)=>page.waitForFunction(([index,value])=>
    Number(document.querySelectorAll('.landing-data b')[index]?.textContent)>=value,[index,value])
  const layout=async name=>{
    assert.deepEqual(await page.locator('#deck button,.pad,.landing-data div,.notice').evaluateAll(elements=>
      elements.filter(el=>{
        const r=el.getBoundingClientRect()
        const control=el.matches('button,.pad')
        return r.width && (r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight ||
          (control && (r.width<44 || r.height<44)) || el.scrollWidth>el.clientWidth || el.scrollHeight>el.clientHeight)
      }).map(el=>el.textContent)),[])
    await snap(name)
  }
  const rotate=async(width,height)=>{
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>!document.querySelector('.held'))
    await page.waitForSelector('.thrust')
  }
  const notice=pattern=>page.locator('.notice').filter({hasText:pattern}).waitFor()

  // File imports must replace the preceding flight even if the old
  // tab writes an autosave on reload. Confirm the physical hemisphere.
  for(const [name,stage,label] of [
    ['coast-far0-air',1,/WRONG ZONE/],
    ['cape-far0-contact',5,/RESCUE TUG STANDING BY/],
    ['cape-far-512-contact',3,/PLANETARY CITATION.*1 CR PAID/]
  ]){
    await restore('hand-'+name)
    await notice(label)
    const flight=await page.evaluate(readShip)
    assert.equal(flight.stage,stage)
    assert.ok(flight.z < -9000)
    await layout(name)
    await page.setViewportSize({width:568,height:320})
    await notice(label)
    await layout(name+'-wide')
    await page.setViewportSize({width:320,height:568})
  }
  console.log('PASS far-side warning, water rescue and one dry landing citation')

  // Only Lift should release the gear. Rotate with the stick held,
  // then try Stand Down and arm again from the pad.
  await restore('land-parked')
  await layout('parked')
  await action(998)
  await notice(/HOLD LIFT/)
  const armed=await page.evaluate(readShip)
  assert.equal(armed.stage,2)
  assert.equal(armed.mode,2)
  await layout('small')
  const stick=await point('.pad',1)
  await touch('touchStart',stick)
  await touch('touchMove',{...stick,y:stick.y-40})
  await page.waitForSelector('.pad.held')
  await rotate(568,320)
  await touch('touchCancel')
  await layout('small-wide')
  assert.deepEqual(await page.evaluate(readShip),armed)
  await action(935)
  await page.waitForSelector('[data-action="998"]')
  assert.equal((await page.evaluate(readShip)).stage,3)
  await action(998)
  await notice(/HOLD LIFT/)
  await rotate(390,844)
  const left=await point('.pad',1),right=await point('.thrust',2)
  await touch('touchStart',right)
  await atLeast(0,4)
  await touch('touchStart',right,left)
  await touch('touchMove',right,{...left,y:left.y-48})
  await atLeast(2,1)
  assert.equal(await page.locator('.held').count(),2)
  await layout('two-thumbs')
  await touch('touchCancel')
  assert.equal(await page.locator('.held').count(),0)
  await action(939)
  await scene(2)
  const paused=await page.evaluate(readShip)
  assert.equal(paused.mode,1)
  assert.ok(paused.height>4 && paused.fuel<armed.fuel)
  await page.reload()
  await scene(0)
  assert.deepEqual(await page.evaluate(readShip),paused)
  await action(1)
  await scene(49)
  await notice(/Manual/)
  await action(934)
  await notice(/Auto/)
  await layout('guided')
  await action(934)
  await notice(/Manual/)
  await action(939)
  await scene(2)
  const resumed=await page.evaluate(readShip)
  assert.equal(resumed.mode,1)
  assert.ok(resumed.tick>paused.tick)
  await page.setViewportSize({width:844,height:390})

  // Uninterrupted launch. Steer against the WATT readings on the phone.
  await restore('hand-coast-armed')
  await notice(/HOLD LIFT/)
  const lift=await point('.thrust',1),pad=await point('.pad',2),brake=await point('.brake',3)
  await layout('armed')
  assert.match(await page.locator('.landing-data span').nth(2).textContent(),/TRACK M\/S/)
  await touch('touchStart',lift)
  await atLeast(0,300)
  await touch('touchEnd')
  await touch('touchStart',pad)
  await touch('touchMove',{...pad,y:pad.y-60})
  await notice(/Manual.*STICK UP/)
  await snap('turn')
  await atLeast(2,119.5)
  await touch('touchEnd')
  assert.equal(await page.locator('.held').count(),0)
  assert.equal((await page.evaluate(readShip)).mode,1)
  await snap('coast')
  await atLeast(0,1850)
  await touch('touchStart',brake)
  await page.waitForSelector('.brake.held')
  await snap('brake')
  await page.waitForSelector('[data-action="1181"]',{timeout:14000})
  await touch('touchEnd')
  await notice(/ORBIT HELD\s*\/\s*END SORTIE RETURNS TO PORT/)
  await layout('orbit')
  const orbit=await page.evaluate(readShip)
  assert.equal(orbit.stage,4)
  assert.ok(Math.abs(orbit.height-2000)<=100)
  console.log('Touch orbit',Math.round(orbit.height),'m, fuel',Math.round(orbit.fuel),'m/s')
  await action(1181)
  await scene(17)
  await page.close()
}

try {
  await desktop()
  await phone()
  assert.deepEqual(errors,[])
  console.log('PASS Chrome offline keyboard braking, two thumbs, rotation, cancel, resume, pilot override and manual orbital capture')
} finally { await browser.close() }
