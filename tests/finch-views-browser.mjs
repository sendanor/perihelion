// VIEW02. Compare a real last-breath repair offer in Classic, HD and on
// touch displays. Serve the static release under GAME_URL, as in alarm-frame.
// No edits to game memory. The two saves differ by one tick before the call.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const url=new URL(process.env.GAME_URL||'http://127.0.0.1:4173/')
const dist=process.env.DIST_DIR||'dist'
const release=readFileSync(dist+'/index.html','utf8').match(/data-sunwake-release="([a-f0-9]+)"/)[1]
const filename=readFileSync(dist+'/sw.js','utf8').match(/game\.[a-f0-9]{16}\.wasm/)[0]
const bytes=readFileSync(process.env.GAME_WASM||dist+'/'+filename)
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(filename,'game.'+sha(bytes).slice(0,16)+'.wasm')
const code=new WebAssembly.Module(bytes)
const fresh=()=>new WebAssembly.Instance(code).exports
const fly=(g,n,mask=0)=>{while(n-->0)g.update(mask)}
function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable command '+id)
    g.touch_action(g.scene.value,id)
  }
}
function cold(b){
  const g=fresh()
  continueSave(g,b)
  assert.deepEqual(snapshot(g),b)
  return g
}

// The dated first delivery and crewed impact from crew-retarget.mjs.
// Rotate under thrust, then coast with a leaking cabin. Never move the
// hull or set the clock directly to reach the desired frame.
function offers(){
  const g=fresh()
  g.boot(0)
  g.timeline_seed(4n)
  for(let i=0;i<4;i++){g.frame(0);g.key(1)}
  g.key(7)
  const data=new DataView(g.memory.buffer)
  for(let i=0;i<8000&&data.getUint32(44,true)!==2;i++)g.update(0)
  assert.equal(data.getUint32(44,true),2)
  g.key(1)
  fly(g,180)
  const crew=cold(snapshot(g))
  act(crew,99,108,291,330,100,100,100,1120)
  fly(crew,120,2)
  fly(crew,12)
  fly(crew,417,4)
  fly(crew,3312)
  return ['3 S PATCH / LAST BREATH','SUITS FIRST / 3 S PATCH POSSIBLE'].map((forecast,i)=>{
    const ship=cold(snapshot(crew))
    act(ship,1139,1141,1141,1142)
    fly(ship,107)
    const b=snapshot(ship),epoch=8520+i
    const at=cold(b)
    assert.deepEqual([Number(at.timeline_now()),at.aid_stage(),at.life_fault(),at.life_seconds(),at.life_crew(),at.funds()],
      [epoch,3,2,3,3,1])
    at.hd.value=1
    act(at,1139)
    for(let n=0;n<2;n++){at.frame(0);at.key(12)}
    at.frame(0)
    assert.deepEqual(actionIds(at),[1140,1143,1144])
    assert.equal(at.actionFocus.value,2)
    assert.deepEqual(snapshot(at),b)
    const ram=new Uint8Array(at.memory.buffer),view=new DataView(at.memory.buffer)
    const runs=textRuns(at).map((text,j)=>{
      const p=5308416+128*j
      return {text,x:view.getUint32(p,true),y:view.getUint32(p+4,true),
        ink:view.getUint32(p+8,true),scale:ram[p+12],pitch:ram[p+13]}
    })
    assert.deepEqual(runs.map(r=>r.text.trim().replace(/ +/g,' ')),[
      'MAYDAY','FLIGHT PAUSED','FINCH / WORKSHOP','DIRECT','ALONGSIDE. CHOOSE HELP OR END CALL.',
      'RANGE M','0','HULL PATCH SEALS AIR LEAK / 1 KIT / 1 CR / 3 SEC','HULL LEAK',
      'AIR RESERVE SEC','3','CREW','3',forecast,'PILOT APPROVAL REQUIRED',
      'RETURN TO FLIGHT','END CALL','ACCEPT REPAIR'])
    // Pin the independent frozen snapshots before reading either through the browser.
    if(release==='32f476521e561b17')assert.equal(sha(b),[
      'e92d90c77bf2680ce6bf94d00c333d4681a975dcf15026af85c3d23ce71a24c8',
      'b4d2c2d335059ea4a9af4a0c2c30fd3ad1b97c0753dc34afb6f67d91387a7313'][i])
    act(at,1144)
    assert.equal(at.aid_stage(),4)
    crew.update(0)
    return {runs,epoch,forecast,quota:!!i,seed:Buffer.from(b).toString('base64'),
      accepted:Buffer.from(snapshot(at)).toString('base64')}
  })
}

