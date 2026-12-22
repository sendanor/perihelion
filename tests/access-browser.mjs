// Generate saves with landing.mjs --fixtures and campaign.mjs --vistas.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]
async function run(){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err.message))
  const wait=ms=>page.waitForTimeout(ms)
  const ready=async()=>{
    await page.waitForSelector('#status',{state:'hidden'})
    await wait(350)
  }
  const tap=async selector=>{
    await page.locator(selector).tap()
    await wait(160)
  }
  const cmd=id=>tap('#deck [data-action="'+id+'"]')
  const flight=()=>page.waitForSelector('#shell[data-mode=flight]')
  const full=async yes=>{
    await tap('#fullscreen')
    await page.waitForFunction(flag=>!!document.fullscreenElement===flag &&
      document.getElementById('fullscreen').textContent===(flag?'Exit fullscreen':'Fullscreen'),yes)
  }
  const bounds=async name=>{
    // Measure before a browser tap can scroll a clipped control into view.
    const issues=await page.locator('#deck button,#credits a,.viewtools button,.route-lock,#patrol').evaluateAll(nodes=>nodes.flatMap(b=>{
      const r=b.getBoundingClientRect()
      if(!r.width)return []
      const button=b.tagName==='BUTTON'
      const clipped=r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.x<0||r.y<0||
        b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1
      const hit=button && (r.width<44||r.height<44||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b)
      return clipped||hit?[[b.innerText,r.x,r.y,r.width,r.height,b.scrollWidth,b.scrollHeight]]:[]
    }))
    assert.deepEqual(issues,[],name+' '+JSON.stringify(issues))
    assert.equal(await page.locator('#deck').evaluate(el=>el.scrollTop),0)
    assert.equal(await page.locator('button#fullscreen:visible').count(),1)
  }
  const check=async (name,screens=sizes)=>{
    for(const [width,height] of screens){
      await page.setViewportSize({width,height})
      await wait(220)
      await page.screenshot({path:'build/access-'+name+'-'+width+'x'+height+'.png'})
      await bounds(name+' '+width)
    }
  }
  const restore=async file=>{
    await page.reload()
    await ready()
    await cmd(4)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),cmd(9)])
    await chooser.setFiles(resolve('build/'+file+'.sav'))
    await wait(400)
  }
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    const menus=[[320,480],...sizes]
    await check('home',menus)
    await full(true)
    await check('expanded',menus)
    await full(false)
    await cmd(4)
    await check('settings',menus)
    await cmd(6)
    for(const id of [2,51,15,15])await cmd(id)
    await flight()
    await check('locked')
    assert.match(await page.locator('.route-lock').innerText(),/KESTREL MILL\s+Target locked\s+Until first delivery/)
    assert.equal(await page.locator('.target').isVisible(),false)
    await tap('.focus-view')
    await full(true)
    await check('view')
    await full(false)
    await tap('.readings button:not(.sos)')
    await check('pause',menus)
    await full(true)
    await cmd(1)
    await flight()
    await full(false)
    await page.evaluate(()=>document.documentElement.requestFullscreen=()=>Promise.reject(new Error('denied')))
    await tap('#fullscreen')
    assert.equal(await page.locator('#fullscreen').textContent(),'Retry fullscreen')
    await page.evaluate(()=>delete document.documentElement.requestFullscreen)
    await full(true)
    await full(false)
    await page.reload()
    await ready()
    await check('continue',menus)
    await restore('echo-flight')
    await flight()
    await check('remote')
    assert.match(await page.locator('.route-lock').innerText(),/Target locked\s+Until home lane/)
    assert.equal(await page.locator('.target').isVisible(),false)
    await restore('land-berth')
    await cmd(1120)
    await flight()
    await check('choose')
    const target=page.locator('.target')
    assert.match(await target.innerText(),/NO TARGET\s+Choose target/)
    await tap('.focus-view')
    await cmd(1121)
    assert.match(await target.innerText(),/HAVEN STATION\s+Change target/)
    await check('change')
    await cmd(1121)
    assert.match(await target.innerText(),/KESTREL MILL\s+Change target/)
    await full(true)
    await check('view-change')
    await full(false)
    await tap('.focus-view')
    await check('normal-change')
    await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}))
    await page.reload()
    await ready()
    assert.equal(await page.locator('#fullscreen').isVisible(),false)
    await cmd(1)
    await flight()
    assert.equal(await page.locator('#fullscreen').isVisible(),false)
    assert.match(await target.innerText(),/Change target/)
    assert.deepEqual(errors,[])
    console.log('PASS offline fullscreen from title, pause and flight, denial, unsupported, fixed route and touch retargeting in View')
  }catch(e){await page.screenshot({path:'build/access-failure.png'});throw e}
  finally{await page.close()}
}
try{await run()}finally{await browser.close()}
