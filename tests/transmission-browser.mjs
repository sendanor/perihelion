// Run transmission.mjs --fixtures first. Send through the real channel,
// then resume from the ordinary checkpoint with no packet reconstruction.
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
    let checkpoint=readFileSync('build/transmission.sav','base64')
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),checkpoint)
    await page.context().setOffline(true)
    for(const phase of ['live','restored']){
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      assert.equal(await saved(),checkpoint)
      if(!phone)await watchFrame(page)
      if(phone)await tap(1)
      else await keys('Enter')
      if(phase==='live'){
        if(phone)for(const id of [1139,1141,1141,1142])await tap(id)
        else await keys('KeyY','ArrowDown','Enter','Enter','ArrowDown','Enter')
        await page.waitForFunction(()=>{
          const bytes=atob(localStorage.getItem('sunwake.flight'))
          return bytes.charCodeAt(28)===8 && bytes.charCodeAt(bytes.length-8)===7 &&
            bytes.charCodeAt(bytes.length-84)===2
        })
      }
      if(phone)await tap(1139)
      else await keys('KeyY')
      for(const size of phone?[viewport,{width:568,height:320},{width:390,height:844},{width:844,height:390}]:[viewport]){
        await page.setViewportSize(size)
        await wait()
        const tree=await client.send('Accessibility.getFullAXTree')
        const ax=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ')
        const visible=phone?await note.innerText():await frameText(page)
        await page.screenshot({path:'build/transmission-'+phase+'-'+size.width+'.png'})
        for(const report of [visible,ax]){
          const text=report.replace(/\s+/g,' ')
          assert.match(text,/FINCH.*FLYING TO YOUR POSITION/)
          assert.match(text,/AIR RESERVE SEC \d+/)
          assert.match(text,/SENT TANK 10000/)
          assert.doesNotMatch(text,/ACCEPT REPAIR/)
          if(phase==='live'){
            assert.match(text,/SENT AIR SEC [1-9]/)
            assert.match(text,/SENT VX CM\/S -\s*1235/)
            assert.match(text,/SENT VY CM\/S 525/)
            assert.match(text,/SENT VZ CM\/S 0/)
            assert.doesNotMatch(text,/SENT AIR NOT SAVED.*SENT VECTOR NOT SAVED/)
          }else{
            assert.match(text,/SENT AIR NOT SAVED.*SENT VECTOR NOT SAVED/)
            assert.doesNotMatch(text,/SENT AIR SEC|SENT V[XYZ] CM\/S/)
          }
        }
        if(phone)assert.ok(await note.evaluate(n=>
          n.scrollHeight<=n.clientHeight+1 && n.scrollWidth<=n.clientWidth+1))
        console.log('PASS offline Finch transmission',phase,size.width)
      }
      if(phase==='live'){
        if(phone){
          await tap(1140)
          await page.getByRole('button',{name:'Pause',exact:true}).tap()
          await wait()
        }else await keys('Enter','Escape')
        checkpoint=await saved()
        const raw=Buffer.from(checkpoint,'base64')
        assert.equal(raw.readUInt32LE(raw.length-84),2)
      }
    }
  }finally{await page.close()}
}
try{for(const phone of [true,false])await run(phone)}finally{await browser.close()}
