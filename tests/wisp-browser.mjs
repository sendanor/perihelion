// Run tests/veil.mjs --wisp, tests/customs.mjs --fixtures and tests/wisp.mjs --fixtures first.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const poles=process.argv.includes('--pole-drive')
const drive=poles||process.argv.includes('--drive')
const free=!poles && (drive||process.argv.includes('--map'))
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
  // The right edge of Board shares a strip with the left edge of Drive.
  async function repeatEdge(from,to){
    const r=await button(from).boundingBox()
    const x=r.x+(from===971?r.width-9:9),y=r.y+r.height/2
    // Observe actual click targets and browser time. Waiting for a locator
    // between taps can turn the pair into a deliberate second command.
    await page.evaluate(()=>{
      window.edgeClicks=[]
      function capture(e){
        window.edgeClicks.push([Number(e.target.closest('button')?.dataset.action),e.timeStamp])
        if(window.edgeClicks.length===2)document.removeEventListener('click',capture,true)
      }
      document.addEventListener('click',capture,true)
    })
    await page.touchscreen.tap(x,y)
    await page.waitForTimeout(100)
    await page.touchscreen.tap(x,y)
    await page.waitForTimeout(240)
    const clicks=await page.evaluate(()=>window.edgeClicks)
    assert.deepEqual(clicks.map(([id])=>id),[from,to])
    const elapsed=clicks[1][1]-clicks[0][1]
    assert(elapsed>0 && elapsed<350,'outside repeat window: '+elapsed+' ms')
    console.log('Edge repeat',width,height,from,to,elapsed,'ms')
    assert(await button(to).isVisible(),[from,to,width,height])
  }
  async function resume(bytes,expected=bytes){
    if(bytes)await page.evaluate(bytes=>sessionStorage.setItem('start-once',bytes),bytes)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    if(expected)assert.ok(await persisted()===expected,'exact bytes before Continue')
    if(touch)await press(1)
    else await key('Enter')
  }
  async function stage(s){
    await page.waitForFunction(([s,north,free])=>{
      const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      if(bytes[28]!==6)return false
      const v=new DataView(bytes.buffer),p=bytes.length-4100+2304
      return v.getUint32(p+120,true)===s && (free?v.getUint32(p+184,true)===131075:
        v.getFloat64(p+56,true)===(north?10000:-10000))
    },[s,north,free])
    const state=Buffer.from(await persisted(),'base64')
    const ext=excursionOffset(state)
    assert.equal(state.readUInt32LE(ext+4024),0)
    assert.equal(state.readUInt32LE(ext+2304+184),free?131075:65539)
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
  if(drive){
    const route=poles?(north?'north':'south'):(north?'near':'far')
    const landing=readFileSync('build/wisp-'+route+'-flare.sav','base64')
    await resume(landing)
    const parked=await stage(3)
    await shot('drive-ready')
    if(touch)await repeatEdge(970,971)
    else {await key('Tab');await key('Enter')}
    await stage(7)
    await shot('wheel')
    if(touch){
      const input=await page.context().newCDPSession(page)
      const r=await page.getByRole('button',{name:'Reverse',exact:true}).boundingBox()
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
      await page.getByText(/GUIDE TO RETURN/i).first().waitFor()
      await page.waitForTimeout(2100)
      await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
      await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(320)
      assert.match(await page.locator('.landing-data').innerText(),/WISP/)
      await press(939)
      await button(1).waitFor()
    }else{
      await page.keyboard.down('s')
      await page.waitForTimeout(2500)
      await page.keyboard.up('s')
      await key('Escape')
    }
    await page.waitForTimeout(350)
    const stopped=await stage(7)
    assert(stopped.readFloatLE(132)>8)
    const paused=await persisted()
    await resume(undefined,paused)
    await shot('drive-restored')
    if(touch)await press(972)
    else await key('f')
    await page.waitForFunction(()=>{
      const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      const v=new DataView(bytes.buffer),p=bytes.length-4100+2304
      return v.getUint32(p+148,true)===0 && v.getFloat32(p+132,true)<=5.2
    })
    await shot('wheel-return')
    if(touch)await repeatEdge(971,970)
    else await key('Enter')
    const boarded=await stage(3)
    assert.deepEqual(boarded.subarray(0,180),parked.subarray(0,180))
    assert.deepEqual(boarded.subarray(184),parked.subarray(184))
    if(touch)await press(936)
    else {for(let n=0;n<3;n++)await key('Tab');await key('Enter')}
    await stage(2)
    assert.deepEqual(errors,[])
    console.log('PASS offline Wisp drive',width,height,'ship m',stopped.readFloatLE(132),'guide, board, launch')
    await page.close()
    return
  }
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
    await press(free?626:north?625:299)
  }else{
    const cdp=await page.context().newCDPSession(page)
    const description=async()=> (await cdp.send('Accessibility.getFullAXTree')).nodes
      .find(n=>n.role?.value==='Canvas')?.description?.value
    assert.match(await description(),/NO PERMIT NEEDED/)
    await key('Tab')
    if(north||free)await key('Tab')
    if(free)await key('Tab')
    assert.match(await description(),free?/Selected FREE PIN/:north?/Selected LAND NORTH ICE/:/Selected LAND SOUTH ICE/)
    await key('Enter')
    assert.doesNotMatch(await description(),/Selected LAND/)
  }
  if(free){
    const canvas=page.locator('#view canvas')
    await page.waitForTimeout(300)
    const b=await canvas.boundingBox()
    if(touch){
      await button(1204).waitFor()
      assert.match(await canvas.getAttribute('aria-label'),/Wisp ice/)
      if(!north){
        const cdp=await page.context().newCDPSession(page)
        const drag=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{
          x:b.x+b.width*(x+.4)/640,y:b.y+b.height*170.4/360,id:1
        }]:[]})
        await drag('touchStart',64)
        await drag('touchMove',244)
        await drag('touchEnd')
        await page.waitForTimeout(240)
      }
      const [x,y]=north?[115,116]:[175,180]
      await page.touchscreen.tap(b.x+(x+.4)*b.width/640,b.y+(y+.4)*b.height/360)
      await page.waitForTimeout(300)
      await shot('free')
      const report=await page.locator('#deck .brief').innerText()
      assert.match(report,/WISP ICE.*NO PERMIT NEEDED/i)
      assert.match(report,/AUTO LIFT.*FUEL OK.*ESTIMATE FOR LIFT AT TOUCHDOWN/is)
      assert.doesNotMatch(report,/BEACONS|REQUEST|PLANETARY|SURVEY [AB]/)
      await press(1201)
    }else{
      for(let i=0;i<4;i++)await key('ArrowRight')
      await key('m')
      await shot('free')
      const report=await canvas.getAttribute('aria-description')
      assert.match(report,/WISP ICE.*NO PERMIT NEEDED/i)
      assert.match(report,/AUTO LIFT.*FUEL OK.*ESTIMATE FOR LIFT AT TOUCHDOWN/is)
      assert.doesNotMatch(report,/BEACONS|REQUEST|PLANETARY|SURVEY [AB]/)
      await key('Tab')
      await key('Tab')
      assert.match(await canvas.getAttribute('aria-description'),/Selected AUTO LAND/)
      await key('Enter')
    }
  }
  const launched=await stage(1)
  if(free){
    assert.ok(north?launched.readDoubleLE(64)>0:launched.readDoubleLE(64)<0)
    if(touch)assert.ok(north?launched.readDoubleLE(56)>0:launched.readDoubleLE(56)<0)
  }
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
  await resume(readFileSync('build/wisp-'+(free?(north?'near':'far'):(north?'north':'south'))+'-flare.sav','base64'))
  const parked=await stage(3)
  assert.equal(parked.readUInt32LE(124),free?(north?3410:23885):11498)
  await shot('contact')
  await resume()
  const reopened=await stage(3)
  // Only the world weather clock advances while parked before reload.
  assert.ok(reopened.readUInt32LE(180)<144000)
  assert.deepEqual(reopened.subarray(0,180),parked.subarray(0,180))
  assert.deepEqual(reopened.subarray(184),parked.subarray(184))
  if(touch){
    assert.match(await page.locator('.notice').innerText(),free?/WISP.*FREE PIN.*LIFT OFF/i:north?/WISP.*NORTH ICE.*LIFT OFF/i:/WISP.*SOUTH ICE.*LIFT OFF/i)
    assert.match(await page.locator('.notice').innerText(),/AUTO LIFT.*FUEL OK/i)
    assert.equal(await button(970).count(),1)
    for(const id of [938,1131,1205])assert.equal(await button(id).count(),0)
    await press(936)
  }else{
    await key('Tab');await key('Tab')
    await key('Tab')
    await key('Enter')
  }
  await stage(2)
  await shot('climb')
  assert.deepEqual(errors,[])
  console.log('PASS offline Wisp',free?'map':'fixed',width,height,north?'north':'south')
  await page.close()
}
try{
  for(const [w,h,n] of [[320,568,false],[390,844,true],[568,320,true],[844,390,false],[1280,720,false]])await run(w,h,n,w!==1280)
}finally{await browser.close()}
