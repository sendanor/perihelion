// Run landing.mjs --fixtures first. Use a genuine orbital save and offline
// reload so both input paths exercise the production host and service worker.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function open(mobile){
  const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(7500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const wait=ms=>page.waitForTimeout(ms)
  await page.goto(url)
  await page.waitForSelector('#status',{state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  // A page being unloaded can still save the prior flight. Restore the
  // requested fixture only in the next document, before the host boots.
  await page.addInitScript(()=>localStorage.setItem('sunwake.flight',sessionStorage.getItem('landing-fixture')))
  async function restore(name){
    await page.evaluate(bytes=>sessionStorage.setItem('landing-fixture',bytes),
      readFileSync('build/land-'+name+'.sav').toString('base64'))
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    if(mobile)await page.locator('#deck [data-action="1"]').tap()
    else await page.keyboard.press('Enter')
  }
  const shot=id=>page.screenshot({path:'build/landing-time-'+id+'.png'})
  const blur=()=>page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await restore('orbit')
  if(mobile && process.argv.includes('--brake')){
    const session=await page.context().newCDPSession(page)
    const primary=page.locator('[data-action="971"]')
    const label=name=>page.waitForFunction(name=>
      document.querySelector('[data-action="971"]')?.textContent.trim().toLowerCase()===name,name,
      {timeout:30000})
    const credits=()=>page.locator('.landing-data b').last().innerText().then(Number)
    async function watchStop(){
      // Inspect the first painted stop, before the next 80 ms
      // telemetry refresh. A later locator read can miss a stale Brake.
      await page.evaluate(()=>{
        window.firstRoverStop=null
        const observer=new MutationObserver(()=>{
          if(!document.querySelector('.feedback[data-kind="Blocked"]'))return
          window.firstRoverStop=[
            document.querySelector('[data-action="971"]')?.textContent.trim().toLowerCase(),
            document.querySelector('.landing-data b')?.textContent.trim()
          ]
          observer.disconnect()
        })
        observer.observe(document.querySelector('#shell'),{subtree:true,attributes:true,childList:true})
      })
    }
    if(process.argv.includes('--walls')){
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        const [save,key,expected]=width===320||width===844?
          ['yard-drive','w',/PATH BLOCKED/]:['edge-drive','s',/EDGE OF SURVEY/]
        await restore(save)
        await primary.waitFor()
        await watchStop()
        await page.keyboard.down(key)
        try{
          await page.waitForFunction(()=>window.firstRoverStop,null,{timeout:45000})
          assert.deepEqual(await page.evaluate(()=>window.firstRoverStop),['brake','0'])
          await wait(300)
          assert.match(await page.locator('.feedback').innerText(),expected)
          assert.equal(await page.locator('.landing-data b').first().innerText(),'0')
          await shot(save+'-'+width)
          console.log('PASS speed on first blocked frame',save,width,height)
        }finally{await page.keyboard.up(key)}
      }
      assert.deepEqual(errors,[])
      await page.close()
      return
    }
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const name=width===320||width===844?'unload':'sample'
      await restore('brake-'+name)
      await label('brake')
      const balance=await credits()
      const r=await primary.boundingBox()
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
      await label(name)
      const cancel=width===390||width===844
      await session.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
      await wait(300)
      assert.equal((await primary.innerText()).trim().toLowerCase(),name)
      assert.equal(await credits(),balance)
      await shot('rover-'+name+'-'+width)
      if(process.argv.includes('--stop')){
        await watchStop()
        await page.keyboard.down('w')
        const notice=page.locator('.feedback[data-kind="Blocked"]')
        try{
          await notice.waitFor()
          assert.deepEqual(await page.evaluate(()=>window.firstRoverStop),[name,'0'])
          await wait(400)
          assert.match(await notice.innerText(),name==='unload'?/LANDER STOP/:/ROCK STOP/)
          assert.equal((await primary.innerText()).trim().toLowerCase(),name)
          assert.equal(await credits(),balance)
          const b=await primary.boundingBox()
          assert.equal(b.y,r.y)
          assert.equal(b.height,r.height)
          assert(await notice.evaluate(el=>el.clientHeight>=el.scrollHeight && el.clientWidth>=el.scrollWidth))
          await shot('stop-'+name+'-'+width)
        }finally{await page.keyboard.up('w')}
      }
      await primary.tap()
      await label(name==='unload'?'board':'brake')
      assert.equal(await credits(),balance+Number(name==='unload'))
      console.log('PASS Brake to',name,width,height,cancel?'cancel':'release',balance,await credits())
      if(process.argv.includes('--stop') && name==='sample'){
        // No reversing to a grid centre before ordering the return.
        if(width>height){
          await page.locator('[data-action="974"]').tap()
          await page.locator('[data-action="977"]').tap()
          await page.locator('[data-action="975"]').tap()
        }else await page.locator('[data-action="972"]').tap()
        await page.waitForFunction(()=>Number(document.querySelectorAll('.landing-data b')[2]?.textContent)<150,
          undefined,{timeout:15000})
        await page.waitForFunction(()=>document.querySelector('[data-action="971"]')?.textContent.trim().toLowerCase()==='unload',
          undefined,{timeout:60000})
        assert.equal(await credits(),balance)
        await primary.tap()
        await label('board')
        assert.equal(await credits(),balance+1)
        console.log('PASS direct return from rock stop',width,height)
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(mobile && process.argv.includes('--fullscreen')){
    const toggle=page.locator('.viewtools #fullscreen')
    async function check(active){
      await page.waitForFunction(on=>Boolean(document.fullscreenElement)===on &&
        document.querySelector('#fullscreen')?.textContent===(on?'Exit fullscreen':'Fullscreen'),active)
      assert(await toggle.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return r.height>=44 && r.width>=44 && r.x>=0 && r.y>=0 &&
          r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5 &&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
      }))
    }
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await restore('parked')
      await check(false)
      await toggle.tap()
      await check(true)
      await page.locator('[data-action="936"]').tap()
      await page.locator('[data-action="934"]').waitFor()
      await check(true)
      await page.keyboard.down('ArrowLeft')
      try{
        await toggle.tap()
        await wait(100)
        await check(true)
      }finally{await page.keyboard.up('ArrowLeft')}
      await page.locator('.focus-view').tap()
      await check(true)
      await toggle.tap()
      await check(false)
      await page.locator('[data-action="934"]').waitFor()
      console.log('PASS fullscreen from touchdown through ascent, steering hold and exit',width,height)
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(mobile && process.argv.includes('--held')){
    const session=await page.context().newCDPSession(page)
    const control=page.locator('[data-action="934"]')
    const expectLabel=label=>page.waitForFunction(label=>
      document.querySelector('[data-action="934"]')?.textContent.trim().toLowerCase()===label,label)
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      for(const ascent of [false,true]){
        await restore(ascent?'parked':'orbit')
        if(ascent){
          await page.locator('[data-action="936"]').tap()
          await page.waitForFunction(()=>Number(document.querySelector('.landing-data b')?.textContent)>25)
        }
        await expectLabel('manual')
        await page.waitForFunction(()=>document.querySelector('#shell').dataset.page==='49')
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
        const {x,y,width:w,height:h}=await control.boundingBox()
        assert(w>=44 && h>=44 && y>=0 && y+h<=height)
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]})
        await page.keyboard.down('ArrowLeft')
        try{await expectLabel('auto')}catch(error){
          console.log(width,height,ascent,await control.allTextContents(),errors)
          await shot('held-failure')
          throw error
        }finally{await page.keyboard.up('ArrowLeft')}
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await wait(250)
        assert.equal((await control.textContent()).trim().toLowerCase(),'auto')
        await control.tap()
        await expectLabel('manual')
        console.log('PASS held takeover and fresh guidance',width,height,ascent?'climb':'descent')
      }
      // The rover X coordinate occupies the launch switch's storage.
      // Moving it must leave the pending map tap and screen controls intact.
      await restore('parked')
      await page.locator('[data-action="970"]').tap()
      const map=page.locator('[data-action="974"]')
      await map.waitFor()
      await page.locator('.viewtools #fullscreen').waitFor()
      const r=await map.boundingBox()
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
      await page.keyboard.down('w')
      try{await wait(400)}finally{await page.keyboard.up('w')}
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await page.waitForSelector('#shell[data-page="52"]')
      console.log('PASS rover map while moving',width,height)
      await page.locator('[data-action="976"]').tap()
      const drive=page.locator('[data-action="975"]')
      const box=await drive.boundingBox()
      const hold=()=>session.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
      const release=type=>session.send('Input.dispatchTouchEvent',{type,touchPoints:[]})
      await hold()
      await page.keyboard.press('ArrowRight')
      if(width>height)await page.keyboard.press('ArrowLeft')
      await wait(160)
      await release('touchEnd')
      await wait(220)
      assert.equal(await page.locator('#shell').getAttribute('data-page'),'52')
      await hold()
      await release('touchCancel')
      await wait(150)
      assert.equal(await page.locator('#shell').getAttribute('data-page'),'52')
      await drive.tap()
      await page.waitForSelector('#shell[data-page="51"]')
      console.log('PASS held Drive Here, cancel, fresh route',width,height)
    }
    assert.deepEqual(errors,[])
    await page.close()
    return
  }
  if(!mobile){
    // Compare the actual HD button, after the tower has answered.
    const stamp=async()=>{
      await wait(240)
      return page.evaluate(()=>Array.from(document.querySelector('canvas').getContext('2d')
        .getImageData(896,600,124,44).data))
    }
    await wait(2000)
    const normal=await stamp()
    await page.keyboard.press('t')
    const twice=await stamp()
    assert.ok(!normal.every((x,i)=>x===twice[i]))
    await page.keyboard.press('t')
    const fast=await stamp()
    assert.ok(!normal.every((x,i)=>x===fast[i]) && !twice.every((x,i)=>x===fast[i]))
    await shot('desktop')
    await blur()
    assert.deepEqual(await stamp(),normal)
    await page.keyboard.press('f')
    await shot('manual')
  }else{
    const time=page.locator('.landing-time')
    const rate=n=>page.waitForFunction(value=>document.querySelector('.landing-time')?.textContent==='Time ×'+value,n)
    const tap=sel=>page.locator(sel).tap()
    const bounds=async name=>{
      const blocked=await page.locator('.viewtools button,#deck button').evaluateAll(nodes=>nodes.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.width && (r.width<44||r.height<44||r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
          b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)
      }).map(b=>[b.innerText,b.getBoundingClientRect().toJSON(),
        b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]))
      assert.deepEqual(blocked,[],name)
      const badge=page.locator('.pad-range')
      if(await badge.isVisible()){
        assert(await badge.evaluate(el=>{
          const rect=el.getBoundingClientRect()
          return rect.height<=44 && el.scrollWidth<=el.clientWidth+1 &&
            rect.right<=document.querySelector('.landing-time').getBoundingClientRect().left
        }),name+' range')
      }
      assert.equal(await page.locator('.switches button:visible').count(),5)
      assert.equal(await time.isVisible(),true)
      assert.equal(await time.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return document.elementFromPoint(innerWidth/2,r.y+20)?.tagName
      }),'CANVAS','centre remains available for steering')
      await shot(name)
    }
    await page.waitForSelector('[data-action="1131"].clear')
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await wait(220)
      await rate(1)
      await bounds(width+'-controls')
      await time.tap()
      await rate(2)
      await tap('.focus-view')
      await rate(2)
      await time.tap()
      await rate(4)
      await bounds(width+'-view')
      await tap('.inspect-view')
      await tap('.resume-view')
      await rate(1)
      await tap('.focus-view')
    }
    await time.tap()
    await rate(2)
    await blur()
    await rate(1)
    await time.tap()
    await rate(2)
    await tap('.thrust')
    await rate(1)
    await page.waitForFunction(()=>/MANUAL/i.test(document.querySelector('.notice')?.textContent))
    // Pause before replacing the slot. The visibilitychange on reload
    // would otherwise overwrite our checkpoint with the departing flight.
    await tap('#deck [data-action="939"]')
    await page.waitForSelector('#shell[data-page="2"]')
    await page.setViewportSize({width:320,height:568})
    await restore('reentry')
    await tap('#deck [data-action="998"]')
    await page.waitForSelector('[data-action="1131"].clear')
    await time.tap()
    await rate(2)
    for(const id of [934,935]){
      await tap('#deck [data-action="'+id+'"]')
      await rate(1)
      await page.waitForFunction(()=>/UNSAFE ROUTE.*COURSE KEPT/.test(document.querySelector('.notice')?.textContent))
      assert.equal(await time.isEnabled(),true,'safe orbit after refusing '+id)
      await time.tap()
      await rate(2)
      await page.waitForFunction(()=>/MANUAL/i.test(document.querySelector('.notice')?.textContent))
    }
    await tap('#deck [data-action="939"]')
    await page.waitForSelector('#shell[data-page="2"]')
    await restore('flare')
    await page.waitForFunction(()=>Number(document.querySelector('.landing-data b')?.textContent)<16)
    await rate(1)
    assert.equal(await time.isDisabled(),true)
    await bounds('final')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
const controlsOnly=['--held','--fullscreen','--brake'].some(flag=>process.argv.includes(flag))
try{
  if(!controlsOnly)await open(false)
  await open(true)
  if(!controlsOnly)console.log('PASS offline landing time, desktop T, phone controls and View in four sizes, blur, Look, rejected re-entry and final')
}finally{await browser.close()}
