// Use the same real collision and suit records as mayday-browser --repair.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const kind of ['leak','suit']){
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
    page.setDefaultTimeout(16000)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const bytes=readFileSync('build/life-'+kind+'.sav','base64')
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
    for(const id of [1,1139,1141])await button(id).tap()
    const note=page.locator('#deck .brief')
    await note.filter({hasText:'FUEL ONLY'}).waitFor()
    await button(1141).tap()
    const forecast=kind==='leak'?'BEFORE SUITS':'SUITS FIRST'
    for(const step of ['dispatch','offer']){
      if(step==='offer'){
        await button(1142).tap()
        await page.waitForFunction(()=>{
          const raw=atob(localStorage.getItem('sunwake.flight'))
          return raw.charCodeAt(28)===8&&raw.charCodeAt(raw.length-8)===7&&raw.charCodeAt(raw.length-84)===3
        })
        await button(1139).tap()
        await button(1144).waitFor()
        assert.match(await note.innerText(),/1 KIT.*1 CR[\s\S]*PILOT APPROVAL REQUIRED/)
      }
      await note.filter({hasText:forecast}).waitFor()
      for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(200)
        await page.screenshot({path:'build/margin-'+kind+'-'+step+'-'+width+'.png'})
        const bounds=await note.evaluate(n=>{
          const b=n.getBoundingClientRect()
          return b.top>=0&&b.bottom<=innerHeight+.5&&n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1
        })
        assert.ok(bounds,kind+' '+step+' '+width)
      }
    }
    if(process.argv.includes('--keyboard')){
      await page.setViewportSize({width:390,height:844})
      await page.waitForFunction(()=>innerHeight===844 && document.querySelector('#deck [data-action="1144"]')?.getBoundingClientRect().bottom>390)
      await button(1144).click({trial:true})
      const focus=id=>page.waitForFunction(id=>document.activeElement.matches('#deck [data-action="'+id+'"]:focus-visible'),id)
      const before=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      await page.keyboard.press('Tab')
      await focus(1140)
      await page.keyboard.press('Tab')
      await focus(1143)
      await page.keyboard.press('ArrowRight')
      await focus(1144)
      // Moving away before releasing Space must cancel consent.
      await page.keyboard.down('Space')
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.up('Space')
      await focus(1143)
      await page.keyboard.press('Tab')
      await focus(1144)
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
      await page.screenshot({path:'build/finch-focus-'+kind+'.png'})
      await page.keyboard.press(kind==='leak'?'Space':'Enter')
    }else await button(1144).tap()
    await page.locator('.life-support [role=status]').filter({hasText:'Air loop OK'}).waitFor()
    console.log('PASS offline forecast and approved repair',kind)
    await page.close()
  }
}finally{await browser.close()}
