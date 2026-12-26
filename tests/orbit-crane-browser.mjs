// Run orbit-crane.mjs --fixtures, then serve dist/ on a fresh origin.
// These independent approaches begin before velocity match, not in a berth.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function visit(width,height,founder,port,back){
  const touch=width<640,name=(back?'back-':'start-')+founder+'-'+port
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const save=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const bytes=readFileSync('build/crane-'+name+'.sav','base64')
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
  for(const [w,h,f,p] of [[320,568,0,1],[390,844,1,2],[1280,720,1,1]]){
    await visit(w,h,f,p,false)
    await visit(w,h,f,p,true)
  }
}finally{await browser.close()}
