// Local/offline rendering of the actual advisory. Generate the return
// fixtures with tests/return-fuel.mjs --fixtures before running this check.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createRequire} from 'node:module'
import {excursionOffset,reseal} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const warm=Buffer.from(file('build/return-first-0.sav'))
// A valid hot-input control, rendered by WATT and cold restored. It is not
// a new shield or hazard mechanic and the packed bytes cannot change heat.
const hot=Buffer.from(warm), at=excursionOffset(hot)+2304
hot.writeDoubleLE(2500,at+104)
reseal(hot)
const dry=file('build/return-pad-0.sav')

async function check(name,bytes,size,expected,mobile){
  const page=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(12000)
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const save=bytes.toString('base64')
  const ax=mobile?null:await page.context().newCDPSession(page)
  await page.goto(url)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.addInitScript(data=>{
    if(!sessionStorage.returnHeatSeeded){
      localStorage.setItem('sunwake.flight',data)
      sessionStorage.returnHeatSeeded='1'
    }
  },save)
  for(let n=0;n<2;n++){
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),save)
    if(n===0)continue
    if(mobile)await control(1).tap();else await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    const verify=async()=>{
      const report=mobile?await page.locator('#deck .notice').innerText():
        (await ax.send('Accessibility.getFullAXTree')).nodes.find(n=>n.role.value==='Canvas')?.description?.value
      assert(report,'No landing report')
      assert.match(report.replace(/\s+/g,' '),expected)
      if(name.includes('citation'))assert.match(report,/CITATION.*HULL DAMAGED/)
      if(mobile){
        assert(await control(998).isVisible(),'manual lift must remain visible')
        assert(await control(936).isVisible(),'guided lift must remain visible')
        const fit=await page.locator('#deck .notice').evaluate(e=>({h:e.clientHeight,scroll:e.scrollHeight,w:e.clientWidth,scrollW:e.scrollWidth}))
        assert(fit.scroll<=fit.h+2 && fit.scrollW<=fit.w+2,'clipped landing report '+JSON.stringify(fit))
      }
      console.log('PASS',name,page.viewportSize(),report.replace(/\s+/g,' '))
    }
    await verify()
    if(mobile){
      await page.setViewportSize({width:size.height,height:size.width})
      await page.waitForTimeout(300)
      await verify()
    }
  }
  await page.close()
}
try{
  if(process.argv.includes('--citation')){
    // tower.mjs --fixtures supplies a real unfiled final. Fly it to
    // contact using the existing game, then check both reports together.
    const {continueSave,snapshot}=await import('./game-io.mjs')
    const {stage}=await import('./lander-state.mjs')
    const wasm=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
    for(const [site,width,height] of [['coast',320,568],['cape',390,844]]){
      const g=new WebAssembly.Instance(wasm).exports
      continueSave(g,file('build/tower-'+site+'.sav'))
      for(let n=0;n<2000&&stage(g)===1;n++)g.update(0)
      assert.equal(stage(g),3)
      assert.ok(g.tower_breach())
      await check('touch citation '+site,Buffer.from(snapshot(g)),{width,height},/AUTO LIFT \/ FUEL OK LIFT PEAK \d+/,true)
    }
  }else{
    await check('desktop hot control',hot,{width:640,height:360},/AUTO LIFT \/ FUEL OK PEAK >2000 2500/,false)
    await check('touch hot control',hot,{width:320,height:568},/AUTO LIFT \/ FUEL OK PEAK >2000 2500/,true)
    await check('touch incomplete return',dry,{width:390,height:844},/AUTO LIFT \/ NOT ENOUGH FUEL PEAK UNKNOWN/,true)
  }
}finally{await browser.close()}
