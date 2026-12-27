import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { actionIds, importSave, textRuns } from './game-io.mjs'

const module = new WebAssembly.Module(readFileSync('build/game.wasm'))
assert.deepEqual(WebAssembly.Module.imports(module), [])
const fresh = () => new WebAssembly.Instance(module).exports
const game = fresh()
const { frame, key, pointer, update, memory } = game
const bytes = new Uint8Array(memory.buffer)
const words = new Uint32Array(memory.buffer)
const pixel = (x, y) => words[16384 + 640*y + x]
const scene = expected => {
  const snapshot = bytes.slice(0, 1024)
  frame(1000)
  assert.equal(game.scene.value, expected)
  assert.deepEqual(bytes.slice(0, 1024), snapshot, 'Rendering mutated the world')
}
function click(x, y) {
  pointer(x,y,1)
  pointer(x,y,2)
}
game.boot(0)
scene(0)
assert.equal(pixel(50,170), 0xff398bff)
click(100,230)
scene(5)
const corona = bytes.slice(65536, 987136)
for(let i=0;i<60;i++)update(2|16)
scene(5)
assert.notDeepEqual(bytes.slice(65536,987136),corona)
for(let i=0;i<60;i++)update(1|32)
scene(5)
assert.deepEqual(bytes.slice(65536,987136),corona)
pointer(400,200,1)
pointer(420,215,0)
pointer(420,215,2)
scene(5)
assert.ok(!bytes.slice(65536,987136).every((v,i) => v === corona[i]))
key(2)
scene(0)
key(1)
scene(9)
key(1)
scene(1)
assert.equal(pixel(37,328), 0xff795033, 'Station control border is visible')
key(1)
key(1)
scene(1)
assert.equal(words[11], 1)
const coast = fresh()
coast.boot(0)
coast.command(1)
coast.command(1)
pointer(90,340,1)
for (let i=0; i<120; i++) {
  update(0)
  coast.step(0)
}
pointer(90,340,2)
scene(1)
coast.frame(1000)
assert.equal(game.speed().toFixed(2), '10.00')
const attempt=snapshotOfFlight()
key(1)
scene(1)
assert.equal(words[11],1,'too far to dock')
assert.deepEqual(snapshotOfFlight(),attempt)
function snapshotOfFlight(){return bytes.slice(0,1024)}
assert.equal(coast.speed(), 0)
assert.notEqual(pixel(16,47), new Uint32Array(coast.memory.buffer)[16384+47*640+16], 'Thrust lights up the canopy')
key(12)
scene(8)
key(12)
scene(1)
click(290,340)
scene(1)
assert.equal(pixel(255,331), 0xff398bff, 'Autopilot control painted above the footer')
game.suspend()
scene(2)
const tick = words[0]
for(let i=0; i<120; i++) update(4)
assert.equal(words[0], tick)
key(2)
scene(1)
for(let i=0; i<2000; i++) update(0)
assert.equal(words[29],1)
key(11)
scene(7)
click(200,195)
scene(7)
assert.equal(words[29],3)
key(1)
scene(1)
for(let i=0; i<3000; i++) update(0)
assert.equal(words[11],2)
scene(1)
click(210,230)
assert.equal(words[10],3)
for(let i=0; i<180; i++) update(0)
scene(1)
assert.equal(words[10],4)
assert.equal(game.request(),1)
assert.equal(game.request(),0)
assert.equal(game.sound(),2)
assert.equal(game.sound(),0)
assert.equal(memory.buffer.byteLength, 149 * 65536)
console.log('PASS menu, eclipse, controls, burn lamps, pause, signal, docking and restart')

// A yaw reversal moves the sun to the opposite seal. The return angle
// and eclipse must reconstruct the same material independently of history.
const seat = fresh()
seat.init(1)
seat.command(1)
seat.command(1)
seat.scene.value = 1
const view = new DataView(seat.memory.buffer)
const red = (x,y) => view.getUint8(65536+4*(640*y+x))
function rim(yaw,x) {
  view.setInt32(96,yaw,true)
  view.setFloat64(64,x,true)
  seat.frame(1000)
  return [red(6,111),red(633,111)]
}
const bright = rim(0,0)
assert.ok(bright[0]>bright[1])
assert.deepEqual(rim(180,0),[bright[1],bright[0]])
assert.ok(rim(0,2800)[0] < bright[0])
assert.deepEqual(rim(0,0),bright)
assert.ok(red(52,311)>red(52,313) && red(52,313)>red(52,317))
console.log('PASS cockpit rim response to yaw, eclipse and gauge highlights')

