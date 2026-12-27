// TODO(AUD04): Keep every accessible cue within the listener's evidence.
// PANEL04. Use receiver-fault.mjs --fixtures, then serve the unmodified
// package locally. Only the receiver case starts from the lost report.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync as file} from 'node:fs'
import {digest,inventory} from '../scripts/assets.mjs'
import {frameText,watchFrame} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/'
const slot='sunwake.flight'
const wasm=inventory('dist')['game.wasm']
assert.ok(file('dist/'+wasm).equals(file('build/game.wasm')))

async function check(browser,mode){
  const lost=mode==='receiver'
  const result=file('build/mayday-receiver-'+(lost?6:2)+'.sav')
  const seed=lost?result:file('build/mayday-clear.sav')
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const ready=()=>page.locator('#status').waitFor({state:'hidden'})
  const read=async()=>Buffer.from(await page.evaluate(k=>localStorage.getItem(k),slot),'base64')
  const key=name=>page.keyboard.press(name)
  const painted=text=>page.waitForFunction(t=>window.readHDFrame().includes(t),text)
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(([k,b])=>localStorage.setItem(k,b),[slot,seed.toString('base64')])
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await ready()
    assert.ok((await read()).equals(seed))
    assert.ok(await page.evaluate(n=>performance.getEntriesByType('resource')
      .some(e=>e.name.endsWith('/'+n)),wasm))
    await watchFrame(page)
    if(mode==='mute'){
      for(let i=0;i<4;i++)await key('ArrowDown')
      await key('Enter')
      await painted('AUDIO / MEDIUM')
      await key('Enter')
      await key('Enter')
      await painted('AUDIO / OFF')
      await key('Escape')
      await painted('CONTINUE')
    }
    await page.evaluate(blank=>{
      if(blank)document.querySelector('#view canvas').style.opacity='0'
      const start=OscillatorNode.prototype.start
      window.replies=0
      OscillatorNode.prototype.start=function(...args){
        if(this.frequency.value===988)window.replies++
        return start.apply(this,args)
      }
    },mode==='display')
    await key('Enter')
    const status=lost?'CONTACT LOST. CLOSE AND RETRY.':'REPLY / MIST INBOUND'
    await painted(status)
    assert.ok((await read()).equals(result),'only the expected checkpoint may be saved')
    assert.equal(await page.evaluate(()=>window.replies),mode==='display'?2:0)
    await key('KeyY')
    await page.waitForFunction(()=>document.querySelector('#view canvas')
      .getAttribute('aria-description')?.endsWith('Selected RETURN TO FLIGHT'))
    const ax=await page.context().newCDPSession(page)
    const tree=await ax.send('Accessibility.getFullAXTree')
    const text=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
    assert.match(text,/Selected RETURN TO FLIGHT/)
    const opacity=await page.locator('#view canvas').evaluate(c=>getComputedStyle(c).opacity)
    assert.equal(opacity,mode==='display'?'0':'1')
    for(const report of [text,await frameText(page)]){
      assert.match(report,/VIA KITE RELAY/)
      assert.match(report,lost?/CONTACT LOST/:/FLYING TO YOUR POSITION/)
      assert.doesNotMatch(report,lost?/FLYING TO YOUR POSITION|COPY, PILOT|ALONGSIDE|ACCEPT FUEL/:/CONTACT LOST|ACCEPT FUEL/)
    }
    assert.equal(await page.locator('#clearance').textContent(),'')
    await key('Enter')
    await painted(status)
    assert.ok((await read()).equals(result),'Return to flight does not close the call or provide service')
    assert.deepEqual(errors,[])
    console.log('PASS offline',mode,wasm,'C5241',digest(result))
  }finally{await page.close()}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const mode of ['receiver','mute','display'])await check(browser,mode)
}finally{await browser.close()}
