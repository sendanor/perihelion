// Run pad-rover.mjs --fixtures before serving dist. Only the first opening
// stages a save. Continue after driving uses ordinary offline persistence.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
try{
  const sizes=[['A',320,568],['B',390,844]]
  const repeat=process.argv.includes('--repeat')
  const runs=repeat?[2,3].flatMap(n=>sizes.map(size=>[...size,n])):sizes
  for(const [letter,width,height,taps] of runs){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const input=await page.context().newCDPSession(page)
    const button=id=>page.locator('#deck [data-action="'+id+'"]')
    const save=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    const first=readFileSync('build/deck-'+letter+'.sav')
    const flight=excursionOffset(first)+2304
    page.setDefaultTimeout(16000)
    async function resume(expected){
      assert((await page.reload()).fromServiceWorker())
      await button(1).waitFor()
      assert.deepEqual(await save(),expected)
      await button(1).tap()
    }
    const check=async(id,w,h,name)=>{
      await button(id).waitFor()
      await page.waitForTimeout(300)
      const r=await button(id).boundingBox()
      assert(r.height>=44&&r.width>=44&&r.x>=0&&r.y>=0&&r.x+r.width<=w&&r.y+r.height<=h)
      const visible=await button(id).evaluate(el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        return document.elementFromPoint(x+width/2,y+height/2)===el
      })
      assert(visible)
      await page.screenshot({path:'build/deck-'+letter+'-'+name+'-'+w+'.png'})
    }
    async function hold(label,until){
      const r=await page.getByRole('button',{name:label,exact:true}).boundingBox()
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
      await page.getByText(until).first().waitFor()
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),first.toString('base64'))
    await page.context().setOffline(true)
    await resume(first)
    await check(970,width,height,'parked')
    assert(await button(1208).isDisabled())
    await button(970).tap()
    await check(971,width,height,'wheel')
    assert.match(await page.locator('.landing-data').innerText(),new RegExp('PAD '+letter))
    if(repeat){
      const b=await button(971).boundingBox()
      const x=b.x+b.width/2,y=b.y+b.height/2
      for(let i=0;i<taps;i++){
        await page.touchscreen.tap(x,y)
        await page.waitForTimeout(taps===2?245:210)
      }
      await page.waitForTimeout(450)
      const stopped=await save()
      assert.equal(stopped.readUInt32LE(flight+120),3,'Repeated Board must not launch')
      assert.deepEqual(stopped.subarray(flight,flight+120),first.subarray(flight,flight+120))
      assert.deepEqual(stopped.subarray(-1032,-8),first.subarray(-1032,-8))
      assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.dataset.action,[x,y]),'1208')
      await button(939).tap()
      await button(1).waitFor()
      await page.waitForTimeout(300)
      await resume(await save())
      await check(998,width,height,'safe')
      const restored=await save()
      assert.equal(restored.readUInt32LE(flight+120),3)
      assert.deepEqual(restored.subarray(flight,flight+120),first.subarray(flight,flight+120))
      assert.deepEqual(restored.subarray(-1032,-8),first.subarray(-1032,-8))
      await button(998).tap()
      await button(934).tap()
      await page.waitForFunction(([p,reserve])=>{
        const bytes=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
        const view=new DataView(bytes.buffer)
        return view.getUint32(p+120,true)===2 && view.getFloat64(p+96,true)<reserve-1
      },[flight,first.readDoubleLE(flight+96)])
      assert.deepEqual(errors,[])
      console.log('PASS repeated Board stays parked, separate manual and auto launch',letter,width,taps)
      await page.close()
      continue
    }
    await hold('Reverse',/PAD EDGE/i)
    await page.setViewportSize({width:height,height:width})
    await check(971,height,width,'edge')
    await button(971).tap()
    await page.waitForTimeout(300)
    await button(939).tap()
    await button(1).waitFor()
    await page.waitForTimeout(300)
    const parked=await save()
    assert.equal(parked.readUInt32LE(flight+120),7)
    assert(parked.readFloatLE(flight+132)>7.4)
    await resume(parked)
    await check(971,height,width,'restored')
    if(letter==='A')await hold('Drive',/LANDER STOP/i)
    else{
      await button(972).tap()
      await page.getByText(/RETURNING/i).first().waitFor()
      await page.getByText(/BOARD OR INSPECT/i).first().waitFor()
      await check(971,height,width,'guided')
    }
    await button(971).tap()
    await check(970,height,width,'returned')
    assert.equal(await button(1208).innerText(),'AT SITE '+letter)
    const returned=await save()
    assert.equal(returned.readUInt32LE(flight+120),3)
    assert.deepEqual(returned.subarray(flight,flight+120),first.subarray(flight,flight+120))
    assert.deepEqual(returned.subarray(-1032,-8),first.subarray(-1032,-8))
    assert.deepEqual(errors,[])
    console.log('PASS offline touch',letter,width,height,'rotation, resume and board')
    await page.close()
  }
  // The polar checkpoint is optional when using only archived approaches.
  if(process.argv.includes('--pole')){
    const page=await browser.newPage({viewport:{width:640,height:360}})
    const bytes=readFileSync('build/deck-polar-drive.sav')
    const offset=excursionOffset(bytes)+2304
    const saved=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
    await page.goto(url)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(data=>localStorage.setItem('sunwake.flight',data),bytes.toString('base64'))
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.deepEqual(await saved(),bytes)
    await page.keyboard.press('Enter')
    const waitFor=async(index,value)=>page.waitForFunction(([index,value])=>
      atob(localStorage.getItem('sunwake.flight')).charCodeAt(index)===value,[index,value])
    await page.waitForTimeout(500)
    await page.keyboard.press('f')
    await waitFor(offset+148,1)
    await waitFor(offset+148,0)
    assert.equal((await saved()).readUInt32LE(offset+120),7)
    await page.waitForTimeout(300)
    await page.screenshot({path:'build/deck-polar-640.png'})
    await page.keyboard.press('Enter')
    await waitFor(offset+120,3)
    const result=await saved()
    assert.deepEqual(result.subarray(offset,offset+120),bytes.subarray(offset,offset+120))
    assert.deepEqual(result.subarray(offset+192,offset+208),bytes.subarray(offset+192,offset+208))
    assert.deepEqual(result.subarray(-1032,-8),bytes.subarray(-1032,-8))
    console.log('PASS polar rover restored offline, F, Enter and parked compass')
    await page.close()
  }
}finally{await browser.close()}
