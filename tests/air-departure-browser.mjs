// Run air-departure.mjs --fixtures, then serve dist on GAME_URL.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(10000)
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const bytes=readFileSync('build/air-port-3.sav','base64')
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),bytes)
  await page.context().setOffline(true)
  assert((await page.reload()).fromServiceWorker())
  await button(1).waitFor()
  assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
  for(const id of [1,99,101,930])await button(id).tap()
  const note=page.locator('#deck .brief')
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(200)
    for(const id of [995,994]){
      await button(id).tap()
      await page.waitForTimeout(160)
      await page.screenshot({path:'build/air-brief-'+width+'-'+id+'.png'})
      const result=await note.evaluate((el,east)=>{
        const node=el.firstChild
        const warn=east?/CAPE LEAK \/ AIR\s+60\s+S \/ SUITS BY PAD - TRY COAST/:/COAST LEAK \/ AIR\s+60\s+S \/ AT PAD\s+4\s+S/
        for(const pattern of [warn,/AT PAD\s+CLEAR/]){
          const match=pattern.exec(node.textContent)
          if(!match)return node.textContent
          const range=document.createRange()
          range.setStart(node,match.index)
          range.setEnd(node,match.index+match[0].length)
          const b=el.getBoundingClientRect(),r=range.getBoundingClientRect()
          if(r.top<b.top-1||r.bottom>b.bottom+1||r.right>b.right+1)return [match[0],b.top,b.bottom,r.top,r.bottom,r.right,b.right]
        }
        return true
      },id===995)
      assert.equal(result,true)
      console.log('PASS',width,id)
    }
  }
  await button(931).tap()
  await button(934).waitFor()
  assert.match(await page.locator('.notice.tower-alert').innerText(),/LEAK \/ AIR SEC/)
}finally{await browser.close()}
