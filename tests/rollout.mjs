// Real release transition. First run npm run release -- /path/to/previous/dist.
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {inventory,runtime} from '../scripts/assets.mjs'

const prior=process.argv[2]
assert.ok(prior,'Pass the previous release directory')
const previous=inventory(prior), current=inventory('dist')
for(const name of runtime){
  const path=previous[name]
  assert.ok(readFileSync('dist/'+path).equals(readFileSync(prior+'/'+path)),path)
}
const release=dir=>readFileSync(dir+'/index.html','utf8').match(/data-sunwake-release="([a-f0-9]+)"/)[1]
const oldID=release(prior),newID=release('dist')
assert.notEqual(oldID,newID)
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.txt':'text/plain','.wasm':'application/wasm','.png':'image/png'}
let root=prior, stale=false
const server=createServer((req,res)=>{
  const name=req.url.slice(1)||'index.html'
  const dir=stale&&name==='index.html'?prior:root
  const path=dir+'/'+name
  if(!/^[\w.-]+$/.test(name)||!mime[extname(name)]||!existsSync(path))return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':mime[extname(name)],'Cache-Control':'no-store'})
  res.end(readFileSync(path))
})
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port+'/'
  const context=await browser.newContext()
  context.setDefaultTimeout(15000)
  const open=async(ctx,id)=>{
    const page=await ctx.newPage()
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden',timeout:12000})
    assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),id)
    assert.equal(await page.evaluate(()=>typeof document.querySelector('#fullscreen')?.onclick),'function')
    return page
  }
  const fresh=async(id,names)=>{
    const ctx=await browser.newContext({serviceWorkers:'block'})
    const requested=[]
    ctx.on('response',r=>requested.push([r.url().slice(url.length),r.status()]))
    const page=await open(ctx,id)
    for(const name of runtime)assert.ok(requested.some(([path,status])=>path===names[name]&&status===200),name)
    assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),false)
    await ctx.close()
    console.log('PASS page with no worker',id)
  }
  const first=await open(context,oldID)
  await first.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await first.reload()
  await first.waitForSelector('#status',{state:'hidden'})
  const second=await open(context,oldID)
  assert.ok(await second.evaluate(()=>!!navigator.serviceWorker.controller))
  for(const key of ['Enter','Enter','Enter']){
    await second.keyboard.press(key)
    await second.waitForTimeout(330)
  }
  const saved=page=>page.evaluate(()=>localStorage.getItem('sunwake.flight'))
  await second.waitForFunction(()=>localStorage.getItem('sunwake.flight')!==null)
  const slot=await saved(second)
  assert.equal(Buffer.from(slot,'base64').readUInt32LE(52),5)
  root='dist'
  stale=true
  await fresh(oldID,previous)
  stale=false
  await fresh(newID,current)
  await first.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
  await first.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
  await second.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
  await first.close()
  assert.ok(await second.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting))
  // Simulation time advances at the berth and hiding the tab writes the final
  // save. Compare the exact bytes committed after the last tab closes.
  assert.equal(Buffer.from(await saved(second),'base64').readUInt32LE(52),5)
  await second.close()
  const origin=(await context.storageState()).origins.find(o=>o.origin===new URL(url).origin)
  const final=origin.localStorage.find(entry=>entry.name==='sunwake.flight').value
  assert.equal(Buffer.from(final,'base64').readUInt32LE(52),5)
  await context.setOffline(true)
  const restored=await open(context,newID)
  assert.ok(await saved(restored)===final,'offline launch changed the last save')
  await restored.keyboard.press('Enter')
  await restored.waitForTimeout(350)
  assert.equal(Buffer.from(await saved(restored),'base64').readUInt32LE(52),5)
  const cache=await restored.evaluate(async()=>{
    const names=await caches.keys()
    return [names,(await (await caches.open(names[0])).keys()).map(req=>req.url).sort()]
  })
  assert.deepEqual(cache,[['sunwake:'+url+':'+newID],['',...Object.values(current)].map(name=>url+name).sort()])
  console.log('PASS',oldID,'to',newID,'two tabs, exact saved delivery, offline resume, active files only')
}finally{
  await browser.close()
  server.close()
}
