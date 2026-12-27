// Run collision.mjs --fixtures and movinghit.mjs --fixtures first.
// Reload each viewport from the same real approach. The shortest threat
// hits in 4.1 s, so eight screenshots cannot share one countdown.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
const host=process.env.GAME_URL||'http://127.0.0.1:4173/'
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.setDefaultTimeout(7500)
const tap=id=>page.locator('#deck [data-action="'+id+'"]').tap()
const visible=async()=>{
  await page.waitForSelector('#status',{state:'hidden'})
  await page.waitForTimeout(300)
}
try{
  await page.goto(host)
  await visible()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  const fixtures=process.argv.includes('--wings')?['wing-left','wing-right']:
    process.argv.includes('--mill')?['mill-right','mill-left']:['kestrel','haven','idle','traffic']
  for(const name of fixtures){
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
      await page.setViewportSize({width,height})
      await page.reload()
      await visible()
      await tap(4)
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap(9)])
      await chooser.setFiles(resolve('build/impact-'+name+'.sav'))
      await page.waitForSelector('#patrol.alert')
      for(const mode of ['Controls','View']){
        await page.waitForTimeout(160)
        const state=await page.evaluate(()=>{
          const shown=s=>document.querySelector(s)
          const fields=Array.from(document.querySelectorAll('.readings div'))
          const clipped=Array.from(document.querySelectorAll('.readings,.notice,#patrol,.instruments,.gauges,.angles,.life-support,.readings button,.brake,.notice button')).filter(el=>{
            const r=el.getBoundingClientRect()
            if(!r.width)return false
            const badHit=el.tagName==='BUTTON' && (r.width<44 || r.height<44 ||
              document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el)
            return badHit||r.x<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
              el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1
          }).map(el=>[el.innerText,el.clientWidth,el.clientHeight,el.scrollWidth,el.scrollHeight])
          return {bearing:shown('#patrol').innerText,time:fields[2].innerText,clipped}
        })
        await page.screenshot({path:'build/alarm-'+name+'-'+width+'-'+mode+'.png'})
        assert.deepEqual(state.clipped,[],name+' '+mode+' '+width+' '+JSON.stringify(state))
        const object=name==='traffic'?'IBIS 01':
          (name==='haven'||name.startsWith('wing-'))?'HAVEN STATION':'KESTREL MILL'
        assert.ok(state.bearing.includes(object),name+' '+mode+' '+width+' '+state.bearing)
        assert.match(state.bearing,name==='traffic'?/TURN \+ THRUST/:/BRAKE \/ TURN\+THRUST/)
        assert.match(state.time,/impact\s*\d{1,2}\.\ds/i)
        await page.locator('.focus-view').tap()
      }
    }
    console.log('PASS offline muted collision warning',name,'four phone sizes and both modes')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
