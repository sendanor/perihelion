// Play the home chart offline using only visible controls and real canvas input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const surveys=process.argv.includes('--surveys')
const berth=readFileSync(surveys?'build/patch-pair.sav':'build/land-berth.sav','base64')
const storage='sunwake.flight'
const surfaceRecords=bytes=>bytes.subarray(bytes.length-4100+2512,bytes.length-4100+3584)
async function ready(page){
  await page.waitForSelector('#status',{state:'hidden'})
  await page.waitForTimeout(210)
}
async function offline(page){
  await page.goto(url)
  await ready(page)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  await page.reload()
  await ready(page)
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),storage),null)
}
// Use the game's file picker. An export may contain more ship ticks than
// the fixture. The recipient must receive the actual downloaded bytes.
async function receive(page,buffer,open,pick){
  // Enable file chooser interception before the offline reload. Keep the
  // per-click wait as well, so only this import receives the file.
  page.on('filechooser',()=>{})
  await offline(page)
  await open()
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),pick()])
  await dialog.setFiles({name:'sunwake.sav',mimeType:'application/octet-stream',buffer})
  await page.waitForFunction(key=>localStorage.getItem(key)!==null,storage)
  const first=await page.evaluate(key=>localStorage.getItem(key),storage)
  assert.deepEqual(Buffer.from(first,'base64'),buffer)
  await page.reload()
  await ready(page)
  const cold=Buffer.from(await page.evaluate(key=>localStorage.getItem(key),storage),'base64')
  assert.deepEqual(surfaceRecords(cold),surfaceRecords(buffer),'both surveys and both bases')
}
async function exportSurveys(){
  const sender=await browser.newPage({viewport:{width:1280,height:720}})
  sender.setDefaultTimeout(10000)
  const press=async(x,y)=>{await sender.mouse.click(2*x,2*y);await sender.waitForTimeout(210)}
  try{
    await receive(sender,Buffer.from(berth,'base64'),()=>press(105,276),()=>press(285,204))
    await sender.keyboard.press('Enter')
    await sender.waitForTimeout(210)
    await sender.keyboard.press('Escape')
    await sender.waitForTimeout(210)
    const [download]=await Promise.all([sender.waitForEvent('download'),press(218,201)])
    assert.equal(download.suggestedFilename(),'sunwake.sav')
    const bytes=readFileSync(await download.path())
    assert.deepEqual(surfaceRecords(bytes),surfaceRecords(Buffer.from(berth,'base64')))
    return bytes
  }finally{await sender.close()}
}
async function check(mobile,transfer){
  const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(9000)
  const wait=()=>page.waitForTimeout(210)
  const key=async code=>{await page.keyboard.press(code);await wait()}
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const press=async id=>{await button(id).tap();await wait()}
  const client=mobile && await page.context().newCDPSession(page)
  const canvas=page.locator('#view canvas')
  const tap=async(x,y)=>{
    const b=await canvas.boundingBox()
    const pt=[b.x+b.width*(x+.4)/640,b.y+b.height*(y+.4)/360]
    if(mobile)await page.touchscreen.tap(...pt)
    else await page.mouse.click(...pt)
    await wait()
  }
  if(transfer){
    await receive(page,transfer,()=>mobile?press(4):tap(105,276),()=>mobile?press(9):tap(285,204))
    console.log('PASS offline survey export, import and cold restore',mobile?'phone':'desktop',transfer.length)
  }else{
    await offline(page)
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),berth)
    await page.reload()
    await ready(page)
  }
  if(mobile)await press(1)
  else await key('Enter')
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
    async function fly(slot){
      if(mobile)await press(1201)
      else await tap(387,287)
      await wait()
      const save=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const data=Buffer.from(save,'base64')
      assert.equal(data.readUInt32LE(data.length-4100+2424),1)
      assert.equal(data.readUInt32LE(data.length-4100+2488),65537)
      if(slot!==undefined){
        const offset=data.length-4100
        const point=Buffer.from(berth,'base64').subarray(offset+2512+24*slot,offset+2536+24*slot)
        assert.deepEqual(data.subarray(offset+2352,offset+2376),point,'the surveyed vector reaches the flight')
      }
      assert(data.readDoubleLE(data.length-4100+2368)<-9000)
      await page.reload()
      await page.waitForSelector('#status',{state:'hidden'})
      await wait()
      if(mobile){await press(1);await button(934).waitFor()}
      else await key('Enter')
      await page.screenshot({path:'build/pin-'+width+'-resumed.png'})
      if(process.argv.includes('--fly')){
        const recorded=(stage,automatic)=>page.waitForFunction(([expected,auto])=>{
          const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
          const state=new DataView(bytes.buffer,bytes.length-4100+2304)
          return state.getUint32(120,true)===expected && state.getUint32(112,true)===auto &&
            state.getUint32(124,true)>=90
        },[stage,automatic],{timeout:150000})
        const accelerate=async n=>{
          for(let i=0;i<n;i++)if(mobile){await page.locator('.landing-time').tap();await wait()}else await key('t')
        }
        await recorded(1,0)
        await accelerate(3)
        await recorded(1,1)
        await accelerate(2)
        await recorded(3,1)
        const bytes=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
        const f=bytes.length-4100+2304
        const range=Math.hypot(...[0,8,16].map(k=>bytes.readDoubleLE(f+k)-bytes.readDoubleLE(f+48+k)))
        assert(range<(slot===undefined?1:0.1))
        if(slot!==undefined){
          const original=Buffer.from(berth,'base64')
          assert.deepEqual(bytes.subarray(f+208,f+256),original.subarray(f+208,f+256))
          assert.deepEqual(bytes.subarray(f+256,f+1280),original.subarray(f+256,f+1280))
          if(mobile)assert.equal(await button(1208).innerText(),'AT SITE '+(slot?'B':'A'))
        }
        await wait()
        await page.screenshot({path:'build/pin-'+width+'-contact.png'})
        console.log('PASS offline contact',width,'tick',bytes.readUInt32LE(f+124),'error',range)
      }
    }
    await checkLayout('chart')
    if(mobile)await press(1200)
    else await key('m')
    await checkLayout('local')
    if(surveys){
      const before=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      for(const [id,x] of [[1206,1986],[1207,2014]]){
        if(mobile)assert.equal((await button(id).innerText()).trim(),'SURVEY '+(id===1206?'A':'B'))
        if(mobile)await press(id)
        else await tap(id===1206?390:530,213)
        await checkLayout('log-'+id)
        if(mobile){
          assert.match(await page.locator('#deck .brief').innerText(),id===1206?/SURVEY A/:/SURVEY B/)
          assert.match(await page.locator('#deck .brief').innerText(),new RegExp('XYZ M\\s*'+x,'i'))
          assert.equal(await button(1201).count(),1)
        }
        assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
      }
      if(mobile){
        await tap(153,170)
        assert.match(await page.locator('#deck .brief').innerText(),/FREE PIN/)
        await press(1207)
        assert.match(await page.locator('#deck .brief').innerText(),/SURVEY B/)
      }
      if(process.argv.includes('--fly')&&(width===844||!mobile)){
        // Touch takes B, desktop switches back to A. Read the actual saved
        // target before resuming the powered approach in an offline tab.
        if(!mobile)await tap(390,213)
        await fly(mobile?1:0)
      }else if(mobile)await press(1204)
      else await tap(540,59)
      console.log('PASS offline A and B survey selection',width,height)
      continue
    }
    if(mobile)assert.match(await page.locator('#deck .brief').innerText(),/CONTROL\s*COAST/i)
    if(mobile){
      const b=await canvas.boundingBox()
      const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{
        x:b.x+b.width*(x+.4)/640,y:b.y+b.height*170.4/360,id:1
      }]:[]})
      await touch('touchStart',64)
      await touch('touchMove',244)
      await touch('touchEnd')
      await wait()
    }else for(let i=0;i<4;i++)await key('ArrowRight')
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
      await fly()
    }else{
      await press(1204)
      await page.locator('#deck .centre-globe').tap()
      await wait()
    }
    console.log('PASS offline chart, pin, wet refusal and far side',width,height)
  }
  if(surveys){
    const read=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const expected=readFileSync('build/patch-pair.sav')
    const records=bytes=>bytes.subarray(bytes.length-4100+2512,bytes.length-4100+2560)
    const resume=async()=>{
      await page.reload()
      await page.waitForSelector('#status',{state:'hidden'})
      await wait()
      if(mobile)await press(1)
      else await key('Enter')
    }
    for(const [width,height,file,letter] of mobile?
      [[320,568,'far','A'],[568,320,'log-b','B'],[390,844,'log-b','B'],[844,390,'far','A']]:
      [[1280,720,'log-b','B']]){
      await page.setViewportSize({width,height})
      // An unload may save the old ship. Supply the selected contact only
      // at boot, then reload again using just the game's persistent save.
      await page.addInitScript(()=>{
        const entry=sessionStorage.getItem('new-landing')
        if(entry)localStorage.setItem('sunwake.flight',entry)
        sessionStorage.removeItem('new-landing')
      })
      await page.evaluate(bytes=>sessionStorage.setItem('new-landing',bytes),
        readFileSync('build/patch-'+file+'.sav','base64'))
      await resume()
      if(mobile){
        assert.equal(await button(1205).innerText(),'LOG SITE '+letter)
        const r=await button(1205).boundingBox()
        assert(r.height>=44 && r.width>=44 && r.y+r.height<=height)
        await press(1205)
        const receipt=button(1208)
        assert(await receipt.isDisabled())
        assert.equal(await receipt.innerText(),'AT SITE '+letter)
        assert.deepEqual(await receipt.boundingBox(),r)
        await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
      }else{
        await tap(96,338)
        await tap(96,338)
      }
      await wait()
      const saved=await read()
      const pair=Buffer.from(records(expected))
      if(letter==='A')pair.fill(0,24)
      assert.deepEqual(records(saved),pair)
      assert.equal(saved.readUInt32LE(saved.length-4100+2424),3)
      await resume()
      if(mobile)assert.equal(await button(1208).innerText(),'AT SITE '+letter)
      assert.deepEqual(records(await read()),pair)
      await page.screenshot({path:'build/pin-receipt-'+width+'.png'})
      console.log('PASS offline contact, duplicate tap and cold log',letter,width,height)
    }
    const overlap=readFileSync('build/patch-overlap.sav')
    await page.evaluate(bytes=>sessionStorage.setItem('new-landing',bytes),overlap.toString('base64'))
    await resume()
    if(mobile){
      assert.equal(await button(1208).innerText(),'AT SITE B')
      assert(await button(1208).isDisabled())
    }else await tap(96,338)
    assert.deepEqual(records(await read()),records(overlap))
    await page.screenshot({path:'build/pin-overlap-'+(mobile?'phone':'desktop')+'.png'})
    console.log('PASS offline manual touchdown within both survey circles')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  const transfer=surveys?await exportSurveys():null
  await check(true,transfer)
  await check(false,transfer)
}finally{await browser.close()}
