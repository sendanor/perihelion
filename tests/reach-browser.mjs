// Import a pre-expansion save, combine five missions, transfer to a second
// disconnected browser profile, then fly a real assisted crossing.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  let page
  const errors = []
  const wait = ms=>page.waitForTimeout(ms)
  const key = async k=>{await page.keyboard.press(k);await wait(190)}
  const tap = async (x,y)=>{await page.touchscreen.tap(x*2,y*2);await wait(230)}
  const snap = label=>page.screenshot({path:'build/hd-'+label+'.png'})
  const read = ()=>page.evaluate(()=>{
    const raw=atob(localStorage.getItem('sunwake.flight'))
    const words=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    return [words.getUint32(28,true),words.getUint32(44,true),
      ...[1024,1280,1536,1540,1792,1800,2048,2056].map(n=>words.getUint32(raw.length-4100+n,true))]
  })
  const open = async file=>{
    page = await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
    page.setDefaultTimeout(9500)
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    await page.reload()
    await page.waitForSelector('#status',{state:'hidden'})
    await wait(400)
    await tap(105,265)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap(275,204)])
    await chooser.setFiles(resolve(file))
    await wait(600)
  }
  const reach = async ()=>{
    await key('b')
    await tap(223,333)
    await snap('reach-gate')
    await tap(410,333)
  }
  await open('build/berth.sav')
  await reach()
  await snap('reach')
  const measure=()=>page.evaluate(async ()=>{
    const intervals=[]
    let last
    for(let i=0;i<121;i++){
      const now=await new Promise(resolve=>requestAnimationFrame(resolve))
      if(i)intervals.push(now-last)
      last=now
    }
    return intervals.sort((a,b)=>a-b)[113]
  })
  console.log('The Reach orbital chart p95 over 120 callbacks',await measure())
  for(const [index,name,hits] of [
    [1,'caravan',[[418,218]]],
    [2,'tides',[[419,142]]],
    [3,'guild',[[460,123],[465,234],[462,265]]],
    [4,'watch',[[444,210]]],
    [0,'dispatch',[[433,171]]],
  ]){
    await tap(463,62+51*index)
    await snap(name)
    for(const [x,y] of hits)await tap(x,y)
    if(index===3)console.log('Pilot Guild hull p95 over 120 callbacks',await measure())
    await snap(name+'-signed')
    await key('Escape')
  }
  const before=await read()
  assert.deepEqual(before,[6,2,1,1,1,0,2,2,3,0])
  for(let i=0;i<4;i++)await key('Escape')
  await snap('reach-export')
  const [file]=await Promise.all([page.waitForEvent('download'),tap(233,202)])
  await file.saveAs('build/reach.sav')
  await page.context().close()
  await open('build/reach.sav')
  assert.deepEqual(await read(),before)
  await reach()
  await tap(463,62)
  await tap(465,246)
  await key('f')
  await key('t')
  let seen=false
  for(let i=0;i<160;i++){
    const [,port,,,,salt]=await read()
    if(salt && port===3 && !seen){await snap('reach-bell');seen=true}
    if(port===0)break
    await wait(500)
  }
  await snap('reach-arrival')
  await reach()
  await tap(463,62)
  await tap(433,171)
  await snap('reach-paid')
  assert.deepEqual(await read(),[6,0,2,1,1,1,2,4,3,1])
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline v3 to v6, five records transferred between profiles, flight, salt, Bell, pulsar and dispatch fee')
} finally { await browser.close() }
