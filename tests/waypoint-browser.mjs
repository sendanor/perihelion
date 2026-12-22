// Play the home chart offline using only visible controls and real canvas input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const berth=readFileSync('build/land-berth.sav','base64')
async function check(mobile){
  const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(9000)
  const wait=()=>page.waitForTimeout(210)
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const press=async id=>{await button(id).tap();await wait()}
  const canvas=page.locator('#view canvas')
  const tap=async(x,y)=>{
    const b=await canvas.boundingBox()
    const pt=[b.x+b.width*(x+.4)/640,b.y+b.height*(y+.4)/360]
    if(mobile)await page.touchscreen.tap(...pt)
    else await page.mouse.click(...pt)
    await wait()
  }
  await page.goto(url)
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(s=>{localStorage.setItem('sunwake.flight',s);return navigator.serviceWorker.ready.then(()=>true)},berth)
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('#status',{state:'hidden'})
  await wait()
  await key('Enter')
  if(mobile)for(const id of [99,101,930])await press(id)
  else {await key('b');await tap(420,161);await tap(215,333)}
  for(const [width,height] of mobile?[[320,568],[568,320],[390,844],[844,390]]:[[1280,720]]){
    await page.setViewportSize({width,height})
    await wait()
    async function checkLayout(name){
      await page.screenshot({path:'build/pin-'+width+'-'+name+'.png'})
      if(!mobile)return
      const clipped=await page.locator('#deck .choices button').evaluateAll(items=>items.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.height<44||r.width<44||r.top<0||r.bottom>innerHeight+.01||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||b.scrollWidth>b.clientWidth
      }).map(b=>b.textContent))
      assert.deepEqual(clipped,[],name+' '+width)
    }
    await checkLayout('chart')
    if(mobile)await press(1200)
    else await key('m')
    await checkLayout('local')
    if(mobile)assert.match(await page.locator('#deck .brief').innerText(),/CONTROL\s*COAST/i)
    for(let i=0;i<4;i++)await key('ArrowRight')
    await tap(154,170)
    await checkLayout('water')
    if(mobile)assert.equal(await button(1201).count(),0)
    await tap(90,170)
    await checkLayout('far')
    if(mobile){
      assert.match(await page.locator('#deck .brief').innerText(),/PLANETARY/i)
      await button(1201).waitFor()
    }
    if(width===844||!mobile){
      if(mobile)await press(1201)
      else await tap(387,287)
      await wait()
      const save=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const data=Buffer.from(save,'base64')
      assert.equal(data.readUInt32LE(data.length-4100+2424),1)
      assert.equal(data.readUInt32LE(data.length-4100+2488),65537)
      assert(data.readDoubleLE(data.length-4100+2368)<-9000)
      await page.reload()
      await page.waitForSelector('#status',{state:'hidden'})
      await wait()
      await key('Enter')
      if(mobile)await button(934).waitFor()
      await page.screenshot({path:'build/pin-'+width+'-resumed.png'})
    }else{
      await press(1204)
      await page.locator('#deck .centre-globe').tap()
      await wait()
    }
    console.log('PASS offline chart, pin, wet refusal and far side',width,height)
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{await check(true);await check(false)}finally{await browser.close()}