// Keep the real host, input, storage and worker. Control only its animation
// timestamps so no flight tick can slip in between Continue and Mayday.
function install(){
  const slot='sunwake.flight',seed=sessionStorage.getItem('finch')
  sessionStorage.removeItem('finch')
  localStorage.setItem(slot,seed)
  localStorage.setItem('sunwake.preferences.v1','4')
  const put=Storage.prototype.setItem
  Storage.prototype.setItem=function(key,value){
    if(key===slot && window.failWrites){
      window.refused=value
      throw new DOMException('Full','QuotaExceededError')
    }
    return put.call(this,key,value)
  }
  const instantiate=WebAssembly.instantiate.bind(WebAssembly)
  WebAssembly.instantiate=async(...args)=>{
    const result=await instantiate(...args)
    if(result.instance?.exports.aid_stage){
      window.flight=result.instance.exports
      const hash=await crypto.subtle.digest('SHA-256',args[0])
      window.gameSHA=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
    }
    return result
  }
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='draw'?(window.nextFrame=f,1):raf(f)
  window.paintAt=ms=>{
    const f=window.nextFrame
    window.nextFrame=null
    window.ink=[]
    f(1000+ms)
    return window.flight.scene.value
  }
  // HD can squeeze labels to fit a fixed advance. Capture the pixels that
  // actually changed with each fillText, including antialiasing and descenders.
  const fill=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(text,x,y,w){
    if(window.flight?.scene.value!==66 || this.canvas!==document.querySelector('#view canvas'))
      return fill.apply(this,arguments)
    const left=x-4,top=y-38,width=w+8
    const read=()=>new Uint32Array(this.getImageData(left,top,width,50).data.buffer)
    const before=read()
    fill.apply(this,arguments)
    const after=read(),dots=[]
    for(let i=0;i<after.length;i++)if(before[i]!==after[i])
      dots.push([left+i%width,top+Math.floor(i/width),after[i]])
    window.ink.push({text,dots})
  }
}

