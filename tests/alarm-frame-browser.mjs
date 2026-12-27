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
const errors=[],stale=[],clipped=[]
let frames=0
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
    // Mute the WATT mixer as well as the Chrome output device.
    localStorage.setItem('sunwake.preferences.v1','4')
    const raf=requestAnimationFrame.bind(window),now=performance.now.bind(performance)
    const instantiate=WebAssembly.instantiate.bind(WebAssembly)
    let draw,clock,game
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      if(result.instance?.exports.alarm_time)game=result.instance.exports
      return result
    }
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
      // A valid centre hit need not imply that the bottom line fits.
      const clipped=[]
      for(const field of document.querySelectorAll('.readings div:nth-child(3),#patrol,.notice button')){
        const box=field.getBoundingClientRect()
        if(!box.width)continue
        const range=document.createRange()
        range.selectNodeContents(field)
        const outside=[...range.getClientRects()].some(r=>r.width && r.height &&
          (r.x<box.x-1 || r.y<box.y-1 || r.right>box.right+1 || r.bottom>box.bottom+1))
        if(outside || box.x<-.5 || box.y<-.5 || box.right>innerWidth+.5 || box.bottom>innerHeight+.5 ||
            field.scrollWidth>field.clientWidth+1 || field.scrollHeight>field.clientHeight+1)
          clipped.push([field.innerText,box.toJSON()])
      }
      return {
        clipped,volume:game.volume(),alarm:game.alarm_time.value,
        scenic:document.querySelector('#shell').classList.contains('scenic'),
        stick:!!document.querySelector('.helm .pad')?.getClientRects().length,
        label:document.querySelector('.readings div:nth-child(3)')?.innerText.replace(/\s+/g,' '),
        instruments:[...document.querySelectorAll('.readings div,.instruments')].map(n=>n.innerText),
        strip:document.querySelector('#patrol')?.innerText.replace(/\s+/g,' '),
        slot:localStorage.getItem('sunwake.flight')
      }
    }
    window.framePending=()=>!!draw
  })
  await page.context().setOffline(true)
  async function load(data,reduced){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.framePending())
    const title=await page.evaluate(()=>window.presentAt(0))
    assert.equal(title.slot,data.toString('base64'))
    assert.ok(await page.evaluate(name=>!navigator.onLine&&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,'game.'+sha(bytes).slice(0,16)+'.wasm'))
    await page.locator('#deck [data-action="1"]').tap()
    const flight=await page.evaluate(()=>window.presentAt(0))
    assert.equal(flight.volume,0)
    if(!reduced)return flight
    await page.locator('.focus-view').tap()
    return page.evaluate(()=>window.presentAt(0))
  }
  for(const [width,height] of [[390,844],[568,320],[320,568],[844,390]]){
    await page.setViewportSize({width,height})
    for(const reduced of [false,true])for(const {before,t,after,angled} of cases){
      const mode=reduced?'view':'controls'
      for(const dt of [17,32]){
        await page.evaluate(v=>sessionStorage.setItem('alarm-seed',v),before.toString('base64'))
        const first=await load(before,reduced)
        assert.match(first.label,/impact\s*0\.1s/i)
        const hit=await page.evaluate(dt=>window.presentAt(dt),dt)
        console.log(width,height,mode,t,dt,hit.label,hit.strip,sha(after).slice(0,12))
        assert.ok(hit.slot===after.toString('base64'),'impact checkpoint bytes')
        assert.deepEqual([first.alarm,hit.alarm,hit.volume],[1,angled?44:-1,0])
        if(dt===17)await page.screenshot({path:'build/alarm-frame-'+width+'-'+t+'-'+mode+'.png'})
        const restored=await load(after,reduced)
        for(const [i,state] of [first,hit,restored].entries()){
          assert.deepEqual([state.scenic,state.stick],[reduced,!reduced])
          if(state.clipped.length)clipped.push([width,mode,t,dt,i,state.clipped])
        }
        frames++
        if(angled){
          assert.match(restored.label,/impact\s*4\.4s/i)
          assert.match(restored.strip,/KESTREL MILL.*BELOW.*BRAKE \/ TURN\+THRUST/i)
        }else {
          assert.doesNotMatch(restored.label,/impact/i)
          assert.doesNotMatch(restored.strip,/BRAKE \/ TURN\+THRUST/i)
        }
        if(hit.label!==restored.label || JSON.stringify(hit.instruments)!==JSON.stringify(restored.instruments) ||
          (angled ? hit.strip!==restored.strip : /BRAKE \/ TURN\+THRUST/i.test(hit.strip)))
          stale.push([width,mode,t,dt,hit.label,restored.label,hit.instruments,restored.instruments])
      }
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(stale,[],'impact must update with the first presented frame')
  assert.deepEqual(clipped,[],'keep the full warning visible beside the radio')
  assert.equal(frames,32)
  console.log('PASS 32 muted contact frames, 4 phone sizes, Controls and View, exact checkpoint and offline reload')
}finally{await browser.close()}
