// Home traffic, offline on touch. Prepare the Kestrel save with
// node tests/landing.mjs --fixtures, then serve a matching build.
// Add --suit after node tests/life.mjs --fixtures to check passive formation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {continueSave} from './game-io.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(7500)
const button=id=>page.locator('#deck [data-action="'+id+'"]')
const target=name=>button(1121).filter({hasText:name}).waitFor()
const idle=()=>target('NO TARGET')
const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
const screen=page.locator('#shell')
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
const pause=async()=>{
  await page.getByRole('button',{name:'Pause',exact:true}).tap()
  await page.waitForSelector('#shell[data-page="2"]')
}

// Check before Playwright can scroll the desired control into view.
async function checkDeck(){
  const blocked=await page.locator('#deck button,#patrol,.readings b,.angles').evaluateAll(nodes=>nodes.filter(b=>{
    const r=b.getBoundingClientRect()
    if(!r.width)return false
    return r.x<0 || r.y<0 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
      b.scrollWidth>b.clientWidth+1 || b.scrollHeight>b.clientHeight+1 ||
      (b.tagName==='BUTTON' && (r.width<44 || r.height<44 ||
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b))
  }).map(b=>[b.textContent,b.scrollWidth,b.clientWidth,b.scrollHeight,b.clientHeight,b.getBoundingClientRect().toJSON()]))
  assert.deepEqual(blocked,[])
}
async function inspect(stage){
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(200)
    if(stage==='locked' || stage==='compact'){
      const clue=page.locator('#patrol')
      assert.match(await clue.innerText(),/Aft (left|right)/)
      assert.ok(await clue.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
      }))
    }
    await page.screenshot({path:'build/contact-'+stage+'-'+width+'.png'})
    await checkDeck()
  }
}
// The sky moves. Use the same paused save in a second game instance
// to aim at a real projected ship without instrumenting the browser.
async function shot(){
  await pause()
  const g=new WebAssembly.Instance(new WebAssembly.Module(
    readFileSync(process.env.GAME_WASM || 'build/game.wasm'))).exports
  g.hd.value=g.touchUI.value=1
  continueSave(g,Buffer.from(await save(),'base64'))
  g.frame(0)
  for(let d=9;d>=3;d-=2)for(let y=116;y<210;y++)for(let x=268;x<372;x++){
    const id=g.ship_at(x,y)
    if(!id || ![d,-d].every(r=>g.ship_at(x+r,y)===id && g.ship_at(x,y+r)===id))continue
    const p=g.lane_name(id&7), mem=Buffer.from(g.memory.buffer)
    await button(1).tap()
    await idle()
    return {x,y,name:mem.toString('utf8',p,mem.indexOf(0,p))}
  }
  assert.fail('No visible traffic near the reticle')
}
async function tapShip(compact){
  const shotAt=await shot()
  if(compact)await page.locator('.focus-view').tap()
  const canvas=page.locator('#view canvas')
  const box=await canvas.boundingBox()
  const point={id:1,x:box.x+(shotAt.x+.5)*box.width/640,y:box.y+(shotAt.y+.5)*box.height/360}
  assert.ok(await canvas.evaluate((el,p)=>document.elementFromPoint(p.x,p.y)===el,point))
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const noLock=async()=>{
    await page.waitForTimeout(100)
    assert.match(await button(1121).innerText(),/NO TARGET/)
    assert.equal(await page.locator('.held').count(),0)
  }
  await touch('touchStart',point)
  await touch('touchCancel')
  await noLock()
  await touch('touchStart',point)
  await touch('touchStart',point,{...point,x:point.x+30,id:2})
  await touch('touchEnd')
  await noLock()
  await canvas.evaluate(el=>el.addEventListener('pointerdown',e=>el.releasePointerCapture(e.pointerId),{once:true}))
  await touch('touchStart',point)
  await touch('touchMove',{...point,x:point.x+1})
  await touch('touchEnd')
  await noLock()
  await touch('touchStart',point)
  await page.waitForTimeout(440)
  await touch('touchEnd')
  await noLock()
  await touch('touchStart',point)
  await touch('touchMove',{...point,x:point.x+9})
  await touch('touchMove',point)
  await touch('touchEnd')
  await noLock()
  await page.touchscreen.tap(point.x,point.y)
  await target(shotAt.name)
  await cdp.detach()
  await list()
  await button(1197).tap()
  await idle()
}

