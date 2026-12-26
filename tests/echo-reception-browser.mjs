// Use Iris's actual Echo export from tests/expedition.mjs --outbound.
// Observe Chrome's accessible text separately from the durable proof.
import {watchFrame,frameText} from './hd-frame.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/'
const initial=readFileSync('build/echo.sav','base64')
const slot='sunwake.flight'
async function check(phone,muted,width=320,height=568){
  const controls=new Map()
  const viewport=phone?{width,height}:{width:640,height:360}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  const client=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(9000)
  const wait=()=>page.waitForTimeout(170)
  const ready=async()=>{await page.locator('#status').waitFor({state:'hidden'});await wait()}
  const button=n=>page.locator('#deck [data-action="'+n+'"]')
  const act=async(n,key='Enter')=>{
    if(phone)await button(n).tap()
    else await page.keyboard.press(key)
    await wait()
  }
  const save=()=>page.evaluate(k=>localStorage.getItem(k),slot)
  const proof=data=>{
    const bytes=Buffer.from(data,'base64')
    return bytes.readUInt32LE(192+36*bytes.readUInt32LE(128))
  }
  async function report(state){
    const tree=await client.send('Accessibility.getFullAXTree')
    const text=tree.nodes.filter(n=>!n.ignored).map(n=>[n.name?.value,n.description?.value].join(' ')).join(' ').replace(/\s+/g,' ')
    const visible=phone?await page.locator('#deck').innerText():await frameText(page)
    for(const output of [visible,text]){
      assert.match(output,state==='locked'?/LOCK ACQUIRED/:/SEARCHING/)
      if(state==='weak')assert.match(output,/WEAK SIGNAL/)
      else assert.doesNotMatch(output,/WEAK SIGNAL/)
      if(state==='locked')assert.match(output,/CHOOSE LOCK SIGNAL TO CONFIRM/)
    }
    if(phone){
      const layout=await page.locator('#deck').evaluate(deck=>{
        const buttons=[...deck.querySelectorAll('button[data-action]')]
        const inside=[deck.querySelector('.brief'),...buttons].every(el=>{
          const {x,y,right,bottom,width,height}=el.getBoundingClientRect()
          return x>=0 && y>=0 && right<=innerWidth && bottom<=innerHeight &&
            el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 &&
            (el.tagName!=='BUTTON'||(height>=44 && width>=44 && el.contains(document.elementFromPoint(x+width/2,y+height/2))))
        })
        return {inside,buttons:buttons.map(b=>b.getBoundingClientRect().toJSON())}
      })
      const key=page.viewportSize().width
      assert.equal(layout.buttons.length,4)
      assert(layout.inside,JSON.stringify({state,key,layout}))
      if(controls.has(key))assert.deepEqual(layout.buttons,controls.get(key))
      controls.set(key,layout.buttons)
    }
    assert.equal(proof(await save()),0)
    if(muted)await page.screenshot({path:'build/echo-'+state+'-'+page.viewportSize().width+'.png'})
  }
  try{
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.evaluate(([k,b])=>localStorage.setItem(k,b),[slot,initial])
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await ready()
    if(!phone)await watchFrame(page)
    if(!phone)for(let i=0;i<4;i++)await act(null,'ArrowDown')
    await act(4)
    if(muted){await act(10);await act(10)}
    const audio=phone?await button(10).innerText():await frameText(page)
    assert.match(audio,muted?/AUDIO .{0,3}OFF/i:/AUDIO .{0,3}MEDIUM/i)
    await act(6,'Escape')
    assert((await save())===initial)
    assert.equal(proof(initial),0)
    for(const n of [1,15,55,75])await act(n)
    await report('weak')
    for(let i=0;i<17;i++)await act(74,'ArrowRight')
    await report('locked')
    if(phone){
      await page.setViewportSize({width:height,height:width})
      await wait()
      await report('locked')
    }
    for(let i=0;i<3;i++)await act(74,'ArrowRight')
    await act(75)
    await report('weak')
    await act(73,'ArrowLeft')
    await report('search')
    await act(73,'ArrowLeft')
    await report('locked')
    await act(75)
    assert.equal(proof(await save()),1)
    assert.deepEqual(errors,[])
    console.log('PASS Echo weak, retuned, confirmed',phone?width+' touch + rotation':'keyboard',muted?'muted':'medium')
  }finally{await page.close()}
}
try{
  for(const muted of [true,false])for(const phone of [true,false])await check(phone,muted)
  await check(true,true,390,844)
}finally{await browser.close()}
