// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Serve dist on GAME_URL. Use the damaged Kestrel departure prepared by
// tests/system-route.mjs --fixtures. Only the first offline boot is staged.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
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
const seed=file(join(folder,'initial.sav'))
assert.equal(sha(seed),previous?
  '00264ddf40c5a5b9f54f18c99a373e4caea6c5756f879f252660c1e37a6b3029':
  '03848a52976005ad061860810e0e3aaeeb9771f380f5d4866f953e7cc33217cc')
assert.equal(seed.readUInt32LE(28),10)

// A real tap invalidates the ordinary host's draw throttle. Present that
// frame without adding flight ticks. All input and writes go through the UI.
function monitor(){
  const slot='sunwake.flight',input=sessionStorage.getItem('system-fixture')
  if(input){
    sessionStorage.removeItem('system-fixture')
    localStorage.setItem(slot,input)
  }
  const install=WebAssembly.instantiate.bind(WebAssembly),raf=requestAnimationFrame.bind(window)
  let draw,game
  WebAssembly.instantiate=async(...args)=>{
    const result=await install(...args)
    game=result.instance.exports
    return result
  }
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.hasFrame=()=>!!draw
  window.observe=()=>{
    const frame=draw
    draw=null
    frame(1000)
    const memory=game.memory.buffer,v=new DataView(memory)
    const u=p=>v.getUint32(p,true)
    const bytes=(p,n)=>[...new Uint8Array(memory,p,n)]
    const text=sel=>document.querySelector(sel)?.textContent.trim().replace(/\s+/g,' ')||''
    return {
      scene:game.scene.value,domain:game.helm_domain(),active:game.timeline_active(),
      E:Number(game.timeline_now()),C:u(0),H:u(7102484),F:u(7102428),stage:u(7102424),
      fuel:v.getFloat64(7102400,true),pose:bytes(7102304,128),header:bytes(5451320,28),
      binding:bytes(5451344,4),lane:bytes(0,176),port:u(44),tank:u(100),depot:u(140),
      air:game.life_seconds(),leak:u(7103592),delay:game.wx_minutes(),
      report:text('#deck .brief'),status:text('.feedback[role=status] span'),
      kind:document.querySelector('.feedback')?.dataset.kind,
      choice:text('#deck [data-action="1182"]'),error:game.storageError.value,
      raw:localStorage.getItem(slot)
    }
  }
}

