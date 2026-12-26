// Inputs from landing.mjs --fixtures and camp.mjs --fixtures.
// The control chooses the same wait on the beacon page before opening
// the pin. PIN_CONTROL may point to a build without the new control.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const compile=path=>new WebAssembly.Module(readFileSync(path))
const module=compile(process.env.GAME_WASM||'build/game.wasm')
const control=process.env.PIN_CONTROL?compile(process.env.PIN_CONTROL):module
const save=name=>Uint8Array.from(readFileSync('build/'+name+'.sav'))
const names=['CLEAR','MIST','SNOW','RAIN','LIGHTNING','DUST']
let g
function load(bytes,code=module,mobile=false){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  g.touchUI.value=Number(mobile)
  assert.deepEqual(snapshot(g),bytes)
}
function draw(){
  g.frame(100)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(id){
  draw()
  assert(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
function chart(){
  g.key(19)
  act(101)
  act(930)
}
function select(site){
  act(1200)
  if(site==='free'){
    for(let i=0;i<4;i++)g.key(27)
    g.pointer(90,170,1)
    g.pointer(90,170,2)
  }else act(site==='A'?1206:1207)
}
function finish(reload){
  const marks=reload?[90,12900,18800,22140]:[]
  if(reload)for(let i=0;i<3;i++)g.key(10)
  let fast=false
  for(let i=0;i<30000&&stage(g)===1;i++){
    const t=tick(g)
    g.update(0)
    if(tick(g)>t+1)fast=true
    if(tick(g)>=marks[0]){
      marks.shift()
      load(snapshot(g),module,true)
      if(tick(g)<18000)for(let j=0;j<3;j++)g.key(10)
    }
  }
  assert.equal(stage(g),3)
  assert.equal(marks.length,0)
  if(reload)assert(fast)
  return snapshot(g)
}

for(const site of ['A','B','free']){
  const start=save(site==='free'?'land-berth':'camp-port')
  for(let slot=0;slot<4;slot++){
    load(start,control)
    chart()
    for(let i=0;i<slot;i++)act(1182)
    select(site)
    act(1201)
    const launched=snapshot(g)
    const end=finish(false)

    load(start,module,slot%2)
    chart()
    const before=snapshot(g),now=g.wx_time()
    select(site)
    const epoch=g.site_epoch.value
    // Also cross +30 -> now. An old press cannot depart on the next quote.
    for(let i=0;i<(slot||4);i++){
      assert.match(draw(),new RegExp('DELAY '+i*10+' MIN T'))
      if(slot%2)act(1182)
      else g.key(10)
      assert.equal(actionIds(g).length,0,'wait invalidates the displayed actions')
      g.touch_action(48,1201)
      assert.equal(g.scene.value,48)
      assert.deepEqual(snapshot(g),before)
    }
    const report=draw()
    assert.match(report,new RegExp('DELAY '+slot*10+' MIN T'))
    assert.equal(g.wx_minutes(),slot*10)
    assert.equal(g.wx_time(),(now+slot*36000)%144000)
    assert.equal(draw(),report)
    g.site_touch(48,1201,epoch)
    assert.equal(g.scene.value,48)
    assert.deepEqual(snapshot(g),before)
    const [,coast,descent,kind,wind,dv]=report.match(/COAST SEC (\d+) DESCENT SEC (\d+) AT CONTACT (\w+) (\d+) M\/S DV (\d+)/)
    act(1201)
    assert.equal(g.wx_minutes(),0)
    assert.deepEqual(snapshot(g),launched)
    assert.deepEqual(finish(true),end)
    assert.equal(tick(g),site==='B'?22145:22158)
    assert.equal(g.wx_time(),(now+slot*36000+tick(g))%144000)
    assert.equal(Number(coast)+Number(descent),Math.ceil(tick(g)/60))
    assert.equal(kind,names[g.wx_kind()])
    assert.equal(Number(wind),Math.round(g.wx_ground()))
    assert.equal(Number(dv),Math.ceil(800-flight(g)[12]))
    assert.equal(g.tower_strikes(),0)
    if(site!=='free')assert.match(draw(),new RegExp('AT SITE '+site))
    console.log('PASS',site,slot*10,'min',kind,wind,'m/s',dv,'DV',tick(g))
  }
}

load(save('camp-port'))
chart()
const start=snapshot(g)
act(1182)
select('A')
assert.match(draw(),/DELAY 10 MIN T/)
act(1182)
act(1182)
assert.match(draw(),/AT CONTACT SNOW 21 M\/S/)
act(1207)
assert.match(draw(),/PAD B.*AT CONTACT SNOW 21 M\/S.*DELAY 30 MIN T/)
act(1204)
assert.match(draw(),/DEPART \+30 MIN T/)
act(1200)
g.key(10)
assert.match(draw(),/DELAY 0 MIN T/)
assert.deepEqual(snapshot(g),start)
act(1204)
act(940)
assert.equal(g.wx_minutes(),0)

load(save('land-reentry'))
act(937)
act(930)
act(1200)
const orbit=snapshot(g),held=draw()
assert.equal(stage(g),4)
assert(!actionIds(g).includes(1182))
g.key(10)
g.touch_action(48,1182)
assert.equal(draw(),held)
assert.deepEqual(snapshot(g),orbit)
console.log('PASS inherited delay, divert, cancel, no clock jump from orbit')

// A previously valid forecast must disappear at this district boundary.
// Cycling time there never qualifies this particular automatic descent.
load(save('land-berth'))
chart()
act(1200)
draw()
g.pointer(110,170,1)
g.pointer(96,169,0)
g.pointer(96,169,2)
draw()
const boundary=snapshot(g)
g.pointer(118,197,1)
g.pointer(118,197,2)
for(let n=0;n<4;n++){
  const report=draw()
  assert.match(report,/BORDER/)
  assert(!report.includes('AT CONTACT'))
  assert(!actionIds(g).includes(1201))
  assert.equal(g.wx_minutes(),n*10)
  g.touch_action(48,1201)
  assert.deepEqual(snapshot(g),boundary)
  act(1182)
}
console.log('PASS border rejection across all departure slots')
