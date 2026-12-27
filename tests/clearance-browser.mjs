// Use the same game as the staged browser package and the standard landing fixtures.
// FIELD01. Isolated local game, ordinary Continue, unchanged flight on rotation and cold reload.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {stage,tick} from './lander-state.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=new URL(process.env.GAME_URL||'http://127.0.0.1:4173/')
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname))
const out=process.env.RIDGE_EVIDENCE
if(out)mkdirSync(out,{recursive:true})
const bytes=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const sha=b=>createHash('sha256').update(b).digest('hex')
const ref=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
continueSave(ref,readFileSync('build/land-berth.sav'))
ref.hd.value=1
ref.key(19)
function act(id){
  ref.frame(100)
  assert(actionIds(ref).includes(id),'Missing action '+id)
  ref.touch_action(ref.scene.value,id)
}
for(const id of [101,930,1200])act(id)
ref.pointer(158,166,1)
ref.pointer(158,166,2)
act(1201)
function reach(target){
  while(stage(ref)===1 && tick(ref)<target)ref.update(0)
  assert.equal(tick(ref),target)
  assert.equal(stage(ref),1)
  return Buffer.from(snapshot(ref))
}
const file=reach(2765)
assert.equal(createHash('sha256').update(file).digest('hex'),'188187e5fca018306220f584a3adf3bc2c6f107b41ddc7f66c7765beed140e77')
const seed=file.toString('base64')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(9000)
  await page.goto(url.href)
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  await page.addInitScript(raw=>{
    if(!sessionStorage.ridge){
      localStorage.setItem('sunwake.flight',raw)
      sessionStorage.ridge='staged'
    }
    const instantiate=WebAssembly.instantiate.bind(WebAssembly)
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      if(result.instance?.exports.pack){
        window.flight=result.instance.exports
        window.wasm=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',args[0])),x=>x.toString(16).padStart(2,'0')).join('')
      }
      return result
    }
    // Hold only the game's elapsed time. All layout, interaction and drawing stay live.
    window.gameTime=1000
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>f.name==='draw'?raf(()=>f(window.gameTime)):raf(f)
  },seed)
  await page.context().setOffline(true)
  async function resume(){
    assert((await page.reload()).fromServiceWorker())
    const button=page.locator('#deck [data-action="1"]')
    await button.waitFor()
    assert(await page.evaluate(raw=>!navigator.onLine && localStorage.getItem('sunwake.flight')===raw,seed))
    await button.tap()
    await page.locator('.landing-data b').first().waitFor()
  }
  await resume()
  for(const [w,h,cold] of [[320,568],[568,320],[390,844],[844,390],[320,568,true]]){
    const name=w+'x'+h+(cold?'-cold':'')
    await page.setViewportSize({width:w,height:h})
    if(cold)await resume()
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    const report=await page.evaluate(()=>{
      const g=window.flight, mem=new DataView(g.memory.buffer), u=p=>mem.getUint32(p,true)
      const tick=u(7102304+124),stage=u(7102304+120),issues=[]
      const runs=[]
      for(let i=0;i<g.runsDrawn.value;i++){
        const p=5308416+i*128,y=u(p+4)
        if((y===10||y===28)&&!mem.getUint8(p+15))
          runs.push([u(p),y,new TextDecoder().decode(new Uint8Array(mem.buffer,p+16,mem.getUint8(p+14))).trim()])
      }
      const gauges=runs.filter(([,y])=>y===10).map(([x,,label])=>[label,runs.find(([a,b])=>a===x&&b===28)?.[2]])
      if(!g.touchUI.value||tick!==2765||stage!==1||g.scene.value!==49)issues.push('wrong flight')
      for(const [k,v] of [['ALT M','134'],['AGL M','130'],['DOWN M/S','22.5']])
        if(!gauges.some(([a,b])=>a===k&&b===v))issues.push('missing native '+k+' '+v)
      const row=document.querySelector('.landing-data'), bounds=row.getBoundingClientRect()
      const fields=[...row.querySelectorAll('span')].map(e=>[e.innerText.trim(),e.nextElementSibling?.innerText.trim()])
      for(const [k,v] of gauges)if(!fields.some(([a,b])=>a===k&&b===v))issues.push('missing distinct readout '+k+' '+v)
      const boxes=[]
      for(const el of row.querySelectorAll('span,b')){
        const t=el.innerText.trim()
        if(!t)continue
        const range=document.createRange()
        range.selectNodeContents(el)
        const r=range.getBoundingClientRect()
        if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||!r.width||!r.height||
          r.left<Math.max(0,bounds.left)-.5||r.right>Math.min(innerWidth,bounds.right)+.5||
          r.top<Math.max(0,bounds.top)-.5||r.bottom>Math.min(innerHeight,bounds.bottom)+.5)issues.push('clipped '+t)
        for(const [s,l,a,b,d] of boxes)
          if(Math.min(b,r.right)>Math.max(l,r.left)+.5&&Math.min(d,r.bottom)>Math.max(a,r.top)+.5)issues.push('overlap '+s+' / '+t)
        boxes.push([t,r.left,r.top,r.right,r.bottom])
      }
      return {wasm:window.wasm,tick,stage,gauges,fields,boxes,issues}
    })
    assert.equal(report.wasm,sha(bytes))
    if(out)await page.screenshot({path:join(out,name+'.png')})
    // Read the active 256-byte record without repacking or staging again.
    report.exact=await page.evaluate(raw=>localStorage.getItem('sunwake.flight')===raw&&
      String.fromCharCode(...new Uint8Array(flight.memory.buffer,7102304,256))===atob(raw).slice(7744,8000),seed)
    if(!report.exact)report.issues.push('saved or active flight changed')
    if(out)writeFileSync(join(out,name+'.json'),JSON.stringify(report,null,2))
    console.log(name,report.wasm,report.tick,report.fields,report.issues)
    errors.push(...report.issues.map(issue=>name+' '+issue))
  }
  // The ledge ends on the very next 60 Hz step. Freeze only the slow
  // instrument timer across the edge. Frames still consume real game ticks.
  const readings=await page.evaluate(async()=>{
    const control=document.querySelector('#deck [data-action="934"]')
    if(!control)throw Error('Missing manual control')
    const step=async ms=>{
      window.gameTime+=ms
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    }
    const read=()=>({
      tick:new DataView(flight.memory.buffer).getUint32(7102304+124,true),
      fields:[...document.querySelectorAll('.landing-data span')].map(e=>[e.textContent,e.nextElementSibling.textContent]),
      same:control===document.querySelector('#deck [data-action="934"]'),
      state:btoa(String.fromCharCode(...new Uint8Array(flight.memory.buffer,7102304,256)))
    })
    for(let i=0;i<11;i++)await step(100)
    await step(84)
    const stamp=performance.now()+200
    performance.now=()=>stamp
    await step(17)
    const last=read()
    await step(17)
    return [last,read()]
  })
  for(const [i,row] of readings.entries()){
    const n=2837+i
    assert.equal(row.tick,n)
    assert(row.same,'the edge must not replace the manual control')
    const expected=i?[['ALT M','107'],['DOWN M/S','20.6']]:
      [['ALT M','108'],['AGL M','104'],['DOWN M/S','20.7']]
    assert.deepEqual(row.fields.slice(0,expected.length),expected)
    assert.equal(row.fields.length,i?5:6)
    assert.deepEqual(Buffer.from(row.state,'base64'),reach(n).subarray(7744,8000))
    console.log('PASS edge',n,row.fields)
  }
}finally{await browser.close()}
assert.deepEqual(errors,[])
console.log('PASS FIELD01 four viewports plus cold Continue')
