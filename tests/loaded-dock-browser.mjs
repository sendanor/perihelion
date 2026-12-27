// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// FL06S. Start one tick before the first crossing of 100 m. Use only
// keyboard input and the host's own persistence after staging the flight.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const code=new WebAssembly.Module(bytes)
const fresh=()=>new WebAssembly.Instance(code).exports
const save=g=>Buffer.from(snapshot(g))
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const tick=(g,n,mask=0)=>{for(let i=0;i<n;i++)g.update(mask)}
function cold(b){
  const g=fresh()
  continueSave(g,b)
  assert.ok(save(g).equals(b),'Continue must preserve the slot')
  return g
}
const launch=fresh()
launch.boot(0)
launch.timeline_seed(4n)
for(let i=0;i<4;i++){launch.frame(0);launch.key(1)}
launch.key(7)
tick(launch,3995)
const start=save(launch)
assert.ok(launch.range()>100&&launch.range()<100.5)
assert.equal(word(launch,48),2)
console.log('First freight',sha(bytes),sha(start))

// Schedule normal draw callbacks. Leave inputs, storage and all game
// updates to the host. Read the slot as written, never call pack in Chrome.
function monitor(raw){
  const slot='sunwake.flight'
  if(!sessionStorage.getItem('loaded')){
    sessionStorage.setItem('loaded','1')
    localStorage.setItem(slot,raw)
  }
  const install=WebAssembly.instantiate.bind(WebAssembly),raf=requestAnimationFrame.bind(window)
  let draw,game,ticks=0
  WebAssembly.instantiate=async(...args)=>{
    const result=await install(...args)
    game=result.instance.exports
    return result
  }
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.hasDraw=()=>!!draw
  window.observe=n=>{
    do{
      const k=Math.min(n,5),frame=draw
      draw=null
      ticks+=k
      n-=k
      frame(1000+ticks*1000/60+(ticks?0.25:0))
    }while(n)
    const v=new DataView(game.memory.buffer)
    return {
      scene:game.scene.value,err:game.storageError.value,raw:localStorage.getItem(slot),
      fields:[0,40,44,48,52,56,60,100,104,108].map(p=>v.getUint32(p,true)),
      r:game.range(),s:game.speed(),vx:v.getFloat64(80,true),
      yawRate:v.getInt32(3004,true),ready:game.dock_ready(),end:game.impact_port(),eta:game.impact_tenths()
    }
  }
}

