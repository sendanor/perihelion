// Run tests/cabin-stock.mjs --fixtures, then serve the matching dist locally.
// The first offline navigation loads the real launch. All future loads must
// read browser persistence, including any checkpoint written on suspension.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
import {excursionOffset} from './save-envelope.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const old=process.argv.includes('--expect-unreadable')
const launch=file('build/stock-cape-launch.sav')
const reply=file('build/stock-cape-reply.sav')
const periodic=file('build/stock-cape-auto.sav')
const wasm=file(process.env.GAME_WASM||'build/game.wasm')
const sha=b=>createHash('sha256').update(b).digest('hex')
const code=new WebAssembly.Module(wasm)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
console.log(browser.version(),sha(wasm))
try{
  for(const [width,height] of [[320,568],[568,320]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.setDefaultTimeout(12000)
    const button=page.locator('#shell[data-page="0"] #deck [data-action="1"]')
    const slot=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    async function offline(){
      assert((await page.reload()).fromServiceWorker())
      await page.waitForSelector('#status',{state:'hidden'})
      assert(await page.evaluate(async()=>!navigator.onLine && !!navigator.serviceWorker.controller &&
        await fetch('/missing-offline-file').then(()=>false,()=>true)))
    }
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    const path='game.'+sha(wasm).slice(0,16)+'.wasm'
    await page.evaluate(b=>sessionStorage.setItem('test-launch',b),launch.toString('base64'))
    await page.addInitScript(()=>{
      const seed=sessionStorage.getItem('test-launch')
      if(seed){
        sessionStorage.removeItem('test-launch')
        localStorage.setItem('sunwake.flight',seed)
      }
    })
    await page.context().setOffline(true)
    await offline()
    assert.equal(await page.evaluate(async path=>{
      if(!performance.getEntriesByName(new URL(path,location.href).href).length)return ''
      const res=await fetch(path)
      const digest=await crypto.subtle.digest('SHA-256',await res.arrayBuffer())
      return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
    },path),sha(wasm))
    assert.deepEqual(await slot(),launch)
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('test-launch')),null)
    await button.tap()
    await page.waitForFunction(b=>localStorage.getItem('sunwake.flight')===b,reply.toString('base64'))
    assert.deepEqual(await slot(),reply)
    await page.keyboard.press('Escape')
    await page.locator('#shell[data-page="2"]').waitFor()
    const paused=await slot()
    const oracle=new WebAssembly.Instance(code).exports
    continueSave(oracle,launch)
    function compare(b,previous){
      const t=b.readUInt32LE(excursionOffset(b)+2428)
      assert(t>previous && t<3600,'expected a running descent at '+t)
      for(let i=previous;i<t;i++)oracle.update(0)
      assert.equal(sha(snapshot(oracle)),sha(b))
      return t
    }
    const t=compare(paused,0)
    assert(t>=90)
    await offline()
    assert.deepEqual(await slot(),paused)
    await page.locator('#deck .brief').filter({hasText:/offline ready/i}).waitFor()
    const title=await page.locator('#save-alert').textContent()
    assert.equal(await button.isVisible(),!old)
    assert.equal(/OLD\/INVALID SAVE/i.test(title),old)
    await page.screenshot({path:'build/stock-'+(old?'before':'after')+'-'+width+'.png'})
    if(old){
      console.log('CONTROL',width,'old reader hides Continue after save',t,sha(paused))
    }else{
      await button.tap()
      await page.waitForFunction(b=>localStorage.getItem('sunwake.flight')===b,periodic.toString('base64'))
      await page.keyboard.press('Escape')
      await page.locator('#shell[data-page="2"]').waitFor()
      const continued=await slot()
      const next=compare(continued,t)
      assert(next>=300)
      await offline()
      assert.deepEqual(await slot(),continued)
      assert(await button.isVisible())
      console.log('PASS',width,'reply 90, cold',t,'continued',next,'cold',sha(continued))
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await browser.close()
}
