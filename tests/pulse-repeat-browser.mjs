// Repeating Pulse is optional. Only a deliberate follow-up may change a
// survey choice or take over from a guided first flight.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const word=(g,address)=>new DataView(g.memory.buffer).getUint32(address,true)
function action(g,n){
  g.frame(0)
  assert.ok(actionIds(g).includes(n),String(n))
  g.touch_action(g.scene.value,n)
}
function signal(pilot){
  const g=new WebAssembly.Instance(code).exports
  g.boot(0)
  for(const id of [2,50+pilot,15,15,16])action(g,id)
  for(let n=0;n<1801;n++)g.update(0)
  assert.deepEqual([word(g,48),word(g,116)],[2,1])
  return Buffer.from(snapshot(g))
}
const seeds=[signal(0),signal(1)]
function replay(raw,tick,ids,finish){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,raw)
  const start=word(g,0)
  assert.ok(tick>=start&&finish>=tick&&finish<3000)
  for(let t=start;t<tick;t++)g.update(0)
  for(const id of ids)action(g,id)
  for(let t=tick;t<finish;t++)g.update(0)
  return Buffer.from(snapshot(g))
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function trial(width,height,pilot,ids,part,cover,row=0.5){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  const raw=seeds[pilot]
  const button=n=>page.locator('#deck button[data-action="'+n+'"]')
  const saved=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  try{
    await page.addInitScript(seed=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',seed)
        sessionStorage.setItem('staged','yes')
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports
        const data=new DataView(g.memory.buffer)
        const at=i=>data.getUint32(i,true)
        window.current=()=>({scene:g.scene.value,time:at(0),mode:at(48),roll:at(168),pulse:at(116),warp:g.warp.value})
        return result
      }
      window.presses=[]
      document.addEventListener('pointerdown',e=>{
        const target=e.target.closest('button')
        window.presses.push({time:e.timeStamp,target:target?.dataset.action||target?.innerText.toUpperCase(),before:window.current()})
      },true)
    },raw.toString('base64'))
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.deepEqual(await saved(),raw)
    await button(1).tap()
    for(const n of ids.slice(0,-1)){
      await button(n).tap()
      // Both the private and the shared log have a return button. Wait
      // for Share to retire before reading the new Return rectangle.
      if(n===24)await button(n).waitFor({state:'hidden'})
    }
    const control=button(ids.at(-1))
    await control.waitFor()
    const box=await control.boundingBox()
    const point=[box.x+box.width*part,box.y+box.height*row]
    await page.evaluate(()=>window.presses.length=0)
    const tap=()=>page.touchscreen.tap(...point)
    await tap()
    await page.waitForTimeout(140)
    await tap()
    await page.waitForTimeout(140)
    await tap()
    await page.waitForTimeout(420)
    const {events,state}=await page.evaluate(()=>({events:window.presses,state:window.current()}))
    const gaps=events.slice(1).map((e,i)=>e.time-events[i].time)
    console.log(width,ids,point,events.map(e=>e.target),gaps,state)
    assert.equal(events.length,3)
    assert.ok(gaps.every(ms=>ms>0&&ms<350),'outside repeat window')
    assert.equal(events[0].target,String(ids.at(-1)))
    assert.equal(events[1].target,cover)
    const sharing=ids.at(-1)===24
    const pulse=ids.includes(24)?4:ids.includes(22)?3:ids.includes(23)?2:1
    for(const observed of [events[2].before,state]){
      assert.equal(observed.scene,sharing?7:1,'repeated a signal action')
      assert.equal(observed.mode,2,'repeat disengaged guidance')
      assert.equal(observed.roll,0)
      assert.equal(observed.warp,1)
      assert.equal(observed.pulse,pulse)
    }
    const tick=events[0].before.time
    if(sharing){
      // A fresh press on Return is valid. Only an explicit Share can
      // have made the record public. The clock stops at this choice.
      assert.equal(state.time,tick)
      await tap()
      await page.waitForFunction(()=>window.current().scene===1)
    }
    await page.getByRole('button',{name:/^pause$/i}).tap()
    await button(8).waitFor()
    const bytes=await saved()
    const end=bytes.readUInt32LE(0)
    assert.ok(end>tick)
    const expected=replay(raw,tick,sharing?[...ids,1]:ids,end)
    assert.ok(bytes.equals(expected),'flight departed from single-press replay')
    const restored=new WebAssembly.Instance(code).exports
    continueSave(restored,bytes)
    for(let n=end;n<5000&&word(restored,44)===1;n++)restored.update(0)
    assert.deepEqual([word(restored,44),word(restored,52),word(restored,116)],[2,5,pulse])
    if(!sharing){
      await button(1).tap()
      await page.waitForTimeout(450)
      await tap()
      await page.waitForFunction(()=>window.current().mode===0)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline signal',width,ids,cover,'one choice through docking, deliberate follow-up')
  }finally{await page.close()}
}
const failures=[]
try{
  for(const entry of [
    [568,320,0,[21,25],.5,'ROLL ↷'],
    [568,320,1,[21,25],.85,'BRAKE'],
    [320,568,0,[21,25],.85,'THRUST'],
    [320,568,1,[21,23],.5,'ROLL ↷'],
    [390,844,0,[21,23],.5,'↶ ROLL',.8],
    [844,390,1,[21,25],.95,'ROLL ↷',.75],
    [320,568,0,[21,22,1],.5,'ROLL ↷',.8],
    [320,568,1,[21,22,24,1],.85,'BRAKE'],
    [320,568,1,[21,22,24],.5,'1',.2]
  ]){
    try{await trial(...entry)}catch(e){failures.push([entry,e.message.slice(0,160)])}
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
