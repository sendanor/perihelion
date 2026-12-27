// Run tests/passage-restore.mjs --fixtures, then serve the matching dist.
// Advance only the game's rAF timestamp. Let Chrome dispatch real inputs,
// audio, file selection, persistence, redraws and service worker events.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {continueSave,importSave,snapshot} from './game-io.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const prior=process.argv.includes('--expect-unsafe')
const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm=file(process.env.GAME_WASM||'build/game.wasm')
const code=new WebAssembly.Module(wasm)
const fresh=()=>new WebAssembly.Instance(code).exports
const expected={11:file('build/cross-11.sav'),27:file('build/cross-27.sav')}
// Verify actual drawn DOM text and the edge of the moving WATT field.
// The original strip occupies rows 0..31 of a 640 by 360 picture.
async function readout(page,scene,timer){
  const displayed=await page.evaluate(()=>{
    const row=document.querySelector('.passage-readout')
    if(!row)return null
    const box=row.getBoundingClientRect()
    const canvas=document.querySelector('#view canvas').getBoundingClientRect()
    const field=canvas.top+canvas.height/2-Math.min(canvas.height,canvas.width*9/16)*148/360
    const labels=[...row.querySelectorAll('strong,span>span,b')]
    const bounds=labels.map(el=>el.getBoundingClientRect())
    return {
      text:labels.map(el=>el.textContent.replace(/\s+/g,' ')),
      size:Math.min(...labels.map(el=>parseFloat(getComputedStyle(el).fontSize))),
      edge:Math.abs(box.bottom-field),
      inert:getComputedStyle(row).pointerEvents==='none' && !row.querySelector('button,[tabindex],[aria-live]'),
      fits:box.top>=0 && box.bottom<=innerHeight && bounds.every((r,i)=>
        r.width>0 && r.left>=0 && r.right<=innerWidth && r.top>=box.top-1 && r.bottom<=box.bottom+1 &&
        bounds.slice(i+1).every(b=>b.left>=r.right || b.top>=r.bottom || b.right<=r.left || b.bottom<=r.top))
    }
  })
  assert.ok(displayed,'Missing passage readout')
  assert.deepEqual(displayed.text,scene===27?['CROSSING THE VEIL','ARRIVAL YEAR','1']:
    ['LYRA / OUTBOUND PASSAGE','WORLD YEARS',String(Math.floor(timer/35)),'SHIP SECONDS',String(Math.floor(timer/60))])
  assert.ok(displayed.size>=13 && displayed.fits && displayed.inert && displayed.edge<=1,JSON.stringify(displayed))
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
console.log(browser.version(),sha(wasm))
try{
  for(const [width,height] of [[320,568],[568,320]]){
    for(const scene of [27,11]){
      const picker=width===568
      const entry=picker?'import':'continue'
      const bytes=expected[scene], seed=picker?expected[scene===27?11:27]:bytes
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(String(e)))
      page.setDefaultTimeout(7500)
      const button=id=>page.locator('#deck [data-action="'+id+'"]')
      const slot=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
      const state=()=>page.evaluate(()=>window.probe())
      const step=async n=>{
        await page.evaluate(n=>{window.stamp+=n*1000/60},n)
        await page.waitForFunction(()=>window.painted===window.stamp)
      }
      const capture=async name=>{
        if(process.argv.includes('--capture'))
          await page.screenshot({path:'build/passage-'+(prior?'old':'new')+'-'+scene+'-'+entry+'-'+name+'.png'})
      }
      async function offline(){
        assert.ok((await page.reload()).fromServiceWorker())
        await page.waitForSelector('#status',{state:'hidden'})
        assert.ok(await page.evaluate(async()=>!navigator.onLine && !!navigator.serviceWorker.controller &&
          await fetch('/missing-offline-file').then(()=>false,()=>true)))
        assert.equal((await state()).updates,0)
      }

      await page.goto(url)
      await page.waitForSelector('#status',{state:'hidden'})
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.evaluate(b=>sessionStorage.setItem('test-crossing',b),seed.toString('base64'))
      await page.addInitScript(()=>{
        const seed=sessionStorage.getItem('test-crossing')
        if(seed){
          sessionStorage.removeItem('test-crossing')
          localStorage.setItem('sunwake.flight',seed)
        }
        const raf=window.requestAnimationFrame.bind(window)
        window.stamp=0
        window.requestAnimationFrame=cb=>cb.name==='draw' ? raf(()=>{
          cb(window.stamp)
          window.painted=window.stamp
        }):raf(cb)
        const instantiate=WebAssembly.instantiate.bind(WebAssembly)
        WebAssembly.instantiate=async(...args)=>{
          const result=await instantiate(...args)
          const g=result.instance?.exports
          if(!g?.update)return result
          const view=new DataView(g.memory.buffer)
          let updates=0
          window.probe=()=>({
            scene:g.scene.value,updates,port:view.getUint32(44,true),
            ferry:view.getUint32(4108,true),gate:view.getUint32(2644,true)
          })
          return {...result,instance:{exports:{...g,update(mask){updates++;g.update(mask)}}}}
        }
      })
      await page.context().setOffline(true)
      await offline()
      const path='game.'+sha(wasm).slice(0,16)+'.wasm'
      assert.equal(await page.evaluate(async path=>{
        if(!performance.getEntriesByName(new URL(path,location.href).href).length)return ''
        const digest=await crypto.subtle.digest('SHA-256',await (await fetch(path)).arrayBuffer())
        return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
      },path),sha(wasm))
      await button(1).waitFor()
      assert.deepEqual(await slot(),seed)
      if(picker){
        await button(4).tap()
        const fileChoice=page.waitForEvent('filechooser')
        await button(9).tap()
        await (await fileChoice).setFiles({name:'route.sav',mimeType:'application/octet-stream',buffer:bytes})
        await page.waitForFunction(()=>window.probe().scene!==4)
      }else await button(1).tap()
      const pageId=prior?1:scene
      await page.locator('#shell[data-page="'+pageId+'"]').waitFor()
      const start=await state()
      assert.equal(start.scene,pageId)
      assert.equal(start.updates,0)
      assert.equal(scene===27?start.ferry:start.gate,scene===27?121:209)
      assert.deepEqual(await slot(),bytes)
      await capture('entry')
      if(!prior){
        await readout(page,scene,start.gate)
        if(!picker){
          for(const [w,h] of [[568,320],[390,844],[844,390],[320,568]]){
            await page.setViewportSize({width:w,height:h})
            await page.waitForFunction(()=>window.innerWidth===document.documentElement.clientWidth)
            await readout(page,scene,start.gate)
            await capture('turn-'+w)
          }
          assert.deepEqual(await state(),start)
          assert.deepEqual(await slot(),bytes)
        }
      }
      await page.keyboard.press(scene===27?'u':'Enter')
      const after=await state()
      assert.equal(after.updates,0)
      const changed=await slot()
      if(prior && scene===27){
        assert.equal(after.port,3)
        assert.notDeepEqual(changed,bytes)
        assert.equal(importSave(fresh(),changed),0)
      }else{
        assert.deepEqual(changed,bytes)
        if(prior)assert.equal(after.scene,10)
        else assert.deepEqual(after,start)
      }
      await offline()
      await capture('reload')
      const cold=await slot()
      if(prior && scene===27){
        assert.equal(await button(1).count(),0)
        assert.equal(importSave(fresh(),cold),0)
        assert.match(await page.locator('body').innerText(),/OLD\/INVALID SAVE/i)
      }else{
        assert.deepEqual(cold,bytes)
        await button(1).tap()
        if(!prior){
          assert.deepEqual(await state(),start)
          await page.evaluate(()=>{window.stamp=17})
          await page.waitForFunction(()=>window.painted===17)
          assert.deepEqual(await state(),{...start,updates:1})
          await page.keyboard.press(scene===27?'u':'Enter')
          assert.deepEqual(await state(),{...start,updates:1})
          // Feed up to five ticks per paint, below the host catch-up limit.
          const left=scene===27 ? 240-start.ferry+1 : 420-start.gate+1
          for(let i=0;i<left;i+=5){
            await step(Math.min(5,left-i))
            if(i+5<left)await readout(page,scene,start.gate+i+5)
          }
          assert.equal(await page.locator('.passage-readout').count(),0)
          const final=await state()
          assert.equal(final.scene,1)
          assert.equal(final.updates,1+left)
          assert.equal(final.ferry+final.gate,0)
          const ref=fresh()
          continueSave(ref,bytes)
          for(let i=0;i<=left;i++)ref.update(0)
          const arrival=Buffer.from(snapshot(ref))
          assert.deepEqual(await slot(),arrival)
          await offline()
          assert.deepEqual(await slot(),arrival)
          await button(1).waitFor()
        }
      }
      assert.deepEqual(errors,[])
      console.log(prior?'Observed unsafe predecessor':'PASS offline passage',width,height,scene,entry,after,sha(cold))
      await page.close()
    }
  }
}finally{await browser.close()}
