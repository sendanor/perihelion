// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Serve dist locally. SYSTEM_SAVES points at three unmodified v10 files
// from the same real return. This exercises the UI at saved boundaries,
// not an uninterrupted end-to-end flight. No command injection.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
// A v49 control is a separate immutable flight. Never mix the two clocks.
const previous=process.argv.includes('--v49-fixtures')
const campaignTick=previous?4668:4680
const folder=process.env.SYSTEM_SAVES||'build/system-views'
const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm='game.'+sha(file(process.env.GAME_WASM||'build/game.wasm')).slice(0,16)+'.wasm'
const seed={}
for(const [name,digest] of Object.entries(previous?{
  hold:'12381c6be96a6685b416921bdaff42110de12da73459ab0d8f11c2c2cec8da1a',
  call:'2d57d379dd801425a56b22b88ef0ccd994e3bcedb226cafadc85e43387bc6451',
  match:'32db8db7ba379bdbb3fef365ef0deddea426a897956e90b9211ab1872cdb798b'
}:{
  hold:'0ebb20b6c00f214a563507418743d77dbc0e54336141ee01453fba9075da3064',
  call:'1da7b37dab684457558c943bee279d5f2743a199c5c102071b91e0fb5e12a5bb',
  match:'5e95de8444d6a664ef8fc655998b0be4346174c9b0e92c9010637afbd1a48169'
})){
  const b=file(join(folder,name+'.sav'))
  assert.equal(sha(b),digest,name)
  assert.equal(b.readUInt32LE(28),10)
  seed[name]=b.toString('base64')
}

// Drive only the ordinary host's animation timestamps. The real host
// performs every update, input, draw and write. Observe the actual slot
// and Wasm records, never pack or modify the instance from the test.
function monitor(){
  const slot='sunwake.flight',input=sessionStorage.getItem('system-fixture')
  if(input){
    sessionStorage.removeItem('system-fixture')
    localStorage.setItem(slot,input)
  }
  const install=WebAssembly.instantiate.bind(WebAssembly),raf=requestAnimationFrame.bind(window)
  let draw,game,now=1000
  window.helmEvents=[]
  for(const name of ['pointerdown','pointerup','pointercancel','click'])
    document.addEventListener(name,e=>{
      if(e.isTrusted && e.target.closest?.('[data-action="934"]'))window.helmEvents.push(name)
    },true)
  WebAssembly.instantiate=async(...args)=>{
    const result=await install(...args)
    game=result.instance.exports
    return result
  }
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.hasFrame=()=>!!draw
  window.observe=(steps=0)=>{
    // Stay below the host's 100 ms stall cutoff. Fractional slack
    // separates exact tick boundaries from floating-point round-off.
    do{
      const n=Math.min(5,steps),frame=draw
      draw=null
      now+=n*1000/60+(steps && n===steps ? 0.25 : 0)
      frame(now)
      steps-=n
    }while(steps)
    const v=new DataView(game.memory.buffer)
    const u=p=>v.getUint32(p,true)
    const text=sel=>document.querySelector(sel)?.textContent||''
    return {
      scene:game.scene.value,domain:game.helm_domain(),active:game.timeline_active(),
      E:Number(game.timeline_now()),C:u(0),F:u(7102428),stage:u(7102424),
      fuel:v.getFloat64(7102400,true),pose:[...new Float64Array(game.memory.buffer,7102304,6)],
      port:u(44),tank:u(100),depot:u(140),leak:u(7103592),repairs:u(7103836),
      binding:[...new Uint8Array(game.memory.buffer,5451320+24,4)],
      menu:game.site_epoch.value,cursor:game.actionFocus.value,
      focus:Number(document.activeElement.dataset.action),
      buttons:[...document.querySelectorAll('#deck button[data-action]')].map(b=>Number(b.dataset.action)),
      notice:text('#deck .notice'),time:text('.landing-time'),terms:text('#route-terms'),
      error:game.storageError.value,raw:localStorage.getItem(slot)
    }
  }
}

