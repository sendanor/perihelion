// One pilot pauses during the last approach. Their other window docks,
// settles once, then closes. The old flight must remain exportable without
// undoing the newer delivery when the pilot tries to pause it again.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const id=file('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const code=new WebAssembly.Module(file('build/game.wasm'))
const flight=g=>{
  const view=new DataView(g.memory.buffer)
  return {time:view.getUint32(0,true),port:view.getUint32(44,true),motion:view.getUint32(48,true),
    x:view.getFloat64(64,true),vx:view.getFloat64(80,true),credits:g.funds(),paid:view.getUint32(2700,true)}
}
function approach(founder){
  const g=new WebAssembly.Instance(code).exports
  const act=n=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(n),String(n))
    g.touch_action(g.scene.value,n)
  }
  g.boot(0)
  for(const n of [2,50+founder,15,15,16])act(n)
  for(let n=0;n<6000&&flight(g).port!==2;n++)g.update(0)
  assert.equal(flight(g).port,2)
  act(15)
  for(let n=0;n<180;n++)g.update(0)
  act(15)
  act(53)
  act(84)
  g.key(7)
  for(let n=0;n<3870;n++)g.update(0)
  const state=flight(g)
  assert.ok(state.x>0&&state.vx<0)
  assert.deepEqual([state.port,state.paid,state.credits],[3,0,2])
  return Buffer.from(snapshot(g))
}
function read(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  assert.deepEqual(Buffer.from(snapshot(g)),bytes)
  const current=flight(g)
  // Replaying the approach may settle the load. Replaying a receipt must
  // never settle it again. Both saves converge on the same paid state.
  for(let n=0;n<400;n++)g.update(0)
  const atHome=flight(g)
  assert.deepEqual([atHome.port,atHome.x,atHome.vx,atHome.credits,atHome.paid],[0,0,0,5,1])
  return current
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const slot=async page=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
const click=(page,n)=>page.locator('#deck button[data-action="'+n+'"]').tap()
const pause=async page=>{
  await page.getByRole('button',{name:/^pause$/i}).tap()
  await page.locator('#deck button[data-action="8"]').waitFor()
}
async function trial(width,height,pilot){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  ctx.setDefaultTimeout(9500)
  await ctx.addInitScript(()=>{
    const instantiate=WebAssembly.instantiate.bind(WebAssembly)
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance.exports
      const data=new DataView(g.memory.buffer)
      window.inspector=()=>[g.scene.value,data.getUint32(44,true),data.getUint32(2700,true),g.funds(),data.getUint32(0,true)]
      return result
    }
  })
  async function offline(page,response,expected){
    assert.ok(response.fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),id)
    assert.deepEqual(await slot(page),expected)
    await click(page,1)
    await page.waitForFunction(()=>window.inspector()[0]===1)
  }
  try{
    const a=await ctx.newPage()
    const seed=approach(pilot)
    await a.addInitScript(data=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',data)
        sessionStorage.setItem('staged','yes')
      }
    },seed.toString('base64'))
    await a.goto(url)
    await a.waitForSelector('#status',{state:'hidden'})
    await a.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await ctx.setOffline(true)
    await offline(a,await a.reload(),seed)
    await pause(a)
    const fresh=await slot(a)
    const first=read(fresh)
    assert.deepEqual([first.port,first.credits,first.paid],[3,2,0])
    const b=await ctx.newPage()
    await offline(b,await b.goto(url),fresh)
    await b.waitForFunction(()=>window.inspector()[1]===0)
    await pause(b)
    const closed=await slot(b)
    const settled=read(closed)
    assert.deepEqual([settled.port,settled.credits,settled.paid],[0,5,1])
    await b.close()
    await a.bringToFront()
    assert.deepEqual(await slot(a),closed)
    await click(a,1)
    await a.waitForFunction(t=>window.inspector()[4]>t+10,first.time)
    await pause(a)
    const stored=await slot(a)
    const storedState=read(stored)
    const [download]=await Promise.all([a.waitForEvent('download'),click(a,8)])
    const exported=file(await download.path())
    const own=read(exported)
    console.log(id,width,JSON.stringify({first,settled,own,storedState}))
    assert.deepEqual([own.port,own.credits,own.paid],[3,2,0])
    assert.ok(own.time>first.time&&own.x<first.x)
    assert.ok(stored.equals(closed),'older flight replaced the earned freight payment')
    assert.equal(await a.locator('#save-alert').textContent(),'SAVE CHANGED. EXPORT BEFORE RELOAD.')
    assert.deepEqual(await slot(a),stored)
    await offline(a,await a.reload(),stored)
    const resumed=await a.evaluate(()=>window.inspector())
    assert.deepEqual(resumed.slice(1,4),[0,1,5])
    assert.deepEqual(errors,[])
    console.log('PASS offline freight receipt, separate file and cold Continue',width)
  }finally{await ctx.close()}
}
try{await trial(320,568,0);await trial(568,320,1)}finally{await browser.close()}
