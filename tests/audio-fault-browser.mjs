// Generate build/mayday-clear.sav with node tests/mayday.mjs --fixtures.
// Inject one Web Audio failure after Continue. Keep the game, storage,
// frame pump and input path live. Count only complete HD scene blits.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {continueSave,snapshot} from './game-io.mjs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/'
const seed=readFileSync('build/mayday-clear.sav')
const slot='sunwake.flight'

async function interrupt(page,method){
  await watchFrame(page)
  await page.evaluate(method=>{
    const log=window.audioTrace={frames:0,failedAt:null,reply:[],cleanup:[],keys:0}
    const ctx=document.querySelector('#view canvas').getContext('2d')
    const draw=ctx.drawImage
    ctx.drawImage=function(image,...args){
      const result=draw.call(this,image,...args)
      if(args.length===4 && args[0]===0 && args[1]===0 &&
          args[2]===this.canvas.width && args[3]===this.canvas.height)log.frames++
      return result
    }
    let failed
    for(const name of ['start','stop','disconnect']){
      const original=OscillatorNode.prototype[name]
      OscillatorNode.prototype[name]=function(...args){
        const hz=this.frequency.value
        if(name==='start' && (hz===988 || hz===784))log.reply.push(hz)
        if(!failed && hz===988 && name===method){
          failed=this
          log.failedAt=log.frames
          throw new DOMException('Mayday oscillator '+name+' unavailable','InvalidStateError')
        }
        const result=original.apply(this,args)
        if(this===failed)log.cleanup.push(name)
        if(failed && name==='start' && hz===880)log.keys++
        return result
      }
    }
  },method)
}

async function check(browser,method){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const stored=async()=>Buffer.from(await page.evaluate(k=>localStorage.getItem(k),slot),'base64')
  const ready=()=>page.locator('#status').waitFor({state:'hidden'})
  const grant=()=>page.locator('#clearance').textContent()
  const focus=label=>page.waitForFunction(label=>document.querySelector('#view canvas')
    .getAttribute('aria-description')?.endsWith('Selected '+label),label)
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(([k,b])=>localStorage.setItem(k,b),[slot,seed.toString('base64')])
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await ready()
    assert.ok((await stored()).equals(seed),'offline Continue seed')
    const name=await page.evaluate(()=>performance.getEntriesByType('resource')
      .find(e=>e.name.endsWith('.wasm'))?.name.split('/').pop())
    assert.match(name,/^game\.[0-9a-f]{16}\.wasm$/)
    const code=new WebAssembly.Module(readFileSync('dist/'+name))
    const game=new WebAssembly.Instance(code).exports
    continueSave(game,seed)
    assert.equal(game.aid_stage(),1)
    assert.equal(game.berth_status(),-1)
    const credits=game.funds()
    for(let i=0;i<60;i++)game.update(0)
    assert.equal(game.aid_stage(),2)
    assert.equal(game.sound(),3)
    const receipt=Buffer.from(snapshot(game))
    assert.equal(receipt.readUInt32LE(0),5241)
    assert.equal(receipt.readUInt32LE(100),0)

    await interrupt(page,method)
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>window.audioTrace.failedAt!==null)
    assert.ok((await stored()).equals(receipt),'exact reply before playback')
    assert.deepEqual(errors,[])
    await page.waitForFunction(()=>window.audioTrace.frames>=window.audioTrace.failedAt+3 &&
      window.readHDFrame().includes('REPLY / MIST INBOUND'))
    assert.equal(await grant(),'')
    await page.keyboard.press('KeyY')
    await focus('RETURN TO FLIGHT')
    const report=await frameText(page)
    assert.match(report,/VIA KITE RELAY.*FLYING TO YOUR POSITION/)
    assert.doesNotMatch(report,/CONTACT LOST|ALONGSIDE|ACCEPT FUEL/)
    await page.keyboard.press('ArrowDown')
    await focus('END CALL')
    await page.keyboard.press('ArrowUp')
    await focus('RETURN TO FLIGHT')
    assert.equal(await frameText(page),report)
    assert.ok((await stored()).equals(receipt),'moving the cursor must not end the call')
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>window.readHDFrame().includes('REPLY / MIST INBOUND'))
    const log=await page.evaluate(()=>window.audioTrace)
    assert.deepEqual(log.reply,[988],'discard the rest of the failed cue without replay')
    assert.deepEqual(log.cleanup,method==='stop'?['disconnect','stop']:['disconnect'])
    assert.equal(log.keys,2,'open and close each play a fresh key cue')

    // The paused radio is read-only. Replay the exact elapsed flight ticks
    // from the durable receipt and compare every byte of the next pause.
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>window.readHDFrame().includes('EXPORT SAVE'))
    const paused=await stored()
    const tick=paused.readUInt32LE(0)
    assert.ok(tick>5241 && tick<5814,'flight advanced before Mist arrived at tick 5814')
    const replay=new WebAssembly.Instance(code).exports
    continueSave(replay,receipt)
    for(let i=5241;i<tick;i++)replay.update(0)
    assert.ok(paused.equals(snapshot(replay)),'uninterrupted flight to the observed tick')
    assert.equal(replay.aid_stage(),2)
    assert.equal(replay.funds(),credits)
    assert.equal(paused.readUInt32LE(100),0)
    assert.equal(replay.berth_status(),-1)
    assert.equal(await grant(),'')
    assert.deepEqual(errors,[])
    console.log('PASS offline Mayday',method,'fault at 5241, resumed to',tick,'no service',name)
  }finally{await page.close()}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  for(const method of ['stop','start'])await check(browser,method)
}finally{await browser.close()}
