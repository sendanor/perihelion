// AT04b. Fly a dated pilot through the first delivery. Seed only fuel
// consumption and a coasting vector. Earn the tow and hose separately.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const mem=g=>new DataView(g.memory.buffer)
const word=(g,p)=>mem(g).getUint32(p,true)
const real=(g,p)=>mem(g).getFloat64(p,true)
const pose=g=>[64,72,148,80,88,156].map(p=>real(g,p))
const stores=g=>[word(g,100),word(g,140),word(g,2708)]
const career=g=>[word(g,40),word(g,44),word(g,52),word(g,60),word(g,7333844),g.funds(),g.berth_strikes()]
function cold(bytes){
  const g=fresh()
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
  return g
}
function report(g){
  const b=snapshot(g)
  g.frame(15)
  assert.deepEqual(snapshot(g),b)
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(g,...ids){
  for(const id of ids){
    const text=report(g)
    assert.ok(actionIds(g).includes(id),id+' missing in '+text)
    g.touch_action(g.scene.value,id)
  }
}
function fly(g,n){while(n-->0)g.update(0)}
function moored(g){
  const t=g.timeline_now()
  assert.deepEqual(pose(g),[g.system_axis(t,5),24,0,g.system_axis(t,6),0,0])
  assert.ok(real(g,80)>2)
  assert.equal(g.lane_at_tug(1),1)
  assert.equal(g.dock_ready(),0)
  assert.deepEqual(career(g),ledger)
}
const pilot=fresh()
pilot.boot(0)
pilot.timeline_seed(4n)
for(let i=0;i<4;i++){pilot.frame(0);pilot.key(1)}
pilot.key(7)
for(let i=0;i<8000&&word(pilot,44)!==2;i++)pilot.update(0)
assert.equal(word(pilot,44),2)
pilot.key(1)
fly(pilot,180)
act(pilot,1120)
fly(pilot,22168-word(pilot,0))
assert.equal(pilot.timeline_now(),22168n)
const v=mem(pilot)
v.setUint32(144,word(pilot,144)+word(pilot,100),true)
v.setUint32(100,0,true)
v.setFloat64(64,pilot.lane_span()-1200,true)
v.setFloat64(72,24,true)
v.setFloat64(80,12,true)
const g=cold(snapshot(pilot)),ledger=career(g),stock=word(g,140),origin=real(g,64)
assert.equal(g.course_idle(),1)
act(g,1139)
assert.match(report(g),/JADE .*COAST ETA SEC 3 .*COAST DRIFT M 35/)
act(g,1142)
fly(g,60)
assert.equal(g.aid_stage(),2)
fly(g,116)
assert.equal(g.aid_stage(),2)
g.update(0)
assert.equal(g.aid_stage(),3)
assert.ok(Math.abs(real(g,64)-origin-35.4)<1e-8)
assert.deepEqual(stores(g),[0,stock,0])
const rendezvous=snapshot(g)
act(g,1139)
assert.match(report(g),/TOW TO KESTREL .*TOW SEC EST 5 .*PILOT APPROVAL REQUIRED/)
assert.deepEqual(snapshot(g),rendezvous)
assert.equal(Math.ceil((g.lane_span()-real(g,64))/4),293)
act(g,1144)
fly(g,100)
assert.equal(g.aid_stage(),4)

// Keep one tow active. Cancel an independent copy at the same tick,
// then coast into the moving back wall with the actual release velocity.
const moving=snapshot(g),released=cold(moving)
act(released,1139)
assert.match(report(released),/CANCEL \+ COAST \/ IMPACT IN 3 \. 9 S/)
assert.deepEqual(snapshot(released),moving)
act(released,1143)
assert.deepEqual(pose(released),pose(g))
assert.deepEqual([released.aid_stage(),released.impact_port(),released.impact_tenths()],[0,1,39])
const x=real(released,64)
fly(released,231)
assert.equal(real(released,64),x+924)
assert.equal(real(released,80),240)
released.update(0)
assert.equal(real(released,64),released.lane_span()+144)
assert.ok(real(released,80)<0)
assert.deepEqual(stores(released),[0,stock,0])
console.log('PASS Jade drift 35.4 m in 177 ticks, cancellation 3.9 s, impact +232')

fly(g,195)
assert.equal(g.aid_stage(),4)
assert.deepEqual(stores(g),[0,stock,0])
const resumed=cold(snapshot(g))
for(const ship of [g,resumed]){
  ship.update(0)
  assert.equal(ship.timeline_now(),22641n)
  assert.equal(ship.aid_stage(),5)
  assert.deepEqual(stores(ship),[0,stock,1])
  moored(ship)
  fly(ship,60)
  moored(ship)
}
const dry=snapshot(g)
assert.deepEqual(snapshot(resumed),dry)
const decline=cold(dry)
act(decline,1139,1143,1139)
assert.equal(decline.lane_at_tug(1),1)
report(decline)
assert.ok(!actionIds(decline).includes(1145))
assert.deepEqual(stores(decline),[0,stock,1])
const stale=cold(dry)
act(stale,1139)
assert.match(report(stale),/BERTH FUEL UNITS 1500/)
mem(stale).setFloat64(80,0,true)
stale.touch_action(66,1145)
assert.equal(stale.lane_at_tug(1),0)
assert.deepEqual(stores(stale),[0,stock,1])
for(const amount of [1500,1499]){
  const fuel=cold(dry)
  act(fuel,1139)
  assert.match(report(fuel),/BERTH FUEL UNITS 1500/)
  if(amount<1500){
    mem(fuel).setUint32(144,word(fuel,144)+stock-amount,true)
    mem(fuel).setUint32(140,amount,true)
    fuel.touch_action(66,1145)
    assert.deepEqual(stores(fuel),[0,amount,1])
    assert.match(report(fuel),/BERTH FUEL UNITS 1499/)
  }
  act(fuel,1145)
  const paid=snapshot(fuel)
  fuel.touch_action(66,1145)
  assert.deepEqual(snapshot(fuel),paid)
  const check=cold(paid)
  assert.deepEqual(stores(check),[amount,amount===1500?stock-1500:0,1])
  assert.equal(check.aid_stage(),0)
  assert.equal(check.course_idle(),1)
  fly(check,60)
  moored(check)
  const position=pose(check)
  for(const port of [1,3,1]){
    assert.equal(check.course_next(),port)
    check.key(22)
    assert.equal(check.course_port(),port)
    assert.deepEqual(pose(check),position)
  }
}
console.log('PASS Mill tow 296 vs frozen 293, matching velocity, dry receipt, fresh full and limited fills')

// A straight tow to the moving Mill crosses a whole-second boundary.
// Fly the first delivery again and leave the engine and all stocks alone.
const edge=fresh()
edge.boot(0)
edge.timeline_seed(4n)
edge.hd.value=1
act(edge,2,50,15,15)
edge.key(7)
while(word(edge,44)!==2 && word(edge,0)<8000)edge.update(0)
act(edge,15)
fly(edge,180)
act(edge,1120)
for(let i=0;i<392;i++)edge.update(4)
fly(edge,85)
act(edge,1139,1142)
fly(edge,84)
assert.equal(edge.timeline_now(),5113n)
assert.equal(edge.aid_stage(),3)
const stopped=snapshot(edge)
const [px,py,pz]=pose(edge)
const distance=t=>Math.hypot(edge.system_axis(edge.timeline_now()+BigInt(t),5)-px,24-py,pz)
assert.ok(distance(0)<240 && distance(60)>240 && distance(61)<244)
for(const ship of [edge,cold(stopped)]){
  act(ship,1139)
  assert.match(report(ship),/TOW SEC EST 2 /)
  assert.deepEqual(snapshot(ship),stopped)
  act(ship,1144)
  fly(ship,60)
  assert.equal(ship.aid_stage(),4)
  ship.update(0)
  assert.equal(ship.aid_stage(),5)
  assert.equal(ship.timeline_now(),5174n)
  assert.equal(real(ship,64),ship.lane_span())
}
console.log('PASS Jade direct tow straddles 240 m, quote 2 seconds, berth +61 live and cold')
