// Run tests/fitters.mjs --fixtures first. Stage once per profile.
// The four orders use the same earned Kite, crew, credits and ore.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const gameURL=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const start=readFileSync('build/fit-haven.sav','base64')
const open=raw=>{
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,Buffer.from(raw,'base64'))
  return g
}
function act(g,id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'direct action '+id)
  g.touch_action(g.scene.value,id)
}
const tick=g=>new DataView(g.memory.buffer).getUint32(0,true)
const report=g=>[g.funds(),g.ore(),...[0,4,8].map(o=>new DataView(g.memory.buffer).getUint32(7103900+o,true)),g.refit_thrust()]
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,from,mode){
  const mobile=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(5800)
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const btn=n=>p.locator('#deck button[data-action="'+n+'"]')
  const box=async id=>{
    if(mobile){
      await btn(id).scrollIntoViewIfNeeded()
      return btn(id).evaluate(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        if(height<44 || x<0 || y<0 || y+height>innerHeight+.01 || x+width>innerWidth+.01 ||
          b.scrollWidth>b.clientWidth || b.scrollHeight>b.clientHeight ||
          !b.contains(document.elementFromPoint(x+width/2,y+height/2)))throw Error('button is not fully visible '+b.dataset.action)
        return [x+width/2,y+height/2]
      })
    }
    const [x,y,w,h]=await (await p.waitForFunction(id=>window.rect?.(id),id)).jsonValue()
    const c=await p.locator('canvas').first().boundingBox()
    return [c.x+(x+w/2)*c.width/640,c.y+(y+h/2)*c.height/360]
  }
  const tap=([x,y])=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='yes'
      }
      window.trace=[]
      for(const type of ['pointerdown','pointerup','pointercancel','click'])
        window.addEventListener(type,e=>trace.push([type,e.timeStamp,e.target.closest('button')?.dataset.action,e.clientX,e.clientY]),true)
      const make=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const r=await make(...args),g=r.instance.exports
        const d=new DataView(g.memory.buffer)
        window.pageNumber=()=>g.scene.value
        window.rect=id=>{
          for(let i=0;i<g.actionCount.value;i++){
            const offset=10000+20*i
            if(d.getUint32(offset+16,true)===id)return [0,4,8,12].map(j=>d.getUint32(offset+j,true))
          }
        }
        return r
      }
    },start)
    await p.goto(gameURL)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await p.waitForFunction(()=>window.rect?.(1))
    assert.ok(await slot()===start)
    for(const n of [1,99,106]){await tap(await box(n));await p.waitForTimeout(140)}
    if(mode==='entry'){
      if(from===1053){
        // Buy training once and leave. Opening the shop again must not
        // also buy the jig at the edge of the old button.
        for(const n of [1050,1052,1059]){
          await tap(await box(n))
          await p.waitForTimeout(425)
        }
        assert.deepEqual(report(open(await slot())).slice(0,2),[5,30])
      }
      const x=width===568?414:616
      // Pinning Back moved the workshop below Inspect. Measure its
      // actual top edge before repeating eight pixels into the offer.
      const entry=await btn(1050).boundingBox()
      const y=Math.ceil(entry.y)+4
      assert.ok(y+8<height && y+8<entry.y+entry.height)
      assert.ok(await btn(1050).evaluate((b,[x,y])=>b.contains(document.elementFromPoint(x,y)),[x,y]))
      const before=await slot()
      await p.evaluate(()=>{trace.length=0})
      await tap([x,y])
      await p.waitForTimeout(135)
      await tap([x,y+8])
      await p.waitForTimeout(160)
      const contacts=await p.evaluate(()=>window.trace.filter(e=>e[0]==='pointerdown'||e[0]==='pointerup'))
      console.log('entry',contacts)
      assert.deepEqual(contacts.map(e=>e[2]),['1050','1050',String(from),String(from)])
      assert.deepEqual(contacts.slice(1,3).map(e=>e.slice(3)),[[x,y],[x,y+8]])
      assert.ok(contacts[2][1]-contacts[1][1]<350)
      assert.equal(await p.evaluate(()=>pageNumber()),59)
      assert.ok((await slot())===before,'opening the workshop paid for an order')
      assert.ok((await p.reload()).fromServiceWorker())
      await p.waitForFunction(()=>window.rect?.(1))
      assert.ok((await slot())===before,'unexpected charge on reload')
      assert.deepEqual(errors,[])
      console.log('PASS opening the workshop leaves offer',from,'unpaid')
      return
    }
    await tap(await box(1050))
    await p.waitForTimeout(140)
    const g=open(start)
    let aligned=false
    async function verify(...ids){
      const raw=await slot()
      if(!aligned){
        const n=tick(open(raw))-tick(g)
        assert.ok(n>=0 && n<600)
        for(let i=0;i<n;i++)g.update(0)
        for(const n of [99,106,1050])act(g,n)
        aligned=true
      }
      for(const id of ids)act(g,id)
      const actual=report(open(raw))
      assert.deepEqual(actual,report(g),'only the selected offer may be charged')
      assert.equal(raw===Buffer.from(snapshot(g)).toString('base64'),true,'other career bytes changed')
      assert.equal(await p.evaluate(()=>pageNumber()),59)
      return raw
    }
    // Subsequent stages start from a paid, verified receipt. Do not
    // change the staged save or accelerate clocks to reach an offer.
    for(let n=1052;n<from;n++){
      await tap(await box(n))
      await p.waitForTimeout(460)
      await verify(n)
    }
    const position=await box(from)
    // At 320 wide, training changes a one-line heading into two lines.
    // Chrome can snap a tap just below Train upward while the new
    // Build Jig control extends under the next physical contact.
    const edge=mode==='edge'||mode==='separate'
    if(edge)position[1]=289
    await p.waitForTimeout(360)
    if(width===1280||width===320)await p.screenshot({path:'build/kite-'+width+'-'+from+'.png'})
    await p.evaluate(()=>{trace.length=0})
    await tap(position)
    await p.waitForTimeout(128)
    if(edge)position[1]+=mode==='edge'?15:16
    if(mode==='hold' || mode==='cancel'){
      const input=await p.context().newCDPSession(p)
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:position[0],y:position[1],id:5}]})
      await p.waitForTimeout(490)
      await input.send('Input.dispatchTouchEvent',{type:mode==='hold'?'touchEnd':'touchCancel',touchPoints:[]})
      await input.detach()
    }else await tap(position)
    await p.waitForTimeout(125)
    await tap(position)
    await p.waitForTimeout(150)
    const trace=await p.evaluate(()=>window.trace)
    const down=trace.filter(e=>e[0]==='pointerdown')
    const up=trace.filter(e=>e[0]==='pointerup'||e[0]==='pointercancel')
    assert.equal(down.length,3)
    const gaps=[down[1][1]-up[0][1],down[2][1]-up[1][1]]
    assert.ok(gaps.every(n=>n>0&&n<350))
    if(mode==='hold'||mode==='cancel')assert.ok(up[1][1]-down[1][1]>350)
    console.log(width,from,mode,'repeat ms',gaps.map(Math.round),'orders',down.map(e=>e[2]))
    if(edge){
      assert.equal(up[0][4],289)
      assert.equal(down[1][4],position[1])
      assert.equal(down[1][2],'1053')
      console.log('lift, click, next press',up[0][4],trace.find(e=>e[0]==='click')[4],down[1][4])
    }
    // A separate physical press is allowed even during the short interval.
    const paid=mode==='separate'?from+1:from
    let receipt=paid===from?await verify(from):await verify(from,paid)
    if(width===1280||width===320)await p.screenshot({path:'build/kite-'+width+'-'+from+'-after.png'})
    // The following purchase must still work when chosen deliberately.
    if(paid<1055){
      await p.waitForTimeout(415)
      await tap(await box(paid+1))
      await p.waitForTimeout(170)
      receipt=await verify(paid+1)
    }
    assert.ok((await p.reload()).fromServiceWorker())
    await p.waitForFunction(()=>window.rect?.(1))
    assert.ok(await slot()===receipt)
    await tap(await box(1))
    await p.waitForFunction(()=>pageNumber()===1)
    assert.deepEqual(report(open(await slot())),report(g))
    assert.deepEqual(errors,[])
    console.log('PASS Kite workshop',width,height,from,mode,report(g))
  }finally{await p.close()}
}
let failures=0
try{
  const cases=[
    [320,568,1052,'burst'],[568,320,1052,'hold'],[390,844,1053,'cancel'],
    [844,390,1053,'burst'],[320,568,1054,'hold'],[568,320,1054,'burst'],
    [390,844,1055,'burst'],[844,390,1055,'cancel'],
    [1280,720,1052,'mouse'],[1280,720,1053,'mouse'],[1280,720,1054,'mouse'],
    [320,568,1052,'edge'],[320,568,1052,'separate'],
    [568,320,1052,'entry'],[844,390,1053,'entry']
  ]
  for(const sample of cases){
    if(process.argv.includes('--entry') && sample[3]!=='entry')continue
    if(process.argv.includes('--edge')&&!['edge','separate','entry'].includes(sample[3]))continue
    try{await run(...sample)}catch(e){
      failures++
      console.error('FAIL',sample,e.message,e.stack.split('\n').find(l=>l.includes('    at ')))
    }
  }
}finally{await browser.close()}
assert.equal(failures,0)
