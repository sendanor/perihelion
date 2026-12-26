// Run life.mjs and mayday.mjs with --fixtures first. Meet the responder
// in Wasm and resume the unpaid offer offline in a fresh Chrome profile.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
function offer(repair){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,readFileSync(repair?'build/life-suit.sav':'build/mayday.sav'))
  for(const id of [1139,1141,...(repair?[1141]:[]),1142]){
    g.frame(15)
    g.touch_action(g.scene.value,id)
  }
  for(let n=0;n<3600 && g.aid_stage()!==3;n++)g.update(0)
  assert.equal(g.aid_stage(),3)
  return Buffer.from(snapshot(g)).toString('base64')
}
const offers=[offer(false),offer(true)]
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]])for(const repair of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    page.setDefaultTimeout(10000)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(save=>localStorage.setItem('sunwake.flight',save),offers[+repair])
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await button(1).tap()
    await button(1139).tap()
    await button(1144).waitFor()
    const box=await button(1144).boundingBox()
    const tap=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    await page.evaluate(()=>{
      window.clicks=[]
      document.addEventListener('click',e=>window.clicks.push([e.target.closest('button')?.innerText.toUpperCase(),e.timeStamp]),true)
    })
    await tap()
    await page.waitForTimeout(140)
    await tap()
    const [first,second]=await page.evaluate(()=>window.clicks)
    const gap=second[1]-first[1]
    assert.equal(first[0],repair?'ACCEPT REPAIR':'ACCEPT FUEL')
    assert.equal(second[0],width>height?'PHOTO':'LOG')
    assert.ok(gap>0 && gap<350,'outside repeat window '+gap)
    await page.waitForFunction(repair=>{
      const raw=atob(localStorage.getItem('sunwake.flight'))
      const v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
      const aid=raw.length-(raw.charCodeAt(28)===8?84:72)
      return v.getUint32(aid,true)===5 && v.getUint32(aid+(repair?48:44),true)===(repair?1:1500)
    },repair)
    await tap()
    await button(1139).waitFor({state:'hidden'})
    console.log('PASS offline',width,first[0],gap,'ms, receipt then deliberate',second[0])
    await page.close()
  }
}finally{await browser.close()}
