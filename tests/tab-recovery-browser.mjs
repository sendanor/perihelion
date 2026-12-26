// Two real offline tabs share one flight. Seed only the first document.
// The second tab earns its checkpoint through the ordinary site controls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const wasm=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const missed=process.argv.includes('--missed')
const cases=[
  {name:'land-crystal',scene:51,change:971,pause:939,before:0,after:1},
  {name:'crane-0-1',scene:63,change:1231,pause:1112,before:12,after:9}
]
const slot=page=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
const current=page=>page.evaluate(()=>window.readPilot())
const at=(page,s)=>page.waitForFunction(s=>window.readPilot().scene===s,s)
const alert=page=>page.locator('#save-alert')

function readFile(data,s){
  const g=new WebAssembly.Instance(wasm).exports
  const bytes=Buffer.from(data,'base64')
  continueSave(g,bytes)
  assert.equal(g.scene.value,s)
  assert.deepEqual(Buffer.from(snapshot(g)),bytes)
  return s===51?new Uint8Array(g.memory.buffer)[7102560+362]:g.ore()
}

async function trial({name,scene,change,pause,before,after},mode,width){
  const phone=width<1000
  const height=width===568?320:width===320?568:720
  const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone})
  const errors=[]
  ctx.setDefaultTimeout(6000)
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
  const seed=readFileSync('build/'+name+'.sav').toString('base64')
  assert.equal(readFile(seed,scene),before)
  await ctx.addInitScript(missed=>{
    window.changes=0
    // Keep an independent observation even when testing a tab whose
    // handlers do not get to run before the first Continue input.
    addEventListener('storage',e=>{
      if(e.key!=='sunwake.flight')return
      window.changes++
      if(missed)e.stopImmediatePropagation()
    })
    if(missed)addEventListener('focus',e=>e.stopImmediatePropagation())
    const instantiate=WebAssembly.instantiate.bind(WebAssembly)
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance.exports
      const bytes=new Uint8Array(g.memory.buffer)
      const view=new DataView(g.memory.buffer)
      window.readPilot=()=>({scene:g.scene.value,core:bytes[7102560+362],ore:g.ore()})
      window.point=id=>{
        const box=document.querySelector('canvas').getBoundingClientRect()
        for(let i=0;i<g.actionCount.value;i++){
          const field=n=>view.getInt32(10000+i*20+n,true)
          if(field(16)===id)return [box.x+(field(0)+field(8)/2)*box.width/640,
            box.y+(field(4)+field(12)/2)*box.height/360]
        }
      }
      return result
    }
  },missed)
  const value=async page=>(await current(page))[scene===51?'core':'ore']
  async function action(page,id){
    if(phone)await page.locator('#deck button[data-action="'+id+'"]').tap()
    else if(id===1&&(await current(page)).scene===0){
      await page.waitForFunction(()=>!!window.point(1))
      await page.keyboard.press('Enter')
    }
    else if(id===pause)await page.keyboard.press('Escape')
    else {
      await page.waitForFunction(id=>!!window.point(id),id)
      await page.mouse.click(...await page.evaluate(id=>window.point(id),id))
    }
  }
  async function offline(page,response,expected){
    assert.ok(response.fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await slot(page),expected)
    await at(page,0)
  }
  async function enter(page){
    await action(page,1)
    await at(page,scene)
  }
  async function stop(page){
    await action(page,pause)
    await at(page,2)
  }
  async function checkConflict(page,step){
    const warning=alert(page)
    await page.waitForFunction(()=>document.querySelector('#save-alert').textContent.includes('SAVE CHANGED'))
    assert.match(await warning.ariaSnapshot(),/SAVE CHANGED.*EXPORT/)
    if(!phone)return
    const label=name+'-'+mode+'-'+width+'-'+step
    await page.screenshot({path:'build/conflict-'+label+'.png'})
    const copies=await warning.evaluate(el=>({
      row:el.clientHeight,
      overflow:el.scrollHeight-el.clientHeight,
      clipped:el.scrollWidth>el.clientWidth,
      shown:document.body.innerText.split('SAVE CHANGED').length-1
    }))
    const tree=await page.locator('body').ariaSnapshot()
    const spoken=tree.split('SAVE CHANGED').length-1
    assert.deepEqual({...copies,spoken},{row:24,overflow:0,clipped:false,shown:1,spoken:1},label)
  }
  try{
    const a=await ctx.newPage()
    await a.addInitScript(data=>{
      if(!sessionStorage.getItem('seeded')){
        localStorage.setItem('sunwake.flight',data)
        sessionStorage.setItem('seeded','1')
      }
    },seed)
    await a.goto(url)
    await a.waitForSelector('#status',{state:'hidden'})
    await a.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await ctx.setOffline(true)
    await offline(a,await a.reload(),seed)
    if(mode!=='title')await enter(a)
    if(mode==='paused')await stop(a)
    const original=await slot(a)
    assert.equal(readFile(original,scene),before)
    const b=await ctx.newPage()
    await offline(b,await b.goto(url),original)
    await enter(b)
    await action(b,change)
    await stop(b)
    const newer=await slot(b)
    assert.equal(readFile(newer,scene),after)
    await b.close()
    await a.bringToFront()
    await a.waitForFunction(()=>window.changes>0)
    assert.equal(await slot(a),newer)
    if(mode==='title'||(await current(a)).scene===2)await enter(a)
    const live=await value(a)
    await stop(a)
    const written=await slot(a)
    const stored=readFile(written,scene)
    console.log(name,mode,width,'old, new, resumed, stored',before,after,live,stored)
    assert.equal(stored,after,'older tab rolled back the other tab')
    assert.equal(live,mode==='title'?after:before,'wrong flight resumed')
    if(mode==='title'){
      assert.equal(await alert(a).textContent(),'')
    }else{
      assert.equal(written,newer,'a conflicting checkpoint replaced the newer save')
      await checkConflict(a,'pause')
      const [copy]=await Promise.all([a.waitForEvent('download'),action(a,8)])
      const exported=readFileSync(await copy.path()).toString('base64')
      assert.equal(readFile(exported,scene),before)
      assert.equal(await slot(a),newer)
      await checkConflict(a,'export')
      await enter(a)
      assert.equal(await value(a),before)
      await stop(a)
      assert.equal(await slot(a),newer)
    }
    await offline(a,await a.reload(),written)
    await enter(a)
    assert.equal(await value(a),after)
    assert.equal(await alert(a).textContent(),'')
    assert.deepEqual(errors,[])
    console.log('PASS offline second tab',name,mode,width,missed?'without notifications':'')
  }finally{await ctx.close()}
}

const failures=[]
try{
  for(const entry of cases)for(const mode of ['title','active','paused']){
    for(const width of [mode==='paused'?320:568,1280]){
      if(process.argv.includes('--notice')&&(width===1280||mode==='title'))continue
      try{await trial(entry,mode,width)}catch(e){
        failures.push([entry.name,mode,width,e.stack.slice(0,400)])
      }
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
