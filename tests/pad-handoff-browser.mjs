// TODO(GF): Blocked. Verify the same nominated presentation across the pad qualification gates.
// Gate C. Use the paired round 191 captures from tests/pad-baseline.mjs.
// Hold a real press through touchdown. A replacement action must not inherit it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {charged} from './pad-charge.mjs'
import {digest,inspect} from './gate-d/protocol.mjs'
const directory=process.argv[2]
assert(directory,'Provide the paired capture directory')
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(slot,space){
  const desktop=space===null
  const [id,hash,width,height]=slot?
    ['P2','0c32545faf6b9b12020828ab3c33cbbeddb7a33f131fd12300f32c137a09955d',844,390]:
    ['P4','26517b2f36f08e0e07a235090e982b05102f65c5c75b6b77d9934796afe7a145',320,568]
  const bytes=readFileSync(join(directory,'return-'+slot+'-7.sav'))
  assert.equal(digest(bytes),hash)
  function arrival(actual){
    if(!process.argv.includes('--charging'))return inspect(id,actual,true)
    const control=readFileSync(join(directory,'return-'+slot+'-0.sav'))
    const expected=inspect(id,control,true)
    const elapsed=expected.tick-bytes.readUInt32LE(excursionOffset(bytes)+2428)
    assert(elapsed>0)
    assert.deepEqual(actual,charged(control,Math.min(10000,bytes.readUInt32LE(108)+2*elapsed)))
    return expected
  }
  const page=await browser.newPage({viewport:desktop?{width:640,height:360}:{width,height},isMobile:!desktop,hasTouch:!desktop})
  const client=await page.context().newCDPSession(page)
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>errors.push(e.message))
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  const saved=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes.toString('base64'))
    await page.context().setOffline(true)
    const network=[]
    page.on('response',r=>{if(r.ok()&&!r.fromServiceWorker())network.push(r.url())})
    assert((await page.reload()).fromServiceWorker())
    if(desktop){
      await page.locator('#status').waitFor({state:'hidden'})
      await page.waitForTimeout(210)
    }else await button(1).waitFor()
    assert.equal(digest(await saved()),hash)
    if(process.argv.includes('--gray')){
      await client.send('Emulation.setEmulatedVisionDeficiency',{type:'achromatopsia'})
      await page.emulateMedia({reducedMotion:'reduce'})
    }
    let contact
    if(desktop){
      await page.keyboard.press('Enter')
      await page.waitForFunction(()=>document.querySelector('#view canvas').getAttribute('aria-description')?.includes('LANDED'))
      contact=arrival(await saved())
      // Desktop still uses the WATT cursor. One Tab skips the inert receipt.
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await page.waitForFunction(offset=>{
        const raw=atob(localStorage.getItem('sunwake.flight'))
        return raw.charCodeAt(offset)===6
      },excursionOffset(bytes)+2424)
    }else{
      await button(1).tap()
      const manual=button(934)
      await manual.waitFor()
      assert.match(await manual.innerText(),/manual/i)
      if(space){
        await manual.focus()
        await page.keyboard.down('Space')
      }else{
        const {x,y,width:w,height:h}=await manual.boundingBox()
        await touch('touchStart',{id:1,x:x+w/2,y:y+h/2})
      }
      await button(938).waitFor()
      contact=arrival(await saved())
      if(space)await page.keyboard.up('Space')
      else await touch('touchEnd')
      await page.waitForTimeout(200)
      assert.equal(await page.locator('.held').count(),0)
      await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(250)
      assert.match(await page.locator('#deck .notice').innerText(),/LANDED/)
      const works=button(938)
      // Traverse the new DOM after rotation. Never click through an overlay
      // or repair a lost focus programmatically before the fresh activation.
      const count=await page.locator('button:visible,a:visible').count()
      for(let i=0;i<=count&&!await works.evaluate(n=>n===document.activeElement);i++)
        await page.keyboard.press('Tab')
      assert(await works.evaluate(n=>{
        const r=n.getBoundingClientRect()
        return document.activeElement===n&&n.isConnected&&r.width>=44&&r.height>=44&&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===n
      }))
      if(space)await page.keyboard.press('Enter')
      else {
        // A locator may move the tap to another visible part of the button.
        // Exercise the same physical centre whose hit target we checked.
        const r=await works.boundingBox()
        await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
      }
      await button(949).waitFor()
    }
    const editor=await saved()
    assert.deepEqual(editor.subarray(-1032,-8),bytes.subarray(-1032,-8))
    assert.deepEqual(errors,[])
    assert.deepEqual(network,[])
    console.log('PASS',desktop?'desktop Tab':space?'held Space, rotate':'held touch, rotate',contact.site,contact.tick,'fresh Site Works, both sites unchanged')
  }finally{await page.close()}
}
try{
  await run(0,null)
  for(const slot of [0,1])for(const space of [false,true])await run(slot,space)
}finally{await browser.close()}
