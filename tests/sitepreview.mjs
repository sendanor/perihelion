// The same draft via mouse in 3D first and touch in plan view first.
// Pass --browser to replay those inputs offline in Chrome.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'

const mod=new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(mod).exports
const save=g=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
function start(){
  const g=fresh()
  const tick=n=>{while(n-->0)g.update(0)}
  g.boot(0)
  for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
  tick(7500)
  g.key(1)
  tick(180)
  g.key(19)
  for(const id of [101,111,114,115,930,931,938]){
    g.frame(0)
    g.touch_action(g.scene.value,id)
    if(id===931)tick(4500)
  }
  assert.equal(g.scene.value,50)
  assert.equal(g.ore(),12)
  return save(g)
}

const initial=start()
const points={
  // Actual visible ground under the two cameras, including outcrop F2.
  F2:[[236,208],[245,248]], D4:[[181,152],[187,190]], E4:[[212,156],[216,190]],
  D5:[[189,134],[187,161]], E5:[[217,138],[216,161]], F4:[[244,160],[245,190]],
  E3:[[206,177],[216,219]]
}
const inputs=['F2',950,'D4',950,950,958,'E4',950,953,'D5',950,'E5',950,956,
              950,958,952,'F4',950,956,954,950,955,'E3',950]
const actions={952:[569,81],950:[505,54],953:[453,106],954:[563,106],955:[453,134],956:[569,134],958:[505,189]}
const bytesOf=encoded=>encoded.slice(-4100+2560,-4100+3072)
function site(touch){
  const g=fresh(), bytes=new Uint8Array(g.memory.buffer), words=new Int32Array(g.memory.buffer)
  bytes.set(initial,5440000)
  assert.equal(g.unpack(initial.length),1)
  g.boot(1)
  g.hd.value=1
  g.touchUI.value=+touch
  g.frame(0)
  g.key(1)
  const p=7102560
  const layout=()=>bytes.slice(p,p+512)
  const preview=()=>{
    const old=layout()
    g.frame(0)
    assert.deepEqual(layout(),old)
    assert.equal(g.ore(),12)
    const runs=Array.from({length:g.runsDrawn.value},(_,i)=>{
      const r=5308416+128*i
      return {x:words[r/4],y:words[r/4+1],text:String.fromCharCode(...bytes.slice(r+16,r+16+bytes[r+14]))}
    })
    return runs.filter(r=>r.y===16 || (r.x>=410 && r.y>=242 && r.y<=290))
      .sort((a,b)=>a.y-b.y||a.x-b.x).map(r=>r.text).join(' ')
  }
  function pointer(x,y){g.pointer(x,y,1);g.pointer(x,y,2)}
  function doInput(input){
    const old=layout()
    if(typeof input==='string'){
      pointer(...points[input][old[291]])
      const tile=(input.charCodeAt(0)-65)+8*(+input[1]-1)
      old[290]=tile^27
      assert.deepEqual(layout(),old,'only select '+input)
    }else if(touch)g.touch_action(50,input)
    else pointer(...actions[input])
    const text=preview()
    if(input===958){
      old[291]^=1
      assert.deepEqual(layout(),old,'view switch preserves the entire site')
    }
    return text
  }
  assert.match(preview(),/RISE 10 \/ 40 CM .*PAD 2 ORE CLEAR READY TO PLACE/)
  if(touch)doInput(958)
  // Inject a steep corner for the preview only. Both shipping sites are mild.
  const corner=p+128+2*(3+3*9)
  const survey=bytes[corner]
  bytes[corner]=7
  assert.match(preview(),/RISE 40 \/ 40 CM .*CLEAR READY TO PLACE/)
  bytes[corner]=8
  const steep=layout()
  assert.match(doInput(950),/RISE 50 \/ 40 CM .*BLOCKED GROUND TOO STEEP/)
  assert.deepEqual(layout(),steep)
  bytes[corner]=survey
  const history=inputs.map(input=>{
    const before=layout()
    const text=doInput(input)
    if(input==='E4'){
      // Pad's new half-link is blue, prospective corridor half mint.
      // Sample the centre stripe on either side of the projected seam.
      const [x,y]=before[291]?[200,190]:[197,151]
      const seam=65536/4+640*y+x
      assert.equal(words[seam]>>>0,0xfff5bc2a)
      assert.equal(words[seam+1]>>>0,0xffcff05a)
    }
    if(input==='F2')assert.match(text,/BLOCKED ROCK/)
    if(input==='D5')assert.match(text,/RISE 10 \/ 160 CM .*CLEAR JOIN A CORRIDOR/)
    if(input===956 && before[293]===4){
      assert.equal(before[29],2,'extend the corridor to F4')
      assert.equal(layout()[29],0,'undo the extension before adding storage')
    }
    if(input===956 && before[293]===3)assert.match(text,/POWER 2 ORE CLEAR READY TO PLACE DRAFT 3 ORE 3 SEC/)
    const after=layout()
    if(input===950 && after[293]===before[293])assert.deepEqual(after,before,'rejection atomic')
    after[291]=0
    return {text:text.replace(/^(3D TERRAIN|FLOOR PLAN) /,''),after}
  })
  assert.match(history.at(-1).text,/IN USE ADDED TO DRAFT DRAFT 10 ORE 10 SEC BUILT 0 OF 0/)
  assert.deepEqual([...layout().slice(298,303)],[27,28,36,29,20])
  assert.deepEqual(bytesOf(save(g)),layout())
  return {history,layout:layout()}
}
const mouse=site(false), touch=site(true)
assert.deepEqual(mouse.history,touch.history)
console.log('PASS matching 3D and plan picks, tool limits, outcrop, occupancy, connectivity, undo and draft quote')

