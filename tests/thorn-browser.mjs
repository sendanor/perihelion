// Run tests/orbits.mjs --thorn first. Stage only the pre-match flight.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const [width,height,route] of [[320,568,0],[390,844,1]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
    page.setDefaultTimeout(7500)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    const bytes=readFileSync('build/thorn-'+route+'.sav','base64')
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await save(),bytes)
    await button(1).tap()
    await button(1109).waitFor()
    assert.equal(await button(1220).count(),0)
    await button(1109).tap()
    await button(1220).waitFor()
    await page.waitForTimeout(300)
    const receipt=await save()
    assert.notEqual(receipt,bytes)
    await button(1220).tap()
    for(const viewport of [{width,height},{width:height,height:width}]){
      await page.setViewportSize(viewport)
      await button(1221).waitFor()
      await page.waitForTimeout(300)
      const report=page.locator('.brief')
      assert.match(await report.innerText(),/SURVEY ONLY.*(?:SUN|SHADOW) IN SEC\s+\d+.*ICEFALL BORES/is)
      await page.screenshot({path:'build/thorn-'+viewport.width+'.png'})
      for(const id of [1221,1110,1160,1112]){
        const r=await button(id).boundingBox()
        assert(r.width>=44&&r.height>=44&&r.y>=0&&r.y+r.height<=viewport.height,JSON.stringify(r))
      }
      assert.equal(await save(),receipt)
    }
    await button(1221).tap()
    await button(1220).waitFor()
    await button(1110).tap()
    await button(1103).waitFor()
    console.log('PASS offline Thorn match, scan, rotate and return plan',route)
    await page.close()
  }
}finally{await browser.close()}
