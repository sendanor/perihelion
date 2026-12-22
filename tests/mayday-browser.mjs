// Generate build/mayday.sav with node tests/mayday.mjs --fixtures.
// Use real key and tap events after disconnecting. Only read durable bytes.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function flight(mobile){
  const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>errors.push(e.message))
  const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(100)}
  const press=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await page.waitForTimeout(150)}
  const ready=async()=>{await page.waitForSelector('#status',{state:'hidden'});await page.waitForTimeout(350)}
  const state=async(s,fuel)=>{
    await page.waitForFunction(([s,fuel])=>{
      const raw=atob(localStorage.getItem('sunwake.flight')||'')
      if(raw.charCodeAt(28)!==7)return false
      const dv=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
      return dv.getUint32(dv.byteLength-72,true)===s && dv.getUint32(100,true)===fuel
    },[s,fuel])
  }
  async function check(name){
    for(const [width,height] of mobile?sizes:[[1280,720]]){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(320)
      await page.screenshot({path:'build/aid-'+name+'-'+width+'.png'})
      if(!mobile)continue
      const errors=await page.locator('#deck button,#deck .brief,#deck .readings,#patrol').evaluateAll(nodes=>nodes.flatMap(b=>{
        const r=b.getBoundingClientRect()
        if(!r.width)return []
        const blocked=b.tagName==='BUTTON'&&(r.width<44||r.height<44||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)
        return blocked||r.x<0||r.right>innerWidth+.5||r.y<0||r.bottom>innerHeight+.5||
          b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1?[[b.innerText,r.width,r.height,b.scrollWidth,b.scrollHeight]]:[]
      }))
      assert.deepEqual(errors,[],name+' '+width+' '+JSON.stringify(errors))
    }
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(mobile)await press(4)
    else await page.locator('#view canvas').click({position:{x:210,y:552}})
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),mobile?press(9):page.locator('#view canvas').click({position:{x:570,y:408}})])
    await chooser.setFiles(resolve('build/mayday.sav'))
    await page.waitForTimeout(500)
    await check('dry')
    if(mobile){await press(1139);await press(1141)}
    else {await key('KeyY');await key('ArrowDown');await key('Enter')}
    await check('send')
    if(mobile){
      assert.match(await page.locator('.brief').innerText(),/MIST/)
      await press(1142)
    }else {await key('ArrowDown');await key('Enter')}
    await state(2,0)
    await page.reload()
    await ready()
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    if(mobile)await press(1)
    else await key('Enter')
    await state(3,0)
    if(mobile)await press(1139)
    else await key('KeyY')
    await check('offer')
    if(mobile){
      assert.match(await page.locator('.brief').innerText(),/1500[\s\S]*FREE/)
      await press(1144)
    }else {await key('ArrowDown');await key('ArrowDown');await key('Enter')}
    await state(4,0)
    await state(5,1500)
    if(mobile)await press(1139)
    else await key('KeyY')
    await check('done')
    assert.deepEqual(errors,[])
    console.log('PASS offline Mayday, cold intercept, consent and one transfer',mobile?'touch':'keyboard')
  }finally{await page.close()}
}
try{await Promise.all([flight(true),flight(false)])}finally{await browser.close()}
