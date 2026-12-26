// Run camp.mjs --fixtures, then serve dist. Only the initial parked file
// is staged. Both the delay and the navigation choices use real controls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave} from './game-io.mjs'
import {stage,tick} from './lander-state.mjs'
import {excursionOffset} from './save-envelope.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const start=readFileSync('build/camp-port.sav')
const storage='sunwake.flight'
async function check(phone){
  const page=await browser.newPage({viewport:phone?{width:320,height:568}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(10000)
  const wait=()=>page.waitForTimeout(240)
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await wait()
  }
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const canvas=page.locator('#view canvas')
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const read=async()=>Buffer.from(await page.evaluate(k=>localStorage.getItem(k),storage),'base64')
  const tap=async(id,x,y)=>{
    if(phone)await button(id).tap()
    else {
      const r=await canvas.boundingBox()
      await page.mouse.click(r.x+x*r.width/640,r.y+y*r.height/360)
    }
    await wait()
  }
  const report=async()=>phone?await page.locator('#deck .brief').innerText():await canvas.getAttribute('aria-description')
  const delay=async()=>{
    if(phone)await tap(1182)
    else await key('t')
  }
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.evaluate(([k,b])=>localStorage.setItem(k,b),[storage,start.toString('base64')])
  assert((await page.reload()).fromServiceWorker())
  await ready()
  assert.deepEqual(await read(),start)
  if(phone){
    for(const id of [1,99,101,930,1200])await tap(id)
  }else{
    await key('Enter')
    await key('b')
    await tap(101,420,161)
    await tap(930,215,333)
    await key('m')
  }
  await tap(1206,390,213)
  const initial=await read()
  assert.match(await report(),/PAD A[\s\S]*AT CONTACT\s+CLEAR\s+0\s+M\/S/)
  if(phone){
    const cdp=await page.context().newCDPSession(page)
    const b=await button(1201).boundingBox()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
    await key('t')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await wait()
    assert.equal(await button(1182).innerText(),'DELAY 10 MIN')
    await delay()
  }else {
    await delay()
    await delay()
  }
  await delay()
  await tap(1207,530,213)
  assert.deepEqual(await read(),initial)
  const forecast=/AT CONTACT\s+SNOW\s+(\d+)\s+M\/S/
  const wind=Number((await report()).match(forecast)[1])
  for(const [width,height] of phone?[[320,568],[568,320],[390,844],[844,390]]:[[1280,720]]){
    await page.setViewportSize({width,height})
    await wait()
    const text=await report()
    assert.match(text,/PAD B/)
    assert.equal(Number(text.match(forecast)[1]),wind)
    await page.screenshot({path:'build/pin-weather-'+width+'.png'})
    if(phone){
      assert.equal(await button(1182).innerText(),'DELAY 30 MIN')
      assert.equal(await page.locator('#deck .choices button').count(),9)
      const blocked=await page.locator('#deck .choices button').evaluateAll(list=>list.filter(el=>{
        const r=el.getBoundingClientRect()
        return r.height<44||r.width<44||r.left<0||r.right>innerWidth+.01||r.top<0||r.bottom>innerHeight+.01||
          !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||el.scrollWidth>el.clientWidth
      }).map(el=>el.innerText))
      assert.deepEqual(blocked,[],'clipped controls at '+width)
      assert(await page.locator('#deck .brief').evaluate((el,pattern)=>{
        const m=new RegExp(pattern).exec(el.textContent),range=document.createRange()
        range.setStart(el.firstChild,m.index)
        range.setEnd(el.firstChild,m.index+m[0].length)
        const a=range.getBoundingClientRect(),b=el.getBoundingClientRect()
        return a.top>=b.top&&a.bottom<=b.bottom&&a.left>=b.left&&a.right<=b.right
      },forecast.source),'weather scroll at '+width)
    }else assert.match(text,/DELAY 30 MIN T/)
    console.log('PASS',width,'offline contact forecast and delay')
  }
  await tap(1201,387,287)
  const active=await read()
  const p=excursionOffset(active)+2304
  assert.equal(active.readUInt32LE(p+120),1)
  assert.equal(active.readUInt32LE(p+180),(start.readUInt32LE(p+180)+108000)%144000)
  assert.deepEqual(active.subarray(p+48,p+72),start.subarray(p+232,p+256))
  // Time spent at berth depends on the device. Fly the actual browser
  // launch file at 1x for an exact comparison at the instant of contact.
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,active)
  for(let i=0;i<23000&&stage(g)===1;i++)g.update(0)
  assert.equal(stage(g),3)
  assert.equal(tick(g),22145)
  assert.equal(g.wx_kind(),2)
  assert.equal(Math.round(g.wx_ground()),wind)
  assert((await page.reload()).fromServiceWorker())
  await ready()
  if(phone)await tap(1)
  else await key('Enter')
  assert.equal((await read()).readUInt32LE(p+180),active.readUInt32LE(p+180))
  if(phone&&process.argv.includes('--fly')){
    const until=(stage,auto)=>page.waitForFunction(([p,stage,auto])=>{
      const v=new DataView(Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0)).buffer,p)
      return v.getUint32(120,true)===stage && v.getUint32(112,true)===auto && v.getUint32(124,true)>=90
    },[p,stage,auto],{timeout:180000})
    await until(1,0)
    for(let i=0;i<3;i++){await page.locator('.landing-time').tap();await wait()}
    await until(1,1)
    for(let i=0;i<2;i++){await page.locator('.landing-time').tap();await wait()}
    await until(3,1)
    assert.equal((await read()).readUInt32LE(p+124),22145)
    assert.equal(await button(1208).innerText(),'AT SITE B')
    await page.screenshot({path:'build/pin-weather-contact.png'})
    console.log('PASS delayed flight, Pad B at tick 22145')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  await check(false)
  await check(true)
}finally{await browser.close()}
