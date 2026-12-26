// Run mayday.mjs --fixtures first. Restore Jade at each station offline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(phone){
  const viewport=phone?{width:320,height:568}:{width:640,height:360}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  const client=await page.context().newCDPSession(page)
  const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const note=page.locator('#deck .brief')
  const wait=()=>page.waitForTimeout(180)
  const tap=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await wait()}
  const keys=async(...codes)=>{for(const key of codes){await page.keyboard.press(key);await wait()}}
  page.setDefaultTimeout(12000)
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))

    await page.context().setOffline(true)
    for(const x of [1800,3900]){
      // End the previous flight before staging the next save. A hidden flight saves on reload.
      if(x===3900){
        assert((await page.reload()).fromServiceWorker())
        await page.locator('#status').waitFor({state:'hidden'})
        await page.setViewportSize(viewport)
      }
      const raw=readFileSync('build/berth-'+x+'.sav')
      await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),raw.toString('base64'))
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      if(!phone)await watchFrame(page)
      const resume=async()=>phone?tap(1):keys('Enter')
      const cockpit=async()=>phone?page.locator('#deck').innerText():frameText(page)
      await resume()
      assert.match((await cockpit()).replace(/\s+/g,' '),/BERTH FUEL \/ OPEN MAYDAY/)
      await page.screenshot({path:'build/berth-hint-'+x+'-'+page.viewportSize().width+'.png'})
      if(phone)await tap(1139)
      else await keys('KeyY')
      for(const size of phone?[viewport,{width:568,height:320},{width:390,height:844},{width:844,height:390}]:[viewport]){
        await page.setViewportSize(size)
        await wait()
        const tree=await client.send('Accessibility.getFullAXTree')
        const ax=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
        const visible=phone?await note.innerText():await frameText(page)

        for(const text of [ax,visible]){
          assert.match(text,x===1800?/TOW TO HAVEN/:/TOW TO KESTREL/)
          assert.match(text.replace(/\s+/g,' '),/BERTH FUEL UNITS 1500.*FREE .* INSTANT/)
        }
        if(phone)assert(await page.locator('[data-action="1145"]').evaluate(b=>{
          const r=b.getBoundingClientRect()
          return r.width>=44&&r.height>=44&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b
        }))
        await page.screenshot({path:'build/hose-'+x+'-'+size.width+'.png'})
      }
      assert.equal(Buffer.from(await saved(),'base64').readUInt32LE(100),0)
      if(phone)await tap(1145)
      else await keys('ArrowDown','ArrowDown','Enter')
      await page.waitForFunction(()=>atob(localStorage.getItem('sunwake.flight')).charCodeAt(100)===220)
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      const after=Buffer.from(await saved(),'base64')
      assert.equal(after.readUInt32LE(100),1500)
      assert.equal(after.readUInt32LE(140),raw.readUInt32LE(140)-1500)
      for(const field of [44,52,144,2708])assert.equal(after.readUInt32LE(field),raw.readUInt32LE(field))
      if(!phone)await watchFrame(page)
      await resume()
      assert.doesNotMatch(await cockpit(),/BERTH FUEL \/ OPEN MAYDAY/)
      const local=x===1800?'HAVEN':'KESTREL'
      const far=x===1800?'KESTREL':'HAVEN'
      for(const port of [local,far,local]){
        if(phone)await tap(1121)
        else await keys('Tab')
        const label=phone?await page.locator('#deck [data-action="1121"]').innerText():await cockpit()
        assert.ok(label.toUpperCase().includes(port),label)
        assert.equal(Buffer.from(await saved(),'base64').readUInt32LE(100),1500)
      }
      console.log('PASS offline berth',x,phone?'touch':'keyboard')
    }
  }finally{await page.close()}
}
try{for(const phone of [true,false])await run(phone)}finally{await browser.close()}
