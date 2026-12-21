// Run against the local, production-equivalent static build in a fresh profile.
import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/'
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('filechooser', () => {})
  const ready = async () => {
    await page.waitForSelector('#status', { state: 'hidden', timeout: 5000 })
    await page.waitForTimeout(200)
  }
  const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(160) }
  const click = async (x,y) => { await page.mouse.click(2*x,2*y+40); await page.waitForTimeout(160) }
  const snap = name => page.screenshot({path: 'build/' + name + '.png'})
  const saved = () => page.evaluate(() => Array.from(new Uint32Array(
    Uint8Array.from(atob(localStorage.getItem('sunwake.flight')), c => c.charCodeAt(0)).buffer)))
  await page.goto(url)
  await ready()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await snap('menu')
  await click(105,234)
  await snap('transit')
  await key('Escape')
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  await click(100,171)
  await snap("origins")
  await key("Enter")
  await snap('contract')
  await key('Enter')
  assert.equal((await saved())[13],5)
  await key('Enter')
  await click(285,339)
  await click(510,339)
  console.log('Launched offline')
  const until = async (word, expected, limit) => {
    const stop = Date.now() + limit
    while ((await saved())[word] !== expected) {
      if (Date.now() > stop) assert.fail('Deadline for save word ' + word)
      await page.waitForTimeout(150)
    }
  }
  await until(29,1,40000)
  await key('e')
  await key('Enter')
  await snap('signal')
  await key('Enter')
  await page.waitForTimeout(5500)
  await snap('crossing')
  await click(510,339)
  await until(11,2,55000)
  await snap('arrival')
  await key('Enter')
  await until(10,4,7000)
  await snap('complete')
  assert.deepEqual((await saved()).slice(13,16), [0,0,5])
  await page.reload()
  await ready()
  await key('Enter')
  await key('Escape')
  const [file] = await Promise.all([page.waitForEvent('download'),click(218,201)])
  const data = readFileSync(await file.path())
  assert.equal(data.readUInt32LE(40),4)
  const before = await saved()
  const upload = async buffer => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'),click(383,201)])
    await chooser.setFiles({ name:'flight.sav', mimeType:'application/octet-stream', buffer })
    await page.waitForTimeout(300)
  }
  await upload(data.subarray(0,100))
  assert.deepEqual(await saved(), before)
  await upload(data)
  assert.equal((await saved())[10],4)
  await page.setViewportSize({width: 844, height:390})
  await snap('mobile')
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('PASS', browser.version(),'offline flight, signal, delivery, reload, export, rejected truncation and reimport')
} finally {
  await browser.close()
}
