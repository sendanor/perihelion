// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Serve the matching dist locally. --prepare needs only Node and the linked
// game. Chrome stages one checkpoint per fresh profile, before title startup.
// All subsequent reloads use the host's own slot. No calls into its controls.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage} from './lander-state.mjs'

const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const folder='build/final-metres'
mkdirSync(folder,{recursive:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const wasm='game.'+sha(bytes).slice(0,16)+'.wasm'
const code=new WebAssembly.Module(bytes)
const save=g=>Buffer.from(snapshot(g))
function cold(b){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,b)
  assert.ok(save(g).equals(b),'checkpoint changed on Continue')
  return g
}
function press(g,id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'unavailable command '+id)
  g.touch_action(g.scene.value,id)
}
const time=g=>Number(g.timeline_now())
function until(g,e,key=0){
  const n=e-time(g)
  assert.ok(n>=0)
  for(let i=0;i<n;i++)g.update(key)
  assert.equal(time(g),e)
}

// Use the real Cape transfer and the late Mill request from system-max.
// Take the control tick immediately before the 100 m handover.
const source=readFileSync(new URL('fixtures/return-max.sav',import.meta.url))
assert.equal(sha(source),'ea84faa5d5aaddb65e13a4403d175b8747c35b9391e823752ea6885d8a2f6912')
const ship=cold(source)
until(ship,675357)
press(ship,1214)
until(ship,675643)
const near=save(ship)
assert.equal(sha(near),'c2f43b1e7c1432da0a3afc480540a69b7253035eff6202910417f11ff49f2818')
writeFileSync(folder+'/handover.sav',near)

// Independently project a live six-vector onto the moving socket, including
// the rotating-axis term. A distance from centre alone cannot locate a hit.
function relative({e,pose:[x,y,z,v,u,w]}){
  const at=BigInt(e)
  const [x0,z0,v0,w0]=[0,1,2,3].map(i=>ship.system_body(4,at,i))
  const [c,s,o]=[0,1,4].map(i=>ship.system_axis(at,i))
  const dx=x-x0,dz=z-z0,dv=v-v0-o*dz,dw=w-w0+o*dx
  return {range:Math.hypot(dx,y,dz),speed:Math.hypot(dv,u,dw),
    along:c*dx+s*dz,closing:c*dv+s*dw}
}
const cases=[
  {width:320,height:568,brake:28,five:676697,settle:677388,hit:681050,loss:205},
  {width:568,height:320,brake:29,five:676703,settle:677394,hit:681358,loss:0}
]
for(const test of cases){
  const {brake,five,settle,hit}=test
  const g=cold(near)
  until(g,675644)
  press(g,934)
  test.manual=save(g)
  until(g,676577)
  until(g,676577+brake,64)
  until(g,five)
  test.pose=[...flight(g).slice(0,6)]
  assert.equal(stage(g),brake===29?13:12)
  const coast=cold(save(g))
  until(coast,hit-1)
  test.beforeHit=save(coast)
  until(coast,hit)
  test.impact=save(coast)
  press(g,934)
  until(g,settle)
  test.matched=save(g)
  press(g,1215)
  test.receipt=save(g)
  assert.equal(stage(cold(test.receipt)),0)
  writeFileSync(folder+'/'+brake+'-before-hit.sav',test.beforeHit)
  writeFileSync(folder+'/'+brake+'-matched.sav',test.matched)
  console.log('Prepared',wasm,brake,relative({e:five,pose:test.pose}),
    'impact',sha(test.impact),'receipt',sha(test.receipt))
}

// Only schedule the normal draw callback. Never skip updates or request
// a pack. Use a single fractional offset to avoid accumulating extra ticks.
function monitor(){
  const slot='sunwake.flight',input=sessionStorage.getItem('metres')
  if(input){
    sessionStorage.removeItem('metres')
    localStorage.setItem(slot,input)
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
    const u=p=>v.getUint32(p,true)
    return {
      scene:game.scene.value,e:Number(game.timeline_now()),c:u(0),f:u(7102428),
      stage:u(7102424),port:u(44),power:u(108),tank:u(100),depot:u(140),
      air:game.life_seconds(),fault:game.life_fault(),leak:u(7103592),repairs:u(7103836),
      fuel:v.getFloat64(7102400,true),pose:[...new Float64Array(v.buffer,7102304,6)],
      spin:Math.hypot(...new Float64Array(v.buffer,5451032,3)),
      notice:document.querySelector('#deck .notice')?.textContent,
      latch:!!document.querySelector('#deck [data-action="1215"]'),
      error:game.storageError.value,raw:localStorage.getItem(slot)
    }
  }
}

