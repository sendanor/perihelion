// Run tests/weather.mjs --fixtures, then serve dist/ on GAME_URL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function play(width,height){
  const mobile=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(8000)
  page.on('pageerror',err=>errors.push(err.message))
  const wait=()=>page.waitForTimeout(170)
  const ready=async()=>{await page.waitForSelector('#status',{state:'hidden'});await wait()}
  const shot=async label=>page.screenshot({path:'build/weather-'+width+'-'+label+'.png'})
  const control=id=>page.locator(typeof id==='string'?id:'#deck [data-action="'+id+'"]')
  const show=async id=>{
    const loc=control(id)
    await loc.waitFor()
    const good=await loc.evaluate(b=>{
      const r=b.getBoundingClientRect()
      return r.width>=44&&r.height>=44&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&
        b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    })
    assert(good,'Unavailable touch control '+id+' at '+width+' '+JSON.stringify(await loc.boundingBox()))
  }
  const tap=async id=>{await show(id);await control(id).tap();await wait()}
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const start=async(name,prefix="weather")=>{
    await page.reload()
    await ready()
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),readFileSync('build/'+prefix+'-'+name+'.sav','base64'))
    await page.reload()
    await ready()
    if(mobile)await tap(1)
    else await key('Enter')
  }
  async function check(name){
    await shot(name)
    const badge=control('.ground-wind')
    assert.match(await badge.innerText(),/Lightning · \d+ m\/s/)
    await show(1131)
    const rect=await badge.boundingBox()
    assert(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height)
    for(const selector of ['.pad-range','.viewtools button','.switches button','.engines button','.pad','.notice']){
      for(const other of await page.locator(selector+':visible').all()){
        const b=await other.boundingBox()
        if(b)assert(rect.x+rect.width<=b.x||b.x+b.width<=rect.x||rect.y+rect.height<=b.y||b.y+b.height<=rect.y,
          'weather vs '+selector+' at '+width)
      }
    }
  }
  await page.goto(url)
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  if(process.argv.includes('--bases')){
    for(const name of ['thunder','snow']){
      await start(name,'base')
      if(mobile)await tap(1001)
      else{
        const b=await page.locator('#view canvas').boundingBox()
        await page.mouse.click(b.x+400*b.width/640,b.y+330*b.height/360)
      }
      await wait()
      if(mobile)await show(949)
      await shot(name+'-base')
      if(mobile)await tap(949)
      else await key('Escape')
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline weather inspection',width)
    await page.close()
    return
  }
  await start('berth')
  if(mobile){
    for(const id of [99,101,930,995,1182,1182])await tap(id)
    await shot('forecast')
    assert.equal(await control(1182).innerText(),'DEPART +20 MIN')
    for(const id of [931,932,933,1138,940,'.centre-globe'])await show(id)
    assert(await page.locator('#deck .brief').evaluate(el=>{
      const node=el.firstChild,match=/AT PAD\s+LIGHTNING\s+(?:1[1-9]|2[0-4])\s+M\/S/.exec(node.textContent)
      if(!match)return false
      const range=document.createRange()
      range.setStart(node,match.index)
      range.setEnd(node,match.index+match[0].length)
      const r=range.getBoundingClientRect(),b=el.getBoundingClientRect()
      return r.top>=b.top-1&&r.bottom<=b.bottom+1
    }),'Forecast clipped at '+width)
    await tap(932)
    await show(1131)
    if(process.argv.includes('--fly')){
      // No save injection after departure. The approach must stop fast
      // time in the storm, then let the pilot drive and board at this pad.
      await page.waitForSelector('[data-action="1131"].clear',{timeout:30000})
      await tap('.landing-time')
      await tap('.landing-time')
      await page.waitForFunction(()=>document.querySelector('.ground-wind')?.classList.contains('storm') &&
        document.querySelector('.landing-time')?.disabled,undefined,{timeout:100000})
      assert.match(await control('.landing-time').innerText(),/×1/)
      await shot('hazard')
      await page.waitForSelector('[data-action="970"]',{timeout:150000})
      await shot('landed')
      const data=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
      const p=data.length-4100+2304
      assert.equal(data.readUInt32LE(p+120),3)
      assert.equal(data.readUInt32LE(p+124),4157)
      assert.equal(data.readDoubleLE(p+48),1500)
      assert.equal(data.readUInt32LE(p+180)%144000>=72000,true)
      await tap(970)
      await shot('on-foot')
      assert.match(await control('.ground-wind').innerText(),/Lightning/)
      await tap(971)
      await show(970)
      assert.deepEqual(errors,[])
      await page.close()
      console.log('PASS offline Cape storm from the chart to touchdown, rover and back on board')
      return
    }
    await start('cape-2850')
    await check('controls')
    await tap('.focus-view')
    await check('view')
    await tap('.focus-view')
    if(width<height){await tap('.lens');await check('wide')}
    else assert.equal(await control('.lens').isVisible(),false)
  }else{
    await key('b')
    for(const [x,y] of [[420,161],[215,333],[540,58]]){
      const b=await page.locator('#view canvas').boundingBox()
      await page.mouse.click(b.x+x*b.width/640,b.y+y*b.height/360)
      await wait()
    }
    await key('t')
    await key('t')
    await shot('forecast')
    for(const name of ['cape-2850','cape-3200','coast-3200','cape-rover','coast-rover']){
      await start(name)
      await shot(name)
    }
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline weather',width)
  await page.close()
}
try{
  for(const [w,h] of process.argv.includes('--fly')?[[390,844]]:[...sizes,[1280,720]])await play(w,h)
}finally{await browser.close()}
