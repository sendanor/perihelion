// Start from the old Kestrel approach. A contact either projects a
// second impact or clears the previous one. Read the first presented
// frame, before the next 32 ms instrument refresh can mask stale advice.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=file(process.env.GAME_WASM||'build/game.wasm')
const code=new WebAssembly.Module(bytes)
function checkpoint(start){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,file('tests/fixtures/kestrel-rejoin-'+start+'.sav'))
  const angled=start===12814
  for(let i=0;i<(angled?127:13);i++)g.update(angled&&i<60?16:0)
  const before=Buffer.from(snapshot(g))
  const cold=new WebAssembly.Instance(code).exports
  continueSave(cold,before)
  cold.frame(0)
  assert.equal(cold.alarm_time.value,1)
  cold.update(0)
  cold.frame(17)
  assert.equal(cold.alarm_time.value,angled?44:-1)
  const t=new DataView(cold.memory.buffer).getUint32(0,true)
  assert.equal(t,angled?12942:13041)
  return {before,t,after:Buffer.from(snapshot(cold)),angled}
}
const cases=[12814,13027].map(checkpoint)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
const errors=[],stale=[]
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(5000)
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(url)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.addInitScript(()=>{
    const seed=sessionStorage.getItem('alarm-seed')
    if(seed){
      sessionStorage.removeItem('alarm-seed')
      localStorage.setItem('sunwake.flight',seed)
    }
    const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance)
    let draw,clock
    // Keep browser events and the service worker real. Drive only the
    // game's animation callback and its local presentation sampling time.
    window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
    performance.now=()=>clock??now()
    window.presentAt=t=>{
      clock=1000+t
      try{
        const fn=draw
        draw=null
        fn(clock)
      }finally{clock=undefined}
      return {
        label:document.querySelector('.readings div:nth-child(3)')?.innerText.replace(/\s+/g,' '),
        instruments:[...document.querySelectorAll('.readings div,.instruments')].map(n=>n.innerText),
        strip:document.querySelector('#patrol')?.innerText.replace(/\s+/g,' '),
        slot:localStorage.getItem('sunwake.flight')
      }
    }
    window.framePending=()=>!!draw
  })
  await page.context().setOffline(true)
  async function load(data){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.framePending())
    const title=await page.evaluate(()=>window.presentAt(0))
    assert.equal(title.slot,data.toString('base64'))
    assert.ok(await page.evaluate(name=>!navigator.onLine&&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,'game.'+sha(bytes).slice(0,16)+'.wasm'))
    await page.locator('#deck [data-action="1"]').tap()
    return page.evaluate(()=>window.presentAt(0))
  }
  for(const [width,height] of [[390,844],[568,320]]){
    await page.setViewportSize({width,height})
    for(const {before,t,after,angled} of cases){
      for(const dt of [17,32]){
        await page.evaluate(v=>sessionStorage.setItem('alarm-seed',v),before.toString('base64'))
        const first=await load(before)
        assert.match(first.label,/impact\s*0\.1s/i)
        const hit=await page.evaluate(dt=>window.presentAt(dt),dt)
        console.log(width,t,dt,hit.label,hit.strip,sha(after).slice(0,12))
        assert.ok(hit.slot===after.toString('base64'),'impact checkpoint bytes')
        const restored=await load(after)
        if(angled){
          assert.match(restored.label,/impact\s*4\.4s/i)
          assert.match(restored.strip,/KESTREL MILL.*BELOW.*BRAKE \/ TURN\+THRUST/i)
        }else {
          assert.doesNotMatch(restored.label,/impact/i)
          assert.doesNotMatch(restored.strip,/BRAKE \/ TURN\+THRUST/i)
        }
        if(hit.label!==restored.label || JSON.stringify(hit.instruments)!==JSON.stringify(restored.instruments) ||
          (angled ? hit.strip!==restored.strip : /BRAKE \/ TURN\+THRUST/i.test(hit.strip)))
          stale.push([width,t,dt,hit.label,restored.label,hit.instruments,restored.instruments])
      }
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(stale,[],'impact must update with the first presented frame')
  console.log('PASS 8 contact frames, second prediction or clearance, exact checkpoint and offline reload')
}finally{await browser.close()}
