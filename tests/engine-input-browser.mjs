// M01: both input sources can own the same engine command. Exercise the
// shipping controls and observe speed and range on a moving, offline flight.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function flight(width,height,pilot){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.reload()
  const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  await tap(2)
  await tap(pilot)
  await tap(15)
  await tap(15)
  await page.locator('#shell[data-mode="flight"]').waitFor()
  const input=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
  const speed=()=>page.locator('.readings b').nth(1).evaluate(b=>Number(b.innerText))
  const reach=(goal,sign)=>page.waitForFunction(([goal,sign])=>{
    const current=Number(document.querySelectorAll('.readings b')[1].innerText)
    return sign*(current-goal)>=0
  },[goal,sign])
  async function press(name){
    const button=page.getByRole('button',{name,exact:true})
    const b=await button.boundingBox()
    assert.ok(b.width>=44 && b.height>=44,name)
    await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
    await page.locator('.engines .held').waitFor()
  }
  async function coast(){
    // Allow one rounded speed change from the last input frame. Require
    // real travel so a frozen HUD or paused flight cannot look like coast.
    await page.locator('.engines .held').waitFor({state:'detached'})
    const before=await speed()
    assert.ok(before>2)
    const range=await page.locator('.readings b').first().evaluate(b=>Number(b.innerText))
    await page.waitForFunction(limit=>Number(document.querySelector('.readings b').innerText)<=limit,
      range-Math.ceil(before/2))
    assert.ok(Math.abs(await speed()-before)<=1,'engine released after both sources let go')
  }
  // Cancel the touch first. The keyboard must still accelerate.
  await page.keyboard.down('KeyW')
  await reach(8,1)
  await press('Thrust')
  await reach(12,1)
  await touch('touchCancel')
  await page.locator('.engines .held').waitFor({state:'detached'})
  await reach(await speed()+8,1)
  await page.keyboard.up('KeyW')
  await coast()

  // Reverse ownership. Releasing S must leave touch braking active.
  await press('Brake')
  await reach(await speed()-2,-1)
  await page.keyboard.down('KeyS')
  await reach(await speed()-2,-1)
  await page.keyboard.up('KeyS')
  await reach(await speed()-5,-1)
  await touch('touchCancel')
  await coast()
  assert.deepEqual(errors,[])
  await page.context().close()
  console.log('PASS offline engine handoff',width,height,pilot)
}
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]])
    await flight(w,h,w<h?50:51)
}finally{await browser.close()}
