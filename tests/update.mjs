// Simulate a broken deployment on its own ephemeral origin, using the
// unmodified shipping game and changing only the candidate worker release ID.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
let broken = false, missed = false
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
  response.end(broken && name === 'sw.js'
    ? readFileSync('web/sw.js','utf8').replace('__VERSION__','fault-test')
    : readFileSync('dist/'+name))
})
try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForSelector('#status',{state:'hidden',timeout:5000})
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  broken = true
  const result = await page.evaluate(async () => {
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
} finally {
  await browser.close()
  server.close()
}