async function list(){
  await button(1190).tap()
  await page.waitForSelector('#shell[data-page="69"]')
  const rows=page.locator('.lane-list .lane')
  assert.equal(await rows.count(),6)
  for(const text of await rows.allTextContents()){
    assert.match(text,/\d+ m · \d+°/)
    assert.match(text,/(Reachable|Out of reach)[+-]?\d+\.\d m\/s/)
  }
}
async function depart(){
  await button(4).tap()
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),button(9).tap()])
  await chooser.setFiles(resolve(process.env.BERTH_SAVE || 'build/land-berth.sav'))
  await button(1120).tap()
  await idle()
}
try{
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await depart()
  await list()
  const frozen=await save()
  await inspect('list')
  assert.equal(await save(),frozen)
  assert.equal(await button(1197).count(),0)
  const row=page.locator('.lane-list .reachable').first()
  const name=await row.locator('strong').innerText()
  await row.tap()
  await target(name)
  assert.equal(await button(16).getAttribute('aria-pressed'),'false')
  assert.equal(await button(15).isDisabled(),true)
  assert.equal(await button(1124).isVisible(),false)
  assert.match(await page.locator('.readings').innerText(),/Rate m\/s/i)
  assert.match(await page.locator('.angles').innerText(),/Bearing \d+°/)
  await button(16).tap()
  await page.waitForSelector('[data-action="16"][aria-pressed="true"]')
  await button(16).tap()
  await page.waitForSelector('[data-action="16"][aria-pressed="false"]')
  await inspect('locked')
  const view=page.locator('.focus-view')
  await view.tap()
  await inspect('compact')
  await view.tap()
  await pause()
  const saved=await save()
  await page.reload()
  await ready()
  assert.equal(await save(),saved)
  assert.equal(await page.evaluate(()=>navigator.onLine),false)
  await button(1).tap()
  await target(name)
  await list()
  assert.equal(await page.locator('.lane[aria-pressed="true"] strong').innerText(),name)
  await inspect('selected')
  const unavailable=page.locator('.lane-list .lane:not(.reachable)').first()
  const distant=await unavailable.locator('strong').innerText()
  await unavailable.tap()
  await target(distant)
  assert.equal(await button(16).isDisabled(),true)
  assert.equal(await button(15).isDisabled(),true)
  await list()
  await button(1197).tap()
  await idle()
  await button(1121).tap()
  await button(1124).waitFor()
  assert.equal(await button(1190).isVisible(),false)
  await button(20).tap()
  await inspect('map')
  await list()
  await button(1).tap()
  await button(1124).waitFor()
  assert.equal(await screen.getAttribute('data-page'),'1')
  await button(20).tap()
  await list()
  await button(1195).tap()
  await target('OSPREY 05')
  await button(1121).tap()
  await button(1124).waitFor()
  for(const [width,height] of sizes){
    await page.reload()
    await ready()
    await page.setViewportSize({width,height})
    await depart()
    await page.screenshot({path:'build/contact-idle-'+width+'.png'})
    await checkDeck()
    await tapShip(false)
    await tapShip(true)
  }
  if(process.argv.includes('--suit')){
    await page.reload()
    await ready()
    await button(4).tap()
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),button(9).tap()])
    await chooser.setFiles(resolve('build/life-formation.sav'))
    await button(1190).tap()
    await page.waitForSelector('#shell[data-page="69"]')
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(300)
      const rows=page.locator('.lane-list .lane')
      assert.equal(await rows.count(),6)
      assert.equal(await rows.filter({hasText:'Track only'}).count(),6)
      assert.match(await rows.first().textContent(),/Locked · Track only/)
      assert.equal(await page.locator('.lane.reachable').count(),0)
      await page.screenshot({path:'build/contact-suit-'+width+'.png'})
    }
    console.log('PASS six track-only contacts during suit isolation at four phone sizes')
  }
  assert.deepEqual(errors,[])
  console.log('Offline touch contacts: six paused lanes, lock, follow, resume, clear, map and port cycling in four layouts')
}catch(e){
  await page.screenshot({path:'build/contact-failure.png'})
  console.log(errors)
  throw e
}finally{await browser.close()}