// The physical target and the displayed price both belong to the press.
function pendingDraft(){
  const g=fresh()
  new Uint8Array(g.memory.buffer).set(initial,5440000)
  assert.equal(g.unpack(initial.length),1)
  g.boot(1)
  g.touchUI.value=1
  g.frame(0)
  g.key(1)
  const epoch=()=>{g.frame(0);return g.site_epoch.value}
  const use=id=>g.site_touch(50,id,epoch())
  const held=(id,change)=>{
    const start=epoch()
    change()
    const before=save(g)
    g.site_touch(50,id,start)
    if(id===957){
      // A new click on the previous frame must not buy the revised draft either.
      g.pointer(510,162,1)
      g.pointer(510,162,2)
      g.touch_action(50,957)
      assert.equal(g.ore(),12,'stale surface quote')
    }
    assert.deepEqual(save(g),before)
    assert.equal(g.ore(),12)
  }
  use(950)
  const pick=name=>{const [x,y]=points[name][0];g.pointer(x,y,1);g.pointer(x,y,2)}
  held(950,()=>pick('E4'))
  held(950,()=>{pick('D4');pick('E4')})
  held(950,()=>{use(953);use(952)})
  held(957,()=>use(950))
  held(957,()=>{use(956);use(950)})
  const totals=()=>Array.from(bytesOf(save(g)).slice(293,295))
  assert.deepEqual(totals(),[2,0])
  const confirm=epoch()
  g.site_touch(50,957,confirm)
  g.site_touch(50,957,confirm)
  assert.deepEqual(totals(),[2,2])
  assert.equal(g.ore(),9)
}
pendingDraft()
console.log('PASS held plot, tool and draft revisions rejected, fresh quote charged once')

