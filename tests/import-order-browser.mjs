// Real offline chooser, real file bytes. Hold only the completion of one
// read. Inspect the active career separately from the durable checkpoint.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const fixture=name=>readFileSync('build/'+name+'.sav')
const initial=fixture('land-berth'), slow=fixture('fit-haven'), next=fixture('ship-armed')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const button=(page,id)=>page.locator('#deck button[data-action="'+id+'"]')
const scene=(page,id)=>page.waitForFunction(id=>window.pilot?.().scene===id,id)
const slot=page=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
async function choose(page,name,buffer){
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),button(page,9).tap()])
  await dialog.setFiles({name,mimeType:'application/octet-stream',buffer})
}
async function paused(page){
  await scene(page,1)
  await page.keyboard.press('Escape')
  await scene(page,2)
}
async function check(name,width,height){
  // An ordinary visit has no pending file read or import-conflict flag.
  const plain=name.startsWith('plain-')
  const mode=plain?name.slice(6):name
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true})
  const page=await context.newPage()
  context.setDefaultTimeout(7500)
  const errors=[]
  context.on('weberror',e=>errors.push(e.error().message))
  const state=()=>page.evaluate(()=>window.pilot())
  const idle=mode==='empty'||mode==='unreadable'||mode==='title'
  const peer=idle||mode==='tab'||mode==='paused-settings'
  const seed=mode==='empty'?null:(mode==='unreadable'?initial.subarray(0,-1):initial).toString('base64')
  try{
    await context.addInitScript(()=>{
      const read=File.prototype.arrayBuffer
      File.prototype.arrayBuffer=async function(){
        const bytes=await read.call(this)
        if(this.name==='slow.sav')await new Promise(resolve=>window.releaseRead=resolve)
        return bytes
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args),g=result.instance.exports
        window.pilot=()=>({scene:g.scene.value,ore:g.ore(),status:g.storageError.value})
        return result
      }
    })
    await page.addInitScript(raw=>{
      if(!sessionStorage.seeded){
        if(raw!==null)localStorage.setItem('sunwake.flight',raw)
        sessionStorage.seeded='1'
      }
    },seed)
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await context.setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await scene(page,0)
    assert.equal(await slot(page),seed)
    const settings=idle||mode==='continue'||mode==='return'
    if(settings)await button(page,plain&&mode==='title'?3:4).tap()
    else {
      await button(page,1).tap()
      await paused(page)
      if(mode==='paused-settings')await button(page,4).tap()
    }
    const local=await slot(page)
    if(!plain){
      await choose(page,'slow.sav',slow)
      await page.waitForFunction(()=>!!window.releaseRead)
    }
    if(settings&&!idle){
      await button(page,6).tap()
      await scene(page,0)
      if(mode==='return'){await button(page,4).tap();await scene(page,4)}
      else {await button(page,1).tap();await paused(page)}
    }else if(mode==='second'){
      await choose(page,'new.sav',next)
      await paused(page)
      assert.equal((await state()).ore,24)
    }else if(mode==='invalid'){
      await choose(page,'broken.sav',next.subarray(0,-1))
      await scene(page,2)
    }else if(peer){
      const other=await context.newPage()
      assert.ok((await other.goto(url)).fromServiceWorker())
      await button(other,4).tap()
      await choose(other,'new.sav',next)
      await paused(other)
      assert.equal(await other.evaluate(()=>window.pilot().ore),24)
      await other.close()
      await page.bringToFront()
    }
    const before=await state(),saved=await slot(page)
    assert.ok(saved)
    if(!plain)await page.evaluate(()=>window.releaseRead())
    if(mode==='current'){
      await paused(page)
      assert.equal((await state()).ore,30)
    }else{
      // The microtask completing the real read has run before the next frame.
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      const after=await state()
      assert.equal(after.scene,before.scene,'late import left its menu')
      assert.equal(after.ore,before.ore,'late import changed the active ship')
      assert.equal(after.status,mode==='tab'?2:before.status)
      assert.ok(await slot(page)===saved,'late import replaced a newer checkpoint')
      if(idle){
        if(plain&&mode!=='empty')await page.keyboard.press('Escape')
        else await button(page,6).tap()
        await scene(page,0)
        // Check before another click or focus event could repair the title.
        await page.waitForFunction(()=>document.querySelector('#shell').dataset.page==='0')
        assert.equal(await button(page,1).count(),1,'missing Continue on return')
        assert.equal(await page.locator('#save-alert').textContent(),'')
        assert.ok(await slot(page)===saved,'title replaced the other tab')
        await button(page,1).waitFor()
        assert.equal((await state()).ore,24)
        assert.equal((await state()).status,0)
        if(mode==='unreadable'){
          const backups=await page.evaluate(()=>Object.keys(localStorage)
            .filter(k=>k.startsWith('sunwake.flight.unreadable.')).map(k=>localStorage.getItem(k)))
          assert.deepEqual(backups,[seed])
        }
      }
      if(mode==='paused-settings'){
        await button(page,6).tap()
        await scene(page,2)
        assert.deepEqual(await state(),{scene:2,ore:0,status:plain?0:2})
      }
      if(before.scene===2||mode==='paused-settings'){
        const [file]=await Promise.all([page.waitForEvent('download'),button(page,8).tap()])
        const bytes=readFileSync(await file.path())
        assert.ok(bytes.toString('base64')===(peer?local:saved),'wrong export')
      }
    }
    const checkpoint=await slot(page)
    assert.ok((await page.reload()).fromServiceWorker())
    await scene(page,0)
    assert.ok(await slot(page)===checkpoint,'unexpected write on reload')
    await button(page,1).tap()
    await scene(page,1)
    const ore=mode==='current'?30:mode==='second'||peer?24:0
    assert.equal((await state()).ore,ore,'wrong cold flight')
    assert.deepEqual(errors,[])
    console.log('PASS offline import',name,width,height,'ore',ore)
  }finally{await context.close()}
}
try{
  for(const entry of [['current',320,568],['continue',390,844],['return',568,320],
    ['second',844,390],['invalid',320,568],['tab',568,320],
    ['empty',320,568],['unreadable',568,320],['title',390,844],['paused-settings',844,390],
    ['plain-empty',320,568],['plain-unreadable',568,320],
    ['plain-title',390,844],['plain-paused-settings',844,390]]){
    if(process.argv.length===2||process.argv.slice(2).includes(entry[0]))await check(...entry)
  }
}finally{await browser.close()}
