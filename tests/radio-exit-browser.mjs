// Run mayday.mjs --fixtures. The original tap should do exactly one job,
// even if a flight control appears under the finger immediately afterwards.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const module=new WebAssembly.Module(readFileSync('build/game.wasm'))
function fixture(name){
  if(name.startsWith('berth-'))return readFileSync('build/'+name+'.sav')
  const g=new WebAssembly.Instance(module).exports
  const act=id=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  if(name==='mist'){
    continueSave(g,readFileSync('build/mayday.sav'))
    for(const id of [1139,1141,1142])act(id)
    for(let i=0;i<3600&&g.aid_stage()!==3;i++)g.update(0)
    assert.equal(g.aid_stage(),3)
  }else{
    g.boot(0)
    for(const id of [2,50,15,15])act(id)
  }
  return Buffer.from(snapshot(g))
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const failures=[]
async function trial(width,height,name,id,part,label){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const raw=fixture(name)
  const saved=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
  const read=()=>page.evaluate(()=>window.readFlight())
  const button=id=>page.locator('#deck button[data-action="'+id+'"]')
  const restart=async()=>{
    assert.ok((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
  }
  const balances=bytes=>{
    assert.equal(bytes.readUInt32LE(100),1500)
    assert.equal(bytes.readUInt32LE(140),raw.readUInt32LE(140)-1500)
    for(const offset of [44,48,144,2708])assert.equal(bytes.readUInt32LE(offset),raw.readUInt32LE(offset))
    for(const offset of [64,72,148,80,88,156])assert.equal(bytes.readDoubleLE(offset),raw.readDoubleLE(offset))
  }
  try{
    await page.addInitScript(seed=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',seed)
        sessionStorage.setItem('staged','1')
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports
        const v=new DataView(g.memory.buffer)
        window.readFlight=()=>({scene:g.scene.value,warp:g.warp.value,mode:v.getUint32(48,true),
          fuel:v.getUint32(100,true),funds:g.funds(),stage:g.aid_stage()})
        return result
      }
      window.presses=[]
      document.addEventListener('pointerdown',e=>{
        const b=e.target.closest('button')
        window.presses.push({time:e.timeStamp,label:b?.textContent.trim().toUpperCase(),
          id:b?.dataset.action,state:window.readFlight()})
      },true)
    },raw.toString('base64'))
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await restart()
    assert.deepEqual(await saved(),raw)
    await button(1).tap()
    await button(1139).tap()
    const control=button(id)
    await control.waitFor()
    const before=await read()
    const {x,y,width:w,height:h}=await control.boundingBox()
    assert.ok(w>=44&&h>=44&&y>=0&&y+h<=height+1)
    const point=[x+w*part,y+h/2]
    const tap=()=>page.touchscreen.tap(...point)
    await page.evaluate(()=>window.presses.length=0)
    await tap()
    await page.waitForTimeout(140)
    await tap()
    await page.waitForTimeout(140)
    await tap()
    await page.waitForTimeout(450)
    const presses=await page.evaluate(()=>window.presses)
    assert.equal(presses.length,3)
    assert.equal(presses[0].id,String(id))
    const gaps=presses.slice(1).map((p,i)=>p.time-presses[i].time)
    const after=await read()
    console.log(width,name,point,presses.map(p=>p.label),gaps,presses[2].state,after)
    assert.ok(gaps.every(ms=>ms>0&&ms<350),'outside repeat window')
    assert.equal(presses[1].label,label)
    for(const state of [presses[2].state,after]){
      assert.equal(state.scene,1,'unexpected screen after '+id)
      assert.equal(state.warp,1,'time accelerated after '+id)
      assert.equal(state.mode,0,'guidance started after '+id)
    }
    assert.equal(after.funds,before.funds)
    assert.equal(after.fuel,id===1145?1500:before.fuel)
    if(id===1142)assert.ok([1,2,3].includes(after.stage))
    else assert.equal(after.stage,0)
    assert.equal(presses[2].label,label)
    if(id===1145)balances(await saved())
    await tap()
    if(label==='AUTOPILOT')await page.waitForFunction(()=>window.readFlight().mode===2)
    else if(id===1143)await page.waitForFunction(()=>window.readFlight().warp===2)
    else await page.waitForFunction(s=>window.readFlight().scene===s,label==='MAP'?8:14)
    if(id===1145){
      await restart()
      balances(await saved())
      await button(1).tap()
      await button(1139).tap()
      // Taking the ration closes the receipt. A new call is available.
      await button(1141).waitFor()
      assert.equal(await button(1143).count(),0)
      assert.equal(await button(1145).count(),0)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline',width,name,id,'then deliberate '+label)
  }finally{await page.close()}
}
try{
  for(const entry of [
    [320,568,'first',1140,.25,'AUTOPILOT'],
    [390,844,'first',1142,.25,'MAP'],
    [320,568,'mist',1143,.78,'TIME ×1'],
    [390,844,'berth-1800',1143,.78,'TIME ×1'],
    [320,568,'berth-1800',1145,.25,'MAP'],
    [390,844,'berth-3900',1145,.25,'MAP'],
    [568,320,'berth-3900',1145,.88,'LOG'],
    [844,390,'berth-1800',1145,.88,'LOG']
  ]){
    try{await trial(...entry)}catch(e){failures.push([entry,e.message.slice(0,200)])}
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
