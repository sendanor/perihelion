// Real berth, all departure windows, both climates on the same planet.
// A second flight crosses the weather front with time compression and reloads.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(module).exports
const fixture=(name,g)=>{if(process.argv.includes('--fixtures'))writeFileSync('build/weather-'+name+'.sav',snapshot(g))}
let g=fresh()
g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
for(let i=0;i<7500 && new DataView(g.memory.buffer).getUint32(44,true)!==2;i++)g.update(0)
g.key(1)
for(let i=0;i<180;i++)g.update(0)
const berth=snapshot(g)
fixture('berth',g)
function load(bytes){
  g=fresh()
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
}
function act(id){
  g.frame(100)
  assert.ok(actionIds(g).includes(id),'Missing '+id+' among '+actionIds(g))
  g.touch_action(g.scene.value,id)
}
const pixels=()=>Buffer.from(new Uint8Array(g.memory.buffer,65536+40*640*4,640*236*4))
function stable(){
  const time=g.wx_time(),save=snapshot(g)
  g.frame(12)
  const frame=pixels()
  g.frame(123456)
  assert.ok(frame.equals(pixels()),'weather uses simulation time')
  assert.equal(g.wx_time(),time)
  assert.deepEqual(snapshot(g),save)
}
// An HD photo writes the whole film buffer. A later flight plan must
// still have its immutable weather captions in the very same instance.
load(berth)
const beforePhoto=snapshot(g)
g.key(20)
g.frame(100)
assert.equal(g.film_width.value,1280)
g.key(2)
assert.deepEqual(snapshot(g),beforePhoto)
g.key(19)
for(const id of [101,930,995,1182,1182])act(id)
g.frame(100)
assert.match(textRuns(g).join(' '),/AT PAD LIGHTNING 19 M\/S/)

