// Run after a normal build and landing --fixtures. No real pilot data.
// A cold offline reload must not re-enable sound or ambient motion.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const pref='sunwake.preferences.v1',flight='sunwake.flight'
const defaults=['AUDIO / MEDIUM','AMBIENT MOTION / ON']
const silent=['AUDIO / OFF','AMBIENT MOTION / OFF']
const fixture=readFileSync('build/land-berth.sav').toString('base64')
async function mobile(denied=false){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const ready=()=>page.waitForSelector('#status',{state:'hidden'})
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  async function tap(n){await button(n).tap();await page.waitForTimeout(140)}
  const settings=()=>Promise.all([button(10).innerText(),button(12).innerText()])
  const stored=key=>page.evaluate(k=>localStorage.getItem(k),key)
  // Observe scheduling, not merely the settings label. No audio mocking.
  await page.addInitScript(()=>{
    window.startedAudio=0;window.audioMixerReady=false
    const gain=AudioContext.prototype.createGain
    AudioContext.prototype.createGain=function(...args){
      if(this.state==='running')window.audioMixerReady=true
      return gain.apply(this,args)
    }
    for(const node of [AudioBufferSourceNode,OscillatorNode]){
      const start=node.prototype.start
      node.prototype.start=function(...args){window.startedAudio++;return start.apply(this,args)}
    }
  })
  if(denied)await page.addInitScript(key=>{
    const get=Storage.prototype.getItem,set=Storage.prototype.setItem
    Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('Denied','SecurityError');return get.call(this,k)}
    Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('Denied','QuotaExceededError');return set.call(this,k,v)}
  },pref)
  try{
    await page.goto(url);await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(([key,bytes])=>localStorage.setItem(key,bytes),[flight,fixture])
    assert((await page.reload()).fromServiceWorker())
    await ready();await tap(4)
    assert.deepEqual(await settings(),defaults)
    await tap(10);await tap(10);await tap(12)
    assert.deepEqual(await settings(),silent)
    assert.equal(await stored(flight),fixture,'display preferences do not rewrite the saved career')
    // Rotate while examining the same settings. Both controls remain usable.
    await page.setViewportSize({width:568,height:320})
    await page.waitForTimeout(220)
    for(const n of [10,12]){
      const b=await button(n).boundingBox()
      assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=568&&b.y+b.height<=320)
    }
    await page.setViewportSize({width:320,height:568})
    await tap(6)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await ready();await tap(4)
    const reread=await settings();console.log(denied?'storage denied':'offline reload',JSON.stringify(reread))
    assert.deepEqual(reread,denied?defaults:silent)
    assert.equal(await stored(flight),fixture)
    if(!denied){
      assert.equal(await stored(pref),'0')
      // The first user gesture after restoring mute unlocked real audio, but scheduled none.
      await page.waitForFunction(()=>window.audioMixerReady)
      assert.equal(await page.evaluate(()=>window.startedAudio),0)
      await tap(10);await tap(12) // Low and motion on: explicit choices survive too.
      assert.deepEqual(await settings(),['AUDIO / LOW','AMBIENT MOTION / ON'])
      assert.equal(await stored(pref),'5')
      await page.waitForFunction(()=>window.startedAudio>0)
      assert((await page.reload()).fromServiceWorker())
      await ready();await tap(4)
      assert.deepEqual(await settings(),['AUDIO / LOW','AMBIENT MOTION / ON'])
      for(const value of ['-1','8','00',' 0','0\n','garbage']){
        await page.evaluate(([key,v])=>localStorage.setItem(key,v),[pref,value])
        assert((await page.reload()).fromServiceWorker())
        await ready();await tap(4)
        assert.deepEqual(await settings(),defaults,'malformed '+value)
        assert.equal(await stored(pref),value,'no automatic writeback')
        assert.equal(await stored(flight),fixture)
      }
    }
    assert.deepEqual(errors,[])
  } finally {await page.close()}
}
async function desktop(){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  try{
    await page.addInitScript(()=>{
      const draw=CanvasRenderingContext2D.prototype.fillText
      window.settingLabels={}
      CanvasRenderingContext2D.prototype.fillText=function(text,...args){
        if(/^AUDIO \/ /.test(text))window.settingLabels.audio=text
        if(/^AMBIENT MOTION \/ /.test(text))window.settingLabels.motion=text
        return draw.call(this,text,...args)
      }
    })
    const ready=()=>page.waitForSelector('#status',{state:'hidden'})
    async function key(code){await page.keyboard.press(code);await page.waitForTimeout(140)}
    async function open(){for(let i=0;i<3;i++)await key('ArrowDown');await key('Enter')}
    const labels=()=>page.evaluate(()=>[window.settingLabels.audio,window.settingLabels.motion])
    await page.goto(url);await ready();await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    // Muting must retire the six four-second Observatory tones already scheduled.
    // Observe real end events, independently of the score and later menu clicks.
    await key('ArrowDown');await key('ArrowDown')
    await page.evaluate(()=>{
      window.observatoryEnds=[]
      const start=OscillatorNode.prototype.start
      OscillatorNode.prototype.start=function(at){
        const i=window.observatoryEnds.push(null)-1
        this.addEventListener('ended',()=>{window.observatoryEnds[i]=this.context.currentTime-at},{once:true})
        return start.call(this,at)
      }
      window.endObservation=()=>{OscillatorNode.prototype.start=start}
    })
    await key('Enter')
    assert.equal(await page.evaluate(()=>{window.endObservation();return window.observatoryEnds.length}),6)
    await key('Escape')
    await open()
    await page.waitForFunction(()=>window.settingLabels.motion)
    assert.deepEqual(await labels(),defaults)
    await key('Enter')
    assert.deepEqual(await page.evaluate(()=>window.observatoryEnds),Array(6).fill(null))
    await key('Enter')
    await page.waitForFunction(()=>window.observatoryEnds.every(t=>t!==null))
    assert.ok((await page.evaluate(()=>window.observatoryEnds)).every(t=>t<4),'mute before natural ends')
    await key('ArrowDown');await key('Enter')
    assert.deepEqual(await labels(),silent)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await ready();await open();await page.waitForFunction(()=>window.settingLabels.motion)
    assert.deepEqual(await labels(),silent)
    assert.deepEqual(errors,[])
    console.log('PASS desktop keyboard preferences survive the offline reload')
  } finally {await page.close()}
}
try{
  await mobile()
  await mobile(true)
  await desktop()
  console.log('PASS preferences persist separately from the career, malformed values default, unavailable storage remains session-local')
} finally {await browser.close()}
