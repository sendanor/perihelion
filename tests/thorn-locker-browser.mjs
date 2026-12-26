// Run thorn-locker.mjs --fixtures, then serve dist/ on a fresh origin.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const [width,height,founder] of [[320,568,0],[390,844,1],[1280,720,1]]){
    const touch=width<640
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.setDefaultTimeout(7500)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    const bytes=readFileSync('build/thorn-build-'+founder+'.sav','base64')
    const offset=excursionOffset(Buffer.from(bytes,'base64'))
    const ore=offset-4096-580+24
    const identity=(founder+1)*256
    async function check(held,free){
      await page.waitForFunction(({offset,held,ore,free})=>{
        const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
        const v=new DataView(bytes.buffer)
        return v.getUint32(offset+4064,true)===held && v.getUint32(ore,true)===free
      },{offset,held,ore,free})
    }
    const key=async name=>{await page.keyboard.press(name);await page.waitForTimeout(140)}
    async function resume(expected){
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      assert.equal(await save(),expected)
      if(touch)await button(1).tap()
      else await key('Enter')
    }
    async function choose(id,status){
      if(touch){
        const b=button(id)
        await b.waitFor()
        const text=page.locator('.brief').filter({hasText:status})
        await text.waitFor()
        assert.match((await text.innerText()).replace(/\s+/g,' '),/CHAMBER AHEAD CM 400 OUT OF REACH/)
        assert(await text.evaluate(el=>{
          const rect=el.getBoundingClientRect()
          return rect.y>=0&&rect.bottom<=innerHeight&&el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth
        }),'chamber status remains visible')
        const bounds=await b.boundingBox()
        assert(bounds.height>=44&&bounds.width>=44&&bounds.y>=0&&bounds.y+bounds.height<=page.viewportSize().height)
        await page.screenshot({path:'build/thorn-bay-'+page.viewportSize().width+'-'+id+'.png'})
        await b.tap()
        await b.waitFor({state:'detached'})
        // A second tap in the old slot must not select a different transfer.
        await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2)
      }else{
        await key('Tab')
        await page.screenshot({path:'build/thorn-bay-'+width+'-'+id+'.png'})
        await key('Enter')
      }
    }
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(bytes=>localStorage.setItem('sunwake.flight',bytes),bytes)
    await page.context().setOffline(true)
    await resume(bytes)
    await choose(1228,'BUILD COST')
    await check(identity+2,10)
    if(touch)await page.setViewportSize({width:height,height:width})
    await choose(1229,'EMPTY')
    await check(identity+3,9)
    const loaded=await save()
    await resume(loaded)
    await choose(1230,'STORED')
    await check(identity+2,10)
    assert.deepEqual(errors,[])
    console.log('PASS offline locker, reload, retrieve',width,founder)
    await page.close()
  }
}finally{await browser.close()}
