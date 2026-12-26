// AT03. Generate landing.mjs --fixtures and tower.mjs --fixtures first.
// AT06/R13. For --defence or --receipts generate defence.mjs --fixtures instead.
// Exercise the installed game through actual controls and imported saves.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {excursionOffset} from './save-envelope.mjs'
import {resolve} from 'node:path'
import {continueSave,snapshot} from './game-io.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const url=process.env.GAME_URL || 'http://127.0.0.1:4173/'
const sizes=[[320,568],[568,320],[390,844],[844,390]]

async function pilot(phone){
  const viewport=phone?{width:320,height:568}:{width:1280,height:720}
  const page=await browser.newPage({viewport,hasTouch:phone,isMobile:phone})
  page.setDefaultTimeout(14000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const button=id=>page.locator('#deck [data-action="'+id+'"]')
  const scene=s=>page.waitForSelector('#shell[data-page="'+s+'"]')
  const snap=id=>page.screenshot({path:'build/tower-'+id+'.png'})
  const saved=()=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(140)}
  const canvas=async(x,y)=>{
    const node=page.locator('#view canvas')
    const b=await node.boundingBox()
    await node.click({position:{x:b.width*x/640,y:b.height*y/360}})
    await page.waitForTimeout(140)
  }
  async function state(){
    const bytes=Buffer.from(await saved(),'base64')
    const word=n=>bytes.readUInt32LE(excursionOffset(bytes)+n)
    const address=word(4024)
    return {stage:word(2424),automatic:word(2416),target:address>>4&3,
      permit:address&3,replied:!!(address&4),wait:word(4028),strikes:word(4032),
      fine:word(4036),breach:word(4040)}
  }
  async function waitForRecord(predicate){
    const until=Date.now()+14000
    do{
      if(predicate(Buffer.from(await saved(),'base64')))return
      await page.waitForTimeout(30)
    }while(Date.now()<until)
    assert.fail('Timed out waiting for the saved surface state')
  }
  const waitForClearance=district=>waitForRecord(bytes=>{
    const p=excursionOffset(bytes)
    return (bytes[p+4024]&3)===district && bytes[p+4028]===0
  })
  const waitForGrant=()=>waitForClearance(1)
  async function ready(){
    await page.waitForSelector('#status',{state:'hidden'})
    if(phone)await scene(0)
    else await page.waitForTimeout(240)
  }
  async function open(name,arrival=49){
    await page.reload()
    await ready()
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    if(phone)await button(4).tap()
    else await canvas(105,276)
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),phone?button(9).tap():canvas(285,204)])
    await chooser.setFiles(typeof name==='string'?resolve(process.env.SAVE_DIR||'build',name+'.sav'):name)
    if(phone)await scene(arrival)
    else await page.waitForFunction(()=>[6,8].includes(atob(localStorage.getItem('sunwake.flight')||'').charCodeAt(28)))
  }
  async function restart(){
    if(phone)await button(939).tap()
    else await key('Escape')
    if(phone)await scene(2)
    const snapshot=await saved()
    await page.reload()
    await ready()
    assert.equal(await saved(),snapshot)
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
    if(phone){
      await button(1).tap()
      await scene(49)
    }else await key('Enter')
  }
  async function layout(name){
    // Check geometry before a tap has a chance to scroll a hidden control.
    const clipped=await page.locator('#deck button,#deck .brief,.landing-data div,.notice').evaluateAll(nodes=>
      nodes.filter(node=>{
        const r=node.getBoundingClientRect()
        if(!r.width)return false
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        return r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
          (node.scrollHeight>node.clientHeight+1&&!node.matches('[data-page="48"] .brief'))||
          node.scrollWidth>node.clientWidth||
          node.matches('button')&&(r.width<44||r.height<44||hit?.closest('button')!==node)
      }).map(node=>[node.textContent,node.scrollWidth,node.scrollHeight,node.getBoundingClientRect().toJSON()]))
    await snap(name)
    assert.deepEqual(clipped,[],name)
  }
  async function rotate(name){
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(250)
      await layout(name+'-'+width)
    }
  }

  try {
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.context().setOffline(true)
    if(process.argv.includes('--receipts')){
      // Reuse a real final approach. Stage the equipment, previous
      // citations and budget only. The player triggers each new shot.
      const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
      const report=page.locator('#deck .brief')
      for(const weapon of ['SHIELD','CANNON','ION'])for(const count of [1,65535]){
        const port=weapon==='ION'?'kestrel':'haven'
        const g=new WebAssembly.Instance(code).exports
        continueSave(g,readFileSync(resolve(process.env.SAVE_DIR||'build','wing-'+port+'.sav')))
        const data=new DataView(g.memory.buffer)
        if(weapon==='SHIELD'){
          data.setUint32(7103584,16,true)
          data.setUint32(7103588,1,true)
        }
        if(count>1){
          data.setUint32(7104016,count-1,true)
          data.setUint32(7104020,1,true)
          data.setInt32(3208,data.getInt32(3208,true)-g.funds(),true)
          assert.equal(g.funds(),0)
        }
        const file={name:'receipt.sav',mimeType:'application/octet-stream',buffer:Buffer.from(snapshot(g))}
        for(const [width,height] of sizes){
          await page.setViewportSize({width,height})
          await open(file,1)
          for(const id of [1124,1128,1130])await button(id).tap()
          await report.filter({hasText:weapon+' HIT'}).waitFor()
          const name='receipt-'+weapon+'-'+count+'-'+width
          for(const firing of [true,false]){
            if(!firing)await report.filter({hasNotText:' HIT'}).waitFor()
            const check=await report.evaluate((node,count)=>{
              const text=node.textContent
              const range=document.createRange()
              const start=text.indexOf('CITATIONS')
              range.setStart(node.firstChild,start)
              range.setEnd(node.firstChild,start+'CITATIONS '.length+count.toString().length)
              const b=range.getBoundingClientRect(),box=node.getBoundingClientRect()
              // Chrome includes a pixel of ascender space above the first line.
              const visible=b.top>=box.top-1&&b.bottom<=box.bottom&&b.left>=box.left&&b.right<=box.right
              const controls=[...document.querySelectorAll('#deck button')].every(button=>{
                const r=button.getBoundingClientRect()
                if(!r.width)return true
                return r.width>=44&&r.height>=44&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button
              })
              return {overflow:node.scrollHeight-node.clientHeight,lines:text.split('\n'),rows:new Set([...range.getClientRects()].map(r=>r.y)).size,visible,controls}
            },count)
            const [fine,impact]=check.lines
            assert.equal(fine.replace(/\s+/g,' '),'LAST BERTH FINE '+(count===1?'1 CR PAID':'WAIVED')+' CITATIONS '+count,name)
            if(firing)assert.ok(impact.startsWith(weapon+' HIT / '),name)
            else assert.doesNotMatch(impact,/ HIT/,name)
            assert.equal(check.rows,1,name)
            assert.ok(check.visible,name+' visible')
            assert.equal(check.overflow,0,name+' complete report')
            assert.ok(check.controls,name+' controls')
            if(firing)await snap(name)
          }
        }
      }
      console.log('PASS 24 offline phone receipts, paid and waived, during and after all three hit reports')
      return
    }
    if(process.argv.includes('--defence')){
      const defence=async field=>{
        const bytes=Buffer.from(await saved(),'base64')
        const word=n=>bytes.readUInt32LE(excursionOffset(bytes)+n)
        // The wing fixture starts with a full bus at age one. Count only
        // actual lander ticks after the shot, even across a paused report.
        if(field){
          const start=readFileSync(resolve(process.env.SAVE_DIR||'build','wing-'+field+'.sav'))
          assert.equal(start.readUInt32LE(excursionOffset(start)+4048),1)
          assert.equal(start.readUInt32LE(108),10000)
          const after=word(2428)-start.readUInt32LE(excursionOffset(start)+2428)-179
          assert(after>=0)
          assert.equal(bytes.readUInt32LE(108),Math.min(10000,(field==='cape'?4000:7000)+2*after))
          return {damage:word(3592),citations:word(4032)}
        }
        return {charge:bytes.readUInt32LE(108),damage:word(3592),citations:word(4032)}
      }
      const initial=field=>readFileSync(resolve(process.env.SAVE_DIR||'build','wing-'+field+'.sav')).readUInt32LE(108)
      const shots=()=>waitForRecord(bytes=>bytes[excursionOffset(bytes)+3592]===1)
      if(!phone){
        await open('wing-cape')
        await page.waitForTimeout(1400)
        await snap('wing-keyboard')
        await key('l')
        const paused=await saved()
        await page.waitForTimeout(3100)
        assert.equal(await saved(),paused)
        await key('Escape')
        await shots()
        assert.deepEqual(await defence('cape'),{damage:1,citations:0})
        await snap('wing-keyboard-hit')
        console.log('PASS keyboard radio freezes pursuit and resumes into one hit offline')
        return
      }
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        const pair=height>width
        const field=pair?'cape':'coast'
        const notice=page.locator('.notice')
        await open('wing-'+field)
        await notice.filter({hasText:pair?/2 JETS/:/1 JET/}).waitFor()
        await layout('wing-'+width)
        await button(1131).tap()
        await scene(65)
        await button(1134).tap()
        await waitForClearance(pair?2:1)
        assert.deepEqual(await defence(),{charge:initial(field),damage:0,citations:0})
        await open('wing-'+field)
        await notice.filter({hasText:/FIRE IN/}).waitFor()
        await page.locator('.focus-view').tap()
        await page.waitForSelector('#shell.scenic')
        await shots()
        await notice.filter({hasText:/HULL DAMAGED/}).waitFor()
        const visible=await page.locator('#view canvas').evaluate(canvas=>{
          const box=canvas.getBoundingClientRect()
          const clip=document.querySelector('#view').getBoundingClientRect()
          return [640*(clip.left-box.left)/box.width,640*(clip.right-box.left)/box.width]
        })
        assert.ok(visible[0]<=251&&visible[1]>=389,'compact crop '+visible)
        await layout('wing-compact-'+width)
        await page.locator('.focus-view').tap()
        await page.waitForSelector('#shell:not(.scenic)')
        await layout('wing-hit-'+width)
        assert.deepEqual(await defence(field),{damage:1,citations:0})
        await open(pair?'wing-haven':'wing-kestrel',1)
        await button(1124).tap()
        await button(1128).tap()
        await button(1130).waitFor()
        assert.match(await page.locator('.line-207').innerText(),pair?/CANNON FIRE/:/ION FIRE/)
        await layout('battery-'+width)
        await button(1130).tap()
        await page.locator('.brief').filter({hasText:pair?/CANNON HIT/:/ION HIT/}).waitFor()
        // The confirmation and first visible report can straddle a save
        // tick. Cells recharge two units per tick during the 90-tick flash.
        const {charge,damage,citations}=await defence()
        const recharge=charge-(pair?7000:4000)
        assert.ok(recharge>=0&&recharge<=180&&recharge%2===0,'unexpected recharge '+recharge)
        assert.equal(damage,Number(pair))
        assert.equal(citations,0)
        await snap('battery-hit-'+width)
      }
      console.log('PASS two patrols, clearance, four phone layouts and both port weapons offline')
      return
    }
    await open('land-orbit')
    await waitForGrant()
    assert.deepEqual(await state(),{stage:1,automatic:1,target:1,permit:1,replied:false,
      wait:0,strikes:0,fine:0,breach:0})
    if(!phone){
      await key('l')
      await snap('keyboard-radio')
      await key('s')
      await key('Enter')
      assert.equal((await state()).replied,true)
      const acknowledged=await saved()
      await page.waitForTimeout(500)
      assert.equal(await saved(),acknowledged)
      await key('Escape')
      await restart()
      await key('l')
      await canvas(315,282)
      await canvas(315,282)
      assert.equal((await state()).permit,1)
      await canvas(467,282)
      assert.equal((await state()).permit,0)
      assert.equal((await state()).automatic,0)
      assert.equal((await state()).strikes,0)
      await key('l')
      await canvas(467,248)
      assert.equal((await state()).permit,1)
      await waitForGrant()
      assert.equal((await state()).wait,0)
      console.log('PASS offline keyboard L, reply, resume, separate release and new request')
      return
    }

    const radio=button(1131)
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    await rotate('flight')
    await radio.tap()
    await scene(65)
    const frozen=await saved()
    await rotate('call')
    assert.equal(await saved(),frozen)
    assert.match(await page.locator('.line-116').innerText(),/COAST/)
    await button(1133).tap()
    assert.equal((await state()).replied,true)
    await button(1132).tap()
    await restart()
    assert.equal((await state()).replied,true)
    await radio.tap()
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForTimeout(250)
      const b=await button(1136).boundingBox()
      const repeat=()=>page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      await repeat()
      await button(1137).waitFor()
      await repeat()
      await button(1137).waitFor()
      await layout('warning-'+width)
      assert.match(await page.locator('.brief').innerText(),/1 CR/)
      assert.equal((await state()).permit,1)
      await button(1132).tap()
      await radio.tap()
    }
    await button(1136).tap()
    await button(1137).tap()
    await scene(49)
    assert.equal((await state()).permit,0)
    assert.equal((await state()).automatic,0)
    assert.equal((await state()).strikes,0)
    await radio.tap()
    await button(1134).tap()
    await radio.filter({hasText:/WAIT/i}).waitFor()
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    await button(935).tap()
    await page.locator('.notice').filter({hasText:/CAPE/}).waitFor()
    assert.equal((await state()).permit,2)
    assert.equal((await state()).replied,false)
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    await restart()
    assert.equal((await state()).target,2)
    await radio.tap()
    await button(1135).tap()
    await scene(49)
    assert.equal((await state()).permit,3)
    assert.equal((await state()).automatic,0)
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    console.log('PASS rotated surface calls, radio consent, retarget and planetary clearance')

    // The following two checkpoints are real final descents without
    // clearance. Both arrive while disconnected. Reload each receipt.
    for(const [name,count] of [['coast',1],['cape',2]]){
      await open('tower-'+name)
      await page.locator('.notice').filter({hasText:/1 CR PAID/}).waitFor()
      const receipt=await state()
      assert.equal(receipt.stage,3)
      assert.equal(receipt.breach,count)
      assert.equal(receipt.strikes,count)
      assert.equal(receipt.fine,1)
      assert.match(await button(936).innerText(),/LIFT OFF/i)
      await rotate('citation-'+name)
      await restart()
      await page.locator('.notice').filter({hasText:/1 CR PAID/}).waitFor()
      assert.deepEqual(await state(),receipt)
    }
    console.log('PASS both surface citations and cold return without duplicate charge')

    // Select the Cape pin and decline filing a flight plan. The four
    // launch choices must stay together even on a narrow phone.
    await open('land-berth',1)
    for(const id of [99,101,930])await button(id).tap()
    await scene(48)
    await button(995).tap()
    await button(933).filter({hasText:/CAPE/}).waitFor()
    await rotate('routes')
    await button(1138).tap()
    await scene(49)
    await radio.filter({hasText:/NONE/}).waitFor()
    assert.equal((await state()).automatic,0)
    assert.equal((await state()).permit,0)
    assert.equal((await state()).target,2)
    await restart()
    await radio.filter({hasText:/NONE/}).tap()
    await button(1133).tap()
    assert.equal((await state()).replied,true)
    assert.equal((await state()).permit,0)
    await button(1134).tap()
    assert.equal((await state()).permit,2)
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    console.log('PASS silent manual Cape launch, restart, acknowledgement and explicit permit request')

    // Keep a finger down while using the focused site button twice.
    // The same district after diversion is a new radio exchange.
    await open('land-orbit')
    await radio.filter({hasText:/CLEAR/i}).waitFor()
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const b=await radio.boundingBox()
    const point={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
    await touch('touchStart',point)
    await touch('touchCancel')
    await scene(49)
    await touch('touchStart',point)
    for(const target of ['CAPE','COAST']){
      await button(935).focus()
      await key('Enter')
      await page.locator('.notice').filter({hasText:target}).waitFor()
    }
    await touch('touchEnd')
    await page.waitForTimeout(250)
    await scene(49)
    await radio.tap()
    await scene(65)
    console.log('PASS canceled touch and held Radio through a Coast to Cape round trip')
  }catch(error){
    await snap(phone?'phone-failure':'keyboard-failure')
    throw error
  }finally{
    await page.close()
    assert.deepEqual(errors,[])
  }
}
try {
  if(!process.argv.includes('--receipts'))await pilot(false)
  await pilot(true)
}finally{ await browser.close() }
