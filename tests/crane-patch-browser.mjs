// Start with both real homeward ignition saves from orbit-crane.mjs --fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,founder){
  const touch=width!==640
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(7500)
  const button=id=>p.locator('#deck [data-action="'+id+'"]')
  const key=async name=>{await p.keyboard.press(name);await p.waitForTimeout(120)}
  const data=readFileSync('build/crane-patch-'+founder+'.sav','base64')
  const file=async()=>Buffer.from(await p.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  const shot=part=>p.screenshot({path:'build/patch-'+width+'-'+part+'.png'})
  const canvas=p.locator('#view canvas')
  const cdp=await p.context().newCDPSession(p)
  async function read(label){
    const target=touch?p.locator('#deck'):canvas
    await p.waitForFunction(({touch,label})=>{
      const text=touch?document.querySelector('#deck').innerText:document.querySelector('#view canvas').getAttribute('aria-description')
      return text?.toUpperCase().includes(label.toUpperCase())
    },{touch,label})
    if(touch){
      assert(await p.locator('.brief').evaluate(e=>e.scrollHeight<=e.clientHeight+1))
      return (await target.innerText()).toUpperCase().replace(/\s+/g,' ')
    }
    const {nodes}=await cdp.send('Accessibility.getFullAXTree')
    const text=nodes.find(n=>n.role?.value==='Canvas').description.value.replace(/\s+/g,' ')
    assert(text.includes(label))
    return text
  }
  async function tap(id){
    const b=button(id)
    await b.waitFor()
    const {x,y,width:w,height:h}=await b.boundingBox()
    assert(w>=44&&h>=44&&y>=0&&y+h<=p.viewportSize().height)
    await b.tap()
    return [x+w/2,y+h/2]
  }
  async function resume(){
    assert((await p.reload()).fromServiceWorker())
    await p.locator('#status').waitFor({state:'hidden'})
    assert.equal((await file()).toString('base64'),data)
    if(touch)await tap(1)
    else await key('Enter')
    await read('PATCH HULL?')
  }
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await p.locator('#status').waitFor({state:'hidden'})
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await p.evaluate(d=>localStorage.setItem('sunwake.flight',d),data)
  await p.context().setOffline(true)
  await resume()
  if(touch){
    const at=await tap(1235)
    await read('REFILL AIR')
    await p.touchscreen.tap(...at)
    await read('PATCH HULL?')
    assert.equal((await file()).toString('base64'),data)
    await p.waitForTimeout(380)
    await tap(1235)
    await read('REFILL AIR')
    await p.setViewportSize({width:height,height:width})
    await p.waitForTimeout(250)
    await read('COST 2 ORE')
    const cancel=await tap(1237)
    await p.waitForTimeout(200)
    await p.touchscreen.tap(...cancel)
    await p.waitForTimeout(180)
    await read('PATCH HULL?')
    await tap(1235)
    await read('REFILL AIR')
    await resume()
    await tap(1235)
  }else{
    await key('Tab')
    for(let i=0;i<5&&!(await read('PATCH HULL?')).includes('Selected PATCH HULL?');i++)await key('Tab')
    await read('Selected PATCH HULL?')
    await key('Enter')
  }
  const offer=await read('REFILL AIR')
  assert.match(offer,/COST 2 ORE.*SHIP ORE 4 ORE LEFT 2 BURN FUEL (31|67)/)
  await shot('offer')
  if(touch){
    const confirm=await tap(1236)
    await p.waitForTimeout(200)
    await p.touchscreen.tap(...confirm)
    await p.waitForTimeout(180)
    assert.equal(await button(1160).count(),1)
    await tap(1160)
    await button(1161).waitFor()
  }
  else{
    await key('Tab')
    for(let i=0;i<4&&!(await read('REFILL AIR')).includes('Selected PATCH + BURN');i++)await key('Tab')
    await read('Selected PATCH + BURN')
    await key('Enter')
  }
  await p.waitForFunction(()=>{
    const b=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    return b[28]===6
  })
  const out=await file(),off=excursionOffset(out)
  assert.equal(out.readUInt32LE(off+3592),0)
  assert.equal(out.readUInt32LE(off+3968),4)
  assert.equal(out.readUInt32LE(off-4096-580+24),2)
  assert.equal(Buffer.from(data,'base64').readUInt32LE(100)-out.readUInt32LE(100),founder?67:31)
  await p.close()
  console.log('PASS offline patch',width,height,founder)
}
try{
  for(const [w,h,founder] of [[640,360,0],[320,568,0],[568,320,1],[390,844,1],[844,390,0]])await run(w,h,founder)
}finally{await browser.close()}
