// Run cross-sortie and orbit-crane with --fixtures. A hardware keyboard
// connected to a touch device must select only visible orbital actions.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(width,height,take){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const bytes=readFileSync('build/'+(take?'crane-return-1-2':'cross-nacre')+'.sav')
  const ore=excursionOffset(bytes)-4096-580+24
  const stock=bytes.readUInt32LE(ore)
  const target=take?1233:1231
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const key=name=>page.keyboard.press(name)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(5000)
  async function focused(id){
    await page.waitForFunction(id=>document.activeElement.matches('#deck [data-action="'+id+'"]:focus-visible'),id)
    assert(await button(id).evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.top>=0 && r.bottom<=innerHeight && getComputedStyle(el).outlineStyle!=='none' &&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
  }
  async function check(value){
    await page.waitForFunction(([p,n])=>{
      const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      return new DataView(bytes.buffer).getUint32(p,true)===n
    },[ore,value])
  }
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.locator('#status').waitFor({state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),bytes.toString('base64'))
  await page.context().setOffline(true)
  assert((await page.reload()).fromServiceWorker())
  await button(1).tap()
  await button(target).waitFor()
  await key('Tab')
  await focused(1110)
  await key('ArrowRight')
  await focused(target)
  await key('ArrowLeft')
  await focused(1110)
  await key('Tab')
  await focused(target)
  await check(stock)
  await page.screenshot({path:'build/crane-focus-'+width+'.png'})
  await key(take?'Space':'Enter')
  await button(target).waitFor({state:'detached'})
  const result=stock+(take?2:-3)
  await check(result)
  // The retired focus must not activate a replacement command.
  await key(take?'Enter':'Space')
  await focused(1110)
  await check(result)
  if(!take){
    await key('ArrowDown')
    await focused(1232)
    await key('Space')
    await button(1232).waitFor({state:'detached'})
    await check(result-2)
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS visible keyboard consent',width,height,target)
}
try{
  for(const [w,h] of [[320,568],[844,390],[390,844],[568,320]])await run(w,h,w===390||w===568)
}finally{await browser.close()}