function inspect({runs,epoch,quota,seed,phone,classic}){
  const g=window.flight,canvas=document.querySelector('#view canvas')
  const ram=new Uint8Array(g.memory.buffer),mem=new DataView(ram.buffer)
  const check=(ok,name)=>{if(!ok)throw Error(name)}
  const within=(a,b)=>a.left>=b.left-.5 && a.top>=b.top-.5 && a.right<=b.right+.5 && a.bottom<=b.bottom+.5
  const screen={left:0,top:0,right:innerWidth,bottom:innerHeight}
  const boxes=[],buttons=[],labels=[],wraps=[]
  function add(name,r,group){
    check(r.width>0 && r.height>0 && within(r,screen),'outside '+name)
    for(const prev of group)check(r.right<=prev.left || prev.right<=r.left ||
      r.bottom<=prev.top || prev.bottom<=r.top,'overlap '+name+' / '+prev.name)
    group.push({name,left:r.left,top:r.top,right:r.right,bottom:r.bottom})
  }
  check(!navigator.onLine && g.volume()===0 && g.scene.value===66 && g.aid_stage()===3 &&
    Number(g.timeline_now())===epoch && g.life_fault()===2 && g.life_seconds()===3 &&
    g.funds()===1 && !!g.touchUI.value===phone && !!g.hd.value===!classic,'wrong paused state')
  check(localStorage.getItem('sunwake.flight')===seed &&
    btoa(String.fromCharCode(...ram.subarray(5440000,5440000+g.pack())))===seed,'quote changed flight')
  const banner=document.querySelector('#save-alert')
  check(banner.classList.contains('banner')===quota,'save notice priority')
  function textBox(el){
    const r=el.getBoundingClientRect()
    check(el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1,'clipped '+el.innerText)
    const range=document.createRange()
    range.selectNodeContents(el)
    const lines=[...range.getClientRects()].filter(r=>r.width && r.height)
    check(lines.length,'empty '+el.innerText)
    // Browser line boxes can share leading inside a single wrapped button.
    // Still reject intersections between controls and check the rendered gap
    // between wrapped rows in the composited screenshot below.
    let prior
    for(const line of lines){
      check(within(line,r),'text beyond '+el.innerText)
      if(prior && line.top<prior.bottom){
        check(line.top>prior.top && line.bottom>prior.bottom,'stacked text '+el.innerText)
        const split=(prior.bottom+line.top)/2
        wraps.push({left:Math.min(prior.left,line.left),right:Math.max(prior.right,line.right),split})
        prior.bottom=split
        add(el.innerText,new DOMRect(line.left,split,line.width,line.bottom-split),labels)
      }else add(el.innerText,line,labels)
      prior=labels.at(-1)
    }
  }
  if(quota){
    check(window.refused===seed && banner.getAttribute('role')==='alert' &&
      banner.textContent==='LOCAL SAVE FAILED. PAUSE AND EXPORT.','missing quota warning')
    add('save alert',banner.getBoundingClientRect(),boxes)
    textBox(banner)
  }
  const ids=[1140,1143,1144]
  function target(id,r,el){
    add('action '+id,r,boxes)
    if(phone)check(r.height>=44 && r.width>=44,'small target '+id)
    for(const dx of [5,r.width/2,r.width-5])for(const dy of [5,r.height/2,r.height-5]){
      const hit=document.elementFromPoint(r.left+dx,r.top+dy)
      check(hit===el||el.contains(hit),'obstructed '+id)
    }
    buttons.push({id,x:r.x,y:r.y,w:r.width,h:r.height})
  }
  let lit=0,classicFrame
  if(phone){
    const note=document.querySelector('#deck .brief')
    check(note.scrollHeight<=note.clientHeight+1 && note.scrollWidth<=note.clientWidth+1,'scrolling terms')
    const rows=[35,69,85,116,170,187,197,207]
    for(const y of rows){
      const el=note.querySelector('.line-'+y)
      const wanted=runs.filter(r=>r.y===y).map(r=>r.text.trim()).join(y<=69?' · ':' ').replace(/ +/g,' ')
      check(el?.textContent===wanted,'mismatched radio line '+y)
      const rect=el.getBoundingClientRect()
      check(within(rect,note.getBoundingClientRect()),'line hidden '+y)
      add(wanted,rect,boxes)
      textBox(el)
    }
    check(!!note.querySelector('.line-197.fault'),'unmarked leak')
    for(const [index,id] of ids.entries()){
      const b=document.querySelector('#deck button[data-action="'+id+'"]:enabled')
      check(b?.innerText.toUpperCase()===runs.at(index-3).text,'missing control '+id)
      target(id,b.getBoundingClientRect(),b)
      textBox(b)
      if(id===1144)check(b.matches(':focus-visible') && parseFloat(getComputedStyle(b).outlineWidth)>=2,
        'repair focus invisible')
    }
  }else{
    const w=canvas.width,h=canvas.height,box=canvas.getBoundingClientRect()
    check(w===(classic?640:1280) && h===w*9/16 && within(box,screen),'canvas size')
    if(classic)classicFrame={left:box.left,top:box.top,right:box.right,bottom:box.bottom,lines:[]}
    const px=new Uint32Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer)
    const display=(x,y,width,height)=>new DOMRect(box.x+x*box.width/w,box.y+y*box.height/h,
      width*box.width/w,height*box.height/h)
    check(g.actionFocus.value===2 && g.actionCount.value===3,'repair not selected')
    for(const [i,id] of ids.entries()){
      const p=10000+20*i,read=k=>mem.getUint32(p+k,true)
      const x=read(0),y=read(4),bw=read(8),bh=read(12),s=w/640
      for(const dx of [1,bw/2,bw-2])for(const dy of [1,bh/2,bh-2])
        check(g.action_at(x+dx,y+dy)===id,'incorrect desktop target '+id)
      target(id,display(x*s,y*s,bw*s,bh*s),canvas)
    }
    const controls=boxes.slice(-3)
    for(const [i,{text,x,y,scale,pitch,ink}] of runs.entries()){
      const dots=[]
      if(classic){
        for(const [j,ch] of [...text].entries()){
          if(ch===' ')continue
          const start=dots.length
          for(let row=0;row<7;row++)for(let col=0;col<5;col++){
            if(!(ram[8192+8*ch.charCodeAt(0)+row] & (16>>col)))continue
            for(let a=0;a<scale;a++)for(let b=0;b<scale;b++)
              dots.push([x+j*pitch+col*scale+a,y+row*scale+b,ink])
          }
          check(dots.length>start,'missing Classic glyph '+ch)
        }
      }else{
        check(window.ink[i]?.text===text,'HD run '+text)
        dots.push(...window.ink[i].dots)
      }
      check(dots.length,'blank '+text)
      let l=w,t=h,r=0,b=0
      for(const [x,y,color] of dots){
        check(px[y*w+x]===color,'overpainted '+text)
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
      }
      if(classic)classicFrame.lines.push({text,x,y,ink,pitch,dots})
      lit+=dots.length
      const area=display(l,t,r-l+1,b-t+1)
      if(i<runs.length-3)add(text,area,boxes)
      else check(within(area,controls.at(i-runs.length)),'obscured button '+text)
      add(text,area,labels)
    }
  }
  return {labels,buttons,lit,wraps,classicFrame}
}

