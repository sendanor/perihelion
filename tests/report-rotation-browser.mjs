// Run after a normal build and landing.mjs --fixtures. No real pilot data.
// A native report must remain open and scrollable across phone rotation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {continueSave} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const input=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(7500)
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
const button=id=>page.locator('#deck [data-action="'+id+'"]')
const report=page.locator('#deck details.report')
const deck=page.locator('#deck')
const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
const module=new WebAssembly.Module(readFileSync('build/game.wasm'))
function researchState(raw){
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,Buffer.from(raw,'base64'))
  return {funds:g.funds(),ore:g.ore(),units:g.forge_units(),
    // Research works' complete ledger, from tenure through echo.
    ledger:Array.from(new Uint32Array(g.memory.buffer,3392,16))}
}
const wait=ms=>page.waitForTimeout(ms)
const tap=async id=>{await button(id).tap();await wait(180)}
const measure=()=>deck.evaluate(el=>({top:el.scrollTop,full:el.scrollHeight,visible:el.clientHeight}))
async function swipe(direction){
  // Use real touch events, never Playwright's automatic scrolling for a tap.
  const b=await deck.boundingBox()
  const x=b.x+b.width*.5, start=b.y+b.height*(direction>0?.78:.22),
    end=b.y+b.height*(direction>0?.2:.8);
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start,id:41}]})
  for(let i=1;i<=9;i++){
    await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:start+(end-start)*i/9,id:41}]})
    await wait(35)
  }
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await wait(300)
}
async function visibleButton(id){
  return button(id).evaluate(b=>{
    const r=b.getBoundingClientRect(),d=b.closest('#deck').getBoundingClientRect()
    return r.width>=44&&r.height>=44&&r.top>=Math.max(0,d.top)&&r.bottom<=Math.min(d.bottom,innerHeight)&&
      r.left>=Math.max(0,d.left)&&r.right<=Math.min(d.right,innerWidth)&&
      document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
  })
}
async function readReport(){
  const text=await report.locator('.brief').innerText()
  assert.match(text,/RESEARCH WORKS.*FREE CR 2/)
  assert.match(text,/CHOOSE A SITE BEFORE SIGNING/)
  assert.match(text,/10 CR HELD FOR PASSAGE/)
  return text
}
async function rotate(width,height,text){
  await page.setViewportSize({width,height})
  await wait(300)
  assert.equal(await report.getAttribute('open'),'','rotating closed the report')
  assert.equal(await readReport(),text,'report lost text on rotation')
  const m=await measure()
  assert.ok(m.top>0,'rotation returned to top instead of preserving reading position')
  assert.ok(m.full>m.visible,'the long report is not scrollable')
  assert.ok(await report.locator('.brief').evaluate(el=>{
    const range=document.createRange(),d=el.closest('#deck').getBoundingClientRect()
    range.selectNodeContents(el)
    return Array.from(range.getClientRects()).some(r=>r.height>0 && r.top>=d.top && r.bottom<=Math.min(d.bottom,innerHeight) && r.left>=d.left && r.right<=d.right)
  }), 'no complete report line is actually on screen')
  await page.screenshot({path:'build/report-rotation-'+width+'.png'})
}
try{
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  assert.ok((await page.reload()).fromServiceWorker())
  await ready()
  await tap(4)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
  await picker.setFiles(resolve('build/land-berth.sav'))
  await scene(1)
  const career=researchState(await saved())
  await tap(99);await scene(16)
  await tap(102);await scene(18)
  await report.locator('summary').tap()
  await wait(200)
  const text=await readReport()
  const paused=await saved()
  assert.ok((await measure()).full>(await measure()).visible)
  await swipe(1)
  assert.ok((await measure()).top>0,'touch could not scroll the report')
  await page.screenshot({path:'build/report-portrait-open.png'})
  await rotate(568,320,text)
  await rotate(320,568,text)
  await swipe(1)
  assert.equal(await saved(),paused,'rotation changed the paused save')
  // Reach Back through real swipes without an auto-scrolling locator tap.
  for(let i=0;i<8 && !(await visibleButton(100));i++)await swipe(1)
  assert.ok(await visibleButton(100),'cannot reach the entire Back action')
  await page.screenshot({path:'build/report-back-visible.png'})
  await tap(100);await scene(16)
  assert.equal(await report.getAttribute('open'),null,'report leaked into another scene')
  for(let i=0;i<8 && !(await visibleButton(100));i++)await swipe(1)
  assert.ok(await visibleButton(100),'cannot reach the entire Ship action')
  await tap(100);await scene(1)
  assert.deepEqual(researchState(await saved()),career,'reading the report altered the research ledger or resources')
  await page.reload();await ready();await scene(0)
  await tap(1);await scene(1)
  assert.deepEqual(researchState(await saved()),career,'offline reload altered the research ledger or resources')
  await tap(1120)
  await page.waitForSelector('#shell[data-mode=flight]')
  assert.equal(await report.count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS offline touch Research Works report, scroll, both rotations, Back, Ship and cockpit without purchase')
}finally{await input.detach();await browser.close()}
