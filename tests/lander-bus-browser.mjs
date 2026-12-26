// Run lander-bus.mjs --fixtures, then serve dist locally.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const crew of [1,3]){
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
    page.setDefaultTimeout(15000)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const bytes=readFileSync('build/bus-'+crew+'.sav','base64')
    const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await stored(),bytes)
    await button(1).tap()
    await button(1131).tap()
    await button(1132).waitFor()
    const note=page.locator('.brief')
    const status=await note.innerText()
    assert.match(status,new RegExp('POWER % [0-9]+ CREW '+crew))
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(300)
      await page.screenshot({path:'build/bus-'+crew+'-'+width+'.png'})
      assert.equal(await note.innerText(),status)
      const metrics=await note.locator('.line-170').evaluate(n=>{
        const r=n.getBoundingClientRect(),p=n.parentElement.getBoundingClientRect()
        return [r.top>=p.top,r.bottom<=p.bottom,n.scrollWidth<=n.clientWidth+1]
      })
      assert.deepEqual(metrics,[true,true,true],width+' px')
      console.log('PASS tower pause',width,status.match(/POWER %.*$/m)[0])
    }
    await button(1132).tap()
    await button(1131).waitFor()
    await page.close()
  }
}finally{await browser.close()}
