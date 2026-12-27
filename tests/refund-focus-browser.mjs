// Reuse the two paid modules from camp.mjs --fixtures, then add an unpaid draft.
// Focus, review and a cancelled key cannot authorize a refund.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const seed=readFileSync('build/camp-unfinished.sav','base64')
const release=readFileSync('dist/index.html','utf8').match(/data-sunwake-release="([0-9a-f]+)"/)[1]
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})

function order(raw){
  const b=Buffer.from(raw,'base64')
  assert.equal(b[28],9)
  const p=b.length-520
  return {ore:b.readUInt32LE(excursionOffset(b)+2304-6980+24),
    placed:b[p+293],paid:b[p+294],done:b[p+295],left:b.readUInt16LE(p+296),
    plots:b.subarray(p,p+64).toString('hex')}
}

async function trial(width,height,choice){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  const button=n=>page.locator('#deck button[data-action="'+n+'"]')
  const tap=n=>button(n).tap()
  const key=k=>page.keyboard.press(k)
  const slot=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const last=async()=>order(await slot())
  const focused=async id=>assert.ok(await button(id).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.matches(':focus-visible.primary') && getComputedStyle(el).outlineStyle!=='none' &&
      r.top>=0 && r.bottom<=innerHeight && r.height>=44 &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'missing visible focus on '+id)
  try{
    await page.addInitScript(raw=>{
      if(!sessionStorage.getItem('staged')){
        localStorage.setItem('sunwake.flight',raw)
        sessionStorage.setItem('staged','yes')
      }
      window.activated=[]
      document.addEventListener('click',e=>{
        if(e.detail===0)window.activated.push(e.target.closest('button')?.dataset.action)
      },true)
    },seed)
    await page.goto(url)
    await button(1).waitFor()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
    assert.equal(await slot(),seed)
    await tap(1)
    await tap(938)
    await button(959).waitFor()
    // Ordinary editor keys must still move the selected plot to E5.
    await key('w')
    await page.waitForSelector('#deck button.primary[data-action="950"]')
    if(choice===956)await tap(950)
    await tap(959)
    await button(960).waitFor()
    const before=await slot()
    const old=order(before)
    assert.deepEqual([old.ore,old.placed,old.paid,old.done],[9,choice===956?3:2,2,0])
    assert.equal(await button(956).count(),Number(choice===956))
    await key('Tab')
    if(choice!==960)await focused(960)
    if(choice===961){
      await key('ArrowDown')
      await focused(961)
      await key('Shift+Tab')
      await focused(960)
      await key('Tab')
    }
    if(choice===956){
      await key('Tab')
      await focused(961)
      await page.keyboard.down('Space')
      await key('Tab')
      await page.keyboard.up('Space')
    }
    if(choice!==960)await focused(choice)
    assert.equal(await slot(),before)
    assert.deepEqual(await page.evaluate(()=>window.activated),[])
    await key(choice===960?'Enter':'Space')
    await button(950).waitFor()
    if(choice===960){
      // Toggle the plan to checkpoint the resumed queue.
      await tap(958)
    }
    const now=await last()
    assert.equal(now.ore,choice===961?12:9)
    assert.deepEqual([now.placed,now.paid,now.done],[2,choice===961?0:2,0])
    assert.equal(now.plots,order(seed).plots)
    if(choice===961)assert.equal(now.left,0)
    else assert.ok(now.left>0 && now.left<120)
    assert.deepEqual(await page.evaluate(()=>window.activated),[String(choice)])
    // Work resumes after the answer. Chrome may checkpoint a few ticks
    // later on suspension. Read that last actual write, never restage it.
    await page.evaluate(()=>document.addEventListener('visibilitychange',()=>{
      if(document.hidden)sessionStorage.setItem('lastSave',localStorage.getItem('sunwake.flight'))
    }))
    assert.ok((await page.reload()).fromServiceWorker())
    await button(1).waitFor()
    const saved=await slot()
    assert.equal(saved,await page.evaluate(()=>sessionStorage.getItem('lastSave')))
    const restored=order(saved)
    assert.ok(restored.left<=now.left)
    assert.deepEqual(restored,{...now,left:restored.left})
    const reader=new WebAssembly.Instance(code).exports
    continueSave(reader,Buffer.from(saved,'base64'))
    assert.deepEqual(Buffer.from(snapshot(reader)),Buffer.from(saved,'base64'))
    await tap(1)
    await button(choice===961?956:959).waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS offline Site Works review',width,height,choice,now.ore,now.paid,now.left)
  }finally{await page.close()}
}

const failures=[]
try{
  for(const [w,h] of [[568,320],[320,568],[844,390],[390,844]]){
    for(const choice of [960,961,956]){
      try{await trial(w,h,choice)}catch(e){failures.push([w,choice,e.stack.slice(0,320)])}
    }
  }
}finally{await browser.close()}
assert.deepEqual(failures,[])