// Preserve a settled Kestrel save across the title, export and failed import.
// Generate it here so this suite runs independently of the patrol fixtures.
const file=5440000
const snapshot=g=>new Uint8Array(g.memory.buffer,file,g.pack()).slice()
const flight=snapshot(game)

// Back from the Observatory may checkpoint a loaded career. An empty or
// rejected slot must never receive the initialized world from the title.
const rejected=-1, empty=0, loaded=1
for (const state of [rejected,empty,loaded]) {
  const title=fresh()
  title.hd.value=1
  title.touchUI.value=1
  if(state===rejected)assert.equal(importSave(title,flight.subarray(0,-1)),0)
  if(state===loaded)assert.equal(importSave(title,flight),1)
  title.boot(state)
  const checkTitle=()=>{
    title.frame(0)
    assert.equal(title.scene.value,0)
    assert.equal(actionIds(title).includes(1),state===loaded,'Continue on boot '+state)
    assert.equal(textRuns(title).some(t=>t.includes('OLD/INVALID SAVE')),state===rejected,'Save warning on boot '+state)
  }
  checkTitle()
  title.touch_action(0,5)
  title.frame(0)
  assert.equal(title.scene.value,5)
  assert.equal(title.request(),0,'Opening the Observatory must not write a save')
  title.touch_action(5,7)
  checkTitle()
  assert.equal(title.request(),state===loaded?1:0,'Observatory Back checkpoint on boot '+state)
  if(state===loaded)assert.deepEqual(snapshot(title),flight)
}

