// Leave a real Jade receipt open while storage becomes unavailable.
// The optional signal must never intercept the top of Thrust or Roll.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const seed=readFileSync('build/berth-3900.sav','base64')
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
async function trial(deny,axis){
  const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true})
  const errors=[]
  const tag=(deny?'failed':'saved')+'-'+axis
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const act=id=>page.locator('#deck button[data-action="'+id+'"]').tap()
  const slot=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  try{
    await page.addInitScript(data=>{
      if(!sessionStorage.getItem('seed')){
        localStorage.setItem('sunwake.flight',data)
        sessionStorage.setItem('seed','done')
      }
      const set=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(window.deny&&key==='sunwake.flight')throw new DOMException('Test quota reached','QuotaExceededError')
        return set.call(this,key,value)
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports
        const view=new DataView(g.memory.buffer)
        window.flight=()=>({scene:g.scene.value,fuel:view.getUint32(100,true),roll:view.getUint32(168,true)})
        return result
      }
      addEventListener('pointerdown',e=>window.contact=e.target.closest('button')?.innerText,true)
    },seed)
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await slot(),seed)
    await act(1)
    await act(1139)
    const checkpoint=await slot()
    await page.evaluate(flag=>window.deny=flag,deny)
    await act(1145)
    await page.locator('.task button').waitFor()
    await page.waitForTimeout(450)
    assert.equal(await page.locator('#save-alert').textContent(),deny?'LOCAL SAVE FAILED. PAUSE AND EXPORT.':'')
    const before=await page.evaluate(()=>window.flight())
    assert.equal(before.fuel,1500)
    const target=page.locator('.helm .'+axis)
    const box=await target.boundingBox()
    const label=await target.innerText()
    // At 568 the signal covers only the right part of the roll key.
    const point=[box.x+box.width*(axis==='roll-l' ? 0.8 : 0.5),box.y+5]
    const geometry=await page.evaluate(()=>{
      const rect=sel=>document.querySelector(sel).getBoundingClientRect()
      const signal=rect('.task button'), tools=rect('.viewtools'), pad=rect('.helm .pad')
      const gap=sel=>rect(sel).top-signal.bottom
      const controls=[...document.querySelectorAll('.helm button,.task button,.viewtools button')]
      const sizes=controls.map(el=>el.getBoundingClientRect()).filter(r=>r.width)
      return {signalGap:Math.min(gap('.roll-l'),gap('.thrust')),stickGap:pad.top-tools.bottom,
        minHeight:Math.min(...sizes.map(r=>r.height)),minWidth:Math.min(...sizes.map(r=>r.width))}
    })
    await page.screenshot({path:'build/helm-alert-'+tag+'.png'})
    await page.touchscreen.tap(...point)
    await page.waitForTimeout(220)
    const after=await page.evaluate(()=>({...window.flight(),target:window.contact}))
    console.log(tag,JSON.stringify({geometry,point,label,before,after}))
    assert.equal(after.target,label,'upper edge activated another control')
    assert.equal(after.scene,1)
    if(axis==='thrust')assert.ok(after.fuel<before.fuel)
    else assert.notEqual(after.roll,before.roll)
    if(deny)assert.equal(await slot(),checkpoint)
    assert.ok(geometry.minHeight>=44&&geometry.minWidth>=44)
    assert.ok(geometry.signalGap>=0&&geometry.stickGap>=0)
    assert.deepEqual(errors,[])
    console.log('PASS offline helm',tag)
  }finally{await page.close()}
}
const failures=[]
try{
  for(const deny of [false,true])for(const axis of ['thrust','roll-l']){
    try{await trial(deny,axis)}catch(e){failures.push([deny,axis,e.message.slice(0,200)])}
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
