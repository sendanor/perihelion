// Exercise player actions via the shipping WATT interface in both runtimes.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const binary = Array.from(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
async function journey({binary,origin,mode,close}, capture = null) {
  const wasm = new WebAssembly.Module(new Uint8Array(binary))
  const fresh = () => new WebAssembly.Instance(wasm).exports
  let g = fresh()
  const word = n => new DataView(g.memory.buffer).getUint32(n,true)
  const check = (v,label) => {
    if(!v) throw Error(label + ' scene=' + g.scene.value + ' tick=' + word(0) + ' port=' + word(44))
  }
  const screen = (scene,name) => {
    g.frame(1060)
    check(g.scene.value===scene,name)
    if(capture) capture(g,name)
  }
  const input = k => { g.frame(1060); g.key(k) }
  const enter = (index = 0) => {
    for(let i=0;i<index;i++) input(4)
    input(1)
  }
  const tick = n => {for(let i=0;i<n;i++) g.update(0)}
  const data = () => new Uint8Array(g.memory.buffer,1024,g.snapshot()).slice()
  const reload = () => {
    const saved = data()
    g = fresh()
    new Uint8Array(g.memory.buffer,1024,saved.length).set(saved)
    check(g.resume(saved.length)===1,'restore')
    g.boot(1)
    enter()
    check(data().every((v,i)=>v===saved[i]),'restore bytes')
    check(word(2604)===origin,'origin')
  }
  const fly = (dest,cb) => {
    check(word(44)%2,'launcher')
    input(7)
    tick(2150)
    if(cb) cb()
    for(let i=0;i<10000 && word(44)%2;i++) tick(1)
    check(word(44)===dest,'assisted approach')
  }
  g.boot(0)
  enter()
  screen(9,'pilots')
  enter(origin)
  enter()
  enter()
  fly(2,()=>screen(1,'shadow'))
  enter()
  tick(180)
  check(word(40)===4 && word(60)===5,'delivery')
  screen(1,'settled')
  enter()
  screen(10,'routes')
  if(!mode) {
    const berth = data()
    enter(1) // Select freight to Haven.
    screen(10,'freight confirmation')
    check(g.actionCount.value===2 && g.actionFocus.value===0 &&
      word(10016)===64 && word(10036)===84,'cancel first, undock second')
    const preview = data()
    check(preview.length===berth.length && preview.every((v,i)=>v===berth[i]),'freight selection changed the berthed ship')
    enter(1) // Explicitly undock.
    fly(0)
    enter()
    enter()
    screen(13,'courier')
    check(word(2648)===1 && word(2608)===0,'courier')
  } else {
    enter() // Select Echo.
    g.frame(1060);check(g.scene.value===10 && word(10036)===84,'Echo undock offered')
    enter(1) // Explicit departure.
    fly(0,()=>screen(1,'echo'))
    enter()
    screen(10,'silent')
    enter()
    screen(12,'radio')
    enter()
    check(word(2608)===0,'weak signal accepted')
    for(let i=0;i<17;i++) g.key(6)
    screen(12,'tuned')
    enter()
    screen(10,'log')
    check(word(2608)===1,'past record')
    if(close) {
      enter(1)
      reload()
      enter()
      check(word(2612)===1,'two spares')
    }
    enter()
    screen(10,'response')
    check(word(2608)===2,'current agency')
    enter()
    screen(10,'contact')
    check(word(2608)===3 && word(2668)===0,'independent observation')
    enter()
    screen(10,'scheduler')
    enter(mode-1)
    fly(2,()=>{
      screen(1,'survey')
      if(mode===3) input(11)
      reload()
    })
    check(word(2620)===3 && word(2632)===word(2628)+120,'dated measurement')
    enter()
    screen(10,'laboratory')
    enter(origin)
    check(word(2636)===origin+1,'lab')
    screen(10,'passage')
    enter()
    tick(208)
    screen(11,'jump')
    reload()
    tick(214)
    check(word(2640)===12 && word(2600)===2,'jump')
    enter()
    screen(10,'lyra')
    enter() // Select Meridian.
    g.frame(1060);check(g.scene.value===10 && word(10036)===84,'Meridian undock offered')
    enter(1)
    fly(2,()=>{
      screen(1,'meridian')
      if(mode===1) {
        input(11)
        screen(12,'ocean')
        for(let i=0;i<22;i++) g.key(6)
        enter()
        check(word(2656)===1,'survey in flight')
      }
    })
    enter()
    if(mode!==1) {
      enter()
      for(let i=0;i<(mode===2?8:22);i++) g.key(6)
      enter()
    }
    screen(10,'data')
    enter(close?0:1)
    screen(13,'ending')
    check(word(2648)===(close?3:2) && word(2668)===Number(close),'report choice')
    enter()
    tick(420)
    screen(1,'home')
    check(word(2640)===24 && word(2600)===0,'return')
    reload()
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',data()))
  const outcome = {origin,mode,ending:word(2648),tick:word(0),exposure:word(2628),creditsSpent:word(2636)*4+(mode?2:0),
    hash:Array.from(digest,v=>v.toString(16).padStart(2,'0')).join('')}
  // Compare the unchanged legacy endpoint above, then continue that exact
  // career in the shipping v6 format. The remote endings first return home.
  const port=word(44), fuel=word(100), freight=word(2664)
  const runs=word(2700),paid=word(2704),credits=g.funds()
  const unchanged=()=>word(2700)===runs && word(2704)===paid && g.funds()===credits
  check(port===(mode?2:0),'home berth')
  if(!mode)enter() // Return to Berth from the courier ending
  input(23)
  check(g.scene.value===1 && g.course_idle()===1 && word(44)===port+1,'unassigned departure after ending')
  const packed=new Uint8Array(g.memory.buffer,5440000,g.pack()).slice()
  g=fresh()
  new Uint8Array(g.memory.buffer,5440000,packed.length).set(packed)
  check(g.unpack(packed.length)===1,'cold free flight after ending')
  g.boot(1)
  enter()
  check(g.course_idle()===1 && word(48)===0 && g.speed()===0,'restored free flight')
  check(word(2648)===outcome.ending && word(2604)===origin && word(0)===outcome.tick,'retained ending')
  check(word(100)===fuel && unchanged() && word(2664)===freight,'no new freight')
  input(22)
  input(22)
  check(g.course_port()===(port?1:3),'select original berth')
  check(g.berth_status()===0,'free launch did not book a berth')
  input(24)
  screen(64,'station call')
  const actions=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
  check(actions.includes(1126),'berth request available')
  enter(actions.indexOf(1126))
  check(g.scene.value===1 && g.berth_status()===1,'await clearance')
  tick(90)
  check(g.berth_status()===2 && word(44)===port+1,'clearance before capture')
  input(7)
  for(let i=0;i<1200 && (word(44)&1);i++)tick(1)
  check(word(44)===port && word(2648)===outcome.ending && unchanged(),'return without reward')
  return outcome
}
const cases = [[0,0,false],[1,1,true],[0,2,false],[1,3,false]].map(([origin,mode,close])=>({binary,origin,mode,close}))
const reports = []
function saveSight(g,name){
  if(!['shadow','echo','meridian'].includes(name))return
  const size=g.pack()
  writeFileSync('build/'+name+'-flight.sav',new Uint8Array(g.memory.buffer,5440000,size))
}
for(const scenario of cases) reports.push(await journey(scenario,
  process.argv.includes('--vistas') && scenario.mode===1 ? saveSight : null))
const fixture = JSON.parse(readFileSync(new URL('fixtures/silent-orbit-03.json',import.meta.url)))
assert.deepEqual(reports,fixture.expected,'campaign transaction or save hash changed')
console.log('PASS campaign schema',fixture.schema,'Lark version',fixture.lark,reports.length,'journeys')
assert.notEqual(reports[1].exposure,reports[2].exposure)
if(process.argv.includes('--browser')) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    const page = await browser.newPage()
    await page.route('https://sunwake.test/',r=>r.fulfill({contentType:'text/html',body:'<title>Campaign replay</title>'}))
    await page.goto('https://sunwake.test/')
    for(const [i,s] of cases.entries()) assert.deepEqual(await page.evaluate(journey,s),reports[i])
    console.log('PASS Chrome matches Node for all campaign outcomes')
  } finally { await browser.close() }
}
