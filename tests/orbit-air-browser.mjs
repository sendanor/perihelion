// Run orbit-air.mjs --fixtures, then serve dist locally.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const kind of ["air","suit","tether"]){
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
    page.setDefaultTimeout(15000)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const bytes=readFileSync('build/orbit-'+kind+'-3.sav','base64')
    const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await stored(),bytes)
    await button(1).tap()
    const note=page.locator('.brief')
    await note.waitFor()
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(300)
      await page.screenshot({path:'build/orbit-'+kind+'-'+width+'.png'})
      const status=await note.innerText()
      assert.match(status,kind==="tether"?/CABIN EMPTY .*SUIT AIR/:kind==='suit'?/SUIT AIR/:/LEAK \/ AIR SEC/)
      const metrics=await note.evaluate(n=>{
        const row=[...n.children].find(r=>/SUIT AIR|LEAK/.test(r.innerText))
        const b=row.getBoundingClientRect(),c=n.getBoundingClientRect()
        return [b.right,c.right,b.bottom,c.bottom]
      })
      assert(metrics[0]<=metrics[1]+1&&metrics[2]<=metrics[3]+1,kind+' '+width+' '+metrics)
      console.log('PASS',kind,width)
    }
    await page.close()
  }
}finally{await browser.close()}
