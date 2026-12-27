// Set FIELD_ROVER_CONTROL to the verified pre-removal Wasm. Begin with a
// real grid trip and let the next reload read ordinary local storage.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const current=new WebAssembly.Module(readFileSync('build/game.wasm'))
const control=new WebAssembly.Module(readFileSync(process.env.FIELD_ROVER_CONTROL))
const berth=readFileSync('build/land-berth.sav')
const old=new WebAssembly.Instance(control).exports
continueSave(old,berth)
for(const id of [99,101,111,114,107,240]){
  old.frame(0)
  assert.ok(actionIds(old).includes(id),'old action '+id)
  old.touch_action(old.scene.value,id)
}
assert.equal(old.scene.value,21)
const grid=snapshot(old)
const g=new WebAssembly.Instance(current).exports
continueSave(g,berth)
assert.equal(importSave(g,grid),0)
assert.deepEqual(Buffer.from(snapshot(g)),berth)
const raw=Buffer.from(grid).toString('base64')
const message='OLD/INVALID SAVE. START A NEW FLIGHT.'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,blocked){
  const mobile=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const alert=p.getByRole('alert')
  const saved=()=>p.evaluate(()=>{
    const key='sunwake.flight'
    return [localStorage.getItem(key),...Object.keys(localStorage)
      .filter(k=>k.startsWith(key+'.unreadable.')).map(k=>localStorage.getItem(k))]
  })
  const title=async()=>{
    await p.waitForSelector('#status',{state:'hidden'})
    await p.waitForFunction(msg=>document.querySelector('#save-alert').textContent===msg,message)
    assert.equal(await alert.count(),1)
    assert.equal(await alert.textContent(),message)
    if(mobile){
      // Registration can finish one frame after the title first appears.
      // Capture the real cache status and warning together.
      await p.locator('#deck .brief').filter({hasText:/offline ready/i}).waitFor()
      assert.deepEqual(await alert.evaluate(a=>{
        const r=a.getBoundingClientRect()
        return [r.top>=0,r.bottom<=innerHeight,r.height>=24,a.scrollHeight<=a.clientHeight,a.scrollWidth<=a.clientWidth]
      }),[true,true,true,true,true])
      assert.equal(await button(1).count(),0)
      await button(2).waitFor()
    }else assert.ok(!await alert.evaluate(a=>a.classList.contains('banner')))
    assert.deepEqual(await saved(),[raw])
  }
  try{
    await p.addInitScript(({raw,blocked})=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='1'
      }
      window.blockBackup=blocked
      const put=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(window.blockBackup && k.startsWith('sunwake.flight.unreadable.'))
          throw new DOMException('Test quota','QuotaExceededError')
        return put.call(this,k,v)
      }
    },{raw,blocked})
    await p.goto(url)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await title()
    await p.screenshot({path:'build/old-career-'+width+'.png'})
    if(mobile){
      await button(5).tap()
      await p.waitForFunction(()=>document.querySelector('#shell').dataset.page==='5')
      await p.keyboard.press('Escape')
      await title()
      await button(2).tap()
      await button(50).tap()
    }else{
      await p.keyboard.press('Enter')
      await p.waitForTimeout(140)
      await p.keyboard.press('Enter')
    }
    await p.waitForTimeout(180)
    if(blocked){
      assert.match(await alert.textContent(),/SAVE FAILED/)
      assert.deepEqual(await saved(),[raw])
      await p.evaluate(()=>window.blockBackup=false)
    }
    await p.keyboard.press('Escape')
    await p.waitForTimeout(200)
    const result=await saved()
    assert.equal(result.length,2,'one raw backup')
    assert.ok(result[1]===raw,'archived data changed')
    assert.equal(await alert.textContent(),'')
    const bytes=Buffer.from(result[0],'base64')
    const check=new WebAssembly.Instance(current).exports
    continueSave(check,bytes)
    assert.deepEqual(Buffer.from(snapshot(check)),bytes)
    assert.ok((await p.reload()).fromServiceWorker())
    await p.waitForSelector('#status',{state:'hidden'})
    assert.deepEqual(await saved(),result)
    assert.equal(await alert.textContent(),'')
    if(mobile)await button(1).waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS archived old grid career',width,height,blocked?'quota retry':'first write',grid.length,bytes.length)
  }finally{await p.close()}
}
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,720]])await run(w,h,w===568)
}finally{await browser.close()}
