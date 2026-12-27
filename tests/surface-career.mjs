// TODO(G02): Check both careers and the outstanding physical, human and design gates against the whole roadmap.
// One uninterrupted career through two isolated, offline touch profiles.
// No fixture injection, save edits, clock overrides or game test hooks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const iris=process.argv.includes('--iris')
const width=iris?390:320,height=iris?844:568
const errors=[]
let page
const control=id=>page.locator('#deck [data-action="'+id+'"]')
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
const wait=()=>page.waitForTimeout(300)
const read=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
const tap=async id=>{await control(id).tap();await wait()}
const sequence=async(...ids)=>{for(const id of ids)await tap(id)}
const shot=name=>page.screenshot({path:'build/career-'+width+'-'+name+'.png'})
async function start(){
  page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(12500)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('filechooser',()=>{})
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),null)
}
function site(bytes){
  const at=excursionOffset(bytes)+2560
  return bytes.subarray(at,at+512)
}
try{
  await start()
  await sequence(2,iris?51:50,15,15,16,19)
  console.log('Offline departure',width)
  await page.waitForSelector('#shell[data-mode=berth]',{timeout:180000})
  await tap(15)
  await page.waitForTimeout(3500)
  const delivery=await read()
  assert.deepEqual([52,56,60].map(p=>delivery.readUInt32LE(p)),[0,0,5])
  console.log('Five cells consumed')
  await sequence(99,101,111,114,115,930,931)
  await page.locator('.landing-time').tap()
  await wait()
  await control(970).waitFor({timeout:180000})
  await shot('parked')
  await sequence(970,972)
  const use=label=>control(971).filter({hasText:label}).waitFor({timeout:90000})
  await use(/sample/i)
  await sequence(971,972)
  await use(/unload/i)
  await sequence(971,971)
  console.log('Sample delivered and rover stowed')
  await sequence(938,950,958)
  await page.setViewportSize({width:height,height:width})
  await wait()
  const box=await page.locator('#view canvas').boundingBox()
  await page.touchscreen.tap(box.x+215*box.width/640,box.y+190*box.height/360)
  await wait()
  await sequence(950,957)
  await page.waitForFunction(()=>/BUILT\s+2\s+OF\s+2/.test(document.querySelector('.brief')?.textContent))
  await shot('built')
  await sequence(958,949,939)
  const [file]=await Promise.all([page.waitForEvent('download'),tap(8)])
  const bytes=readFileSync(await file.path())
  assert.deepEqual([...site(bytes).subarray(293,296)],[2,2,2])
  await page.close()
  await start()
  await tap(4)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),control(9).tap()])
  await dialog.setFiles({name:'sunwake.sav',mimeType:'application/octet-stream',buffer:bytes})
  await control(938).waitFor()
  await page.reload()
  await ready()
  assert.deepEqual(site(await read()),site(bytes))
  await sequence(1,938)
  await page.waitForFunction(()=>/BUILT\s+2\s+OF\s+2/.test(document.querySelector('.brief')?.textContent))
  await shot('restored')
  if(process.argv.includes('--facility')){
    assert.equal(site(bytes)[362],2,'field analysis survived the transfer')
    await page.setViewportSize({width:height,height:width})
    await wait()
    await tap(958)
    // Floor plan centres are 29 logical pixels apart. Build around E4.
    for(const [x,y,tool] of [[214,161,953],[243,190,954],[214,219,955]]){
      const grid=await page.locator('#view canvas').boundingBox()
      await page.touchscreen.tap(grid.x+x*grid.width/640,grid.y+y*grid.height/360)
      await wait()
      await sequence(tool,950)
    }
    await tap(957)
    await page.waitForFunction(()=>/BUILT\s+5\s+OF\s+5/.test(document.querySelector('.brief')?.textContent))
    await shot('facility')
    await sequence(949,980,981,983,985)
    await control(986).waitFor()
    await shot('staffed')
    await sequence(949,939)
    const [order]=await Promise.all([page.waitForEvent('download'),tap(8)])
    const funded=site(readFileSync(await order.path()))
    assert.deepEqual([...funded.subarray(293,296)],[5,5,5])
    assert.equal(funded.readUInt32LE(364),iris?2:1)
    assert.equal(funded.readUInt32LE(372),1)
    assert.equal(funded.readUInt32LE(376),1)
    console.log('PASS staffed Coast, one ore reserved',width)
    await tap(1)
    await tap(936)
    await control(1181).waitFor({timeout:150000})
    await sequence(1181,100,100,1120)
    // Only ordinary ship flight advances the recorder. Stay near Kestrel.
    await page.waitForTimeout(16000)
    await page.getByRole('button',{name:'Pause',exact:true}).tap()
    await wait()
    const [reading]=await Promise.all([page.waitForEvent('download'),tap(8)])
    const done=readFileSync(await reading.path())
    const recorder=excursionOffset(done)+2048
    assert.equal(done.readUInt32LE(recorder+4),720)
    assert.equal(site(done).readUInt32LE(372),0)
    assert.deepEqual([52,56,60].map(p=>done.readUInt32LE(p)),[0,0,5])
    console.log('PASS flight used the ore and completed 720 ticks',width)
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline touch career, pad and corridor retained',width)
}catch(error){
  if(page&&!page.isClosed()){
    console.error((await page.locator('#deck').innerText()).slice(0,480))
    await shot('failed')
  }
  throw error
}finally{await browser.close()}
