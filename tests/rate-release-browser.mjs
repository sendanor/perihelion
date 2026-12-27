// A physical press belongs to the clock mode shown at pointerdown.
// npm test produces both starting files. Never edit a player's flight.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {tick} from './lander-state.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const bytes=file(process.env.GAME_WASM||'build/game.wasm')
const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16)
const code=new WebAssembly.Module(bytes)
function prepare(id,t){
  const lander=id===1180
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,file('build/'+(lander?'land-reentry':id===19?'land-berth':'orbit-air-3')+'.sav'))
  g.touchUI.value=1
  const commands=lander?[937,930,931]:id===19?[1120,1121,'pilot',1124,1126]:[]
  for(const id of commands){
    if(id==='pilot'){g.key(7);continue}
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  const clock=lander?()=>tick(g):()=>new DataView(g.memory.buffer).getUint32(0,true)
  for(let n=clock();n<t-2;n++)g.update(0)
  assert.equal(clock(),t-2)
  const seed=Buffer.from(snapshot(g)).toString('base64')
  g.update(0)
  g.update(0)
  assert.equal(clock(),t)
  return seed
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
const errors=[],stale=[]
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(5000)
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(url)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.addInitScript(()=>{
    const seed=sessionStorage.getItem('rate-seed')
    if(seed){
      sessionStorage.removeItem('rate-seed')
      localStorage.setItem('sunwake.flight',seed)
    }
    const instantiate=WebAssembly.instantiate.bind(WebAssembly)
    const raf=requestAnimationFrame.bind(window)
    let draw,g
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      g=result.instance.exports
      return result
    }
    window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
    window.framePending=()=>!!draw
    window.presentAt=t=>{
      const fn=draw
      draw=null
      fn(1000+t)
      const lander=g.scene.value===49
      return {
        t:new DataView(g.memory.buffer).getUint32(lander?7102304+124:0,true),
        rate:lander?Number(document.querySelector('.landing-time')?.textContent.split('×')[1]):
          g.scene.value===1?g.warp.value:g.nav_speed.value,
        scene:g.scene.value,menu:g.site_epoch.value
      }
    }
  })
  await page.context().setOffline(true)
  const draw=t=>page.evaluate(t=>window.presentAt(t),t)
  const button=id=>id===1180?page.locator('.landing-time'):page.locator('#deck [data-action="'+id+'"]')
  const tap=async id=>{await button(id).tap();return draw(0)}
  for(const [id,width,height,t,normal=false] of [
    [1180,390,844,41149],[1104,568,320,25556],[1162,320,568,25556],
    [1163,844,390,25556],[19,320,568,4641],[19,844,390,7202],
    [19,390,844,4641,true],[19,568,320,7202,true],[1180,320,568,41149,true]
  ]){
    const seed=prepare(id,t)
    await page.setViewportSize({width,height})
    await page.evaluate(v=>sessionStorage.setItem('rate-seed',v),seed)
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.framePending())
    await draw(0)
    assert.ok(await page.evaluate(({hash,seed})=>!navigator.onLine&&
      localStorage.getItem('sunwake.flight')===seed&&
      performance.getEntriesByName(new URL('game.'+hash+'.wasm',location.href).href).length>0,{hash,seed}))
    let before=await tap(1)
    if(id===1163)await tap(1160)
    for(const n of normal?[]:id===1104?[256]:id===19?[2,4]:[2,4,32,128]){
      before=await tap(id)
      assert.equal(before.rate,n,'rate '+id)
    }
    assert.equal(before.t,t-2)
    const b=await button(id).boundingBox()
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}])
    const dt=normal?34:17
    const stop=await draw(dt)
    assert.equal(stop.t,t)
    assert.equal(stop.scene,before.scene)
    assert.equal(stop.rate,1)
    await touch('touchEnd')
    await cdp.detach()
    const up=await draw(dt)
    const next=await draw(dt+17)
    console.log(id,width,before.rate,'x',before.menu,stop.menu,'stop',t,'release',up.rate,'next',next.t-t)
    if(up.rate!==1||next.t!==t+1||stop.menu===before.menu)stale.push([id,t])
    else{
      await button(id).tap()
      const fresh=await draw(dt+17)
      assert.equal(fresh.rate,id===1104?256:2,'fresh press '+id)
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(stale,[],'old release restarted acceleration')
  console.log('PASS offline touch at permit, braking, ignition and suit isolation, fresh action once')
}finally{await browser.close()}
