// VIEW05. Inspect the finished phone viewport, including the native menu
// and footer. Both launches use the same local game and its own save.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:4173/'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})

async function inspect({png,bare,saved}){
  const check=(ok,name)=>{if(!ok)throw Error(name)}
  const find=s=>document.querySelector(s)
  const deck=find('#deck'),brand=find('.brand'),shell=find('#shell')
  const portrait=innerHeight>innerWidth
  const art=getComputedStyle(portrait?deck:shell,'::before')
  let scale=parseFloat(art.height)/360
  let left=portrait?(innerWidth-640*scale)*.9:innerWidth-640*scale-parseFloat(art.right)
  let top=portrait?brand.getBoundingClientRect().bottom+parseFloat(art.marginTop):parseFloat(art.top)
  if(art.content==='none'){
    // Measure the v52 control too. Its last background layer is on the
    // shell itself, sized to 75% of its height or to cover the viewport.
    const bg=getComputedStyle(shell)
    const last=value=>value.split(',').at(-1).trim()
    const size=last(bg.backgroundSize)
    check(size==='cover' || /^auto [\d.]+%$/.test(size),'unexpected title size '+size)
    scale=size==='cover'?Math.max(innerWidth/640,innerHeight/360):parseFloat(size.slice(5))*innerHeight/36000
    left=(innerWidth-640*scale)*parseFloat(last(bg.backgroundPositionX))/100
    top=(innerHeight-360*scale)*parseFloat(last(bg.backgroundPositionY))/100
  }
  // Include both wing tips, the antenna, the nose and the engine rims.
  const ship=new DOMRect(left+325*scale,top+164*scale,261*scale,137*scale)
  check(ship.width>140 && ship.left>4 && ship.right<innerWidth-4 &&
    ship.top>4 && ship.bottom<innerHeight-4,'cropped ship '+JSON.stringify(ship))
  check(brand.textContent.includes('SUNWAKE QUEST') && find('#credits').textContent.includes('© 2026 Sendanor') &&
    find('#credits a[href="mailto:info@sendanor.fi"]'),'missing title or credits')
  check(!!find('#deck [data-action="1"]')===saved,'incorrect Continue state')
  for(const el of deck.querySelectorAll('.brand,.brief,button,#credits')){
    const r=el.getBoundingClientRect()
    if(!r.width)continue
    check(r.left>=0 && r.top>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5 &&
      el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1,'clipped '+el.innerText)
    check(r.right<=ship.left || r.left>=ship.right || r.bottom<=ship.top || r.top>=ship.bottom,
      'ship covered by '+el.innerText)
    if(el.matches('button'))check(r.width>=44 && r.height>=44 &&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'blocked '+el.innerText)
  }
  // CSS bounds alone cannot detect an opaque overlay. Sample the engine
  // cores and the warm bow cap at their coordinates in web/title.png.
  const canvas=document.createElement('canvas')
  canvas.width=innerWidth
  canvas.height=innerHeight
  const ctx=canvas.getContext('2d')
  async function pixels(data){
    const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}))
    ctx.drawImage(image,0,0)
    image.close()
    return ctx.getImageData(0,0,innerWidth,innerHeight).data
  }
  const background=await pixels(bare),screen=await pixels(png)
  function count(x,y,test){
    const pixels=ctx.getImageData(Math.round(left+x*scale)-3,Math.round(top+y*scale)-3,7,7).data
    let found=0
    for(let i=0;i<pixels.length;i+=4)if(test(pixels[i],pixels[i+1],pixels[i+2]))found++
    return found
  }
  const engine=(r,g,b)=>g>210 && b>215
  const samples=[count(364,277,engine),count(414,282,engine),count(579,186,(r,g,b)=>r>150 && r>b+38)]
  check(samples[0]>=20 && samples[1]>=20 && samples[2]>=3,'missing engine or bow '+samples)
  // Compare each visible character against the same composition without
  // text fill. Use the specified ink colour over the actual background at
  // each painted point, so antialiasing cannot lower the measured ratio.
  const channel=c=>c<=10?c/3294.6:((c/255+.055)/1.055)**2.4
  const light=(rgb,i=0)=>.05+.2126*channel(rgb[i])+.7152*channel(rgb[i+1])+.0722*channel(rgb[i+2])
  const range=new Range()
  let letters=0,weakest=Infinity,where
  for(const el of deck.querySelectorAll('.brand,.brief,button,#credits div')){
    if(!el.offsetWidth)continue
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    for(let node;node=walker.nextNode();){
      const style=getComputedStyle(node.parentElement)
      const ink=light(style.color.match(/\d+/g).map(Number))
      for(let i=0;i<node.length;i++){
        if(!node.data[i].trim())continue
        range.setStart(node,i)
        range.setEnd(node,i+1)
        const r=range.getBoundingClientRect()
        let visible=0
        for(let y=Math.round(r.top);y<r.bottom;y++)for(let x=Math.round(r.left);x<r.right;x++){
          const p=4*(y*innerWidth+x)
          if(Math.abs(screen[p+1]-background[p+1])<24)continue
          visible++
          const bg=light(background,p),ratio=Math.max(ink/bg,bg/ink)
          if(ratio<weakest){weakest=ratio;where=[el.innerText,node.data[i],x,y]}
        }
        check(visible,'missing '+node.data[i]+' in '+el.innerText)
        letters++
      }
    }
  }
  check(weakest>=4.5,'low contrast '+weakest+' at '+where)
  return {samples,letters,contrast:weakest.toFixed(2)}
}

try{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const tap=id=>page.locator('#deck button[data-action="'+id+'"]').tap()
  await page.goto(url)
  await page.locator('#shell[data-mode=home] #credits:visible').waitFor()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.context().setOffline(true)
  for(const saved of [false,true]){
    if(saved){
      await tap(2)
      await tap(50)
      await page.waitForFunction(()=>localStorage.getItem('sunwake.flight'))
      assert.ok((await page.reload()).fromServiceWorker())
    }
    await page.locator('#shell[data-mode=home] #credits:visible').waitFor()
    await page.locator('.brief').filter({hasText:/offline ready/i}).waitFor()
    for(const [width,height] of [[320,568],[568,320],[390,844],[844,390]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const name='title-'+width+'x'+height+(saved?'-continue':'-new')
      const path=process.env.TITLE_EVIDENCE && join(process.env.TITLE_EVIDENCE,name+'.png')
      const png=(await page.screenshot({path,scale:'css'})).toString('base64')
      const bare=(await page.screenshot({scale:'css',style:'#deck, #deck * {-webkit-text-fill-color:transparent!important}'})).toString('base64')
      console.log('PASS',name,await page.evaluate(inspect,{png,bare,saved}))
    }
  }
  await tap(1)
  await page.locator('#shell[data-mode=berth]').waitFor()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