async function fly(browser,brake,attempt,turn=false){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const began=performance.now()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const g=cold(start)
  const fit=brake===316
  async function paint(n=0,mask=0){
    tick(g,n,mask)
    const s=await page.evaluate(n=>window.observe(n),n)
    assert.equal(s.err,0)
    assert.equal(s.scene,g.scene.value)
    assert.deepEqual(s.fields,[0,40,44,48,52,56,60,100,104,108].map(p=>word(g,p)))
    assert.deepEqual([s.r,s.s,s.ready,s.end,s.eta],
      [g.range(),g.speed(),g.dock_ready(),g.impact_port(),g.impact_tenths()])
    return s
  }
  const stored=(s,b)=>assert.ok(Buffer.from(s.raw,'base64').equals(b),'slot at '+s.fields[0])
  async function key(name,id){
    g.frame(0)
    g.key(id)
    await page.keyboard.press(name)
    return paint()
  }
  async function reload(b){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasDraw())
    const title=await page.evaluate(()=>window.observe(0))
    assert.equal(title.scene,0)
    stored(title,b)
    assert.ok(await page.evaluate(name=>!navigator.onLine&&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,'game.'+sha(bytes).slice(0,16)+'.wasm'))
    await page.keyboard.press('Enter')
    const s=await paint()
    stored(s,b)
    return s
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(monitor,start.toString('base64'))
    await page.context().setOffline(true)
    await reload(start)
    const at100=await paint(1)
    assert.ok(at100.r<=100&&at100.r>99.5)
    const handoff=await key('f',7)
    assert.equal(handoff.fields[3],0)
    assert.equal(handoff.vx,at100.vx)
    const drift=await paint(30)
    assert.equal(drift.vx,at100.vx)
    assert.equal(drift.fields[7],at100.fields[7])
    await page.keyboard.down('s')
    await paint(brake,8)
    await page.keyboard.up('s')
    if(turn){
      await paint(24)
      await page.keyboard.down('a')
    }
    assert.ok((await paint(turn?3:27,turn?1:0)).r>5)
    const five=await paint(1,turn?1:0)
    if(turn)await page.keyboard.up('a')
    assert.ok(five.r<=5&&five.r>4.95)
    assert.equal(five.s<=2,fit)
    assert.equal(five.ready,Number(fit&&!turn))
    assert.deepEqual(five.fields.slice(1,7),[2,1,0,5,0,0])
    const before=save(g)
    console.log('At five',brake,attempt,five.fields[0],five.r,five.s,sha(before))
    if(turn){
      assert.equal(five.yawRate,-1050)
      const blocked=await key('Enter',1)
      assert.ok(save(g).equals(before))
      stored(blocked,before)
      const resumed=await reload(before)
      assert.equal(resumed.yawRate,five.yawRate)
      const last=await paint(9)
      assert.deepEqual([last.yawRate,last.ready],[-2,0])
      const still=await paint(1)
      assert.deepEqual([still.yawRate,still.ready],[0,1])
      const docked=await key('Enter',1)
      assert.deepEqual(docked.fields.slice(1,7),[2,2,0,5,0,0])
      await reload(save(g))
      console.log('PASS spinning Dock refused, cold stop 9+1, fresh Dock',sha(before),sha(save(g)))
      return
    }
    if(attempt){
      const latched=await key('Enter',1)
      if(fit){
        assert.deepEqual(latched.fields.slice(1,7),[2,2,0,5,0,0])
        const secured=save(g)
        stored(latched,secured)
        await reload(secured)
        const moved=await key('Enter',1)
        assert.deepEqual(moved.fields.slice(1,7),[3,2,0,0,5,0])
        const stock=save(g)
        stored(moved,stock)
        await reload(stock)
        await key('Enter',1)
        assert.ok(save(g).equals(stock))
        assert.deepEqual((await paint(179)).fields.slice(4,7),[0,5,0])
        const done=await paint(1)
        assert.deepEqual(done.fields.slice(1,7),[4,2,0,0,0,5])
        stored(done,save(g))
        await reload(save(g))
        console.log('PASS load, unload, duplicate, production and cold slots',sha(secured),sha(stock),sha(save(g)))
        return
      }
      assert.ok(save(g).equals(before),'overspeed Dock changed the approach')
      stored(latched,before)
    }
    const hit=fit?9832:9517
    const warning=await paint(hit-word(g,0)-1)
    assert.deepEqual([warning.end,warning.eta,warning.vx],[1,1,five.vx])
    const contact=await paint(1)
    assert.deepEqual(contact.fields.slice(1,7),[2,1,0,5,0,0])
    assert.equal(contact.r,144)
    assert.ok(contact.vx<five.vx&&contact.s<0.4)
    const bounce=save(g)
    stored(contact,bounce)
    const resumed=await reload(bounce)
    assert.equal(resumed.vx,contact.vx)
    const after=await paint(1)
    assert.ok(after.r<144&&after.vx===contact.vx)
    console.log('PASS coast, one rebound, cold next tick',hit,sha(bounce),sha(save(g)))
    return bounce
  }finally{
    await page.close()
    console.log('Elapsed ms',brake,attempt,turn,Math.round(performance.now()-began))
    assert.deepEqual(errors,[])
  }
}

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  console.log('Chrome',browser.version())
  await fly(browser,316,true,true)
  await fly(browser,316,true)
  await fly(browser,316,false)
  const denied=await fly(browser,315,true)
  const untouched=await fly(browser,315,false)
  assert.ok(denied.equals(untouched),'denied Dock and unbroken coast diverged')
}finally{await browser.close()}
