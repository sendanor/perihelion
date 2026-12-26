// Run landing.mjs --fixtures before serving dist on a fresh origin.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(16000)
  const raw=readFileSync('build/land-brake-unload.sav','base64')
  const primary=page.locator('#deck [data-action="971"]')
  const label=name=>page.waitForFunction(name=>document.querySelector('#deck [data-action="971"]')?.textContent.trim().toLowerCase()===name,name)
  const scene=()=>page.locator('#shell').getAttribute('data-page')
  const credits=()=>page.locator('.landing-data b').last().innerText().then(Number)
  // A parked rover still advances the local world clock. Compare the
  // saved lander, driving and crystal records, not unrelated elapsed time.
  const record=async()=>{
    const bytes=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const ship=excursionOffset(bytes)+2304
    return {stage:bytes.readUInt32LE(ship+120),core:bytes[ship+256+362],
      driving:bytes.subarray(ship+132,ship+160).toString('hex')}
  }
  try {
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(raw=>localStorage.setItem('sunwake.flight',raw),raw)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    await page.locator('#deck [data-action="1"]').tap()
    await label('unload')
    const balance=await credits()
    const {x,y,width:w,height:h}=await primary.boundingBox()
    const point=[x+w/2,y+h/2]
    assert(w>=44 && h>=44 && y>=0 && y+h<=height)
    const input=await page.context().newCDPSession(page)
    const finger={id:1,x:point[0],y:point[1]}
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]})
    await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    await page.waitForTimeout(200)
    assert.equal(await credits(),balance,'cancel before Unload must not transfer ore')
    await label('unload')
    await page.touchscreen.tap(...point)
    await label('board')
    const board=await primary.boundingBox()
    await page.waitForFunction(balance=>Number([...document.querySelectorAll('.landing-data b')].at(-1)?.textContent)===balance+1,balance)
    const unloaded=await record()
    assert.equal(unloaded.stage,7)
    assert.equal(unloaded.core,2)
    assert.equal(await credits(),balance+1)
    // Keep an entire rapid burst on the retired label, not just the
    // first pair. The cargo and driving records remain unchanged.
    for(let i=0;i<3;i++){
      await page.touchscreen.tap(...point)
      await page.waitForTimeout(180)
      assert.equal(await scene(),'51','repeating Unload must not board the ship')
      assert.deepEqual(await record(),unloaded)
      assert.equal(await credits(),balance+1)
    }
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]})
    await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    await page.waitForTimeout(400)
    assert.deepEqual(await record(),unloaded)
    assert.equal(await credits(),balance+1)
    await input.detach()
    await label('board')
    await primary.tap()
    await page.waitForFunction(()=>document.querySelector('#shell').dataset.page==='49')
    const boarded=await record()
    assert.equal(boarded.stage,3,'a deliberate Board after the burst remains usable')
    assert.equal(boarded.core,2)
    assert.deepEqual(errors,[])
    console.log('PASS Unload, repeated touch, cancel and deliberate Board',width,height,{x,y,w,h},board)
  } finally {await page.close()}
}
try{
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]])await run(width,height)
}finally{await browser.close()}
