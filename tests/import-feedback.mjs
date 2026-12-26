// Run landing.mjs --fixtures first. Select a truncated file through Settings.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const save=readFileSync('build/land-berth.sav')
const parked=readFileSync('build/land-parked.sav')
async function test(width,height,touch=true){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(7500)
  page.on('filechooser',()=>{})
  if(!touch)await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:undefined})
    Object.defineProperty(navigator,'clipboard',{value:undefined})
  })
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  const feedback=page.locator('.feedback[role=status][aria-atomic=true]')
  const wait=()=>page.waitForTimeout(300)
  const click=async(x,y)=>{
    const canvas=await page.locator('#view canvas').boundingBox()
    await page.mouse.click(canvas.x+canvas.width*x/640,canvas.y+canvas.height*y/360)
  }
  const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),save.toString('base64'))
    await page.context().setOffline(true)
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    await wait()
    if(touch)await button(4).tap()
    else await click(105,276)
    await wait()
    async function check(kind,message){
      assert.equal(await feedback.getAttribute('data-kind'),kind)
      assert.ok((await feedback.textContent()).includes(message))
      if(!touch)return
      assert.equal((await page.locator('#deck').textContent()).includes(message),false)
      assert.ok(await feedback.evaluate(n=>n.scrollWidth===n.clientWidth&&n.scrollHeight===n.clientHeight))
      assert.ok(await page.locator('#shell button:visible').evaluateAll(nodes=>nodes.every(n=>{
        const r=n.getBoundingClientRect()
        return r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth
      })),width+' full touch targets')
    }
    await page.screenshot({path:'build/import-'+width+'.png'})
    await check('Caution','A VALID IMPORT REPLACES THE CURRENT LOCAL FLIGHT.')
    const before=touch?await button(9).boundingBox():null
    const [chooser]=await Promise.all([page.waitForEvent('filechooser',{timeout:5000}),
      touch?button(9).tap():click(285,204)])
    await chooser.setFiles({name:'broken.sav',mimeType:'application/octet-stream',buffer:save.subarray(0,-1)})
    await wait()
    await page.screenshot({path:'build/rejected-'+width+'.png'})
    assert.equal(await stored(),save.toString('base64'))
    await check('Blocked','INVALID SAVE. CURRENT FLIGHT KEPT.')
    if(touch)assert.deepEqual(await button(9).boundingBox(),before)
    // The title and Settings both have a footer. Back must hit the canvas.
    if(!touch){
      await click(320,280)
      await wait()
      assert.equal(await feedback.textContent(),'','Back must dismiss Settings at '+width)
      await click(105,276)
      await wait()
      await check('Caution','A VALID IMPORT REPLACES THE CURRENT LOCAL FLIGHT.')
      const canvas=await page.locator('#view canvas').boundingBox()
      await page.locator('#share').click()
      await page.locator('#copy').waitFor()
      const footer=await page.locator('#credits').boundingBox()
      assert.ok(footer.y>=canvas.y+canvas.height*294/360,'Keep Back and Pause controls clear')
      assert.ok(footer.x>=canvas.x+canvas.width*244/640,'Keep title key hints clear')
      const copy=await page.locator('#copy').boundingBox()
      assert.ok(copy.y+copy.height<canvas.y+canvas.height*51/360,'Keep the dialog clear')
      for(const selector of ['div','a[href^="mailto:"]','a[rel~=license]','#fullscreen','#share','#copy']){
        const box=await page.locator('#credits '+selector).boundingBox()
        assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
      }
    }
    const [retry]=await Promise.all([page.waitForEvent('filechooser',{timeout:5000}),
      touch?button(9).tap():click(285,204)])
    await retry.setFiles({name:'valid.sav',mimeType:'application/octet-stream',buffer:parked})
    await wait()
    assert.ok(!(await feedback.textContent()).includes('INVALID SAVE'))
    const report=touch?await page.locator('#deck .notice').innerText():
      await page.locator('#view canvas').getAttribute('aria-description')
    assert.match(report,/COAST .*TOUCHDOWN/)
    console.log('PASS rejected save, retained flight and valid retry',width,height)
  }finally{await page.close()}
}
try{
  for(const width of [640,720,800,960,1280])await test(width,width*9/16,false)
  for(const size of [[320,568],[568,320],[390,844],[844,390]])await test(...size)
}finally{await browser.close()}
