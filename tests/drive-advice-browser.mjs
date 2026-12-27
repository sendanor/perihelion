// Run drive-advice.mjs --fixtures, then serve the matching dist.
// The synthetic fuel controls also need intercept.mjs and pell-lock.mjs --fixtures.
// Freeze only the game timestamp. Touch, redraw, storage and offline
// reload follow the actual host, including one ordinary reload per dock.
import {emptyTankSave} from './empty-tank.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync as file} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const wasm=file(process.env.GAME_WASM||'build/game.wasm')
const sha=createHash('sha256').update(wasm).digest('hex')
const code=new WebAssembly.Module(wasm)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const cases=[
  ['still',/DRIVE OFF.*STEERING ONLY/],
  ['impact',/WISP.*AHEAD.*DRIVE OFF/],
  ['angle',/ALIGN WITH PORT/],
  ['edge',/TOO FAST.*2 M\/S/],
  ['ready',/Aligned.*Tap Dock/i],
  ['police',/POLICE .*STAY BEYOND 160 M .*DRIVE OFF/],
  ['navy',/NAVY .*STAY BEYOND 240 M .*DRIVE OFF/]
]
// Move remaining fuel into the spent counter only in this test instance.
// Load the resulting normal save into Chrome without editing browser memory.
function emptyTank(name){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,file(name==='pell'?'build/pell-start.sav':'build/dispatch-'+name+'.sav'))
  return emptyTankSave(g)
}
try{
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const slot=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    async function offline(bytes){
      const response=await page.reload()
      assert.ok(response.fromServiceWorker())
      await button(1).waitFor()
      assert.ok(await page.evaluate(path=>!navigator.onLine &&
        performance.getEntriesByName(new URL(path,location.href).href).length>0,
        'game.'+sha.slice(0,16)+'.wasm'))
      assert.deepEqual(await slot(),bytes)
    }
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(()=>{
      const seed=sessionStorage.getItem('drive-test')
      if(seed){
        sessionStorage.removeItem('drive-test')
        localStorage.setItem('sunwake.flight',seed)
      }
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=cb=>cb.name==='draw'?raf(()=>cb(0)):raf(cb)
    })
    await page.context().setOffline(true)
    for(const [name,expected] of cases){
      const patrol=name==='police'||name==='navy'
      const b=patrol?emptyTank(name):file('build/drive-'+name+'.sav')
      const g=new WebAssembly.Instance(code).exports
      continueSave(g,b)
      g.frame(0)
      await page.evaluate(value=>sessionStorage.setItem('drive-test',value),b.toString('base64'))
      await offline(b)
      await button(1).tap()
      const strip=page.locator('#patrol')
      await strip.waitFor()
      const message=(await strip.innerText()).replace(/\s+/g,' ')
      console.log(width,name,message)
      assert.match(message,expected)
      assert.doesNotMatch(message,/THRUST|BRAKE|AUTOPILOT|PRESS ENTER/i)
      if(!patrol){
        assert.equal(await button(15).getAttribute('aria-pressed'),String(name==='ready'))
        for(const id of [16,17])assert.ok(await button(id).isDisabled())
        for(const control of ['.thrust','.brake'])assert.ok(await page.locator('#deck '+control).isDisabled())
        assert.match(await page.locator('.life-support .air').textContent(),/Air 0s/)
      }
      if(name==='impact')assert.match(await page.locator('.readings').innerText(),/Impact\s*10\.0s/i)
      assert.ok(await strip.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
          el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
      }),'clipped '+width+' '+name)
      if(process.argv.includes('--capture'))await page.screenshot({path:'build/drive-'+width+'-'+name+'.png'})
      assert.deepEqual(await slot(),b)
      if(['ready','edge','angle'].includes(name)){
        g.key(1)
        const result=Buffer.from(snapshot(g))
        assert.equal(result.equals(b),name!=='ready')
        await button(15).tap()
        if(name==='ready')await page.waitForFunction(old=>localStorage.getItem('sunwake.flight')!==old,b.toString('base64'))
        assert.deepEqual(await slot(),result)
        await offline(result)
      }
    }
    const dry=emptyTank('pell')
    await page.evaluate(value=>sessionStorage.setItem('drive-test',value),dry.toString('base64'))
    await offline(dry)
    await button(1).tap()
    await button(1190).tap()
    await button(1191).waitFor()
    const chart=await page.locator('#deck').innerText()
    assert.match(chart,/Track only/i)
    assert.doesNotMatch(chart,/Use Match|Autopilot follows/i)
    await button(1191).tap()
    await page.locator('#patrol').filter({hasText:/Track only/i}).waitFor()
    assert.doesNotMatch(await page.locator('#deck').innerText(),/Use Match/i)
    assert.deepEqual(errors,[])
    await page.context().close()
    console.log('PASS offline advice, controls and docking',width,height)
  }
}finally{await browser.close()}
