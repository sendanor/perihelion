// Run air-departure.mjs --fixtures, then this test. Only dry tank
// controls alter a field. Wisp approaches use the live flight controls.
import {emptyTankSave} from './empty-tank.mjs'
import assert from 'node:assert/strict'
import {readFileSync as file,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {snapshot,continueSave,textRuns,actionIds} from './game-io.mjs'
const code=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
const save=()=>Buffer.from(snapshot(g))
const word=p=>view.getUint32(p,true)
const state=()=>[g.life_fault(),g.life_seconds(),word(44),word(48),g.dock_ready()]
const simulate=(n,mask=0)=>{while(n-->0)g.update(mask)}
let g,view
function restore(bytes=save()){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  view=new DataView(g.memory.buffer)
  assert.deepEqual(save(),bytes)
}
function frame(){
  const before=save()
  g.frame(0)
  assert.deepEqual(save(),before)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(...ids){
  for(const id of ids){
    frame()
    assert.ok(actionIds(g).includes(id),'Missing action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function checkpoint(label){
  const b=save()
  restore(b)
  if(process.argv.includes('--fixtures'))writeFileSync('build/drive-'+label+'.sav',b)
  console.log('STATE',label,createHash('sha256').update(b).digest('hex'))
}
function dry(){
  restore(emptyTankSave(g))
  assert.equal(word(100),0)
}
const checks=[]
function advise(label,expected,absent){
  const line=frame()
  checks.push([label,expected.test(line) && !absent.test(line),line])
}
function noDrive(){
  for(const id of [16,17,32,33])assert.ok(!actionIds(g).includes(id))
}

restore(file('build/air-port-3.sav'))
act(99,108,282,287,286,289)
simulate(240)
assert.equal(g.system_id(),3)
assert.deepEqual(state(),[2,60,1,0,0])
const flight=save()
dry()
advise('empty tank',/NO FUEL \/ PAUSE FOR TUG/,/RESTART|PRESS ENTER|W THRUST/)
restore(flight)
simulate(3599)
assert.deepEqual(state(),[2,1,1,0,0])
advise('leak',/HULL LEAK \/ WATCH AIR/,/W THRUST|PRESS ENTER/)
assert.ok(actionIds(g).includes(32))
simulate(1)
checkpoint('still')
assert.deepEqual(state(),[4,0,1,0,0])
advise('isolation',/DRIVE OFF \/ STEERING ONLY/,/W THRUST|F AUTOPILOT|PRESS ENTER/)
noDrive()
const fuel=word(100)
g.key(7)
simulate(10,4)
assert.equal(g.speed(),0)
assert.equal(word(100),fuel)
simulate(10,2)
assert.notEqual(word(96),0)

restore(flight)
g.key(7)
simulate(3599)
assert.equal(word(48),2)
simulate(1)
checkpoint('impact')
assert.deepEqual(state(),[4,0,1,0,0])
advise('impact',/IMPACT WISP AHEAD 10 . 0 S DRIVE OFF/,/BRAKE \/ TURN\+THRUST|TURN \+ THRUST|MATCH: BRAKE/)
assert.equal(g.alarm_time.value,100)
noDrive()
const risk=save()
g.key(2)
act(82,52)
assert.deepEqual(save(),risk)
if(g.scene.value===1)g.key(2)
act(82,83)
assert.deepEqual(state(),[2,60,1,0,0])
advise('release',/TUG RELEASED. HULL LEAK. CHECK AIR/,/PRESS F/)
const release=save()

for(const first of [2124,2125,2126]){
  restore(release)
  g.key(7)
  simulate(first)
  simulate(3600-first,8)
  const air=save()
  const speed=g.speed()
  assert.ok(Math.abs(speed-(first-2100)*.08)<1e-8)
  assert.equal(g.life_fault(),4)
  // Braking one tick later displays the same whole speed but exceeds
  // the actual capture limit. Find the boundary without a position edit.
  let t=0
  while(g.range()>12 && t<45000){g.update(0);t++}
  assert.ok(t>100 && t<45000)
  const ready=first===2124
  assert.equal(g.dock_ready(),Number(ready))
  checkpoint(ready?'ready':first===2125?'edge':'fast')
  const near=save()
  if(ready){
    advise('coasting ready',/READY. PRESS ENTER TO DOCK/,/TOO FAST|W THRUST/)
    dry()
    advise('dry ready',/READY. PRESS ENTER TO DOCK/,/PAUSE FOR TUG|RESTART/)
    g.key(1)
    assert.equal(word(44),2)
    restore(air)
    simulate(t-20)
    simulate(20,2)
    assert.ok(g.range()<=12 && g.speed()<2 && !g.dock_ready())
    checkpoint('angle')
    advise('bad heading',/ALIGN WITH PORT/,/PRESS ENTER|MARGIN READY/)
    const off=save()
    g.key(1)
    assert.deepEqual(save(),off)
    restore(near)
    act(15)
    assert.deepEqual(state().slice(0,3),[0,60,2])
    restore()
    g.key(1)
    act(293)
    simulate(240)
    checkpoint('home')
    assert.deepEqual([g.system_id(),g.year(),g.funds()],[0,3,5])
  }else{
    assert.ok(g.speed()>2)
    advise('overspeed '+first,/TOO FAST \/ LIMIT 2 M\/S/,/PRESS ENTER|MARGIN READY/)
    g.key(1)
    assert.deepEqual(save(),near)
  }
}
for(const [name,ok,line] of checks)if(!ok)console.error('FAIL',name,line)
assert.deepEqual(checks.filter(c=>!c[1]).map(c=>c[0]),[])
console.log('PASS',checks.length,'cockpit instructions, exact speed and angle, air isolation, single paid return')

// A leaking Pell flight can still track traffic when the last second
// expires. Keep the ability to match velocity until that exact tick.
restore(file('build/air-port-3.sav'))
act(99,108,280,289)
simulate(240+3599)
assert.equal(g.system_id(),1)
const finalBreath=save()
for(const lastTick of [0,1]){
  restore(finalBreath)
  simulate(lastTick)
  restore()
  assert.equal(!!g.drive_warning(),!!lastTick)
  assert.equal(g.life_seconds(),1-lastTick)
  act(1190)
  const chart=frame()
  assert.equal((chart.match(/TRACK ONLY/g)||[]).length,lastTick?6:7)
  assert.equal(chart.includes('M MATCH VELOCITY'),!lastTick)
  assert.equal(chart.includes('DRIVE OFF'),!!lastTick)
  act(1191)
  restore()
  assert.equal(g.lock_lane(),0)
  frame()
  assert.equal(actionIds(g).includes(17),!lastTick)
  const before=save()
  g.key(8)
  assert.equal(word(48),1-lastTick)
  if(lastTick)assert.deepEqual(save(),before)
}
console.log('PASS Pell lock, Match at the last breath, track only on suits')
