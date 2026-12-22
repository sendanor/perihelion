// Generate both saves with tests/polar-profile.mjs. Observe the actual
// terrain basis after presentation, without stepping the simulator in JS.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,legacy){
  const mobile=width<1000
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const instantiate=WebAssembly.instantiate
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      const g=result.instance?.exports
      if(g?.scene){
        const frames=window.orientations=[]
        const memory=g.memory.buffer
        const status=new Uint32Array(memory,7102424,2)
        const right=new Float64Array(memory,20024,3)
        window.titleDrawn=()=>g.scene.value===0 && g.actionCount.value>0
        const observe=()=>{
          if(g.scene.value===49 && g.actionCount.value && status[1]!==frames.at(-1)?.tick){
            frames.push({tick:status[1],stage:status[0],right:Array.from(right)})
          }
          requestAnimationFrame(observe)
        }
        requestAnimationFrame(observe)
      }
      return result
    }
  })
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  const save=readFileSync('build/grid-'+(legacy?'legacy':'entry')+'.sav')
  const base=save.length-4100+2304
  assert.equal(save.readUInt32LE(base+124),11330)
  const x=save.readDoubleLE(base),z=save.readDoubleLE(base+16)
  await page.evaluate(async data=>{
    await navigator.serviceWorker.ready
    localStorage.setItem('sunwake.flight',data)
  },save.toString('base64'))
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForFunction(()=>window.titleDrawn?.())
  if(mobile)await page.locator('#deck [data-action="1"]').tap()
  else await page.keyboard.press('Enter')
  await page.waitForFunction(()=>window.orientations?.at(-1)?.stage===3)
  if(mobile){
    await page.waitForFunction(()=>document.querySelector('.landing-data')?.textContent.includes('CONTACT M/S'))
    const fits=await page.locator('.landing-data div').evaluateAll(fields=>
      fields.every(el=>el.scrollWidth<=el.clientWidth+1))
    assert(fits,'contact gauge overflow at '+width)
  }
  const frames=await page.evaluate(()=>window.orientations)
  // Chrome may simulate several ticks before presenting the first frame.
  // Compare every presented frame to the incoming meridian in the save.
  assert(frames[0].tick>=11330&&frames[0].tick<11360)
  assert.equal(frames.at(-1).tick,11498)
  assert(frames.length>4)
  const axis=[-x,0,z].map(n=>n*.875/Math.hypot(x,z))
  for(const {tick,right} of frames){
    assert(Math.abs(Math.hypot(...right)-.875)<2e-6,'scale at '+tick)
    const cosine=axis.reduce((sum,n,i)=>sum+n*right[i],0)/(.875**2)
    assert(cosine>.999,'compass turned at '+tick)
  }
  assert.deepEqual(errors,[])
  await page.screenshot({path:'build/polar-'+width+'-'+Number(legacy)+'.png'})
  console.log('PASS polar crossing offline',width,height,legacy?'legacy':'current',frames.length,'frames')
  await page.close()
}
try{
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
    for(const legacy of [false,true])await run(w,h,legacy)
  }
}finally{await browser.close()}

