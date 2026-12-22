// Smoke-test the canonical public URL in a disposable, anonymous profile.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(15000)
  page.on('pageerror', e=>console.error(e.message))
  page.on('console', c=>{ if(c.type()==='error') console.error(c.text().slice(0,200)) })
  const ready = async () => {
    await page.waitForSelector('#status',{state:'hidden'})
    await page.waitForTimeout(300)
  }
  await page.goto('https://sunwake.jheusala.chatgpt.site/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  const remote = await page.evaluate(async () => Array.from(new Uint8Array(await (await fetch('./game.wasm')).arrayBuffer())))
  assert.ok(Buffer.from(remote).equals(readFileSync('dist/game.wasm')),'Live module differs from local build')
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
  await page.reload()
  await ready()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  await page.screenshot({path:'build/published-return.png'})
  console.log('PASS',browser.version(),'anonymous Site, exact Wasm, reload, pilot, launch, offline resume')
} finally { await browser.close() }