async function holds(page,button){
  const input=await page.context().newCDPSession(page)
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const wait=()=>page.waitForTimeout(300)
  const order=async()=>{
    const raw=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const p=raw.length-4100+2560
    return [raw[p+293],raw[p+294],raw.readUInt32LE(p-256-6980+24)]
  }
  async function press(id,keys,end='touchEnd'){
    const b=await control(id).boundingBox()
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
    for(const key of keys)await page.keyboard.press(key)
    await wait()
    await input.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]})
    await wait()
  }
  await button(950)
  await wait()
  assert.deepEqual(await order(),[1,0,12])
  const blocked=page.locator('#deck .feedback[data-kind=Blocked]')
  const success=page.locator('#deck .feedback[data-kind=Success]')
  assert.match(await success.innerText(),/ADDED TO DRAFT/)
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await wait()
    const boxes=()=>page.locator('#deck button').evaluateAll(nodes=>nodes.map(b=>{
      const {x,y,width,height}=b.getBoundingClientRect()
      return [b.dataset.action,x,y,width,height,document.elementFromPoint(x+width/2,y+height/2)===b]
    }))
    const before=await boxes()
    for(const [id,x,y,w,h,top] of before)
      assert.ok(top && w>=44 && h>=44 && x>=0 && y>=0 && x+w<=width && y+h<=height,[width,id,x,y,w,h,top].join())
    assert.equal(await control(950).evaluate(b=>b.classList.contains('primary')),false)
    await button(950)
    await wait()
    assert.match(await blocked.innerText(),/PLOT OCCUPIED/)
    assert.deepEqual(await boxes(),before)
    assert.deepEqual(await order(),[1,0,12])
    await page.screenshot({path:'build/site-hold-'+width+'.png'})
  }
  await press(950,['d'])
  // Cursor movement alone need not write local storage.
  assert.match(await page.locator('.brief').innerText(),/E\s*4/)
  assert.equal(await control(950).evaluate(b=>b.classList.contains('primary')),true)
  await press(950,['a','d'])
  assert.deepEqual(await order(),[1,0,12])
  await control(950).focus()
  await press(957,['Enter'])
  assert.deepEqual(await order(),[2,0,12],'holding the two-ore quote cannot pay for three')
  await press(957,[],'touchCancel')
  await control(957).focus()
  await page.keyboard.down('Space')
  for(const key of ['a','d'])await page.keyboard.press(key)
  await wait()
  await page.keyboard.up('Space')
  await wait()
  assert.deepEqual(await order(),[2,0,12])
  await button(957)
  await wait()
  assert.deepEqual(await order(),[2,2,9])
  assert.match(await success.innerText(),/DRAFT PAID/)
  assert.equal(await blocked.count(),0)
  await input.detach()
  console.log('PASS touch and keyboard ownership of Add and Build Draft')
}

if(process.argv.includes('--browser')){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const mobile of [false,true]){
      const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
      const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
      await page.waitForSelector('#status',{state:'hidden'})
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      const point=async(x,y)=>{
        const r=await page.locator('canvas').boundingBox()
        const pos=[r.x+r.width*x/640,r.y+r.height*y/360]
        if(mobile)await page.touchscreen.tap(...pos)
        else await page.mouse.click(...pos)
      }
      const button=id=>page.locator('#deck [data-action="'+id+'"]').tap()
      if(mobile)await button(4)
      else await point(105,276)
      await page.waitForTimeout(300)
      const [picker]=await Promise.all([page.waitForEvent('filechooser'),mobile?button(9):point(285,204)])
      await picker.setFiles({name:'site.sav',mimeType:'application/octet-stream',buffer:Buffer.from(initial)})
      await page.waitForTimeout(650)
      let view=0
      for(const input of mobile?[958,...inputs]:inputs){
        if(typeof input==='string')await point(...points[input][view])
        else if(mobile)await button(input)
        else await point(...actions[input])
        if(input===958)view^=1
        await page.waitForTimeout(180)
      }
      if(mobile){
        assert.match((await page.locator('.brief').textContent()).replace(/\s+/g,' '),/RISE 10 \/ 160 CM .*IN USE DRAFT 10 ORE 10 SEC/)
        assert.match(await page.locator('#deck .feedback[data-kind=Success]').innerText(),/ADDED TO DRAFT/)
        const overflow=await page.locator('#deck').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
        assert.deepEqual(overflow,[0,0])
      }
      await page.screenshot({path:'build/sitepreview-'+(mobile?'phone':'mouse')+'.png'})
      const record=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      assert.deepEqual(bytesOf(new Uint8Array(Buffer.from(record,'base64'))),mobile?touch.layout:mouse.layout)
      if(mobile){
        await page.setViewportSize({width:390,height:844})
        await page.addInitScript(raw=>localStorage.setItem('sunwake.flight',raw),Buffer.from(initial).toString('base64'))
        await page.reload()
        await page.waitForSelector('#status',{state:'hidden'})
        await button(1)
        await page.waitForSelector('#shell[data-page="50"]')
        await holds(page,button)
      }
      assert.deepEqual(errors,[])
      await page.close()
    }
    console.log('PASS offline Chrome mouse and 320 px touch drafts match the linked game')
  }finally{await browser.close()}
}
