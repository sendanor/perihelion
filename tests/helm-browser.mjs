// Mixed keyboard and touch on the first flight. No imported state.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(7500)
const tap=async selector=>{
  await page.locator(selector).tap()
  await page.waitForTimeout(140)
}
const down=code=>page.keyboard.down(code)
const up=code=>page.keyboard.up(code)
const mode=()=>page.evaluate(()=>[
  document.querySelector('#shell').className,!!document.fullscreenElement,
  !!document.querySelector('dialog[open]')])
const speed=()=>page.locator('.readings b').nth(1).evaluate(b=>Number(b.innerText))
async function hold(key,button){
  const before=await mode()
  await down(key)
  await tap(button)
  assert.deepEqual(await mode(),before,[key,button].join(' '))
  if(key==='KeyW'){
    const start=await speed()
    await page.waitForFunction(v=>Number(document.querySelectorAll('.readings b')[1].innerText)>v,start)
  }
  await up(key)
}
async function resize(width,height){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(240)
}
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  for(const id of [2,51,15,15])await tap('#deck [data-action="'+id+'"]')
  await page.waitForSelector('#shell[data-mode=flight]')
  // Turn away from the destination with one real finger. Rotate the screen
  // with the target still behind the left shoulder, including the tight crop.
  const cdp=await page.context().newCDPSession(page)
  const send=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:146,id:1}]})
  await send('touchStart',155)
  await send('touchMove',235)
  await page.waitForFunction(()=>parseInt(document.querySelectorAll('.readings b')[3].innerText)>=115)
  await send('touchEnd',0)
  await cdp.detach()
  await page.waitForTimeout(450)
  async function checkPort(){
    const cue=page.locator('#patrol')
    assert.match(await cue.innerText(),/Port · ← Aft left/)
    assert.equal(await cue.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
    }),true)
  }
  for(const [w,h] of sizes){
    await resize(w,h)
    await checkPort()
    await tap('.focus-view')
    await checkPort()
    await page.screenshot({path:'build/port-aft-'+w+'.png'})
    await tap('.focus-view')
    if(w<h){await tap('.lens');await checkPort();await tap('.lens')}
  }
  await page.addInitScript(()=>localStorage.clear())
  for(const [w,h] of sizes){
    // Restart pointed down the lane. Prolonged thrust toward the aft
    // bulkhead would test collision response instead of a held input.
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    for(const id of [2,51,15,15])await tap('#deck [data-action="'+id+'"]')
    await resize(w,h)
    await hold('KeyW','.focus-view')
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await hold('KeyW','.inspect-view')
    await tap('.inspect-view')
    assert.equal((await mode())[2],true)
    await tap('.resume-view')
    await tap('.focus-view')
    if(w<h){
      await hold('KeyD','.lens')
      await tap('.lens')
      assert.match((await mode())[0],/wide/)
      await tap('.lens')
    }
    await hold('KeyW','#fullscreen')
    await tap('#fullscreen')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await down('KeyW')
    await page.evaluate(()=>document.exitFullscreen())
    await page.waitForFunction(()=>document.querySelector('#fullscreen').textContent==='Fullscreen')
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await up('KeyW')
    await tap('.focus-view')
  }
  for(const event of ['blur','orientationchange']){
    await down('ArrowUp')
    await page.evaluate(name=>window.dispatchEvent(new Event(name)),event)
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await up('ArrowUp')
    await tap('.focus-view')
  }
  // An unrelated command must never take ownership of the helm.
  await down('KeyT')
  await tap('.focus-view')
  assert.match((await mode())[0],/scenic/)
  await up('KeyT')
  assert.deepEqual(errors,[])
  console.log('PASS offline port direction in 10 crops, mixed holds, release, fullscreen exit, blur and rotation')
}finally{await browser.close()}
