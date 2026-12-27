// Run tests/shipyard.mjs --fixtures before this offline Chrome journey.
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
  const snap=name=>page.screenshot({path:'build/yard-'+name+'.png'})
  const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(400)}
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const btn=id=>page.locator('#deck [data-action="'+id+'"]')
  const tap=async id=>{await btn(id).tap();await wait(230)}
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await scene(0)
  }
  const restore=async(name,s)=>{
    await page.reload()
    await ready()
    await tap(4)
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
    await picker.setFiles(resolve('build/ship-'+name+'.sav'))
    await scene(s)
  }
  const check=async s=>{
    await scene(s)
    assert.deepEqual(await page.locator('#deck button').evaluateAll((buttons,s)=>buttons.filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width && (r.left<0 || r.right>innerWidth || r.height<44 || r.width<44 ||
        b.scrollWidth>b.clientWidth || (s===56 && (r.top<0 || r.bottom>innerHeight)))
    }).map(b=>b.textContent),s),[])
  }
  const field=offset=>page.evaluate(offset=>{
    const raw=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    return new DataView(raw.buffer).getUint32(raw.length-4100+3584+offset,true)
  },offset)
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await restore('fresh',1)
  for(const id of [99,106,1010])await tap(id)
  await check(55)
  if(process.argv.includes('--offers')){
    // Check the whole price on Build at the lower scroll limit. A tap
    // helper can silently bring a partially clipped control into view.
    const bottom=()=>page.locator('#deck').evaluate(el=>{el.scrollTop=el.scrollHeight})
    const price=async(cr,ore)=>{
      await bottom()
      const box=await btn(1016).evaluate(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        return [x,y,width,height,y+height<=innerHeight && y>=0 &&
          document.elementFromPoint(x+width/2,y+height/2)===b &&
          !b.disabled && b.scrollHeight<=b.clientHeight && b.scrollWidth<=b.clientWidth]
      })
      assert.ok(box[4] && box[2]>=44 && box[3]>=44,JSON.stringify(box))
      assert.equal((await btn(1016).innerText()).toLowerCase().replace(/\s+/g,' '),'build '+cr+' cr + '+ore+' ore')
      return box
    }
    for(const [w,h] of [[568,320],[320,568],[844,390],[390,844]]){
      await size(w,h)
      const before=await price(0,0)
      await tap(1014)
      assert.deepEqual(await price(1,1),before)
      await snap('quote-'+w)
      await tap(1011)
      assert.deepEqual(await price(3,4),before)
      await tap(1011)
      await tap(1014)
      await tap(1014)
      await price(0,0)
    }
    console.log('PASS visible workshop button price through scrolling and four orientations')
    await restore('fresh',1)
    for(const id of [99,106,1010])await tap(id)
    const input=await page.context().newCDPSession(page)
    const hold=async id=>{
      const b=await btn(id).boundingBox()
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:b.x+b.width/2,y:b.y+b.height/2,id:11}]})
    }
    const lift=async(type='touchEnd')=>{
      await wait(300)
      await input.send('Input.dispatchTouchEvent',{type,touchPoints:[]})
      await wait(300)
    }
    // Cutter + ion costs 1 credit and 1 ore. The same Build on Manta
    // charges 3 and 4. Never authorise the new quote on release.
    await tap(1014)
    const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    const before=await saved()
    await hold(1016)
    await page.keyboard.press('Enter')
    assert.ok(await btn(1011).evaluate(b=>b.matches(':focus-visible')))
    await lift()
    assert.equal(await saved()===before,true,'focus moved but Build was still armed')
    assert.match(await btn(1011).innerText(),/Cutter/i)
    // With Hull actually focused, Enter changes the quote. Verify
    // both prices before releasing the original press.
    await btn(1011).focus()
    await hold(1016)
    await page.keyboard.press('Enter')
    await wait(200)
    assert.match(await btn(1011).innerText(),/Manta/i)
    assert.match(await btn(1016).innerText(),/3 CR \+ 4 ORE/i)
    await lift()
    assert.equal(await saved()===before,true,'Cutter press built a Manta')
    await snap('retired')
    // Releasing touch focuses Build. Explicitly put Enter back on Hull.
    await btn(1011).focus()
    await hold(1016)
    await page.keyboard.press('Enter')
    await wait(200)
    assert.ok(await btn(1011).evaluate(b=>b.matches(':focus-visible')))
    assert.match(await btn(1016).innerText(),/1 CR \+ 1 ORE/i)
    await page.keyboard.press('Enter')
    await wait(200)
    assert.match(await btn(1016).innerText(),/3 CR \+ 4 ORE/i)
    await lift()
    assert.equal(await saved()===before,true,'returning to the same hull revived a quote')
    await hold(1016)
    await lift('touchCancel')
    assert.equal(await saved()===before,true,'cancelled press')
    // Changing the draft with a separate control before Space is
    // released must not commit the changed price either.
    await btn(1016).focus()
    await page.keyboard.down('Space')
    await btn(1011).evaluate(b=>b.click())
    await wait(250)
    await page.keyboard.up('Space')
    await wait(250)
    assert.equal(await saved()===before,true,'Space committed a changed order')
    await hold(1016)
    await wait(500)
    await lift()
    assert.equal(await field(0),64,'preview rotation should preserve the fresh quote')
    assert.equal(await field(4),1)
    console.log('PASS held ship quote, round trip, cancellation, Space and rotating preview offline')
    await restore('fresh',1)
    for(const id of [99,106,1010])await tap(id)
  }
  await snap('cutter')
  for(const id of [1013,1014,1015,1016])await tap(id)
  assert.equal(await field(0),336)
  await size(320,568)
  await snap('small')
  await check(55)
  await size(568,320)
  await check(55)
  await tap(1018)
  await check(57)
  await snap('board')
  await tap(1020)
  await check(56)
  await snap('encounter')
  await tap(1032)
  await size(320,568)
  await check(56)
  await snap('guide')
  await tap(1037)
  await scene(2)
  await page.reload()
  await ready()
  await tap(1)
  await scene(56)
  await btn(1039).waitFor({timeout:30000})
  await tap(1039)
  await scene(57)
  assert.equal(await field(52),1)
  await snap('rescue')
  await check(57)
  await tap(1027)
  await check(56)
  await snap('hush-small')
  await size(844,390)
  await snap('hush')
  await tap(1032)
  const helm=await page.context().newCDPSession(page)
  const press=async selector=>{
    const box=await page.locator('#deck '+selector).boundingBox()
    await helm.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:2}]})
  }
  const up=()=>helm.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await press('.thrust')
  await page.waitForFunction(()=>document.querySelector('.notice').textContent.includes('BRAKE'),null,{timeout:25000})
  await up()
  await press('.brake')
  await wait(3200)
  await snap('reply')
  await btn(1039).waitFor({timeout:30000})
  await up()
  await helm.detach()
  await tap(1039)
  await check(57)
  assert.equal(await field(192),1)
  await snap('clearance')
  await size(844,390)
  await restore('armed',1)
  for(const id of [99,106,1010])await tap(id)
  await snap('manta')
  await tap(1018)
  await tap(1020)
  await check(56)
  await snap('fire')
  const input=await page.context().newCDPSession(page)
  const b=await btn(1031).boundingBox()
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
  await btn(1039).waitFor({timeout:42000})
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await input.detach()
  await snap('win')
  await tap(1039)
  await scene(57)
  assert.equal(await field(12),1)
  await size(390,844)
  await restore('fresh',1)
  for(const id of [99,106,1010,1018,1023,1020])await tap(id)
  await check(56)
  await snap('mine')
  await tap(1038)
  await tap(1039)
  await scene(57)
  assert.equal(await field(20),1)
  assert.deepEqual(errors,[])
  console.log('PASS touch construction, rotating, radio rescue across offline reload, sustained fire and Navy withdrawal and Hush clearance')
} finally { await browser.close() }
