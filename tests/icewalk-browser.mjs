// Generate the two landing checkpoints with node tests/icewalk.mjs --fixtures.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
async function expedition(mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>errors.push(e.message))
  const wait=ms=>page.waitForTimeout(ms)
  const snap=id=>page.screenshot({path:'build/ice-'+(mobile?'phone-':'')+id+'.png'})
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const advanceReady=async open=>{
    if(mobile){
      assert.equal(await control(1092).evaluate(b=>b.classList.contains('primary')),open)
      if(await control(1096).count())
        assert.equal(await control(1096).evaluate(b=>b.classList.contains('primary')),false)
    }else{
      const data=await page.locator('#view canvas').evaluate(c=>{
        const scale=c.width/640
        return [...c.getContext('2d').getImageData(94*scale,334*scale,1,1).data]
      })
      assert.equal(data.join(',')==='255,139,57,255',open,'desktop Advance plate reflects open passage')
    }
  }
  const use=async(id,key,x,y)=>{
    if(mobile)await control(id).tap()
    else if(key)await page.keyboard.press(key)
    else {
      const b=await page.locator('canvas').boundingBox()
      await page.mouse.click(b.x+b.width*x/640,b.y+b.height*y/360)
    }
    await wait(340)
  }
  const state=(offset,n)=>page.waitForFunction(([offset,n])=>{
    const raw=atob(localStorage.getItem('sunwake.flight')||'')
    return raw.charCodeAt(raw.length-4100+2304+offset)===n
  },[offset,n])
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await wait(450)
  }
  const fixture=async name=>{
    await page.reload()
    await ready()
    await use(4,null,105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),use(9,null,285,204)])
    await chooser.setFiles(resolve('build/ice-'+name+'.sav'))
    await state(120,3)
    await wait(400)
  }
  const walk=async(...steps)=>{
    for(const id of steps)await use(id,({1092:'w',1093:'s',1094:'a',1095:'d',1096:'f',1097:'Enter',1098:'Enter',1099:'e'})[id])
  }
  const rotate=async phase=>{
    for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
      await page.setViewportSize({width,height})
      await wait(450)
      await snap(phase+'-'+width)
      const map=page.locator('.locator')
      assert.ok(await map.isVisible())
      const colors=await map.evaluate(c=>new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,108,108).data.buffer)).size)
      assert.ok(colors>=6,'locator contains the WATT overlay')
      const locator=await map.boundingBox()
      assert.ok(locator.x>=0 && locator.x+locator.width<=width && locator.y>=0 && locator.y+locator.height<=height)
      const view=await page.locator('#view').boundingBox()
      const canvas=await page.locator('#view canvas').boundingBox()
      const right=(view.x+view.width-canvas.x)*640/canvas.width
      assert.ok(right<522,'the in-scene locator must stay outside the crop')
      assert.ok((view.y-canvas.y)*360/canvas.height>=34)
      assert.ok((view.y+view.height-canvas.y)*360/canvas.height<=295)
      if(width>height)assert.ok(view.height>=height-1,'ice fills the landscape view')
      const outside=await page.locator('#deck button').evaluateAll(nodes=>nodes.filter(b=>{
        const r=b.getBoundingClientRect()
        return r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight||r.height<44||r.width<44||b.scrollWidth>b.clientWidth
      }).map(b=>b.textContent))
      assert.deepEqual(outside,[])
    }
  }
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await fixture(mobile?'parked':'return')
    await use(970,null,154,337)
    await use(974,'m')
    await use(1090,'c')
    await snap('route')
    await use(975,'Enter')
    await state(148,0)
    await wait(500)
    await snap('gate')
    await use(971,'Enter')
    await state(168,25)
    await advanceReady(true)
    await snap('entrance')
    await walk(1092,1092,1092)
    await state(168,28)
    await snap('shaft')
    await walk(1095)
    await advanceReady(!mobile)
    if(mobile){
      const advice=page.locator('#deck .feedback[data-kind=Info]')
      assert.match(await advice.innerText(),/WALL AHEAD.*TURN OR DRILL FOR 1 ORE/s)
      await snap('wall-ahead')
      const position=()=>control(1093).boundingBox()
      const origin=await position()
      await walk(1093)
      const notice=page.locator('#deck .feedback[data-kind=Blocked]')
      assert.match(await notice.innerText(),/WALL BEHIND.*AHEAD/s)
      assert.deepEqual(await position(),origin)
      assert.equal(await control(1092).evaluate(b=>b.classList.contains('primary')),false)
      for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
        await page.setViewportSize({width,height})
        await wait(250)
        for(const label of ['View','Controls']){
          await page.getByRole('button',{name:label,exact:true}).tap()
          await wait(180)
          assert.ok(await notice.evaluate(el=>{
            const r=el.getBoundingClientRect()
            return r.y>=0 && r.bottom<=innerHeight && el.clientHeight>=el.scrollHeight &&
              [...el.children].every(c=>c.getBoundingClientRect().top>=r.y && c.getBoundingClientRect().bottom<=r.bottom)
          }),'blocked feedback '+width+' '+label)
        }
      }
      await walk(1092)
      await state(168,28)
      assert.match(await page.locator('#deck').innerText(),/ICE WALL/)
      await rotate('size')
      // Preserve the paid command's slot in both deck modes and all
      // supported phone dimensions, rather than shifting another action.
      const cutLayouts=new Map()
      const slots=async after=>{
        for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
          await page.setViewportSize({width:w,height:h})
          await wait(180)
          for(const scenic of [false,true]){
            const toggle=page.getByRole('button',{name:scenic?'View':'Controls',exact:true})
            if(await toggle.count())await toggle.tap()
            await wait(180)
            const key=w+'x'+h+'/'+scenic
            assert.equal(await page.locator('#shell').evaluate(el=>el.classList.contains('scenic')),scenic)
            const pause=await control(1100).boundingBox()
            if(!after)cutLayouts.set(key,{pause,drill:await control(1096).boundingBox()})
            else {
              assert.deepEqual(pause,cutLayouts.get(key).pause,'Pause remains in its slot '+key)
              const {x,y,width,height}=cutLayouts.get(key).drill
              const occupant=await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('button'),[x+width/2,y+height/2])
              assert.equal(occupant,false,'a completed Drill leaves no replacement at its old position '+key)
            }
          }
        }
        await page.getByRole('button',{name:'Controls',exact:true}).tap()
        await wait(180)
      }
      await slots(false)
      // A paid Drill disappears on success; a repeated physical tap at
      // the same location must not become an unrelated command.
      const drilling=await control(1096).boundingBox()
      const pauseBefore=await control(1100).boundingBox()
      const tapPoint={id:1,x:drilling.x+drilling.width/2,y:drilling.y+drilling.height/2}
      const drillingInput=await page.context().newCDPSession(page)
      const tapDrill=async(end='touchEnd')=>{
        await drillingInput.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tapPoint]})
        await drillingInput.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]})
      }
      const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const uncut=await save()
      await tapDrill('touchCancel')
      await wait(340)
      assert.equal(await save(),uncut,'canceling a paid action must not change the save')
      await state(256+474,0)
      await tapDrill()
      await control(1096).waitFor({state:'detached'})
      const pauseAfter=await control(1100).boundingBox()
      const currentPage=()=>page.locator('#shell').getAttribute('data-page')
      await tapDrill()
      await wait(350)
      assert.equal(await currentPage(),'62','repeating a Drill tap cannot enter Pause')
      assert.deepEqual(pauseAfter,pauseBefore,'Pause must not move into the old Drill slot')
      await state(256+474,8)
      await advanceReady(true)
      const cut=await save()
      // A longer press released or canceled on the former Drill slot
      // also must not transfer to movement or an unrelated action.
      for(const end of ['touchEnd','touchCancel']){
        await drillingInput.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tapPoint]})
        await wait(340)
        await drillingInput.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]})
        await wait(340)
        assert.equal(await currentPage(),'62')
        assert.equal(await save(),cut,'old Drill slot cannot mutate the expedition')
      }
      await drillingInput.detach()
      await slots(true)
      assert.equal(await save(),cut,'rotating after the cut must preserve the expedition')
      await snap('wall-open')
      await walk(1093)
      assert.match(await notice.innerText(),/WALL BEHIND/)
      assert.match(await page.locator('#deck').innerText(),/AHEAD BORE/)
      assert.equal(await control(1096).count(),0)
      assert.equal(await control(1092).evaluate(b=>b.classList.contains('primary')),true)
    }
    await walk(1092)
    await state(168,20)
    await snap('cut')
    await walk(1094,1092)
    await state(168,21)
    await snap('store')
    if(mobile){
      assert.equal(await page.locator('#deck button').count(),7)
      await rotate('store')
      const input=await page.context().newCDPSession(page)
      const hold=async(id,key,end='touchEnd')=>{
        const b=await control(id).boundingBox()
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
        if(key)await page.keyboard.press(key)
        await wait(340)
        const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
        const prior=await save()
        await input.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]})
        await wait(340)
        assert.equal(await save(),prior,'a held '+id+' must not transfer to a new command or target')
        await state(168,21)
      }
      await hold(1096,'d')
      await hold(1092,'a')
      await hold(1096,null,'touchCancel')
      await input.detach()
    }
    await walk(mobile?1097:1098)
    const sensor=mobile?1:3
    await state(171,sensor)
    await page.reload()
    await ready()
    await use(1,'Enter')
    await state(171,sensor)
    await state(168,21)
    await snap('reload')
    await walk(1094,1092,1094,1092,1092,1092,1092,1099)
    await state(168,0)
    await state(171,mobile?1:4)
    await snap('outside')
    if(mobile && process.argv.includes('--round-trip')){
      // No new file imports. Leave the instrument behind, orbit and
      // return via the older east corridor without using the shortcut.
      page.setDefaultTimeout(150000)
      for(const id of [974,977,975])await use(id)
      await state(148,0)
      await use(971)
      await state(120,3)
      await use(936)
      await state(120,4)
      await state(171,2)
      await snap('orbit')
      await page.reload()
      await ready()
      await use(1)
      for(const id of [1181,930,931])await use(id)
      await state(120,3)
      await snap('landed')
      for(const id of [970,974,1090,975])await use(id)
      await state(148,0)
      await use(971)
      await state(168,25)
      await walk(1092,1092,1092,1092,1095,1092)
      await state(168,21)
      await walk(1098)
      await state(171,3)
      await walk(1093,1095,1092,1092,1092,1092,1099)
      await state(168,0)
      await state(171,4)
      await snap('delivered')
      console.log('PASS offline touch ascent, restart in orbit, landing and seismic record delivery')
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline cave approach, equipment, cold load and exit',mobile?'touch deposit':'desktop recovery')
  }catch(e){await snap('failure');throw e}
  finally{await page.close()}
}
try{
  if(!process.argv.includes('--desktop'))await expedition(true)
  if(!process.argv.includes('--mobile'))await expedition(false)
}finally{await browser.close()}
