// WX01. Start with real parked saves from waypoint.mjs --fixtures and
// wisp.mjs --fixtures, then observe identical weather phases on both bodies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage} from './lander-state.mjs'

const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const cycle=144000
const fresh=bytes=>{
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
  return g
}
const cases=[['patch-middle',0],['patch-south',0],['wisp-south',3]].map(([name,world])=>{
  const g=fresh(new Uint8Array(readFileSync('build/'+name+'.sav')))
  assert.equal(g.system_id(),world)
  assert.equal(stage(g),3)
  // Wait through ordinary parked updates, never edit the weather clock.
  for(let n=(cycle-g.wx_time())%cycle;n>0;n--)g.update(0)
  assert.equal(g.wx_time(),0)
  return {name,world,g,start:snapshot(g),pose:flight(g),active:0,peak:0,sum:0,kinds:new Set()}
})
const [sheltered,exposed,still]=cases
assert.deepEqual(exposed.pose.slice(0,3),still.pose.slice(0,3),'actual contact on identical body coordinates')
assert.deepEqual(exposed.pose.slice(6,9),still.pose.slice(6,9),'same selected southern pin')
assert.ok(Math.hypot(...sheltered.pose.slice(0,3).map((v,i)=>v-exposed.pose[i]))>10000)

// Derive the local maritime front from the actual radial position. Wisp
// has no maritime front even at the same coordinate, phase and gust peak.
function oracle({world,pose},t){
  const [x,y,z]=pose, radius=Math.hypot(x,y,z), scale=10000/radius
  const e=scale*x-scale*y
  const centre=81000-1.5*e+0.6*(10000-scale*z)
  const strength=Math.min(1000,Math.max(320,680+0.15*e))
  const level=world===3?0:Math.floor(strength*Math.max(0,1-Math.abs(t-centre)/24000))
  const north=10000*y/radius
  const kind=!level?0:level<250?1:north>=-500?2:level>=780?4:3
  const phase=(t%240)/120
  const gust=level/1000*(14+10*phase*(2-phase))
  return {level,kind,speed:gust*Math.hypot(x,z)/radius,wind:gust*z/radius}
}
function observe(c,t){
  const {name,g}=c,expected=oracle(c,t)
  assert.equal(g.wx_time(),t,name+' weather clock')
  const level=g.wx_intensity(),kind=g.wx_kind()
  assert.equal(level,expected.level,name+' intensity at '+t)
  assert.equal(kind,expected.kind,name+' precipitation at '+t)
  assert.ok(Math.abs(g.wx_ground()-expected.speed)<1e-10,name+' ground speed at '+t)
  assert.ok(Math.abs(g.wx_wind()-expected.wind)<1e-10,name+' signed wind at '+t)
  if(level)c.active++
  c.peak=Math.max(c.peak,level)
  c.sum+=level
  c.kinds.add(kind)
}
function view(c,t){
  const {g}=c,save=snapshot(g)
  g.frame(0)
  assert.deepEqual(snapshot(g),save)
  const caption=textRuns(g).join(' ')
  assert.match(caption,/MANUAL LIFT LIFT OFF/)
  if(c===still){
    assert.match(caption,/WISP SOUTH ICE/)
    assert.doesNotMatch(caption,/MIST|SNOW|RAIN|LIGHTNING/)
  }else if(t===72000){
    assert.match(caption,c===exposed?/LIGHTNING 0 M\/S/:/MIST 0 M\/S/)
  }else assert.doesNotMatch(caption,/MIST|SNOW|RAIN|LIGHTNING/)
  c.g=fresh(save)
  c.g.frame(0)
  assert.equal(textRuns(c.g).join(' '),caption,c.name+' cold HUD at '+t)
  assert.deepEqual(snapshot(c.g),save)
}

// Equal uninterrupted windows, including cold restoration directly before
// the shared observation and cycle boundary. No simulated clock injection.
for(let t=0;t<cycle;t++){
  for(const c of cases){
    if(t===71999||t===cycle-1)c.g=fresh(snapshot(c.g))
    if(t===0||t===72000)view(c,t)
    observe(c,t)
    c.g.update(0)
  }
}
for(const c of cases){
  assert.equal(c.g.wx_time(),0)
  assert.equal(stage(c.g),3)
  assert.deepEqual(flight(c.g),c.pose,'unchanged position, velocity, heat and reserve')
  assert.deepEqual(snapshot(c.g),c.start,'the whole 40-minute cycle is periodic')
  view(c,0)
  console.log('PASS',c.name,'active ticks, peak, sum, kinds',c.active,c.peak,c.sum,[...c.kinds])
}
assert.ok(sheltered.active>0 && exposed.active>0)
assert.ok(exposed.peak>2*sheltered.peak && exposed.sum>2*sheltered.sum)
assert.ok(exposed.kinds.has(4) && !sheltered.kinds.has(4))
assert.deepEqual([still.active,still.peak,still.sum],[0,0,0])
assert.deepEqual([...still.kinds],[0])
