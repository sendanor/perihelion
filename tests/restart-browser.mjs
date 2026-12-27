// A confirmed replacement may open the pilot sheet. Only an intentional
// portrait selection may overwrite the last completed delivery.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]

function flight(pilot,delivered=false){
  const g=new WebAssembly.Instance(code).exports
  const view=new DataView(g.memory.buffer)
  const tap=id=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  g.boot(0)
  tap(2)
  tap(50+pilot)
  if(delivered){
    for(const id of [15,15,16])tap(id)
    for(let i=0;i<6000 && view.getUint32(44,true)!==2;i++)g.update(0)
    assert.equal(view.getUint32(44,true),2)
    tap(15)
    for(let i=0;i<180;i++)g.update(0)
    assert.equal(view.getUint32(60,true),5)
  }
  return Buffer.from(snapshot(g)).toString('base64')
}

const seed=flight(1,true)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function trial(width,height,fromPause,key,x,y,pilot){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',err=>errors.push(err.message))
  const button=n=>page.locator('#deck button[data-action="'+n+'"]')
  const tap=n=>button(n).tap()
  const press=k=>page.keyboard.press(k)
  const slot=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const focus=async id=>assert.ok(await button(id).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.matches('.primary:focus-visible') && getComputedStyle(el).outlineStyle!=='none' &&
      r.top>=0 && r.bottom<=innerHeight && r.height>=44 &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'missing visible focus on '+id)
  const cold=async raw=>{
    assert.ok((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await slot(),raw)
    const g=new WebAssembly.Instance(code).exports
    continueSave(g,Buffer.from(raw,'base64'))
    assert.equal(new DataView(g.memory.buffer).getUint32(60,true),5)
  }
  const pause=async()=>{
    await tap(1)
    await page.getByRole('button',{name:/^pause$/i}).tap()
    await button(2).waitFor()
  }
  try{
    await page.addInitScript(raw=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('staged','yes')
      }
      window.presses=[]
      for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
        window.presses.push([type,e.target.closest('button')?.dataset.action,e.timeStamp])
      },true)
    },seed)
    await page.goto(url)
    await button(1).waitFor()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await cold(seed)
    if(fromPause)await pause()
    const prior=await slot()
    if(key){
      await tap(2)
      await button(13).waitFor()
      await press('Tab')
      await focus(6)
      await press('Tab')
      await focus(8)
      const [copy]=await Promise.all([page.waitForEvent('download'),press(key)])
      assert.equal(readFileSync(await copy.path(),'base64'),prior)
      await press('Shift+Tab')
      await focus(6)
      await press(key)
      await button(2).waitFor()
      assert.equal(await slot(),prior)
      await cold(prior)

      // An Enter held across panels must not pick a founder.
      await tap(2)
      await button(13).waitFor()
      await press('Shift+Tab')
      await focus(13)
      await page.keyboard.down('Enter')
      await button(50).waitFor()
      await page.keyboard.down('Enter')
      await page.keyboard.up('Enter')
      await page.keyboard.down('Space')
      await page.keyboard.down('Space')
      await page.keyboard.up('Space')
      await focus(50)
      if(pilot)await press('ArrowRight')
      await focus(50+pilot)
      assert.equal(await slot(),prior)
      await press(key)
    }else{
      // The short landscape title shares a point with both later panels.
      // Elsewhere, start at the confirmation and repeat over the portrait.
      if(width!==568){
        await tap(2)
        await button(13).waitFor()
        await page.waitForTimeout(400)
      }
      const first=width===568?2:13
      const next=first===2?13:50+pilot
      const point=()=>page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.action,[x,y])
      assert.equal(await point(),String(first))
      await page.evaluate(()=>{window.presses=[]})
      await page.touchscreen.tap(x,y)
      await button(next).waitFor()
      assert.equal(await point(),String(next))
      const input=await page.context().newCDPSession(page)
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
      const hold=width===844 || width===390
      const cancel=width===390
      if(hold)await page.waitForTimeout(450)
      await input.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
      await input.detach()
      await page.waitForTimeout(120)
      await page.touchscreen.tap(x,y)
      const events=await page.evaluate(()=>window.presses)
      const start=events.find(e=>e[0]==='click')
      assert.equal(start[1],String(first))
      const [repeat,lift,third]=events.slice(events.indexOf(start)+1).filter(e=>e[0]!=='click')
      assert.deepEqual(repeat.slice(0,2),['pointerdown',String(next)])
      assert.equal(lift[0],cancel?'pointercancel':'pointerup')
      if(hold)assert.ok(lift[2]-repeat[2]>=350)
      for(const gap of [repeat[2]-start[2],third[2]-lift[2]])
        assert.ok(gap>=0 && gap<350,'repeat outside burst interval')
      assert.deepEqual(third.slice(0,2),['pointerdown',String(next)])
      assert.equal(await point(),String(next))
      assert.equal(await slot(),prior)
      await page.waitForTimeout(420)
      await page.touchscreen.tap(x,y)
      if(next===13){
        await button(50).waitFor()
        assert.equal(await slot(),prior)
        await page.waitForTimeout(420)
        await page.touchscreen.tap(x,y)
      }
    }
    await button(15).waitFor()
    assert.equal(await slot(),flight(pilot),'only the selected pilot may replace the save')
    assert.deepEqual(errors,[])
    console.log('PASS offline restart',width,height,key||'burst',fromPause?'pause':'title',pilot)
  }finally{await page.close()}
}
const failures=[]
try{
  // Width, height, shared point, portrait at that point, keyboard pilot.
  for(const [w,h,x,y,portrait,founder] of [[568,320,132,220,0,0],[320,568,87,397,0,1],
    [390,844,284,533,1,0],[844,390,318,259,0,1]]){
    for(const [key,paused,pilot] of [[null,w!==568,portrait],[w<h?'Space':'Enter',founder===0,founder]]){
      try{await trial(w,h,paused,key,x,y,pilot)}
      catch(e){failures.push([w,key||'burst',e.stack.slice(0,420)])}
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
