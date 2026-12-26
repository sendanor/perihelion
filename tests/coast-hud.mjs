// Generate land-berth.sav with node tests/landing.mjs --fixtures.
// Run --browser against the matching offline package for real key and mouse input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const berth=readFileSync('build/land-berth.sav')
const game=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
// The forward ray reaches the target plane in 56 seconds. A line
// projected backwards would falsely give the same answer when receding.
{
  const g=new WebAssembly.Instance(game).exports
  const memory=new DataView(g.memory.buffer)
  memory.setFloat64(72,30,true)
  memory.setFloat64(148,40,true)
  for(const [vx,miss] of [[100,50],[-100,5600],[0.01,5600],[0.011,50]]){
    memory.setFloat64(80,vx,true)
    const before=new Uint8Array(g.memory.buffer,0,164).slice()
    assert.equal(g.coast_miss(),miss)
    assert.deepEqual(new Uint8Array(g.memory.buffer,0,164),before)
  }
}
const values=['5600','0','5600']
for(const pointer of [false,true]){
  const g=new WebAssembly.Instance(game).exports
  continueSave(g,berth)
  g.hd.value=1
  g.frame(0)
  g.key(23)
  g.frame(0)
  assert(!textRuns(g).includes('COAST MISS M'))
  const view=new DataView(g.memory.buffer)
  const word=p=>view.getInt32(p,true)
  for(const value of values){
    g.key(22)
    const saved=snapshot(g)
    g.frame(0)
    assert.deepEqual(snapshot(g),saved)
    const labels=textRuns(g).map((text,i)=>{
      const p=5308416+128*i
      return {text,x:word(p),y:word(p+4),width:text.length*view.getUint8(p+13)}
    })
    const i=labels.findIndex(l=>l.text==='COAST MISS M')
    assert(i>=0)
    const label=labels[i],number=labels[i+1]
    assert.equal(number.text,value)
    assert.equal(g.coast_miss(),Number(value))
    assert.equal(number.y,label.y)
    assert(label.x+label.width<number.x && number.x+number.width<=640)
    const ids=actionIds(g)
    assert(ids.includes(1190))
    assert(labels.some(l=>l.text==='CONTACTS  K'))
    for(const [index,id] of ids.entries()){
      const p=10000+20*index
      for(const {text,x,y,width} of [label,number])
        assert(x+width<=word(p)||x>=word(p)+word(p+8)||y+9<=word(p+4)||y>=word(p+4)+word(p+12),
          text+' overlaps action '+id)
    }
  }
  if(pointer){
    g.pointer(564,283,1)
    g.pointer(564,283,2)
  }else g.key(26)
  assert.equal(g.scene.value,69)
}
console.log('PASS coast readout, Contacts hitbox, K and pointer')

if(process.argv.includes('--browser')){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  try{
    for(const width of [640,1280,320,390]){
      const mobile=width<640
      const height=mobile?(width===320?568:844):width*9/16
      const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
      page.setDefaultTimeout(7500)
      await page.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.fillText
        window.lines=[]
        CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
          if(text==='COAST MISS M'||text==='CONTACTS  K'||text==='HOME TRAFFIC'||x>=1000&&/^\d+$/.test(text))
            window.lines.push([text,y])
          return draw.call(this,text,x,y,...rest)
        }
      })
      await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.evaluate(save=>localStorage.setItem('sunwake.flight',save),berth.toString('base64'))
      await page.context().setOffline(true)
      assert((await page.reload()).fromServiceWorker())
      await page.locator('#status').waitFor({state:'hidden'})
      await page.waitForTimeout(300)
      if(mobile){
        const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
        await tap(1)
        await tap(1120)
        const angles=page.locator('.angles')
        await angles.waitFor()
        assert(!(await angles.innerText()).includes('Coast miss'))
        for(const value of ['5600','0']){
          await tap(1121)
          for(const [w,h] of [[width,height],[height,width]]){
            await page.setViewportSize({width:w,height:h})
            await angles.filter({hasText:'Coast miss '+value+' m'}).waitFor()
            assert(await angles.evaluate(el=>{
              const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect()
              return a.top>=b.top && a.bottom<=b.bottom && a.left>=0 && a.right<=innerWidth &&
                a.bottom<=innerHeight && el.scrollWidth<=el.clientWidth
            }))
            assert(!await page.evaluate(()=>window.lines.some(([text])=>text==='COAST MISS M')))
            await page.screenshot({path:'build/coast-'+w+'-'+value+'.png'})
          }
        }
        await page.close()
        console.log('PASS offline touch + rotation',width,height)
        continue
      }
      for(const key of ['Enter','u']){
        await page.keyboard.press(key)
        await page.waitForTimeout(150)
      }
      for(const value of values.slice(0,2)){
        await page.evaluate(()=>{window.lines=[]})
        await page.keyboard.press('Tab')
        await page.waitForFunction(value=>{
          const y=window.lines.find(l=>l[0]==='COAST MISS M')?.[1]
          return y && window.lines.some(([t,b])=>t===value&&b===y)
            && window.lines.some(([t,b])=>t==='CONTACTS  K'&&b>=y+20)
        },value)
        await page.screenshot({path:'build/coast-'+width+'-'+value+'.png'})
      }
      if(width===640)await page.keyboard.press('k')
      else{
        const c=await page.locator('#view canvas').boundingBox()
        await page.mouse.click(c.x+c.width*564/640,c.y+c.height*283/360)
      }
      await page.waitForFunction(()=>window.lines.some(([t])=>t==='HOME TRAFFIC'))
      await page.close()
      console.log('PASS offline coast + Contacts',width)
    }
  }finally{await browser.close()}
}
