// The status must cover the game until its first complete frame, including a
// delayed animation callback. Observe shipping actions without writing memory.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
async function trial(width,height,classic){
  const phone=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
  const errors=[]
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    const make=WebAssembly.instantiate.bind(WebAssembly)
    const raf=window.requestAnimationFrame.bind(window)
    WebAssembly.instantiate=async(...args)=>{
      const result=await make(...args)
      const g=result.instance.exports
      window.titleState=()=>[g.scene.value,g.actionCount.value,g.hd.value,
        document.querySelectorAll('#deck button').length]
      return result
    }
    const observer=new MutationObserver(()=>{
      if(document.querySelector('#status')?.hidden && !window.atReady)window.atReady=titleState()
    })
    observer.observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']})
    if(sessionStorage.getItem('hold')){
      window.requestAnimationFrame=callback=>{
        if(callback.name!=='draw')return raf(callback)
        window.requestAnimationFrame=raf
        window.allowFirstFrame=()=>raf(callback)
        return 0
      }
    }
  })
  try{
    await p.goto(url+(classic?'?display=classic':''))
    await p.waitForFunction(()=>window.atReady)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    const observations=[]
    for(const hold of [false,true]){
      if(hold)await p.evaluate(()=>sessionStorage.setItem('hold','1'))
      assert.ok((await p.reload()).fromServiceWorker())
      if(hold){
        await p.waitForFunction(()=>Boolean(window.allowFirstFrame),undefined,{polling:10})
        assert.equal(await p.evaluate(()=>titleState()[1]),0)
        const advertised=await p.evaluate(()=>document.querySelector('#status').hidden)
        if(advertised && !phone)await p.keyboard.press('ArrowDown')
        await p.evaluate(()=>allowFirstFrame())
        await p.waitForFunction(()=>window.atReady&&titleState()[1]>0)
        if(!advertised && !phone)await p.keyboard.press('ArrowDown')
      }else{
        await p.waitForFunction(()=>window.atReady)
        if(!phone)await p.keyboard.press('ArrowDown')
      }
      if(phone)await p.locator('#deck button[data-action="4"]').tap()
      else for(const key of ['ArrowDown','ArrowDown','Enter'])await p.keyboard.press(key)
      await p.waitForTimeout(140)
      const sample=await p.evaluate(()=>[atReady,titleState()[0]])
      console.log(width,height,classic,hold,sample)
      observations.push(sample)
      assert.equal(await p.evaluate(()=>localStorage.getItem('sunwake.flight')),null)
    }
    for(const [[scene,actions,hd,buttons],opened] of observations){
      assert.equal(scene,0)
      assert.ok(actions>0,'unpainted menu reported ready')
      assert.equal(hd,Number(!classic))
      if(phone)assert.ok(buttons>0)
      assert.equal(opened,4,'Settings did not open')
    }
    assert.deepEqual(errors,[])
    console.log('PASS title and offline first input',width,height,classic)
  }finally{await p.close()}
}
let bad=0
try{
  for(const args of [[1280,720,false],[1280,720,true],[320,568,false],[568,320,false]]){
    try{await trial(...args)}catch(e){bad++;console.error('FAIL',args,e.message)}
  }
}finally{await browser.close()}
assert.equal(bad,0)