// Use the composited viewport, including the native focus ring, the alert
// and any CSS resizing. Record local light/dark separation, not a WCAG or
// human legibility result. Keep the monochrome counterpart for inspection.
async function grayscale({png,labels,buttons,phone,wraps,classicFrame}){
  const blob=new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'})
  const bitmap=await createImageBitmap(blob)
  const c=document.createElement('canvas')
  c.width=bitmap.width
  c.height=bitmap.height
  if(c.width!==innerWidth || c.height!==innerHeight)throw Error('viewport scale')
  const ctx=c.getContext('2d')
  ctx.drawImage(bitmap,0,0)
  bitmap.close()
  const img=ctx.getImageData(0,0,c.width,c.height),px=img.data
  // A correct backing buffer can still lose a whole row of 5x7 strokes
  // on the way to the screen. Chrome snaps the two canvas edges separately.
  // Check each significant sample on each side of a source cell, so a lit
  // second row cannot stand in for the missing first row of an H.
  function screenInk({left,top,right,bottom,lines}){
    const x0=Math.round(left),y0=Math.round(top)
    const sx=(Math.round(right)-x0)/640,sy=(Math.round(bottom)-y0)/360
    const sample=(x,y)=>{
      if(x<0 || x>=c.width || y<0 || y>=c.height)throw Error('offscreen Classic stroke')
      const i=4*(y*c.width+x)
      return 54*px[i]+183*px[i+1]+19*px[i+2]
    }
    let cells=0,checks=0,missing=0
    const failures=[]
    for(const {text,x,y,ink,pitch,dots} of lines){
      const fg=54*(ink&255)+183*(ink>>8&255)+19*(ink>>16&255)
      const gaps=new Set()
      let first=0,broken=0
      for(const [u,v] of dots){
        if(v===y)first++
        const cx=x0+(u+.5)*sx,cy=y0+(v+.5)*sy
        let count=0,lost=false
        for(let j=Math.floor(cy-.5);j<=Math.ceil(cy-.5);j++){
          for(let i=Math.floor(cx-.5);i<=Math.ceil(cx-.5);i++){
            const weight=Math.max(0,1-Math.abs(i+.5-cx)/sx)*Math.max(0,1-Math.abs(j+.5-cy)/sy)
            // Even the least represented cell at 598×336 contributes
            // over 21% to its nearest pixel. Smaller fringe samples may
            // disappear in filtering. Signed sRGB distinguishes the dark
            // selected label from the light warnings on the same panel.
            if(weight<.2)continue
            const bg=sample(Math.floor(x0+(x-3)*sx),j)
            const signal=(sample(i,j)-bg)/(fg-bg)
            if(!Number.isFinite(signal) || signal<weight*.5)lost=true
            count++
          }
        }
        if(!count)throw Error('no sample for Classic cell '+text)
        if(lost){
          missing++
          if(v===y){
            broken++
            gaps.add(text[Math.floor((u-x)/pitch)])
          }
        }
        cells++
        checks+=count
      }
      if(broken)failures.push(text+' top row '+broken+'/'+first+' ['+[...gaps].join('')+']')
    }
    if(!cells || missing)throw Error('Classic screenshot lacks ink in '+missing+'/'+cells+
      ' projected cell footprints. '+failures.join(' / '))
    return checks
  }
  const checks=classicFrame?screenInk(classicFrame):0
  const toLinear=Array.from({length:256},(_,i)=>{
    const v=i/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  for(let i=0;i<px.length;i+=4){
    const y=.2126*toLinear[px[i]]+.7152*toLinear[px[i+1]]+.0722*toLinear[px[i+2]]
    px[i]=px[i+1]=px[i+2]=255*(y<=.0031308?12.92*y:1.055*y**(1/2.4)-.055)
  }
  const light=(x,y)=>toLinear[px[(Math.floor(y)*c.width+Math.floor(x))*4]]
  const contrast=(a,b)=>(a+.05)/(b+.05)
  const measures=labels.map(({name,left,right,top,bottom})=>{
    const values=[]
    for(let y=Math.floor(top);y<bottom;y++)for(let x=Math.floor(left);x<right;x++)values.push(light(x,y))
    values.sort((a,b)=>a-b)
    const span=contrast(values.at(-2),values[1])
    if(!(span>=3))throw Error('weak or missing grayscale ink '+name+' '+span)
    return span
  })
  for(const {left,right,split} of wraps){
    // Require a continuous dark row between the light letters, within
    // one physical pixel of the cut. Reject even a partial ink bridge.
    const clear=[-1,0,1].some(offset=>{
      for(let x=Math.floor(left);x<right;x++)if(light(x,split+offset)>.08)return false
      return true
    })
    if(!clear)throw Error('wrapped label has no visible gap')
  }
  // Native repair has a white inset ring over dark padding. In Classic
  // and HD the selected plate itself is brighter than either neighbour.
  const [back,end,accept]=buttons
  const mid=b=>light(b.x+b.w*.06,b.y+b.h/2)
  const focus=phone?Math.min(...[.25,.5,.75].flatMap(t=>
    [accept.x+2.5,accept.x+accept.w-2.5].map(x=>
      contrast(light(x,accept.y+t*accept.h),mid(accept))))):
    contrast(mid(accept),Math.max(mid(back),mid(end)))
  if(!(focus>=3))throw Error('repair focus lost in grayscale '+focus)
  ctx.putImageData(img,0,0)
  return {gray:c.toDataURL().split(',')[1],minimum:Math.min(...measures),focus,checks}
}

const cases=offers()
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']})
try{
  for(const [width,height] of [[640,360],[1280,720],[320,568],[568,320],[390,844],[844,390]]){
    const classic=width===640,phone=width!==1280 && !classic
    const location=new URL(url)
    if(classic)location.searchParams.set('display','classic')
    const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,deviceScaleFactor:1})
    page.setDefaultTimeout(8000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const button=id=>page.locator('#deck button[data-action="'+id+'"]')
    const paint=(ms=0)=>page.evaluate(ms=>window.paintAt(ms),ms)
    const enter=()=>phone?button(1).tap():page.keyboard.press('Enter')
    const out='build/finch-'+width+'x'+height+'-'
    try{
      await page.goto(location.href)
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.addInitScript(install)
      await page.context().setOffline(true)
      for(const data of cases){
        const {epoch,quota,seed,accepted,forecast}=data
        await page.evaluate(seed=>sessionStorage.setItem('finch',seed),seed)
        assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker())
        await page.waitForFunction(()=>!!window.nextFrame)
        assert.equal(await paint(),0)
        assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),release)
        assert.equal(await page.evaluate(()=>window.gameSHA),sha(bytes))
        assert.ok(await page.evaluate(s=>localStorage.getItem('sunwake.flight')===s,seed))
        await enter()
        assert.equal(await paint(),1)
        if(quota){
          await page.evaluate(()=>window.failWrites=true)
          await page.keyboard.press('Escape')
          assert.equal(await paint(),2)
          await enter()
          assert.equal(await paint(),1)
        }
        if(phone)await button(1139).tap()
        else await page.keyboard.press('y')
        assert.equal(await paint(),66)
        // The native panel requires an initial Tab before moving selection.
        for(let i=0;i<(phone?3:2);i++)await page.keyboard.press('Tab')
        assert.equal(await paint(90),66)
        const {labels,buttons,lit,wraps,classicFrame}=await page.evaluate(inspect,{...data,classic,phone})
        const image=await page.screenshot({path:out+epoch+'.png'})
        const {gray,minimum,focus,checks}=await page.evaluate(grayscale,{
          png:image.toString('base64'),labels,buttons,phone,wraps,classicFrame})
        writeFileSync(out+epoch+'-gray.png',gray,'base64')
        // The report itself and focus navigation left the original slot
        // untouched. Only a deliberate approval may write the new order.
        await page.evaluate(()=>window.failWrites=false)
        if(phone && !quota)await button(1144).tap()
        else await page.keyboard.press(phone?'Space':'Enter')
        assert.equal(await paint(90),1)
        assert.deepEqual(await page.evaluate(b=>[window.flight.aid_stage(),Number(window.flight.timeline_now()),
          window.flight.funds(),localStorage.getItem('sunwake.flight')===b],accepted),[4,epoch,1,true])
        console.log(width,height,epoch,forecast,quota?'quota':'normal',labels.length,'labels',wraps.length,'wraps',lit,'canvas dots',checks,'Classic screen samples',
          'minimum',minimum.toFixed(2),'focus',focus.toFixed(2),'targets',
          buttons.map(b=>b.id+' '+b.w.toFixed(1)+'x'+b.h.toFixed(1)).join(', '))
      }
      assert.deepEqual(errors,[])
    }catch(error){
      await page.screenshot({path:out+'failure.png'}).catch(()=>{})
      throw error
    }finally{await page.close()}
  }
  console.log('PASS',release,'muted Finch and hull leak, both 3 s warnings, Classic, HD and four touch viewports')
}finally{await browser.close()}
