// After tests/register.mjs --fixtures and tests/fitters.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'

// Read requested journal words from one persisted snapshot. Callers own
// the field offsets and expectations, including after a change of helm.
function registryWords(page,...offsets){
  return page.evaluate(offsets=>{
    const raw=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
    const record=new DataView(raw.buffer,raw.length-4100+3780)
    return offsets.map(offset=>record.getUint32(offset,true))
  },offsets)
}

async function desktop(){
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  await p.goto(url)
  await p.waitForSelector('#status',{state:'hidden'})
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await p.context().setOffline(true)
  await p.waitForTimeout(600)
  const canvas=p.locator('#view canvas')
  const box=await canvas.boundingBox()
  async function click(x,y=336,count=1){
    for(let i=0;i<count;i++){
      await p.mouse.click(box.x+x*box.width/640,box.y+y*box.height/360)
      await p.waitForTimeout(99)
    }
    await p.waitForTimeout(350)
  }
  async function ownership(title,helm=0){
    const registers=await registryWords(p,4,0)
    assert.deepEqual(registers,[title,helm])
  }
  const menu=(x,y)=>canvas.click({position:{x:box.width*x/640,y:box.height*y/360}})
  await menu(105,276)
  await p.waitForTimeout(420)
  const [picker]=await Promise.all([p.waitForEvent('filechooser'),menu(285,204)])
  await picker.setFiles(resolve('build/register-yard.sav'))
  await p.waitForTimeout(550)
  await p.keyboard.press('KeyB')
  await p.waitForTimeout(300)
  await click(354,333)
  await click(314,332)
  await click(243,336,3)
  await ownership(0)
  await click(96,336,3)
  await ownership(1)
  await click(492,336,3)
  await ownership(1)
  await canvas.screenshot({path:'build/registry-desktop-confirm.png'})
  await click(368,336,3)
  await ownership(2)
  await click(96,336,3)
  await ownership(1)
  await click(334,336,3)
  await ownership(1,1)
  await p.close()
  console.log('PASS offline mouse triple clicks, commission, offer, confirmation, buyback and boarding')
}
try {
  if(process.argv.includes('--mouse'))await desktop()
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
  const field=async offset=>(await registryWords(page,offset))[0]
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
  if(process.argv.includes('--edges')){
    for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
      await size(w,h)
      await restore('register-yard',1)
      await register()
      const repeat=async(id,next,owner,atHelm=0)=>{
        await btn(id).waitFor()
        const box=await btn(id).boundingBox()
        assert.ok(box.y>=0 && box.y+box.height<=h && box.height>=44,id+' visible')
        const touch=async(x,y)=>{await page.touchscreen.tap(box.x+x,box.y+y);await wait(260)}
        await touch(box.width/2,4)
        await btn(next).waitFor()
        for(const x of [box.width/2,4,box.width-4])await touch(x,4)
        assert.equal(await field(4),owner,id+' ownership')
        assert.equal(await field(0),atHelm,id+' helm')
        await btn(next).waitFor()
      }
      await repeat(1041,1043,1)
      await page.locator('#deck').evaluate(deck=>deck.scrollTop=deck.scrollHeight)
      await wait(180)
      await repeat(1043,1044,1)
      await snap('offer-'+w)
      await repeat(1044,1045,2)
      await repeat(1045,1042,1)
      await repeat(1042,1043,1,1)
      await check(58)
      console.log('PASS register top edges and corners',w,h)
    }
    await size(390,844)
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
  // Read each new price before buying. The same-position burst and
  // held second press are checked separately in fitter-browser.mjs.
  for(const action of [1052,1053,1054,1055]){
    await tap(action)
    if(action!==1055)await wait(200)
  }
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
