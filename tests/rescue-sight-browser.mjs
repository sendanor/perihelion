// Requires rescue-sight.mjs --fixtures. Compare the real flight canvas
// before and after ending the same call. The sky can keep moving.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
async function run(kind,mobile){
  const viewport=mobile?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const press=id=>page.locator('#deck [data-action="'+id+'"]').tap()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(12000)
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    const bytes=readFileSync('build/overhead-'+kind+'.sav','base64')
    await page.evaluate(s=>localStorage.setItem('sunwake.flight',s),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.waitForSelector('#status',{state:'hidden'})
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
    if(mobile)await press(1)
    else await page.keyboard.press('Enter')
    const sample=async()=>{
      await page.waitForTimeout(300)
      return page.locator('#view canvas').evaluate(c=>{
        const w=c.width,h=c.height
        const b=c.getContext('2d').getImageData(w*.425,h*.29,w*.15,h*.28).data
        let n=0
        for(let i=0;i<b.length;i+=4)if(b[i]+b[i+1]+b[i+2]>95)n++
        return n
      })
    }
    const before=[]
    for(const size of mobile?[viewport,{width:568,height:320},{width:390,height:844},{width:844,height:390}]:[viewport]){
      await page.setViewportSize(size)
      before.push(await sample())
      if(mobile)await page.getByText(["","JADE","MIST","FINCH"][kind]+" ALONGSIDE / MAYDAY",{exact:true}).waitFor({state:"visible"})
      await page.screenshot({path:'build/service-'+kind+'-'+size.width+'.png'})
    }
    if(mobile){
      await press(1139)
      await press(1143)
    }else{
      await page.keyboard.press('KeyY')
      await page.waitForTimeout(250)
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
    }
    const after=await sample()
    assert.ok(before.every(n=>n>after+100),JSON.stringify({kind,mobile,before,after}))
    assert.deepEqual(errors,[])
    console.log('PASS',kind,mobile?'phone':'keyboard',before,after)
  }finally{await page.close()}
}
try{for(const kind of [1,2,3])for(const phone of [true,false])await run(kind,phone)}
finally{await browser.close()}
