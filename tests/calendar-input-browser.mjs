// The contract checkpoint and all elapsed years come from the shipping game.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const berth=readFileSync('build/land-berth.sav')
function restore(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable '+id)
    g.touch_action(g.scene.value,id)
  }
}
function checkpoint(late){
  const g=restore(berth)
  assert.equal(g.funds(),2)
  act(g,99,104)
  assert.equal(g.year(),0)
  if(late){
    for(const id of [212,212,212,211,211,211,211])act(g,id,216)
    assert.equal(g.year(),38)
  }
  return Buffer.from(snapshot(g))
}
const early=checkpoint(false),late=checkpoint(true)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function trial(width,height,id,burst){
  const before=burst?late:early
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(5800)
  p.on('pageerror',err=>errors.push(err.message))
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const tap=n=>button(n).tap()
  const key=k=>p.keyboard.press(k)
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const inspect=async()=>{
    const g=restore(Buffer.from(await slot(),'base64'))
    return [g.year(),g.funds(),g.tram_cells()]
  }
  const visible=async n=>assert.ok(await button(n).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.matches(':focus-visible.primary')&&getComputedStyle(el).outlineStyle!=='none'&&
      r.width>=44&&r.height>=44&&r.top>=0&&r.bottom<=innerHeight+.01&&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'focus not on visible button '+n)
  async function cold(saved){
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await p.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await slot(),saved)
  }
  async function offer(){
    await button(215).waitFor()
    const brief=p.locator('#deck .brief')
    assert.ok(await brief.isVisible(),'proposal hidden')
    const message=(await brief.innerText()).replace(/\s+/g,' ')
    assert.match(message,id===214?/PAY 2 CR TODAY FOR 60 CELLS IN YEAR 40\?.*TRAMS WILL RUN UNTIL YEAR 110.*WILL NOT REFUND/:
      id===213?/SLEEP UNTIL LOCAL YEAR 50.*NO RETURN.*TRAMS WILL STOP/:
      /SLEEP UNTIL LOCAL YEAR 40.*NO RETURN.*SHIP CLOCK PAUSES/)
    assert.ok(await brief.evaluate(el=>{
      const r=el.getBoundingClientRect()
      const buttons=[...document.querySelectorAll('#deck button[data-action]')]
      return r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1&&
        buttons.every(b=>{
          const a=b.getBoundingClientRect()
          return a.width>=44&&a.height>=44&&a.top>=r.bottom-.1&&a.bottom<=innerHeight+.1&&
            b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))
        })
    }),'incomplete notice or actions')
    await p.screenshot({path:'build/choice-calendar-'+width+'-'+id+'.png'})
  }
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.getItem('seed')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('seed','yes')
      }
      window.taps=[]
      for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
        window.taps.push([type,e.timeStamp,Number(e.target.closest('button')?.dataset.action)])
      },true)
    },before.toString('base64'))
    await p.goto(url)
    await button(1).waitFor()
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    await cold(before.toString('base64'))
    await tap(1)
    await tap(99)
    await tap(104)
    await button(id).waitFor()
    const prior=await slot()
    const initial=burst?[38,2,12]:[0,2,30]
    assert.deepEqual(await inspect(),initial)
    if(burst){
      const r=await button(id).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
      await p.evaluate(()=>{window.taps=[]})
      for(let i=0;i<3;i++){
        if(i)await p.waitForTimeout(125)
        await p.touchscreen.tap(x,y)
      }
      await p.waitForTimeout(140)
      const times=await p.evaluate(()=>window.taps)
      const down=times.filter(a=>a[0]==='pointerdown')
      assert.equal(down.length,3)
      const gaps=down.slice(1).map((a,i)=>a[1]-times.filter(b=>b[0]==='pointerup')[i][1])
      assert.ok(gaps.every(t=>t>0&&t<350),'inconclusive timing '+gaps)
      console.log(width,'presses',down.map(a=>a[2]),gaps)
      assert.deepEqual(await inspect(),initial,'unconfirmed wait changed the year')
      await offer()
      await p.waitForTimeout(420)
      await tap(216)
    }else{
      await tap(id)
      await button(215).waitFor()
      await key('Tab')
      await visible(215)
      await offer()
      await key('Enter')
      await button(id).waitFor()
      assert.equal(await slot(),prior,'Cancel changed the saved career')
      await tap(id)
      await button(215).waitFor()
      await key('Tab')
      await key('ArrowRight')
      await visible(216)
      await p.keyboard.down('Space')
      await key('Shift+Tab')
      await p.keyboard.up('Space')
      await visible(215)
      assert.equal(await slot(),prior)
      await key('Tab')
      await visible(216)
      await key('Space')
    }
    await button(210).waitFor()
    const expected=burst?[40,2,10]:id===214?[0,0,30]:[50,2,0]
    assert.deepEqual(await inspect(),expected,'confirmed decision')
    const after=await slot()
    await cold(after)
    assert.deepEqual(await inspect(),expected,'cold read')
    await tap(1)
    await tap(99)
    await tap(104)
    await button(210).waitFor()
    assert.equal(await button(214).count(),0)
    assert.deepEqual(await inspect(),expected)
    assert.deepEqual(errors,[])
    console.log('PASS offline calendar',width,height,id,expected)
  }finally{await p.close()}
}
let bad=0
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
    for(const id of [213,214,211]){
      try{await trial(w,h,id,id===211)}
      catch(e){bad++;console.error('FAIL',w,h,id,e.message,e.stack.split('\n')[1])}
    }
  }
}finally{await browser.close()}
assert.equal(bad,0)
