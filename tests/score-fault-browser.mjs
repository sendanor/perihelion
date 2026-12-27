// Generate build/mayday-clear.sav with node tests/mayday.mjs --fixtures.
// Drop one score block after Mist's reply. Leave speech and cue nodes alone.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/'
const seed=readFileSync('build/mayday-clear.sav')
const slot='sunwake.flight'

async function observe(page,fault){
  await watchFrame(page)
  await page.evaluate(fault=>{
    const log=window.scoreTrace={frames:0,started:0,armed:false,marked:false,failed:0,detached:0,resumed:0}
    const ctx=document.querySelector('#view canvas').getContext('2d')
    const draw=ctx.drawImage
    ctx.drawImage=function(image,...args){
      const result=draw.call(this,image,...args)
      if(args.length===4 && args[0]===0 && args[1]===0 &&
          args[2]===this.canvas.width && args[3]===this.canvas.height)log.frames++
      return result
    }
    let failed
    const {start,disconnect}=AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start=function(...args){
      const b=this.buffer
      if(b?.length!==4096 || b.sampleRate!==24000 || b.numberOfChannels!==1)
        return start.apply(this,args)
      const later=log.marked
      if(log.armed && !later){
        log.marked=true
        if(fault){
          failed=this
          log.failed++
          throw new DOMException('Score buffer start rejected','InvalidStateError')
        }
      }
      const result=start.apply(this,args)
      log.started++
      if(later && this!==failed)log.resumed++
      return result
    }
    AudioBufferSourceNode.prototype.disconnect=function(...args){
      const result=disconnect.apply(this,args)
      if(this===failed)log.detached++
      return result
    }
  },fault)
}

// The browser still ticks after an uncaught exception stops the game's loop.
const paints=(page,count)=>page.evaluate(async count=>{
  const before=window.scoreTrace.frames
  for(let i=0;i<count;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
  return window.scoreTrace.frames-before
},count)

async function check(browser,fault){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const stored=async()=>Buffer.from(await page.evaluate(k=>localStorage.getItem(k),slot),'base64')
  const ready=()=>page.locator('#status').waitFor({state:'hidden'})
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(([k,b])=>localStorage.setItem(k,b),[slot,seed.toString('base64')])
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await ready()
    assert.ok((await stored()).equals(seed))
    const name=await page.evaluate(()=>performance.getEntriesByType('resource')
      .find(e=>e.name.endsWith('.wasm'))?.name.split('/').pop())
    assert.match(name,/^game\.[0-9a-f]{16}\.wasm$/)
    const game=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('dist/'+name))).exports
    continueSave(game,seed)
    const credits=game.funds()
    for(let i=0;i<60;i++)game.update(0)
    const receipt=Buffer.from(snapshot(game))
    assert.equal(receipt.readUInt32LE(0),5241)
    assert.equal(game.aid_stage(),2)

    await observe(page,fault)
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>window.scoreTrace.started && window.readHDFrame().includes('REPLY / MIST INBOUND'))
    assert.ok((await stored()).equals(receipt))
    await page.evaluate(()=>{window.scoreTrace.armed=true})
    await page.waitForFunction(()=>window.scoreTrace.marked)
    const flight=await paints(page,10)
    await page.keyboard.press('KeyY')
    const radio=await paints(page,6)
    const trace=await page.evaluate(()=>window.scoreTrace)
    console.log('Offline score', {name,fault,flight,radio,trace,errors})
    assert.equal(trace.failed,Number(fault))
    assert.ok(flight>=3 && radio>=2,'flight and radio must keep painting after score start')
    assert.deepEqual(errors,[])
    assert.equal(trace.detached,Number(fault))
    assert.match(await frameText(page),/VIA KITE RELAY.*FLYING TO YOUR POSITION/)
    await page.waitForFunction(()=>window.scoreTrace.resumed>0)
    assert.ok((await stored()).equals(receipt),'radio did not change the order')
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>window.readHDFrame().includes('REPLY / MIST INBOUND'))
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>window.readHDFrame().includes('EXPORT SAVE'))
    const paused=await stored()
    const tick=paused.readUInt32LE(0)
    assert.ok(tick>5241 && tick<5814,'flight advanced before Mist arrived')
    for(let i=5241;i<tick;i++)game.update(0)
    assert.ok(paused.equals(snapshot(game)),'exact paused flight against silent simulation')
    assert.equal(game.aid_stage(),2)
    assert.equal(game.funds(),credits)
    assert.deepEqual(errors,[])
    console.log('PASS offline score',fault?'rejected start':'control','fresh block and input, tick',tick)
  }finally{await page.close()}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const fault of [false,true])await check(browser,fault)
}finally{await browser.close()}
