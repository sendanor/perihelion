// After tests/register.mjs --fixtures and tests/fitters.mjs --fixtures.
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
  const snap=name=>page.screenshot({path:'build/registry-'+name+'.png'})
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
    await picker.setFiles(resolve('build/'+name+'.sav'))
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
    return new DataView(raw.buffer).getUint32(raw.length-4100+3780+offset,true)
  },offset)
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  const yard=async()=>{
    await tap(99)
    await tap(106)
    await check(22)
  }
  const register=async()=>{
    await yard()
    await tap(1010)
    await check(55)
    await tap(1040)
    await check(58)
  }
  await restore('register-yard',1)
  await register()
  await snap('plans')
  await tap(1041)
  assert.equal(await field(4),1)
  await tap(1042)
  assert.equal(await field(0),1)
  await snap('first')
  await size(320,568)
  await check(58)
  await snap('small')
  await tap(1043)
  await check(58)
  await tap(1048)
  await size(568,320)
  await check(58)
  await tap(1043)
  await snap('sale')
  await tap(1044)
  assert.equal(await field(4),2)
  await page.reload()
  await ready()
  await tap(1)
  await scene(1)
  await register()
  await size(844,390)
  await check(58)
  assert.equal(await field(4),2)
  await snap('sold')
  await tap(1045)
  await tap(1042)
  assert.equal(await field(0),0)
  assert.equal(await field(72),2)
  await tap(1046)
  await size(390,844)
  await check(58)
  await snap('home')
  await tap(1047)
  await tap(1019)
  await check(22)
  await snap('yard')
  await restore('fit-haven',1)
  await yard()
  await tap(1050)
  await check(59)
  await snap('workshop')
  for(const action of [1052,1053,1054,1055])await tap(action)
  assert.equal(await field(120),3)
  assert.equal(await field(124),1)
  assert.equal(await field(128),1)
  await size(320,568)
  await check(59)
  await snap('patch')
  await tap(1059)
  await check(22)
  assert.deepEqual(errors,[])
  console.log('PASS touch commission, cancellation, sale, offline return, recovery and local Kite repair')
} finally { await browser.close() }
