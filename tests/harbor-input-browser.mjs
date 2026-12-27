// The contract checkpoint and all elapsed years come from the shipping game.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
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
function paid(){
  const g=restore(berth)
  act(g,15,53,84,16)
  const b=new DataView(g.memory.buffer)
  for(let n=0;n<7500&&b.getUint32(44,true)!==0;n++)g.update(0)
  assert.equal(g.funds(),5)
  assert.equal(b.getUint32(44,true),0)
  return Buffer.from(snapshot(g))
}

const earned=paid()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function harbor(width,height,pin){
  const before=pin?berth:earned
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(5800)
  p.on('pageerror',err=>errors.push(err.message))
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const tap=n=>button(n).tap()
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.getItem('seed')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('seed','yes')
      }
      window.taps=[]
      document.addEventListener('pointerdown',e=>taps.push([e.timeStamp,e.target.closest('button')?.dataset.action]),true)
    },before.toString('base64'))
    await p.goto(url)
    await button(1).waitFor()
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await slot(),before.toString('base64'))
    for(const n of [1,99,104,218])await tap(n)
    const source=pin?219:221, next=source===219?221:222
    await button(source).waitFor()
    await button(source).scrollIntoViewIfNeeded()
    await p.waitForTimeout(425)
    const r=await button(source).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
    await p.evaluate(()=>{window.taps=[]})
    for(let i=0;i<3;i++){
      if(i)await p.waitForTimeout(128)
      await p.touchscreen.tap(x,y)
    }
    await p.waitForTimeout(180)
    const presses=await p.evaluate(()=>taps)
    console.log(width,'Harbor Light',source,presses)
    assert.equal(presses.length,3)
    assert.equal(presses[0][1],String(source))
    for(let i=1;i<3;i++)assert.ok(presses[i][0]-presses[i-1][0]<350)
    assert.equal(restore(Buffer.from(await slot(),'base64')).funds(),pin?2:3,'repeat made another purchase')
    await button(next).waitFor()
    await p.waitForTimeout(420)
    await tap(next)
    await button(next).waitFor({state:'detached'})
    const raw=await slot()
    const balance=pin?0:2
    assert.equal(restore(Buffer.from(raw,'base64')).funds(),balance)
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await slot(),raw)
    assert.equal(restore(Buffer.from(raw,'base64')).funds(),balance)
    assert.deepEqual(errors,[])
    console.log('PASS offline Return Log',width,height,source,next,balance)
  }finally{await p.close()}
}
async function desktop(){
  const raw=earned.toString('base64')
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(7500)
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.getItem('seed')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('seed','yes')
      }
      const make=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const r=await make(...args),g=r.instance.exports
        const d=new DataView(g.memory.buffer)
        window.where=id=>{
          for(let i=0;i<g.actionCount.value;i++){
            const a=10000+20*i
            if(d.getInt32(a+16,true)===id)return [0,4,8,12].map(j=>d.getInt32(a+j,true))
          }
        }
        return r
      }
    },raw)
    await p.goto(url)
    await p.waitForFunction(()=>window.where?.(1))
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    const rect=async id=>(await p.waitForFunction(id=>window.where?.(id),id)).jsonValue()
    const hit=async id=>{
      const [x,y,w,h]=await rect(id)
      const r=await p.locator('canvas').first().boundingBox()
      const xy=[r.x+(x+w/2)*r.width/640,r.y+(y+h/2)*r.height/360]
      await p.mouse.click(...xy)
      return xy
    }
    await rect(1)
    assert.equal(await slot(),raw)
    for(const id of [1,99,104,218,219])await hit(id)
    const area=await rect(221)
    const xy=await hit(221)
    const next=await rect(222)
    await p.mouse.click(...xy)
    await p.waitForTimeout(170)
    const balance=()=>slot().then(bytes=>restore(Buffer.from(bytes,'base64')).funds())
    assert.equal(await balance(),3,'second click on co-funding also signed the supplier')
    assert.ok(area[1]+area[3]<=next[1],'supplier rectangles overlap')
    await hit(222)
    await p.waitForTimeout(150)
    assert.equal(await balance(),2)
    const saved=await slot()
    assert.ok((await p.reload()).fromServiceWorker())
    await rect(1)
    assert.equal(await slot(),saved)
    console.log('PASS offline desktop co-funding and separate supplier',area,next)
  }finally{await p.close()}
}
async function keys(width,height){
  const before=earned.toString('base64')
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const select=n=>button(n).evaluate(el=>[
    el===document.activeElement,el.matches('.primary'),el.matches(':focus-visible')
  ])
  const key=k=>p.keyboard.press(k)
  p.setDefaultTimeout(5800)
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.getItem('seed')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('seed','yes')
      }
    },before)
    await p.goto(url)
    await button(1).waitFor()
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await slot(),before)
    for(const n of [1,99,104,218])await button(n).tap()
    await button(219).waitFor()
    await key('Tab')
    const focused=await select(219)
    await p.screenshot({path:'build/return-log-'+width+'.png'})
    await key('Enter')
    await p.waitForTimeout(140)
    const balance=()=>slot().then(bytes=>restore(Buffer.from(bytes,'base64')).funds())
    console.log(width,'Pin Skyline focus',focused,'balance',await balance())
    assert.equal(await balance(),5,'pin bought the light')
    assert.deepEqual(focused,[true,true,true])
    await button(219).waitFor({state:'detached'})
    await key('Tab')
    assert.deepEqual(await select(221),[true,true,true])
    await key('Space')
    await button(222).waitFor()
    assert.equal(await balance(),3)
    await key('Shift+Tab')
    assert.deepEqual(await select(100),[true,true,true])
    // Tab can leave the last control for the browser. Walk back through the log.
    await key('Shift+Tab')
    assert.deepEqual(await select(218),[true,true,true])
    await key('Shift+Tab')
    assert.deepEqual(await select(222),[true,true,true])
    await key('Enter')
    await button(222).waitFor({state:'detached'})
    assert.equal(await balance(),2)
    const saved=await slot()
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await slot(),saved)
    console.log('PASS offline keyboard Return Log',width,height)
  }finally{await p.close()}
}

let bad=0
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
    if(w<600){
      try{await keys(w,h)}
      catch(e){bad++;console.error('FAIL keys',w,h,e.message,e.stack.split('\n').find(line=>line.includes('    at ')))}
    }
    for(const pin of [true,false]){
      try{await harbor(w,h,pin)}
      catch(e){bad++;console.error('FAIL',w,h,pin,e.message,e.stack.split('\n').find(line=>line.includes('    at ')))}
    }
  }
  try{await desktop()}
  catch(e){bad++;console.error('FAIL mouse',e.message,e.stack.split('\n').find(line=>line.includes('    at ')))}
}finally{await browser.close()}
assert.equal(bad,0)
