// Run shipyard.mjs, register.mjs, fitters.mjs and landing.mjs with --fixtures first.
// Use a keyboard with the touch layout. Pricing and ownership belong to
// WATT. Read the actual saved career with a fresh instance after each sale.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const source=name=>readFileSync('build/'+name+'.sav','base64')
const open=raw=>{
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,Buffer.from(raw,'base64'))
  return g
}
const loadout=[99,106,1010]
const registry=[...loadout,1040]
const lumenRoute=[99,108,294,295]
const wornFilters=[400,402,402,402,403]
// Stage a real career just before a button will change under the pilot's thumb.
// Each pair gives the action before and after the first tap.
const trials=new Map([
  ['lumen-tanker',[[...wornFilters,406,406,406],406,407]],
  ['lumen-day',[[...wornFilters,406],406,406]],
  ['lumen-start',[[],400,402]],
  ['lumen-plan',[[400,402,402],402,403]],
  ['lumen-lab',[[400],402,402]]
])
function lumenStart(kind){
  const raw=source('land-berth')
  if(!trials.has(kind))return raw
  const g=open(raw)
  act(g,[...lumenRoute,...trials.get(kind)[0]])
  return Buffer.from(snapshot(g)).toString('base64')
}
function act(g,ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function budget(raw){
  const g=open(raw)
  return [g.funds(),g.ore()]
}
// The menu freezes the flight clock. Reproduce the short time spent
// docked between Continue and the first click before issuing the action.
function align(direct,paid){
  const tick=g=>new DataView(g.memory.buffer).getUint32(0,true)
  const elapsed=tick(open(paid))-tick(direct)
  assert.ok(elapsed>=0&&elapsed<1200,'time spent at berth')
  for(let i=0;i<elapsed;i++)direct.update(0)
}
const proposal=source('register-yard')
const commissioned=open(proposal)
act(commissioned,[...registry,1041])
const owned=Buffer.from(snapshot(commissioned)).toString('base64')
assert.deepEqual(budget(proposal),[8,29])
assert.deepEqual(budget(owned),[4,23])
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,kind,held){
  const build=kind==='workshop',sale=kind==='sale'
  const opening=kind.startsWith('open-')
  const contract=opening||['escort','raid','police'].includes(kind)
  const kit=kind==='rook'
  const research=kind.startsWith('lab-')
  const refit=kit||['service','return-kit','fitter'].includes(kind)
  const lumen=kind.startsWith('lumen-')
  const start=lumen?lumenStart(kind):research||refit?source(kit||kind==='lab-poor'?'ship-fresh':'fit-haven'):contract?source(kind==='open-unarmed'?'ship-fresh':'ship-armed'):build?source('ship-fresh'):sale?owned:proposal
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  const key=k=>p.keyboard.press(k)
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const tap=async n=>{await button(n).tap();await p.waitForTimeout(140)}
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const check=async n=>{
    const focus=await p.evaluate(()=>{
      const b=document.activeElement,box=b.getBoundingClientRect()
      const s=getComputedStyle(b)
      return [b.dataset.action,b.matches(':focus-visible.primary'),s.outlineStyle,
        box.top>=0&&box.bottom<=innerHeight+.01&&box.left>=0&&box.right<=innerWidth+.01&&box.height>=44,
        b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),
        b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1]
    })
    assert.deepEqual(focus,[String(n),true,'solid',true,true,true],'expected a visible focused button '+n)
  }
  const route=async commands=>{for(const n of commands)await tap(n)}
  const after=async (g,amount)=>{
    await p.waitForTimeout(170)
    const raw=await slot()
    assert.deepEqual(budget(raw),amount)
    assert.equal(raw===Buffer.from(snapshot(g)).toString('base64'),true,'payment differs from direct action')
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await slot()===raw,true,'offline resume changed slot')
    await tap(1)
    assert.deepEqual(budget(await slot()),amount)
  }
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='1'
      }
    },start)
    if(lumen)await p.addInitScript(()=>{
      const instantiate=WebAssembly.instantiate
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports
        window.previewChoice=()=>new DataView(g.memory.buffer).getUint32(10016+20*g.actionFocus.value,true)
        return result
      }
    })
    await p.goto(url)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.ok(await slot()===start)
    await tap(1)
    if(lumen){
      await route(lumenRoute)
      const before=await slot()
      const focus=async id=>{
        await check(id)
        assert.equal(await p.evaluate(()=>previewChoice()),id,'preview and button disagree')
        assert.equal(await slot()===before,true,'focus spent the grant')
      }
      if(trials.has(kind)){
        const [,first,next]=trials.get(kind)
        const box=await button(first).boundingBox()
        const x=box.x+box.width/2,y=box.y+box.height/2
        await p.evaluate(()=>{
          window.presses=[]
          for(const type of ['pointerdown','pointerup'])window.addEventListener(type,
            e=>presses.push([e.timeStamp,Number(e.target.closest('button')?.dataset.action)]),true)
        })
        await p.touchscreen.tap(x,y)
        await p.waitForTimeout(120)
        const firstSave=await slot()
        await p.touchscreen.tap(x,y)
        await p.waitForTimeout(140)
        const direct=open(start)
        align(direct,firstSave)
        act(direct,[...lumenRoute,first])
        assert.ok(firstSave===Buffer.from(snapshot(direct)).toString('base64'),'first tap')
        const events=await p.evaluate(()=>presses)
        assert.deepEqual(events.slice(0,3).map(e=>e[1]),[first,first,next])
        const delay=events[2][0]-events[1][0]
        assert.ok(delay>0 && delay<350)
        console.log('Lumen repeat',width,height,first,next,Math.round(delay))
        if(first!==next){
          assert.ok(await slot()===firstSave,'tap inherited a different Lumen action')
          await p.waitForTimeout(400)
          await p.touchscreen.tap(x,y)
        }
        act(direct,[next])
        await after(direct,[2,0])
      }else if(held){
        const box=await button(401).boundingBox()
        const input=await p.context().newCDPSession(p)
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',
          touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:8}]})
        await key('Shift+Tab')
        await focus(100)
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForTimeout(170)
        await focus(100)
        await key('Enter')
        await button(295).waitFor()
        assert.equal(await slot()===before,true,'Back confirmed a held project')
      }else{
        const spine=kind==='lumen-spine'
        // A single Tab followed by Enter previously chose New Spine
        // while the large button still showed Convert 3 Docks.
        await key(spine?'Enter':'Tab')
        await focus(400)
        if(spine){
          await key('ArrowDown')
          await focus(401)
        }
        await key(spine?'Space':'Enter')
        await button(402).waitFor()
        const direct=open(start)
        align(direct,await slot())
        act(direct,[...lumenRoute,spine?401:400])
        await after(direct,[2,0])
      }
      assert.deepEqual(errors,[])
      console.log('PASS Lumen',width,height,kind)
      return
    }
    if(research){
      await route([99,102])
      const before=await slot()
      // One Tab used to buy the lab. Four Tabs seized it even though
      // the large orange choice was still Rent a Bench.
      const order={
        'lab-rent':[140,6,30], 'lab-buy':[141,1,30], 'lab-build':[143,4,22],
        'lab-force':[144,6,22], 'lab-poor':[141,3,12], 'lab-back':[141,6,30]
      }[kind]
      const [id,cash,ore]=order
      if(held){
        const ink=await button(140).evaluate(b=>getComputedStyle(b).color)
        await button(id).scrollIntoViewIfNeeded()
        const box=await button(id).boundingBox()
        const input=await p.context().newCDPSession(p)
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
          {x:box.x+box.width/2,y:box.y+box.height/2,id:7}]})
        // Back moved outside the list. Its focus must still retire this offer.
        const back=kind==='lab-back'
        await key(back?'Shift+Tab':'Tab')
        await p.waitForTimeout(140)
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForTimeout(170)
        assert.ok(await slot()===before,'held lab quote was charged after focus moved')
        await check(back?100:140)
        if(back){
          assert.ok(await button(100).evaluate(b=>b.parentElement.matches('.panel-return')))
          assert.equal(await button(100).evaluate(b=>getComputedStyle(b).color),ink)
          await key('Enter')
          await button(102).waitFor()
          assert.ok(await slot()===before)
        }
        assert.ok((await p.reload()).fromServiceWorker())
        await button(1).waitFor()
        assert.ok(await slot()===before)
      }else{
        if(kind==='lab-poor'){
          await key('Enter')
          await check(140)
          await key('ArrowDown')
        }else{
          for(let choice=140;choice<=id;choice++)await key('Tab')
        }
        const focus=await p.evaluate(()=>document.activeElement.dataset.action)
        if(focus)await check(id)
        if(focus&&id===144){
          await p.keyboard.down('Space')
          await key('Shift+Tab')
          await p.keyboard.up('Space')
          await check(143)
          await key('ArrowRight')
          await check(id)
        }
        assert.ok(await slot()===before,'navigation changed the lab or funds')
        await p.screenshot({path:'build/yard-focus-'+kind+'-'+width+'.png'})
        await key(id===141?'Space':'Enter')
        await p.waitForTimeout(175)
        const paid=await slot()
        const g=open(paid)
        const word=n=>new DataView(g.memory.buffer).getUint32(n,true)
        console.log(width,kind,focus||'BODY',budget(paid),word(3392),word(3436))
        assert.equal(focus,String(id),'lab choice lacked keyboard focus')
        assert.equal(word(3392),kind==='lab-poor'?0:id-139)
        assert.equal(word(3436),Number(id===144),'unexpected staff dispute')
        if(kind==='lab-poor')assert.ok(paid===before,'unaffordable lab was charged')
        else{
          const direct=open(start)
          align(direct,paid)
          act(direct,[99,102,id])
          await after(direct,[cash,ore])
        }
      }
      assert.deepEqual(errors,[])
      console.log('PASS research quote',width,height,kind,held?'hold':'focus')
      return
    }
    if(refit){
      await tap(99)
      await tap(106)
      const workshop=kind==='fitter'
      if(workshop)await tap(1050)
      const before=await slot()
      const target=kit?260:workshop?1052:kind==='return-kit'?262:263
      const first=kit?260:workshop?1052:263
      if(held){
        const id=workshop?1052:262
        await button(id).scrollIntoViewIfNeeded()
        const {x,y,width:w,height:h}=await button(id).boundingBox()
        const input=await p.context().newCDPSession(p)
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',
          touchPoints:[{x:x+w/2,y:y+h/2,id:7}]})
        await key(workshop?'Shift+Tab':'Tab')
        const safe=workshop?1059:263
        await check(safe)
        await p.waitForTimeout(140)
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForTimeout(180)
        assert.ok(await slot()===before,'held quote accepted after focus moved')
        await check(safe)
        assert.ok((await p.reload()).fromServiceWorker())
        await button(1).waitFor()
        assert.ok(await slot()===before)
        assert.deepEqual(errors,[])
        console.log('PASS retired quote',width,height,id)
        return
      }
      await key(kit||workshop?'Enter':'Tab')
      await p.waitForTimeout(160)
      const focus=await p.evaluate(()=>document.activeElement.dataset.action)
      assert.ok(await slot()===before,'entering the menu activated a purchase')
      if(focus)await check(first)
      if(kind==='return-kit'){
        await key('ArrowRight')
        await check(262)
        await p.keyboard.down('Space')
        await key('Shift+Tab')
        await check(263)
        await p.keyboard.up('Space')
        assert.ok(await slot()===before)
        await key('Tab')
        await check(262)
      }
      if(kit){
        // Kite costs 4 CR here. It cannot consume the player's last 3.
        await key('ArrowRight')
        await check(261)
        await key('Enter')
        await p.waitForTimeout(170)
        assert.ok(await slot()===before,'unaffordable kit was charged')
        await key('ArrowLeft')
        await check(260)
      }
      await p.screenshot({path:'build/yard-focus-'+kind+'-'+width+'.png'})
      await key(width>height?'Enter':'Space')
      await p.waitForTimeout(175)
      const raw=await slot()
      console.log(width,kind,focus||'BODY',budget(before),'->',budget(raw))
      assert.equal(focus,String(first),'hidden focus in the shipyard')
      const g=open(start)
      align(g,raw)
      act(g,workshop?[99,106,1050,target]:[99,106,target])
      await after(g,kit?[1,12]:kind==='return-kit'?[8,30]:[5,30])
      assert.deepEqual(errors,[])
      console.log('PASS visible quote',width,height,kind)
      return
    }
    await route(build||contract?loadout:registry)
    if(opening){
      // Scrolling the actual list to its end puts Raid or Enlist
      // under the lower edge of Contracts when the sheet changes.
      const input=await p.context().newCDPSession(p)
      const touch=(type,x,y)=>input.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchStart'||type==='touchMove'?[{x,y,id:8}]:[]
      })
      const deck=await p.locator('#deck').boundingBox()
      const sx=Math.floor(deck.x+deck.width*.74),sy=Math.floor(deck.y+deck.height-24)
      await touch('touchStart',sx,sy)
      for(let i=1;i<=7;i++){
        await p.waitForTimeout(20)
        await touch('touchMove',sx,Math.max(deck.y+20,sy-28*i))
      }
      await p.waitForTimeout(100)
      await touch('touchEnd')
      await p.waitForTimeout(260)
      const entry=await button(1018).boundingBox()
      const x=Math.floor(entry.x+entry.width*.3),y=Math.floor(entry.y+entry.height*.52)
      const atPoint=()=>p.evaluate(([x,y])=>Number(document.elementFromPoint(x,y)?.closest('button')?.dataset.action),[x,y])
      assert.equal(await atPoint(),1018)
      const before=await slot()
      const offer=width===568?1021:1023
      const drift=kind==='open-drift'
      await p.evaluate(()=>{
        window.presses=[]
        for(const t of ['pointerup','pointerdown','pointercancel'])window.addEventListener(t,e=>
          presses.push([e.timeStamp,e.clientX,e.clientY,Number(e.target.closest('button')?.dataset.action)]),true)
      })
      await p.touchscreen.tap(x,y)
      await p.waitForTimeout(120)
      assert.equal(await atPoint(),offer)
      const held=kind==='open-hold'||kind==='open-cancel'||drift
      if(held){
        await touch('touchStart',drift?x+15:x,y)
        await p.waitForTimeout(510)
        await touch(kind==='open-cancel'?'touchCancel':'touchEnd')
        await p.waitForTimeout(120)
      }
      // Only one pixel from the most recent lift, even though the
      // original Contracts touch is now sixteen pixels away.
      await p.touchscreen.tap(drift?x+16:x,y)
      await p.waitForTimeout(140)
      const presses=await p.evaluate(()=>window.presses)
      const times=presses.map(p=>p[0])
      assert.ok(times[2]-times[1]>0&&times[2]-times[1]<350)
      if(held){
        assert.ok(times[3]-times[2]>=500)
        assert.ok(times[4]-times[3]>0&&times[4]-times[3]<350)
      }
      if(drift)assert.deepEqual(presses.map(p=>p.slice(1)),
        [[x,y,1018],[x+15,y,offer],[x+16,y,offer]].flatMap(point=>[point,point]))
      console.log(width,kind,x,y,offer,'delay',Math.round(times[2]-times[1]))
      assert.ok(await slot()===before,'opening contracts committed '+offer)
      assert.equal(await atPoint(),offer)
      // A deliberate later choice still reaches the simulation.
      await p.waitForTimeout(410)
      await p.touchscreen.tap(x,y)
      await p.waitForTimeout(180)
      const raw=await slot()
      const direct=open(start)
      align(direct,raw)
      act(direct,[...loadout,1018,offer])
      assert.ok(raw===Buffer.from(snapshot(direct)).toString('base64'),'wrong contract receipt')
      assert.equal(raw===before,kind==='open-unarmed')
      if(offer===1021 && kind!=='open-unarmed')await tap(1037)
      const paused=await slot()
      assert.ok((await p.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.ok(await slot()===paused,'cold contract differs')
      assert.deepEqual(errors,[])
      console.log('PASS contract entry',width,height,kind)
      return
    }
    if(sale)await tap(1043)
    const hull=width>height
    if(held){
      if(contract)await tap(1018)
      if(build)await tap(1014)
      const pending=contract?1021:sale?1044:build?1016:1041
      const safe=contract?1020:sale?1048:build?1011:1046
      const before=await slot()
      await button(pending).scrollIntoViewIfNeeded()
      const box=await button(pending).boundingBox()
      const input=await p.context().newCDPSession(p)
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:box.x+box.width/2,y:box.y+box.height/2,id:7}]})
      await key(hull?'Tab':'Enter')
      await check(safe)
      await p.waitForTimeout(170)
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await p.waitForTimeout(210)
      const after=await slot()
      console.log(width,'release',pending,'after focus',safe,budget(before),'->',budget(after))
      assert.ok(after===before,'releasing the old button acted on a retired order')
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),String(safe))
      assert.ok(await button(safe).evaluate(b=>b.matches('.primary')))
      assert.ok((await p.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.equal(await slot()===before,true,'release overwrote the local save')
      assert.deepEqual(errors,[])
      console.log('PASS held control',width,height,kind)
      return
    }
    if(contract){
      await tap(1018)
      const before=await slot()
      const target=kind==='escort'?1020:kind==='raid'?1021:1022
      // Previously the first Tab moved to Raid while the large button
      // still showed Escort. Two Tabs silently opted into service.
      await key('Tab')
      if(target===1022)await key('Tab')
      const first=target===1022?1021:1020
      const focus=await p.evaluate(()=>document.activeElement.dataset.action)
      if(focus)await check(first)
      if(target!==1020 && focus){
        if(target===1022)await key('Shift+Tab')
        await check(1020)
        await key('ArrowRight')
        await check(1021)
        if(target===1022){await key('Tab');await check(1022)}
      }
      assert.equal(await slot()===before,true,'focus alone changed a contract')
      await p.screenshot({path:'build/yard-focus-'+kind+'-'+width+'.png'})
      await key(hull?'Space':'Enter')
      await p.waitForTimeout(170)
      const raw=await slot()
      const actual=open(raw)
      const state=g=>[g.scene.value,...[28,36].map(offset=>new DataView(g.memory.buffer).getUint32(7103584+offset,true))]
      console.log(width,kind,focus||'BODY',state(actual))
      assert.equal(focus,String(first),'contract was selected without visible native focus')
      const direct=open(start)
      align(direct,raw)
      act(direct,[...loadout,1018,target])
      // A service choice resumes at the berth. An active escort or
      // raid resumes in its own encounter, with its own clock.
      assert.deepEqual(state(actual),target===1022?[1,0,1]:[56,target-1019,0])
      assert.ok(raw===Buffer.from(snapshot(direct)).toString('base64'),'contract differs from direct action')
      if(target!==1022)await tap(1037)
      const paused=await slot()
      const saved=open(paused)
      assert.deepEqual(state(saved),state(actual))
      assert.ok((await p.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.equal(await slot()===paused,true,'cold restore changed contract')
      await tap(1)
      await p.waitForSelector('#shell[data-page="'+saved.scene.value+'"]')
      assert.deepEqual(errors,[])
      console.log('PASS visible contract',width,height,kind)
      return
    }
    if(build)await tap(hull?1011:1014)
    const before=await slot()
    const n=build?5:sale?1:2
    for(let i=0;i<n;i++)await key('Tab')
    await p.waitForTimeout(130)
    const visibleId=await p.evaluate(()=>document.activeElement.dataset.action)
    const first=build?1015:sale?1048:1047
    if(visibleId)await check(first)
    await key('Enter')
    await p.waitForTimeout(220)
    const raw=await slot()
    console.log(width,kind,visibleId||'BODY',budget(before),'->',budget(raw))
    assert.ok(raw===before,'invisible action changed the career')
    assert.equal(visibleId,String(first))
    // Select the real purchase explicitly, after first proving the old
    // hidden shortcut leaves the career alone. Exercise held keys as well.
    let commands,amount
    if(build){
      const part=hull?1011:1014
      await tap(1017)
      await tap(part)
      await key('Tab')
      await check(1011)
      for(let i=1012;i<=1016;i++){await key('ArrowDown');await check(i)}
      const price=(await button(1016).innerText()).replace(/\s+/g,' ')
      assert.match(price,hull?/2 CR \+ 3 ORE/i:/1 CR \+ 1 ORE/i)
      commands=[...loadout,part,1016]
      amount=hull?[1,9]:[2,11]
    }else if(sale){
      await tap(1043)
      await key('Shift+Tab')
      await check(1044)
      // Moving focus while holding Space must not authorize the sale.
      await p.keyboard.down('Space')
      await key('Shift+Tab')
      await check(1048)
      await p.keyboard.up('Space')
      assert.ok(await slot()===before)
      const ink=await button(1048).evaluate(el=>getComputedStyle(el).color)
      await key('Tab')
      await check(1044)
      assert.match(await button(1044).innerText(),/\+3 CR/i)
      assert.equal(await button(1044).evaluate(el=>getComputedStyle(el).color),ink,
        'Transfer needs the same dark text on amber as Cancel')
      commands=[...registry,1043,1044]
      amount=[7,23]
    }else{
      await tap(1040)
      await key('Shift+Tab')
      await check(1041)
      assert.match((await button(1041).innerText()).replace(/\s+/g,' '),/4 CR \+ 6 ORE/i)
      commands=[...registry,1041]
      amount=[4,23]
    }
    await p.screenshot({path:'build/yard-focus-'+kind+'-'+width+'.png'})
    if(hull)await key('Space')
    else{
      await p.keyboard.down('Enter')
      await p.waitForTimeout(140)
      await p.keyboard.down('Enter')
      await p.keyboard.up('Enter')
    }
    await p.waitForTimeout(180)
    const paid=await slot()
    const direct=open(start)
    align(direct,paid)
    act(direct,commands)
    await after(direct,amount)
    assert.deepEqual(errors,[])
    console.log('PASS visible keyboard',width,height,kind,budget(start),'->',amount)
  }finally{await p.close()}
}
let failures=0
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390]]){
    if(process.argv.includes('--grant')){
      for(const kind of (w===320||w===568)?trials.keys():['lumen-tanker']){
        try{await run(w,h,kind,false)}catch(e){
          failures++
          console.error('FAIL',w,kind,e.message,e.stack.split('\n').find(l=>l.includes('    at ')))
        }
      }
      continue
    }
    if(process.argv.includes('--lumen')){
      for(const kind of ['lumen-convert','lumen-spine','lumen-back'])
        await run(w,h,kind,kind==='lumen-back')
      continue
    }
    const research=process.argv.includes('--research')
    if(w>h && !research && !['--held','--contracts','--refit'].some(f=>process.argv.includes(f))){
      const openings=w===568?['open-burst','open-hold','open-unarmed','open-drift']:['open-burst','open-cancel','open-drift']
      for(const kind of openings){
        try{await run(w,h,kind,false)}catch(e){
          failures++
          console.error('FAIL',w,kind,e.message,e.stack.split('\n').find(l=>l.includes('    at ')))
        }
      }
    }
    if(process.argv.includes('--opening'))continue
    for(const held of [false,true]){
      if(process.argv.includes('--held') && !held)continue
      if(process.argv.includes('--contracts') && held)continue
      const extra=held?['service','fitter']:['rook','service','return-kit','fitter']
      const lab=held?['lab-force','lab-back']:['lab-rent','lab-build','lab-buy','lab-force','lab-poor']
      const kinds=research?lab:process.argv.includes('--refit')?extra:held?[...extra,'commission','sale','raid','workshop']:
        process.argv.includes('--contracts')?['escort','raid','police']:
        [...extra,'workshop','commission','sale','escort','raid','police']
      for(const kind of kinds){
        try{await run(w,h,kind,held)}catch(e){
          failures++
          console.error('FAIL',w,kind,held?'hold':'focus',e.message,e.stack.split('\n').find(l=>l.includes('    at ')))
        }
      }
    }
  }
}finally{await browser.close()}
assert.equal(failures,0)
