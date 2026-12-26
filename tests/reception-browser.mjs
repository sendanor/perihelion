// Run mayday.mjs --fixtures first. Restore a real sent call on either
// side of a moving relay window. Audio is changed only through Settings.
import {watchFrame,frameText} from './hd-frame.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(phone,cut,muted){
  const name=cut?'cut':'clear'
  const original=readFileSync('build/mayday-'+name+'.sav')
  const viewport=phone?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  const client=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  const wait=()=>page.waitForTimeout(170)
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  const tap=async n=>{await button(n).tap();await wait()}
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const saved=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),original.toString('base64'))
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    await wait()
    // Observe the actual HD canvas text, including Settings before Continue.
    if(!phone)await watchFrame(page)
    if(phone){
      await tap(4)
      if(muted){await tap(10);await tap(10)}
      assert.match(await button(10).innerText(),muted?/off/i:/medium/i)
      await tap(6)
    }else{
      for(const k of ['ArrowDown','ArrowDown','ArrowDown','ArrowDown','Enter'])await key(k)
      if(muted){await key('Enter');await key('Enter')}
      assert.match(await frameText(page),muted?/AUDIO .{0,3}OFF/:/AUDIO .{0,3}MEDIUM/)
      await key('Escape')
    }
    assert.deepEqual(await saved(),original)
    if(phone)await tap(1)
    else await key('Enter')
    // After 163 ticks the relay is back. The previous request still failed.
    await page.waitForFunction(stage=>{
      const data=atob(localStorage.getItem('sunwake.flight'))
      return data.charCodeAt(data.length-72)===stage
    },cut?6:2)
    if(cut)await page.waitForTimeout(3300)
    if(phone)await tap(1139)
    else await key('KeyY')
    const bytes=await saved()
    assert.equal(bytes.readUInt32LE(bytes.length-72),cut?6:2)
    assert.equal(bytes.readUInt32LE(100),0)
    for(const size of phone?[viewport,{width:568,height:320}]:[viewport]){
      await page.setViewportSize(size)
      await wait()
      const tree=await client.send('Accessibility.getFullAXTree')
      const text=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ').replace(/\s+/g,' ')
      const visible=phone?await page.locator('#deck').innerText():await frameText(page)

      await page.screenshot({path:'build/reception-'+[size.width,name,muted].join('-')+'.png'})
      for(const report of [visible,text]){
        assert.match(report,/MIST/i)
        assert.match(report,cut?/CONTACT LOST/i:/FLYING TO YOUR POSITION/i)
        assert.doesNotMatch(report,cut?/FLYING TO YOUR POSITION|ACCEPT FUEL|ALONGSIDE/i:/CONTACT LOST|ACCEPT FUEL/i)
        assert.match(report,/VIA KITE RELAY/i)
        if(cut){
          assert.match(report,/NO ACTIVE CALL/i)
          assert.doesNotMatch(report,/CLOSE AND RETRY|CLOSE REPORT TO CALL AGAIN/i)
        }
        assert.match(report,cut?/CLOSE REPORT, THEN REOPEN MAYDAY/i:/END CALL/i)
        assert.doesNotMatch(report,/CHANGE SHIP/i)
      }
      if(phone){
        const note=page.locator('.brief')
        assert(await note.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.scrollHeight<=n.clientHeight+1))
        assert.equal(await button(1144).count(),0)
        assert.equal(await button(1141).count(),0)
        assert(await button(1143).isVisible())
      }
    }
    // Decline or close the report. Only a fresh call can request service.
    if(phone)await tap(1143)
    else {await key('ArrowDown');await key('Enter')}
    if(!phone)assert.equal(await page.locator('#view canvas').getAttribute('aria-description'),null)
    if(phone)await tap(1139)
    else await key('KeyY')
    if(phone)assert(await button(1141).isVisible())
    else assert.match(await frameText(page),/NEXT SHIP/)
    assert.equal((await saved()).readUInt32LE(100),0)
    assert.deepEqual(errors,[])
    console.log('PASS offline relay',name,phone?'touch + rotation':'keyboard',muted?'muted':'medium')
  }finally{await page.close()}
}
try{
  for(const cut of [true,false])for(const phone of [false,true])for(const muted of [true,false])await run(phone,cut,muted)
}finally{await browser.close()}
