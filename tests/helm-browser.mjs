// Mixed input in the first flight. --pole reloads a +90° approach flown by Wasm.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {continueSave,snapshot} from './game-io.mjs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
// Read the actual orange index before HD filtering blends adjacent rows.
// Brackets and names below are still measured in the composited image.
await page.addInitScript(()=>{
  const instantiate=WebAssembly.instantiate
  WebAssembly.instantiate=async(...args)=>{
    const result=await instantiate(...args)
    window.tapeEnd=()=>{
      const pixels=new Uint32Array(result.instance.exports.memory.buffer,65536,640*360)
      for(let y=40;y<=142;y++){
        if(Array.from({length:30},(_,i)=>pixels[(y+Math.floor(i/3))*640+319+i%3])
          .every(color=>color===0xff398bff))return y+10
      }
      throw Error('missing heading index')
    }
    return result
  }
})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(7500)
const tap=async selector=>{
  await page.locator(selector).tap()
  await page.waitForTimeout(140)
}
const down=code=>page.keyboard.down(code)
const up=code=>page.keyboard.up(code)
const mode=()=>page.evaluate(()=>[
  document.querySelector('#shell').className,!!document.fullscreenElement,
  !!document.querySelector('dialog[open]')])
const speed=()=>page.locator('.readings b').nth(1).evaluate(b=>Number(b.innerText))
async function hold(key,button){
  const before=await mode()
  await down(key)
  await tap(button)
  assert.deepEqual(await mode(),before,[key,button].join(' '))
  if(key==='KeyW'){
    const start=await speed()
    await page.waitForFunction(v=>Number(document.querySelectorAll('.readings b')[1].innerText)>v,start)
  }
  await up(key)
}
async function resize(width,height){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(240)
}
// Look straight down with the real flight axes. The destination ends up
// exactly above the pilot. Use the same frozen attitude after every resize.
async function polarLabels(){
  const g=new WebAssembly.Instance(new WebAssembly.Module(
    readFileSync(process.env.GAME_WASM||'build/game.wasm'))).exports
  g.boot(0)
  for(let i=0;i<4;i++){g.frame(0);g.key(1)}
  g.touch_stick(0,6)
  for(let i=0;i<20;i++)g.update(0)
  g.touch_stick(0,0)
  for(const [ticks,mask] of [[18,0],[62,32],[25,0]]){
    for(let i=0;i<ticks;i++)g.update(mask)
  }
  g.frame(0)
  assert.equal(g.lock_turn.value,1)
  await page.addInitScript(data=>localStorage.setItem('sunwake.flight',data),Buffer.from(snapshot(g)).toString('base64'))
  await page.reload()
  await page.waitForSelector('#status',{state:'hidden'})
  await tap('#deck [data-action="1"]')
  await page.waitForFunction(()=>document.querySelector('#patrol')?.innerText.includes('↑ Up'))
  let hidden=0,visible=0
  async function check(width,mode){
    const data=await page.evaluate(()=>{
      const canvas=document.querySelector('#view canvas')
      const c=canvas.getBoundingClientRect()
      const ctx=canvas.getContext('2d')
      // Count cyan pixels after the 2x compositor. A single exact
      // border pixel is sensitive to interpolation between camera frames.
      function cyan(x,y,w,h){
        const rgba=ctx.getImageData(2*x,2*y,2*w,2*h).data
        let count=0
        for(let i=0;i<rgba.length;i+=4)
          if(rgba[i]<110 && rgba[i+1]>120 && rgba[i+2]>130)count++
        return count
      }
      const top=c.top+74*c.height/360, left=c.left+275*c.width/640
      const bar=document.querySelector('.viewtools').getBoundingClientRect()
      const full=document.querySelector('#fullscreen').getBoundingClientRect()
      const end=window.tapeEnd()
      const y=Math.max(end+1,c.left+299*c.width/640<bar.right?Math.max(95,1+Math.ceil((bar.bottom-c.top)*360/c.height)):95)
      return {y,end,brackets:[cyan(299,y,7,8),cyan(335,y,7,8)],label:cyan(284,y-17,72,8),
        covered:end>y-21 || (bar.right>left && bar.bottom>top),fullWidth:full.width,fullHeight:full.height}
    })
    await page.screenshot({path:'build/polar-'+width+'-'+mode+'.png'})
    assert.ok(data.brackets.every(n=>n>10))
    assert.ok(data.fullWidth>=44 && data.fullHeight>=44)
    assert.match(await page.locator('.route-lock').innerText(),/KESTREL MILL/)
    assert.match(await page.locator('#patrol').innerText(),/Port · ↑ Up/)
    assert.equal(data.label>40,!data.covered,width+' '+mode+' '+JSON.stringify(data))
    if(data.covered)hidden++;else visible++
  }
  for(const [width,height] of sizes){
    await resize(width,height)
    await check(width,'normal')
    await tap('.focus-view')
    await check(width,'view')
    await tap('.focus-view')
    if(width<height){await tap('.lens');await check(width,'wide');await tap('.lens')}
  }
  assert.ok(hidden && visible)
  console.log('PASS polar port name and brackets,',hidden,'overlaps and',visible,'clear labels')
}
// Run tests/lock.mjs --fixtures first. Aim PIPER at each upper control.
async function piperLabels(){
  await page.addInitScript(()=>localStorage.setItem('sunwake.flight',sessionStorage.getItem('saved')))
  for(const yaw of [0,13,19]){
    const g=new WebAssembly.Instance(new WebAssembly.Module(
      readFileSync(process.env.GAME_WASM||'build/game.wasm'))).exports
    continueSave(g,readFileSync('build/contact-window.sav'))
    g.touchUI.value=1
    for(const [ticks,mask] of [[yaw,1],[25,0],[20,32],[25,0]])
      for(let i=0;i<ticks;i++)g.update(mask)
    g.key(26);g.frame(54);g.touch_action(69,1192)
    assert.equal(g.lock_lane(),1)
    await page.evaluate(data=>sessionStorage.setItem('saved',data),Buffer.from(snapshot(g)).toString('base64'))
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    await tap('#deck [data-action="1"]')
    await page.waitForSelector('.task button')
    async function check(mode,hidden=true){
      await page.waitForTimeout(140)
      const result=await page.evaluate(yaw=>{
        const canvas=document.querySelector('#view canvas')
        const c=canvas.getBoundingClientRect()
        const ctx=canvas.getContext('2d')
        function gold(x,y,w,h){
          const rgba=ctx.getImageData(2*x,2*y,2*w,2*h).data
          let count=0
          for(let i=0;i<rgba.length;i+=4)
            if(rgba[i]>150 && rgba[i+1]>105 && rgba[i+2]<150)count++
          return count
        }
        // Both approaches stay pinned to the upper edge. Search for both
        // gold corners strictly below the obstructing DOM element.
        const button=document.querySelector(yaw?'.task button':'#fullscreen').getBoundingClientRect()
        const end=window.tapeEnd()
        const y=Math.max(95,Math.ceil(360*(button.bottom-c.top)/c.height),yaw===19?0:end+1)
        const x=yaw===19?486:yaw?422:315
        return {height:button.height,y,end,brackets:[gold(x-24,y,10,9),gold(x+14,y,10,9)],
          label:gold(x-25,y-18,50,10)}
      },yaw)
      await page.screenshot({path:'build/piper-'+yaw+'-'+mode+'.png'})
      assert.ok(!hidden || result.height>=44)
      assert.ok(result.brackets.every(n=>n>10),JSON.stringify(result))
      // At yaw 13 the tape still occupies the name slot after the
      // signal disappears. Farther right the label must return.
      assert.equal(result.label>40,!hidden && yaw===19,mode+' '+JSON.stringify(result))
      assert.match(await page.locator('[data-action="1121"]').innerText(),/PIPER 02/)
      assert.match(await page.locator('#patrol').innerText(),yaw?/↗ Up right/:/↑ Up/)
    }
    await check('normal')
    if(yaw){
      // Change only the signal footprint. No camera, viewport or scene change.
      const sheet=await page.addStyleTag({content:'.task {display:none!important}'})
      await check('clear',false)
      await sheet.evaluate(el=>el.remove())
      await check('restored')
    }
    await tap('.lens')
    await check('wide')
    await tap('.lens')
  }
  console.log('PASS offline PIPER brackets and direction below Fullscreen and the live signal')
}
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  if(process.argv.includes('--pole')){
    await polarLabels()
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--piper')){
    await piperLabels()
    assert.deepEqual(errors,[])
  }else await mixedHolds()
}finally{await browser.close()}

