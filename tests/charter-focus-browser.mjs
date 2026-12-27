// Start with a real delivery. The host can move keyboard focus, but only
// WATT can book a passage, decide the call or spend on the Long Baseline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {charter} from './charter-pages.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const binary=readFileSync('build/game.wasm')
const code=new WebAssembly.Module(binary)
const berth=readFileSync('build/land-berth.sav')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const mode=process.argv[2]
assert.ok(process.argv.length<=3 && [undefined,'--reproduce','--rejection'].includes(mode))
const baseline=mode==='--reproduce'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const button=(p,id)=>p.locator('#deck button[data-action="'+id+'"]')
const pageAt=(p,s)=>p.waitForFunction(s=>document.querySelector('#shell').dataset.page===String(s),s)
const slot=async p=>Buffer.from(await p.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
function open(raw){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,raw)
  return g
}
async function trial(width,height,run){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(5500)
  try{
    await p.addInitScript(raw=>{
      if(!sessionStorage.started){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.started='yes'
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args),g=result.instance.exports
        window.revision=()=>g.actionCount.value?g.site_epoch.value:null
        window.selected=()=>new DataView(g.memory.buffer).getUint32(10016+20*g.actionFocus.value,true)
        return result
      }
    },berth.toString('base64'))
    const wasm=p.waitForResponse(r=>r.url().endsWith('.wasm'))
    await p.goto(url)
    assert.ok((await (await wasm).body()).equals(binary))
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await button(p,1).waitFor()
    assert.ok(berth.equals(await slot(p)))
    await button(p,1).tap()
    await button(p,99).tap()
    await pageAt(p,16)
    await run(p)
    assert.deepEqual(errors,[])
  }finally{await p.close()}
}
async function focused(p,id){
  assert.equal(await p.evaluate(()=>window.selected()),id,'WATT cursor')
  assert.equal(await p.locator('#deck button.primary').count(),1)
  assert.ok(await button(p,id).evaluate(b=>{
    const r=b.getBoundingClientRect()
    return b.matches('.primary:focus-visible') && getComputedStyle(b).outlineStyle!=='none' &&
      r.top>=0 && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'focus not visible on '+id)
}
async function choose(p,s,first,second,deliberate){
  const [path]=charter.find(row=>row[1]===s)
  for(const id of path)await button(p,id).tap()
  await pageAt(p,s)
  const original=await slot(p)
  assert.ok(await button(p,first).evaluate(b=>b.matches('.primary')))
  await p.keyboard.press('Tab')
  if(baseline){
    assert.equal(await p.evaluate(()=>document.activeElement.tagName),'BODY')
    assert.ok(await button(p,first).evaluate(b=>b.matches('.primary')))
    assert.equal(await p.evaluate(()=>window.selected()),second)
  }else{
    await focused(p,first)
    if(deliberate){
      await p.keyboard.press('Tab')
      await focused(p,second)
    }
  }
  assert.ok(original.equals(await slot(p)))
  const picked=deliberate||baseline?second:first
  const direct=open(original)
  for(const id of [99,...path,picked]){
    direct.frame(0)
    assert.ok(actionIds(direct).includes(id))
    direct.site_touch(direct.scene.value,id,direct.site_epoch.value)
  }
  await p.keyboard.press(deliberate?'Space':'Enter')
  await pageAt(p,direct.scene.value)
  const expected=Buffer.from(snapshot(direct))
  assert.ok((await slot(p)).equals(expected),'choice differs from '+picked)
  if(direct.scene.value===1)await p.keyboard.press('Escape')
  const saved=await slot(p)
  const elapsed=word(open(saved),0)-word(direct,0)
  assert.ok(elapsed>=0 && elapsed<100)
  for(let i=0;i<elapsed;i++)direct.update(0)
  assert.ok(Buffer.from(snapshot(direct)).equals(saved))
  assert.ok((await p.reload()).fromServiceWorker())
  await button(p,1).waitFor()
  assert.ok(saved.equals(await slot(p)))
  assert.ok(saved.equals(Buffer.from(snapshot(open(saved)))))
  console.log(baseline?'REPRODUCED':'PASS',s,first,picked,direct.funds(),'CR port',word(direct,44))
}
async function pages(p){
  let count=0
  for(const [path,s] of charter){
    // The survey globes keep their own arrow keys and pointer capture.
    if(s===17||s===23)continue
    for(const id of path)await button(p,id).tap()
    await pageAt(p,s)
    const before=await slot(p)
    const ids=await p.locator('#deck .choices button[data-action]').evaluateAll(list=>list.map(b=>Number(b.dataset.action)))
    for(const id of [...ids,100]){
      await p.keyboard.press('ArrowDown')
      await focused(p,id)
    }
    assert.ok(before.equals(await slot(p)),'navigation changed save on '+s)
    for(let i=0;i<path.length;i++)await p.keyboard.press('Escape')
    await pageAt(p,16)
    count++
  }
  assert.equal(count,charter.length-2)
  console.log('PASS',count,'list pages with the pinned return')
}
async function rejected(p){
  for(const id of [108,619,623])await button(p,id).tap()
  await pageAt(p,45)
  const before=await slot(p)
  assert.equal(open(before).funds(),2)
  // The first activation key after navigation must only give focus.
  await p.keyboard.press('Enter')
  await focused(p,840)
  assert.ok(before.equals(await slot(p)))
  for(let i=0;i<4;i++)await p.keyboard.press('Tab')
  await focused(p,844)
  const revision=await p.evaluate(()=>window.revision())
  await p.keyboard.press('Enter')
  // The unaffordable Kite leaves the same buttons on screen. Wait
  // for the next populated hit table, even though the page is unchanged.
  await p.waitForFunction(old=>window.revision()!=null && window.revision()!==old,revision)
  assert.ok(before.equals(await slot(p)))
  await focused(p,844)
  await p.keyboard.press('ArrowDown')
  await focused(p,100)
  await p.keyboard.press('Space')
  await pageAt(p,41)
  assert.ok(before.equals(await slot(p)))
  console.log('PASS rejected Kite keeps focus, Back leaves the career unchanged')
}
try{
  if(!baseline)await trial(568,320,rejected)
  if(mode!=='--rejection')for(const args of [[42,751,757],[43,780,781],[46,880,881]]){
    await trial(320,568,p=>choose(p,...args,false))
    if(!baseline)await trial(568,320,p=>choose(p,...args,true))
  }
  if(!mode)await trial(568,320,pages)
}finally{await browser.close()}
