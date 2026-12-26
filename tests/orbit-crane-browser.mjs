// Run orbit-crane.mjs --fixtures, then serve dist/ on a fresh origin.
// These independent approaches begin before velocity match, not in a berth.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function visit(width,height,founder,port,back,{plan=false,touch=width<640,locker=false,empty=false}={}){
  const name=(plan?(back?'plan-take-':'plan-build-'):(back?'back-':'start-'))+founder+'-'+port
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const file=empty?'build/'+(locker?'thorn':'crane')+'-empty-'+founder+'.sav':locker?'build/thorn-find-0.sav':'build/crane-'+name+'.sav'
  const bytes=readFileSync(file,'base64')
  const initial=Buffer.from(bytes,'base64')
  const nav=excursionOffset(initial)+3956,arm=nav+100+12*port,ore=nav-3956-4096-580+24
  const free=initial.readUInt32LE(ore),tick=initial.readUInt32LE(0)
  const identity=port*65536+(founder+1)*256
  const snap=id=>page.screenshot({path:'build/orbit-crane-'+name+'-'+width+'-'+id+'.png'})
  const key=async name=>{await page.keyboard.press(name);await page.waitForTimeout(140)}
  async function check(held,stock,trip){
    await page.waitForFunction(({arm,held,ore,stock,trip})=>{
      const b=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      const v=new DataView(b.buffer)
      return v.getUint32(arm,true)===held && v.getUint32(ore,true)===stock &&
        v.getUint32(arm+8,true)===trip
    },{arm,held:identity+held,ore,stock,trip})
  }
  async function resume(expected){
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    assert.equal(await save(),expected)
    if(touch)await button(1).tap()
    else await key('Enter')
  }
  async function choose(id){
    if(touch){
      const b=button(id)
      await b.waitFor()
      const bounds=await b.boundingBox()
      assert(bounds.height>=44&&bounds.width>=44&&bounds.y>=0&&bounds.y+bounds.height<=page.viewportSize().height)
      assert(await b.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }))
      await snap(id)
      await b.tap()
      await b.waitFor({state:'detached'})
      // An immediate repeat in the retired slot must not move any ore.
      await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2)
    }else{
      await key('Tab')
      await snap(id)
      await key('Enter')
    }
  }
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.locator('#status').waitFor({state:'hidden'})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.evaluate(bytes=>localStorage.setItem('sunwake.flight',bytes),bytes)
  await page.context().setOffline(true)
  await resume(bytes)
  if(plan){
    const cdp=touch?null:await page.context().newCDPSession(page)
    async function read(target){
      await page.waitForFunction(({target,touch})=>{
        const text=touch?document.querySelector('.brief')?.textContent:
          document.querySelector('#view canvas')?.getAttribute('aria-description')
        return text?.includes(target)
      },{target,touch})
      if(!touch){
        const {nodes}=await cdp.send('Accessibility.getFullAXTree')
        const canvas=nodes.find(n=>!n.ignored&&n.role?.value==='Canvas')
        return canvas.description.value.replace(/\s+/g,' ')
      }
      const brief=page.locator('.brief')
      assert(await brief.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1))
      assert(await page.locator('#deck button').evaluateAll(nodes=>nodes.every(el=>{
        const r=el.getBoundingClientRect()
        return r.height>=44&&r.width>=44&&r.top>=0&&r.bottom<=innerHeight
      })))
      return (await brief.innerText()).replace(/\s+/g,' ')
    }
    async function next(){
      if(touch)return button(1101).tap()
      await key('Tab')
      assert.match(await read('Selected NEXT TARGET'),/Selected NEXT TARGET/)
      await key('Enter')
    }
    async function find(target){
      if(touch)await choose(empty?1238:1234)
      else{
        for(let i=0;i<3;i++)await key('Tab')
        await read(empty?'Selected FIND EMPTY':'Selected FIND ORE')
        await key('Enter')
      }
      const result=await read(target)
      assert.doesNotMatch(result,/FIND ORE|FIND EMPTY/)
      return result
    }
    if(empty){
      const quote=await find(locker?'THORN':'NACRE')
      assert.match(quote,locker?/SHIP ORE 10 .*LOCKER BUILT .*STORE 1 ORE .*ORE AFTER 9 .*NO CREW/:
        /SHIP ORE 6 .*CRANE BUILT .*SEND 2 ORE .*ORE AFTER 4 .*BAY EMPTY/)
      await snap(locker?'resupply-thorn':'resupply-nacre')
      const nextPlan=await save()
      const current=Buffer.from(nextPlan,'base64')
      assert.equal(current.readUInt32LE(ore),free)
      assert.equal(current.readUInt32LE(0),tick)
      await resume(nextPlan)
      await read(locker?'THORN':'NACRE')
      assert.deepEqual(errors,[])
      console.log('PASS offline empty bay route',width,height,locker?'Thorn':'Nacre')
      await page.close()
      return
    }
    if(locker){
      await read('NACRE')
      assert.match(await find('THORN'),/SHIP ORE 9 .*LOCKER BUILT .*TAKE 1 ORE .*ORE AFTER 10 .*NO CREW/)
      await snap('locker')
      assert.deepEqual(errors,[])
      console.log('PASS offline locker retrieval route',width,height)
      await page.close()
      return
    }
    const report=await read(back?'VESPER':'NACRE')
    assert.match(report,back?/SHIP ORE 4 .*CRANE BUILT .*TAKE 2 ORE .*ORE AFTER 6 .*BAY 2 ORE/:
      /SHIP ORE 12 .*CRANE 3 ORE .*SEND 2 ORE .*ORE AFTER 7/)
    await snap('quote')
    if(back){
      await next()
      assert.match(await read('THORN'),/SHIP ORE 4 .*LOCKER 2 ORE .*STORE 1 ORE .*ORE AFTER 1 .*NO CREW/)
      await snap('empty-locker')
      await next()
      assert.match(await read('NACRE'),/SHIP ORE 4 .*CRANE BUILT .*SEND 2 ORE .*ORE AFTER 2 .*BAY EMPTY/)
      assert.match(await find('VESPER'),/TAKE 2 ORE .*ORE AFTER 6 .*BAY 2 ORE/)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline outbound stock comparison',width,height,name)
    await page.close()
    return
  }
  for(const id of [1109,1114,1115]){
    if(touch){
      assert.equal(await button(1231).count(),0)
      await button(id).tap()
    }else{
      if(id!==1109)await key('Enter')
      await key('Enter')
    }
  }
  if(touch){await button(1160).tap();await button(1161).waitFor()}
  else await key('v')
  const docked=Buffer.from(await save(),'base64')
  assert.equal(docked.readUInt32LE(nav+36),3)
  assert.equal(docked.readUInt32LE(ore),free)
  if(!back){
    await choose(1231)
    await check(3,free-3,0)
    if(touch)await page.setViewportSize({width:height,height:width})
  }
  await choose(back?1233:1232)
  await check(back?3:5,back?free+2:free-5,tick)
  const settled=await save()
  await snap('receipt')
  await resume(settled)
  if(touch){
    await page.locator('.brief').filter({hasText:back?'TOOK 2 ORE':'SENT 2 ORE'}).waitFor()
    for(const id of [1231,1232,1233])assert.equal(await button(id).count(),0)
  }
  assert.equal(await save(),settled)
  assert.deepEqual(errors,[])
  console.log('PASS offline match, request, dock, crane and cold receipt',width,name)
  await page.close()
}
try{
  if(process.argv.includes('--empty')){
    for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[640,360]])
      for(const locker of [false,true])await visit(w,h,0,1,false,{plan:true,touch:w!==640,locker,empty:true})
  }else if(process.argv.includes('--plan')){
    for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[640,360]]){
      if(process.argv.includes('--locker'))await visit(w,h,0,1,false,{plan:true,touch:w!==640,locker:true})
      await visit(w,h,0,1,false,{plan:true,touch:w!==640})
      await visit(w,h,0,2,true,{plan:true,touch:w!==640})
    }
  }else for(const [w,h,f,p] of [[320,568,0,1],[390,844,1,2],[1280,720,1,1]]){
    await visit(w,h,f,p,false)
    await visit(w,h,f,p,true)
  }
}finally{await browser.close()}