async function exercise(browser,test,route){
  const {width,height,brake,five,settle,hit,loss}=test
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',err=>errors.push(err.message))
  const shot=name=>page.screenshot({path:folder+'/'+brake+'-'+route+'-'+name+'.png'})
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const paint=async(n=0)=>{
    assert.ok(n>=0)
    const s=await page.evaluate(n=>window.observe(n),n)
    assert.equal(s.error,0)
    return s
  }
  async function tap(id){
    await control(id).tap()
    return paint()
  }
  function slot(s,b){
    assert.ok(Buffer.from(s.raw,'base64').equals(b),'wrong host checkpoint at '+s.e)
  }
  async function reload(b){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasDraw())
    const title=await paint()
    assert.equal(title.scene,0)
    slot(title,b)
    assert.ok(await page.evaluate(name=>!navigator.onLine&&!sessionStorage.getItem('metres')&&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    const s=await tap(1)
    slot(s,b)
    return s
  }
  async function hold(key,n){
    await page.keyboard.down(key)
    try{return await paint(n)}
    finally{await page.keyboard.up(key)}
  }
  async function reverse(){
    if(brake===28)return hold('q',brake)
    const button=page.locator('#deck button.brake')
    assert.match(await button.textContent(),/Reverse/i)
    const box=await button.boundingBox()
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    try{
      await touch('touchStart',[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}])
      const s=await paint(brake)
      await touch('touchEnd')
      return s
    }finally{await cdp.detach()}
  }
  function airborne(s,e){
    assert.deepEqual([s.e,s.c,s.f,s.scene,s.port,s.air,s.fault,s.leak],[e,6658,e-72000,49,3,0,4,1])
    assert.match(s.notice,/KESTREL MILL.*CLEARED/)
  }
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    const initial=route==='spin'?test.matched:near
    await page.evaluate(raw=>sessionStorage.setItem('metres',raw),initial.toString('base64'))
    await page.addInitScript(monitor)
    await page.context().setOffline(true)
    const first=await reload(initial)
    if(route==='spin'){
      airborne(first,settle)
      assert.ok(first.latch)
      const turn=await hold('ArrowLeft',4)
      airborne(turn,settle+4)
      assert.ok(turn.spin>1&&!turn.latch)
      assert.match(turn.notice,/RELEASE TURN TO SETTLE/)
      await shot('turn')
      const last=await paint(9)
      assert.ok(last.spin>0&&!last.latch)
      const still=await paint(1)
      airborne(still,settle+14)
      assert.ok(still.latch&&still.spin===0)
      assert.equal(still.fuel,first.fuel)
      assert.match(still.notice,/MATCHED \/ CONFIRM DOCK/)
      console.log('PASS offline Mill turn, hold 4, release 9+1',still.e)
      return
    }

    airborne(first,675643)
    assert.ok(relative(first).range>100)
    const at100=await paint(1)
    assert.ok(relative(at100).range<=100)
    assert.match(await control(934).textContent(),/Manual/i)
    const manual=await tap(934)
    slot(manual,test.manual)
    assert.deepEqual(manual.pose,at100.pose)
    const at10=await paint(676577-manual.e)
    assert.ok(relative(at10).range<=10)
    assert.equal(at10.fuel,manual.fuel)
    assert.match(at10.notice,/MANUAL/)
    const braked=await reverse()
    assert.ok(Math.abs(braked.fuel-manual.fuel+brake*8/60)<1e-10)
    assert.ok(relative(await paint(five-braked.e-1)).range>5)
    const s=await paint(1)
    airborne(s,five)
    assert.deepEqual(s.pose,test.pose)
    const {range,speed}=relative(s)
    assert.ok(range<=5)
    assert.equal(speed<=2,brake===29)
    assert.equal(s.stage,brake===29?13:12)
    assert.ok(!s.latch)
    assert.match(s.notice,brake===29?/MANUAL \/ AUTO TO MATCH/:/CLEARED \/ MATCH MOTION/)
    await shot('five')

    if(route==='coast'){
      const before=await paint(hit-five-1)
      airborne(before,hit-1)
      assert.ok(relative(before).along<144&&relative(before).closing>0)
      const wall=await paint(1)
      airborne(wall,hit)
      slot(wall,test.impact)
      assert.ok(Math.abs(relative(wall).along-144)<1e-8&&relative(wall).closing<0)
      assert.deepEqual([wall.power,wall.latch,wall.fuel],[10000-loss,false,s.fuel])
      assert.match(wall.notice,/PLAN CUT/)
      await shot('impact')
      const cold=await reload(test.impact)
      airborne(cold,hit)
      assert.deepEqual(cold.pose,wall.pose)
      assert.ok(relative(await paint(1)).along<144)
      console.log('PASS offline Mill',width,height,brake,range,speed,'wall',hit,'loss',loss,sha(test.impact))
      return
    }

    assert.match(await control(934).textContent(),/Auto/i)
    assert.deepEqual((await tap(934)).pose,s.pose)
    const waiting=await paint(settle-five-1)
    airborne(waiting,settle-1)
    assert.ok(!waiting.latch)
    assert.match(waiting.notice,/MATCHING SOCKET \/ WAIT/)
    const matched=await paint(1)
    airborne(matched,settle)
    assert.ok(matched.latch&&matched.fuel<s.fuel)
    assert.match(matched.notice,/MATCHED \/ CONFIRM DOCK/)
    await shot('matched')
    const receipt=await tap(1215)
    slot(receipt,test.receipt)
    const confirm=d=>assert.deepEqual(
      [d.e,d.c,d.f,d.scene,d.stage,d.port,d.air,d.fault,d.leak,d.repairs,d.tank+d.depot],
      [settle,6658,0,1,0,2,180,0,1,first.repairs,first.tank+first.depot])
    confirm(receipt)
    assert.equal(receipt.tank,Math.min(10000,first.tank+first.depot))
    assert.ok(!receipt.latch)
    confirm(await reload(test.receipt))
    await shot('cold')
    console.log('PASS offline Mill',width,height,brake,range,speed,'secure',settle,sha(test.receipt))
  }catch(error){
    await shot('failure').catch(()=>{})
    throw error
  }finally{
    await page.close()
    assert.deepEqual(errors,[])
  }
}

if(!process.argv.includes('--prepare')){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
  try{
    console.log('Chrome',browser.version(),wasm)
    for(const test of cases){
      await exercise(browser,test,'assist')
      await exercise(browser,test,'coast')
    }
    await exercise(browser,cases[1],'spin')
  }finally{await browser.close()}
}
