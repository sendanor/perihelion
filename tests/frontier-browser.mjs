// Run node tests/charter.mjs --fixture first to create the unextended save.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {excursionOffset} from './save-envelope.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const wait=ms=>page.waitForTimeout(ms)
const key=async k=>{await page.keyboard.press(k);await wait(180)}
const tap=async (x,y)=>{await page.touchscreen.tap(x*2,y*2);await wait(220)}
const button=id=>page.locator('#deck [data-action="'+id+'"]')
const act=async(...ids)=>{
  for(const id of ids){await button(id).tap();await wait(250)}
}
const ready=()=>page.waitForSelector('#status',{state:'hidden',timeout:8500})
const snap=label=>page.screenshot({path:'build/hd-'+label+'.png'})
const read=async()=>Buffer.from(await page.evaluate(()=>localStorage.getItem('sunwake.flight')),'base64')
// This career has a variable-length flight log followed by the charter.
// The crystal belongs to Coast's actual site record in the excursion.
const charter=bytes=>412+36*bytes.readUInt32LE(128)
function ledger(bytes){
  const at=charter(bytes)
  // Charter year, selected site and ore held.
  return [4,64,88].map(offset=>bytes.readUInt32LE(at+offset))
}
function rover(bytes){
  const at=excursionOffset(bytes)
  // Lander stage, Coast crystal status and net charter credits.
  return [bytes.readUInt32LE(at+2304+120),bytes[at+2560+362],bytes.readInt32LE(charter(bytes)+8)]
}
try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/')
  await ready()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await snap('menu')
  await page.context().setOffline(true)
  await page.reload()
  await ready()
  await tap(105,276)
  const [dialog]=await Promise.all([page.waitForEvent('filechooser',{timeout:3500}),tap(285,204)])
  await dialog.setFiles(resolve('build/berth.sav'))
  await wait(550)
  await snap('mill')
  assert.equal((await read())[28],3)
  await key('b')
  await snap('charter')
  assert.equal((await read())[28],4)
  await key('Enter')
  // Arrow keys turn the globe. Select Coast explicitly, open the track and mine.
  await page.setViewportSize({width:844,height:390})
  await act(111)
  assert.deepEqual(ledger(await read()),[0,1,0],'Coast selected before mining')
  await act(114,115)
  await snap('sites')
  const mined=await read()
  assert.deepEqual(ledger(mined),[0,1,12])
  const balance=mined.readInt32LE(charter(mined)+8)
  await act(930,931)
  await page.locator('.landing-time').tap()
  await button(970).waitFor({timeout:150000})
  await snap('parked')
  await act(970,972)
  const wheel=label=>button(971).filter({hasText:label}).waitFor({timeout:90000})
  await wheel(/sample/i)
  await snap('rover')
  await act(971,939)
  const carried=await read()
  assert.deepEqual(rover(carried),[7,1,balance])
  await page.reload()
  await ready()
  assert.deepEqual(await read(),carried)
  await act(1,972)
  await wheel(/unload/i)
  await act(971)
  await wheel(/board/i)
  assert.deepEqual(rover(await read()),[7,2,balance+1])
  await wait(400) // A repeat tap on Unload must not board the ship.
  await act(971,936)
  await button(1181).waitFor({timeout:150000})
  await act(1181)
  assert.deepEqual(rover(await read()),[0,2,balance+1])
  await act(100,106)
  await snap('shipyard')
  await act(100,102)
  await snap('research')
  await act(100,104,211)
  await snap('wait')
  await act(216)
  await snap('district')
  await act(100,103)
  await snap('routes')
  await act(180)
  const dispatched=await read()
  assert.deepEqual(ledger(dispatched),[2,1,12])
  assert.equal(dispatched.readUInt32LE(charter(dispatched)+384),1)
  await act(100)
  await button(101).waitFor()
  await wait(400) // Back to the charter and Back to ship are distinct presses.
  await act(100,15)
  const berth=await read()
  assert.equal(berth.readUInt32LE(44),2,'docked at Kestrel')
  await act(53)
  await button(64).waitFor()
  await button(84).waitFor()
  assert.deepEqual(await read(),berth,'preview leaves the docked career unchanged')
  await wait(400) // A repeat tap on the preview must not confirm departure.
  await act(84)
  assert.equal((await read()).readUInt32LE(44),3,'Haven-bound freight flight')
  await page.setViewportSize({width:1280,height:720})
  await key('f')
  await wait(1100)
  await snap('cruise')
  await page.setViewportSize({width:844,height:390})
  await snap('phone')
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'offline charter, Coast landing, crystal reload, return flight, shipyard, shipping and freight')
}catch(error){
  console.error((await page.locator('#deck').innerText()).slice(0,480))
  await snap('failure')
  throw error
}finally{await browser.close()}