// Verify the actual text fragments, including wrapped leak and refusal
// messages. A matching string in a clipped scroll region is insufficient.
function layout(){
  const errors=[],targets=[]
  const onScreen=r=>r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
  const contains=(r,t)=>t.left>=r.left-1 && t.right<=r.right+1 && t.top>=r.top-1 && t.bottom<=r.bottom+1
  function visible(el,pattern){
    const text=el.firstChild,match=pattern.exec(text.textContent)
    if(!match){errors.push(['missing',String(pattern),el.textContent]);return}
    const range=document.createRange(),box=el.getBoundingClientRect()
    range.setStart(text,match.index)
    range.setEnd(text,match.index+match[0].length)
    const rects=[...range.getClientRects()].filter(t=>t.width && t.height)
    if(!rects.length || rects.some(t=>!onScreen(t)||!contains(box,t)))
      errors.push(['clipped',match[0],box.toJSON(),rects.map(r=>r.toJSON())])
  }
  const note=document.querySelector('#deck .brief')
  visible(note,/800\s+M\/S TOTAL \/ NO REFILL IN ORBIT/)
  visible(note,/LEAK \/ AIR\s+60\s+S/)
  visible(document.querySelector('.feedback[role=status] span'),/[\s\S]+/)
  for(const id of [931,932,1182]){
    const el=document.querySelector('#deck [data-action="'+id+'"]'),r=el.getBoundingClientRect()
    targets.push([id,r.x,r.y,r.width,r.height])
    if(!onScreen(r)||r.width<44||r.height<44||el.disabled)errors.push([id,'bounds',r.toJSON()])
    for(const y of [r.top+3,r.top+r.height/2,r.bottom-3]){
      const hit=document.elementFromPoint(r.left+r.width/2,y)
      if(!el.contains(hit))errors.push([id,'covered',y,hit?.outerHTML.slice(0,80)])
    }
    visible(el,/[\s\S]+/)
  }
  return {errors,targets}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
async function exercise(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',error=>errors.push(error.message))
  const shot=part=>page.screenshot({path:join(folder,'system-brief-'+width+'-'+part+'.png')})
  const paint=async()=>{
    const s=await page.evaluate(()=>window.observe())
    assert.equal(s.error,0)
    return s
  }
  async function tap(id){
    await page.locator('#deck [data-action="'+id+'"]').tap()
    return paint()
  }
  async function load(raw){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasFrame())
    const title=await paint()
    assert.equal(title.scene,0)
    assert.ok(title.raw===raw,'title replaced the checkpoint')
    assert.ok(await page.evaluate(name=>!navigator.onLine &&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    const s=await tap(1)
    assert.ok(s.raw===raw,'Continue replaced the checkpoint')
    return s
  }
  const physical=s=>[s.active,s.C,s.H,s.E,s.F,s.stage,s.lane,s.pose,s.header,s.air,s.leak]
  let slots
  async function chart(s,label,delay,blocked=false){
    await shot(label)
    assert.deepEqual([s.scene,s.domain,s.E,s.C,s.H,s.F,s.stage,s.port,s.air,s.leak,s.delay],
      [48,0,0,campaignTick,6508,0,0,2,60,1,delay])
    assert.equal(s.choice,delay?'DEPART +'+delay+' MIN':'DEPART NOW')
    assert.match(s.report,/ARRIVAL WEATHER UNKNOWN/)
    assert.doesNotMatch(s.report,/AT PAD|AT CONTACT|GUIDED APPROACH|SUITS BY PAD|AUTO LIFT|PEAK HEAT/)
    assert.equal(s.kind,blocked?'Blocked':'Caution')
    assert.equal(s.status,blocked?'NO SAFE ARC / CHANGE DEPARTURE TIME':'HULL LEAK / REPAIR BEFORE LAUNCH')
    const {errors,targets}=await page.evaluate(layout)
    assert.deepEqual(errors,[],width+' '+label+' '+JSON.stringify(errors))
    slots??=targets
    assert.deepEqual(targets,slots,'the launch or wait controls moved on '+label)
  }
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(monitor)
    await page.evaluate(raw=>sessionStorage.setItem('system-fixture',raw),seed.toString('base64'))
    await page.context().setOffline(true)
    const parked=await load(seed.toString('base64'))
    assert.deepEqual([parked.active,parked.scene,parked.port,parked.E],[1,1,2,0])
    // First opening the charter can initialize records. Compare only
    // against this career's own resulting checkpoint and live state.
    await tap(99)
    await tap(101)
    const before=await tap(930)
    await chart(before,'initial',0)
    for(const [id,label,delay] of [[931,'refused',0],[1182,'delay10',10],[1182,'delay20',20]]){
      const s=await tap(id)
      await chart(s,label,delay,id===931)
      assert.ok(s.raw===before.raw,label+' replaced the saved career')
      assert.deepEqual(physical(s),physical(before),label+' changed the active ship or committed time')
    }
    const launch=await tap(932)
    await shot('cape')
    assert.deepEqual([launch.scene,launch.domain,launch.port,launch.stage,launch.delay],[49,2,3,10,0])
    assert.deepEqual([launch.C,launch.H,launch.E,launch.F,launch.fuel,launch.air,launch.leak],
      [campaignTick,78508,72000,0,800,60,1])
    assert.deepEqual(launch.binding,[4,1,1,0])
    assert.deepEqual([launch.tank,launch.depot],[before.tank,before.depot])
    assert.ok(launch.raw && launch.raw!==before.raw,'Cape departure was not saved')
    const cold=await load(launch.raw)
    assert.deepEqual([cold.scene,cold.domain],[49,2])
    assert.deepEqual(physical(cold),physical(launch),'cold departure changed the ship or charged the wait twice')
    const digest=sha(Buffer.from(launch.raw,'base64'))
    console.log('PASS offline',width,height,'refusal, delay, Cape and cold restore',digest)
    return digest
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
  const portrait=await exercise(320,568)
  assert.equal(await exercise(568,320),portrait,'orientation changed the saved departure')
}finally{await browser.close()}
