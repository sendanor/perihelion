// Use real generated fixtures with the retail Continue action. Run against
// a frozen predecessor package and the candidate with distinct labels.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const prefix=process.env.CAPTURE_LABEL||'shoreline'
assert.match(prefix,/^[a-zA-Z0-9-]+$/)
try{
  for(const mobile of [false,true])for(const [file,region,wet] of [
    ['hand-coast-far-512-contact','COAST',true],['hand-cape-far-512-contact','CAPE',false],['land-parked','COAST',null]
  ]){
    const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
    const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    const ready=()=>page.waitForSelector('#status',{state:'hidden',timeout:12000})
    const fixture=readFileSync('build/'+file+'.sav').toString('base64')
    try{
      await page.goto(url);await ready()
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      // Each profile starts at an empty title; no active career can
      // overwrite the staged test fixture on suspension.
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),null)
      await page.evaluate(data=>localStorage.setItem('sunwake.flight',data),fixture)
      assert.ok((await page.reload()).fromServiceWorker())
      await ready()
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),fixture)
      if(mobile){
        await page.locator('#deck [data-action="1"]').tap()
        await page.waitForSelector('#shell[data-page="49"]')
      }else{
        await watchFrame(page)
        await page.keyboard.press('Enter')
      }
      await page.waitForFunction(({mobile,region,wet})=>{
        const text=mobile?document.querySelector('#deck')?.innerText:window.readHDFrame()
        return text?.includes(region) && (wet===true?text.includes('RETURN WITH TUG'):wet===false?text.includes('LOG SITE A'):text.includes('SITE WORKS'))
      },{mobile,region,wet},{timeout:8000})
      const canvas=page.locator('#view canvas')
      const light=await canvas.evaluate(c=>{
        const ctx=c.getContext('2d'),scale=c.width/640
        const bytes=ctx.getImageData(230*scale,164*c.height/360,180*scale,1).data
        let sum=0
        for(let i=0;i<bytes.length;i+=4)sum+=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]
        return sum/(bytes.length/4)
      })
      // The host resamples the 640-pixel raster into HD; use a broad
      // wet/dry separation here. Exact surface means are asserted in shoreline.mjs.
      if(wet!==null)assert.ok(wet?light>140:light<140,file+' measured light '+light)
      if(!mobile)assert.match(await frameText(page),new RegExp(region))
      await page.screenshot({path:`build/${prefix}-${file}-${mobile?'phone':'desktop'}.png`})
      assert.deepEqual(errors,[])
      console.log('PASS offline visible',file,viewport.width+'×'+viewport.height,'light',light.toFixed(2))
    }finally{await page.close()}
  }
}finally{await browser.close()}
