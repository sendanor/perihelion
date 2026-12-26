// Run node tests/veil.mjs --margin-fixture on the built game first.
// This complements the actual glyph, save, passage and reward checks.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const tap=async id=>page.locator('#deck [data-action="'+id+'"]').tap()
  const brief=page.locator('#deck .brief')
  const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const ready=()=>page.waitForSelector('#status',{state:'hidden'})
  const check=async (direct,detour)=>{
    const report=page.locator('#deck details.report')
    await report.waitFor()
    if(!await report.evaluate(el=>el.open))await report.locator('summary').tap()
    const line=margin=>margin<0?'RESERVE -\\s+'+(-margin):'RESERVE \\+\\s+'+margin
    const a='DIRECT '+line(direct),b='DETOUR '+line(detour)
    await page.waitForFunction(([a,b])=>{
      const report=document.querySelector('#deck .brief')?.innerText||''
      return new RegExp(a).test(report) && new RegExp(b).test(report)
    },[a,b]).catch(async err=>{
      throw Error(String(err)+'\nActual chart report: '+await brief.textContent())
    })
    const text=await brief.innerText()
    assert.match(text,new RegExp(a+'\\s*\\n'+b),'reserve labels belong on independent lines')
  }
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await tap(4)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
  await dialog.setFiles(resolve('build/veil-margin.sav'))
  await tap(99)
  await tap(108)
  await check(-10,5)
  await tap(287)
  await check(-22,-7)
  await page.waitForFunction(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight')||'')
    return raw.length>=4100 && new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer).getUint32(raw.length-4100+24,true)===1
  })
  const prior=await stored()
  await tap(289)
  await page.waitForFunction(()=>document.querySelector('#deck .brief')?.innerText.includes('UNSAFE RESERVE'))
  assert.equal(await stored(),prior)
  await page.reload()
  await ready()
  await tap(1)
  await tap(99)
  await tap(108)
  await check(-22,-7)
  await tap(286)
  await check(-12,3)
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await check(-12,3)
    await brief.scrollIntoViewIfNeeded()
    assert.equal(await brief.evaluate(el=>el.scrollWidth>el.clientWidth+1),false)
    await page.screenshot({path:'build/veil-margin-'+width+'x'+height+'.png'})
  }
  assert.equal(await page.evaluate(()=>navigator.onLine),false)
  assert.deepEqual(errors,[])
  console.log('PASS offline touch reserve labels, failed route, cold reload, repaired tank and four layouts')
}finally{await browser.close()}
