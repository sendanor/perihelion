// Run after a build, with the local game server running. The picture comes
// directly from Photo mode at totality. No saved game or network assets ship.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const {instance}=await WebAssembly.instantiate(readFileSync('build/game.wasm'))
const g=instance.exports
g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
for(let i=0;i<6000 && g.progress()<4930;i++)g.update(0)
assert.ok(Math.abs(g.progress()-4930)<5)
const save=Buffer.from(new Uint8Array(g.memory.buffer,5440000,g.pack())).toString('base64')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
  const page=await browser.newPage({viewport:{width:1200,height:630}})
  await page.addInitScript(data=>localStorage.setItem('sunwake.flight',data),save)
  await page.goto('http://127.0.0.1:4173/')
  await page.waitForSelector('#status',{state:'hidden'})
  await page.waitForTimeout(300)
  await page.keyboard.press('Enter')
  await page.keyboard.press('v')
  await page.waitForTimeout(450)
  // Compose a static title screen over the frozen in-game canvas.
  await page.evaluate(()=>{
    const title=document.createElement('h1')
    title.innerHTML='SUNWAKE <em>QUEST</em><small>Echoes of the Ring</small>'
    document.body.append(title)
  })
  await page.addStyleTag({content:`
    body {overflow:hidden; background:#020510;}
    #shell #view canvas {position:absolute;width:100vw;top:-6.25vw;left:0}
    h1 {z-index:5;position:absolute;inset:auto 0 0;margin:0;padding:12vw 0 3.8vw;
      font:italic 950 8.6vw/1 system-ui,sans-serif;letter-spacing:.045em;text-align:center;
      color:#fffbef;text-shadow:0 2px 12px #000;background:linear-gradient(transparent,#020510 50%)}
    em {color:#ffb05b}
    small {display:block;color:#ffbe72;text-transform:uppercase;font:700 2.2vw/1.7 system-ui,sans-serif;letter-spacing:.43em}
    @media (aspect-ratio:1/1) {
      #shell #view canvas {width:190vw;top:-11.875vw;left:0}
      h1 {padding:23vw 0 9vw;font-size:10vw}
      small {font-size:3.4vw}
    }
  `})
  await page.screenshot({path:'web/sunwake-eclipse.png'})
  await page.setViewportSize({width:800,height:800})
  await page.screenshot({path:'web/sunwake-square.png'})
} finally {await browser.close()}
