// Generate build/mayday.sav with node tests/mayday.mjs --fixtures.
// For --repair generate build/life-suit.sav with node tests/life.mjs --fixtures.
// Use real key and tap events after disconnecting. Only read durable bytes.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const repair=process.argv.includes('--repair')
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function flight(mobile){
  const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>errors.push(e.message))
  const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(100)}
  const press=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await page.waitForTimeout(150)}
  const ready=async()=>{await page.waitForSelector('#status',{state:'hidden'});await page.waitForTimeout(350)}
  const state=async(s,fuel)=>{
    await page.waitForFunction(([s,fuel,repair])=>{
      const raw=atob(localStorage.getItem('sunwake.flight')||'')
      if(raw.charCodeAt(28)!==(repair?8:7))return false
      const dv=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
      const aid=dv.byteLength-(repair?84:72)
      if(repair){
        const air=dv.getUint32(aid+72,true),hull=aid-4100
        if(dv.getUint32(aid+76,true)!==7 || dv.getUint32(aid+64,true)!==6)return false
        if(dv.getUint32(hull+3592,true)!==Number(s!==5) ||
           dv.getUint32(hull+3836,true)!==Number(s===5) ||
           dv.getUint32(aid+48,true)!==Number(s===5))return false
        if(s===5?air>=10800:air!==10800)return false
      }
      return dv.getUint32(aid,true)===s && dv.getUint32(100,true)===fuel
    },[s,fuel,repair])
  }
  async function check(name){
    for(const [width,height] of mobile?sizes:[[1280,720]]){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(320)
      await page.screenshot({path:(repair?'build/patch-':'build/aid-')+name+'-'+width+'.png'})
      if(!mobile)continue
      const errors=await page.locator('#deck button,#deck .brief,#deck .readings,#patrol').evaluateAll(nodes=>nodes.flatMap(b=>{
        const r=b.getBoundingClientRect()
        if(!r.width)return []
        const blocked=b.tagName==='BUTTON'&&(r.width<44||r.height<44||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)
        return blocked||r.x<0||r.right>innerWidth+.5||r.y<0||r.bottom>innerHeight+.5||
          b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1?[[b.innerText,r.width,r.height,b.scrollWidth,b.scrollHeight]]:[]
      }))
      assert.deepEqual(errors,[],name+' '+width+' '+JSON.stringify(errors))
    }
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(mobile)await press(4)
    else await page.locator('#view canvas').click({position:{x:210,y:552}})
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),mobile?press(9):page.locator('#view canvas').click({position:{x:570,y:408}})])
    await chooser.setFiles(resolve(repair?'build/life-suit.sav':'build/mayday.sav'))
    await page.waitForTimeout(500)
    await check('dry')
    if(mobile){await press(1139);await press(1141)}
    else {await key('KeyY');await key('ArrowDown');await key('Enter')}
    if(repair){
      if(mobile)await press(1141)
      else await key('Enter')
    }
    await check('send')
    if(mobile){
      assert.match(await page.locator('.brief').innerText(),repair?/FINCH/:/MIST/)
      await press(1142)
    }else {await key('ArrowDown');await key('Enter')}
    const start=repair?10000:0
    await state(2,start)
    await page.reload()
    await ready()
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    if(mobile)await press(1)
    else await key('Enter')
    await state(3,start)
    if(mobile)await press(1139)
    else await key('KeyY')
    await check('offer')
    if(mobile){
      assert.match(await page.locator('.brief').innerText(),repair?/1 KIT[\s\S]*1 CR[\s\S]*SUIT ONLY/:/1500[\s\S]*FREE/)
      await press(1144)
    }else {await key('ArrowDown');await key('ArrowDown');await key('Enter')}
    await state(4,start)
    // Let a second elapse, then pause via the same channel. A pause must
    // preserve the same remaining time across every phone rotation.
    await page.waitForTimeout(1150)
    if(mobile)await press(1139)
    else await key('KeyY')
    const client=await page.context().newCDPSession(page)
    async function remaining(){
      const tree=await client.send('Accessibility.getFullAXTree')
      const ax=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
      const text=ax.replace(/\s+/g,' ')
      const match=text.match(/SERVICE SEC LEFT ([12])/)
      assert.ok(match,text)
      assert.doesNotMatch(text,/3 SEC/)
      if(mobile)assert.ok((await page.locator('.brief').innerText()).replace(/\s+/g,' ').includes(match[0]))
      return match[1]
    }
    const before=await remaining()
    await check('working')
    assert.equal(await remaining(),before)
    if(mobile)await press(1140)
    else await key('Enter')
    await state(5,repair?start:1500)
    if(mobile)await press(1139)
    else await key('KeyY')
    await check('done')
    if(mobile&&repair)assert.match(await page.locator('.brief').innerText(),/AIR LOOP OK/)
    if(mobile&&repair){
      await press(1143)
      await page.waitForSelector('.life-support')
      assert.equal(await page.locator('#deck .thrust').isDisabled(),false)
      assert.equal(await page.locator('#deck .brake').isDisabled(),false)
      assert.doesNotMatch(await page.locator('#deck .thrust').evaluate(b=>getComputedStyle(b).textDecoration),/line-through/)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline Mayday, cold intercept and consent',repair?'suit to sealed hull':'fuel',mobile?'touch':'keyboard')
  }finally{await page.close()}
}
try{await flight(true);await flight(false)}finally{await browser.close()}
