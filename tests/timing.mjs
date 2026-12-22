// Local 30-second diagnostic. This is separate from the Pi mission benchmark.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage({ viewport: { width:1280, height:720 } })
  await page.setContent('<canvas width="640" height="360" style="width: 100%"></canvas>')
  const report = await page.evaluate(async data => {
    const { instance } = await WebAssembly.instantiate(new Uint8Array(data))
    const g = instance.exports
    const draw = document.querySelector('canvas').getContext('2d', { alpha:false })
    const pixels = new ImageData(new Uint8ClampedArray(g.memory.buffer,65536,921600),640,360)
    let peak = g.memory.buffer.byteLength
    const raf = () => new Promise(resolve => requestAnimationFrame(resolve))
    async function run(duration) {
      g.init(0)
      g.command(1)
      g.command(1)
      const start = await raf()
      const intervals = []
      let previous = start, steps = 0
      while (previous - start < duration) {
        const now = await raf()
        intervals.push(now - previous)
        previous = now
        const target = Math.min(duration * 60 / 1000, Math.floor((now - start) * 60 / 1000))
        while (steps < target) g.update(steps++ < 900 ? 0 : 4)
        g.frame(now)
        draw.putImageData(pixels, 0, 0)
        peak = Math.max(peak, g.memory.buffer.byteLength)
      }
      intervals.sort((a,b) => a-b)
      return { intervals: intervals.length, p95: intervals[Math.ceil(intervals.length*.95)-1],
        max: intervals.at(-1), peak, steps, speed:g.speed() }
    }
    g.boot(0)
    g.frame(0)
    g.key(1)
    g.frame(0)
    g.key(1)
    await run(10000)
    const flight = await run(30000)
    const jump = []
    for (let t=1;t<=420;t++) {
      const start = performance.now()
      g.jump(t)
      draw.putImageData(pixels,0,0)
      jump.push(performance.now()-start)
    }
    jump.sort((a,b)=>a-b)
    return {...flight,jumpDrawP95:jump[Math.ceil(jump.length*.95)-1]}
  }, Array.from(readFileSync('build/game.wasm')))
  console.log({ browser:browser.version(), ...report })
} finally { await browser.close() }
