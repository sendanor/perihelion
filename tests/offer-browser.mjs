// Run after landing.mjs --fixtures. For the historical negative control
// serve that exact build, set GAME_WASM accordingly and pass --reproduce.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {paths,followUps,teamPaths,open,act,save,word} from './offer-paths.mjs'
import {textRuns} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const binary=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const baseline=process.argv.includes('--reproduce')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function check(path,width,height,kind,offsets=[0,0]){
  const {name,first,next,seed,menu}=path
  const phone=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const slot=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  const press=(x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  const point=async id=>{
    await page.waitForFunction(id=>window.rows?.().some(r=>r.id===id),id)
    if(phone){
      const b=page.locator('#deck button[data-action="'+id+'"]')
      await b.scrollIntoViewIfNeeded()
      const r=await b.boundingBox()
      return [r.x+r.width/2,r.y+r.height/2].map(Math.round)
    }
    return page.evaluate(id=>{
      const b=window.rows().find(r=>r.id===id),r=document.querySelector('canvas').getBoundingClientRect()
      return [r.left+(b.x+b.w/2)*r.width/640,r.top+(b.y+b.h/2)*r.height/360].map(Math.floor)
    },id)
  }
  const hit=xy=>page.evaluate(([x,y])=>{
    const b=document.elementFromPoint(x,y)
    if(b?.tagName!=='CANVAS')return Number(b?.closest('button')?.dataset.action)
    const r=b.getBoundingClientRect(),u=(x-r.left)*640/r.width,v=(y-r.top)*360/r.height
    return window.rows().find(a=>u>=a.x&&u<a.x+a.w&&v>=a.y&&v<a.y+a.h)?.id
  },xy)
  try{
    await page.addInitScript(raw=>{
      if(!sessionStorage.staged){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.staged='1'
      }
      const instantiate=WebAssembly.instantiate
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args),g=result.instance.exports
        const words=new Int32Array(g.memory.buffer)
        const view=new DataView(g.memory.buffer)
        window.labels=()=>Array.from({length:g.runsDrawn.value},(_,i)=>{
          const p=5308416+128*i
          return new TextDecoder().decode(new Uint8Array(g.memory.buffer,p+16,view.getUint8(p+14)))
        }).join(' ')
        window.rows=()=>Array.from({length:g.actionCount.value},(_,i)=>{
          const [x,y,w,h,id]=words.slice(2500+5*i,2505+5*i)
          return {x,y,w,h,id,selected:g.actionFocus.value===i}
        })
        return result
      }
      window.physical=[]
      for(const type of ['pointerdown','pointerup','pointercancel']){
        window.addEventListener(type,e=>window.physical.push([type,e.timeStamp,e.clientX,e.clientY]),true)
      }
    },seed.toString('base64'))
    const loaded=page.waitForResponse(r=>r.url().endsWith('.wasm'))
    await page.goto(url)
    assert.ok((await (await loaded).body()).equals(binary),'browser loaded different game')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    assert.ok(seed.equals(await slot()))
    for(const id of [1,...menu]){
      const xy=await point(id)
      assert.equal(await hit(xy),id)
      await press(...xy)
      await page.waitForTimeout(140)
    }
    const direct=open(seed)
    const elapsed=word(open(await slot()),0)-word(direct,0)
    assert.ok(elapsed>=0 && elapsed<1000)
    for(let i=0;i<elapsed;i++)direct.update(0)
    act(direct,...menu)
    const before=save(direct)
    assert.ok(before.equals(await slot()),'opening menu')
    const xy=await point(first)
    xy[1]+=offsets[0]
    assert.equal(await hit(xy),first)
    const label=async id=>phone?page.locator('#deck button[data-action="'+id+'"]').innerText():
      page.evaluate(()=>window.labels())
    const from=await label(first)
    await page.evaluate(()=>window.physical.length=0)
    await press(...xy)
    await page.waitForTimeout(110)
    xy[1]+=offsets[1]
    if(kind!=='keyboard')assert.equal(await hit(xy),next,name+' actual replacement under pointer')
    const to=await label(next)
    const one=await slot()
    const burst=kind==='cancel-burst'||kind==='hold-burst'
    let gap
    if(kind==='keyboard'){
      await page.keyboard.press('Tab')
      const selected=({463:464,432:430,630:636,148:147,149:147,150:147,335:339})[first]??next
      const focused=()=>page.evaluate(()=>{
        const b=document.activeElement
        return [Number(b.dataset.action),b.matches('.primary:focus-visible'),window.rows().find(r=>r.selected)?.id]
      })
      assert.deepEqual(await focused(),[selected,true,selected])
      const steps=await page.evaluate(id=>window.rows().findIndex(r=>r.id===id),next)
      assert.ok(steps>=0)
      for(let i=0;i<steps;i++)await page.keyboard.press('ArrowDown')
      assert.deepEqual(await focused(),[next,true,next])
      await page.keyboard.press('Enter')
    }else{
      if(kind==='hold' || kind==='cancel' || burst){
        const session=await page.context().newCDPSession(page)
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xy[0],y:xy[1],id:2}]})
        await page.waitForTimeout(505)
        await session.send('Input.dispatchTouchEvent',{type:kind.startsWith('cancel')?'touchCancel':'touchEnd',touchPoints:[]})
        if(burst){
          await page.waitForTimeout(90)
          await press(...xy)
        }
      }else await press(...xy)
      const events=await page.evaluate(()=>window.physical)
      assert.deepEqual(events.slice(0,3).map(e=>e[0]),['pointerdown','pointerup','pointerdown'])
      gap=events[2][1]-events[1][1]
      assert.ok(gap>=0 && gap<350,'test missed repeat window '+gap)
      assert.equal(Math.hypot(events[1][2]-events[2][2],events[1][3]-events[2][3]),Math.abs(offsets[1]))
      if(kind!=='repeat'){
        assert.equal(events[3][0],kind.startsWith('cancel')?'pointercancel':'pointerup')
        assert.ok(events[3][1]-events[2][1]>=450)
        if(burst){
          assert.equal(events[4][0],'pointerdown')
          assert.ok(events[4][1]-events[3][1]<350)
        }
      }
    }
    await page.waitForTimeout(125)
    direct.frame(0)
    const printed=textRuns(direct)
    act(direct,first)
    direct.frame(0)
    const updated=textRuns(direct)
    if(path.labels){
      for(const [text,rows,visible] of [[path.labels[0],printed,from],[path.labels[1],updated,to]]){
        assert.ok(rows.some(t=>t.includes(text)),name+' printed '+text)
        assert.ok(visible.toUpperCase().includes(text),visible+' missing '+text)
      }
    }
    assert.ok(one.equals(save(direct)),'first command')
    assert.deepEqual([direct.funds(),direct.ore()],path.before)
    const pay=baseline||kind==='keyboard'
    if(pay)act(direct,next)
    const actual=await slot()
    assert.ok(actual.equals(save(direct)),name+' '+width+' '+kind+' changed the wrong offer')
    assert.deepEqual([direct.funds(),direct.ore()],pay?path.after:path.before)
    if(!pay){
      await page.waitForTimeout(390)
      await press(...xy)
      await page.waitForTimeout(120)
      act(direct,next)
      assert.ok((await slot()).equals(save(direct)),'fresh deliberate purchase')
    }
    const final=save(direct)
    assert.deepEqual([direct.funds(),direct.ore()],path.after)
    assert.ok((await page.reload()).fromServiceWorker())
    await point(1)
    assert.ok(final.equals(await slot()),'offline checkpoint')
    assert.ok(final.equals(save(open(final))),'cold read')
    assert.deepEqual(errors,[])
    console.log(baseline?'REPRODUCED':'PASS',name,width,kind,xy,gap?.toFixed(1)??'keyboard',pay?'two commands':'one then deliberate',path.labels?.join(' -> ')||'')
  }finally{await page.context().close()}
}
try{
  const cases=process.argv.includes('--burst')?
    [[320,568,'cancel-burst'],[568,320,'hold-burst']]:process.argv.includes('--controls')?
    [[390,844,'hold'],[844,390,'cancel'],[568,320,'keyboard']]:
    [[320,568,'repeat'],[1280,720,'repeat']]
  if(process.argv.includes('--teams')){
    const offers=teamPaths()
    const probes=process.argv.includes('--controls')?[
      ['blue',390,844,0,'hold-burst'],['reserve',568,320,0,'cancel-burst'],
      ['review',320,568,0,'hold'],['amber',568,320,0,'keyboard'],
      ['release',320,568,0,'keyboard'],['private',390,844,0,'keyboard'],
      ['review',844,390,0,'keyboard']
    ]:[
      ['blue',1280,720,-14],['amber',1280,720,14],
      ['reserve',1280,720,0],['release',1280,720,0],
      ['blue',320,568,0],['reserve',568,320,0],
      ['private',1280,720,0],['publish',320,568,0],['review',1280,720,0],['review',568,320,0]
    ]
    for(const [name,w,h,dy,kind='repeat'] of probes)
      await check(offers.find(p=>p.name===name),w,h,kind,[dy,0])
  }else if(process.argv.includes('--follow-ups')){
    const offers=followUps()
    // The desktop note and repayment are separated by a narrow gap.
    // The last two offsets reach the lower edge and move 10 CSS pixels.
    const probes=process.argv.includes('--controls')?[
      ['linnet',390,844,undefined,'hold-burst'],['curve',844,390,undefined,'cancel-burst'],
      ['radius',568,320,undefined,'hold'],['linnet',568,320,undefined,'keyboard'],
      ['line',320,568,undefined,'keyboard'],['shortcut',390,844,undefined,'keyboard'],
      ['probe',844,390,undefined,'keyboard']
    ]:[
      ['linnet',320,568],['linnet',1280,720,[20,10]],['line',1280,720],
      ['curve',320,568],['shortcut',1280,720],['radius',320,568],['report',1280,720]
    ]
    for(const [name,w,h,offsets,kind='repeat'] of probes){
      await check(offers.find(p=>p.name===name),w,h,kind,offsets)
    }
  }else for(const dimensions of cases)for(const path of paths)await check(path,...dimensions)
}finally{await browser.close()}
