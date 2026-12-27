// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Serve dist locally. Supply a valid maximum active tow with TOW_MAX_SAVE.
// Exercise the ordinary picker, download, Pause and cold offline Continue.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,importSave,snapshot} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=file(process.env.GAME_WASM||'build/game.wasm')
const wasm='game.'+sha(code).slice(0,16)+'.wasm'
const module=new WebAssembly.Module(code)
const tow=file(process.env.TOW_MAX_SAVE||'build/tow-max.sav')
const old=file(new URL('fixtures/return-max.sav',import.meta.url))
assert.deepEqual([old.length,old.readUInt32LE(28)],[10884,10])
assert.deepEqual([tow.length,tow.readUInt32LE(28),tow.readUInt16LE(tow.length-16)],[11124,11,304])
const future=Buffer.from(tow),badInner=Buffer.from(tow)
future.writeUInt32LE(12,28)
reseal(future)
badInner[tow.length-304-1]^=1 // Break only the inner v10 checksum.
reseal(badInner)
const invalid=[
  ['overflow',Buffer.concat([tow,Buffer.of(1)])],
  ['truncated',tow.subarray(0,-1)],['future',future],['inner',badInner]
]

// Check the controls against the same reader before opening a page. An
// overlength input belongs to the host and never enters Wasm staging.
for(const bytes of [old,tow]){
  const game=new WebAssembly.Instance(module).exports
  continueSave(game,bytes)
  assert.equal(game.scene.value,49)
  assert.ok(Buffer.from(snapshot(game)).equals(bytes),'cold Continue')
  for(const [name,data] of invalid)if(data.length<=11124){
    assert.equal(importSave(game,data),0,name)
    assert.ok(Buffer.from(snapshot(game)).equals(bytes),'active flight after '+name)
  }
}

// Install the seed just once before startup. Freeze the draw timestamp
// through live scenes to compare exactly the same instant across files.
function monitor(){
  const raw=sessionStorage.getItem('tow-seed')
  if(raw){
    sessionStorage.removeItem('tow-seed')
    localStorage.setItem('sunwake.flight',raw)
  }
  let draw,game,now=1000
  const install=WebAssembly.instantiate.bind(WebAssembly)
  WebAssembly.instantiate=async(...args)=>{
    const result=await install(...args)
    game=result.instance.exports
    return result
  }
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='draw'?(draw=f,0):raf(f)
  window.readyTow=()=>!!draw
  window.paintTow=ms=>{
    const next=draw
    draw=null
    next(now+=ms)
    return [game.scene.value,game.storageError.value,localStorage.getItem('sunwake.flight')]
  }
}

async function exercise(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[],downloads=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('download',d=>downloads.push(d.suggestedFilename()))
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  async function check(scene,bytes,ms=0){
    const [where,error,raw]=await page.evaluate(dt=>window.paintTow(dt),ms)
    assert.equal(where,scene)
    assert.equal(error,0)
    assert.ok(raw===bytes.toString('base64'),'slot changed at scene '+scene)
  }
  async function load(){
    const reply=await page.reload({waitUntil:'domcontentloaded'})
    assert.ok(reply.fromServiceWorker())
    await page.waitForFunction(()=>window.readyTow())
    await check(0,tow)
    assert.ok(await page.evaluate(name=>!navigator.onLine &&
      performance.getEntriesByName(new URL(name,location.href).href).length>0,wasm))
    // Observe completion of rejected imports too, before checking the slot.
    await page.evaluate(()=>{
      const picker=document.querySelector('input[type=file]'),change=picker.onchange
      window.reads=0
      picker.onchange=async function(event){
        await change.call(this,event)
        window.reads++
      }
    })
    await button(1).tap()
    await check(49,tow)
  }
  async function choose(name,buffer){
    const n=await page.evaluate(()=>window.reads)
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),button(9).tap()])
    await picker.setFiles({name:name+'.sav',mimeType:'application/octet-stream',buffer})
    await page.waitForFunction(before=>window.reads===before+1,n)
  }
  async function download(bytes){
    const [d]=await Promise.all([page.waitForEvent('download'),button(8).tap()])
    assert.ok(file(await d.path()).equals(bytes),'wrong export, expected '+sha(bytes))
    await check(2,bytes,90)
  }
  async function pause(bytes){
    await page.keyboard.press('Escape')
    await check(2,bytes)
    await download(bytes)
  }
  try{
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.addInitScript(monitor)
    await page.evaluate(s=>sessionStorage.setItem('tow-seed',s),tow.toString('base64'))
    await page.context().setOffline(true)
    await load()
    await pause(tow)
    for(const [name,bytes] of [['legacy',old],['tow',tow]]){
      await choose(name,bytes)
      await check(49,bytes)
      await pause(bytes)
    }
    for(const [name,bytes] of invalid){
      await choose(name,bytes)
      await check(2,tow,90)
      await download(tow)
    }
    await load()
    await pause(tow)
    assert.deepEqual(downloads,Array(4+invalid.length).fill('sunwake.sav'))
    assert.deepEqual(errors,[])
    console.log('PASS offline tow',width,height,'v11/v10/v11, overflow, truncation, future, inner, cold',downloads.length,'exports')
  }finally{await page.close()}
}

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try{
  console.log('Chrome',browser.version(),wasm,'v11',sha(tow),'v10',sha(old))
  for(const [width,height] of [[390,844],[844,390]])await exercise(browser,width,height)
}finally{await browser.close()}
