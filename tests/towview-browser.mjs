// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Local dist only. Run after tow-plan --fixtures. Exercise the actual
// native deck and WATT controls, including a rotation during the offer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm='game.'+sha(readFileSync(process.env.GAME_WASM||'build/game.wasm')).slice(0,16)+'.wasm'

// Seed once, then observe the normal host. Only its draw timestamp is
// controlled, so checking an offer or taking a picture costs no flight time.
function monitor(){
  const slot='sunwake.flight',input=sessionStorage.getItem('tow-seed')
  if(input){
    localStorage.setItem(slot,input)
    sessionStorage.removeItem('tow-seed')
  }
  const install=WebAssembly.instantiate.bind(WebAssembly),raf=requestAnimationFrame.bind(window)
  let draw,game,t=1000
  WebAssembly.instantiate=async(...args)=>{
    const result=await install(...args)
    game=result.instance.exports
    return result
  }
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.paintTow=n=>{
    do{
      const k=Math.min(n,5),frame=draw
      draw=null
      frame(t+=k*1000/60+(k && k===n ? .05 : 0))
      n-=k
    }while(n)
    return {
      E:Number(game.timeline_now()),scene:game.scene.value,cursor:game.actionFocus.value,
      text:document.querySelector('#tow-terms')?.textContent.replace(/\s+/g,' '),
      actions:[...document.querySelectorAll('#deck [data-action]')].map(b=>Number(b.dataset.action)),
      focus:Number(document.activeElement.dataset.action),
      raw:localStorage.getItem(slot),error:game.storageError.value
    }
  }
  window.towReady=()=>!!draw
}

function geometry(){
  const failures=[]
  for(const el of document.querySelectorAll('#tow-terms,#deck button[data-action]')){
    const id=el.dataset.action||'terms',r=el.getBoundingClientRect()
    if(r.left<-.5 || r.top<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5)
      failures.push([id,'offscreen',r.toJSON()])
    if(id!=='terms'){
      if(r.width<44 || r.height<44)failures.push([id,'size',r.toJSON()])
      for(const x of [r.left+8,r.x+r.width/2,r.right-8])for(const y of [r.top+6,r.y+r.height/2,r.bottom-6])
        if(!el.contains(document.elementFromPoint(x,y)))failures.push([id,'covered',x,y])
    }
    const range=document.createRange()
    range.selectNodeContents(el)
    for(const t of range.getClientRects())if(t.width &&
      (t.left<r.left-1 || t.right>r.right+1 || t.top<r.top-1 || t.bottom>r.bottom+1))
      failures.push([id,'text',t.toJSON()])
  }
  return failures
}

async function exercise(browser,name,width,height,E,receiver,station,tug,port){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err.message))
  const seed=readFileSync('build/tow-'+name+'.sav').toString('base64')
  const paint=(n=0)=>page.evaluate(n=>window.paintTow(n),n)
  const tap=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();return paint()}
  const check=async label=>{
    await page.screenshot({path:'build/tow-'+name+'-'+label+'.png'})
    assert.deepEqual(await page.evaluate(geometry),[],name+' '+label)
  }
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(v=>sessionStorage.setItem('tow-seed',v),seed)
    await page.addInitScript(monitor)
    await page.context().setOffline(true)
    const response=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(response.fromServiceWorker())
    await page.waitForFunction(()=>window.towReady())
    assert.ok(await page.evaluate(name=>!navigator.onLine &&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    assert.ok((await paint()).raw===seed)
    const flight=await tap(1)
    assert.deepEqual([flight.scene,flight.E,flight.error],[49,E,0])
    assert.ok(flight.actions.includes(1240) && flight.raw===seed)
    await check('helm')
    const call=await tap(1240)
    assert.deepEqual([call.actions,call.cursor,call.focus],[[1247,1241,1248,1249],0,1247])
    assert.match(call.text,/CALL FOR HELP ONLY.+CARGO STAYS PRIVATE.+HOSTILES/)
    await check('call')
    await page.keyboard.press('ArrowDown')
    const focus=await paint(1)
    assert.deepEqual([focus.focus,focus.cursor,focus.E],[1241,1,E])
    const sent=await tap(receiver)
    assert.deepEqual(sent.actions,[1240,936,939])
    assert.equal(await page.locator('#deck .helm:not([hidden])').count(),0)
    await check('sent')
    const wait=await paint(89)
    assert.equal(wait.E,E+89)
    let quote=await paint(1)
    for(let i=0;quote.text?.includes('CHECKING') && i<2048;i++)quote=await paint(5)
    assert.deepEqual([quote.E,quote.actions,quote.focus,quote.cursor],[E+90,[1247,1243,1242],1247,0])
    const expected='TOW TO '+station+' · REPLY FROM '+station+' PRICE CR 0'
    assert.ok(quote.text.includes(expected),quote.text)
    assert.ok(quote.text.includes('TUG ETA SEC '+tug+' · PORT ETA SEC '+port),quote.text)
    await check('quote')
    await page.setViewportSize({width:height,height:width})
    await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[height,width])
    const turned=await paint(3)
    assert.equal(turned.text,quote.text)
    assert.equal(turned.E,quote.E)
    await check('turned')
    const next=await tap(name==='near'?1242:1247)
    assert.equal(next.E,quote.E)
    assert.ok(next.actions.includes(1240))
    assert.equal(next.error,0)
    if(name==='near'){
      const accepted=readFileSync('build/tow-near-accepted.sav').toString('base64')
      assert.ok(next.raw===accepted,'native dispatch differs from the accepted WATT flight')
      const meet=await paint(900)
      assert.deepEqual([meet.E,meet.actions],[679285,[1243,1244]])
      await check('rendezvous')
      // Reopen the real slot. The seed has already been consumed.
      const reload=await page.reload({waitUntil:'domcontentloaded'})
      assert.ok(reload.fromServiceWorker())
      await page.waitForFunction(()=>window.towReady())
      assert.equal((await paint()).raw,meet.raw)
      const continuing=await tap(1)
      assert.deepEqual([continuing.E,continuing.actions],[679285,[1243,1244]])
      const linked=await tap(1244)
      assert.ok(linked.actions.includes(1214))
      const terms=await tap(1240)
      assert.deepEqual(terms.actions,[1247,1243,1245])
      await check('clearance')
      await tap(1245)
      const granted=await paint(90)
      assert.equal(granted.E,679375)
      assert.ok(!granted.actions.includes(1246))
      await check('granted')
      const latch=await paint(990)
      assert.deepEqual([latch.E,latch.actions],[680365,[1243,1246]])
      await check('latch')
      const receipt=await tap(1246)
      assert.deepEqual([receipt.scene,receipt.E,receipt.error],[1,680365,0])
      assert.equal(Buffer.from(receipt.raw,'base64')[28],10)
      console.log('PASS offline tow, natural cold interception, permission, delivery and v10 receipt')
    }else assert.ok(next.raw===quote.raw,'decline rewrote the slot')
    assert.deepEqual(errors,[])
    console.log('PASS offline tow',name,width,height,quote.E,station,tug,port)
  }finally{await page.close()}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try{
  await exercise(browser,'near',320,568,678295,1248,'KESTREL MILL',15,33)
  await exercise(browser,'far',844,390,315337,1249,'HAVEN',4559,9975)
}finally{await browser.close()}
