// Run landing.mjs --fixtures, then test the installed game offline.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function test(width,height,phone=true){
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err.message))
  const snap=id=>page.screenshot({path:'build/panel-'+id+'-'+width+'.png'})
  const control=id=>page.locator('[data-action="'+id+'"]')
  const tap=async(...ids)=>{for(const id of ids)await control(id).tap()}
  const banner=page.locator('.feedback[role=status][aria-atomic=true]')
  async function check(kind,part){
    await banner.filter({hasText:part}).waitFor({state:'attached'})
    assert.equal(await banner.getAttribute('data-kind'),kind)
    if(!phone)return
    assert.ok(await banner.evaluate(node=>{
      const r=node.getBoundingClientRect()
      return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
        node.scrollHeight===node.clientHeight&&node.scrollWidth===node.clientWidth
    }),kind+' receipt visible')
    assert.ok(!(await page.locator('#deck').textContent()).includes(part),'receipt repeated in deck')
  }
  async function click(x,y){
    const c=page.locator('#view canvas')
    const b=await c.boundingBox()
    await c.click({position:{x:b.width*x/640,y:b.height*y/360}})
    await page.waitForTimeout(240)
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    if(phone)await tap(4)
    else await click(105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),phone?tap(9):click(285,204)])
    await chooser.setFiles(resolve(process.env.SAVE_DIR||'build','land-berth.sav'))
    if(!phone){
      await page.waitForTimeout(350)
      await page.keyboard.press('KeyB')
      await check('Info','SURVEY SITES')
      for(const xy of [[354,333],[314,332],[385,165],[64,339]])await click(...xy)
      await check('Blocked','MINE ORE FIRST')
      await snap('desktop')
      return
    }
    await tap(99,102,142)
    await check('Blocked','MINE MORE ORE')
    assert.equal(await page.locator('#deck details[open]').count(),0)
    await snap('research')
    await tap(100,106,261)
    await check('Blocked','MORE CR NEEDED')
    // Grayscale can leave the clipped preview taking touches on the right.
    // Check both the menu entry and the actual order under the filter.
    const vision=width>height?await page.context().newCDPSession(page):null
    if(vision){
      await vision.send('Emulation.setEmulatedVisionDeficiency',{type:'achromatopsia'})
      const entry=control(1010)
      await entry.scrollIntoViewIfNeeded()
      assert.ok(await entry.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b
      }),'Build Ship entry must receive its own tap')
    }
    await tap(1010,1014)
    await check('Info','BACK DISCARDS DRAFT')
    const build=control(1016)
    await build.scrollIntoViewIfNeeded()
    const before=await build.boundingBox()
    const point=[before.x+before.width/2,before.y+5]
    // A report inserted in the brief used to push Mount under the thumb.
    const action=()=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,point)
    assert.equal(await action(),'1016')
    await banner.evaluate(node=>{
      window.changes=0
      new MutationObserver(()=>window.changes++).observe(node,{childList:true,subtree:true})
    })
    await page.touchscreen.tap(...point)
    await page.waitForTimeout(180)
    await page.touchscreen.tap(...point)
    await check('Blocked','MINE ORE FIRST')
    await page.waitForTimeout(300)
    assert.equal(await action(),'1016')
    assert.deepEqual(await build.boundingBox(),before)
    assert.match(await control(1014).innerText(),/ION PULSE/)
    assert.equal(await page.evaluate(()=>window.changes),1,'duplicate announcement')
    if(vision){
      await vision.send('Emulation.setEmulatedVisionDeficiency',{type:'none'})
      await vision.detach()
    }
    await snap('build')
    await tap(1012,1013)
    await check('Danger','POWER OVERLOAD')
    await tap(1040,1041)
    await check('Blocked','MINE ORE FIRST')
    await snap('register')
    await tap(1047,1019)
    const repeat=async id=>{
      const target=control(id)
      await target.scrollIntoViewIfNeeded()
      const box=await target.boundingBox()
      const center=[box.x+box.width/2,box.y+box.height/2]
      await page.touchscreen.tap(...center)
      await page.waitForTimeout(180)
      await page.touchscreen.tap(...center)
      await page.waitForTimeout(200)
    }
    await repeat(260)
    await check('Success','ROOK FITTED')
    await control(262).waitFor()
    await snap('refit')
    await repeat(262)
    await check('Success','KIT RETURNED')
    await control(260).waitFor()
    await tap(1050)
    await page.waitForTimeout(410)
    await tap(1051)
    await check('Success','MANUAL SAVED')
    // Back can appear directly under the manual. Read the receipt
    // before deliberately leaving at the same physical position.
    await page.waitForTimeout(410)
    await control(1059).waitFor()
    await check('Success','MANUAL SAVED')
    await tap(1059,1010,1018,1021)
    await check('Blocked','FIT A PULSE')
    await tap(1029)
    await page.waitForTimeout(410)
    await tap(1019)
    await page.waitForTimeout(410)
    // The pinned returns on the yard and its parent share an action ID.
    // A repeat at the old position must not dismiss the new panel.
    const yard=page.locator('#shell[data-page="22"] .panel-return [data-action="100"]')
    const charter=page.locator('#shell[data-page="16"] .panel-return [data-action="100"]')
    const slot=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    const paid=await slot()
    const r=await yard.boundingBox()
    const pointBack=[r.x+r.width/2,r.y+r.height/2]
    await page.touchscreen.tap(...pointBack)
    await charter.waitFor()
    await page.touchscreen.tap(...pointBack)
    await page.waitForTimeout(410)
    assert.ok(await charter.isVisible())
    assert.equal(await slot(),paid)
    await charter.tap()
    await page.locator('#shell[data-page="1"]').waitFor()
    await page.waitForFunction(()=>!document.querySelector('.feedback').hasChildNodes())
  }catch(error){
    await snap('failed')
    throw error
  }finally{await page.close();assert.deepEqual(errors,[])}
}
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]])await test(w,h)
  await test(1280,720,false)
  console.log('PASS offline panel notices, stable Build double tap, single announcements and four layouts')
}finally{await browser.close()}
