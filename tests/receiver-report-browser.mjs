// NOTE(AUD04): Keep every accessible cue within the listener's evidence.
// Run node tests/receiver-calibration.mjs for the two founders' Echo readings.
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
  const page=await browser.newPage({viewport:{width:1280,height:720},
    reducedMotion:mode==='mute'?'reduce':'no-preference'})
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
      await key('ArrowDown')
      await key('Enter')
      await painted('AMBIENT MOTION / OFF')
      await key('Escape')
      await painted('CONTINUE')
    }
    await page.evaluate(mode=>{
      if(mode==='display')document.querySelector('#view canvas').style.opacity='0'
      const log=window.receiverAudio={reply:[],clips:0}
      // The score streams 4096 mono samples per block. A Mayday status
      // chirp must never play a recorded grant or a collision warning.
      const play=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        const b=this.buffer
        if(b && !(b.numberOfChannels===1 && b.length===4096 && b.sampleRate===24000))log.clips++
        return play.apply(this,args)
      }
      const start=OscillatorNode.prototype.start
      OscillatorNode.prototype.start=function(...args){
        const hz=this.frequency.value
        if(hz===988 || hz===784){
          log.reply.push(hz)
          if(mode==='fault' && log.reply.length===1)throw new DOMException('Reply unavailable','InvalidStateError')
        }
        return start.apply(this,args)
      }
    },mode)
    await key('Enter')
    const status=lost?'CONTACT LOST. CLOSE AND RETRY.':'REPLY / MIST INBOUND'
    await painted(status)
    assert.ok((await read()).equals(result),'only the expected checkpoint may be saved')
    const reply=mode==='display'?[988,784,988]:mode==='fault'?[988]:[]
    const audio=()=>page.evaluate(()=>window.receiverAudio)
    assert.deepEqual(await audio(),{reply,clips:0})
    const forbidden=lost?/\b(COPY|FLYING|INBOUND|ALONGSIDE)\b|ACCEPT FUEL/i:/CONTACT LOST|ACCEPT FUEL/
    assert.doesNotMatch(await frameText(page),forbidden)
    await key('KeyY')
    await page.waitForFunction(()=>document.querySelector('#view canvas')
      .getAttribute('aria-description')?.endsWith('Selected RETURN TO FLIGHT'))
    const ax=await page.context().newCDPSession(page)
    const tree=await ax.send('Accessibility.getFullAXTree')
    const text=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
    assert.match(text,/Selected RETURN TO FLIGHT/)
    const opacity=await page.locator('#view canvas').evaluate(c=>getComputedStyle(c).opacity)
    assert.equal(opacity,mode==='display'?'0':'1')
    const reports=[text,await frameText(page)]
    const message=lost?/CONTACT LOST/:/COPY, PILOT\. FLYING TO YOUR POSITION/
    for(const report of reports){
      assert.match(report,/VIA KITE RELAY/)
      assert.match(report,message)
      assert.doesNotMatch(report,forbidden)
    }
    assert.equal(await page.locator('#clearance').textContent(),'')
    await key('Enter')
    await painted(status)
    assert.deepEqual(await audio(),{reply,clips:0},'Return must not replay a reply')
    assert.ok((await read()).equals(result),'Return to flight does not close the call or provide service')
    assert.deepEqual(errors,[])
    console.log('PASS offline',mode,wasm,'C5241',digest(result),
      'AX / HD',reports.map(r=>r.match(message)[0]).join(' / '),await audio())
  }finally{await page.close()}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const mode of ['receiver','mute','display','fault'])await check(browser,mode)
}finally{await browser.close()}
