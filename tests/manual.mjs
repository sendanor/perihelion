// Steer by reading the actual cockpit glyphs. No memory access or game hooks.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const glyphs = { '0000000':' ' }
for (const [,addr,data] of readFileSync('src/pixels.watt','utf8').matchAll(/\(data \(i32.const (\d+)\) "((?:\\[0-9a-f]{2}){7})"\)/g)) {
  const shape = data.slice(1).split('\\').map(x => parseInt(x,16).toString(32)).join('')
  glyphs[shape] = String.fromCharCode((Number(addr)-8192)/8)
}
const url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/?display=classic'
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
async function cockpit(compact) {
  const viewport = compact ? {width:844,height:390} : {width:1280,height:800}
  const page = await browser.newPage({viewport, hasTouch:compact})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const snap = label => page.screenshot({path:'build/manual-' + (compact ? 'touch-' : '') + label + '.png'})
  // Sixth column of a 5 × 7 glyph gives the local background. This also
  // works on selected controls, where the colors are inverted.
  const readFields = ({fields,glyphs,expected}) => {
    const canvas = document.querySelector('canvas').getContext('2d')
    const decoded = fields.map(([x,y,n])=>{
      const pixels = canvas.getImageData(x,y,n*6,7).data
      let result = ''
      for (let i=0; i<n; i++) {
        let shape = ''
        for (let row=0; row<7; row++) {
          let bits = 0
          for (let col=0; col<5; col++) {
            const offset = 4*((row*n+i)*6+col)
            bits = bits*2 + Number(pixels[offset+1] !== pixels[offset+1+(5-col)*4])
          }
          shape += bits.toString(32)
        }
        result += glyphs[shape] ?? '?'
      }
      return result.trim()
    })
    return expected ? decoded.join('')===expected : decoded
  }
  const read = fields => page.evaluate(readFields,{fields,glyphs})
  // The title uses a seven-pixel pitch. Settings rows are centered at six.
  const painted = (expected,y) => {
    const fields = y===263 ? [...expected].map((_,i)=>[80+i*7,y,1])
      : [[320-3*expected.length,y,expected.length]]
    return page.waitForFunction(readFields,{fields,glyphs,expected},{timeout:6000})
  }
  const hud = async () => {
    const [range,speed,heading,cargo,mode,roll,status] = await read([
      [118,23,5],[194,23,4],[362,23,3],[410,23,1],[24,280,14],[141,249,3],[14,23,9]
    ])
    return {range:+range,speed:+speed,heading:+heading,cargo:+cargo,mode,roll:+roll,status}
  }
  const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(220) }
  const canvas = page.locator('canvas')
  const point = async (x,y) => {
    const b = await canvas.boundingBox()
    assert.ok(b.x >= -1 && b.y >= -1 && b.x+b.width <= viewport.width+1 && b.y+b.height <= viewport.height+1)
    return [b.x+x*b.width/640,b.y+y*b.height/360]
  }
  const click = async (x,y,label,row) => {
    const p = await point(x,y)
    if (compact) await page.touchscreen.tap(...p)
    else await page.mouse.click(...p)
    if (label) await painted(label,row)
    else await page.waitForTimeout(200)
  }
  const until = async (test,limit=35000) => {
    const start = Date.now()
    for (;;) {
      const current = await hud()
      if (test(current)) return current
      if (Date.now()-start > limit) assert.fail('Unexpected HUD ' + JSON.stringify(current))
      await page.waitForTimeout(55)
    }
  }
  const hold = async (k,test,limit) => {
    await page.keyboard.down(k)
    const result = await until(test,limit)
    await page.keyboard.up(k)
    return result
  }

  try {
    await page.goto(url)
    await page.waitForSelector('#status',{state:'hidden',timeout:6000})
    await painted('SETTINGS',263)
    await click(105,266,'AUDIO / MEDIUM',118)
    await click(275,120,'AUDIO / HIGH',118)
    await click(275,120,'AUDIO / OFF',118)
    await click(280,148,'AMBIENT MOTION / OFF',146)
    await snap('settings')
    // Verify both controls show OFF. Button labels are centered at x=320.
    await page.mouse.move(1,1)
    await page.waitForTimeout(120)
    const labels = await read([[287,118,11],[260,146,20]])
    assert.deepEqual(labels,['AUDIO / OFF','AMBIENT MOTION / OFF'])
    await page.keyboard.press('Escape')
    await painted('SETTINGS',263)
    await click(105,171)
    await key('Enter')
    await key('Enter')
    await key('Enter')
    const start = await hud()
    console.log('Launch',start)
    assert.equal(start.mode,'MANUAL')
    assert.equal(start.cargo,5)
    assert.equal(start.range,5600)

    // NOTE(FL06S): Compare speed and spin at five metres, then explicit securing and cold restore against coasting to the backstop.
    // Detail. On a separate Kestrel approach disengage at 100 m and coast with and without Dock at 5 m.
    // Check early warning, one impact at the tunnel end, persistent damage and a clean near miss.
    if (!compact) {
      await key('r')
      await page.waitForTimeout(200)
      const tapped = await hud()
      assert.ok(tapped.roll > 0 && tapped.roll <= 8,'A quick roll tap must move without losing docking alignment')
      await key('t')
      const cruise = await hold('w',h=>h.speed>=130,35000)
      assert.equal(cruise.mode,'MANUAL')
      console.log('Burn',cruise)
      await snap('cruise')
      await key('Tab')
      assert.deepEqual(await read([[157,172,16]]),['TRACK POSITION M'])
      await snap('map')
      await key('Tab')
      // Begin braking about 150 metres before the nominal stopping point.
      const coast = await until(h=>h.range <= h.speed*h.speed/10+150)
      assert.equal(coast.mode,'MANUAL')
      assert.ok(coast.range < cruise.range && Math.abs(coast.speed-cruise.speed) < 3)
      console.log('Coast',coast)
      await hold('s',h=>h.speed <= 25,45000)
      await key('c')
      const approach = await until(h=>h.range <= 112)
      console.log('Approach',approach)
      assert.equal(approach.mode,'MANUAL')
      await hold('s',h=>h.speed <= 7)
      await until(h=>h.range <= 11,30000)
      await hold('s',h=>h.speed === 0)
      await page.waitForTimeout(200)
      await snap('capture')
      const capture = await hud()
      console.log('Capture',capture)
      assert.equal(capture.mode,'MANUAL')
      assert.ok(capture.range <= 11 && capture.speed < 2)
      await key('Enter')
      assert.equal((await hud()).status,'DOCKED')
      await snap('docked')
    } else {
      await click(288,339)
      assert.equal((await hud()).mode,'AUTOPILOT')
      await click(461,339)
      assert.equal((await hud()).mode,'MANUAL')
      await click(288,339)
      await page.mouse.move(...await point(201,165))
      await page.mouse.down()
      await page.mouse.move(...await point(298,150))
      await page.waitForTimeout(500)
      await page.mouse.up()
      await page.waitForTimeout(300)
      const offCourse = await hud()
      assert.equal(offCourse.mode,'MANUAL')
      assert.ok(offCourse.heading > 5)
      await snap('off-course')
      await click(492,18)
      assert.deepEqual(await read([[157,172,16]]),['TRACK POSITION M'])
      await click(282,281)
      await click(288,339)
      await click(510,339)
      await until(h=>h.mode==='AUTOPILOT' && h.heading===0 && h.speed>=10)
      await snap('recovered')
      await until(h=>h.range <= 3390,40000)
      await click(510,339)
      await until(h=>h.status==='DOCKED',65000)
      await snap('assisted-dock')
    }
    assert.deepEqual(errors,[])
    console.log('PASS', compact ? 'landscape touch, abort and assisted recovery' : 'manual flight and docking', browser.version())
  } catch (error) {
    await snap(compact?'compact-failure':'failure')
    throw error
  } finally { await page.close() }
}
try {
  if (!process.argv.includes('--touch-only')) await cockpit(false)
  if (!process.argv.includes('--manual-only')) await cockpit(true)
} finally { await browser.close() }
