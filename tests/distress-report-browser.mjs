// Run life.mjs --fixtures and distress-report.mjs --fixtures first.
// Both calls have received the reply. Continue and reopen the channel
// through the controls while Finch is still in pursuit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(phone,thrust){
  const original=readFileSync('build/distress-'+thrust+'.sav','base64')
  const viewport=phone?{width:320,height:568}:{width:640,height:360}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  const client=await page.context().newCDPSession(page)
  const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  page.setDefaultTimeout(10000)
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),original)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),original)
    if(phone){
      await tap(1)
      await tap(1139)
    }else{
      await watchFrame(page)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(200)
      await page.keyboard.press('KeyY')
    }
    for(const size of phone?[viewport,{width:568,height:320},{width:390,height:844},{width:844,height:390}]:[viewport]){
      await page.setViewportSize(size)
      await page.waitForTimeout(250)
      const tree=await client.send('Accessibility.getFullAXTree')
      const ax=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
      const visible=phone?await page.locator('#deck').innerText():await frameText(page)
      await page.screenshot({path:'build/distress-'+thrust+'-'+size.width+'.png'})
      for(const report of [visible,ax]){
        const text=report.replace(/\s+/g,' ')
        assert.match(text,/FINCH.*FLYING TO YOUR POSITION/i)
        assert.match(text,thrust?/SUITS FIRST/i:/LAST BREATH/i)
        assert.match(text,/COAST ETA SEC/i)
        assert.match(text,thrust?/COAST DRIFT M [1-9]\d*\b/i:/COAST DRIFT M 0\b/i)
        assert.match(text,/SENT TANK 10000/i)
        assert.match(text,/SENT SPEED M\/S 0/i)
        assert.match(text,/RESUME FLIGHT TO WAIT/i)
        assert.doesNotMatch(text,/ACCEPT REPAIR/i)
      }
      console.log('PASS offline Finch',thrust,size.width)
    }
  }finally{await page.close()}
}
try{
  for(const thrust of [0,4])for(const phone of [true,false])await run(phone,thrust)
}finally{await browser.close()}
