// Verify the actual scale marks under the moving nose index on both
// sides of north. Read game pixels before browser resampling, then map
// their full area to CSS coordinates and check clipping and controls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {snapshot} from './game-io.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/game.wasm'))).exports
g.boot(0)
for(let i=0;i<4;i++){g.frame(0);g.key(1)}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(9000)
  const wait=()=>page.waitForTimeout(300)
  const tap=async selector=>{await page.locator(selector).tap();await wait()}
  await page.goto(process.env.GAME_URL)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.addInitScript(()=>{
    localStorage.setItem('sunwake.flight',sessionStorage.getItem('north'))
    const instantiate=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      window.pixels=()=>new Uint32Array(result.instance.exports.memory.buffer,65536,640*360)
      return result
    }
  })
  const tilt=process.argv.includes('--tilt')?(process.argv.includes('--one')?1:2):0
  if(tilt){
    for(let i=0;i<1650;i++)g.update(4)
    for(let i=0;i<tilt;i++)g.update(32)
    for(let i=0;i<36;i++)g.update(0)
  }
  for(const heading of tilt?[0,359]:[359,0]){
    if(!tilt||heading)g.update(heading?1:2)
    for(let i=0;i<18;i++)g.update(0)
    assert.equal(new DataView(g.memory.buffer).getInt32(96,true),heading)
    assert.equal(new DataView(g.memory.buffer).getInt32(164,true),tilt)
    await page.evaluate(b=>sessionStorage.setItem('north',b),Buffer.from(snapshot(g)).toString('base64'))
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    await tap('[data-action="1"]')
    await page.waitForSelector('#shell[data-mode=flight]')
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
      await page.setViewportSize({width,height})
      await wait()
      async function check(name){
        const result=await page.evaluate(heading=>{
          const pixels=window.pixels()
          const c=document.querySelector('#view canvas').getBoundingClientRect()
          const v=document.querySelector('#view').getBoundingClientRect()
          const covers=[...document.querySelectorAll('.viewtools button,.task,.helm button,.pad,#patrol')]
            .map(el=>el.getBoundingClientRect()).filter(b=>b.width)
          function clear(x,y){
            const l=c.left+x*c.width/640,t=c.top+y*c.height/360,r=l+c.width/640,b=t+c.height/360
            return l>=v.left&&r<=v.right&&t>=v.top&&b<=v.bottom&&
              !covers.some(a=>r>a.left&&l<a.right&&b>a.top&&t<a.bottom)
          }
          for(let top=40;top<160;top++){
            const index=Array.from({length:30},(_,i)=>[319+i%3,top+Math.floor(i/3)])
            if(!index.every(([x,y])=>pixels[y*640+x]===0xff398bff))continue
            for(let step=9;step>=2;step--){
              const points=index.slice()
              for(let i=-10;i<=10;i++){
                const x=320+i*step-Math.round(heading%5*step/5)
                // The original nine-pixel scale uses two pixels per degree.
                const tick=step===9?320+i*step-2*(heading%5):x
                if(Math.abs(tick-320)<=1)continue
                const height=(72+i+Math.floor(heading/5))%3===0?5:2
                for(let j=0;j<height;j++)points.push([tick,top+4+j])
              }
              if(points.slice(30).every(([x,y])=>pixels[y*640+x]===0xffdcc2a6))
                return {top,step,hidden:points.filter(([x,y])=>!clear(x,y)).length}
            }
          }
        },heading)
        if(heading===359)await page.screenshot({path:'build/compass-'+width+'-'+name+'.png'})
        assert.equal(result?.hidden,0,JSON.stringify({heading,width,name,result}))
      }
      await check('controls')
      await tap('.focus-view');await check('view')
      await tap('#fullscreen');await check('fullscreen')
      await page.evaluate(()=>document.exitFullscreen());await wait()
      await tap('.focus-view')
      if(width<height){await tap('.lens');await check('wide');await tap('.lens')}
    }
    console.log('PASS compass at',heading,'pitch',tilt,'in four offline phone layouts')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
