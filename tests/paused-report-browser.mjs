// --excursions also uses pad-rover.mjs and orbit-air.mjs with --fixtures.
// Combined feature check. Use lander-bus.mjs --fixtures and orbits.mjs --thorn
// on a build that includes both experimental features. No save edits.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(name,tower){
  const page=await browser.newPage({viewport:{width:640,height:360}})
  const cdp=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const wait=async pattern=>page.waitForFunction(source=>new RegExp(source,'i').test(window.readHDFrame()),pattern.source,{timeout:25000})
  const description=async()=>{
    const tree=await cdp.send('Accessibility.getFullAXTree')
    const canvas=tree.nodes.find(n=>!n.ignored && n.role?.value==='Canvas')
    assert(canvas,'missing accessible canvas')
    return (canvas.description?.value||'').replace(/\s+/g,' ')
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    const bytes=readFileSync('build/'+name+'.sav','base64')
    await page.evaluate(data=>localStorage.setItem('sunwake.flight',data),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    await watchFrame(page)
    await wait(/CONTINUE/)
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
    await page.keyboard.press('Enter')
    if(['orbit-air-3','orbit-suit-3','thorn-healthy'].includes(name)){
      const alert=name==='orbit-air-3'?/LEAK .*AIR SEC \d+/:/CABIN EMPTY .*SUIT AIR/
      if(name==='thorn-healthy'){
        await wait(/FAST TIME/)
        assert.doesNotMatch(await description(),/AIR SEC|SUIT AIR/)
      }else{
        await wait(alert)
        assert.match(await description(),alert)
      }
      assert.doesNotMatch(await description(),/CLOCK|TICKS|FAST TIME/)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.querySelector('canvas').hasAttribute('aria-description'))
      assert.doesNotMatch(await description(),/AIR SEC|SUIT AIR/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'transfer warning and pause')
      return
    }
    if(name.startsWith('deck-')){
      await wait(/DRIVE ROVER/)
      await page.mouse.click(154,337)
      await wait(/BOARD/)
      assert.match(await description(),new RegExp('PAD '+name.at(-1)))
      assert.match(await description(),/BOARD/)
      await page.mouse.click(64,337)
      await wait(/DRIVE ROVER/)
      assert.doesNotMatch(await description(),/BRAKE TO BOARD|GUIDE TO SHIP/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'rover status, board and return')
      return
    }
    if(name.startsWith('orbit-tether')){
      await wait(/INSIDE THORN/)
      const report=await description()
      assert.match(report,/CABIN EMPTY .*SUIT AIR/)
      assert.match(report,/INSIDE THORN/)
      assert.match(report,/REEL BACK/)
      assert.doesNotMatch(report,/CLOCK/)
      await page.keyboard.press('Enter')
      await wait(/SCAN MOUTH/)
      assert.match(await description(),/CABIN EMPTY .*SUIT AIR/)
      assert.doesNotMatch(await description(),/INSIDE THORN|REEL BACK/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'cabin warning through retraction')
      return
    }
    if(tower){
      await wait(/ALT/)
      await page.keyboard.press('l')
    }else{
      await wait(/MATCH/)
      await page.mouse.click(575,295)
      await wait(/SCAN MOUTH/)
      assert.doesNotMatch(await description(),/IN SEC|BORES/)
      await page.mouse.click(373,295)
    }
    const metric=tower?/POWER % \d+ CREW [13]/:/(SUN|SHADOW) IN SEC \d+/
    await wait(metric)
    const visible=(await frameText(page)).replace(/\s+/g,' ')
    const value=visible.match(metric)[0]
    const report=await description()
    assert(report.includes(value),name+' missing '+value+' in '+report)
    assert.match(report,tower?/BACK TO FLIGHT/:/END SCAN/)
    if(!tower)assert.match(report,/ICEFALL BORES/)
    await page.mouse.click(...(tower?[166,250]:[373,295]))
    await wait(tower?/ALT/:/SCAN MOUTH/)
    assert.doesNotMatch(await description(),metric)
    assert.deepEqual(errors,[])
    console.log('PASS',name,value,'present then cleared')
  }finally{await page.close()}
}
try{
  if(process.argv.includes('--excursions')){
    for(const name of ['orbit-air-3','orbit-suit-3','thorn-healthy','deck-A','deck-B','orbit-tether-3'])await run(name,false)
  }
  for(const name of ['bus-3','bus-1','thorn-0','thorn-1'])await run(name,name.startsWith('bus'))
}finally{await browser.close()}
