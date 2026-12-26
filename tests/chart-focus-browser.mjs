// Run after a normal build and landing.mjs --fixtures. No real pilot data.
// A native chart control removed on rotation must not delegate Enter to
// the hidden WATT menu. Chart controls and canvas gestures are both real.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const input=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(7500)
const ready=()=>page.waitForSelector('#status',{state:'hidden'})
const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
const btn=id=>page.locator('#deck [data-action="'+id+'"]')
const brief=page.locator('#deck .brief')
const canvas=page.locator('#view canvas')
const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
const wait=()=>page.waitForTimeout(200)
const tap=async id=>{await btn(id).tap();await wait()}
const key=async k=>{await page.keyboard.press(k);await wait()}
const focus=()=>page.evaluate(()=>({id:document.activeElement?.dataset.action,tag:document.activeElement?.tagName,
  native:!!document.activeElement?.closest('#deck'),ring:document.activeElement?.matches(':focus-visible')}))
const size=async(width,height)=>{await page.setViewportSize({width,height});await wait()}
async function bounds(name){
  const failures=await page.locator('#deck button,#deck summary').evaluateAll(items=>items.flatMap(el=>{
    const r=el.getBoundingClientRect(),d=el.closest('#deck').getBoundingClientRect()
    return r.width<44||r.height<44||r.top<Math.max(0,d.top)||r.bottom>Math.min(innerHeight,d.bottom)+.01||
      r.left<d.left||r.right>d.right||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==el||
      el.scrollWidth>el.clientWidth+1 ? [el.textContent] : []
  }))
  assert.deepEqual(failures,[],name+' controls clipped')
}
const spot=async(x,y)=>{const b=await canvas.boundingBox();return {x:b.x+b.width*(x+.4)/640,y:b.y+b.height*(y+.4)/360,id:1}}
async function gesture(type,x,y){
  await input.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[await spot(x,y)]})
  await wait()
}
async function surfaceTap(x,y){const p=await spot(x,y);await page.touchscreen.tap(p.x,p.y);await wait()}
const sample=()=>canvas.evaluate(c=>{
  const f=c.width/640
  return Array.from(new Uint32Array(c.getContext('2d').getImageData(120*f,93*f,70*f,45*f).data.buffer))
})
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  assert.ok((await page.reload()).fromServiceWorker())
  await ready();await tap(4)
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
  await picker.setFiles(resolve('build/land-berth.sav'));await scene(1)
  await tap(99);await tap(101);await scene(17)
  await bounds('survey portrait');await size(568,320);await bounds('survey landscape')
  await size(320,568);await tap(930);await scene(48);await bounds('beacons portrait')
  const arrived=await brief.innerText()
  await key('Enter')
  assert.equal((await focus()).id,'994','chart transition failed to recover visible focus')
  assert.equal(await brief.innerText(),arrived,'first key after chart transition activated a hidden choice')
  await tap(994);await key('Tab');await key('Tab')
  assert.equal((await focus()).id,'1200','real Tab could not focus Free pin')
  const original=await brief.innerText(),career=await saved()
  assert.match(original,/COAST \/ 221 DV/)
  await size(568,320);await bounds('beacons landscape')
  assert.equal((await focus()).tag,'BODY','rotation did not exercise focus removal')
  await key('Tab')
  assert.equal((await focus()).id,'1200','Tab left native focus on the hidden menu')
  assert.ok((await focus()).ring,'no visible keyboard focus')
  assert.equal(await brief.innerText(),original,'focus restoration changed selected beacon')
  await page.screenshot({path:'build/chart-native-focus-568.png'})
  // The next Enter is explicit activation of the visible Free pin control.
  await key('Enter');await btn(1204).waitFor();await bounds('pin landscape')
  const pin=await brief.innerText()
  assert.match(pin,/FREE PIN/);assert.match(pin,/BODY XYZ M 0 0 10000/)
  // The action replacement removed Free pin. A first Space may recover
  // focus, but cannot select a pin or activate a hidden launch command.
  await key('Space')
  assert.ok((await focus()).native,'Space did not recover native focus')
  assert.equal(await brief.innerText(),pin)
  await size(320,568);await bounds('pin portrait')
  await key('Enter')
  assert.ok((await focus()).native,'Enter did not recover native focus after rotation')
  assert.equal(await brief.innerText(),pin)
  await page.screenshot({path:'build/chart-native-focus-320.png'})
  // A native mode replacement must not commit an older touch. WATT
  // deliberately rejects actions while a globe contact is captured.
  await key('Tab')
  assert.equal((await focus()).id,'1204','Beacons was not reached by native Tab')
  await gesture('touchStart',203,209)
  assert.equal((await focus()).id,'1204','the captured contact lost native focus before the key')
  await key('Enter')
  await gesture('touchCancel')
  assert.equal(await brief.innerText(),pin)
  await gesture('touchStart',203,209)
  await size(568,320)
  await gesture('touchEnd')
  assert.equal(await brief.innerText(),pin,'release after resize selected a hidden point')
  await gesture('touchStart',203,209)
  const start=await sample()
  await gesture('touchMove',95,124);await gesture('touchEnd')
  assert.notDeepEqual(await sample(),start,'real drag did not rotate globe')
  assert.equal(await brief.innerText(),pin,'drag selected a different point')
  await key('r')
  await surfaceTap(203,209)
  assert.notEqual(await brief.innerText(),pin,'fresh touch did not select a point')
  await key('m')
  assert.equal(await brief.innerText(),pin,'canvas M no longer marks the centre')
  await tap(1204);await btn(994).waitFor();await bounds('cancelled pin landscape')
  assert.match(await brief.innerText(),/COAST \/ 221 DV/)
  assert.equal(await saved(),career,'chart gestures or focus changed the paused career')
  await size(320,568);await tap(940);await scene(17)
  assert.deepEqual(errors,[])
  console.log('PASS offline chart focus recovery, native activation, drag, cancellation, rotation and unchanged save')
}finally{await input.detach();await browser.close()}
