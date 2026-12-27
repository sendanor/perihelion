// Pair a hardware keyboard with the touch layout. Hidden WATT menu items
// must not open Restart, toggle a setting or request a return to launch.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]

function flying(pilot){
  const g=new WebAssembly.Instance(code).exports
  g.boot(0)
  for(const id of [2,50+pilot,15,15,16]){
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  for(let tick=0;tick<1801;tick++)g.update(0)
  return Buffer.from(snapshot(g)).toString('base64')
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function trial(width,height,pilot,kind){
  const raw=flying(pilot)
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(4500)
  page.on('pageerror',e=>errors.push(e.message))
  const button=n=>page.locator('#deck button[data-action="'+n+'"]')
  const tap=id=>button(id).tap()
  const key=k=>page.keyboard.press(k)
  const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const wait=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const visible=async n=>assert.ok(await button(n).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.matches(':focus-visible.primary') && getComputedStyle(el).outlineStyle!=='none' &&
      r.top>=0 && r.bottom<=innerHeight && r.height>=44 &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'missing visible focus on '+n)
  const pause=async()=>{
    await page.getByRole('button',{name:/^pause$/i}).tap()
    await wait(2)
  }
  const stats=async()=>{
    const g=new WebAssembly.Instance(code).exports
    continueSave(g,Buffer.from(await saved(),'base64'))
    const data=new DataView(g.memory.buffer)
    const word=p=>data.getUint32(p,true)
    return {x:data.getFloat64(64,true),port:word(44),mode:word(48),cargo:word(52),
      fuel:word(100),tows:word(2708)}
  }
  try{
    await page.addInitScript(raw=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('staged','yes')
      }
    },raw)
    await page.goto(url)
    await button(1).waitFor()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await saved(),raw)
    if(kind==='title'){
      await key('Tab')
      await visible(1)
      await key('Enter')
      await wait(1)
      await pause()
      const checkpoint=await saved()
      for(const id of [1,3,4,8,9]){
        await key('Tab')
        await visible(id)
      }
      await key('Shift+Tab')
      await visible(8)
      const [copy]=await Promise.all([page.waitForEvent('download'),key('Space')])
      assert.equal(readFileSync(await copy.path(),'base64'),checkpoint)
      await key('ArrowRight')
      await visible(9)
      await key('Tab')
      await visible(2)
      await key('Enter')
      await wait(6)
      await tap(6)
      await wait(2)
      assert.equal(await saved(),checkpoint)
    }else if(kind==='settings'){
      await tap(4)
      await wait(4)
      const prefs=()=>page.evaluate(()=>localStorage.getItem('sunwake.preferences.v1'))
      assert.equal(await prefs(),null)
      await key('Tab')
      await visible(10)
      await key('Tab')
      await visible(12)
      await key('Space')
      await page.waitForFunction(()=>document.querySelector('[data-action="12"]')?.textContent.includes('OFF'))
      await visible(12)
      assert.equal(await prefs(),'2')
      await key('Enter')
      await page.waitForFunction(()=>document.querySelector('[data-action="12"]')?.textContent.includes('ON'))
      assert.equal(await prefs(),'6')
      await key('Escape')
      await wait(0)
      await tap(3)
      await wait(3)
      await key('Tab')
      await visible(6)
      await key('Enter')
      await wait(0)
      assert.equal(await saved(),raw)
    }else{
      await tap(1)
      await wait(1)
      await pause()
      const before=await stats()
      assert.deepEqual([before.port,before.mode,before.tows,before.cargo],[1,2,0,5])
      await tap(82)
      await wait(15)
      await key('Tab')
      await key('Enter')
      await wait(1)
      await pause()
      const after=await stats()
      assert.ok(after.x>=before.x && after.x<5600,'unrequested return to launch')
      assert.deepEqual([after.port,after.mode,after.tows,after.cargo],[1,2,0,5])
      await tap(82)
      await wait(15)
      await key('Shift+Tab')
      await visible(83)
      await key('Space')
      await wait(1)
      await pause()
      const savedAfterTow=await saved()
      const tow=await stats()
      assert.deepEqual(tow,{x:0,port:1,mode:0,cargo:5,fuel:10000,tows:1})
      assert.ok((await page.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.equal(await saved(),savedAfterTow)
      assert.deepEqual(await stats(),tow)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline touch keyboard',width,height,pilot,kind)
  }finally{await page.close()}
}

const failures=[]
try{
  for(const [w,h,pilot] of [[568,320,0],[320,568,1],[390,844,0],[844,390,1]]){
    for(const kind of ['title','settings','rescue']){
      try{await trial(w,h,pilot,kind)}catch(e){failures.push([w,kind,e.stack.slice(0,320)])}
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
