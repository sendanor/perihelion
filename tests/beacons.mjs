// Test the two projected surface pins and compare their displayed estimates
// with actual guided trips. Add --browser for an offline Chrome UI replay.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304
let g=fresh()
const v=()=>new DataView(g.memory.buffer)
const stage=()=>v().getUint32(ship+120,true)
const gauge=o=>v().getFloat64(ship+o,true)
const save=()=>new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
function restore(b){
  g=fresh()
  new Uint8Array(g.memory.buffer,5440000,b.length).set(b)
  assert.equal(g.unpack(b.length),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
}
function act(id){
  g.frame(0)
  const ids=Array.from({length:g.actionCount.value},(_,i)=>v().getUint32(10016+20*i,true))
  assert.ok(ids.includes(id),'action '+id+' in scene '+g.scene.value)
  g.touch_action(g.scene.value,id)
}
function report(){
  g.frame(0)
  return Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+i*128
    return Buffer.from(g.memory.buffer,p+16,v().getUint8(p+14)).toString()
  }).join(' ').replace(/\s+/g,' ')
}
function preview(){
  g.hd.value=1
  g.key(19)
  act(101)
  act(930)
  assert.equal(g.scene.value,48)
  assert.match(report(),/COAST \/ 221 DV/)
}
function pick(x,y){
  g.pointer(x,y,1)
  g.pointer(x,y,2)
}
const pixels=()=>new Uint8Array(g.memory.buffer,65536+640*40*4,640*260*4).slice()

g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && v().getUint32(44,true)!==2;i++)g.update(0)
g.key(1)
for(let i=0;i<180;i++)g.update(0)
const berth=save()
preview()
const before=save()
const coast=pixels()
pick(203,209)
assert.match(report(),/CAPE \/ 210 DV .* EAST RISE .* A2 AND H6/)
assert.ok(!Buffer.from(coast).equals(pixels()))
pick(154,88) // Ocean
assert.match(report(),/MANUAL \/ CAPE/)
pick(90,168) // Coast label
assert.match(report(),/MANUAL \/ COAST/)
assert.deepEqual(pixels(),coast)
pick(241,209) // Cape label
assert.match(report(),/MANUAL \/ CAPE/)
pick(156,168)
assert.match(report(),/MANUAL \/ COAST/)
assert.deepEqual(save(),before)
act(940)
act(930) // Intervening map evicts the cached disc. Rebuild must match.
assert.match(report(),/MANUAL \/ COAST/)
assert.deepEqual(pixels(),coast)
g.key(12)
g.key(1)
assert.match(report(),/MANUAL \/ CAPE/)
act(933)
assert.equal(gauge(48),1500)
assert.equal(gauge(56),-1200)
assert.equal(v().getUint32(ship+112,true),0)
for (const east of [0,1]){
  restore(berth)
  preview()
  g.touchUI.value=1
  act(994+east)
  const summary=report()
  assert.match(summary,east?/CAPE \/ 210 DV .* EAST RISE .* A2 AND H6/:/COAST \/ 221 DV .* NORTH RISE .* F2 AND A8/)
  assert.match(summary,/LAND OK \/ AUTO LIFT \/ FUEL OK/)
  const [,dv,seconds,peak]=summary.match(/(\d+) DV GUIDED APPROACH \/ (\d+) S \/ PEAK HEAT (\d+)/)
  act(931+east)
  assert.equal(gauge(48),east?1500:56)
  assert.equal(v().getUint32(ship+112,true),1)
  let t=0, heat=0
  while(stage()===1&&t++<6000){
    g.update(0)
    heat=Math.max(heat,gauge(104))
  }
  assert.equal(stage(),3)
  assert.equal(Math.round(t/60),Number(seconds))
  assert.equal(Math.ceil(800-gauge(96)),Number(dv))
  assert.equal(Math.round(heat),Number(peak))
  const left=gauge(96)
  act(936)
  for(let n=0;n<6000 && stage()===2;n++)g.update(0)
  assert.equal(stage(),4)
  assert.equal(Math.ceil(left-gauge(96)),241,"measured cost on the two default flights")
}
console.log('PASS landing globe hit regions, preview-only state, camera cache, manual target, guided cost, heat and reserve')

if(process.argv.includes('--browser')){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const mobile of [false,true]){
      const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
      const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
      await page.waitForSelector('#status',{state:'hidden'})
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      const point=async(x,y)=>{
        const r=await page.locator('canvas').boundingBox()
        const pos=[r.x+r.width*x/640,r.y+r.height*y/360]
        if(mobile)await page.touchscreen.tap(...pos)
        else await page.mouse.click(...pos)
        await page.waitForTimeout(300)
      }
      const button=async id=>{await page.locator('#deck [data-action="'+id+'"]').tap();await page.waitForTimeout(300)}
      if(mobile)await button(4)
      else await point(105,276)
      const [picker]=await Promise.all([page.waitForEvent('filechooser'),mobile?button(9):point(285,204)])
      await picker.setFiles({name:'berth.sav',mimeType:'application/octet-stream',buffer:Buffer.from(berth)})
      await page.waitForTimeout(650)
      if(mobile){
        await button(99)
        await button(101)
        await button(930)
      }else{
        await page.keyboard.press('b')
        await page.waitForTimeout(300)
        await point(420,161)
        await point(215,333)
      }
      await point(203,209)
      await page.screenshot({path:'build/pin-'+(mobile?'phone':'mouse')+'.png'})
      if(mobile){
        const brief=async()=> (await page.locator('.brief').textContent()).replace(/\s+/g,' ')
        assert.match(await brief(),/CAPE \/ 210 DV/)
        await point(156,168)
        assert.match(await brief(),/COAST \/ 221 DV/)
        await page.setViewportSize({width:568,height:320})
        await page.waitForTimeout(500)
        await point(241,209)
        assert.match(await brief(),/CAPE \/ 210 DV/)
        await button(933)
      }else await point(410,331)
      const saved=await page.evaluate(()=>localStorage.getItem('sunwake.flight'))
      const file=Buffer.from(saved,'base64')
      const at=file.length-4100+2304
      assert.equal(file.readDoubleLE(at+48),1500)
      assert.equal(file.readUInt32LE(at+112),0)
      assert.deepEqual(errors,[])
      await page.close()
    }
    console.log('PASS offline Chrome mouse and touch manual launch from Cape after rotating the globe view')
  }finally{await browser.close()}
}
