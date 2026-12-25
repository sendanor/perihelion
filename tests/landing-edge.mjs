// Start with tests/weather.mjs --fixtures. Freeze only simulation ticks
// after entering the cockpit so every crop uses the same manual approach.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {snapshot,continueSave} from './game-io.mjs'
import {flight,stage} from './lander-state.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const code=new WebAssembly.Module(readFileSync('build/game.wasm'))
function approach(cape){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,readFileSync('build/weather-'+(cape?'cape':'coast')+'-3200.sav'))
  g.touchUI.value=1
  g.frame(0)
  g.touch_action(49,934)
  for(let i=0;i<(cape?420:360);i++){
    const [x,y,z,a,b,c]=flight(g),r=Math.hypot(x,y,z)
    const limit=Math.min(cape?0:7,0.2*((cape?29:39)-(r-10000)))
    g.update(10|((x*a+y*b+z*c)/r<limit?128:0))
  }
  assert.equal(stage(g),1)
  return Buffer.from(snapshot(g)).toString('base64')
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const wait=()=>page.waitForTimeout(300)
  const tap=async selector=>{await page.locator(selector).tap();await wait()}
  const ready=()=>page.waitForSelector('#status',{state:'hidden'})
  await page.goto(process.env.GAME_URL)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.addInitScript(()=>{
    const saved=sessionStorage.getItem('approach')
    if(saved)localStorage.setItem('sunwake.flight',saved)
    const instantiate=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance.exports
      window.gamePixels=()=>new Uint32Array(g.memory.buffer,65536,640*360)
      return {...result,instance:{exports:{...g,update(keys){
        if(g.scene.value!==49)g.update(keys)
      }}}}
    }
  })
  async function check(name){
    await wait()
    const result=await page.evaluate(()=>{
      const canvas=document.querySelector('#view canvas')
      const r=canvas.getBoundingClientRect(),v=canvas.parentElement.getBoundingClientRect()
      const covers=[...document.querySelectorAll('.viewtools button,.pad-range,.ground-wind,.engines button,.pad,.notice')]
        .map(el=>el.getBoundingClientRect()).filter(b=>b.width)
      const pixels=window.gamePixels()
      for(let y=60;y<270;y++)for(let x=0;x<604;x++){
        const color=pixels[y*640+x]
        if(color!==0xff398bff&&color!==0xff72bdff)continue
        const corners=[[0,0],[36,0],[0,26],[36,26]]
        if(!corners.every(([a,b])=>pixels[(y+b)*640+x+a]===color))continue
        const left=r.left+x*r.width/640,right=left+37*r.width/640
        const top=r.top+y*r.height/360,bottom=top+27*r.height/360
        const inside=left>=v.left&&right<=v.right&&top>=v.top&&bottom<=v.bottom
        return {x,y,inside,clear:!covers.some(b=>left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top)}
      }
    })
    if(name==='Wide'||name==='Rotate 568')await page.screenshot({path:'build/landing-edge-'+name.replace(' ','-')+'.png'})
    if(!result?.inside||!result.clear)await page.screenshot({path:'build/edge-fail.png'})
    assert(result?.inside&&result.clear,name+' '+JSON.stringify(result))
  }
  for(const cape of [true,false]){
    const bytes=approach(cape)
    await page.evaluate(b=>sessionStorage.setItem('approach',b),bytes)
    await page.reload();await ready();await tap('[data-action="1"]')
    await tap('.lens')
    assert.match(await page.locator('.ground-wind').innerText(),cape?/Lightning/:/Snow/)
    await check('Wide')
    await tap('.focus-view');await check('View')
    await tap('#fullscreen');await check('Fullscreen')
    await page.evaluate(()=>document.exitFullscreen())
    // Rotate while the helm is hidden. Restoring it may move the
    // weather strip and stick without resizing the canvas or toolbar.
    for(const [width,height] of [[568,320],[320,568],[844,390],[390,844],[320,568]]){
      await page.setViewportSize({width,height})
      await check('Compact rotation '+width)
      await tap('.focus-view');await check('Restore '+width)
      await tap('.focus-view');await check('Hide '+width)
    }
    await tap('.focus-view')
    for(const [width,height] of [[568,320],[390,844],[844,390],[320,568]]){
      await page.setViewportSize({width,height})
      await check('Rotate '+width)
      await tap('.focus-view');await check('View '+width);await tap('.focus-view')
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
    console.log('PASS',cape?'Cape':'Coast','four corners clear of weather, tools and helm')
  }
}finally{await browser.close()}
