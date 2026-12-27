// The same physical point must not accept a cargo job and then leave Haven.
// Read the shipping instance and actual disk slot. No imported checkpoints.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {continueSave} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,pilot,launch){
  const mouse=width===1280
  const p=await browser.newPage({viewport:{width,height},hasTouch:!mouse,isMobile:!mouse})
  const errors=[]
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  const button=n=>p.locator('#deck button[data-action="'+n+'"]')
  const state=()=>p.evaluate(()=>read())
  const slot=()=>p.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const rect=async()=>{
    if(!mouse)return button(15).boundingBox()
    const canvas=await p.locator('canvas').first().boundingBox()
    const [x,y,w,h]=await p.evaluate(()=>hit())
    return {x:canvas.x+x*canvas.width/640,y:canvas.y+y*canvas.height/360,
      width:w*canvas.width/640,height:h*canvas.height/360}
  }
  const press=r=>{
    const point=[r.x+r.width/2,r.y+r.height/2]
    return mouse?p.mouse.click(...point):p.touchscreen.tap(...point)
  }
  const repeat=async r=>{
    await p.evaluate(()=>{window.presses=[]})
    for(let i=0;i<3;i++){
      if(i)await p.waitForTimeout(125)
      await press(r)
    }
    await p.waitForTimeout(200)
    const trace=await p.evaluate(()=>presses)
    assert.equal(trace.length,6)
    const gaps=[trace[2][1]-trace[1][1],trace[4][1]-trace[3][1]]
    assert.ok(gaps.every(t=>t>0&&t<350),'inconclusive repeat timing '+gaps)
    console.log(width,pilot,launch?'Undock':'Accept',gaps.map(Math.round),[0,2,4].map(i=>trace[i][2]))
  }
  const check=async departed=>{
    const expected=[departed?2:1,Number(departed),0,5,0,0,10000,0,0,0,0,0]
    assert.deepEqual(await state(),expected,'live phase, berth, guidance, stock, fuel, attitude and motion')
    const g=new WebAssembly.Instance(code).exports
    continueSave(g,Buffer.from(await slot(),'base64'))
    const v=new DataView(g.memory.buffer)
    assert.deepEqual([40,44,48,52,56,60,100].map(o=>v.getUint32(o,true)),expected.slice(0,7))
  }
  try{
    await p.addInitScript(()=>{
      const make=WebAssembly.instantiate.bind(WebAssembly)
      WebAssembly.instantiate=async(...args)=>{
        const result=await make(...args),g=result.instance.exports,d=new DataView(g.memory.buffer)
        const word=n=>d.getUint32(n,true)
        window.read=()=>[...[40,44,48,52,56,60,100,96,164,168].map(word),d.getFloat64(64,true),d.getFloat64(80,true)]
        window.hit=()=>{
          for(let i=0;i<g.actionCount.value;i++){
            const start=10000+20*i
            if(word(start+16)===15)return [0,4,8,12].map(j=>word(start+j))
          }
        }
        window.ready=()=>[g.scene.value,g.actionCount.value]
        return result
      }
      window.presses=[]
      for(const type of ['pointerdown','pointerup'])document.addEventListener(type,e=>{
        const el=e.target.closest('button')
        presses.push([type,e.timeStamp,el?.textContent?.trim().slice(0,18)||e.target.tagName])
      },true)
    })
    await p.goto(url)
    await p.waitForFunction(()=>window.ready?.()[1]>0)
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.context().setOffline(true)
    assert.ok((await p.reload()).fromServiceWorker())
    await p.waitForFunction(()=>window.ready?.()[1]>0)
    assert.equal(await slot(),null)
    if(mouse){
      await p.keyboard.press('Enter')
      await p.waitForFunction(()=>ready()[0]===9&&ready()[1]>0)
      if(pilot)await p.keyboard.press('ArrowDown')
      await p.keyboard.press('Enter')
    }else{
      await button(2).tap()
      await p.waitForTimeout(420)
      await button(50+pilot).tap()
    }
    await p.waitForFunction(()=>ready()[0]===1&&hit())
    await p.waitForTimeout(425)
    const accept=await rect()
    if(launch)await press(accept)
    else await repeat(accept)
    assert.equal((await state())[0],1,'repeat launched the ship')
    await p.waitForTimeout(125)
    await check(false)
    const leave=await rect()
    for(const r of [accept,leave]){
      assert.ok(r.width>=44&&r.height>=44&&r.y>=0&&r.y+r.height<=height)
    }
    const resume=async()=>{
      assert.ok((await p.reload()).fromServiceWorker())
      await p.waitForFunction(()=>window.ready?.()[1]>0)
      if(mouse)await p.keyboard.press('Enter')
      else await button(1).tap()
      await p.waitForFunction(()=>ready()[0]===1&&ready()[1]>0)
      await p.waitForTimeout(160)
    }
    if(!launch){
      // A loaded game is still docked after closing the document.
      await resume()
      await check(false)
      assert.deepEqual(await rect(),leave)
    }
    if(launch)await repeat(leave)
    else await press(leave)
    await p.waitForTimeout(170)
    await check(true)
    assert.ok(accept.x+accept.width<=leave.x,'old slot can launch')
    await resume()
    await check(true)
    if(mouse)await p.keyboard.press('f')
    else await button(16).tap()
    await p.waitForFunction(()=>read()[2]===2&&read()[6]<10000&&read()[10]>0)
    assert.deepEqual((await state()).slice(3,6),[5,0,0])
    assert.deepEqual(errors,[])
    console.log('PASS offline Haven',width,height,pilot,launch?'Undock repeat':'Accept repeat')
  }finally{await p.close()}
}
let bad=0
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
    for(const pilot of [0,1]){
      try{await run(w,h,pilot,Boolean(pilot))}
      catch(e){bad++;console.error('FAIL',w,h,pilot,e.message,e.stack.split('\n').find(line=>line.includes('    at ')))}
    }
  }
}finally{await browser.close()}
assert.equal(bad,0)
