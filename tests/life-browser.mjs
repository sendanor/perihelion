// Generate course-dry.sav and life-{blower,combined,leak,suit}.sav with
// node tests/course.mjs --fixtures and node tests/life.mjs --fixtures.
// Open each in a fresh offline profile. No injected game state.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]

// Check bounds before tap can scroll anything into view. Test the flight
// advisory separately so an air warning cannot hide the collision strip.
async function inspect(page,stage,check){
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(200)
    await check()
    await page.screenshot({path:'build/'+stage+'-'+width+'.png'})
    const blocked=await page.locator('#deck button,.viewtools button,.instruments,.instruments>div,#patrol,.readings,.brief,.line-197').evaluateAll(nodes=>nodes.flatMap(el=>{
      const r=el.getBoundingClientRect()
      if(!r.width)return []
      const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      if(!el.contains(top) || r.left<0 || r.top<0 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
        el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1 ||
        el.tagName==='BUTTON' && (r.width<44 || r.height<44))
        return [[el.innerText,r.toJSON(),top?.className,el.scrollWidth,el.scrollHeight]]
      return []
    }))
    assert.deepEqual(blocked,[],stage+' '+width+' '+JSON.stringify(blocked))
  }
}

async function flight(name,hud,report){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(12000)
  const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  const status=page.locator('.life-support [role=status]')
  const reserve=page.locator('.life-support .air')
  const check=async()=>{
    assert.match(await status.innerText(),hud)
    for(const selector of ['.thrust','.brake','[data-action="17"]']){
      assert.equal(await page.locator('#deck '+selector).isDisabled(),name==='life-suit')
    }
    assert.equal(await page.locator('#deck [data-action="19"]').isDisabled(),name!=='course-dry')
    if(name==='life-suit')assert.match(await page.locator('#deck .thrust').evaluate(b=>getComputedStyle(b).textDecoration),/line-through/)
    const time=await reserve.textContent()
    if(name==='course-dry'){
      assert.equal(time,'')
      assert.match(await page.locator('.gauges').innerText(),/Fuel 0%/)
    }else if(name==='life-suit')assert.equal(time,'Air 0s')
    else assert.match(time,/^Air [1-9]\d{0,2}s$/)
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await tap(4)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
    await chooser.setFiles(resolve('build/'+name+'.sav'))
    await status.waitFor()
    const first=await reserve.textContent()
    await inspect(page,name+'-controls',check)
    await page.locator('.focus-view').tap()
    await page.waitForSelector('#shell.scenic')
    await inspect(page,name+'-view',check)
    if(name==='life-leak'){
      await page.waitForFunction(t=>document.querySelector('.air').textContent!==t,first)
      assert.ok(parseInt((await reserve.textContent()).slice(4))<parseInt(first.slice(4)))
    }
    await tap(1139)
    const line=page.locator('[data-page="66"] .line-197')
    await line.waitFor()
    const paused=await line.innerText()
    assert.match(paused,report)
    assert.equal(await line.evaluate(el=>el.classList.contains('fault')),name!=='course-dry')
    await inspect(page,name+'-mayday',async()=>{
      assert.equal(await line.innerText(),paused)
      assert.match(await page.locator('.line-133').innerText(),/ETA SEC \d+/)
    })
    await tap(1140)
    await status.waitFor()
    await check()
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    assert.deepEqual(errors,[])
    console.log('PASS offline life support, Controls, View and paused Mayday in four layouts',name)
  }finally{await page.close()}
}

// The first second has both a power failure and a leak. Capture the
// three-digit clock and advice in the same frame before power returns.
async function combined(){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  page.setDefaultTimeout(12000)
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#shell[data-mode=home]')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await tap(4)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
    await chooser.setFiles(resolve('build/life-combined.sav'))
    const report=await page.waitForFunction(()=>{
      const strip=document.querySelector('.life-support')
      if(!strip?.textContent.includes('No power + leak'))return false
      const box=strip.getBoundingClientRect()
      return [strip.textContent,box.left>=0 && box.right<=innerWidth &&
        strip.scrollWidth<=strip.clientWidth+1 && strip.scrollHeight<=strip.clientHeight+1]
    })
    const [message,fits]=await report.jsonValue()
    assert.match(message,/Air 17[89]s.*No power \+ leak · Coast \+ Mayday/)
    assert.equal(fits,true)
    await page.locator('.life-support').filter({hasText:'Hull leak · Mayday for repair'}).waitFor()
    console.log('PASS combined fault with three-digit clock and repair after blower restart')
  }finally{await page.close()}
}

// An intact hull only needs blower power. The recovery tick must not
// restart a held keyboard command, even when the touch controls light up.
async function heldDrive(key){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(16000)
  const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  const status=page.locator('.life-support [role=status]')
  const waitSave=async tick=>{
    const saved=await page.waitForFunction(t=>{
      const raw=atob(localStorage.getItem('sunwake.flight')||'')
      if(!raw)return false
      const v=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
      return v.getUint32(0,true)>=t && [v.getUint32(100,true),v.getUint32(108,true)]
    },tick)
    return saved.jsonValue()
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.waitForSelector('#shell[data-mode=home]')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await tap(4)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
    await chooser.setFiles(resolve('build/life-blower.sav'))
    await status.filter({hasText:'Suit only · Release thrust'}).waitFor()
    await page.keyboard.down(key)
    assert.equal(await page.locator('.thrust').isDisabled(),true)
    await status.filter({hasText:'Air loop OK · Crew 3'}).waitFor()
    assert.equal(await page.locator('.brake').isEnabled(),true)
    assert.deepEqual(await waitSave(9900),[7526,205])
    await page.keyboard.up(key)
    await page.waitForTimeout(150)
    await page.keyboard.down(key)
    await page.waitForTimeout(350)
    await page.keyboard.up(key)
    assert.ok((await waitSave(10200))[0]<7526)
    assert.deepEqual(errors,[])
    console.log('PASS offline blower recovery, held and fresh',key)
  }finally{await page.close()}
}

try{
  await combined()
  await heldDrive('w')
  await heldDrive('s')
  await flight('course-dry',/Air loop OK · Crew 1/,/AIR LOOP OK AIR RESERVE SEC 180 CREW 1/)
  await flight('life-leak',/Hull leak · Mayday for repair/,/HULL LEAK AIR RESERVE SEC [1-9]\d{0,2} CREW 1/)
  await flight('life-suit',/Suit only · Pause for rescue/,/SUIT ONLY AIR RESERVE SEC 0 CREW 1/)
}finally{await browser.close()}
