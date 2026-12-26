// Pair a hardware keyboard with the touch deck. The highlighted decision
// must match the button that will actually receive Enter or Space.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]

function checkpoints(pilot){
  const g=new WebAssembly.Instance(code).exports
  const data=new DataView(g.memory.buffer)
  const word=p=>data.getUint32(p,true)
  const tap=id=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  g.boot(0)
  for(const id of [2,50+pilot,15,15,16])tap(id)
  for(let n=0;n<1801;n++)g.update(0)
  assert.deepEqual([word(116),word(48)],[1,2])
  const signal=snapshot(g)
  for(let n=0;n<4200 && word(44)!==2;n++)g.update(0)
  assert.equal(word(44),2)
  tap(15)
  for(let n=0;n<180;n++)g.update(0)
  assert.equal(word(60),5)
  return {signal,freight:snapshot(g)}
}
const saves=[checkpoints(0),checkpoints(1)]
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function trial(width,height,pilot,kind,key){
  const seed=Buffer.from(saves[pilot][kind==='freight'?'freight':'signal']).toString('base64')
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(4500)
  page.on('pageerror',e=>errors.push(e.message))
  const button=n=>page.locator('#deck button[data-action="'+n+'"]')
  const tap=async n=>button(n).tap()
  const press=async code=>page.keyboard.press(code)
  const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const read=()=>page.evaluate(()=>window.current())
  const focused=async n=>{
    const b=button(n)
    assert.ok(await b.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return el.matches('.primary:focus-visible') && getComputedStyle(el).outlineStyle!=='none' &&
        r.top>=0 && r.bottom<=innerHeight && r.height>=44 &&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }),'no visible focus on '+n)
    if(kind==='freight')
      assert.equal(await page.evaluate(()=>window.journalSelection()),n,'canvas and button disagree')
  }
  const offline=async raw=>{
    assert.ok((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await saved(),raw)
  }
  try{
    await page.addInitScript(seed=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',seed)
        sessionStorage.setItem('staged','yes')
      }
      const instantiate=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await instantiate(...args)
        const g=result.instance.exports,d=new DataView(g.memory.buffer)
        const word=p=>d.getUint32(p,true)
        window.journalSelection=()=>word(10016+20*g.actionFocus.value)
        window.current=()=>({scene:g.scene.value,pulse:word(116),time:word(0),port:word(44),
          mode:word(48),cargo:word(2664),paid:word(2700),funds:g.funds(),fuel:word(100),
          motion:[64,72,148,80,88,156].map(p=>d.getFloat64(p,true)),yaw:word(96)})
        return result
      }
      window.activated=[]
      document.addEventListener('click',e=>{
        if(e.detail===0)window.activated.push(e.target.closest('button')?.dataset.action)
      },true)
    },seed)
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await offline(seed)
    await tap(1)
    if(kind==='freight'){
      await tap(15)
      await tap(53)
      await button(84).waitFor()
      const berth=await read(),slot=await saved()
      assert.deepEqual([berth.port,berth.cargo,berth.paid],[2,0,0])
      await press(pilot?'ArrowDown':'Tab')
      await focused(64)
      await press('Enter')
      await button(53).waitFor()
      assert.deepEqual(await read(),berth)
      assert.equal(await saved(),slot)
      await tap(53)
      await button(84).waitFor()
      // A held activation may only restore focus on a new sheet.
      await page.keyboard.down(key)
      await page.keyboard.down(key)
      await page.keyboard.up(key)
      await focused(64)
      await press('ArrowDown')
      await focused(84)
      assert.deepEqual(await read(),berth)
      await press(key)
      await button(16).waitFor()
      const ship=await read()
      assert.deepEqual([ship.port,ship.cargo,ship.mode,ship.paid],[3,1,0,0])
      for(const field of ['funds','fuel','motion','yaw'])assert.deepEqual(ship[field],berth[field])
      assert.deepEqual(await page.evaluate(()=>window.activated),['64','84'])
    }else{
      await tap(21)
      await button(22).waitFor()
      if(kind==='defer'){
        await button(22).focus()
        await press('Tab')
        await focused(25)
        await press(key)
        await button(21).waitFor()
        assert.deepEqual(await page.evaluate(()=>window.activated),['25'])
      }else{
        await tap(22)
        await button(24).waitFor()
        const scan=await read()
        assert.equal(scan.pulse,3)
        await press('Tab')
        await focused(1)
        await press('Tab')
        await focused(24)
        await press('Shift+Tab')
        await focused(1)
        assert.deepEqual(await read(),scan)
        if(kind==='share'){
          await press('ArrowRight')
          await focused(24)
          await press(key)
          await button(24).waitFor({state:'hidden'})
          assert.equal((await read()).pulse,4)
          await tap(1)
          assert.deepEqual(await page.evaluate(()=>window.activated),['24'])
        }else if(kind==='rotate'){
          await press('Tab')
          await focused(24)
          await page.keyboard.down('Space')
          await page.setViewportSize({width:height,height:width})
          await page.waitForFunction(()=>document.activeElement===document.body)
          await page.keyboard.up('Space')
          await press('Enter')
          await focused(1)
          assert.deepEqual(await read(),scan)
          assert.deepEqual(await page.evaluate(()=>window.activated),[])
          await press(key)
        }else await press(key)
      }
      await page.getByRole('button',{name:/^pause$/i}).tap()
      await button(8).waitFor()
      const raw=await saved()
      const expected=kind==='share'?4:kind==='defer'?1:3
      const cold=new WebAssembly.Instance(code).exports
      continueSave(cold,Buffer.from(raw,'base64'))
      assert.equal(new DataView(cold.memory.buffer).getUint32(116,true),expected)
      await offline(raw)
      await tap(1)
      await button(16).waitFor()
      const restored=await read()
      assert.deepEqual([restored.pulse,restored.mode],[expected,2])
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline touch keyboard',width,height,pilot,kind,key)
  }finally{await page.close()}
}
const failures=[]
try{
  for(const [w,h,p,key] of [[568,320,0,'Enter'],[320,568,1,'Space'],[390,844,0,'Space'],[844,390,1,'Enter']]){
    for(const kind of ['freight','private','share','defer','rotate']){
      try{await trial(w,h,p,kind,key)}catch(e){failures.push([w,kind,e.message.slice(0,200)])}
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