// A suspended title can learn of a different flight during the input
// itself. Only a Continue that was already visible can handle that input.
for(const resume of [false,true])for(const input of ['key','tap']){
  const title=fresh()
  const load=()=>{
    new Uint8Array(title.memory.buffer,file,flight.length).set(flight)
    assert.equal(title.unpack(flight.length),1)
    title.boot(1)
  }
  if(resume)load()
  else title.boot(0)
  title.frame(100)
  load()
  if(input==='key')title.key(1)
  else title.site_touch(0,1,title.site_epoch.value)
  assert.equal(title.scene.value,resume?1:0,'refreshed title '+input+' Continue visible='+resume)
  assert.deepEqual(snapshot(title),flight)
}
for (const touch of [0,1]) {
  const pilot=fresh()
  new Uint8Array(pilot.memory.buffer,file,flight.length).set(flight)
  assert.equal(pilot.unpack(flight.length),1)
  pilot.boot(1)
  pilot.touchUI.value=touch
  const screen=s=>{
    assert.equal(pilot.scene.value,s)
    for(const now of [10,11]){
      pilot.frame(now)
      assert.deepEqual(snapshot(pilot),flight,'menu changed save in scene '+s)
    }
  }
  const action=(id,s)=>{
    pilot.touch_action(pilot.scene.value,id)
    screen(s)
  }
  pilot.storage(0)
  screen(0)
  pilot.storage(1)
  screen(0)
  action(3,3)
  pilot.key(2)
  screen(0)
  pilot.key(3)
  pilot.key(4)
  screen(0)
  action(3,3)
  action(6,0)
  action(2,6)
  action(8,6)
  assert.equal(pilot.request(),2)
  assert.equal(pilot.request(),0)
  action(6,0)
  action(4,4)
  action(9,4)
  assert.equal(pilot.request(),3)
  assert.equal(pilot.request(),0)
  pilot.imported(0)
  screen(4)
  pilot.warp.value=8
  pilot.imported(1)
  screen(1)
  assert.equal(pilot.warp.value,1)
  pilot.key(13)
  screen(3)
  pilot.key(2)
  screen(1)

  // Exporting a copy cannot clear a failed local write. Only a
  // successful checkpoint may remove the warning from the cockpit.
  pilot.hd.value=1
  const checkpoint=ok=>{
    pilot.suspend()
    screen(2)
    assert.equal(pilot.request(),1)
    pilot.storage(ok)
  }
  const pauseAlert=/LOCAL SAVE FAILED[.] USE EXPORT SAVE[.]/
  const notice=page=>{
    const p=pilot.save_notice(pilot.storageError.value,page)
    if(!p)return ''
    const b=new Uint8Array(pilot.memory.buffer)
    return new TextDecoder().decode(b.subarray(p,b.indexOf(0,p)))
  }
  checkpoint(0)
  screen(2)
  assert.match(notice(2),pauseAlert)
  assert.equal(notice(0),'SAVE FAILED. CONTINUE TO EXPORT.')
  for(const s of [1,51,63])assert.equal(notice(s),'LOCAL SAVE FAILED. PAUSE AND EXPORT.')
  assert.match(textRuns(pilot).join(' '),pauseAlert)
  action(8,2)
  assert.match(textRuns(pilot).join(' '),pauseAlert)
  assert.equal(pilot.request(),2)
  assert.equal(pilot.request(),0)
  action(1,1)
  assert.match(textRuns(pilot).join(' '),/SAVE FAILED.*PAUSE AND EXPORT/)
  if(!touch){
    // The HD compositor draws its glyphs over this region. A bright wing
    // behind any part of the text must not erase the warning.
    const rgba=new Uint32Array(pilot.memory.buffer,65536,640*360)
    for(let y=48;y<=56;y++)for(let x=140;x<356;x++)
      assert.equal(rgba[y*640+x],0xff190c06,'exposed backdrop under save warning')
  }
  checkpoint(1)
  screen(2)
  for(const s of [1,2,51,63])assert.equal(notice(s),'')
  assert.doesNotMatch(textRuns(pilot).join(' '),/SAVE FAILED/)
  action(1,1)
  assert.doesNotMatch(textRuns(pilot).join(' '),/SAVE FAILED/)

  // Another tab can change the stored flight at the same tick. The pilot
  // still owns the live bytes and must be able to export before reloading.
  checkpoint(2)
  screen(2)
  assert.match(textRuns(pilot).join(' '),/SAVE CHANGED[.] EXPORT BEFORE RELOAD[.]/)
  assert.equal(notice(0),'SAVE CHANGED. CONTINUE TO EXPORT.')
  for(const s of [1,51,63])assert.equal(notice(s),'SAVE CHANGED. PAUSE TO EXPORT.')
  action(8,2)
  assert.equal(pilot.request(),2)
  assert.equal(pilot.storageError.value,2)
  action(1,1)
  assert.match(textRuns(pilot).join(' '),/SAVE CHANGED.*PAUSE TO EXPORT/)
  checkpoint(1)
  screen(2)
  assert.equal(notice(2),'')
}
console.log('PASS saved flight, warning, help, cancelled restart, export and both import outcomes')

// Component input probes. No mission record should change while dragging
// a receiver that has not been committed.
const radio=fresh()
radio.init(1)
radio.frontier_init()
radio.scene.value=12
const spectrum=()=>{
  radio.frame(10)
  return Buffer.from(new Uint8Array(radio.memory.buffer,65536,640*360*4))
}
const initial=spectrum()
const beforeTune=snapshot(radio)
radio.pointer(89,74,1)
assert.ok(initial.equals(spectrum()))
radio.pointer(537,221,0)
const high=spectrum()
assert.ok(!initial.equals(high))
radio.pointer(89,222,0)
radio.pointer(89,74,2)
assert.ok(high.equals(spectrum()))
assert.deepEqual(snapshot(radio),beforeTune)
const rover=fresh()
rover.boot(0)
for(const k of [1,1,1,1,7]){rover.frame(0);rover.key(k)}
for(let i=0;i<7500;i++)rover.update(0)
rover.key(1)
for(let i=0;i<180;i++)rover.update(0)
rover.key(19)
for(const id of [101,111,114,930]){
  rover.frame(0)
  rover.touch_action(rover.scene.value,id)
}
assert.equal(rover.scene.value,48)
assert.equal(new DataView(rover.memory.buffer).getUint32(7102424,true),0)
console.log('PASS receiver drag limits and real rover landing chart')
