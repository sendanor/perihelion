// Stage pell-start.sav prepared by pell-lock.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(7500)
const button=id=>page.locator('#deck [data-action="'+id+'"]')
const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  const bytes=readFileSync('build/pell-start.sav','base64')
  await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),bytes)
  await page.context().setOffline(true)
  const resume=async()=>{
    assert((await page.reload()).fromServiceWorker())
    await ready()
    await button(1).tap()
  }
  await resume()
  for(const [w,h] of sizes){
    await page.setViewportSize({width:w,height:h})
    await button(1190).tap()
    await page.getByText('Pell contacts',{exact:false}).first().waitFor()
    const before=await save()
    assert.equal(await page.locator('.lane-list .reachable').count(),0)
    assert.equal(await page.locator('.lane-list small').filter({hasText:'Track only'}).count(),6)
    assert.doesNotMatch(await page.locator('#deck').innerText(),/Out of reach/i)
    await button(1191).tap()
    await page.waitForTimeout(300)
    const lock=page.locator('.route-lock')
    await page.screenshot({path:'build/pell-'+w+'.png'})
    assert.match(await lock.innerText(),/IBIS 01/i)
    assert.match(await page.locator('#deck').innerText(),/Use Match/i)
    assert.doesNotMatch(await page.locator('#deck').innerText(),/Out of reach/i)
    assert.equal(await button(16).isDisabled(),true)
    await page.getByRole('button',{name:'Pause',exact:true}).tap()
    await page.waitForSelector('#shell[data-page="2"]')
    assert.notEqual(await save(),before)
    await resume()
    await page.waitForTimeout(250)
    assert.match(await lock.innerText(),/IBIS 01/i)
    await button(1190).tap()
    await button(1197).tap()
    await page.waitForTimeout(200)
    assert.doesNotMatch(await lock.innerText(),/IBIS 01/i)
    console.log('PASS Pell lock, cold restore and release',w,h)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
