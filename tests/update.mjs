// Test rollout against the built release on a private origin. Keep the
// candidate worker unchanged between failed installation and repair.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

import {inventory} from '../scripts/assets.mjs'
const previous=process.env.PRIOR_DIST, legacy=process.env.LEGACY_DIST
assert.ok(!previous||!legacy,'Choose a release or a pre-v26 fixture, not both')
const old=previous?inventory(previous):{}
const paths={'index.html':'index.html','sw.js':'sw.js',...inventory('dist')}
// v26+ archives may also contain compatibility copies. Only the active
// paths in their worker are eligible as old responses. Keep the legacy
// three-file v24 fixture separate. Equal bytes are valid during repair.
const different=[], matching=new Map()
if(previous||legacy){
  const resources=['game.wasm','host.js','index.html']
  // Use only the old worker's active deck. Older compatibility files may
  // coexist with it. The pre-v26 control has no standalone touch assets.
  if(previous)resources.push('touch.js','touch.css')
  for(const name of resources){
    const bytes=readFileSync((previous||legacy)+'/'+(old[name]||name))
    if(bytes.equals(readFileSync('dist/'+paths[name])) && name!=='index.html')matching.set(name,bytes)
    else different.push('previous-'+name)
  }
}
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
const route=new Map(Object.entries(paths).map(([name,path])=>[path,name]))
const worker=readFileSync('dist/sw.js','utf8')
const original=worker.match(/const release = prefix \+ '([0-9a-f]+)'/)[1]
let candidate=false, fault='', missed=false
const types = new Map([['license.txt','text/plain'],['index.html','text/html'],['sw.js','text/javascript'],
  ['host.js','text/javascript'],['touch.js','text/javascript'],['touch.css','text/css'],['title.png','image/png'],['portraits.png','image/png'],['game.wasm','application/wasm']])
const server = createServer((request,response) => {
  if (request.url === '/index.html') return response.writeHead(307,{Location:'/'}).end()
  const name = route.get(request.url.slice(1) || 'index.html')
  if (!types.has(name)) return response.writeHead(404).end()
  if ((fault==='503' && name === 'game.wasm') || (fault==='404' && name==='touch.js')) {
    missed = true
    return response.writeHead(Number(fault)).end()
  }
  response.writeHead(200,{'Content-Type':types.get(name),'Cache-Control':'no-store'})
  let data=readFileSync('dist/'+paths[name])
  if (candidate && name==='sw.js')data=worker.replaceAll(original,'repaired')
  if (candidate && name==='index.html') {
    // A provider-added script must not prevent a matching page from installing.
    data=data.toString().replace('</body>','<script>/* provider */</script></body>')
    if(fault!==name)data=data.replaceAll(original,'repaired')
  }
  if(fault==='previous-'+name){
    data=readFileSync((previous||legacy)+'/'+(old[name]||name))
    missed=true
  }
  if(candidate && !fault && matching.has(name)){
    data=matching.get(name)
    matching.delete(name)
    console.log('Reusing identical bytes from previous',name)
  }
  if (name===fault) {
    missed=true
    // A valid Wasm with a harmless empty custom section, or an older
    // same-size script. HTTP success and byte counts cannot detect both.
    if(name==='game.wasm')data=Buffer.concat([data,Buffer.from([0,1,0])])
    if(name==='host.js')data=data.toString().replace('const tick = 1000','const tick = 2000')
  }
  response.end(data)
})
try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const context = await browser.newContext()
  const page = await context.newPage()
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  await page.goto(url)
  await page.waitForSelector('#status',{state:'hidden',timeout:5000})
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  candidate=true
  fault='503'
  const updateWorker = () => page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const active = registration.active
    const update = new Promise((resolve,reject) => {
      const timeout = setTimeout(() => reject(Error('Worker did not settle')),10000)
      registration.onupdatefound = () => {
        const candidate = registration.installing
        candidate.onstatechange = () => {
          if (['redundant','installed'].includes(candidate.state)) {
            clearTimeout(timeout)
            resolve([candidate.state, registration.active === active])
          }
        }
      }
    })
    await registration.update()
    return update
  })
  const result = await updateWorker()
  assert.equal(missed,true)
  assert.deepEqual(result,['redundant',true])
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('#status',{state:'hidden',timeout:5000})
  // The host hides status before scheduling its first draw. A busy browser
  // can still have an empty action table when an immediate Enter arrives.
  const drawn = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  await drawn()
  await page.keyboard.press('Enter')
  await drawn()
  await page.keyboard.press("Enter")
  await page.waitForFunction(() => localStorage.getItem('sunwake.flight'),null,{timeout:5000})
  console.log('PASS missing Wasm invalidates new worker, previous game still starts offline')

  // Keep a second client controlled by the original worker. Installation
  // must not replace the game under either client while a tab is open.
  const second = await context.newPage()
  await second.goto(url)
  await second.waitForSelector('#status',{state:'hidden',timeout:5000})
  assert.ok(await second.evaluate(()=>!!navigator.serviceWorker.controller))
  const prefix='sunwake:'+url+':'
  assert.ok(await second.evaluate(key=>caches.has(key),prefix+original))
  await second.evaluate(()=>caches.open('unrelated').then(()=>true))
  await context.setOffline(false)
  const mixed=['404','game.wasm','host.js','index.html',...different]
  for(const name of mixed){
    fault=name
    missed=false
    assert.deepEqual(await updateWorker(),['redundant',true],name)
    assert.equal(missed,true)
    assert.ok(!await page.evaluate(key=>caches.has(key),prefix+'repaired'))
    assert.ok(await page.evaluate(key=>caches.has(key),prefix+original))
    await context.setOffline(true)
    await second.reload()
    await second.waitForSelector('#status',{state:'hidden',timeout:5000})
    assert.equal(await second.evaluate(()=>typeof document.querySelector('#fullscreen')?.onclick),'function')
    await context.setOffline(false)
    console.log('PASS refused',name==='404'?'missing dependency':'HTTP 200 from another release',name)
  }
  fault=''
  assert.deepEqual(await updateWorker(),['installed',true])
  assert.equal(matching.size,0,'repair must fetch matching prior responses')
  await page.close()
  assert.ok(await second.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting))
  assert.ok(await second.evaluate(key=>caches.has(key),prefix+original))
  const save=await second.evaluate(()=>localStorage.getItem('sunwake.flight'))
  assert.ok(save)
  // Close the last old client and open the repaired game offline.
  await second.close()
  await context.setOffline(true)
  const restored=await context.newPage()
  await restored.goto(url)
  await restored.waitForSelector('#status',{state:'hidden',timeout:5000})
  await restored.waitForFunction(async key=>{
    const names=await caches.keys()
    return names.length===2 && names.includes(key) && names.includes('unrelated')
  },prefix+'repaired',{timeout:6000})
  assert.equal(await restored.evaluate(()=>typeof document.querySelector('#fullscreen')?.onclick),'function')
  const after=await restored.evaluate(()=>localStorage.getItem('sunwake.flight'))
  assert.ok(after===save,'offline restart changed the archived flight')
  const files=await restored.evaluate(async key=>{
    const cache=await caches.open(key)
    return (await cache.keys()).map(req=>req.url).sort()
  },prefix+'repaired')
  assert.deepEqual(files,['',...Object.values(inventory('dist'))].map(x=>url+x).sort())
  console.log('PASS repair waits for both old tabs, preserves the save and unrelated cache, and boots offline')
} finally {
  await browser.close()
  server.close()
}
