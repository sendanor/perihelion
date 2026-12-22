// Smoke-test the canonical public URL in a disposable, anonymous profile.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {verifyFiles} from './public-files.mjs'
import {inventory} from '../scripts/assets.mjs'
const paths=inventory('dist')
const expected=['/',...Object.values(paths).map(path=>'/'+path)].sort()
const { chromium } = createRequire(import.meta.url)('playwright')
const urlRoot = process.env.GAME_URL || 'https://sunwake.quest/'
await verifyFiles(urlRoot)
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  page.on('requestfailed', r=>{
    const url=new URL(r.url())
    if(url.origin===new URL(urlRoot).origin && expected.includes(url.pathname))
      errors.push(url.pathname+' '+r.failure()?.errorText)
  })
  page.on('console', c=>{
    if(c.type()==='error') console.error(c.location().url.split('?')[0],c.text().slice(0,200))
  })
  const ready = async () => {
    await page.waitForSelector('#status',{state:'hidden'})
    await page.waitForTimeout(300)
  }
  await page.goto(urlRoot)
  await ready()
  const id=readFileSync('dist/sw.js','utf8').match(/const release = prefix \+ '([0-9a-f]+)'/)[1]
  assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),id,'online HTML')
  // An install with mismatched files never resolves serviceWorker.ready.
  // Time out explicitly instead of leaving the rollout test waiting forever.
  await page.waitForFunction(async()=>{
    const registration=await navigator.serviceWorker.getRegistration()
    return registration?.active?.state==='activated'
  })
  const cached=await page.evaluate(async version=>{
    const prefix='sunwake:'+new URL('./',location.href).href+':'
    const releases=(await caches.keys()).filter(name=>name.startsWith(prefix))
    if(releases.length!==1 || releases[0]!==prefix+version)return []
    const cache=await caches.open(releases[0])
    return (await cache.keys()).map(request=>new URL(request.url).pathname).sort()
  },id)
  assert.deepEqual(cached,expected)
  const remote = await page.evaluate(async path => Array.from(new Uint8Array(await (await fetch('./'+path)).arrayBuffer())),paths['game.wasm'])
  const local=readFileSync('build/game.wasm')
  assert.ok(Buffer.from(remote).equals(local),'Live module differs from local build ('+remote.length+' vs '+local.length+' bytes)')
  for(const name of ['sw.js',...Object.values(paths).filter(name=>name!==paths['game.wasm'])]){
    const digest=await page.evaluate(async path=>{
      const response=await fetch('./'+path)
      const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer())
      return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
    },name)
    const {createHash}=await import('node:crypto')
    assert.equal(digest,createHash('sha256').update(readFileSync('dist/'+name)).digest('hex'),name)
  }
  await page.reload()
  await ready()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  await page.screenshot({path:'build/published-pilots.png'})
  await page.mouse.click(916,270)
  await page.waitForTimeout(400)
  for(const key of ['Enter','Enter','f']) {
    await page.keyboard.press(key)
    await page.waitForTimeout(350)
  }
  await page.screenshot({path:'build/published-flight.png'})
  const port = await page.evaluate(()=>atob(localStorage.getItem('sunwake.flight')).charCodeAt(44))
  assert.equal(port,1)
  await page.context().setOffline(true)
  assert.equal(await page.evaluate(async()=> (await fetch('./license.txt')).text()),readFileSync('LICENSE','utf8'))
  await page.reload()
  await ready()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  assert.equal(await page.locator('#shell').getAttribute('data-sunwake-release'),id,'offline HTML')
  assert.equal(await page.evaluate(()=>typeof document.querySelector('#fullscreen')?.onclick),'function')
  await page.screenshot({path:'build/published-return.png'})
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'anonymous Site, exact Wasm, worker, host and art, reload, pilot, launch, offline resume')
} finally { await browser.close() }
