// Use collision.mjs --fixtures. Enter a real game alert at ten seconds.
// Do not treat successful Web Audio scheduling as a listening review.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {masters} from '../scripts/sound-input.mjs'
import {inventory,digest} from '../scripts/assets.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const recordings=process.argv.includes('--recordings')
assert.equal(recordings,!!process.env.SOUND_INPUT)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const names=inventory('dist')
const bytes=readFileSync('build/impact-idle.sav','base64')
const host=digest(readFileSync('dist/'+names['host.js']))
try{
  for(const mode of ['live','mute','decoder failure']){
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(12000)
    await page.addInitScript(fail=>{
      const prior=AudioContext.prototype.decodeAudioData
      const start=AudioBufferSourceNode.prototype.start
      const osc=OscillatorNode.prototype.start
      const originals=new WeakMap()
      window.alerts=[]
      window.fallback=0
      window.decoded=0
      window.sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
        x=>x.toString(16).padStart(2,'0')).join('')
      AudioContext.prototype.decodeAudioData=function(bytes,...args){
        if(fail)return Promise.reject(Error('Decode unavailable'))
        const hash=sha(bytes.slice(0))
        const result=prior.call(this,bytes,...args)
        result.then(b=>{originals.set(b,hash);decoded++},()=>{})
        return result
      }
      AudioBufferSourceNode.prototype.start=function(...args){
        if(originals.has(this.buffer))alerts.push(originals.get(this.buffer))
        return start.apply(this,args)
      }
      OscillatorNode.prototype.start=function(...args){
        if(this.frequency.value===622)fallback++
        return osc.apply(this,args)
      }
    },mode==='decoder failure')
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(data=>localStorage.setItem('sunwake.flight',data),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    const cached=await page.evaluate(async path=>{
      const cache=await caches.open((await caches.keys()).find(name=>name.startsWith('sunwake:')))
      let size=0
      for(const request of await cache.keys())size+=(await (await cache.match(request)).arrayBuffer()).byteLength
      return {size,hash:await sha(await (await cache.match(new URL(path,location.href))).arrayBuffer())}
    },names['host.js'])
    assert.equal(cached.hash,host)
    const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
    await tap(4)
    if(recordings&&mode!=='decoder failure')await page.waitForFunction(count=>decoded===count,Object.keys(masters).length)
    if(mode==='mute'){await tap(10);await tap(10)}
    await tap(6)
    await tap(1)
    await page.waitForSelector('#patrol.alert')
    await page.setViewportSize({width:568,height:320})
    await page.waitForTimeout(1400)
    const played=await page.evaluate(async()=>[await Promise.all(alerts),fallback])
    assert.deepEqual(played,mode==='mute'?[[],0]:mode==='live'&&recordings?[[masters.collision.sha],0]:[[],1])
    assert.equal(await page.locator('#clearance').textContent(),'')
    assert.deepEqual(errors,[])
    console.log('PASS offline collision',mode,played,cached.size,'cache body bytes')
    await page.close()
  }
}finally{await browser.close()}