async function mixedHolds(){
  for(const id of [2,51,15,15])await tap('#deck [data-action="'+id+'"]')
  await page.waitForSelector('#shell[data-mode=flight]')
  // Turn away from the destination with one real finger. Rotate the screen
  // with the target still behind the left shoulder, including the tight crop.
  const cdp=await page.context().newCDPSession(page)
  const send=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:146,id:1}]})
  await send('touchStart',155)
  await send('touchMove',235)
  await page.waitForFunction(()=>parseInt(document.querySelectorAll('.readings b')[3].innerText)>=115)
  await send('touchEnd',0)
  await cdp.detach()
  await page.waitForTimeout(450)
  async function checkPort(){
    const cue=page.locator('#patrol')
    assert.match(await cue.innerText(),/Port · ← Aft left/)
    assert.equal(await cue.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
    }),true)
  }
  for(const [w,h] of sizes){
    await resize(w,h)
    await checkPort()
    await tap('.focus-view')
    await checkPort()
    await page.screenshot({path:'build/port-aft-'+w+'.png'})
    await tap('.focus-view')
    if(w<h){await tap('.lens');await checkPort();await tap('.lens')}
  }
  await page.addInitScript(()=>localStorage.clear())
  for(const [w,h] of sizes){
    // Restart pointed down the lane. Prolonged thrust toward the aft
    // bulkhead would test collision response instead of a held input.
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    for(const id of [2,51,15,15])await tap('#deck [data-action="'+id+'"]')
    await resize(w,h)
    await hold('KeyW','.focus-view')
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await hold('KeyW','.inspect-view')
    await tap('.inspect-view')
    assert.equal((await mode())[2],true)
    await tap('.resume-view')
    await tap('.focus-view')
    if(w<h){
      await hold('KeyD','.lens')
      await tap('.lens')
      assert.match((await mode())[0],/wide/)
      await tap('.lens')
    }
    await hold('KeyW','#fullscreen')
    await tap('#fullscreen')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await down('KeyW')
    await page.evaluate(()=>document.exitFullscreen())
    await page.waitForFunction(()=>document.querySelector('#fullscreen').textContent==='Fullscreen')
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await up('KeyW')
    await tap('.focus-view')
  }
  for(const event of ['blur','orientationchange']){
    await down('ArrowUp')
    await page.evaluate(name=>window.dispatchEvent(new Event(name)),event)
    await tap('.focus-view')
    assert.match((await mode())[0],/scenic/)
    await up('ArrowUp')
    await tap('.focus-view')
  }
  // An unrelated command must never take ownership of the helm.
  await down('KeyT')
  await tap('.focus-view')
  assert.match((await mode())[0],/scenic/)
  await up('KeyT')
  assert.deepEqual(errors,[])
  console.log('PASS offline port direction in 10 crops, mixed holds, release, fullscreen exit, blur and rotation')
}
