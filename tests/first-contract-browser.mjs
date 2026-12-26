// Real new-pilot path in a fresh offline browser. No fabricated state or save edits.
// First-contract layout keeps Guide fully visible before departure.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {snapshot,actionIds} from './game-io.mjs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
// Advance only the real shipping simulator to arrival. Import the bytes
// through the retail file picker; never edit a state or advance a browser clock.
function arrival(){
  const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/game.wasm'))).exports
  const v=new DataView(g.memory.buffer)
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(100);g.key(key)}
  for(let n=0;n<7500 && v.getUint32(44,true)!==2;n++)g.update(0)
  assert.equal(v.getUint32(40,true),2);assert.equal(v.getUint32(44,true),2)
  assert.deepEqual([52,56,60].map(p=>v.getUint32(p,true)),[5,0,0])
  g.frame(100);assert.ok(actionIds(g).includes(15))
  return Buffer.from(snapshot(g))
}
async function fresh(phone){
  const page=await browser.newPage({viewport:phone?{width:320,height:568}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const ready=()=>page.waitForSelector('#status',{state:'hidden'})
  await page.goto(url);await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  assert.ok((await page.reload()).fromServiceWorker())
  await ready()
  assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),null)
  return {page,errors}
}
async function state(page,phase,port){
  await page.waitForFunction(({phase,port})=>{
    const raw=localStorage.getItem('sunwake.flight')
    if(!raw)return false
    const v=new DataView(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer)
    return v.getUint32(40,true)===phase && v.getUint32(44,true)===port
  },{phase,port})
  const raw=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  return [52,56,60].map(offset=>raw.readUInt32LE(offset))
}
async function phone(){
  const {page,errors}=await fresh(true)
  const input=await page.context().newCDPSession(page)
  const deck=page.locator('#deck'),btn=id=>deck.locator('[data-action="'+id+'"]')
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const wait=()=>page.waitForTimeout(180)
  const tap=async id=>{await btn(id).tap();await wait()}
  async function complete(locator){
    return locator.evaluate(el=>{
      const r=el.getBoundingClientRect(),d=el.closest('#deck').getBoundingClientRect()
      return r.width>=44&&r.height>=44&&r.top>=Math.max(0,d.top)&&r.bottom<=Math.min(d.bottom,innerHeight)+.01&&
        r.left>=Math.max(0,d.left)&&r.right<=Math.min(innerWidth,d.right)+.01&&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1
    })
  }
  async function checkLayout(width,height,phase){
    await page.setViewportSize({width,height});await wait()
    for(const id of phase===3?[20,14,3]:[15,20,14,3])assert.ok(await complete(btn(id)),`${phase} ${width}×${height}: incomplete ${await btn(id).innerText()}`)
    const brief=deck.locator('.brief')
    assert.ok(await brief.evaluate(el=>{
      const r=el.getBoundingClientRect(),d=el.closest('#deck').getBoundingClientRect()
      return r.top>=d.top && r.bottom<=Math.min(d.bottom,innerHeight) && r.left>=d.left && r.right<=d.right &&
        el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
    }),'briefing truncated')
    assert.match(await brief.innerText(),[/FIVE CATALYST CELLS TO RESTART/,/TAP AUTOPILOT AFTER LAUNCH/,/DOCKING CLAMPS ENGAGED/,/CARGO RECEIVED/][phase])
    await page.screenshot({path:`build/first-contract-${phase}-${width}.png`})
  }
  async function swipe(up){
    const r=await deck.boundingBox(),x=r.x+r.width*.5,y0=r.y+r.height*(up?.83:.19),y1=r.y+r.height*(up?.19:.83)
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y0,id:1}]})
    for(let i=1;i<=9;i++){
      await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y0+(y1-y0)*i/9,id:1}]})
      await page.waitForTimeout(35)
    }
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await page.waitForTimeout(300)
  }
  async function guide(){
    assert.ok(await complete(btn(3)),'guide requires auto-scroll')
    await tap(3);await scene(3)
    assert.match(await deck.locator('.brief').innerText(),/Autopilot/)
    assert.ok(await complete(btn(6)))
    await tap(6);await scene(1)
  }
  try{
    await tap(2);await scene(9);await tap(50);await scene(1)
    assert.deepEqual(await state(page,0,0),[0,0,0])
    await checkLayout(320,568,0);await checkLayout(568,320,0)
    await guide();assert.deepEqual(await state(page,0,0),[0,0,0])
    // Secondary actions may still need a genuine finger scroll. They
    // must not overlap, disappear, or require a tiny hit target.
    const photo=deck.locator('button').filter({hasText:/^photo mode$/i})
    for(let i=0;i<2&&!(await complete(photo));i++)await swipe(true)
    assert.ok(await complete(photo),'photo unreachable through touch scrolling')
    for(let i=0;i<2&&!(await complete(btn(15)));i++)await swipe(false)
    assert.ok(await complete(btn(15)),'could not return to first action')
    await tap(15)
    assert.deepEqual(await state(page,1,0),[5,0,0])
    await checkLayout(568,320,1);await guide()
    assert.deepEqual(await state(page,1,0),[5,0,0])
    await checkLayout(320,568,1)
    await tap(15);await page.waitForSelector('#shell[data-mode="flight"]')
    assert.deepEqual(await state(page,2,1),[5,0,0])
    await tap(16)
    assert.equal(await btn(16).getAttribute('aria-pressed'),'true')
    assert.match(await deck.locator('.notice').innerText(),/Autopilot on/)
    await deck.locator('.readings button:not(.sos)').tap();await scene(2)
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
    await picker.setFiles({name:'arrival.sav',mimeType:'application/octet-stream',buffer:arrival()})
    await scene(1)
    assert.deepEqual(await state(page,2,2),[5,0,0])
    await checkLayout(568,320,2)
    await tap(15)
    assert.deepEqual(await state(page,3,2),[0,5,0])
    await checkLayout(568,320,3)
    assert.deepEqual(await state(page,4,2),[0,0,5])
    await page.waitForFunction(()=>!document.querySelector('#deck .first-contract'))
    assert.deepEqual(errors,[])
    console.log('PASS offline touch first-contract Guide, cargo, Autopilot and imported real arrival')
  }finally{await input.detach();await page.close()}
}
async function desktop(){
  const {page,errors}=await fresh(false)
  const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(180)}
  const text=async pattern=>page.waitForFunction(source=>new RegExp(source,'i').test(window.readHDFrame()),pattern.source)
  try{
    await watchFrame(page);await text(/NEW FLIGHT/)
    await key('Enter');await text(/CHOOSE YOUR PILOT/)
    await key('ArrowDown');await key('Enter');await text(/ACCEPT DELIVERY/)
    assert.deepEqual(await state(page,0,0),[0,0,0])
    await key('h');await text(/FLIGHT GUIDE.*ENTER.*ACCEPT/)
    await key('Escape');await text(/ACCEPT DELIVERY/)
    await key('Enter');await text(/UNDOCK/)
    assert.deepEqual(await state(page,1,0),[5,0,0])
    await key('Enter');await state(page,2,1)
    await key('f');await text(/AUTOPILOT ACTIVE/)
    assert.match(await frameText(page),/KESTREL MILL/i)
    assert.deepEqual(errors,[])
    console.log('PASS offline desktop keyboard founder, Guide, cargo and Autopilot')
  }finally{await page.close()}
}
try{
  if(!process.argv.includes('--desktop'))await phone()
  if(!process.argv.includes('--touch'))await desktop()
}finally{await browser.close()}
