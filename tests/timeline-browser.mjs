// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Run landing.mjs --fixtures, then serve dist locally. Generate the last
// approach from game commands. Only the browser can witness its own capture.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const code=file(process.env.GAME_WASM||'build/game.wasm')
const wasm='game.'+sha(code).slice(0,16)+'.wasm'
const seed=file('build/land-berth.sav')
assert.equal(sha(seed),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
const g=new WebAssembly.Instance(new WebAssembly.Module(code)).exports
continueSave(g,seed)
for(const id of [15,53,84]){
  g.frame(0)
  assert.ok(actionIds(g).includes(id))
  g.touch_action(g.scene.value,id)
}
g.key(7)
for(let i=0;i<4108;i++)g.update(0)
const approach=Buffer.from(snapshot(g))
assert.equal(approach.readUInt32LE(),8659)
assert.equal(g.dock_ready(),0)
g.update(0)
assert.equal(g.sync_ready(),1)
const receipt=Buffer.from(snapshot(g))
assert.equal(receipt.readUInt32LE(),8660)
assert.equal(receipt.length,700)
const original=receipt.toString('base64')
const identities=new Set()
function checkCopy(raw,previous){
  const b=Buffer.from(raw,'base64'),end=b.length
  assert.equal(b.readUInt32LE(28),10)
  assert.equal(b.readBigUInt64LE(end-36),0n)
  assert.equal(b.readUInt32LE(end-28),b.readUInt32LE())
  const id=b.readBigUInt64LE(end-20)
  assert.ok(id && !identities.has(id))
  identities.add(id)
  if(previous){
    const inner=Buffer.from(b.subarray(0,-36))
    inner.writeUInt32LE(b.readUInt32LE(end-8),28)
    assert.deepEqual(inner,previous)
  }
  return id
}

// Freeze only the game's draw callback. Observe live exports, intercept
// the requested failure or file read, and leave all input to the real UI.
function monitor(){
  const slot='sunwake.flight',input=sessionStorage.getItem('timeline-approach')
  if(input){
    sessionStorage.removeItem('timeline-approach')
    localStorage.setItem(slot,input)
  }
  let game,draw,now=1000,blocked=0
  const install=WebAssembly.instantiate.bind(WebAssembly)
  WebAssembly.instantiate=async(...args)=>{
    const r=await install(...args)
    game=r.instance.exports
    return r
  }
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.hasFrame=()=>!!draw
  window.paint=ms=>{
    const next=draw
    draw=null
    next(now+=ms)
    const original=Object.keys(localStorage).filter(k=>k.startsWith(slot+'.original.'))
    return {
      scene:game.scene.value,active:game.timeline_active(),clock:String(game.timeline_now()),
      time:new DataView(game.memory.buffer).getUint32(0,true),ready:game.sync_ready(),
      error:game.storageError.value,blocked,raw:localStorage.getItem(slot),
      copies:original.map(k=>[k,localStorage.getItem(k)])
    }
  }
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(key,value){
    if(window.denySwitch && this===localStorage && key===slot){
      blocked++
      throw new DOMException('Denied active slot','QuotaExceededError')
    }
    return write.call(this,key,value)
  }
  const read=File.prototype.arrayBuffer
  File.prototype.arrayBuffer=async function(){
    const bytes=await read.call(this)
    if(this.name==='slow.sav')await new Promise(r=>window.finishRead=r)
    return bytes
  }
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
async function exercise(width,height,mode){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[],downloads=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('download',d=>downloads.push(d.suggestedFilename()))
  page.setDefaultTimeout(7500)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const paint=(ms=0)=>page.evaluate(ms=>window.paint(ms),ms)
  const shot=part=>page.screenshot({path:'build/timeline-'+width+'-'+mode+'-'+part+'.png'})
  async function tap(id,ms=0){
    await button(id).tap()
    return paint(ms)
  }
  async function pause(){
    await page.keyboard.press('Escape')
    const paused=await paint()
    assert.equal(paused.scene,2)
    return paused
  }
  async function load(raw){
    const res=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(res.fromServiceWorker())
    await page.waitForFunction(()=>window.hasFrame())
    const title=await paint()
    assert.equal(title.scene,0)
    assert.ok(title.raw===raw,'offline load changed the checkpoint')
    assert.ok(await page.evaluate(name=>!navigator.onLine &&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    if(!raw)return title
    const live=await tap(1)
    assert.ok(live.raw===raw,'Continue changed the checkpoint')
    assert.equal(live.scene,1)
    assert.equal(live.ready,0,'no saved capture witness')
    return live
  }
  async function choose(name,buffer){
    const chooser=page.waitForEvent('filechooser')
    await button(9).tap()
    await (await chooser).setFiles({name,buffer,mimeType:'application/octet-stream'})
  }
  async function saveFile(id,expected,checkpoint){
    const name=id===1239?'sunwake-original.sav':'sunwake.sav'
    const keyboard=id===1239 && width===844
    if(keyboard){
      // Move from the preceding native row to the visible download choice.
      await button(7).focus()
      await page.keyboard.press('Tab')
      assert.ok(await button(id).evaluate(el=>el===document.activeElement && el.classList.contains('primary')))
    }
    const [download]=await Promise.all([
      page.waitForEvent('download'),keyboard?page.keyboard.press('Enter'):button(id).tap()
    ])
    assert.equal(download.suggestedFilename(),name)
    assert.deepEqual(file(await download.path()),expected)
    assert.deepEqual(await paint(90),checkpoint,'export changed the paused checkpoint')
  }
  async function review(){
    const pending=await tap(1210,90)
    assert.deepEqual([pending.scene,pending.active,pending.ready,pending.copies],[2,0,1,[]])
    assert.ok(pending.raw===original)
    const terms=await page.locator('#copy-terms').innerText()
    for(const line of ['KEEP THE ORIGINAL AS A LOCAL BACKUP','THE COPY STARTS NOW AT THIS BERTH',
      'UNKNOWN PAST DATES STAY UNKNOWN','CANCEL AND EXPORT SAVE FOR YOUR OWN FILE'])
      assert.ok(terms.toUpperCase().includes(line),terms)
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'1211')
    for(const id of [1211,1212]){
      const b=button(id)
      assert.equal(await b.getAttribute('aria-describedby'),'copy-terms')
      assert.ok(await b.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }),'unreachable choice '+id)
    }
  }
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(monitor)
    await page.context().setOffline(true)
    if(mode==='fresh'){
      await load(null)
      await tap(2)
      const founder=width===320?50:51
      const first=await tap(founder)
      assert.deepEqual([first.active,first.clock,first.copies],[1,'0',[]])
      checkCopy(first.raw)
      await shot('pilot-'+founder)
      const resume=await load(first.raw)
      assert.deepEqual([resume.active,resume.clock],[1,'0'])
      // Importing an actual old mooring neither enrolls it nor grants
      // permission to copy, even when replacing an active v10 career.
      await pause()
      assert.equal(await button(1239).count(),0)
      await choose('old.sav',receipt)
      await page.waitForFunction(v=>localStorage.getItem('sunwake.flight')===v,original)
      const imported=await paint()
      assert.deepEqual([imported.scene,imported.active,imported.clock,imported.ready],[1,0,'-1',0])
      assert.deepEqual((await pause()).copies,[])
      assert.equal(await button(1210).count(),0)
      assert.equal(await button(1239).count(),0)
      console.log('PASS offline founder',width,founder,'and legacy import')
      return
    }

    await page.evaluate(raw=>sessionStorage.setItem('timeline-approach',raw),approach.toString('base64'))
    const flight=await load(approach.toString('base64'))
    assert.deepEqual([flight.time,flight.active,flight.clock],[8659,0,'-1'])
    await page.getByRole('button',{name:'Match',exact:true}).tap()
    const matched=await paint(17)
    assert.deepEqual([matched.time,matched.ready],[8660,0])
    await page.getByRole('button',{name:'Dock',exact:true}).tap()
    const saved=await pause()
    assert.deepEqual([saved.time,saved.ready,saved.active,saved.copies],[8660,1,0,[]])
    assert.ok(saved.raw===original,'manual capture differs from guided receipt')
    assert.equal(await button(1239).count(),0)
    await button(1210).scrollIntoViewIfNeeded()
    await shot('offer')
    if(mode==='switch'){
      await choose('slow.sav',seed)
      await page.waitForFunction(()=>!!window.finishRead)
      await paint(90) // Present the picker revision before opening the review.
      await review()
      await page.evaluate(()=>window.finishRead())
      const delayed=await paint(90)
      assert.ok(delayed.raw===original && delayed.scene===2 && delayed.ready===1)
      assert.equal(await button(1212).count(),1)
      await shot('cancel')
      const cancelled=await tap(1211,90)
      assert.deepEqual([cancelled.active,cancelled.clock,cancelled.ready,cancelled.copies],[0,'-1',1,[]])
      assert.ok(cancelled.raw===original)
      assert.equal(await button(1239).count(),0)
      await saveFile(8,receipt,cancelled)
    }
    await review()
    await shot('review')
    if(mode==='denied')await page.evaluate(()=>{window.denySwitch=true})
    await page.waitForTimeout(380)
    const result=await tap(1212,90)
    assert.equal(result.scene,2)
    assert.equal(result.copies.length,1)
    const [[name,backup]]=result.copies
    assert.ok(backup===original)
    assert.equal(await button(1210).count(),0)
    if(mode==='denied'){
      assert.deepEqual([result.active,result.clock,result.error,result.blocked],[0,'-1',1,1])
      assert.equal(await button(1239).count(),0,'orphaned backup after rejected switch')
      assert.ok(result.raw===original)
      assert.ok(await page.locator('#save-alert').isVisible())
      assert.match(await page.locator('#save-alert').innerText(),/SAVE FAILED.*EXPORT/i)
      await page.evaluate(()=>{window.denySwitch=false})
    }else{
      assert.deepEqual([result.active,result.clock,result.error,result.blocked],[1,'0',0,0])
      assert.equal(name,'sunwake.flight.original.'+checkCopy(result.raw,receipt))
      assert.deepEqual(downloads,['sunwake.sav'],'switch must never trigger a download')
      assert.equal(await button(1239).count(),1)
      await button(1239).scrollIntoViewIfNeeded()
      assert.match(await button(1239).innerText(),/download original/i)
      await shot('recovery')
      // A replacement button can occupy the old physical touch position.
      if(width===320)await page.waitForTimeout(380)
      await saveFile(1239,receipt,result)
      await saveFile(8,Buffer.from(result.raw,'base64'),result)
    }
    await shot('outcome')
    const cold=await load(result.raw)
    assert.deepEqual([cold.active,cold.clock,cold.time,cold.error],[result.active,result.clock,8660,0])
    assert.deepEqual(cold.copies,result.copies)
    assert.ok((await pause()).raw===result.raw)
    assert.equal(await button(1210).count(),0)
    assert.equal(await button(1239).count(),0,'fresh document cannot attest the original')
    assert.deepEqual(downloads,mode==='switch'?['sunwake.sav','sunwake-original.sav','sunwake.sav']:[])
    console.log('PASS offline copy',width,height,mode,sha(Buffer.from(result.raw,'base64')))
  }finally{
    await page.close()
    assert.deepEqual(errors,[])
  }
}
try{
  console.log('Chrome',browser.version(),wasm,'approach',sha(approach),'receipt',sha(receipt))
  for(const [w,h] of [[320,568],[844,390]])
    for(const mode of ['switch','denied','fresh'])await exercise(w,h,mode)
}finally{await browser.close()}
