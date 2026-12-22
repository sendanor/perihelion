// Compare the HD path at four player-reachable checkpoints. Only the
// fixture builder advances Wasm directly. Chrome uses the retail save UI.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const {instance}=await WebAssembly.instantiate(readFileSync('build/game.wasm'))
const g=instance.exports
g.boot(0)
for (const k of [1,1,1,1,7]) {g.frame(0);g.key(k)}
const saves=[]
for(const [name,position] of [['launch',0],['cruise',2300],['totality',4930],['approach',8300]]){
  for(let n=0;n<6000 && g.progress()<position;n++)g.update(0)
  assert.ok(Math.abs(g.progress()-position)<5)
  saves.push([name,Buffer.from(new Uint8Array(g.memory.buffer,5440000,g.pack()))])
}
// Import normal campaign saves from node tests/campaign.mjs --vistas.
if(process.argv.includes('--systems')){
  for(const name of ['shadow','echo','meridian'])
    saves.push([name,readFileSync('build/'+name+'-flight.sav')])
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  for(const mobile of [false,true]){
    const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
    const page=await browser.newPage({viewport,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const wait=ms=>page.waitForTimeout(ms)
    const canvas=page.locator('canvas')
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/')
    await page.waitForSelector('#status',{state:'hidden',timeout:12000})
    const b=await (mobile?page.locator('#shell'):canvas).boundingBox()
    const touch=async id=>{
      await page.locator('#deck [data-action="'+id+'"]').tap()
      await wait(160)
    }
    assert.ok(b.x>=-1 && b.y>=-1 && b.x+b.width<=viewport.width+1 && b.y+b.height<=viewport.height+1)
    const tap=async (x,y)=>{
      await page.touchscreen.tap(b.x+b.width*x/640,b.y+b.height*y/360)
      await wait(160)
    }
    await wait(400)
    if(mobile){
      await touch(4)
      await touch(10)
      await touch(10)
      await touch(12)
      await page.screenshot({path:'build/view-muted.png'})
    } else await tap(105,265)
    for (const [i,[name,buffer]] of saves.entries()){
      if(i){
        if(mobile)await page.getByRole('button',{name:'Pause'}).tap()
        else await page.keyboard.press('Escape')
        await wait(250)
      }
      const [picker]=await Promise.all([page.waitForEvent('filechooser',{timeout:4500}),mobile?touch(9):i?tap(393,202):tap(285,204)])
      await picker.setFiles({name:name+'.sav',mimeType:'application/octet-stream',buffer})
      if(mobile)await page.waitForSelector('#shell[data-mode="flight"]')
      await wait(260)
      await page.screenshot({path:'build/view-'+(mobile?'phone-':'')+name+'.png'})
      if(name==='meridian'){
        // Verify the ordinary save importer reached Lyra and the projected
        // primary is still visible above the phone controls at mid-flight.
        const light=await canvas.evaluate(canvas=>{
          const x=136/640, y=197/360
          const ctx=canvas.getContext('2d')
          const rect=canvas.getBoundingClientRect()
          return {
            rgb:Array.from(ctx.getImageData(x*canvas.width,y*canvas.height,1,1).data).slice(0,3),
            clear:document.elementFromPoint(rect.x+x*rect.width,rect.y+y*rect.height)===canvas,
          }
        })
        assert.ok(light.clear && light.rgb.every(v=>v>175),JSON.stringify(light))
        if(mobile)await page.getByRole('button',{name:'Photo',exact:true}).tap()
        else await page.keyboard.press('v')
        await wait(350)
        await page.screenshot({path:'build/view-'+(mobile?'phone-':'')+'meridian-photo.png'})
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('PASS HD flight checkpoints at 1280x720 and quiet 844x390')
} finally {await browser.close()}
