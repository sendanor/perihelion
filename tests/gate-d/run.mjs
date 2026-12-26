// Operator console only. Serve the unmodified game, never the study material.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {extname,join} from 'node:path'
import {createRequire} from 'node:module'
import {createInterface} from 'node:readline/promises'
import {mkdirSync,writeFileSync} from 'node:fs'
import {verified,pins,questions,roster,phases,filename,inspect,digest,requiredActions} from './protocol.mjs'

const [id,folder,mode]=process.argv.slice(2)
if(process.argv.length>5)throw Error('Unexpected argument')
const auto=mode==='--rehearse'
const dry=auto||mode==='--practice'
assert(Object.hasOwn(roster,id)&&folder&&(dry||!mode),'Use P1..P5 PRIVATE_DIRECTORY [--rehearse|--practice]')
const [name,width,height,touch]=roster[id]
const files=new Map(Object.keys(pins).map(path=>[path,verified('.',path)]))
const start=files.get(filename(id))
const record={id,name,width,height,touch,dry,start:inspect(id,start,false),answers:[]}
const dir=join(folder,id)
mkdirSync(folder,{recursive:true})
mkdirSync(dir,{mode:0o700})
const save=()=>writeFileSync(join(dir,'session.json'),JSON.stringify(record,null,2)+'\n',{mode:0o600})
save()
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.png':'image/png'}
let requests=0
const server=createServer((req,res)=>{
  requests++
  const path=req.url==='/'?'/index.html':req.url
  const body=files.get('dist'+path)
  res.writeHead(body?200:404,{'Content-Type':mime[extname(path)]||'text/plain'})
  res.end(body)
})
const {chromium}=createRequire(import.meta.url)('playwright')
const terminal=auto?null:createInterface({input:process.stdin,output:process.stdout})
let browser
try{
  if(mode==='--practice')console.log('Synthetic practice only')
  if(!dry)assert.equal(await terminal.question('Eligible new participant, consent and private console confirmed? [yes] '),'yes')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:auto})
  record.browser=browser.version()
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  const context=page.context()
  const client=await context.newCDPSession(page)
  await client.send('Emulation.setEmulatedVisionDeficiency',{type:'achromatopsia'})
  await page.addInitScript(mobile=>{
    window.bootSave=localStorage.getItem('sunwake.flight')
    const instantiate=WebAssembly.instantiate
    let game
    WebAssembly.instantiate=async(...args)=>{
      const result=await instantiate(...args)
      game=result.instance.exports
      // One display interval can drain several updates. Stop dispatching at
      // physical contact, even before the next mobile HUD refresh is due.
      // No memory writes, replacement save or synthetic simulation step.
      const state=new DataView(game.memory.buffer)
      function update(keys){
        if(game.scene.value===49&&state.getUint32(7102304+120,true)===3)return
        game.update(keys)
      }
      return {instance:{exports:{...game,update}}}
    }
    // Hold only the first rendered landing. A prepaid pad finishes in two seconds.
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>raf(time=>{
      if(window.heldReport)return
      fn(time)
      const text=mobile?document.querySelector('#deck .notice')?.innerText:
        document.querySelector('#view canvas')?.getAttribute('aria-description')
      if(text?.includes('LANDED')){
        const view=new DataView(game.memory.buffer)
        window.actions=Array.from({length:game.actionCount.value},(_,i)=>view.getUint32(10016+20*i,true))
        window.heldReport=text
      }
    })
    for(const type of ['keydown','pointerdown','click','touchstart'])
      addEventListener(type,e=>{if(window.heldReport)e.stopImmediatePropagation()},true)
  },touch)
  const wait=()=>page.waitForTimeout(210)
  async function ready(){
    await page.locator('#status').waitFor({state:'hidden',timeout:15000})
    await wait()
  }
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  await ready()
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,{},{timeout:15000})
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  assert.equal(await page.evaluate(()=>window.bootSave),null)
  await page.evaluate(b=>localStorage.setItem('sunwake.flight',b),start.toString('base64'))
  await context.setOffline(true)
  const onlineCount=requests
  server.close()
  server.closeAllConnections()
  const stored=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  for(const phase of phases){
    const response=await page.reload()
    assert(response.fromServiceWorker())
    assert(await page.evaluate(()=>fetch('/uncached').then(()=>false,()=>true)))
    await ready()
    const boot=await page.evaluate(()=>window.bootSave)
    const before=inspect(id,Buffer.from(boot,'base64'),phase==='reopened')
    assert.equal(before.sha256,(record.answers[0]?.checkpoint??record.start).sha256)
    assert(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches))
    const button=n=>page.locator('#deck [data-action="'+n+'"]')
    const press=async n=>{await button(n).tap();await wait()}
    const key=async code=>{await page.keyboard.press(code);await wait()}
    if(touch){
      for(const n of [4,10,10,12])await press(n)
      for(const n of [10,12])assert.match(await button(n).innerText(),/off/i)
      await press(6)
    }else{
      await page.evaluate(()=>{
        const ctx=document.querySelector('#view canvas').getContext('2d'),draw=ctx.fillText
        window.settings={}
        ctx.fillText=function(text,...args){
          if(/^(AUDIO|AMBIENT MOTION) /.test(text))settings[text.split(' ')[0]]=text
          return draw.call(this,text,...args)
        }
      })
      for(const code of ['ArrowDown','ArrowDown','ArrowDown','ArrowDown','Enter','Enter','Enter','ArrowDown','Enter'])await key(code)
      const text=await page.evaluate(()=>Object.values(settings).join(' '))
      assert.match(text,/AUDIO .{0,3}OFF/)
      assert.match(text,/AMBIENT MOTION .{0,3}OFF/)
      await key('Escape')
    }
    assert.equal(digest(Buffer.from(await stored(),'base64')),before.sha256)
    if(touch)await press(1)
    else await key('Enter')
    await page.waitForFunction(()=>window.heldReport,null,{polling:100,timeout:60000})
    const report=(await page.evaluate(()=>window.heldReport)).replaceAll(' · ',' ').replace(/\s+/g,' ')
    const checkpoint=inspect(id,Buffer.from(await stored(),'base64'),true)
    const {site,built,paid}=checkpoint
    assert(report.includes((built?'PAD ':'SURVEY ')+site+' BUILT '+built+' OF '+paid),report)
    assert(report.includes('SITE WORKS OR LIFT OFF'),report)
    if(touch)assert(await page.locator('#deck .notice').evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1))
    assert.deepEqual(errors,[])
    assert.equal(requests,onlineCount)
    const image=await page.screenshot({path:join(dir,phase+'.png')})
    const actions=await page.evaluate(()=>window.actions)
    for(const n of requiredActions){
      assert(actions.includes(n))
      if(touch)assert(await button(n).isEnabled())
    }
    const entry={phase,actions,before,checkpoint,image:digest(image),responses:[]}
    record.answers.push(entry)
    save()
    if(auto)await page.waitForTimeout(3300)
    for(const prompt of questions){
      const reply=auto?'':await terminal.question(prompt+' ')
      const assisted=auto||await terminal.question('Assisted or uncertain? [type n for unaided] ')!=='n'
      entry.responses.push({reply,assisted})
      save()
    }
    assert.equal(digest(Buffer.from(await stored(),'base64')),checkpoint.sha256)
    console.log(id,phase,'recorded')
  }
  record.finished=true
  save()
}finally{
  terminal?.close()
  await browser?.close()
  if(server.listening)server.close()
}
