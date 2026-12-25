// Generate saves with landing, base and icewalk --fixtures first.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function run(phone){
  const page=await browser.newPage(phone?{viewport:{width:320,height:568},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
  page.setDefaultTimeout(7500)
  page.on('filechooser',()=>{})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const wait=ms=>page.waitForTimeout(ms)
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await wait(400)
  }
  // access-browser.mjs verifies discovery and hit areas before tapping.
  const tap=async selector=>{
    const b=page.locator(selector)
    await b[phone?'tap':'click']()
    await wait(250)
  }
  const cmd=id=>tap('#deck [data-action="'+id+'"]')
  const snap=id=>page.screenshot({path:'build/view-'+id+'.png'})
  const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(300)}
  const full=async yes=>page.waitForFunction(flag=>!!document.fullscreenElement===flag,yes)
  const view=()=>page.locator('#view').boundingBox()
  // The ten FLOW bars at 120 m/s span x=264..375 and y=235..255.
  // The final rows also contain the label, even at zero speed.
  async function checkFlow(v){
    const c=await page.locator('#view canvas').boundingBox()
    const flow={top:c.y+c.height*235/360,bottom:c.y+c.height*256/360,
      left:c.x+c.width*264/640,right:c.x+c.width*376/640}
    assert.ok(flow.top>=v.y && flow.bottom<=v.y+v.height,'FLOW clipped vertically')
    assert.ok(flow.left>=v.x && flow.right<=v.x+v.width,'FLOW clipped horizontally')
    for(const id of ['.thrust','.brake']){
      const b=await page.locator(id).boundingBox()
      assert.ok(b.y+b.height<=flow.top || b.y>=flow.bottom || b.x+b.width<=flow.left || b.x>=flow.right,'FLOW scale obscured by '+id)
    }
  }
  // Browser callbacks include layout and host work. They do not prove
  // unique frames (the static base panel deliberately redraws less often).
  async function timing(width,scene,name,mode){
    if(!process.argv.includes('--timing') || width!==390 || ![1,51,62].includes(scene))return
    const result=await page.evaluate(async()=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const warm=await frame()
      while((await frame())-warm<1000){}
      const start=await frame(),intervals=[]
      let current=start
      while(current-start<5000){
        const now=await frame()
        intervals.push(now-current)
        current=now
      }
      intervals.sort((a,b)=>a-b)
      return [intervals.length,intervals[Math.ceil(intervals.length*.95)-1],intervals.at(-1)]
    })
    assert.equal(await page.locator('#shell').getAttribute('data-page'),String(scene))
    console.log('callbacks',name,mode,...result.map(v=>+v.toFixed(2)))
  }
  // Check real gate and plot coordinates. Repeatedly inspect the
  // computed mask after scrolling so the test observes the displayed crop.
  async function checkInset(selector,visible){
    const sheet=page.locator(selector)
    await page.waitForFunction(([selector,visible])=>{
      const c=document.querySelector(selector)
      return (getComputedStyle(c).maskImage==='none')===visible
    },[selector,visible])
    const [left,right]=await sheet.evaluate(c=>{
      const view=c.parentElement.getBoundingClientRect(),box=c.getBoundingClientRect()
      const scale=box.height/(c.classList.contains('still')?208:360)
      return [box.x-view.x+17*scale,box.x-view.right+70*scale]
    })
    assert.equal(left>=0 && right<=0,visible)
  }
  // Base Ops occupies x=0..315 and y=44..251 of the source frame.
  // Never expose the adjacent report or duplicate the shortcuts below it.
  async function checkBase(scenic){
    const box=await view()
    const c=await page.locator('#view canvas').boundingBox()
    const pixel=c.height/360
    const top=(box.y-c.y)/pixel
    assert.ok(Math.abs(top-44)<.1 && Math.abs(top+box.height/pixel-252)<.1)
    assert.equal(await page.locator('.focus-view').textContent(),scenic?'Controls':'View')
    await checkInset('#view canvas',!(scenic && page.viewportSize().width===390))
    if(scenic && page.viewportSize().width===390){
      assert.ok(Math.abs(c.width/pixel-316)<.1 && c.width>box.width)
      assert.ok(Math.abs(c.x+c.width/2-box.x-box.width/2)<1)
      assert.deepEqual(await page.locator('#view canvas').evaluate(el=>{
        const style=getComputedStyle(el)
        return [style.objectFit,style.objectPosition]
      }),['cover','0% 50%'])
    }else{
      assert.equal(await page.locator('#view').evaluate(el=>el.scrollLeft),0)
      assert.ok(Math.abs(c.x-box.x)<.1 && Math.abs(box.width/pixel-316)<.1)
    }
  }
  // Check all possible rover bearings, including the 11-pixel-wide tips,
  // against the actual crop and the live tool and weather rectangles.
  async function checkRover(){
    const report=await page.evaluate(()=>{
      const view=document.querySelector('#view').getBoundingClientRect()
      const canvas=document.querySelector('#view canvas')
      const c=canvas.getBoundingClientRect()
      const w=c.width/640,h=c.height/360
      const step=Math.max(1,Math.min(15,Math.floor((Math.floor(view.width/(2*w))-6)/6)))
      const y=Math.max(57,Math.ceil((view.top-c.top)/h)+6)
      const band={left:c.left+(315-6*step)*w,right:c.left+(326+6*step)*w,
        top:c.top+y*h,bottom:c.top+(y+16)*h}
      const blocked=[...document.querySelectorAll('.viewtools button,.ground-wind')].filter(e=>{
        const b=e.getBoundingClientRect()
        return b.width && b.bottom>band.top && b.top<band.bottom && b.right>band.left && b.left<band.right
      }).map(e=>e.id||e.className)
      const fits=band.top>=view.top && band.bottom<=view.bottom && band.left>=view.left && band.right<=view.right
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
      // HD compositing blends the white ticks with the ground. Check their
      // local peaks here. landing.mjs checks the raw RGBA values independently.
      const light=x=>{
        const i=4*(Math.floor((y+9.5)*canvas.height/360)*canvas.width+Math.floor((x+.5)*canvas.width/640))
        return pixels.data[i]+pixels.data[i+1]+pixels.data[i+2]
      }
      const scale=Array.from({length:13},(_,i)=>{
        const x=320+(i-6)*step
        return light(x)-Math.max(light(x-2),light(x+2))
      })
      return {blocked,fits,scale}
    })
    assert.deepEqual(report.blocked,[],'rover bearing obscured')
    assert(report.fits,'rover scale outside crop')
    assert.ok(report.scale.every(delta=>delta>0),'steering tick contrast '+JSON.stringify(report))
  }
  async function checkProbe(){
    // The amber lamp belongs to the mounted instrument. Both sides of
    // its casing must stay inside the phone crop, even on a tall screen.
    const box=await view()
    const canvas=page.locator('#view canvas')
    const r=await canvas.boundingBox()
    const left=(box.x-r.x)*640/r.width, right=left+box.width*640/r.width
    assert.ok(left<=220 && right>=340 && right<522,[left,right].join('..'))
    const amber=await canvas.evaluate(c=>{
      const scale=c.width/640
      const pixels=c.getContext('2d').getImageData(255*scale,158*scale,50*scale,44*scale).data
      let lit=0
      for(let i=0;i<pixels.length;i+=4)
        if(pixels[i]>225 && pixels[i+1]>125 && pixels[i+1]<210 && pixels[i+2]<135)lit++
      return lit
    })
    assert.ok(amber>60,'the seismometer lamp must be lit')
  }
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(phone)await cmd(4)
    else await page.locator('#view canvas').click({position:{x:210,y:552}})
    await tap('#fullscreen')
    await full(true)
    if(phone){
      await size(568,320)
      await snap('settings-rotated')
      const beyond=await page.locator('#credits :is(button,a)').evaluateAll(items=>items.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.width && (r.left<0 || r.top<0 || r.bottom>innerHeight || r.right>innerWidth)
      }).map(b=>b.textContent))
      assert.deepEqual(beyond,[])
      await tap('#fullscreen')
    }else await page.keyboard.press('Escape')
    // Chrome may clear fullscreenElement before dispatching fullscreenchange.
    // Wait for the host to render the exit too, without masking a denial.
    await page.waitForFunction(()=>!document.fullscreenElement &&
      document.querySelector('#fullscreen')?.textContent==='Fullscreen')
    if(!phone){
      assert.deepEqual(errors,[])
      return
    }
    await size(320,568)
    await page.evaluate(()=>document.documentElement.requestFullscreen=()=>Promise.reject(new Error('denied')))
    await tap('#fullscreen')
    await full(false)
    await page.waitForFunction(()=>document.querySelector('#fullscreen')?.textContent==='Retry fullscreen')
    await page.reload()
    await ready()
    for(const id of [2,51,15,15])await cmd(id)
    const input=await page.context().newCDPSession(page)
    const contact=async(sel,id)=>{
      const b=await page.locator(sel).boundingBox()
      return {id,x:b.x+b.width/2,y:b.y+b.height/2}
    }
    const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
    const stick=await contact('.pad',1),thrust=await contact('.thrust',2)
    await touch('touchStart',stick)
    await touch('touchStart',stick,thrust)
    await page.locator('.focus-view').evaluate(b=>b.click())
    await page.locator('#fullscreen').evaluate(b=>b.click())
    assert.equal(await page.evaluate(()=>document.fullscreenElement===null),true)
    assert.equal(await page.locator('.held').count(),2)
    assert.equal(await page.locator('.scenic').count(),0)
    await touch('touchCancel')
    assert.equal(await page.locator('.held').count(),0)
    for(const [name,scene] of [['flight',1],['land-drive',51],['land-air',49],['base-verified',53],['ice-stored',62]]){
      if(scene!==1){
        await page.reload()
        await ready()
        await cmd(4)
        const [picker]=await Promise.all([page.waitForEvent('filechooser'),cmd(9)])
        await picker.setFiles(resolve('build/'+name+'.sav'))
      }
      await page.waitForSelector('#shell[data-page="'+scene+'"]')
      for(const [width,height] of sizes){
        await size(width,height)
        await timing(width,scene,name,'controls')
        const before=await view()
        if(scene===1)await checkFlow(before)
        if(scene===51){
          await checkRover()
          if(width<height){
            await tap('.lens')
            await checkRover()
            await tap('.lens')
          }
        }
        if(scene===53)await checkBase(false)
        if(scene===62)await checkProbe()
        await tap('.focus-view')
        await timing(width,scene,name,'view')
        await snap(name+'-'+width)
        const after=await view()
        if(scene===62)await checkProbe()
        if(scene===1)await checkFlow(after)
        if(scene===51){
          await checkRover()
          if(width<height){
            await tap('#fullscreen')
            await full(true)
            await checkRover()
            await tap('#fullscreen')
            await full(false)
            await checkRover()
          }
        }
        console.log(name,width,Math.round(before.width)+'x'+Math.round(before.height),'to',Math.round(after.width)+'x'+Math.round(after.height))
        if(width===320 || width===390)assert.ok(after.width*after.height>before.width*before.height)
        if(scene===53){
          await checkBase(true)
          await size(height,width)
          await checkBase(true)
          await size(width,height)
          await checkBase(true)
        }
        if(width===390 && scene===53){
          // The enlarged model starts centred. Swipe to reveal the whole
          // 8×8 inset, including the pressure gate west of the first plot.
          const show='.survey-toggle'
          assert.equal(await page.locator(show).textContent(),'Show grid')
          const button=await page.locator(show).boundingBox()
          assert.ok(button.width>=44 && button.height>=44)
          await tap(show)
          await checkInset('#view canvas',true)
          await snap('grid-button')
          assert.equal(await page.locator(show).textContent(),'Centre')
          await tap(show)
          await checkBase(true)
          const finger=await contact('#view',1)
          await touch('touchStart',finger)
          for(const dx of [36,72,108,144])await touch('touchMove',{...finger,x:finger.x+dx})
          await touch('touchEnd')
          await page.waitForFunction(()=>document.querySelector('#view').scrollLeft<=1)
          const inset=await page.locator('#view canvas').boundingBox()
          assert.ok(inset.x+17*inset.width/316>=after.x)
          assert.ok(inset.x+70*inset.width/316<=after.x+after.width)
          assert.ok(inset.y+51*inset.height/360>=after.y)
          assert.ok(inset.y+98*inset.height/360<=after.y+after.height)
          await checkInset('#view canvas',true)
          await snap('survey-390')
          await tap('.inspect-view')
          await checkInset('.panorama canvas',false)
          await page.locator('.panorama .strip').evaluate(el=>{el.scrollLeft=0})
          await checkInset('.panorama canvas',true)
          await tap('.resume-view')
        }
        assert.equal(await page.locator('.focus-view').textContent(),'Controls')
        for(const sel of scene===1?['.brake','.readings button:not(.sos)','.sos','.notice']:scene===51?['[data-action="971"]','[data-action="939"]','.notice']:scene===49?['[data-action="936"]','[data-action="939"]','.notice']:[]){
          assert.ok(await page.locator(sel).isVisible(),sel)
        }
        const blocked=await page.locator('button').evaluateAll(nodes=>nodes.filter(b=>{
          const r=b.getBoundingClientRect()
          if(!r.width)return false
          return r.width<44||r.height<44||r.left<0||r.top<0||r.bottom>innerHeight+0.5||r.right>innerWidth+0.5||
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b
        }).map(b=>b.innerText))
        assert.deepEqual(blocked,[])
        if(width===320){
          const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
          await tap('.inspect-view')
          const frozen=await save()
          await snap('paused-'+name)
          const strip=page.locator('.panorama .strip')
          assert.ok(await strip.evaluate(el=>el.scrollLeft>0))
          const finger=await contact('.panorama .strip',1)
          await touch('touchStart',finger)
          await touch('touchMove',{...finger,x:finger.x-85})
          await touch('touchEnd')
          await wait(300)
          assert.ok(await strip.evaluate(el=>el.scrollLeft>(el.scrollWidth-el.clientWidth)/2))
          await size(height,width)
          await snap('paused-wide-'+name)
          await page.keyboard.press('w')
          assert.equal(await save(),frozen)
          await tap('.resume-view')
          assert.equal(await page.locator('dialog[open]').count(),0)
          await size(width,height)
        }
        await tap('.focus-view')
        assert.equal(await page.locator('.scenic').count(),0)
        if(scene===53)await checkBase(false)
      }
    }
    await page.reload()
    await ready()
    await cmd(1)
    await page.waitForSelector('#shell[data-page="62"]')
    assert.equal(await page.locator('.scenic').count(),0)
  }catch(e){await snap('failure');throw e}
  finally{await page.close()}
  assert.deepEqual(errors,[])
}
try{
  if(process.argv.includes('--repeat-escape')){
    for(let i=0;i<8;i++)await run(false)
    console.log('PASS eight fresh offline desktop fullscreen exits')
  }else{
    await run(false)
    await run(true)
    console.log('PASS fullscreen, refusal, rotation, contact guard, compact commands and offline return')
  }
}finally{await browser.close()}
