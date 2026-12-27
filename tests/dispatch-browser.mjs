// Run after generating the shipyard and dispatch fixtures. Each case uses
// the real save picker, controls, offline worker and a fresh browser profile.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'

async function journey(service,viewport,evade=false) {
  const mobile=!!viewport, police=service==='police'
  const law=police?1:2, route=police?3:1, berth=police?0:2
  const fixture=mobile&&!evade?'dispatch-'+service:'ship-pre-'+(police?'pursuit':'navy')
  const tag=service+(evade?'-evasion':mobile?'-phone':'-desktop')
  const page=await browser.newPage({viewport:viewport||{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>errors.push(e.message))
  const snap=id=>page.screenshot({path:'build/dispatch-'+tag+'-'+id+'.png'})
  const mode=s=>page.waitForSelector('#shell[data-mode="'+s+'"]')
  const action=id=>page.locator('#deck [data-action="'+id+'"]')
  const click=async(x,y)=>{
    const canvas=page.locator('canvas').first(), b=await canvas.boundingBox()
    await canvas.click({position:{x:b.width*x/640,y:b.height*y/360}})
  }
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    if(mobile)await mode('home')
  }
  // Inspect the persisted v6 records only. Never feed an action to Wasm.
  const saved=async (expected,minTick=0)=>{
    const state=await page.waitForFunction(([expected,minTick])=>{
      const encoded=localStorage.getItem('sunwake.flight')
      if(!encoded)return false
      const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
      const data=new DataView(bytes.buffer)
      const word=p=>data.getUint32(p,true)
      const ext=p=>word(bytes.length-4100+p)
      const s={tick:word(0),port:word(44),pilot:word(48),role:ext(3612),wanted:ext(3616),
        duel:ext(3648),launch:ext(3932),phase:ext(3936),law:ext(3940),route:ext(3944)}
      // The collision clock and the patrol share the same alert strip.
      // Keep checking both the saved pursuit and the live patrol range,
      // including while a higher priority warning occupies the strip.
      if(expected.launch===0){
        const meters=document.querySelectorAll('.readings div')
        const range=meters[3]?.textContent.startsWith('Patrol m')
        const impact=meters[2]?.textContent.startsWith('Impact')
        const strip=document.querySelector('#patrol.alert')
        if(s.phase===1 || s.phase===2 || range ||
           (strip && (!impact || /POLICE|NAVY/.test(strip.textContent))))
          return {unexpectedPatrol:true,...s}
      }
      return s.tick>=minTick && Object.entries(expected).every(([k,v])=>s[k]===v) && s
    },[expected,minTick],{polling:100,timeout:55000})
    const current=await state.jsonValue()
    if(current.unexpectedPatrol)throw Error('A second patrol arrived on the same leg')
    return current
  }
  const warning=async()=>{
    await mode('flight')
    const patrol=page.locator('#patrol.alert[role=status]').filter({hasText:new RegExp(service,'i')})
    await patrol.waitFor()
    assert.match(await patrol.innerText(),police?/160 m.*turn then thrust/i:/240 m.*pitch then thrust/i)
    const range=page.locator('.readings div').nth(3)
    assert.match(await range.textContent(),/Patrol m\d+/)
    assert.ok(await range.evaluate(el=>el.clientWidth>=el.scrollWidth),'range fits in the header')
    assert.ok(await patrol.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight
    }),'readable '+service+' warning')
  }
  try {
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(mobile)await action(4).tap()
    else await click(105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),mobile?action(9).tap():click(285,204)])
    await chooser.setFiles(resolve('build/'+fixture+'.sav'))
    const approaching={port:route,wanted:law,pilot:2}
    if(!mobile || evade) {
      await saved({...approaching,phase:0})
      if(mobile)await action(19).tap()
      else await page.keyboard.press('KeyT')
    }
    const alert={...approaching,phase:1,role:0,law,route}
    const {launch}=await saved(alert)
    assert.ok(launch>0)
    if(mobile)await warning()
    if(evade) {
      // Negative control. The real first warning must fail a request
      // for a clear leg before we try the same check after evasion.
      await assert.rejects(saved({launch:0}),/A second patrol arrived/)
      console.log('PASS active patrol rejected by post-evasion check')
      // Pitch out of the scan cone, then burn above the lane. The game
      // automatically releases time compression on the launch warning.
      const input=await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async selector=>{
        const b=await page.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      const stick=await center('.pad')
      await touch('touchStart',stick)
      await touch('touchMove',{...stick,y:stick.y-52})
      await page.waitForFunction(()=>/Pitch -([7-9]\d)°/.test(document.querySelector('.angles')?.textContent),null,{timeout:3500})
      await touch('touchEnd')
      await touch('touchStart',await center('.thrust'))
      // A separate control uses the 6.5 s burn from intercept.mjs.
      // Keep the longer browser maneuver as the default challenge.
      const duration=process.argv.includes('--short-burn')?6500:8200
      console.log('Manual burn request in ms',duration)
      await page.waitForTimeout(duration)
      await touch('touchEnd')
      await snap('burn')
      await action(16).tap()
      await action(19).tap()
      await saved({...approaching,phase:3,role:0,wanted:law,launch})
      await snap('clear')
      await saved({port:berth,phase:0,role:0,wanted:law,launch:0})
      await mode('berth')
      assert.deepEqual(errors,[])
      console.log('PASS',tag,'manual touch pitch and burn evade patrol, guidance docks, warrant persists')
      return
    }
    await snap('warning')
    if(mobile) {
      await page.getByRole('button',{name:'Pause',exact:true}).tap()
      await mode('dialog')
      await page.setViewportSize({width:viewport.height,height:viewport.width})
    } else await page.keyboard.press('Escape')
    const paused=await saved({...alert,launch})
    await page.reload()
    await ready()
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    assert.deepEqual(await saved(alert),paused)
    if(mobile) {
      await action(1).tap()
      await warning()
    } else {
      await page.keyboard.press('Enter')
      // Wait until the patrol has left the station before capturing the HUD.
      await saved({...alert,launch},launch+300)
    }
    await snap('resumed')

    const active={phase:2,port:route,launch,role:law+2,wanted:law}
    const contact=await saved({...active,duel:1})
    assert.ok(contact.tick>paused.tick)
    assert.equal(contact.tick-launch,police?836:927,'interception tick survives reload')
    if(mobile)await mode('duel')
    await snap('contact')
    if(mobile)await action(1038).tap()
    else await click(550,320)
    await saved({...active,duel:4})
    if(mobile) {
      await action(1039).waitFor()
      assert.match(await action(1039).innerText(),/resume flight/i)
      await action(1039).tap()
      await mode('flight')
    } else await click(320,320)
    const peaceful={wanted:0,role:0,duel:0}
    await saved({...peaceful,phase:4,port:route,pilot:2})
    if(mobile) {
      await page.locator('#patrol.alert').waitFor({state:'hidden'})
      await action(19).tap()
    } else await page.keyboard.press('KeyT')
    const dock=await saved({...peaceful,phase:0,port:berth,launch:0,law:0,route:0})
    assert.ok(dock.tick>contact.tick)
    if(mobile)await mode('berth')
    assert.deepEqual(errors,[])
    console.log('PASS',tag,'offline warning, surrender, resumed guidance and single arrival',dock.port)
  } catch(error) {
    if(evade)console.error('Evasion endpoint',await page.evaluate(()=>{
      const buf=Uint8Array.from(atob(localStorage.getItem('sunwake.flight')),c=>c.charCodeAt(0))
      const read=new DataView(buf.buffer)
      const u=p=>read.getUint32(p,true)
      return {tick:u(0),mode:u(48),port:u(44),dispatch:u(buf.length-4100+3936),
        position:[64,72,148].map(i=>read.getFloat64(i,true)),
        velocity:[80,88,156].map(i=>read.getFloat64(i,true))}
    }).catch(()=>null))
    await snap('failure').catch(()=>{})
    throw error
  } finally {await page.close()}
}

try {
  if(process.argv.includes('--evade')){
    await journey('navy',{width:390,height:844},true)
  } else if(!process.argv.includes('--desktop')){
    await journey('police',{width:320,height:568})
    await journey('navy',{width:390,height:844})
  }
  if(!process.argv.includes('--mobile') && !process.argv.includes('--evade')){
    await journey('police')
    await journey('navy')
  }
} finally {await browser.close()}
