import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const raw=readFileSync('build/land-berth.sav','base64')
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const measure=async()=>{
    const r=await button(100).boundingBox()
    const label=await button(100).innerText()
    const hit=await button(100).evaluate(b=>{
      const r=b.getBoundingClientRect()
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    return {r,label,hit}
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(()=>{const f=sessionStorage.getItem('exit-fixture');if(f){localStorage.setItem('sunwake.flight',f);sessionStorage.removeItem('exit-fixture')}})
    await page.evaluate(raw=>sessionStorage.setItem('exit-fixture',raw),raw)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    await button(1).tap();await button(99).tap()
    await button(100).waitFor()
    const initial=await measure()
    await page.screenshot({path:'build/exit-candidate-'+width+'.png'})
    const report=page.locator('#deck summary')
    await report.tap()
    await page.waitForTimeout(100)
    const expanded=await measure()
    console.log(width,height,'initial',initial,'expanded report',expanded)
    await page.screenshot({path:'build/exit-candidate-open-'+width+'.png'})
    // A scrollable exit is technically present but not immediately
    // usable. Require explicit wording and an on-screen touch target.
    assert(initial.r.height>=44&&initial.r.width>=44&&initial.r.y>=0&&initial.r.y+initial.r.height<=height&&initial.hit)
    assert.match(initial.label,/BACK TO SHIP/i)
    assert(expanded.r.y>=0&&expanded.r.y+expanded.r.height<=height&&expanded.hit)
    await page.locator('#deck').evaluate(el=>el.scrollTop=el.scrollHeight)
    const scrolled=await measure()
    assert(scrolled.r.y>=0&&scrolled.r.y+scrolled.r.height<=height&&scrolled.hit)
    await page.locator('#deck').evaluate(el=>el.scrollTop=0)
    await report.tap()
    const point=[initial.r.x+initial.r.width/2,initial.r.y+initial.r.height/2]
    const before=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
    await page.touchscreen.tap(...point)
    await page.waitForFunction(()=>document.querySelector('#shell').dataset.page==='1')
    const replacement=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,point)
    if(width===320)assert.equal(replacement,'1120')
    await page.touchscreen.tap(...point)
    await page.touchscreen.tap(...point)
    await page.waitForFunction(()=>document.querySelector('#shell').dataset.page==='1')
    assert.equal(await page.locator('#shell').getAttribute('data-mode'),'berth')
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
    console.log(width,height,'return burst safe, replacement',replacement)
    for(const [path,scene,parent,id,label] of [
      [[102],18,16,100,/BACK/i],[[104],20,16,100,/BACK/i],
      [[108],23,16,100,/BACK/i],[[108,294,295],29,28,100,/BACK/i],
      [[106,1010],55,22,1019,/BACK TO SHIPYARD/i],
      [[106,1010,1018],57,55,1029,/BACK TO SHIP DESIGN/i]
    ]){
      await page.evaluate(raw=>sessionStorage.setItem('exit-fixture',raw),raw)
      await page.reload();await page.waitForSelector('#status',{state:'hidden'})
      await button(1).tap();await button(99).tap()
      for(const step of path)await button(step).tap()
      await page.waitForFunction(scene=>document.querySelector('#shell').dataset.page===String(scene),scene)
      const b=button(id)
      assert.equal(await b.count(),1)
      assert.match(await b.innerText(),label)
      const r=await b.boundingBox()
      const hit=await b.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})
      assert(r.height>=44&&r.width>=44&&r.y>=0&&r.y+r.height<=height&&hit,JSON.stringify({scene,r,hit}))
      await b.tap()
      await page.waitForFunction(parent=>document.querySelector('#shell').dataset.page===String(parent),parent)
      console.log(width,height,'visible return',scene,parent)
    }
    assert.deepEqual(errors,[])
  } finally {await page.close()}
}
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]])await run(w,h)
}finally{await browser.close()}