// Check the upper and lower edges in addition to the centre. Individual
// glyphs can spill even when the element's outer box fits the viewport.
function layoutErrors(){
  const failures=[]
  const select=sel=>[...document.querySelectorAll(sel)].filter(el=>el.getClientRects().length)
  const name=el=>el.dataset.action||el.textContent||el.className
  for(const el of select('#deck button, .landing-time, #deck .pad')){
    const r=el.getBoundingClientRect()
    if(r.width<44 || r.height<44 || r.left<-.5 || r.top<-.5 ||
       r.right>innerWidth+.5 || r.bottom>innerHeight+.5)
      failures.push([name(el),'target',r.toJSON()])
    for(const y of [r.top+3,r.y+r.height/2,r.bottom-3]){
      const hit=document.elementFromPoint(r.x+r.width/2,y)
      if(!el.contains(hit))failures.push([name(el),'covered',y,hit?.outerHTML.slice(0,90)])
    }
  }
  for(const el of select('#deck button,.landing-time,.landing-data div,.notice,#route-terms')){
    const r=el.getBoundingClientRect(),range=document.createRange()
    range.selectNodeContents(el)
    for(const t of range.getClientRects()){
      if(t.width && (t.left<r.left-1 || t.right>r.right+1 || t.top<r.top-1 || t.bottom>r.bottom+1)){
        failures.push([name(el),'text overflow',r.toJSON(),t.toJSON()])
        break
      }
    }
  }
  return failures
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
async function exercise(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err.message))
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const paint=async(steps=0)=>{
    const s=await page.evaluate(n=>window.observe(n),steps)
    assert.equal(s.error,0)
    return s
  }
  const shot=part=>page.screenshot({path:join(folder,'system-'+width+'-'+part+'.png')})
  async function check(part){
    await shot(part)
    assert.deepEqual(await page.evaluate(layoutErrors),[],width+' '+part)
  }
  async function tap(id){
    await button(id).tap()
    return paint()
  }
  async function load(raw,stage,fromFixture=false){
    if(fromFixture)await page.evaluate(v=>sessionStorage.setItem('system-fixture',v),raw)
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasFrame())
    const title=await paint()
    assert.equal(title.scene,0)
    assert.ok(title.raw===raw,'title replaced the staged bytes')
    assert.ok(await page.evaluate(name=>!navigator.onLine &&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    const s=await tap(1)
    assert.ok(s.raw===raw,'Continue replaced the checkpoint')
    assert.deepEqual([s.active,s.C,s.scene,s.stage],[1,campaignTick,stage?49:1,stage])
    return s
  }
  // Confirm the exact in-memory flight prefix and branch against the
  // new slot on reload. Physical contact folds F without advancing E.
  const signature=s=>[s.scene,s.domain,s.E,s.C,s.F,s.stage,s.fuel,s.pose,s.port,s.tank,s.depot,s.binding,s.leak,s.repairs]
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(monitor)
    await page.context().setOffline(true)

    const held=await load(seed.hold,4,true)
    assert.deepEqual([held.domain,held.F,held.port,held.binding],[1,329738,3,[4,4,1,0]])
    assert.match(await button(1181).textContent(),/CHOOSE STATION/i)
    const picker=await tap(1181)
    assert.deepEqual([picker.domain,picker.focus,picker.cursor,picker.buttons],[3,1218,0,[1218,1216,1217]])
    assert.match(picker.terms,/CLEARANCE REQUIRED ON APPROACH/i)
    await check('picker')
    assert.deepEqual(signature(await paint(5)),signature(picker),'picker must pause')
    const cancelled=await tap(1218)
    assert.deepEqual(signature(cancelled),signature(held))
    assert.ok(cancelled.raw===held.raw)
    await tap(1181)
    if(width===320){
      await page.keyboard.press('ArrowUp')
      const chosen=await paint()
      assert.deepEqual([chosen.focus,chosen.cursor],[1217,2])
      await page.keyboard.press('Enter')
    }else await button(1217).tap()
    const plan=await paint()
    assert.deepEqual([plan.domain,plan.stage,plan.binding],[2,11,[3,2,1,2]])
    assert.deepEqual([plan.E,plan.F,plan.fuel,plan.port],[held.E,held.F,held.fuel,3])
    assert.match(plan.notice,/HAVEN.*TRANSFER/)
    assert.deepEqual(plan.buttons,[934,1213,936,939])
    assert.ok(plan.raw!==held.raw)
    await check('plan')
    const restored=await load(plan.raw,11)
    assert.deepEqual(signature(restored),signature(plan))
    // A held engine command from the old helm must not cut the plan
    // when the picker closes, even though all three views use scene 49.
    await page.keyboard.down('r')
    try{
      assert.equal((await tap(1213)).domain,3)
      await tap(1218)
      const next=await paint(1)
      assert.deepEqual([next.E,next.F,next.binding[1]],[plan.E+1,plan.F+1,2])
    }finally{await page.keyboard.up('r')}

    const approach=await load(seed.call,12,true)
    assert.deepEqual([approach.E,approach.F,approach.binding],[673856,601856,[3,1,1,0]])
    assert.deepEqual(approach.buttons,[934,1213,1214,936,939])
    assert.match(approach.notice,/APPROACH \/ REQUEST CLEARANCE/)
    assert.ok(await page.locator('.landing-time').isDisabled())
    assert.match(approach.time,/×1$/)
    await check('call')
    const pending=await tap(1214)
    assert.deepEqual(signature(pending),signature(approach),'a radio call does not move or dock')
    assert.ok(pending.raw!==approach.raw)
    assert.match(pending.notice,/CALL SENT.*\nWAIT FOR TRAFFIC/)
    assert.deepEqual(pending.buttons,[934,1213,936,939])
    const again=await load(pending.raw,12)
    assert.deepEqual(signature(again),signature(pending))
    assert.match(again.notice,/WAIT FOR TRAFFIC/)
    await check('wait')
    const before=await paint(89)
    assert.equal(before.E,approach.E+89)
    assert.match(before.notice,/WAIT FOR TRAFFIC/)
    // Hold Manual across the reply on the very same button. The lift
    // must not seize the helm. A new press at the same spot must work.
    const box=await button(934).boundingBox()
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    let grant
    try{
      await touch('touchStart',[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}])
      grant=await paint(1)
      await touch('touchEnd')
    }finally{await cdp.detach()}
    assert.deepEqual(await page.evaluate(()=>window.helmEvents),['pointerdown','pointerup','click'])
    assert.notEqual(grant.menu,before.menu)
    assert.deepEqual([grant.stage,grant.E,grant.F,grant.binding[1]],[12,approach.E+90,approach.F+90,1])
    assert.match(grant.notice,/CLEARED \/ MATCH MOTION/)
    const lifted=await paint()
    assert.deepEqual(signature(lifted),signature(grant))
    assert.ok(lifted.raw===grant.raw)
    assert.deepEqual(lifted.buttons,[934,1213,936,939])
    await check('clear')
    const manual=await tap(934)
    assert.equal(manual.binding[1],0)
    assert.match(manual.notice,/MANUAL/)
    assert.equal(manual.E,grant.E)

    const matched=await load(seed.match,13,true)
    assert.deepEqual([matched.E,matched.F,matched.binding],[677657,605657,[3,1,1,0]])
    assert.match(matched.notice,/MATCHED \/ CONFIRM DOCK/)
    assert.deepEqual(matched.buttons,[934,1213,1215,936,939])
    await check('match')
    const berth=await tap(1215)
    assert.deepEqual([berth.scene,berth.domain,berth.port,berth.stage,berth.F,berth.binding],
      [1,0,0,0,0,[0,0,0,0]])
    assert.equal(berth.E,matched.E)
    assert.deepEqual([matched.leak,berth.leak,berth.repairs],[1,1,matched.repairs])
    assert.equal(berth.C,matched.C)
    assert.equal(berth.tank,Math.min(10000,matched.tank+matched.depot))
    assert.equal(berth.tank+berth.depot,matched.tank+matched.depot)
    assert.ok(berth.raw!==matched.raw)
    assert.equal(await button(1215).count(),0)
    const cold=await load(berth.raw,0)
    assert.deepEqual(signature(cold),signature(berth),'no second service at Continue')
    await shot('haven')
    console.log('PASS offline',width,height,'Haven picker, stale release, clearance and latch',
      [plan,pending,berth].map(s=>sha(Buffer.from(s.raw,'base64'))))
  }catch(error){
    await shot('failure').catch(()=>{})
    throw error
  }finally{
    await page.close()
    assert.deepEqual(errors,[])
  }
}
try{
  console.log('Chrome',browser.version(),wasm)
  for(const [w,h] of [[320,568],[568,320]])await exercise(w,h)
}finally{await browser.close()}
