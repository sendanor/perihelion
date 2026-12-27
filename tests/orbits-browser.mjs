// Build the original Cutter checkpoint with node tests/landing.mjs --fixtures.
// All state changes go through the public UI, including the offline import.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
const fixture=resolve(process.env.BERTH_SAVE || 'build/land-berth.sav')
const sizes=[[320,568],[568,320],[390,844],[844,390]]

// The v3 Cutter starts at the mill before the first window. Inner slot
// conjunctions are rounded to the closest 60 Hz tick. Its 6 m/s² engine
// uses one unit per 100 mm/s, rounding each burn up separately.
const outward=[
  {departure:21956,arrival:44045,inject:32,capture:31,shadow:32143},
  {departure:10905,arrival:30936,inject:93,capture:93}
]
const returning=[
  {departure:278121,arrival:300210,inject:31,capture:32},
  {departure:291229,arrival:311260,inject:93,capture:93}
]

// Reopen the Nacre return from node tests/orbits.mjs --return-radio. The cockpit draws
// the callsign and response in separate columns on a single line.
async function desktopReply(inboundReceipt){
  const desktop=await browser.newPage({viewport:{width:1280,height:720}})
  desktop.setDefaultTimeout(5000)
  try{
    await desktop.addInitScript(receipt=>{
      const fill=CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,width){
        if(text==='RETURN ORBIT')window.callsign={x,y,width}
        if(text==='TO YOU / MOORING SECURE' && window.callsign?.y===y)
          window.radioLine={end:window.callsign.x+window.callsign.width,start:x,right:x+width}
        return fill.apply(this,arguments)
      }
      if(!sessionStorage.getItem('staged')){
        sessionStorage.setItem('staged','1')
        localStorage.setItem('sunwake.flight',receipt)
      }
    },inboundReceipt)
    await desktop.goto(url)
    await desktop.waitForSelector('#status',{state:'hidden'})
    await desktop.waitForFunction(async()=> (await navigator.serviceWorker.getRegistration())?.active?.state==='activated')
    // Activation alone does not control the first document. The
    // worker lets prior tabs finish, so acquire control on navigation.
    await desktop.reload()
    await desktop.waitForSelector('#status',{state:'hidden'})
    assert.ok(await desktop.evaluate(()=>!!navigator.serviceWorker.controller),'no active worker on second navigation')
    await desktop.context().setOffline(true)
    const response=await desktop.reload()
    assert.ok(response.fromServiceWorker(),'return receipt missed offline cache')
    await desktop.waitForSelector('#status',{state:'hidden'})
    const stored=()=>desktop.evaluate(()=>localStorage.getItem('sunwake.flight'))
    assert.equal(await stored(),inboundReceipt)
    await desktop.keyboard.press('Enter')
    const row=await desktop.waitForFunction(()=>window.radioLine,null,{timeout:3500})
    const {end,start,right}=await row.jsonValue()
    assert.ok(end+12<=start && right<=1248,'desktop reply overlaps the call or leaves the panel')
    assert.equal(await stored(),inboundReceipt)
    await desktop.screenshot({path:'build/orbit-return-radio.png'})
    console.log('PASS offline desktop radio columns',end,start,right)
  }catch(error){
    await desktop.screenshot({path:'build/orbit-return-failure.png'}).catch(()=>{})
    throw error
  }finally{await desktop.close()}
}

