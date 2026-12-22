// Generate base-snow.sav with tests/base.mjs --fixtures, then serve dist.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(12000)
  await page.addInitScript(()=>{
    const instantiate=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance?.exports
      if(g?.lens_scale){
        window.observe=()=>({scene:g.scene.value,actions:g.actionCount.value,bytes:g.memory.buffer.byteLength,
          depth:new Float32Array(g.memory.buffer,2097152+(180*640+320)*4,1)[0]})
      }
      return result
    }
  })
  // A new Wasm instance has scene 0 even before boot, image decoding
  // and keyboard binding. Wait for the first real button layout.
  const waitScene=async scene=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await page.waitForFunction(s=>{
      const state=window.observe?.()
      return state?.scene===s && state.actions>0
    },scene)
  }
  const sample=async()=>{
    await page.waitForTimeout(250)
    return page.evaluate(()=>window.observe().depth)
  }
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await waitScene(0)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),readFileSync('build/base-snow.sav','base64'))
  await page.reload()
  await waitScene(0)
  await page.keyboard.press('Enter')
  await waitScene(53)
  await page.mouse.click(800,660)
  await waitScene(54)
  for(const [key,dx] of [['s',6],['w',-6],['s',-6],['w',6]]){
    await page.mouse.move(640,360)
    await page.mouse.down()
    const before=await sample()
    await page.keyboard.down(key)
    await page.waitForTimeout(500)
    await page.keyboard.up(key)
    const zoom=await sample()
    assert.ok(key==='s'?zoom<before:zoom>before,'keyboard zoom '+key)
    await page.mouse.move(640+dx,360)
    await page.mouse.up()
    const after=await sample()
    assert.ok(Math.abs(after-zoom)<zoom*.03,'horizontal motion reset zoom '+[key,zoom,after])
  }
  if(process.argv.includes('--timing')){
    await page.keyboard.down('d')
    const report=await page.evaluate(async()=>{
      const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const warm=await raf()
      while((await raf())-warm<2000){}
      const start=await raf(),intervals=[]
      let then=start,peak=0
      while(then-start<5000){
        const now=await raf()
        intervals.push(now-then)
        peak=Math.max(peak,window.observe().bytes)
        then=now
      }
      intervals.sort((a,b)=>a-b)
      return [intervals.length,intervals[Math.ceil(intervals.length*.95)-1].toFixed(2),peak]
    })
    await page.keyboard.up('d')
    console.log('Offline inspection callbacks, p95 ms, peak Wasm bytes',...report)
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline mouse orbit keeps W/S zoom in both directions')
}finally{await browser.close()}
