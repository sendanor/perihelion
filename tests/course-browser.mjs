// AT00 and AT05. Generate a legacy Cutter berth with tests/landing.mjs
// --fixtures and the low-fuel case with tests/course.mjs --fixtures.
// Drive Chrome's real controls and read only persisted saves.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
const fixture=resolve(process.env.BERTH_SAVE || 'build/land-berth.sav')
const drySave=resolve(process.env.DRY_SAVE || 'build/course-dry.sav')
const phones=[[320,568],[568,320],[390,844],[844,390]]

async function journey(mobile,dry=false){
  const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  const snap=id=>page.screenshot({path:'build/course-'+(mobile?'phone-':'')+id+'.png'})
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const target=name=>control(1121).filter({hasText:name}).waitFor()
  const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(100)}
  const click=async(x,y)=>{
    const c=page.locator('#view canvas'), b=await c.boundingBox()
    await c.click({position:{x:x*b.width/640,y:y*b.height/360}})
    await page.waitForTimeout(150)
  }
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await page.waitForTimeout(300)
  }
  const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const state=async(flags,port=3)=>{
    const handle=await page.waitForFunction(([flags,port])=>{
      const raw=atob(localStorage.getItem('sunwake.flight')||'')
      if(raw.charCodeAt(28)!==6)return
      const v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
      const word=p=>v.getUint32(p,true)
      if(word(44)!==port || word(raw.length-4100+4000)!==flags)return
      const vector=[64,72,148,80,88,156].map(p=>v.getFloat64(p,true))
      return {fuel:word(100),cargo:word(52),pilot:word(48),vector}
    },[flags,port])
    const data=await handle.jsonValue()
    await handle.dispose()
    return data
  }
  const checkDeck=async()=>{
    // Measure before a browser tap can scroll a clipped control into view.
    const blocked=await page.locator('#deck button,#patrol').evaluateAll(nodes=>nodes.filter(b=>{
      const r=b.getBoundingClientRect()
      if(!r.width)return false
      const isButton=b.tagName==='BUTTON'
      return r.x<0 || r.y<0 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
        b.scrollWidth>b.clientWidth || b.scrollHeight>b.clientHeight ||
        (isButton && (r.width<44 || r.height<44 ||
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b))
    }).map(b=>[b.textContent,b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight,b.getBoundingClientRect().toJSON()]))
    assert.deepEqual(blocked,[])
  }
  // Optional diagnostic. These intervals include the HUD and browser host.
  // Viewport emulation measures layout cost here, not physical phone speed.
  const timing=async label=>{
    if(!process.argv.includes('--timing'))return
    const report=await page.evaluate(async()=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const gaps=[]
      let then=await frame()
      for(let i=0;i<130;i++){
        const now=await frame()
        if(i>=10)gaps.push(now-then)
        then=now
      }
      gaps.sort((a,b)=>a-b)
      return [innerWidth,innerHeight,gaps.length,...[59,113,119].map(i=>+gaps[i].toFixed(1))]
    })
    console.log('Callback sample',label,'width height count median p95 max (ms)',...report)
  }
  const rotate=async(name)=>{
    for(const [width,height] of phones){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(280)
      await checkDeck()
      if(name==='berth'){
        const report=page.locator('#deck .brief')
        const [content,visible]=await report.evaluate(n=>[n.scrollHeight,n.clientHeight])
        assert.ok(content<=visible,'berth report '+content+' px in '+visible+' at '+width)
      }
      if(name==='map')assert.match(await page.locator('#deck .brief').innerText(),/TRACK POSITION M 5600/)
      await snap(name+'-'+width)
      if(name==='idle'||name==='haven')await timing(name)
    }
  }
  const reload=async()=>{
    if(mobile){
      await page.getByRole('button',{name:'Pause',exact:true}).tap()
      await page.waitForSelector('#shell[data-page="2"]')
    }else await key('Escape')
    const frozen=await save()
    await page.reload()
    await ready()
    assert.equal(await save(),frozen)
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    if(mobile)await control(1).tap()
    else await key('Enter')
  }
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(mobile)await control(4).tap()
    else{
      // Focus on a native link or button belongs to the browser.
      await page.locator('#credits a').first().focus()
      await key('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('rel')),'license noopener')
      await click(105,276)
    }
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),mobile?control(9).tap():click(285,204)])
    await chooser.setFiles(dry?drySave:fixture)
    if(dry){
      const start=await state(1)
      assert.equal(start.fuel,0)
      if(mobile)for(const [width,height] of phones){
        await page.setViewportSize({width,height})
        await target('NO TARGET')
        const refusal=page.locator('#patrol').filter({hasText:/INSUFFICIENT FUEL.*COURSE UNCHANGED/})
        await refusal.waitFor({state:'hidden'})
        if(width<height)await control(1121).tap()
        else await key('Tab')
        await refusal.waitFor()
        await checkDeck()
        await snap('dry-'+width)
        await control(20).tap()
        for(const id of [1122,1123]){
          await control(id).filter({hasText:/LOW FUEL/}).tap()
          await page.waitForTimeout(100)
          assert.equal(await control(id).isVisible(),true)
        }
        await control(1).tap()
        await target('NO TARGET')
        assert.deepEqual(await state(1),start)
      }
      if(mobile){
        await page.setViewportSize({width:320,height:568})
        await page.getByRole('button',{name:'Pause',exact:true}).tap()
        await control(82).tap()
        await control(83).tap()
        await target('NO TARGET')
        for(const [width,height] of phones.slice(0,2)){
          await page.setViewportSize({width,height})
          await page.locator('#patrol').filter({hasText:'Tug released · Tap target arrow'}).waitFor()
          await checkDeck()
          await snap('tug-'+width)
        }
      }else{
        await key('Escape')
        for(let i=0;i<7;i++)await key('s')
        await key('Enter')
        await key('s')
        await key('Enter')
        await snap('tug')
      }
      const rescued=await state(1)
      assert.equal(rescued.fuel,10000)
      assert.equal(rescued.pilot,0)
      await reload()
      await key('f')
      await key('Enter')
      assert.deepEqual(await state(1),rescued)
      if(mobile){
        await page.locator('#patrol').filter({hasText:'Tap the arrow to pick a target'}).waitFor()
        await control(1121).tap()
        await target('HAVEN')
      }else await key('Tab')
      assert.deepEqual(await state(0),rescued)
      assert.deepEqual(errors,[])
      console.log('PASS offline tug, unassigned restart and target selection',mobile?'touch':'keyboard')
      return
    }
    await page.waitForFunction(()=>atob(localStorage.getItem('sunwake.flight')||'').charCodeAt(44)===2)
    if(mobile){
      await control(1120).waitFor()
      await rotate('berth')
      await control(15).tap()
      await page.waitForSelector('#shell[data-page="10"]')
      await rotate('journal')
      await control(1120).tap()
      await target('NO TARGET')
      await rotate('idle')
      assert.equal(await control(15).isDisabled(),true)
      assert.equal(await control(16).isDisabled(),true)
      assert.deepEqual(await page.locator('.readings b').allTextContents().then(t=>t.slice(0,3)),['—','0','—'])
    }else{
      await key('u')
      await timing('idle')
    }
    const idle=await state(1)
    assert.deepEqual(idle.vector,[5600,0,0,0,0,0])
    assert.equal(idle.pilot,0)
    assert.equal(idle.cargo,0)
    await reload()
    if(mobile){
      await target('NO TARGET')
      await control(1121).tap()
      await target('HAVEN')
      await rotate('haven')
      assert.equal(await page.locator('.readings b').first().textContent(),'5600')
    }else{
      await page.keyboard.down('Tab')
      await page.keyboard.down('Tab')
      await page.keyboard.up('Tab')
      await snap('haven')
      await timing('haven')
    }
    assert.deepEqual(await state(0),idle)
    if(mobile){
      await control(1121).tap()
      await target('KESTREL')
      assert.equal(await page.locator('.readings b').first().textContent(),'0')
      await rotate('kestrel')
      await control(20).tap()
      await control(1122).waitFor()
      await rotate('map')
      await control(1).tap()
      await target('KESTREL')
    }else{
      await key('n')
      await snap('map')
      await key('Tab') // Close the map without cycling
      await click(38,14)
    }
    assert.deepEqual(await state(2),idle)
    if(mobile){
      await control(20).tap()
      await control(1122).tap()
      await target('HAVEN')
      await page.locator('.focus-view').tap()
      await checkDeck()
      await control(1121).tap()
      await target('KESTREL')
      await control(1121).tap()
      await target('HAVEN')
      await page.locator('.focus-view').tap()
      await control(16).tap()
    }else{
      await key('Tab')
      await state(0)
      await key('f')
    }
    await page.waitForTimeout(1100)
    if(mobile)await control(1121).tap()
    else await key('Tab')
    const turned=await state(6)
    assert.equal(turned.pilot,2)
    assert.ok(turned.fuel<idle.fuel)
    assert.ok(turned.vector[3]<0)
    await reload()
    if(mobile){
      await target('KESTREL')
      await page.locator('[data-action="15"][aria-pressed=true]').waitFor()
      await page.locator('#patrol').filter({hasText:'Tap Dock'}).waitFor()
      assert.equal(await page.locator('.readings b').nth(2).textContent(),'Ready')
      await snap('waiting')
      await timing('waiting')
      await control(15).tap()
      await control(1120).waitFor()
    }else{
      await page.waitForTimeout(4500)
      await snap('waiting')
      await timing('waiting')
      await key('Enter')
    }
    const closed=await state(0,2)
    assert.equal(closed.pilot,0)
    assert.equal(closed.cargo,0)
    assert.deepEqual(errors,[])
    console.log('PASS',mobile?'touch':'keyboard','free launch, manual and guided target changes, map, offline restore, return')
  }catch(error){
    await snap('failure')
    throw error
  }finally{await page.close()}
}

try{
  if(!process.argv.includes('--desktop')){
    await journey(true,true)
    await journey(true)
  }
  if(!process.argv.includes('--mobile')){
    await journey(false,true)
    await journey(false)
  }
}finally{await browser.close()}
