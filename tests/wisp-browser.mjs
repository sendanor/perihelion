// Run tests/veil.mjs --wisp, tests/customs.mjs --fixtures and tests/wisp.mjs --fixtures first.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,north,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const persisted=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const shot=id=>page.screenshot({path:'build/wisp-'+width+'-'+id+'.png'})
  const key=async name=>{await page.keyboard.press(name);await page.waitForTimeout(140)}
  const press=async id=>{
    const b=button(id)
    await b.waitFor()
    await b.scrollIntoViewIfNeeded()
    const {x,y,width:w,height:h}=await b.boundingBox()
    assert.ok(w>=44 && h>=44 && y>=-0.1 && y+h<=page.viewportSize().height+0.1,[id,x,y,w,h])
    assert.equal(await b.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }),true)
    await b.tap()
  }
  async function resume(bytes){
    if(bytes)await page.evaluate(bytes=>sessionStorage.setItem('start-once',bytes),bytes)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    if(bytes)assert.ok(await persisted()===bytes,'exact bytes before Continue')
    if(touch)await press(1)
    else await key('Enter')
  }
  async function stage(s){
    await page.waitForFunction(([s,north])=>{
      const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      if(bytes[28]!==6)return false
      const v=new DataView(bytes.buffer),p=bytes.length-4100+2304
      return v.getUint32(p+120,true)===s && v.getFloat64(p+56,true)===(north?10000:-10000)
    },[s,north])
    const state=Buffer.from(await persisted(),'base64')
    const ext=excursionOffset(state)
    assert.equal(state.readUInt32LE(ext+4024),0)
    assert.equal(state.readUInt32LE(ext+2304+184),65539)
    return state.slice(ext+2304,ext+2304+1280)
  }
  await page.addInitScript(()=>{
    const seed=sessionStorage.getItem('start-once')
    if(seed)localStorage.setItem('sunwake.flight',seed)
    sessionStorage.removeItem('start-once')
  })
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.locator('#status').waitFor({state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await resume(readFileSync('build/wisp-orbit.sav','base64'))
  if(touch)await press(99)
  else await key('Enter')
  await shot('log')
  if(touch){
    for(const id of [299,625]){
      const b=button(id)
      assert.match(await b.innerText(),/NO PERMIT NEEDED/i)
      assert.ok(await b.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.height>=44 && r.width>=44 && r.top>=0 && r.bottom<=innerHeight &&
          el.clientHeight>=el.scrollHeight && el.clientWidth>=el.scrollWidth
      }))
    }
    await press(north?625:299)
  }else{
    const cdp=await page.context().newCDPSession(page)
    const description=async()=> (await cdp.send('Accessibility.getFullAXTree')).nodes
      .find(n=>n.role?.value==='Canvas')?.description?.value
    assert.match(await description(),/NO PERMIT NEEDED/)
    await key('Tab')
    if(north)await key('Tab')
    assert.match(await description(),north?/Selected LAND NORTH ICE/:/Selected LAND SOUTH ICE/)
    await key('Enter')
    assert.doesNotMatch(await description(),/Selected LAND/)
  }
  await stage(1)
  await shot('start')
  if(touch){
    await press(934)
    await page.setViewportSize({width:height,height:width})
    await button(934).waitFor()
    assert.match(await button(934).textContent(),/auto/i)
    assert.equal(await button(1131).count(),0)
    await page.setViewportSize({width,height})
  }else{
    await key('f')
    await key('l')
  }
  await shot('manual')
  await resume(readFileSync('build/wisp-'+(north?'north':'south')+'-flare.sav','base64'))
  const parked=await stage(3)
  assert.equal(parked.readUInt32LE(124),11498)
  await shot('contact')
  await resume()
  const reopened=await stage(3)
  // Only the world weather clock advances while parked before reload.
  assert.ok(reopened.readUInt32LE(180)<144000)
  assert.deepEqual(reopened.subarray(0,180),parked.subarray(0,180))
  assert.deepEqual(reopened.subarray(184),parked.subarray(184))
  if(touch){
    assert.match(await page.locator('.notice').innerText(),north?/WISP.*NORTH ICE.*LIFT OFF/i:/WISP.*SOUTH ICE.*LIFT OFF/i)
    for(const id of [970,938,1131,1205])assert.equal(await button(id).count(),0)
    await press(936)
  }else{
    await key('Tab')
    await key('Enter')
  }
  await stage(2)
  await shot('climb')
  assert.deepEqual(errors,[])
  console.log('PASS offline Wisp',width,height,north?'north':'south')
  await page.close()
}
try{
  for(const [w,h,n] of [[320,568,false],[390,844,true],[568,320,true],[844,390,false],[1280,720,false]])await run(w,h,n,w!==1280)
}finally{await browser.close()}
