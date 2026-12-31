import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const restore=raw=>{
  const g=fresh()
  continueSave(g,raw)
  assert.deepEqual(snapshot(g),raw)
  return g
}
const word=(g,offset)=>new DataView(g.memory.buffer).getUint32(offset,true)
const tick=g=>word(g,0)
const step=(g,n)=>{for(let i=0;i<n;i++)g.update(0)}
const waitFor=(g,condition)=>{
  for(let n=0;n<10000&&!condition();n++)g.update(0)
  assert.ok(condition())
}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'command '+id+' unavailable on scene '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
// Start at the title, consume the five cells, then use the game's
// unticketed free flight or a real guided landing. No memory writes.
function staged(){
  const g=fresh()
  g.boot(0)
  for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
  waitFor(g,()=>word(g,44)===2)
  g.key(1)
  step(g,180)
  assert.equal(word(g,60),5)
  assert.equal(g.funds(),2)
  const berth=snapshot(g)
  const samples=[]
  for(const site of [0,1,2]){
    const f=restore(berth)
    if(site){
      f.key(19)
      act(f,101,930,930+site)
      step(f,200)
      assert.equal(f.tower_permit(),site)
    }else{
      act(f,1120)
      f.key(22)
      f.key(7)
      waitFor(f,()=>f.dock_ready())
      step(f,300)
      assert.equal(f.berth_status(),0)
    }
    const raw=snapshot(f)
    restore(raw)
    samples.push(raw)
  }
  return samples
}
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const samples=staged()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function verify(width,height,site,mode){
  const mobile={viewport:{width,height},hasTouch:true,isMobile:true}
  const p=await browser.newPage(mobile)
  const start=Buffer.from(samples[site]).toString('base64')
  const radio=site?1131:1124, warning=site?1136:1128
  const back=site?1132:1129,confirm=site?1137:1130
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(7500)
  const btn=n=>p.locator('#deck button[data-action="'+n+'"]')
  const key=k=>p.keyboard.press(k)
  const save=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const check=async id=>{
    const focus=await p.evaluate(()=>{
      const b=document.activeElement,r=b.getBoundingClientRect()
      return [b.dataset.action,b.matches(':focus-visible.primary'),getComputedStyle(b).outlineStyle,
        r.y>=0&&r.x>=0&&r.bottom<=innerHeight+.01&&r.right<=innerWidth+.01&&r.height>=44,
        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
        b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1]
    })
    assert.deepEqual(focus,[String(id),true,'solid',true,true,true],'expected visible radio control '+id)
  }
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='yes'
      }
      const make=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await make(...args)
        const g=result.instance.exports,d=new DataView(g.memory.buffer)
        window.reportClock=()=>[g.scene.value,d.getUint32(0,true),d.getUint32(7102428,true)]
        return result
      }
    },start)
    await p.goto(url)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await btn(1).waitFor()
    assert.ok(await save()===start)
    await btn(1).tap()
    await btn(radio).tap()
    // The warning and its confirmation occupy opposite sides of a
    // narrow gap. Compare actual up/down coordinates across the gap.
    const held=mode==='held-edge'
    const short=held||mode==='edge'||mode==='separate'
    if(short){
      const b=await btn(warning).boundingBox()
      const x=Math.floor(b.x+b.width)-2,y=Math.round(b.y+b.height/2)
      const dx=mode==='separate'?16:15
      await p.evaluate(()=>{
        window.touches=[]
        for(const t of ['pointerup','pointerdown'])window.addEventListener(t,e=>{
          touches.push([e.target.closest('button')?.dataset.action,e.timeStamp,e.clientX,e.clientY])
        },true)
      })
      const input=held?await p.context().newCDPSession(p):null
      await p.touchscreen.tap(x,y)
      await btn(confirm).waitFor()
      await p.waitForTimeout(120)
      const startClock=await p.evaluate(()=>reportClock())
      const safe=await save()
      if(held){
        // A blocked press can outlast the timer. The next tap is 16 px
        // from the original warning but only 1 px from this lift.
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+dx,y,id:4}]})
        await p.waitForTimeout(510)
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForTimeout(120)
        assert.deepEqual(await p.evaluate(()=>reportClock()),startClock)
        assert.ok(await save()===safe)
        await btn(confirm).waitFor()
        await p.touchscreen.tap(x+dx+1,y)
        await input.detach()
      }else await p.touchscreen.tap(x+dx,y)
      await p.waitForTimeout(115)
      const touches=await p.evaluate(()=>window.touches)
      const ids=held?[warning,confirm,confirm]:[warning,confirm]
      assert.deepEqual(touches.map(t=>t[0]),ids.flatMap(id=>[String(id),String(id)]))
      assert.deepEqual(touches.slice(1,3).map(t=>t.slice(2)),[[x,y],[x+dx,y]])
      const delay=touches[2][1]-touches[1][1]
      assert.ok(delay>=0&&delay<350)
      if(held){
        assert.ok(touches[3][1]-touches[2][1]>=500)
        assert.deepEqual(touches.slice(3,5).map(t=>t.slice(2)),[[x+dx,y],[x+dx+1,y]])
        const gap=touches[4][1]-touches[3][1]
        assert.ok(gap>=0&&gap<350)
        console.log(width,site,'repeat after held lift',1,Math.round(gap),'ms')
      }
      const after=await p.evaluate(()=>reportClock())
      console.log(width,site,'repeat',dx,Math.round(delay),'ms',x,y,'scene',after[0])
      assert.equal(after[0],mode==='separate'?(site?49:1):startClock[0],'unexpected confirmation')
      if(mode!=='separate'){
        assert.deepEqual(after,startClock)
        assert.ok(await save()===safe)
        if(held){
          // Back must preserve both the filing and the guided descent.
          await btn(back).tap()
          await p.waitForFunction(()=>reportClock()[0]===49)
          await pauseAndCompare(startClock,back,false)
          return
        }
        // The same confirmation must still work when chosen later.
        await p.waitForTimeout(395)
        await btn(confirm).tap()
      }
      await p.waitForFunction(s=>reportClock()[0]===s,site?49:1)
      await pauseAndCompare(startClock,confirm,true)
      return
    }
    async function pauseAndCompare(at,target,force,focus){
      // Pause on the real resume tick. The old version can already
      // have forced docking or released a permit at this point.
      await key('Escape')
      await p.waitForSelector('#shell[data-page="2"]')
      const raw=await save()
      const data=Uint8Array.from(Buffer.from(raw,'base64'))
      const actual=restore(data)
      const status=g=>[word(g,44),g.funds(),g.berth_strikes(),word(g,7103592),
        g.tower_permit(),word(g,7102416),word(g,108)]
      console.log(width,site,mode,focus||(short?'touch':'BODY'),status(actual).join(','))
      if(!short)assert.equal(focus,String(target),'native radio choice missing')
      const direct=restore(samples[site])
      const clock=g=>site?word(g,7102428):tick(g)
      const advanceTo=t=>{
        const n=t-clock(direct)
        assert.ok(n>=0&&n<600,'unexpected flight time')
        step(direct,n)
      }
      advanceTo(at[site?2:1])
      act(direct,radio,warning,target)
      advanceTo(clock(actual))
      assert.deepEqual(status(actual),status(direct))
      assert.ok(Buffer.from(snapshot(direct)).equals(data),'unrelated career bytes changed')
      if(site){
        assert.deepEqual(status(actual).slice(1,6),[2,0,0,force?0:site,force?0:1])
      }else{
        assert.deepEqual(status(actual).slice(1,4),force?[1,1,1]:[2,0,0])
      }
      assert.ok((await p.reload()).fromServiceWorker())
      await btn(1).waitFor()
      assert.equal(await save()===raw,true,'offline restart changed the receipt')
      await btn(1).tap()
      await p.waitForFunction(s=>reportClock()[0]===s,site?49:1)
      assert.deepEqual(errors,[])
      console.log('PASS visible radio',width,height,site,mode)
    }
    await btn(warning).tap()
    await btn(confirm).waitFor()
    const before=await save()
    const at=await p.evaluate(()=>reportClock())
    assert.equal(at[0],site?65:64)
    const turn=mode==='roll'
    const oldChoice=mode==='tabs'
    const press=mode==='press'
    const force=mode==='confirm'||turn
    if(press){
      const xy=await btn(confirm).boundingBox()
      const cdp=await p.context().newCDPSession(p)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:xy.x+xy.width/2,y:xy.y+xy.height/2,id:4}]})
      await key('Tab')
      await p.waitForTimeout(140)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await p.waitForTimeout(130)
      await check(back)
    }else if(turn){
      await key('Shift+Tab')
      await check(confirm)
      await p.keyboard.down('Space')
      await p.setViewportSize({width:height,height:width})
      await p.waitForTimeout(350)
      await p.keyboard.up('Space')
      await btn(confirm).waitFor()
      await key('Shift+Tab')
    }else if(oldChoice){
      for(let n=0;n<(site?1:3);n++)await key('Tab')
    }else if(force){
      await key(site?'Shift+Tab':'ArrowUp')
    }else{
      await key('Enter')
    }
    await p.waitForTimeout(100)
    const target=force?confirm:oldChoice&&!site?1126:back
    const focus=await p.evaluate(()=>document.activeElement.dataset.action)
    assert.deepEqual(await p.evaluate(()=>reportClock()),at,'radio must freeze both clocks')
    assert.ok(await save()===before,'focus or a retired touch changed the career')
    if(focus)await check(target)
    await p.screenshot({path:'build/choice-radio-'+site+'-'+width+'-'+mode+'.png'})
    await key(mode==='confirm'||press?'Space':'Enter')
    await p.waitForFunction(s=>reportClock()[0]===s,site?49:1)
    await pauseAndCompare(at,target,force,focus)
  }finally{await p.close()}
}
let failures=0
try{
  const sizes=[[320,568],[568,320],[390,844],[844,390]]
  for(const [w,h] of sizes){
    for(const site of [0,w===320||w===844?2:1]){
      const modes=['tabs','confirm','press',w<400?'roll':'back','edge','separate']
      if(w===320&&site===2)modes.push('held-edge')
      for(const mode of modes){
        const short=mode==='edge'||mode==='separate'||mode==='held-edge'
        if(process.argv.includes('--edge')&&!short)continue
        if(process.argv.includes('--keys')&&short)continue
        if(process.argv.includes('--observed')&&(w>568||w===390||mode==='press'||mode==='back'||mode==='roll'||mode==='separate'))continue
        try{await verify(w,h,site,mode)}catch(e){
          failures++
          console.error('FAIL',w,site,mode,e.message,e.stack.split('\n').find(l=>l.includes('    at ')))
        }
      }
    }
  }
}finally{await browser.close()}
assert.equal(failures,0)
