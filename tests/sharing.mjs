// The link preview must work before the browser runs any game scripts.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const site='https://sunwake.quest/'
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
try {
  const crawler=await browser.newPage({javaScriptEnabled:false})
  const response=await crawler.goto(url)
  assert.equal(response.status(),200)
  assert.doesNotMatch(response.headers()['x-robots-tag']||'',/noindex/i)
  assert.match(await crawler.title(),/^Sunwake Quest/)
  const meta=key=>crawler.locator('meta[name="'+key+'"],meta[property="'+key+'"]').first().getAttribute('content')
  assert.equal(await crawler.locator('link[rel=canonical]').getAttribute('href'),site)
  assert.equal(await meta('og:url'),site)
  assert.match(await meta('description'),/Sunwake Quest/)
  assert.match(await meta('copyright'),/Sendanor · info@sendanor.fi/)
  const data=JSON.parse(await crawler.locator('script[type="application/ld+json"]').textContent())
  assert.equal(data['@type'],'VideoGame')
  assert.equal(data.author.email,'info@sendanor.fi')
  assert.equal(data.url,site)
  assert.equal(data.license,site+'license.txt')
  assert.equal(await crawler.locator('link[rel=license]').getAttribute('href'),'./license.txt')
  const license=await crawler.request.get(new URL('license.txt',url).href)
  assert.equal(license.status(),200)
  assert.equal(await license.text(),readFileSync('LICENSE','utf8'))
  assert.equal(await meta('twitter:card'),'summary_large_image')
  assert.equal(await meta('twitter:image'),data.image[0])
  for(const [i,[width,height]] of [[1200,630],[800,800]].entries()){
    const property=key=>crawler.locator('meta[property="og:image'+key+'"]').nth(i).getAttribute('content')
    const link=await property('')
    assert.equal(link,data.image[i])
    assert.ok(link.startsWith(site))
    assert.ok((await property(':alt')).length>15)
    assert.equal(+await property(':width'),width)
    assert.equal(+await property(':height'),height)
    const name=link.slice(site.length)
    const r=await crawler.request.get(new URL(name,url).href)
    assert.equal(r.status(),200)
    assert.match(r.headers()['content-type'],/image\/png/)
    const png=await r.body()
    assert.ok(png.equals(readFileSync('dist/'+name)))
    assert.equal(png.readUInt32BE(16),width)
    assert.equal(png.readUInt32BE(20),height)
  }
  await crawler.close()
  for(const mobile of [false,true]){
    const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:844}:{width:1280,height:720}})
    await page.addInitScript(()=>Object.defineProperty(navigator,'share',{
      value:async data=>{window.shared=data}
    }))
    await page.goto(url)
    await page.locator('#share').waitFor({timeout:8000})
    await page.waitForTimeout(500)
    const credit=page.locator('#credits a[href="mailto:info@sendanor.fi"]')
    assert.ok(await credit.isVisible())
    const terms=page.locator('#credits a[rel~=license]')
    assert.ok(await terms.isVisible())
    assert.equal(await terms.innerText(),'FSL-1.1-MIT')
    assert.equal(await terms.getAttribute('href'),'./license.txt')
    assert.equal(await credit.innerText(),'info@sendanor.fi')
    await page.screenshot({path:'build/credits-'+(mobile?'phone':'desktop')+'.png'})
    if(mobile)await page.tap('#share')
    else await page.click('#share')
    assert.deepEqual(await page.evaluate(()=>window.shared),{title:'Sunwake Quest',url:site})
    if(mobile)await page.locator('[data-action="2"]').tap()
    else await page.mouse.click(210,344)
    await page.locator('#credits').waitFor({state:'hidden',timeout:3000})
    await page.close()
  }
  console.log('PASS static sharing metadata, preview PNGs, publisher, contact and share payload',url)
}finally{await browser.close()}
