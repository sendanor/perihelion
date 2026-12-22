// Generate the Coast checkpoints with tests/landing.mjs and tests/base.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>errors.push(e.message))
  const wait=ms=>page.waitForTimeout(ms)
  const snap=name=>page.screenshot({path:'build/base-phone-'+name+'.png'})
  const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(400)}
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const action=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await wait(250)}
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await scene(0)
  }
  const restore=async(name,s)=>{
    await page.reload()
    await ready()
    await action(4)
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),action(9)])
    await picker.setFiles(resolve('build/'+name+'.sav'))
    await scene(s)
  }
  // The landing strip must fit without scrolling. Base Ops has a vertical
  // report, but each control must remain reachable at every screen width.
  const checkDeck=async s=>{
    await scene(s)
    assert.deepEqual(await page.locator('#deck button').evaluateAll((buttons,s)=>buttons.filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width && (r.left<0 || r.right>innerWidth || r.height<44 || r.width<44 ||
        b.scrollWidth>b.clientWidth || (s===49 && (r.top<0 || r.bottom>innerHeight)))
    }).map(b=>b.textContent),s),[])
  }
  // Playwright taps can scroll automatically. Verify thumb scrolling itself
  // on the narrow screen before using the lower controls.
  const swipe=async()=>{
    const deck=page.locator('#deck')
    if(!await deck.evaluate(d=>d.scrollHeight>d.clientHeight))return
    const input=await page.context().newCDPSession(page)
    const b=await deck.boundingBox()
    const touch=(type,y)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:
      type==='touchEnd'?[]:[{id:1,x:b.x+b.width/2,y:b.y+b.height*y}]})
    await touch('touchStart',.8)
    for(let i=1;i<=8;i++){await touch('touchMove',.8-.07*i);await wait(30)}
    await wait(100)
    await touch('touchEnd')
    await input.detach()
    await wait(250)
    assert.ok(await deck.evaluate(d=>d.scrollTop>0),'touch scroll reaches more controls')
  }
  // Read only persisted v6 bytes. Every mutation comes from a touch action.
  const read=()=>page.evaluate(()=>{
    const raw=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    const v=new DataView(raw.buffer)
    const far=raw.length-4100, charter=far-4096-644, coast=far+2560
    return {stage:v.getUint32(far+2304+120,true),net:v.getInt32(charter+8,true),
      cargo:v.getUint32(charter+88,true),stock:v.getUint32(coast+372,true),
      staff:v.getUint32(coast+376,true),project:v.getUint32(coast+380,true),
      recorder:v.getUint32(far+2048+52,true)}
  })
  const brief=()=>page.locator('#deck .brief').textContent()
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await restore('land-built',50)
  await action(949)
  await checkDeck(49)
  await snap('landed')
  await action(980)
  await checkDeck(53)
  await snap('ops')
  const start=await read()
  assert.equal(start.stage,9)
  assert.equal(start.stock,0)
  for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
    await size(w,h)
    await checkDeck(53)
    await snap('facilities-'+w)
    assert.deepEqual(await page.locator('#deck button').evaluateAll(nodes=>nodes.filter(b=>{
      const r=b.getBoundingClientRect()
      return r.top<0 || r.bottom>innerHeight || b.scrollHeight>b.clientHeight
    }).map(b=>b.textContent)),[],'all initial Base Ops commands are visible')
    const miniature=await page.locator('#view').boundingBox()
    const canvas=await page.locator('#view canvas').boundingBox()
    const bottom=(miniature.y+miniature.height-canvas.y)*360/canvas.height
    assert.ok(bottom>=249 && bottom<254,'show the model without canvas shortcuts')
    for(const [id,destination,back] of [[1060,60,1069],[1080,61,1089]]){
      const button=page.locator('#deck [data-action="'+id+'"]')
      assert.equal(await button.count(),1)
      const r=await button.boundingBox()
      assert.ok(r.y>=0 && r.y+r.height<=h,'shortcut fits before scrolling')
      await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
      await scene(destination)
      await action(back)
      await checkDeck(53)
      assert.deepEqual(await read(),start)
    }
  }
  await action(1001)
  await checkDeck(54)
  await snap('lens')
  const view=page.locator('#view')
  const figure=await view.screenshot()
  const b=await view.boundingBox()
  const input=await page.context().newCDPSession(page)
  for(const [type,x] of [['touchStart',.7],['touchMove',.57],['touchMove',.36],['touchEnd',0]]){
    await input.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:1,x:b.x+b.width*x,y:b.y+b.height/2}]:[]})
    await wait(90)
  }
  await input.detach()
  assert.ok(!(await view.screenshot()).equals(figure),'drag orbits the building')
  const label=await brief()
  await action(1003)
  assert.notEqual(await brief(),label)
  await action(1002)
  assert.equal(await brief(),label)
  await action(1004)
  await size(844,390)
  await checkDeck(54)
  await snap('detail')
  await action(1005)
  await size(568,320)
  await checkDeck(54)
  await snap('wide')
  await size(320,568)
  await checkDeck(54)
  await action(949)
  await size(390,844)
  assert.deepEqual(await read(),start)
  await action(981)
  const deposit={...start,cargo:start.cargo-1,stock:1}
  assert.deepEqual(await read(),deposit)
  await action(984)
  assert.match(await brief(),/DECLINED.*PUBLIC/i)
  assert.deepEqual(await read(),deposit)
  await snap('refusal')
  await action(983)
  const staffed={...deposit,staff:1,net:start.net-1}
  assert.deepEqual(await read(),staffed)
  await action(985)
  const held={...staffed,recorder:1}
  assert.deepEqual(await read(),held)
  await size(844,390)
  await checkDeck(53)
  await action(982)
  assert.match(await brief(),/NO UNRESERVED ORE/i)
  assert.deepEqual(await read(),held)
  await snap('reserved')
  await action(986)
  assert.deepEqual(await read(),staffed)
  await action(982)
  assert.deepEqual(await read(),{...staffed,cargo:start.cargo,stock:0})
  await action(981)
  await action(985)
  assert.deepEqual(await read(),held)
  await action(949)
  await checkDeck(49)
  await action(939)
  await scene(2)
  await size(320,568)
  await page.reload()
  await ready()
  await action(1)
  await checkDeck(49)
  await snap('small')
  await action(980)
  await checkDeck(53)
  assert.deepEqual(await read(),held)
  await swipe()
  await action(982)
  assert.match(await brief(),/NO UNRESERVED ORE/i)
  assert.deepEqual(await read(),held)
  await snap('resumed')

  await restore('base-verified',53)
  await checkDeck(53)
  const verified=await read()
  assert.equal(verified.stock,0)
  assert.equal(verified.project,4)
  await action(990)
  assert.match(await brief(),/DELIVER ONE ORE/i)
  assert.deepEqual(await read(),verified)
  await snap('shortage')
  await action(981)
  await action(990)
  assert.deepEqual(await read(),{...verified,cargo:verified.cargo-1,project:5})
  assert.match(await brief(),/ASSEMBLING PULSE VANE/i)
  await snap('workshop')
  await size(568,320)
  await restore('base-ready',53)
  await checkDeck(53)
  const readyToFit=await read()
  assert.equal(readyToFit.project,6)
  await action(991)
  assert.deepEqual(await read(),{...readyToFit,project:7})
  assert.match(await brief(),/PULSE VANE ONLINE/i)
  await snap('fitted')
  await action(949)
  await checkDeck(49)
  assert.deepEqual(errors,[])
  console.log('PASS Chrome offline Base Ops, touch contracts, reservation, reload, workshop resupply and sensor fitting')
} finally { await browser.close() }