function plan(east,slot){
  load(berth)
  g.key(19)
  act(101)
  act(930)
  act(994+east)
  const start=snapshot(g)
  for(let i=0;i<slot;i++)act(1182)
  assert.equal(g.wx_minutes(),slot*10)
  assert.equal(g.wx_time(),4551+36000*slot)
  g.frame(0)
  const report=textRuns(g).join(' ').replace(/\s+/g,' ')
  const [,dv,duration,heat]=report.match(/(\d+) DV GUIDED APPROACH \/ (\d+) S \/ PEAK HEAT (\d+)/)
  const [,weather,speed]=report.match(/AT PAD (\w+) (\d+) M\/S/)
  assert.equal(weather,slot===2?(east?'LIGHTNING':'SNOW'):'CLEAR')
  assert.deepEqual(snapshot(g),start)
  if(slot===2){
    const same=pixels()
    for(let i=0;i<4;i++){g.key(10);g.frame(0)}
    assert.ok(same.equals(pixels()))
    assert.deepEqual(snapshot(g),start)
  }
  act(931+east)
  assert.equal(g.wx_minutes(),0)
  assert.equal(g.wx_time(),4551+36000*slot)
  return [dv,duration,heat,speed].map(Number)
}
for(const east of [0,1])for(const slot of [0,1,2,3]){
  const expected=plan(east,slot)
  const name=east?'cape':'coast'
  let peak=0
  while(stage(g)===1 && tick(g)<5000){
    g.update(0)
    peak=Math.max(peak,flight(g)[13])
    if(slot===2 && [1600,2850,3200].includes(tick(g))){
      stable()
      fixture(name+'-'+tick(g),g)
      if(tick(g)===3200){
        const copy=fresh(),bytes=snapshot(g)
        continueSave(copy,bytes)
        copy.touchUI.value=1
        copy.frame(0)
        const x=copy.padX.value
        assert(x>0)
        // Briefly collapsed, then cropped by the helm. Never change the bearing.
        for(const [lo,hi] of [[320,320],x>=320?[100,300]:[340,540]]){
          copy.pad_left.value=lo
          copy.pad_right.value=hi
          copy.frame(0)
          assert.equal(copy.padX.value,x)
          assert.deepEqual(snapshot(copy),bytes)
        }
      }
    }
  }
  assert.equal(stage(g),3)
  assert.equal(g.tower_strikes(),0)
  assert.equal(g.wx_kind(),slot===2?(east?4:2):0)
  assert.deepEqual([Math.ceil(800-flight(g)[12]),Math.round(tick(g)/60),Math.round(peak),Math.round(g.wx_ground())],expected)
  const end=snapshot(g)
  if(slot!==2)continue
  console.log('PASS',name,'DV, seconds, peak heat, m/s',expected)
  plan(east,slot)
  g.touchUI.value=1
  let stop=0
  while(stage(g)===1 && tick(g)<5000){
    const t=tick(g)
    if(t===0||t===90){g.key(10);g.key(10)}
    const danger=g.wx_kind()===4 && Math.hypot(...flight(g).slice(0,3))<11200
    if(danger&&!stop){stop=t;g.key(10)}
    g.update(0)
    if(danger)assert.equal(tick(g),t+1)
    if([90,2102,3000].some(at=>t<at&&tick(g)>=at)){
      load(snapshot(g))
      g.touchUI.value=1
      if(t>=90){g.key(10);g.key(10)}
    }
  }
  assert.equal(!!stop,!!east)
  assert.deepEqual(snapshot(g),end)
  g.touchUI.value=0
  stable()
  const touch=g.wx_time()
  act(970)
  stable()
  const atRover=snapshot(g)
  act(971)
  assert.equal(g.wx_time(),touch)
  assert.equal(g.wx_kind(),east?4:2)
  assert.equal(stage(g),3)
  load(atRover)
  // Place the thunderstorm exactly at the peak of its optical envelope.
  while((g.wx_time()&511)!==128)g.update(0)
  const atPeak=snapshot(g)
  g.frame(0)
  const animated=pixels()
  // Choose reduced motion through the title menu. The storm still
  // affects the instruments, but optical activity and flashes cease.
  g=fresh()
  assert.equal(importSave(g,atPeak),1)
  g.boot(1)
  g.hd.value=1
  for(const id of [4,12,6,1])act(id)
  const still=snapshot(g)
  g.frame(0)
  const lens=pixels()
  assert.equal(g.wx_kind(),east?4:2)
  assert.ok(textRuns(g).includes(east?'LIGHTNING':'SNOW'))
  assert.ok(!lens.equals(animated),'reduced motion removes animated weather')
  assert.deepEqual(still,atPeak)
  stable()
  for(let i=0;i<32;i++)g.update(0)
  g.frame(2000)
  const reduced=snapshot(g)
  load(still)
  for(let i=0;i<32;i++)g.update(0)
  assert.deepEqual(snapshot(g),reduced)
  load(end)
  act(970)
  assert.equal(g.wx_time(),touch)
  for(let i=0;i<650;i++){
    g.update(0)
    if((g.wx_time()&511)===128){
      stable()
      fixture(name+'-rover',g)
      load(snapshot(g))
      stable()
    }
  }
  assert.equal(g.wx_time(),touch+650)
  load(end)
  act(970)
  g.key(7)
  for(let i=1;i<=28000;i++){
    const position=new Float32Array(g.memory.buffer,7102436,2)
    g.update(0)
    const t=touch+i
    const x=Math.fround((east?1500:56)+position[0])
    const y=Math.fround((east?-1200:56)+position[1])
    const z=Math.sqrt(1e8-x*x-y*y)
    const d=Math.abs(t-(81000-1.5*(x-y)+0.6*(10000-z)))
    const level=Math.floor(Math.min(1000,Math.max(320,680+0.15*(x-y)))*Math.max(0,1-d/24000))
    const speed=level/1000*(24-10*((t%240-120)/120)**2)
    assert.equal(g.wx_time(),t)
    assert.equal(g.wx_intensity(),level,'rover at '+[x,y,t])
    assert.equal(g.wx_kind(),!level?0:level<250?1:!east?2:level>=780?4:3)
    assert.ok(Math.abs(g.wx_ground()-speed*Math.hypot(x,z)/10000)<1e-10)
    assert.ok(Math.abs(g.wx_wind()-speed*z/10000)<1e-10)
    if(i===1353||t===96177){
      if(east&&i===1353)assert.equal(level,779)
      const now=snapshot(g)
      stable()
      load(now)
      assert.equal(g.wx_intensity(),level)
      stable()
    }
  }
}
plan(1,2)
act(939)
const paused=snapshot(g)
for(let i=0;i<500;i++)g.update(0)
assert.deepEqual(snapshot(g),paused)
assert.equal(g.wx_time(),76551)
console.log('PASS weather clock through park, rover, pause, gusts, real-time safety, cold and accelerated flights')
