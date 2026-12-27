// Produce --fixtures with haven-wings, landing and orbit-crane before serving dist.
// Fail only local flight writes, including the Pause checkpoint. Do not edit the
// simulation or the export. An existing slot must survive until a real retry.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const wasm=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const cases=[
  ['impact-wing-left',1,0,0],
  ['land-crystal',51,971,939],
  ['crane-0-1',63,1231,1112],
]
function value(bytes,scene){
  const game=new WebAssembly.Instance(wasm).exports
  continueSave(game,bytes)
  assert.equal(game.scene.value,scene)
  assert.deepEqual(Buffer.from(snapshot(game)),bytes)
  return scene===51?new Uint8Array(game.memory.buffer)[7102560+362]:scene===63?game.ore():bytes.readUInt32LE(0)
}
async function visit([file,scene,action,menu],width,height){
  const seed=readFileSync('build/'+file+'.sav')
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  const prefix='build/save-warning-'+scene+'-'+width
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const button=id=>page.locator('#deck button[data-action="'+id+'"]')
  const until=s=>page.waitForFunction(s=>window.readScreen()===s,s)
  const resume=async()=>{
    if(touch)await button(1).tap()
    else{
      // The loader disappears just before the first animation frame
      // draws Continue. Send the one key only once the pilot can see it.
      await page.waitForFunction(()=>!!window.hit(1))
      await page.keyboard.press('Enter')
    }
    await until(scene)
  }
  const pause=async()=>{
    if(touch)await (menu?button(menu):page.getByRole('button',{name:/^pause$/i})).tap()
    else await page.keyboard.press('Escape')
    await until(2)
  }
  const reload=async bytes=>{
    assert.ok((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await stored(),bytes)
  }
  const check=async(paused,tag)=>{
    const expected=paused?'LOCAL SAVE FAILED. USE EXPORT SAVE.':'LOCAL SAVE FAILED. PAUSE AND EXPORT.'
    await page.waitForFunction(t=>document.getElementById('save-alert')?.textContent===t,expected)
    const alert=page.locator('#save-alert')
    assert.equal(await alert.getAttribute('role'),'alert')
    assert.ok((await alert.ariaSnapshot()).includes(expected),'warning absent from accessibility tree')
    if(touch||(!paused&&scene!==1)){
      const faults=await alert.evaluate(el=>{
        const r=el.getBoundingClientRect()
        const issues=[]
        if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth||r.height<16||
          el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight)issues.push('clipped')
        for(const target of document.querySelectorAll('#deck button,#patrol,.readings,.feedback')){
          const b=target.getBoundingClientRect()
          if(b.width>2&&b.height>2&&b.bottom>r.top&&b.top<r.bottom&&b.left<r.right&&b.right>r.left)
            issues.push(target.innerText)
        }
        return issues
      })
      assert.deepEqual(faults,[],tag)
    }
    if(!paused&&touch&&scene===1){
      await page.waitForFunction(()=>document.querySelector('#patrol.alert')?.innerText.includes('BRAKE / TURN+THRUST'))
      assert.match(await page.locator('.readings').innerText(),/IMPACT/i)
    }
    await page.screenshot({path:prefix+'-'+tag+'.png'})
  }
  try{
    await page.addInitScript(data=>{
      if(!sessionStorage.getItem('seeded')){
        localStorage.setItem('sunwake.flight',data)
        sessionStorage.setItem('seeded','1')
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports
        window.readScreen=()=>g.scene.value
        window.hit=id=>{
          const v=new DataView(g.memory.buffer)
          for(let i=0;i<g.actionCount.value;i++){
            const p=10000+20*i,at=n=>v.getInt32(p+n,true)
            if(at(16)!==id)continue
            const box=document.querySelector('canvas').getBoundingClientRect()
            return [box.x+(at(0)+at(8)/2)*box.width/640,box.y+(at(4)+at(12)/2)*box.height/360]
          }
        }
        return result
      }
      const set=Storage.prototype.setItem
      window.refusals=0
      Storage.prototype.setItem=function(key,bytes){
        if(key==='sunwake.flight'&&window.deny){
          window.refusals++
          window.declined=bytes
          throw new DOMException('Test quota reached','QuotaExceededError')
        }
        return set.call(this,key,bytes)
      }
    },seed.toString('base64'))
    const choose=async id=>{
      if(touch)return button(id).tap()
      await page.waitForFunction(id=>!!window.hit(id),id)
      await page.mouse.click(...await page.evaluate(id=>window.hit(id),id))
    }
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await reload(seed.toString('base64'))
    await resume()
    const previous=await stored()
    await page.evaluate(()=>window.deny=true)
    if(action){await choose(action);await check(false,'changed')}
    await pause()
    await check(true,'pause')
    if(scene===63){
      await choose(7)
      await until(0)
      const notice=page.locator('#save-alert')
      await page.waitForFunction(()=>document.querySelector('#save-alert').textContent==='SAVE FAILED. CONTINUE TO EXPORT.')
      assert.match(await notice.ariaSnapshot(),/CONTINUE TO EXPORT/)
      assert.ok(await notice.evaluate(el=>el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth))
      assert.equal(await stored(),previous)
      await resume()
      await pause()
      await check(true,'continued')
    }
    const refused=await page.evaluate(()=>window.refusals)
    assert.ok(refused>=(action?2:1))
    const [download]=await Promise.all([page.waitForEvent('download'),choose(8)])
    const bytes=readFileSync(await download.path())
    assert.equal(bytes.toString('base64'),await page.evaluate(()=>window.declined))
    const saved=value(bytes,scene)
    if(action)assert.deepEqual([value(seed,scene),saved],scene===51?[0,1]:[12,9])
    await check(true,'exported')
    await choose(1)
    await until(scene)
    await check(false,'resume')
    if(touch){
      await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(200)
      await check(false,'rotate')
    }
    assert.equal(await stored(),previous,'failed write or export replaced the previous slot')
    await page.evaluate(()=>window.deny=false)
    await pause()
    await page.waitForFunction(()=>document.getElementById('save-alert').textContent==='')
    const good=await stored()
    assert.notEqual(good,previous)
    const recovered=value(Buffer.from(good,'base64'),scene)
    if(action)assert.equal(recovered,saved)
    else assert.ok(recovered>=saved)
    await reload(good)
    await resume()
    assert.equal(await page.locator('#save-alert').textContent(),'')
    assert.deepEqual(errors,[])
    console.log('PASS',file,width,height,'denied',refused,'export',bytes.length,'cold',recovered)
  }catch(error){await page.screenshot({path:prefix+'-failure.png'});throw error}
  finally{await page.close()}
}
try{
  for(const [w,h] of [[568,320],[390,844],[1280,720]])
    for(const entry of cases)await visit(entry,w,h)
}finally{await browser.close()}
