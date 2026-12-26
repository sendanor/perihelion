// Run mayday.mjs and rescue-margin.mjs with --refusals first.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const reasons={
  intact:'HULL INTACT', kit:'FINCH KIT USED', funds:'NEED 1 FREE CR',
  full:'YOUR TANK IS FULL', depot:'FUEL DEPOT EMPTY', mist:'MIST ALLOCATION USED'
}
try{
  for(const phone of [true,false]){
    const viewport=phone?{width:320,height:568}:{width:640,height:360}
    for(const [name,reason] of Object.entries(reasons)){
      const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
      const client=await page.context().newCDPSession(page)
      const button=id=>page.locator('#deck [data-action="'+id+'"]')
      page.setDefaultTimeout(12000)
      await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      const bytes=readFileSync('build/refused-'+name+'.sav','base64')
      await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),bytes)
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      if(phone){
        await button(1).tap()
        await button(1139).tap()
        await button(1143).waitFor()
      }else{
        await watchFrame(page)
        await page.keyboard.press('Enter')
        await page.waitForTimeout(200)
        await page.keyboard.press('KeyY')
      }
      for(const size of phone?[viewport,{width:568,height:320}]:[viewport]){
        await page.setViewportSize(size)
        await page.waitForTimeout(240)
        const tree=await client.send('Accessibility.getFullAXTree')
        const ax=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
        const visible=phone?await page.locator('#deck .brief').innerText():await frameText(page)
        for(const report of [visible,ax]){
          const text=report.replace(/\s+/g,' ')
          assert.ok(text.includes(reason),name+' '+size.width+' '+text.slice(0,600))
          assert.match(text,/CHOOSE ANOTHER SHIP/)
          assert.doesNotMatch(text,/PILOT APPROVAL REQUIRED|RESUME FLIGHT TO WAIT/)
        }
        assert.equal(await button(1144).count(),0)
      }
      if(phone)await button(1143).tap()
      await page.close()
      console.log('PASS',name,phone?'touch + rotation':'keyboard')
    }
  }
}finally{await browser.close()}
