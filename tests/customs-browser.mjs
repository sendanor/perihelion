// Follow a single unarmed pilot from the landing pad to the next berth
// through the actual phone deck. Generate saves with customs.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(25000)
const button=id=>page.locator('#deck [data-action="'+id+'"]')
const tap=async id=>{await button(id).tap();await page.waitForTimeout(300)}
const snap=name=>page.screenshot({path:'build/customs-'+name+'.png'})
const state=async values=>page.waitForFunction(values=>{
  const save=localStorage.getItem('sunwake.flight')
  if(!save)return false
  const bytes=Uint8Array.from(atob(save),c=>c.charCodeAt(0))
  const data=new DataView(bytes.buffer,bytes.length-4100)
  return Object.entries(values).every(([offset,value])=>data.getUint32(Number(offset),true)===value)
},values)
try {
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await tap(4)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
  await dialog.setFiles(resolve('build/customs-1.sav'))
  await button(1006).waitFor()
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(400)
    await tap(1006)
    await snap('choice-'+width)
    assert.match(await page.locator('#deck .notice').textContent(),/POLICE.*4 CR/)
    assert.ok(await page.locator('#deck .notice,#deck button').evaluateAll(nodes=>
      nodes.every(el=>el.clientHeight>=el.scrollHeight && el.clientWidth>=el.scrollWidth)))
    await tap(1007)
    await state({3948:0,3952:0,3616:0})
  }
  await tap(1006)
  await tap(1008)
  await state({3948:1,3952:1,3616:1})
  await snap('warrant')
  await tap(936)
  await button(1181).waitFor({timeout:110000})
  await tap(1181)
  await tap(100) // Survey sites → Frontier
  await tap(100) // Frontier → berth
  await tap(15)
  await tap(53)
  await tap(84)
  await tap(16)
  await tap(19)
  await page.locator('#patrol.alert').waitFor({timeout:45000})
  assert.match(await page.locator('#patrol').innerText(),/COAST POLICE/)
  await state({3936:1,3952:1,3616:1})
  await snap('outbound')
  await tap(1038)
  await tap(1039)
  await state({3936:4,3948:1,3952:0,3616:0})
  await tap(19)
  await page.waitForSelector('#shell[data-mode=berth]',{timeout:50000})
  await state({3936:0,3948:1,3952:0,3616:0})
  await snap('cleared')
  assert.deepEqual(errors,[])
  console.log('PASS offline Coast theft, liftoff, unarmed intercept, surrender and arrival')
} catch(error) {
  await snap('failure')
  throw error
} finally {await browser.close()}
