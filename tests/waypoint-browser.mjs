// Play the home chart offline using only visible controls and real canvas input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const camps=process.argv.includes('--camps')
const surveys=camps||process.argv.includes('--surveys')
const kind=camps?'PAD':'SURVEY'
const berth=readFileSync(camps?'build/camp-port.sav':surveys?'build/patch-pair.sav':'build/land-berth.sav','base64')
const storage='sunwake.flight'
function surfaceRecords(bytes){
  const at=excursionOffset(bytes)
  const legacy=bytes.subarray(at+2512,at+3584)
  return bytes[28]===9?Buffer.concat([legacy,bytes.subarray(-1032,-8)]):legacy
}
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
async function check(mobile,transfer,shortReturn=false){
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
  async function checkBuilt(site,count){
    if(!mobile){
      const report=await canvas.getAttribute('aria-description')
      assert(report.includes('PAD '+site+' BUILT '+count+' OF '+count),report)
      return
    }
    const note=page.locator('#deck .notice')
    const expected='PAD '+site+' · BUILT '+count+' OF '+count
    assert((await note.innerText()).includes(expected),await note.innerText())
    assert(await note.evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1),await note.innerText())
  }
  async function checkTitle(name){
    if(!mobile)return
    const site=page.locator('#view .works-title')
    // Autosave can precede the next drawn map. Wait for the new WATT title.
    await site.filter({hasText:name}).waitFor()
    assert.equal(await site.innerText(),name)
    assert(await site.evaluate(el=>{
      const r=el.getBoundingClientRect(),v=el.parentElement.getBoundingClientRect()
      return r.left>=v.left && r.right<=v.right && r.top>=v.top && r.bottom<=v.bottom
        && getComputedStyle(el).pointerEvents==='none'
    }))
  }
  async function quietContinue(start){
    async function verifyStart(){
      if(start)assert.equal(await page.evaluate(k=>localStorage.getItem(k),storage),start.toString('base64'))
    }
    if(mobile){
      for(const id of [4,10,10,12])await press(id)
      for(const id of [10,12])assert.match(await button(id).innerText(),/off/i)
      await press(6)
      await verifyStart()
      await press(1)
    }else{
      // Desktop settings are HD canvas text. Capture the latest value of each row.
      await canvas.evaluate(el=>{
        const ctx=el.getContext('2d'),draw=ctx.fillText
        el.settings={}
        ctx.fillText=function(text,...args){
          if(/^(AUDIO|AMBIENT MOTION) /.test(text))el.settings[text.split(' ')[0]]=text
          return draw.call(this,text,...args)
        }
        el.restoreText=()=>{ctx.fillText=draw}
      })
      for(const k of ['ArrowDown','ArrowDown','ArrowDown','ArrowDown','Enter','Enter','Enter','ArrowDown','Enter'])await key(k)
      const settings=await canvas.evaluate(el=>{el.restoreText();return Object.values(el.settings).join(' ')})
      assert.match(settings,/AUDIO .{0,3}OFF/)
      assert.match(settings,/AMBIENT MOTION .{0,3}OFF/)
      await key('Escape')
      await verifyStart()
      await key('Enter')
    }
  }
  if(process.argv.includes('--trial')){
    const name=mobile?'return-1-200':'return-0-200'
    const bytes=readFileSync('build/'+name+'.sav')
    const root=process.env.TRIAL_URL
    assert(root,'Serve the unpacked study archive and set TRIAL_URL to its root')
    const startPage=new URL('start.html',root).href
    const guard=await browser.newPage()
    try{
      await guard.goto(startPage)
      if(mobile)await guard.evaluate(k=>localStorage.setItem(k,'existing'),storage)
      else await guard.route('**/cases/1.sav',route=>route.fulfill({body:bytes.subarray(1)}))
      await guard.getByRole('button',{name:'Case 1'}).click()
      await guard.getByText(mobile?/Save already present/:/Wrong case file/).waitFor({timeout:5000})
      assert.equal(await guard.evaluate(k=>localStorage.getItem(k),storage),mobile?'existing':null)
    }finally{await guard.close()}
    await page.goto(startPage)
    await page.getByRole('button',{name:mobile?'Case 2':'Case 1'}).click()
    await page.waitForURL(new URL('dist/',root).href)
    await ready(page)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    for(const delay of [200,2000]){
      await page.waitForTimeout(delay)
      await page.reload()
      await ready(page)
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),storage),bytes.toString('base64'))
    }
    const cdp=client||await page.context().newCDPSession(page)
    await cdp.send('Emulation.setEmulatedVisionDeficiency',{type:'achromatopsia'})
    await quietContinue(bytes)
    const expected=mobile?'PAD B':'PAD A'
    const report=mobile?page.locator('#deck .notice'):canvas
    await page.waitForFunction(({mobile,expected})=>{
      const text=mobile?document.querySelector('#deck .notice')?.innerText:
        document.querySelector('#view canvas')?.getAttribute('aria-description')
      return text?.includes(expected)&&text.includes('LANDED')
    },{mobile,expected},{timeout:60000})
    const text=mobile?await report.innerText():await report.getAttribute('aria-description')
    assert.match(text,/SITE WORKS OR LIFT OFF/)
    const final=Buffer.from(await page.evaluate(k=>localStorage.getItem(k),storage),'base64')
    assert.deepEqual(surfaceRecords(final).subarray(-1024),surfaceRecords(bytes).subarray(-1024))
    assert.equal(final.readUInt32LE(excursionOffset(final)+2424),3)
    assert.deepEqual(errors,[])
    console.log('PASS offline trial exact start, cold approach and landing',expected)
    await page.close()
    return
  }
  // TODO(M01d): Compare stowed-helm landing projections on physical phones.
  if(process.argv.includes('--wide-return')){
    if(mobile){
      await offline(page)
      // Hold the first landing frame for like-for-like crops. The DOM
      // controls and orientation changes remain real browser events.
      await page.addInitScript(bytes=>{
        localStorage.setItem('sunwake.flight',bytes)
        const raf=requestAnimationFrame.bind(window)
        let previous
        window.requestAnimationFrame=fn=>raf(time=>{
          if(!document.querySelector('#shell[data-page="49"] .landing-time'))previous=time
          fn(previous)
        })
      },readFileSync('build/return-1-30.sav','base64'))
      for(const [width,height] of [[320,568],[390,844]]){
        await page.setViewportSize({width,height})
        await page.reload()
        await ready(page)
        await press(1)
        const lens=page.locator('.viewtools .lens'),focus=page.locator('.focus-view')
        const geometry=()=>canvas.evaluate(c=>{
          const v=c.parentElement.getBoundingClientRect(),r=c.getBoundingClientRect()
          // Compare the crop in layout units, ignoring subpixel transform noise.
          const crop=[v.width,v.height,r.width,r.height,r.x-v.x,r.y-v.y]
          return {crop:crop.map(n=>Math.round(n*64)/64),image:c.toDataURL()}
        })
        const normal=await geometry()
        await lens.tap()
        await wait()
        const wide=await geometry()
        assert(wide.image!==normal.image,'Wide needs a distinct projection')
        assert(Math.abs(wide.crop[2]-width*1.6)<1)
        assert(Math.abs(wide.crop[1]-width*.6349)<1)
        for(const state of ['Controls','View']){
          await focus.tap()
          await wait()
          assert.equal(await focus.innerText(),state.toUpperCase())
          const current=await geometry()
          assert.deepEqual(current.crop,wide.crop)
          assert(current.image===wide.image)
          await page.screenshot({path:'build/return-wide-'+width+'-'+state+'.png'})
          if(state==='Controls'){
            await page.setViewportSize({width:height,height:width})
            await wait()
            assert((await geometry()).image===normal.image,'restore landscape projection')
            await page.setViewportSize({width,height})
            await wait()
            assert.deepEqual((await geometry()).crop,wide.crop)
          }
        }
        await lens.tap()
        await wait()
        const restored=await geometry()
        assert.deepEqual(restored.crop,normal.crop)
        assert(restored.image===normal.image)
        console.log('PASS offline wide return, compact controls and rotation',width)
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(process.argv.includes('--impact')){
    await offline(page)
    const start=readFileSync('build/camp-impact-approach.sav','base64')
    // Seed after the outgoing page's final save, only for the approach.
    await page.addInitScript(()=>{
      const fixture=sessionStorage.getItem('impact')
      if(fixture)localStorage.setItem('sunwake.flight',fixture)
      sessionStorage.removeItem('impact')
    })
    for(const [width,height] of mobile?[[320,568],[568,320],[390,844],[844,390]]:[[1280,720]]){
      await page.setViewportSize({width,height})
      await page.evaluate(b=>sessionStorage.setItem('impact',b),start)
      for(const [kind,text] of [['Danger','HIT AN OUTPOST MODULE'],['Info','RESCUE TUG STANDING BY']]){
        await page.reload()
        await ready(page)
        if(mobile)await press(1)
        else await key('Enter')
        const note=page.locator('.feedback[data-kind="'+kind+'"]').filter({hasText:text})
        await note.waitFor({state:'attached'})
        assert.equal(await note.getAttribute('role'),'status')
        if(mobile){
          await button(937).waitFor()
          for(const el of [note,button(937)])assert(await el.evaluate(n=>{
            const r=n.getBoundingClientRect()
            return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>=44&&
              n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1
          }),kind+' '+width+' '+await el.innerText())
        }
        await page.screenshot({path:'build/impact-'+width+'-'+kind+'.png'})
        await wait()
      }
      console.log('PASS offline outpost impact and restored rescue',width)
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(process.argv.includes('--readout')){
    // Cold start each saved approach without a network or pointer on desktop.
    // Use real settings and browser grayscale. Check the browser accessibility
    // tree as well as visible text, separately from any screen reader trial.
    const cdp=client||await page.context().newCDPSession(page)
    await offline(page)
    await cdp.send('Emulation.setEmulatedVisionDeficiency',{type:'achromatopsia'})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.addInitScript(()=>{
      const fixture=sessionStorage.getItem('return')
      if(fixture)localStorage.setItem('sunwake.flight',fixture)
    })
    for(const [width,height] of mobile?[[320,568],[844,390]]:[[640,360]]){
      await page.setViewportSize({width,height})
      for(const fixture of ['return-0-200','return-1-30','return-1-7','return-0-0','return-1-0','camp-unfinished']){
        const start=readFileSync('build/'+fixture+'.sav','base64')
        await page.evaluate(b=>sessionStorage.setItem('return',b),start)
        await page.reload()
        await ready(page)
        await quietContinue()
        const incomplete=fixture==='camp-unfinished'
        const parked=incomplete||fixture.endsWith('-0')
        const expected=incomplete?'SURVEY B BUILT 0 OF 2':fixture.startsWith('return-0')?'PAD A BUILT 1 OF 1':'PAD B BUILT 2 OF 2'
        const label=mobile?page.locator('#deck .notice'):canvas
        const report=mobile?await label.innerText():await label.getAttribute('aria-description')
        const clean=s=>(s||'').replace(/ · /g,' ')
        assert(clean(report).includes(expected),fixture+' '+width+' '+report)
        assert.equal(report.includes('LANDED'),parked)
        const tree=await cdp.send('Accessibility.getFullAXTree')
        const spoken=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
        assert(clean(spoken).includes(expected),spoken)
        assert.match(spoken,parked?/site works/i:/manual|abort/i)
        if(mobile)assert(await label.evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1),report)
        await page.screenshot({path:'build/readout-'+width+'-'+fixture+'.png'})
        if(mobile&&parked){
          const fits=()=>label.evaluate(n=>{
            const range=document.createRange(),start=n.textContent.lastIndexOf('LIFT OFF')
            if(start<0)return false
            range.setStart(n.firstChild,start)
            range.setEnd(n.firstChild,start+8)
            return range.getClientRects().length===1 && n.scrollHeight<=n.clientHeight+1
          })
          assert(await fits(),report)
          await page.locator('.focus-view').tap()
          await page.locator('#shell.scenic').waitFor()
          assert(await fits(),report)
          await page.screenshot({path:'build/readout-view-'+width+'-'+fixture+'.png'})
        }
        console.log('PASS offline monochrome',width,fixture,report.slice(0,68))
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(process.argv.includes('--build-pad')||process.argv.includes('--refund')){
    await offline(page)
    const read=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const resume=async()=>{
      await page.reload()
      await ready(page)
      if(mobile)await press(1)
      else await key('Enter')
    }
    const choose=async(id,x,y)=>{
      if(!mobile)return tap(x,y)
      const b=await button(id).boundingBox()
      assert(b && b.width>=44 && b.height>=44 && b.y>=0 && b.y+b.height<=page.viewportSize().height+.01,id+' bounds')
      await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      await wait()
    }
    await page.addInitScript(()=>{
      const fixture=sessionStorage.getItem('start-at-site')
      if(fixture)localStorage.setItem('sunwake.flight',fixture)
      sessionStorage.removeItem('start-at-site')
    })
    const sizes=mobile?[[320,568],[568,320],[390,844],[844,390]]:[[1280,720]]
    if(process.argv.includes('--refund')){
      const start=readFileSync('build/camp-unfinished.sav','base64')
      const ore=b=>b.readUInt32LE(excursionOffset(b)+2304-6980+24)
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.evaluate(b=>sessionStorage.setItem('start-at-site',b),start)
        await resume()
        await choose(938,250,338)
        await choose(959,570,134)
        const notice=page.locator('.feedback[data-kind="Caution"]')
        await notice.waitFor({state:'attached'})
        assert.match(await notice.textContent(),/PARTIAL PROGRESS WILL RESET/)
        await page.screenshot({path:'build/refund-'+width+'.png'})
        if(mobile){
          assert.match(await page.locator('#deck .brief').innerText(),/REFUND.*3.*ORE/is)
          for(const el of [notice,page.locator('#deck .brief'),button(960),button(961)]){
            assert(await el.evaluate(n=>{
              const r=n.getBoundingClientRect()
              return r.top>=0&&r.bottom<=innerHeight&&n.scrollHeight<=n.clientHeight+1&&
                n.scrollWidth<=n.clientWidth+1&&(!n.matches('button')||r.height>=44)
            }),width+' '+await el.innerText())
          }
          await page.setViewportSize({width:height,height:width})
          await wait()
        }
        assert.equal(ore(await read()),9)
        await choose(961,510,80)
        assert.equal(ore(await read()),12)
        await resume()
        assert.equal(ore(await read()),12)
        assert.equal(await notice.count(),0)
        console.log('PASS offline review, rotation and cold refund',width)
      }
      assert.deepEqual(errors,[])
      await page.close()
      return
    }
    for(const [site,slot,fixture,ore] of [['B',1,'start',10],['A',0,'start-a',7]]){
      const start=readFileSync('build/camp-'+fixture+'.sav')
      const original=surfaceRecords(start)
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.evaluate(b=>sessionStorage.setItem('start-at-site',b),start.toString('base64'))
        await resume()
        assert.equal((await read())[28],start[28])
        await choose(938,250,338)
        await checkTitle('SURVEY '+site)
        await choose(950,510,54)
        await checkTitle('SURVEY '+site)
        const quote=mobile && await button(957).boundingBox()
        await choose(957,510,162)
        await page.waitForFunction(index=>{
          const data=atob(localStorage.getItem('sunwake.flight'))
          return data.charCodeAt(28)===9 && data.charCodeAt(data.length-1032+512*index+295)===1
        },slot)
        await checkTitle('PAD '+site)
        if(mobile)assert.deepEqual(await button(957).boundingBox(),quote)
        const built=await read()
        const stable=surfaceRecords(built)
        assert.deepEqual(stable.subarray(0,1072),original.subarray(0,1072))
        if(slot)assert(stable.subarray(1072,1584).every(v=>v===0))
        else assert.deepEqual(stable.subarray(-512),original.subarray(-512))
        assert.equal(built.readUInt32LE(excursionOffset(built)+2424),6)
        assert.equal(built.readUInt32LE(excursionOffset(built)+2304-6980+24),ore)
        await resume()
        assert.deepEqual(surfaceRecords(await read()),stable)
        await checkTitle('PAD '+site)
        await page.screenshot({path:'build/pad-'+site.toLowerCase()+'-'+width+'.png'})
        await choose(949,510,216)
        await checkBuilt(site,1)
        const parked=await read()
        assert.equal(parked.readUInt32LE(excursionOffset(parked)+2424),3)
        assert.deepEqual(surfaceRecords(parked),stable)
        console.log('PASS offline construction, cold editor and return to pad',site,width,height)
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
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
  // The full camp return starts at a berth. Wait only for the next
  // rendered chart control or the new pin's own coordinates. Keep the
  // flight, touch timing and rotation checks on their original schedule.
  async function chartChoice(id){
    if(!camps || shortReturn || !process.argv.includes('--fly'))return press(id)
    await button(id).tap()
    if(id===1206 || id===1207){
      const pin=id===1206?/PAD A[\s\S]*XYZ M\s*1986/:/PAD B[\s\S]*XYZ M\s*2014/
      await page.locator('#deck .brief').filter({hasText:pin}).waitFor()
    }else{
      const next={99:101,101:930,930:1200,1200:1204,1204:994}
      await button(next[id]).waitFor()
    }
  }
  if(mobile)for(const id of [99,101,930])await chartChoice(id)
  else {await key('b');await tap(420,161);await tap(215,333)}
  for(const [width,height] of shortReturn?[[568,320]]:mobile?[[320,568],[568,320],[390,844],[844,390]]:[[1280,720]]){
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
      assert.equal(data.readUInt32LE(excursionOffset(data)+2424),1)
      assert.equal(data.readUInt32LE(excursionOffset(data)+2488),65537)
      if(slot!==undefined){
        const offset=excursionOffset(data)
        const start=Buffer.from(berth,'base64'),pin=excursionOffset(start)+2512+24*slot
        const point=start.subarray(pin,pin+24)
        assert.deepEqual(data.subarray(offset+2352,offset+2376),point,'the surveyed vector reaches the flight')
      }
      assert(data.readDoubleLE(excursionOffset(data)+2368)<-9000)
      await page.reload()
      await page.waitForSelector('#status',{state:'hidden'})
      await wait()
      if(mobile){await press(1);await button(934).waitFor()}
      else await key('Enter')
      if(camps)await checkBuilt(slot?'B':'A',slot+1)
      await page.screenshot({path:'build/pin-'+width+'-resumed.png'})
      if(process.argv.includes('--fly')){
        const recorded=(stage,automatic)=>page.waitForFunction(([expected,auto,offset])=>{
          const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
          const state=new DataView(bytes.buffer,offset+2304)
          return state.getUint32(120,true)===expected && state.getUint32(112,true)===auto &&
            state.getUint32(124,true)>=90
        },[stage,automatic,excursionOffset(data)],{timeout:150000})
        const accelerate=async n=>{
          for(let i=0;i<n;i++)if(mobile){await page.locator('.landing-time').tap();await wait()}else await key('t')
        }
        await recorded(1,0)
        await accelerate(3)
        await recorded(1,1)
        await accelerate(2)
        await recorded(3,1)
        const bytes=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
        const f=excursionOffset(bytes)+2304
        const range=Math.hypot(...[0,8,16].map(k=>bytes.readDoubleLE(f+k)-bytes.readDoubleLE(f+48+k)))
        assert(range<(slot===undefined?1:0.1))
        if(camps)assert.equal(bytes.readUInt32LE(f+124),[22158,22145][slot],'Pad contact tick')
        if(slot!==undefined){
          const original=Buffer.from(berth,'base64')
          assert.deepEqual(surfaceRecords(bytes),surfaceRecords(original))
          if(mobile)assert.equal(await button(1208).innerText(),'AT SITE '+(slot?'B':'A'))
        }
        await wait()
        if(camps)await checkBuilt(slot?'B':'A',slot+1)
        await page.screenshot({path:'build/pin-'+width+'-contact.png'})
        if(camps){
          if(mobile)await press(938)
          else await tap(250,338)
          if(mobile)await page.waitForSelector('#shell[data-page="50"]')
          await recorded(6,1)
          await checkTitle('PAD '+(slot?'B':'A'))
          const editor=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
          assert.deepEqual(surfaceRecords(editor),surfaceRecords(bytes))
          await page.screenshot({path:'build/camp-'+width+'-editor.png'})
        }
        console.log('PASS offline contact',width,'tick',bytes.readUInt32LE(f+124),'error',range)
      }
    }
    await checkLayout('chart')
    if(mobile)await chartChoice(1200)
    else await key('m')
    await checkLayout('local')
    if(surveys){
      const before=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      for(const [id,x] of [[1206,1986],[1207,2014]]){
        if(mobile)assert.equal((await button(id).innerText()).trim(),kind+' '+(id===1206?'A':'B'))
        if(mobile)await chartChoice(id)
        else await tap(id===1206?390:530,213)
        await checkLayout('log-'+id)
        if(mobile){
          assert.match(await page.locator('#deck .brief').innerText(),new RegExp(kind+(id===1206?' A':' B')))
          assert.match(await page.locator('#deck .brief').innerText(),new RegExp('XYZ M\\s*'+x,'i'))
          assert.equal(await button(1201).count(),1)
        }
        assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),before)
      }
      if(mobile){
        await tap(153,170)
        assert.match(await page.locator('#deck .brief').innerText(),/FREE PIN/)
        await chartChoice(1207)
        assert.match(await page.locator('#deck .brief').innerText(),new RegExp(kind+' B'))
      }
      if(process.argv.includes('--fly')&&(width===844||shortReturn||!mobile)){
        // Return to A on short landscape and desktop, B on wide landscape.
        // Check the saved target before resuming the approach offline.
        if(!mobile)await tap(390,213)
        if(shortReturn)await press(1206)
        await fly(width===844?1:0)
      }else if(mobile)await chartChoice(1204)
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
  if(surveys&&!camps){
    const read=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const expected=readFileSync('build/patch-pair.sav')
    const records=bytes=>bytes.subarray(excursionOffset(bytes)+2512,excursionOffset(bytes)+2560)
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
      assert.equal(saved.readUInt32LE(excursionOffset(saved)+2424),3)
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
  if(process.argv.includes('--short-return')){
    assert(camps&&process.argv.includes('--fly'))
    await check(true,transfer,true)
  }else{
    await check(true,transfer)
    await check(false,transfer)
  }
}finally{await browser.close()}
