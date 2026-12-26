// Generate land-berth.sav with tests/landing.mjs --fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const initial=readFileSync('build/land-berth.sav','base64')
const mock=process.argv.includes('--mock')
const silent=process.argv.includes('--silent')
const speech=process.argv.includes('--speech')
assert(Number(mock)+Number(silent)+Number(speech)<=1)
const withClip=mock||silent||speech
async function run(phone,muted,failed){
  const page=await browser.newPage({viewport:phone?{width:320,height:568}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(({fail,mock})=>{
    window.grants=0
    window.plays=0
    window.tones=0
    window.clip=null
    const tone=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){
      if(this.frequency.value===1140)tones++
      return tone.apply(this,args)
    }
    // Mock only the decoder. A silent buffer tests source scheduling,
    // never the presence, contents or quality of a voice recording.
    if(mock)AudioContext.prototype.decodeAudioData=async function(){return this.createBuffer(1,48000,24000)}
    if(fail)AudioContext.prototype.decodeAudioData=async()=>{throw Error('Missing recording')}
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer.duration>1){
        plays++
        const pcm=this.buffer.getChannelData(0)
        window.clip=[this.buffer.duration,this.buffer.numberOfChannels,pcm.every(x=>x===0)]
      }
      return start.apply(this,args)
    }
    addEventListener('DOMContentLoaded',()=>{
      const el=document.querySelector('#clearance')
      if(el)new MutationObserver(()=>{if(el.textContent)grants++}).observe(el,{childList:true})
    })
  },{fail:failed,mock})
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  const tap=async n=>{await button(n).tap();await page.waitForTimeout(150)}
  const key=async k=>{await page.keyboard.press(k);await page.waitForTimeout(150)}
  const ready=async()=>{await page.locator('#status').waitFor({state:'hidden'});await page.waitForTimeout(300)}
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:43666/')
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),initial)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await ready()
    if(phone){
      if(muted){await tap(4);await tap(10);await tap(10);await tap(6)}
      for(const id of [1,1120,1121,1124,1126])await tap(id)
      await button(1124).filter({hasText:'Waiting'}).waitFor()
    }else{
      for(const k of ['Enter','u','Tab','l'])await key(k)
      const box=await page.locator('#view canvas').boundingBox()
      await page.mouse.click(box.x+box.width*474/640,box.y+box.height*250/360)
    }
    await page.waitForFunction(()=>window.grants===1)
    if(phone){
      await button(1124).filter({hasText:'Clear'}).waitFor()
      await page.setViewportSize({width:568,height:320})
    }
    await page.waitForTimeout(600)
    assert.deepEqual(await page.evaluate(()=>[grants,plays,document.querySelector('#clearance').innerText]),[1,Number(withClip&&!muted&&!failed),'Docking clearance granted.'])
    if(silent)assert.deepEqual(await page.evaluate(()=>clip),muted||failed?null:[2,1,true])
    assert.equal(await page.evaluate(()=>tones),Number(!muted))
    const client=await page.context().newCDPSession(page)
    const {nodes}=await client.send('Accessibility.getFullAXTree')
    assert(nodes.some(n=>!n.ignored && n.role.value==='StaticText' && n.name.value==='Docking clearance granted.'))
    if(phone)await tap(1124)
    else await key('l')
    assert.equal(await page.locator('#clearance').textContent(),'')
    assert((await page.reload()).fromServiceWorker())
    await ready()
    if(phone)await tap(1)
    else await key('Enter')
    await page.waitForTimeout(500)
    assert.deepEqual(await page.evaluate(()=>[grants,plays,tones]),[0,0,0])
    assert.deepEqual(errors,[])
    console.log('PASS offline berth', {phone,muted,failed,decoder:mock?'mock':silent?'silent PCM':speech?'recording':'absent'})
  }finally{await page.close()}
}
try{
  await run(true,false,false)
  await run(true,true,false)
  await run(true,false,true)
  await run(false,false,false)
}finally{await browser.close()}