async function flight(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1280,height:720}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>errors.push(e.message))
  const snap=id=>page.screenshot({path:'build/orbit-'+(mobile?'phone-':'')+id+'.png'})
  const control=id=>page.locator('#deck [data-action="'+id+'"]')
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await page.waitForTimeout(320)
  }
  const action=async(id,key='Enter',x,y)=>{
    if(mobile)await control(id).tap()
    else if(key)await page.keyboard.press(key)
    else {
      const r=await page.locator('#view canvas').boundingBox()
      await page.mouse.click(r.x+x*r.width/640,r.y+y*r.height/360)
    }
    await page.waitForTimeout(180)
  }
  const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const state=async(...stages)=>{
    // Read only committed v6 events. In transit the most recent checkpoint
    // can lag the animation, so do not equate render counts with ship ticks.
    const handle=await page.waitForFunction(stages=>{
      const s=atob(localStorage.getItem('sunwake.flight')||'')
      if(s.charCodeAt(28)!==6)return
      const base=s.length-4100
      if(!stages.includes(s.charCodeAt(base+3968)))return
      const v=new DataView(Uint8Array.from(s,c=>c.charCodeAt(0)).buffer)
      const word=p=>v.getUint32(p,true)
      return {tick:word(0),fuel:word(100),spent:word(144),track:word(base+3956),
        fast:word(base+3960),inbound:word(base+3964),stage:word(base+3968),
        departure:word(base+3972),start:word(base+3976),survey:word(base+3980),
        radio:word(base+3992),breaches:word(base+3996)}
    },stages,{timeout:35000})
    const data=await handle.jsonValue()
    await handle.dispose()
    return data
  }
  const checkDeck=async plot=>{
    // Check geometry before a tap has a chance to scroll a clipped button.
    const blocked=await page.locator('#deck button').evaluateAll(nodes=>nodes.filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width<44 || r.height<44 || r.x<0 || r.y<0 ||
        r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
        b.scrollWidth>b.clientWidth || b.scrollHeight>b.clientHeight ||
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b
    }).map(b=>b.textContent))
    assert.deepEqual(blocked,[])
    if(!plot)return
    const box=await page.locator('#view').boundingBox()
    const c=await page.locator('#view canvas').boundingBox()
    assert.ok(box.width>=220 && box.height>=180,'visible orbit plot')
    assert.ok(c.x>=box.x-1 && c.x+316*c.width/640<=box.x+box.width+1)
    assert.ok(c.y+42*c.height/360>=box.y-1 && c.y+304*c.height/360<=box.y+box.height+1)
    assert.ok(await page.locator('.brief').evaluate(b=>b.scrollWidth<=b.clientWidth && b.innerText.trim().length>0))
  }
  const rotate=async(name,plot=true)=>{
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(320)
      await checkDeck(plot)
      if(name==='plan'){
        const report=(await page.locator('.brief').innerText()).replace(/\s+/g,' ')
        assert.match(report,/RETURN RESERVE 63\b/)
      }
      if(name==='home-plan'){
        const report=(await page.locator('.brief').innerText()).replace(/\s+/g,' ')
        assert.match(report,/RETURN ORBIT/)
        assert.match(report,/INBOUND/)
        assert.match(report,/BURN FUEL 31 CAPTURE FUEL 32 RETURN TOTAL 63\b/)
        assert.doesNotMatch(report,/RETURN RESERVE|RETURN FUEL/)
        assert.doesNotMatch(report,/HOME|KESTREL|HAVEN/)
      }
      await snap(name+'-'+width)
    }
  }
  const waitForDeparture=async(inbound,fast,departure)=>{
    await action(1103)
    const wait=await state(1)
    assert.equal(wait.inbound,inbound)
    assert.equal(wait.fast,fast)
    assert.equal(wait.departure,departure)
    assert.ok(wait.tick<departure)
    await action(1104)
    const open=await state(2)
    assert.equal(open.tick,departure)
    assert.equal(open.fuel,wait.fuel)
    assert.equal(open.spent,wait.spent)
    return open
  }
  const leg=async(inbound,fast,route)=>{
    const start=await waitForDeparture(inbound,fast,route.departure)
    await action(1105)
    const burnt=await state(4)
    assert.equal(burnt.start,start.fuel)
    assert.equal(burnt.fuel,start.fuel-route.inject)
    assert.equal(burnt.spent,start.spent+route.inject)
    if(!inbound && mobile){
      await action(1112)
      await page.waitForSelector('#shell[data-page="2"]')
      const frozen=await saved()
      await page.reload()
      await ready()
      assert.equal(await saved(),frozen,'offline start changed paused save')
      await action(1)
      await page.waitForSelector('#shell[data-page="63"]')
      const resumed=await state(4)
      assert.equal(resumed.departure,route.departure)
      assert.equal(resumed.fuel,burnt.fuel)
      assert.equal(resumed.spent,burnt.spent)
      await snap('resumed')
      await action(1160)
      await control(1161).waitFor()
      await rotate('flight')
      for(const value of [2,4,32,128]){
        await checkDeck(true)
        assert.equal((await control(1163).innerText()).trim().toUpperCase(),'SET '+value+'X')
        await action(1163)
      }
      assert.equal((await control(1104).innerText()).trim().toUpperCase(),'REAL TIME')
      await snap('pace')
      await action(1104)
      assert.equal((await control(1104).innerText()).trim().toUpperCase(),'FAST TIME')
      assert.equal((await state(4)).fuel,burnt.fuel)
      await action(1161)
      await control(1160).waitFor()
    }
    if(!mobile){
      await action(1160,'v')
      await snap('flight')
      await action(1161,null,372,326)
      // View changes clear focus so a repeated Enter cannot accept a command.
      await action(null,'Enter')
    }
    await action(1104)
    const stop=await state(5,6)
    if(route.shadow){
      assert.equal(stop.stage,5,'warp crossed shadow without stopping')
      assert.equal(stop.tick,route.shadow)
      assert.equal(stop.fuel,burnt.fuel)
      if(mobile)await rotate('shadow')
      assert.equal((await state(5)).tick,stop.tick,'shadow hold advanced')
      await action(1108)
      await state(4)
      await action(1104)
    }else assert.equal(stop.stage,6)
    const arrival=await state(6)
    assert.equal(arrival.tick,route.arrival)
    assert.equal(arrival.fuel,burnt.fuel)
    await action(1109)
    const matched=await state(7)
    assert.equal(matched.tick,route.arrival)
    assert.equal(matched.fuel,arrival.fuel-route.capture)
    assert.equal(matched.spent,arrival.spent+route.capture)
    assert.equal(matched.survey,inbound?outward[0].arrival:route.arrival)
    // A matched orbit is not permission to dock. Ask by radio and wait
    // for the dock action before attempting entry at either end.
    if(mobile){
      assert.equal(matched.radio,0)
      await control(1114).waitFor()
      if(!inbound)await rotate('hail')
      assert.equal(await control(1115).count(),0)
      if(inbound){
        await action(1118)
        await control(1118).waitFor({state:'detached'})
        assert.equal((await state(7)).radio,1)
        assert.equal(await control(1115).count(),0,'reply alone granted access')
      }
      // A repeated tap after repaint must not confirm or leave the encounter.
      const repeat=async(id,next)=>{
        const b=await control(id).boundingBox()
        const tap=()=>page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
        await tap()
        await control(next).waitFor()
        await checkDeck(true)
        await tap()
        await page.waitForTimeout(140)
        const again=await state(7)
        assert.equal(again.breaches,0)
        assert.equal(again.inbound,inbound)
        assert.equal(again.radio,id===1114?2:inbound)
      }
      await repeat(1116,1117)
      if(await control(1119).count())await action(1119)
      await repeat(1114,1115)
      await control(1115).waitFor()
      assert.equal((await state(7)).radio,2)
      await snap(inbound?'home-cleared':'cleared')
      await action(1115)
      await control(inbound?1111:1110).waitFor()
      await control(1115).waitFor({state:'detached'})
      const docked=await state(7)
      assert.equal(docked.radio,3)
      assert.equal(docked.breaches,0)
      assert.equal(docked.tick,matched.tick)
      assert.equal(docked.fuel,matched.fuel)
      if(inbound)assert.match(await page.locator('.brief').innerText(),/RETURN ORBIT/)
      else assert.equal((await control(1110).innerText()).trim().replace(/\s+/g,' '),'PLAN RETURN')
    }
    await snap(inbound?'home':'matched')
    console.log('PASS',mobile?'touch':'keyboard',inbound?'return':'outbound',matched.tick,'fuel used',start.fuel-matched.fuel)
    return matched
  }

  try {
    await page.goto(url)
    await ready()
    await page.waitForFunction(async()=> (await navigator.serviceWorker.getRegistration())?.active?.state==='activated')
    await page.context().setOffline(true)
    await page.reload()
    await ready()
    await action(4,null,105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),action(9,null,285,204)])
    await chooser.setFiles(fixture)
    await page.waitForFunction(()=>atob(localStorage.getItem('sunwake.flight')||'').charCodeAt(44)===2)
    await page.waitForTimeout(300)
    await action(99,'b')
    await action(101,null,420,161)
    await action(930,null,215,333)
    if(mobile)await rotate('sites',false)
    await action(1100,null,80,296)
    const plan=await state(0)
    assert.equal(plan.track,1)
    assert.equal(plan.inbound,0)
    if(mobile){
      await rotate('plan')
      for(const track of [2,3,1]){
        await action(1101)
        assert.equal((await state(0)).track,track)
        if(track!==1)await snap('track-'+track)
      }
      if(!plan.fast)await action(1102)
      const offered=await waitForDeparture(0,1,outward[1].departure)
      await action(1106)
      const missed=await state(3)
      assert.equal(missed.tick,offered.tick+1)
      assert.equal(missed.fuel,offered.fuel)
      assert.equal(missed.spent,offered.spent)
      await snap('missed')
      await action(1107)
      if((await state(0)).fast)await action(1102)
      const away=await leg(0,0,outward[0])
      const receipt=await saved()
      await action(1110)
      const held=await state(0)
      assert.equal(held.inbound,1)
      await rotate('home-plan')
      await action(1112)
      await page.reload()
      await ready()
      await action(1)
      await control(1111).waitFor()
      await action(1111)
      assert.deepEqual(await state(7),{...away,radio:3})
      assert.equal(await saved(),receipt)
      await action(1110)
      const home=await state(0)
      assert.equal(home.survey,away.tick)
      assert.equal(home.fuel,away.fuel)
      assert.equal(home.inbound,1)
      const end=await leg(1,home.fast,returning[home.fast])
      await action(1111)
      await page.waitForSelector('#shell[data-page="48"]')
      const closed=await state(0)
      assert.equal(closed.track,0)
      assert.equal(closed.fuel,end.fuel)
      assert.equal(closed.survey,away.tick)
    }else{
      await snap('plan')
      await leg(0,plan.fast,outward[plan.fast])
    }
    assert.deepEqual(errors,[])
  }catch(error){
    await snap('failure')
    throw error
  }finally{await page.close()}
}
try{
  if(process.argv.includes('--return-radio')){
    await desktopReply(readFileSync('build/return-radio.sav').toString('base64'))
  }else{
    if(!process.argv.includes('--desktop'))await flight(true)
    if(!process.argv.includes('--mobile'))await flight(false)
  }
}finally{await browser.close()}
