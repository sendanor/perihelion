// Generate Base Ops snapshots with node tests/underground.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[844,390],[390,844]]
const buttons=page=>page.locator('#deck button').evaluateAll(nodes=>nodes.map(b=>{
  const {x,y,width,height}=b.getBoundingClientRect()
  return [b.dataset.action,x,y,width,height,document.elementFromPoint(x+width/2,y+height/2)===b]
}))
function visible(rows,width,height){
  assert.ok(rows.some(([id])=>id==='1070'))
  for(const [id,x,y,w,h,top] of rows)
    assert.ok(top && w>=44 && h>=44 && x>=0 && y>=0 && x+w<=width && y+h<=height,[width,id,x,y,w,h,top].join())
}
async function survey(mobile,flare=false,site='pad') {
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  const pause=()=>page.waitForTimeout(250)
  const snap=id=>page.screenshot({path:'build/deep-'+(mobile?'phone-':'')+id+'.png'})
  const hit=async(x,y)=>{
    const b=await page.locator('canvas').boundingBox()
    const pos=[b.x+b.width*x/640,b.y+b.height*y/360]
    if(mobile)await page.touchscreen.tap(...pos)
    else await page.mouse.click(...pos)
    await pause()
  }
  const action=id=>page.locator('#deck [data-action="'+id+'"]')
  const use=async(id,x,y)=>{
    if(!mobile)return hit(x,y)
    await action(id).tap()
    await pause()
  }
  const state=async(offset,n)=>page.waitForFunction(([offset,n])=>{
    const encoded=localStorage.getItem('sunwake.flight')
    if(!encoded)return false
    const raw=atob(encoded)
    return raw.charCodeAt(raw.length-4100+2560+offset)===n
  },[offset,n])
  const build=async n=>{
    if(mobile)await use(1068)
    else {await page.keyboard.press('f');await pause()}
    await state(388,n)
  }
  try {
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await use(4,105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),use(9,285,204)])
    await chooser.setFiles(resolve(flare?'build/deep-flare-1.sav':'build/deep-'+site+'.sav'))
    if(site==='pad')await state(295,1)
    else await action(1060).waitFor()
    await pause()
    if(flare){
      await use(1080,225,265)
      await use(1082,502,22)
      await snap('watch')
      if(mobile){
        for(const [width,height] of sizes){
          await page.setViewportSize({width,height})
          await page.waitForTimeout(500)
          await snap('watch-'+width)
          const report=await page.locator('#deck').innerText()
          assert.match(report,/FLARE RECORDED/i)
          assert.match(report,/BURIED BASE LIKELY/i)
          assert.match(report,/LEVEL 16 M/i)
          assert.equal(await action(1082).getAttribute('aria-pressed'),'true')
          assert.equal(await action(1081).getAttribute('aria-pressed'),'false')
          const button=await action(1086).boundingBox()
          assert.ok(button.y>=0 && button.y+button.height<=height,'repair visible after rotation')
          assert.ok(await page.locator('#deck button').evaluateAll(nodes=>nodes.every(el=>
            el.clientHeight>=el.scrollHeight && el.clientWidth>=el.scrollWidth)))
        }
      }
      await use(1086,513,182)
      await state(465,3)
      await page.reload()
      await page.waitForSelector('#status',{state:'hidden'})
      if(mobile)await use(1)
      else {await page.keyboard.press('Enter');await pause()}
      await state(465,3)
      await use(1080,225,265)
      await use(1082,502,22)
      if(mobile){
        assert.equal(await action(1086).count(),0)
        assert.match(await page.locator('#deck').innerText(),/5 CR PAID/i)
      }
      await snap('paid')
      await use(1089,548,331)
      await state(465,3)
      assert.deepEqual(errors,[])
      console.log('PASS offline flare recovery, Rook report and reload',mobile?'touch':'desktop')
      return
    }
    if(site!=='pad'){
      await use(1060)
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(500)
        for(const depth of [16,32]){
          await snap(site+'-'+depth+'-'+width)
          const brief=await page.locator('#deck .brief').innerText()
          assert.match(brief,new RegExp('-'+depth+' M'))
          assert.match(brief,depth===32?/RESEARCH NEEDS/i:/LAB ONLINE/i)
          visible(await buttons(page),width,height)
          assert.ok(await page.locator('#deck').evaluate(el=>!el.scrollTop && el.scrollHeight<=el.clientHeight))
          await use(1067)
        }
      }
      assert.deepEqual(errors,[])
      console.log('PASS 16 and 32 m underground decks before scrolling in all four phone layouts',site)
      return
    }
    await snap('entry')
    await use(1060,85,265)
    await snap('shaft')
    await build(1)
    if(mobile){
      await use(1062)
      const hold=await page.context().newCDPSession(page)
      const before=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const b=await action(1068).boundingBox()
      await hold.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
      await page.keyboard.press('d')
      await pause()
      await hold.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await pause()
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
      assert.match(await page.locator('#deck').innerText(),/TILE\s+28/i)
      await action(1068).focus()
      await page.keyboard.down('Space')
      for(const key of ['a','d'])await page.keyboard.press(key)
      await pause()
      await page.keyboard.up('Space')
      await pause()
      assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
      assert.equal(await action(1068).evaluate(b=>b.classList.contains('primary')),true)
      await hold.detach()
    }
    await hit(212,164)
    await use(1062,570,59)
    if(mobile)assert.equal(await action(1062).getAttribute('aria-pressed'),'true')
    await build(2)
    await use(1066,448,22)
    await use(1063,444,87)
    await hit(238,155)
    await build(3)
    await use(1064,567,87)
    await hit(206,123)
    await build(4)
    await use(1065,444,115)
    await hit(206,187)
    await build(5)
    await state(400,36)
    await snap('plan')
    await use(1066,448,22)
    await snap('lab')
    if(mobile){
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(500)
        await hit(190,150)
        await snap(width)
        assert.match(await page.locator('#deck').innerText(),/TILE\s+27\s+SHAFT/i)
        assert.equal(await action(1068).evaluate(b=>b.classList.contains('primary')),false)
        assert.match(await action(1068).innerText(),/^Build$/i)
        const before=await buttons(page)
        const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
        const prior=await save()
        await use(1068)
        await snap('invalid-'+width)
        assert.match(await page.locator('#deck .feedback[data-kind=Blocked]').innerText(),/ALREADY BUILT/i)
        assert.equal(await save(),prior)
        assert.deepEqual(await buttons(page),before)
        visible(before,width,height)
        assert.ok(await page.locator('#deck button').evaluateAll(nodes=>nodes.every(el=>
          el.clientHeight>=el.scrollHeight && el.clientWidth>=el.scrollWidth)))
      }
    }
    await use(1074,446,221)
    await state(456,5)
    await use(1075,569,221)
    await snap('signal')
    await use(1076,446,70)
    await state(458,5)
    await snap('received')
    await use(1075,569,221)
    await use(1069,469,337)
    await snap('base')
    await use(983,432,169)
    await state(376,1)
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    await pause()
    if(mobile)await use(1)
    else await page.keyboard.press('Enter')
    await pause()
    await state(376,1)
    await state(458,5)
    await snap('reload')
    assert.deepEqual(errors,[])
    console.log('PASS offline underground lab, tool changes, Lark receipt and signed research',mobile?'touch':'desktop')
  }catch(e){await snap('failure');throw e}
  finally{await page.close()}
}
try {
  if(!process.argv.includes('--desktop')&&!process.argv.includes('--flare'))
    for(const site of ['lab','cape'])await survey(true,false,site)
  if(!process.argv.includes('--depths'))for(const flare of process.argv.includes('--flare')?[true]:[false,true]){
    if(!process.argv.includes('--mobile'))await survey(false,flare)
    if(!process.argv.includes('--desktop'))await survey(true,flare)
  }
}finally{await browser.close()}
