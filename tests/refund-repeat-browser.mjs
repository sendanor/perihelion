// Run camp.mjs --fixtures. Keep Building must never add a draft module
// when a second finger tap lands in the retired review button's slot.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const raw=readFileSync('build/camp-unfinished.sav','base64')
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const notice=page.locator('#deck .feedback[data-kind="Caution"]')
  const state=async()=>{
    const bytes=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    assert.equal(bytes[28],9)
    // The genuine fixture is the second surveyed camp in the v9 wrapper.
    // The construction clock advances after Keep, so compare only the
    // order, owned plots and ore rather than the live timer or checksum.
    const camp=bytes.length-520
    return {ore:bytes.readUInt32LE(excursionOffset(bytes)+2304-6980+24),
      placed:bytes[camp+293],paid:bytes[camp+294],
      plots:bytes.subarray(camp,camp+64).toString('hex')}
  }
  async function point(id){
    const b=await button(id).boundingBox()
    assert(b&&b.width>=44&&b.height>=44&&b.y>=0&&b.y+b.height<=height)
    return [b.x+b.width/2,b.y+b.height/2]
  }
  const hit=pt=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action??null,pt)
  try {
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(raw=>localStorage.setItem('sunwake.flight',raw),raw)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    await button(1).tap();await button(938).tap()
    await button(959).waitFor()
    // E4 is occupied. Select the viable, connected E5 corridor instead,
    // where an unintended Add really would change the draft.
    await page.keyboard.press('w')
    await page.waitForFunction(()=>document.querySelector('[data-action="950"]')?.classList.contains('primary'))
    const before=await state()
    assert.equal(before.ore,9)
    assert.equal(before.placed,2)
    assert.equal(before.paid,2)
    const review=await point(959)
    await page.touchscreen.tap(...review)
    await notice.waitFor()
    await page.touchscreen.tap(...review)
    assert.equal(await notice.count(),1,'repeating Review Work must keep the review open')
    assert.deepEqual(await state(),before)
    const keep=await point(960)
    const input=await page.context().newCDPSession(page)
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:keep[0],y:keep[1]}]})
    await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    await page.waitForTimeout(100)
    assert.equal(await notice.count(),1,'cancelled Keep must leave the review intact')
    assert.deepEqual(await state(),before)
    await input.detach()
    await page.touchscreen.tap(...keep)
    await button(950).waitFor()
    // Check every tap of a burst rather than only the first duplicate.
    // Older builds accidentally place the extra corridor on the first.
    for(let i=0;i<3;i++){
      await page.touchscreen.tap(...keep)
      await page.waitForTimeout(180)
      assert.deepEqual(await state(),before,'repeated Keep Building must not silently add construction to the draft')
    }
    await page.waitForTimeout(400)
    assert.equal(await hit(keep),'950','original Keep point overlaps viable Add in the editor')
    await page.touchscreen.tap(...keep)
    await page.waitForFunction(()=>{
      const b=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      return b[b.length-520+293]===3
    })
    const added=await state()
    assert.equal(added.placed,3,'deliberate Add after the burst remains available')
    assert.equal(added.paid,2)
    assert.equal(added.ore,9)
    assert.notEqual(added.plots,before.plots)
    assert.deepEqual(errors,[])
    console.log('PASS offline Keep review, cancel, repeat and deliberate Add',width,height)
  } finally {await page.close()}
}
try {
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]])await run(w,h)
} finally {await browser.close()}
