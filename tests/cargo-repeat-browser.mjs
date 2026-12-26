// Repeat at the Accept/Undock boundary or over a disappearing Transfer.
// Both saves come from a new pilot and the actual first guided flight.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const state=g=>[40,44,52,56,60].map(n=>new DataView(g.memory.buffer).getUint32(n,true))
const stash=g=>Buffer.from(snapshot(g)).toString('base64')
const starts=[50,51].map(pilot=>{
  const g=new WebAssembly.Instance(code).exports
  g.boot(0)
  for(const id of [2,pilot]){g.frame(0);g.touch_action(g.scene.value,id)}
  assert.deepEqual(state(g),[0,0,0,0,0])
  const home=stash(g)
  for(const key of [1,1,7]){g.frame(0);g.key(key)}
  for(let t=0;t<7500&&state(g)[1]!==2;t++)g.update(0)
  assert.deepEqual(state(g),[2,2,5,0,0])
  return {home,mill:stash(g)}
})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,pilot,gesture){
  const atMill=gesture==='transfer'
  const snapped=gesture==='gap'
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const btn=id=>p.locator('#deck [data-action="'+id+'"]')
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const start=atMill?starts[pilot].mill:starts[pilot].home
  const scene=()=>p.locator('#shell').getAttribute('data-page')
  const errors=[]
  const downloads=[]
  p.on('download',file=>downloads.push(file.suggestedFilename()))
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='1'
      }
      window.log=[]
      for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
        log.push([type,e.timeStamp,e.target.closest('button')?.dataset.action,e.clientX])
      },true)
    },start)
    await p.goto(url)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await btn(1).waitFor()
    assert.equal(await slot(),start)
    await btn(1).tap()
    await btn(15).waitFor()
    await p.waitForTimeout(420)
    const r=await btn(15).boundingBox()
    // At 568 × 320 Chrome 159 delivers the physical lift at x=469
    // but dispatches a click on Accept at x=459. Undock starts at 476.
    const x=snapped?469:atMill?Math.round(r.x+r.width/2):Math.floor(r.x+r.width)-2
    const y=Math.round(r.y+r.height/2)
    await p.evaluate(()=>{window.log=[]})
    await p.touchscreen.tap(x,y)
    await p.waitForTimeout(130)
    await p.touchscreen.tap(x+(atMill?0:10),y)
    await p.waitForTimeout(140)
    const trace=await p.evaluate(()=>window.log)
    const [,up,click,down]=trace
    assert.equal(up[0],'pointerup')
    assert.equal(click[0],'click')
    assert.equal(click[2],'15')
    assert.equal(down[0],'pointerdown')
    const gap=down[1]-click[1]
    console.log(width,gesture,x,y,down[2],Math.round(gap),'ms','lift/click/press',up[3],click[3],down[3])
    assert.ok(gap>0&&gap<350,'inconclusive click to press timing')
    assert.equal(down[3]-up[3],atMill?0:10)
    if(snapped){
      assert.equal(down[2],'15','did not reach Undock')
      assert.ok(down[3]-click[3]>=16,'browser did not adjust this tap')
    }
    assert.deepEqual(downloads,[],'the tap exported a save')
    assert.equal(await scene(),'1','a second tap opened another panel')
    const expected=atMill?[3,2,0,5,0]:[1,0,5,0,0]
    const read=async()=>{
      const g=new WebAssembly.Instance(code).exports
      continueSave(g,Buffer.from(await slot(),'base64'))
      assert.deepEqual(state(g),expected)
    }
    await read()
    if(!atMill){
      const next=await btn(15).boundingBox()
      assert.ok(next.x-r.x-r.width>=16,'overlapping tap tolerance')
    }
    // Pause deliberately. Preserve that exact write across a real reload.
    await p.waitForTimeout(380)
    await btn(14).tap()
    await p.waitForSelector('#shell[data-page="2"]')
    const paused=await slot()
    await read()
    assert.ok((await p.reload()).fromServiceWorker())
    await btn(1).waitFor()
    assert.equal(await slot(),paused)
    await btn(1).tap()
    await p.waitForSelector('#shell[data-page="1"]')
    if(atMill){
      await p.waitForFunction(()=>{
        const raw=atob(localStorage.getItem('sunwake.flight'))
        return raw.charCodeAt(40)===4
      })
      const g=new WebAssembly.Instance(code).exports
      continueSave(g,Buffer.from(await slot(),'base64'))
      assert.deepEqual(state(g),[4,2,0,0,5])
    }else{
      await btn(15).tap()
      await p.waitForSelector('#shell[data-mode="flight"]')
    }
    assert.deepEqual(errors,[])
    console.log('PASS',width,height,pilot,gesture,atMill?'cold production':'deliberate undock')
  }finally{await p.close()}
}
let failures=0
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
    for(const gesture of ['edge','transfer','gap']){
      if(gesture==='gap' ? w!==568 : process.argv.includes('--gap'))continue
      try{await run(w,h,Number(w>380),gesture)}
      catch(e){failures++;console.error('FAIL',w,gesture,e.message,e.stack.split('\n').find(l=>l.includes('    at ')))}
    }
  }
}finally{await browser.close()}
assert.equal(failures,0)
