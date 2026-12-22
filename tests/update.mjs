// Simulate a failed release followed by a repair on a private origin, using the
// unmodified shipping game and changing only the candidate worker release ID.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
let broken = false, missed = false, repair = false
const types = new Map([['license.txt','text/plain'],['index.html','text/html'],['sw.js','text/javascript'],
  ['host.js','text/javascript'],['touch.js','text/javascript'],['touch.css','text/css'],['title.png','image/png'],['portraits.png','image/png'],['game.wasm','application/wasm']])
const server = createServer((request,response) => {
  if (request.url === '/index.html') return response.writeHead(307,{Location:'/'}).end()
  const name = request.url.slice(1) || 'index.html'
  if (!types.has(name)) return response.writeHead(404).end()
  if (broken && name === 'game.wasm') {
    missed = true
    return response.writeHead(503).end()
  }
  response.writeHead(200,{'Content-Type':types.get(name),'Cache-Control':'no-store'})
  response.end((broken || repair) && name === 'sw.js'
    ? readFileSync('web/sw.js','utf8').replace('__VERSION__',broken?'fault-test':'repaired')
    : readFileSync('dist/'+name))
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
  broken = true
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
  await page.keyboard.press('Enter')
  await page.waitForTimeout(150)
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
  const original=readFileSync('dist/sw.js','utf8').match(/const release = prefix \+ '([0-9a-f]+)'/)[1]
  assert.ok(await second.evaluate(key=>caches.has(key),prefix+original))
  await second.evaluate(()=>caches.open('unrelated').then(()=>true))
  broken=false
  repair=true
  await context.setOffline(false)
  assert.deepEqual(await updateWorker(),['installed',true])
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
  const after=await restored.evaluate(()=>localStorage.getItem('sunwake.flight'))
  assert.ok(after===save,'offline restart changed the archived flight')
  const files=await restored.evaluate(async key=>{
    const cache=await caches.open(key)
    return (await cache.keys()).map(req=>req.url).sort()
  },prefix+'repaired')
  assert.deepEqual(files,['','game.wasm','host.js','license.txt','portraits.png','title.png','touch.css','touch.js'].map(x=>url+x))
  console.log('PASS repair waits for both old tabs, preserves the save and unrelated cache, and boots offline')
} finally {
  await browser.close()
  server.close()
}
