// Serve the packaged host. Synthetic browser samples replace device discovery.
// Physical driver, browser gesture and hardware acceptance remain separate.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const base=process.env.GAME_URL||'http://127.0.0.1:4173/'
async function profile(kind){
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript(kind=>{
    const pad={index:1,id:'Synthetic Standard',connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    if(kind==='stick'){
      pad.mapping=''
      pad.axes=[0,-.1,0,.1]
    }
    pad.buttons[0]={pressed:true,value:1}
    window.padProbe={pad,sample:pad,reads:0}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
      window.padProbe.reads++
      if(kind==='blocked')throw new DOMException('Denied','SecurityError')
      return [null,window.padProbe.sample]
    }})
  },kind)
  const url=new URL(base)
  const ready=()=>page.waitForSelector('#status',{state:'hidden',timeout:12000})
  await page.goto(url.href);await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  assert.ok((await page.reload()).fromServiceWorker())
  await ready();await watchFrame(page)
  const text=async pattern=>page.waitForFunction(source=>new RegExp(source,'i').test(window.readHDFrame()),pattern.source)
  await text(/NEW FLIGHT/)
  return {page,errors,ready,text}
}
function info(raw){
  const b=Buffer.from(raw,'base64')
  return {raw:b,phase:b.readUInt32LE(40),port:b.readUInt32LE(44),ledger:[52,56,60].map(p=>b.readUInt32LE(p)),
    speed:Math.hypot(...[80,88,156].map(p=>b.readDoubleLE(p))),heading:b.readUInt32LE(96),pitch:b.readInt32LE(164),roll:b.readUInt32LE(168)}
}
try{
  {
    const {page,errors,text}=await profile('blocked')
    try{
      await page.keyboard.press('Enter');await text(/CHOOSE YOUR PILOT/)
      await page.setViewportSize({width:320,height:568})
      await page.locator('#deck [data-action="50"]').tap()
      await page.locator('#deck [data-action="15"]').tap()
      await page.waitForSelector('#deck .depart')
      assert.equal(info(await page.evaluate(()=>localStorage.getItem('sunwake.flight'))).phase,1)
      assert.deepEqual(errors,[])
      console.log('PASS denied Gamepad API, real keyboard and phone cargo acceptance')
    }finally{await page.close()}
  }
  {
    const {page,errors,text,ready}=await profile('stick')
    try{
      const key=async name=>{await page.keyboard.press(name);await page.waitForTimeout(100)}
      await key('ArrowUp');await key('Enter')
      await page.locator('.controller-settings').click()
      const modal=page.locator('.controller-options')
      const setAxis=async (yaw,pitch)=>{
        await page.evaluate(([yaw,pitch])=>{
          window.padProbe.pad.axes[3]=yaw;window.padProbe.pad.axes[1]=pitch
        },[yaw,pitch])
        await page.waitForFunction(([yaw,pitch])=>{
          const text=document.querySelector('.controller-live').textContent
          return text.includes('4 = '+yaw.toFixed(2)) && text.includes('2 = '+pitch.toFixed(2))
        },[yaw,pitch])
      }
      await modal.getByLabel('Yaw axis').selectOption({value:'3'})
      await modal.getByLabel('Pitch axis').selectOption({value:'1'})
      await modal.getByLabel('Invert pitch').check()
      await modal.getByLabel('Confirm').selectOption({value:'2'})
      await modal.getByLabel('Thrust').selectOption({value:'0'})
      await modal.getByLabel('Pause').selectOption({value:'3'})
      await modal.getByText('Set centre',{exact:true}).click()
      await setAxis(-.8,-.7);await setAxis(.7,.8);await setAxis(.1,-.1)
      await modal.getByText('Save controls',{exact:true}).click()
      const bindings=await page.evaluate(()=>JSON.parse(localStorage.getItem('sunwake.stick.v1')))
      assert.ok(bindings,await modal.innerText())
      assert.deepEqual(bindings.yaw,{index:3,min:-.8,mid:.1,max:.7})
      assert.equal(bindings.invert,true)
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),null)
      assert.ok((await page.reload()).fromServiceWorker())
      await ready();await watchFrame(page);await text(/NEW FLIGHT/)
      const toggle=async (i,on)=>{
        const target=await page.evaluate(([i,on])=>{
          window.padProbe.pad.buttons[i]={pressed:on,value:+on}
          return window.padProbe.reads+4
        },[i,on])
        await page.waitForFunction(n=>window.padProbe.reads>=n,target)
      }
      await toggle(0,false)
      for(let i=0;i<4;i++){await toggle(2,true);await toggle(2,false)}
      await text(/KESTREL MILL/)
      await page.evaluate(()=>window.padProbe.pad.axes=[0,-.7,0,.7])
      await toggle(0,true)
      await page.waitForFunction(n=>window.padProbe.reads>=n,await page.evaluate(()=>window.padProbe.reads+15))
      await page.evaluate(()=>window.padProbe.sample=null)
      await text(/FLIGHT PAUSED/)
      const raw=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const motion=info(raw)
      assert.ok(motion.speed>0 && motion.pitch>0 && motion.heading>0)
      await page.evaluate(()=>window.padProbe.sample=window.padProbe.pad)
      await key('ArrowDown');await key('ArrowDown');await key('Enter')
      await page.locator('.controller-settings').click()
      await modal.getByText('Reset',{exact:true}).click()
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.stick.v1')),null)
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),raw)
      assert.deepEqual(errors,[])
      console.log('PASS flight stick calibration in Settings, local persistence, launch, unplug and reset')
    }finally{await page.close()}
  }
  const {page,errors,text,ready}=await profile('standard')
  const reads=()=>page.evaluate(()=>window.padProbe.reads)
  async function polls(n){const before=await reads();await page.waitForFunction(goal=>window.padProbe.reads>=goal,before+n)}
  const set=async(i,on=true,value=Number(on))=>page.evaluate(({i,on,value})=>{
    window.padProbe.pad.buttons[i]={pressed:on,value}
  },{i,on,value})
  const neutral=async()=>{await page.evaluate(()=>{
    const {pad}=window.padProbe;pad.axes.fill(0)
    for(let i=0;i<pad.buttons.length;i++)pad.buttons[i]={pressed:false,value:0}
  });await polls(3)}
  const press=async(i,n=5)=>{await set(i);await polls(n);await set(i,false);await polls(3)}
  const saved=async()=>info(await page.evaluate(()=>localStorage.getItem('sunwake.flight')))
  const phase=async(number,port)=>{
    await page.waitForFunction(({number,port})=>{
      const raw=localStorage.getItem('sunwake.flight')
      if(!raw)return false
      const v=new DataView(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer)
      return v.getUint32(40,true)===number && v.getUint32(44,true)===port
    },{number,port})
    return saved()
  }
  const remove=async()=>page.evaluate(()=>{window.padProbe.sample=null})
  const attach=async()=>page.evaluate(()=>{window.padProbe.sample=window.padProbe.pad})
  try{
    await polls(5)
    assert.match(await frameText(page),/NEW FLIGHT/)
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),null,'held connect started game')
    await neutral();await press(13);await press(0,12);await text(/FLIGHT GUIDE/)
    await press(1);await text(/NEW FLIGHT/)
    await press(12);await press(0);await text(/AMBIENT MOTION/)
    await press(2)
    const guide=page.locator('.controller-options')
    await guide.waitFor({state:'visible'})
    assert.match(await guide.innerText(),/Standard gamepad[\s\S]*trigger thrusts/i)
    await press(1)
    await guide.waitFor({state:'hidden'})
    await press(1);await text(/NEW FLIGHT/)
    await press(0,10);await text(/CHOOSE YOUR PILOT/)
    await press(13);await press(0,10);await text(/ACCEPT DELIVERY/)
    assert.deepEqual((await phase(0,0)).ledger,[0,0,0])
    await press(2);await text(/FLIGHT GUIDE/);await press(1);await text(/ACCEPT DELIVERY/)
    await press(0,12);await text(/UNDOCK/);assert.deepEqual((await phase(1,0)).ledger,[5,0,0])
    // A held trigger before launch must not become a burn on the next scene.
    await set(7,true,.8);await press(0,8);await phase(2,1);await polls(8)
    await press(9);await text(/FLIGHT PAUSED/)
    assert.equal((await saved()).speed,0,'held prelaunch trigger burned')
    await neutral();await press(0);await text(/KESTREL MILL/)
    // Isolate pitch for a stamped save before roll and yaw rotate it
    // through zero. A rounded world pitch can be zero at disconnect.
    await page.evaluate(()=>{window.padProbe.pad.axes[1]=-.7})
    await polls(15);await press(9);await text(/FLIGHT PAUSED/)
    assert.ok((await saved()).pitch<0,'isolated negative axis did not pitch up')
    await neutral();await press(0);await text(/KESTREL MILL/)
    await page.evaluate(()=>{window.padProbe.pad.axes[0]=.68;window.padProbe.pad.axes[1]=-.45})
    await set(7,true,.8);await set(5);await polls(30)
    await remove();await text(/FLIGHT PAUSED/)
    const moving=await saved()
    assert.ok(moving.speed>0&&moving.heading>0&&moving.roll>0,JSON.stringify({...moving,raw:undefined}))
    assert.deepEqual(moving.ledger,[5,0,0])
    await set(0);await attach();await polls(15);await text(/FLIGHT PAUSED/)
    assert.deepEqual((await saved()).raw,moving.raw,'held reconnect changed paused career')
    await neutral();await polls(5);await text(/FLIGHT PAUSED/)
    await press(0);await text(/KESTREL MILL/)
    // Explicit keyboard/touch controls must remain usable with idle pad.
    await page.setViewportSize({width:320,height:568})
    await page.waitForSelector('#shell[data-mode="flight"]')
    const hud=()=>page.locator('.readings b').allTextContents()
    let before=Number((await hud())[1]);await page.keyboard.down('w');await polls(25);await page.keyboard.up('w');await polls(3)
    assert.ok(Number((await hud())[1])>before,'idle pad cleared keyboard thrust')
    const cdp=await page.context().newCDPSession(page)
    const b=await page.locator('#deck .pad').boundingBox()
    const x=b.x+b.width/2,y=b.y+b.height/2
    before=parseInt((await hud())[3],10)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y,id:1}]})
    await polls(25)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await cdp.detach();assert.notEqual(parseInt((await hud())[3],10),before,'idle pad cleared touch steering')
    // Synthetic loss-of-focus event drives the actual host's blur handler.
    await set(7,true,.8);await polls(15)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.waitForSelector('#shell[data-page="2"]')
    const paused=await saved();await polls(10);assert.deepEqual((await saved()).raw,paused.raw)
    await neutral();await press(13)
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'1')
    await press(0)
    await page.waitForSelector('#shell[data-mode="flight"]')
    await press(9)
    await page.waitForSelector('#shell[data-page="2"]')
    const exported=await saved()
    await page.setViewportSize({width:1280,height:720});await text(/FLIGHT PAUSED/);await polls(4)
    // Export from the actual pause menu. The host uses the same
    // save serialization for every device.
    for(let i=0;i<3;i++)await press(13)
    const [download]=await Promise.all([page.waitForEvent('download'),press(0)])
    assert.equal(download.suggestedFilename(),'sunwake.sav')
    assert.deepEqual(readFileSync(await download.path()),exported.raw)
    assert.ok((await page.reload()).fromServiceWorker());await ready();await watchFrame(page)
    await text(/CONTINUE/);await polls(8);await text(/CONTINUE/)
    await neutral();await press(0);await text(/KESTREL MILL/)
    assert.deepEqual((await saved()).ledger,[5,0,0])
    assert.deepEqual(errors,[])
    console.log('PASS actual offline host standard samples, guide, held-confirm cargo, safe loss/reconnect, mixed controls, focus pause, export and cold Continue')
  }finally{await page.close()}
}finally{await browser.close()}
