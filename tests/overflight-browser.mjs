// Run node tests/landing.mjs --fixtures before this offline cockpit check.
import {orbitFixture} from './orbit-fixture.mjs'
import {continueSave,snapshot} from './game-io.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const orbit=readFileSync(process.env.HELD_ORBIT_SAVE||'build/land-reentry.sav')
const hold=orbit.toString('base64')
// Older calm profiles predate the workshop weather clock.
const history=orbit.readUInt32LE(orbit.length-4100+2304+180)
const expected=history?orbitFixture(orbit):{
  coast:{contact:45996,reserveMilli:109961},cape:{contact:47044,reserveMilli:112231}
}
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function open(touch){
  const page=await browser.newPage({viewport:touch?{width:320,height:568}:{width:1280,height:720},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(url)
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  const wait=ms=>page.waitForTimeout(ms)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const tap=async id=>{await button(id).tap();await wait(170)}
  const press=async key=>{await page.keyboard.press(key);await wait(130)}
  const shot=async label=>page.screenshot({path:'build/pass-'+page.viewportSize().width+'-'+label+'.png'})
  let attempt=0
  const start=async(save=hold)=>{
    // Load once at document start. Later reloads use normal persistence.
    await page.addInitScript(({key,bytes})=>{
      if(window.top!==window||sessionStorage.getItem(key))return
      sessionStorage.setItem(key,'1')
      localStorage.setItem('sunwake.flight',bytes)
    },{key:'test-flight-'+(++attempt),bytes:save})
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),save)
    if(touch)await tap(1)
    else await press('Enter')
    await wait(300)
  }
  async function check(name){
    await shot(name)
    const blocked=await page.locator('.viewtools button,#deck button').evaluateAll(nodes=>nodes.flatMap(b=>{
      const r=b.getBoundingClientRect()
      if(!r.width)return []
      if(r.width<44||r.height<44||r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
        b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)
        return [[b.innerText,r.x,r.y,r.width,r.height,b.scrollWidth,b.scrollHeight]]
      return []
    }))
    assert.deepEqual(blocked,[],page.viewportSize().width+' '+name)
  }
  // Observe only the actual persisted flight, independent of dashboard labels.
  const recorded=async(phase,mode,timeout=140000)=>{
    await page.waitForFunction(([expected,auto])=>{
      const data=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      const state=new DataView(data.buffer,data.length-4100+2304)
      return state.getUint32(120,true)===expected&&(auto===null||state.getUint32(112,true)===auto)
    },[phase,mode],{timeout})
  }
  async function finish(east){
    await recorded(1,1)
    await shot('burn')
    for(let i=0;i<2;i++)if(touch)await page.locator('.landing-time').tap();else await press('t')
    await recorded(3,null)
    const bytes=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const p=bytes.length-4100+2304
    const arrival=east?expected.cape:expected.coast
    assert.equal(bytes.readUInt32LE(p+124),arrival.contact)
    assert.equal(bytes.readDoubleLE(p+48),east?1500:56)
    // The local driving trip before launch shifts Cape into light mist.
    assert.equal(bytes.readUInt32LE(p+180),history)
    assert.equal(Math.round(bytes.readDoubleLE(p+96)*1000),arrival.reserveMilli)
    await shot('landed')
    console.log('PASS offline arrival',touch?'touch':'keyboard',east?'Cape':'Coast')
  }
  if(touch && process.argv.includes('--range')){
    const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
    for(const [width,height,site,ticks] of [[320,568,932,1],[390,844,931,8100],[390,844,932,36000]]){
      const game=new WebAssembly.Instance(code).exports
      continueSave(game,new Uint8Array(Buffer.from(hold,'base64')))
      for(const id of [937,930,site]){
        game.frame(0)
        game.touch_action(game.scene.value,id)
      }
      for(let t=0;t<ticks;t++)game.update(0)
      await page.setViewportSize({width,height})
      await start(Buffer.from(snapshot(game)).toString('base64'))
      const badge=page.locator('.pad-range')
      const inspect=async name=>{
        await check(name+'-'+ticks)
        const {side,text,fits}=await badge.evaluate(b=>{
          const rect=b.getBoundingClientRect()
          return {side:b.dataset.side,text:b.innerText,fits:rect.width>40 && rect.x>=0 &&
            rect.right<=innerWidth && b.scrollWidth<=b.clientWidth+1 &&
            rect.right<=document.querySelector('.landing-time').getBoundingClientRect().left}
        })
        console.log('Range',width,ticks,name,text)
        assert.ok(fits)
        assert.match(text,side==='left'?/^◀ \d+ m$/:side==='right'?/^\d+ m ▶$/:/^Range \d+ m$/)
        return side
      }
      const normal=await inspect('normal')
      if(ticks!==36000)assert.equal(normal,site===931?'left':'right')
      await page.locator('.focus-view').tap()
      await wait(180)
      assert.equal(await inspect('view'),site===931?'left':'right')
      assert.match(await badge.innerText(),/\d+ m/)
      await page.locator('.focus-view').tap()
      await wait(180)
      await page.locator('.lens').tap()
      await wait(180)
      assert.equal(await inspect('wide'),'')
      for(const state of ['compact-wide','restored-wide']){
        await page.locator('.focus-view').tap()
        await wait(180)
        assert.equal(await inspect(state),'')
        assert(await page.locator('#shell.wide').count())
      }
      await page.locator('.lens').tap()
      await wait(180)
      // A moving pad can cross the edge while the tools are being checked.
      await inspect('return')
    }
  }else if(touch){
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await start()
      await check('hold')
      await tap(937)
      await check('map')
      await tap(930)
      await check('plan')
      const text=await page.locator('.brief').innerText()
      assert.match(text,/580/)
      assert.match(text,/600/)
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),hold)
      await tap(width===320||width===844?931:932)
      await check('waiting')
      await page.waitForSelector('[data-action="1131"].clear')
      const rate=page.locator('.landing-time')
      for(const value of [2,4,32]){
        await rate.tap()
        await wait(150)
        await page.waitForFunction(value=>document.querySelector('.landing-time')?.textContent==='Time ×'+value,value)
      }
      await check('fast')
      await rate.tap()
      await page.waitForFunction(()=>document.querySelector('.landing-time')?.textContent==='Time ×128')
      await check('coast-128')
      if(width===390){
        await page.reload()
        await page.waitForSelector('#status',{state:'hidden'})
        await tap(1)
        await page.waitForFunction(()=>document.querySelector('.landing-time')?.textContent==='Time ×1')
        for(let i=0;i<4;i++)await page.locator('.landing-time').tap()
        await finish(true)
      }else{
        await tap(936)
        await button(937).waitFor()
        console.log('PASS offline plan, 32x and 128x wait and hold',width)
      }
    }
  }else{
    await start()
    await press('Tab');await press('Enter')
    await shot('map')
    // Coast, Cape, Free Pin, then Plan Passes.
    for(let i=0;i<3;i++)await press('Tab')
    await press('Enter')
    await shot('plan')
    await press('Tab');await press('Enter')
    await recorded(1,0)
    const order=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const off=order.length-4100+2304
    assert.equal(order.readDoubleLE(off+48),56,'wrong pass')
    assert.ok(order.readUInt32LE(off+172)>0,'missing scheduled ignition')
    await wait(2000)
    await shot('waiting')
    for(let i=0;i<3;i++)await press('t')
    await shot('fast')
    await press('t')
    await shot('coast-128')
    await finish(false)
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{await open(process.argv.includes('--touch'))}finally{await browser.close()}
