// Run tests/charter-arrival.mjs --fixtures first. Compare the first manual
// write with a genuine assisted arrival. Freeze only the game's rAF clock.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm='game.'+sha(file('build/game.wasm')).slice(0,16)+'.wasm'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  console.log('Chrome',browser.version(),wasm)
  await page.goto(url)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.addInitScript(()=>{
    const input=sessionStorage.getItem('arrival-seed')
    if(input){
      sessionStorage.removeItem('arrival-seed')
      localStorage.setItem('sunwake.flight',input)
    }
    const raf=requestAnimationFrame.bind(window)
    let draw
    window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
    window.hasFrame=()=>!!draw
    window.paint=()=>{
      const next=draw
      draw=null
      next(1000)
    }
  })
  const slot=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  await page.context().setOffline(true)
  async function resume(bytes){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasFrame())
    await page.evaluate(()=>window.paint())
    assert(await page.evaluate(name=>!navigator.onLine&&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    assert.ok(await slot()===bytes,'unexpected stored input')
    await page.locator('#deck [data-action="1"]').tap()
    await page.evaluate(()=>window.paint())
    assert.ok(await slot()===bytes,'resume changed input')
  }
  for(const [width,height,port,touch] of [[320,568,0,true],[568,320,2,true],[390,844,2,false],[844,390,0,false]]){
    await page.setViewportSize({width,height})
    const before=file('build/charter-ready-'+port+'.sav').toString('base64')
    const after=file('build/charter-arrival-'+port+'.sav')
    await page.evaluate(v=>sessionStorage.setItem('arrival-seed',v),before)
    await resume(before)
    if(touch)await page.getByRole('button',{name:'Dock',exact:true}).tap()
    else await page.keyboard.press('Enter')
    assert.ok(await slot()===after.toString('base64'),'immediate capture bytes')
    await resume(after.toString('base64'))
    assert.deepEqual(errors,[])
    console.log('PASS',width,height,touch?'touch':'keyboard',port,sha(after))
  }
}finally{await browser.close()}
