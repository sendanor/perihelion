// --excursions also uses pad-rover.mjs and orbit-air.mjs with --fixtures.
// Combined feature check. Use lander-bus.mjs --fixtures and orbits.mjs --thorn
// on a build that includes both experimental features. No save edits.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {watchFrame,frameText} from './hd-frame.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
// Reach the rim from the real pre-match fixture without editing coordinates.
function rimSave(x){
  const module=new WebAssembly.Module(readFileSync('build/game.wasm'))
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,readFileSync('build/thorn-0.sav'))
  for(const id of [1109,1220,1222,...Array(x).fill(1224),1225]){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'Missing tether action '+id)
    g.touch_action(g.scene.value,id)
    const ticks=id===1224?60:id===1225?300:0
    for(let i=0;i<ticks;i++)g.update(0)
  }
  return Buffer.from(snapshot(g)).toString('base64')
}
async function run(name,tower){
  const page=await browser.newPage({viewport:{width:640,height:360}})
  const cdp=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const wait=async pattern=>page.waitForFunction(source=>new RegExp(source,'i').test(window.readHDFrame()),pattern.source,{timeout:25000})
  const description=async()=>{
    const tree=await cdp.send('Accessibility.getFullAXTree')
    const canvas=tree.nodes.find(n=>!n.ignored && n.role?.value==='Canvas')
    assert(canvas,'missing accessible canvas')
    return (canvas.description?.value||'').replace(/\s+/g,' ')
  }
  try{
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
    await page.locator('#status').waitFor({state:'hidden'})
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    const bytes=name.startsWith('thorn-stop-')?rimSave(Number(name.at(-1))):readFileSync('build/'+name+'.sav','base64')
    await page.evaluate(data=>localStorage.setItem('sunwake.flight',data),bytes)
    await page.context().setOffline(true)
    assert((await page.reload()).fromServiceWorker())
    await page.locator('#status').waitFor({state:'hidden'})
    await watchFrame(page)
    await wait(/CONTINUE/)
    assert.equal(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),bytes)
    await page.keyboard.press('Enter')
    async function checkCargo(held){
      await page.keyboard.press('Escape')
      await wait(/RESUME/)
      const after=Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
      const before=Buffer.from(bytes,'base64')
      assert.deepEqual(after.subarray(-1032,-8),before.subarray(-1032,-8))
      assert.equal(after[excursionOffset(after)+4064],held)
      const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/game.wasm'))).exports
      continueSave(g,after)
      assert.equal(g.ore(),7-held)
      assert.equal(g.life_fault(),4)
      assert.equal(g.scene.value,held===2?63:49)
    }
    if(name==='cross-nacre'){
      await wait(/CARGO CRANE/)
      assert.match(await description(),/CARGO CRANE .*BUILD FOR 3 ORE/)
      async function choose(label){
        for(let i=0;i<5;i++){
          const old=await description()
          if(old.includes('Selected '+label)){
            await page.keyboard.press('Enter')
            return
          }
          await page.keyboard.press('Tab')
          await page.waitForFunction(old=>document.querySelector('#view canvas').getAttribute('aria-description')?.replace(/\s+/g,' ')!==old,old,{timeout:3000})
        }
        assert.fail('No selection for '+label)
      }
      await choose('CRANE 3 ORE')
      await wait(/BAY EMPTY/)
      assert.match(await description(),/SHIP ORE 13 .*CARGO CRANE .*BAY EMPTY/)
      await choose('SEND 2 ORE')
      await wait(/VISIT COMPLETE/)
      const done=await description()
      assert.match(done,/SHIP ORE 11 .*BAY 2 ORE/)
      assert.match(done,/SENT 2 ORE .*VISIT COMPLETE/)
      assert.doesNotMatch(done,/SEND 2 ORE|TAKE 2 ORE/)
      await choose('PLAN RETURN')
      await wait(/SWAP ROUTE/)
      assert.doesNotMatch(await description(),/SENT 2 ORE|CRANE|VISIT COMPLETE/)
      assert.deepEqual(errors,[])
      console.log('PASS offline Nacre quote, crane installation, receipt and departure')
      return
    }
    if(name==='life-leak'){
      const key=key=>page.keyboard.press(key)
      async function select(label){
        await key('Tab')
        await page.waitForFunction(label=>document.querySelector('#view canvas').getAttribute('aria-description')?.includes('Selected '+label),label,{timeout:3000})
        assert((await description()).includes('Selected '+label))
      }
      await wait(/HULL LEAK/)
      await key('y')
      await wait(/SEND MAYDAY/)
      assert.match(await description(),/Selected RETURN TO FLIGHT/)
      await select('NEXT SHIP')
      await key('Enter')
      await wait(/MIST/)
      assert.match(await description(),/FUEL ONLY/)
      await key('Enter')
      await wait(/FINCH .*WORKSHOP/)
      assert.match(await description(),/BEFORE SUITS/)
      await select('SEND MAYDAY')
      await key('Enter')
      await wait(/ALONGSIDE/)
      await key('y')
      await wait(/ACCEPT REPAIR/)
      assert.match(await description(),/1 KIT .*1 CR/)
      await select('END CALL')
      await select('ACCEPT REPAIR')
      await key('Enter')
      await wait(/SERVICE COMPLETE/)
      assert.doesNotMatch(await description(),/ACCEPT REPAIR/)
      assert.deepEqual(errors,[])
      console.log('PASS offline Mayday keyboard focus, equipment, price and consent')
      return
    }
    if(name==='air-port-3'){
      await wait(/FRONTIER/)
      await page.mouse.click(180,275)
      await wait(/SURVEY SITES/)
      await page.mouse.click(465,161)
      await wait(/OPEN SITE FIRST/)
      await page.mouse.click(235,334)
      const coast=/COAST LEAK .*AIR 60 S .*AT PAD 4 S/
      const cape=/CAPE LEAK .*AIR 60 S .*SUITS BY PAD - TRY COAST/
      await wait(coast)
      assert.match(await description(),coast)
      await page.keyboard.press('Tab')
      await page.waitForFunction(()=>document.querySelector('#view canvas').getAttribute('aria-description')?.includes('Selected PREVIEW CAPE'))
      await page.keyboard.press('Enter')
      await wait(cape)
      assert.match(await description(),cape)
      assert.doesNotMatch(await description(),coast)
      await page.mouse.click(364,58)
      await wait(coast)
      assert.doesNotMatch(await description(),cape)
      await page.mouse.click(556,332)
      await wait(/OPEN SITE FIRST/)
      await page.waitForFunction(()=>!document.querySelector('#view canvas').hasAttribute('aria-description'))
      assert.deepEqual(errors,[])
      console.log('PASS offline chart, preview choice and cabin forecast cleared on Back')
      return
    }
    if(name==='cross-locker'){
      await wait(/STORED/)
      const loaded=await description()
      assert.match(loaded,/CABIN EMPTY .*SUIT AIR/)
      assert.match(loaded,/THORN LOCKER .*STORED .*1 ORE .*ORE 4/)
      assert.doesNotMatch(loaded,/CLOCK|SHIFT/)
      // Use the exposed choice rather than a fixed menu ordinal.
      for(let i=0;i<3 && !(await description()).includes('Selected TAKE 1 ORE');i++){
        const old=await description()
        await page.keyboard.press('Tab')
        await page.waitForFunction(old=>document.querySelector('#view canvas').getAttribute('aria-description')?.replace(/\s+/g,' ')!==old,old,{timeout:3000})
      }
      assert.match(await description(),/Selected TAKE 1 ORE/)
      await page.keyboard.press('Enter')
      await wait(/EMPTY .*HOLDS/)
      const empty=await description()
      assert.match(empty,/THORN LOCKER .*EMPTY .*HOLDS .*ORE 5/)
      assert.doesNotMatch(empty,/STORED|TAKE 1 ORE/)
      assert.deepEqual(errors,[])
      await checkCargo(2)
      console.log('PASS offline locker retrieval with empty cabin and two outposts')
      return
    }
    if(name==='cross-rover'){
      await wait(/GUIDE TO SHIP/)
      assert.match(await description(),/PAD B/)
      await page.mouse.click(201,337)
      await wait(/BOARD/)
      assert.match(await description(),/PAD B .*BOARD/)
      await page.mouse.click(64,337)
      await wait(/DRIVE ROVER/)
      assert.match(await description(),/PAD B/)
      assert.doesNotMatch(await description(),/GUIDE TO SHIP/)
      assert.deepEqual(errors,[])
      await checkCargo(3)
      console.log('PASS offline survey return to B with Thorn payload retained')
      return
    }
    if(name.startsWith('thorn-stop-')){
      const right=name.endsWith('-1')
      const correction=right?/SHIFT RIGHT CM 100/:/SHIFT LEFT CM 100/
      await wait(correction)
      const stopped=await description()
      assert.match(stopped,correction)
      assert.doesNotMatch(stopped,/CLOCK/)
      // Use Tab to select the corrective trim regardless of initial focus.
      const target=right?'RIGHT 1 M':'LEFT 1 M'
      let current=stopped
      for(let i=0;i<4;i++){
        await page.keyboard.press('Tab')
        await page.waitForFunction(old=>document.querySelector('#view canvas').getAttribute('aria-description')?.replace(/\s+/g,' ')!==old,current,{timeout:3000})
        const next=await description()
        assert.notEqual(next,current)
        assert.match(next,correction)
        current=next
        if(current.includes('Selected '+target))break
      }
      assert.ok(current.includes('Selected '+target),current)
      await page.keyboard.press('Enter')
      await wait(/CENTRED/)
      const aligned=await description()
      assert.match(aligned,/CLEAR TO ENTER/)
      assert.doesNotMatch(aligned,/SHIFT|CLOCK|RIM STOP/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'rim correction, keyboard focus and recenter')
      return
    }
    if(['orbit-air-3','orbit-suit-3','thorn-healthy'].includes(name)){
      const alert=name==='orbit-air-3'?/LEAK .*AIR SEC \d+/:/CABIN EMPTY .*SUIT AIR/
      if(name==='thorn-healthy'){
        await wait(/FAST TIME/)
        assert.doesNotMatch(await description(),/AIR SEC|SUIT AIR/)
      }else{
        await wait(alert)
        assert.match(await description(),alert)
      }
      assert.doesNotMatch(await description(),/CLOCK|TICKS|FAST TIME/)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.querySelector('canvas').hasAttribute('aria-description'))
      assert.doesNotMatch(await description(),/AIR SEC|SUIT AIR/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'transfer warning and pause')
      return
    }
    if(name.startsWith('deck-')){
      await wait(/DRIVE ROVER/)
      await page.mouse.click(154,337)
      await wait(/BOARD/)
      assert.match(await description(),new RegExp('PAD '+name.at(-1)))
      assert.match(await description(),/BOARD/)
      await page.mouse.click(64,337)
      await wait(/DRIVE ROVER/)
      assert.doesNotMatch(await description(),/BRAKE TO BOARD|GUIDE TO SHIP/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'rover status, board and return')
      return
    }
    if(name.startsWith('orbit-tether')){
      await wait(/INSIDE THORN/)
      const report=await description()
      assert.match(report,/CABIN EMPTY .*SUIT AIR/)
      assert.match(report,/INSIDE THORN/)
      assert.match(report,/REEL BACK/)
      assert.doesNotMatch(report,/CLOCK/)
      await page.keyboard.press('Enter')
      await wait(/SCAN MOUTH/)
      assert.match(await description(),/CABIN EMPTY .*SUIT AIR/)
      assert.doesNotMatch(await description(),/INSIDE THORN|REEL BACK/)
      assert.deepEqual(errors,[])
      console.log('PASS',name,'cabin warning through retraction')
      return
    }
    if(tower){
      await wait(/ALT/)
      await page.keyboard.press('l')
    }else{
      await wait(/MATCH/)
      await page.mouse.click(575,295)
      await wait(/SCAN MOUTH/)
      assert.doesNotMatch(await description(),/IN SEC|BORES/)
      await page.mouse.click(373,295)
    }
    const metric=tower?/POWER % \d+ CREW [13]/:/(SUN|SHADOW) IN SEC \d+/
    await wait(metric)
    const visible=(await frameText(page)).replace(/\s+/g,' ')
    const value=visible.match(metric)[0]
    const report=await description()
    assert(report.includes(value),name+' missing '+value+' in '+report)
    assert.match(report,tower?/BACK TO FLIGHT/:/END SCAN/)
    if(!tower)assert.match(report,/ICEFALL BORES/)
    await page.mouse.click(...(tower?[166,250]:[373,295]))
    await wait(tower?/ALT/:/SCAN MOUTH/)
    assert.doesNotMatch(await description(),metric)
    assert.deepEqual(errors,[])
    console.log('PASS',name,value,'present then cleared')
  }finally{await page.close()}
}
try{
  if(process.argv.includes('--crane-report')){
    await run('cross-nacre',false)
  }else if(process.argv.includes('--service')){
    await run('life-leak',false)
  }else if(process.argv.includes('--air-chart')){
    await run('air-port-3',false)
  }else if(process.argv.includes('--cross')){
    for(const name of ['cross-locker','cross-rover'])await run(name,false)
  }else if(process.argv.includes('--rim')){
    for(const x of [1,3])await run('thorn-stop-'+x,false)
  }else{
    if(process.argv.includes('--excursions')){
      for(const name of ['orbit-air-3','orbit-suit-3','thorn-healthy','deck-A','deck-B','orbit-tether-3'])await run(name,false)
    }
    for(const name of ['bus-3','bus-1','thorn-0','thorn-1'])await run(name,name.startsWith('bus'))
  }
}finally{await browser.close()}
