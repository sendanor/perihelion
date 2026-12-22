// Fly both beacons using the public controls. The test pilot reads position,
// velocity and target, with no samples of a guided flight or control laws
// from the game. Compare unbroken keyboard runs with reloaded stick runs.
import {snapshot as save,actionIds,importSave} from './game-io.mjs'
import {inventory} from '../scripts/assets.mjs'
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'

const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => new WebAssembly.Instance(code).exports
const ship = 7102304
const file = 5440000
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const view = g => new DataView(g.memory.buffer)
const word = (g,offset) => view(g).getUint32(ship+offset,true)
const stage = g => word(g,120)


// Optional Chrome checkpoints come from the uninterrupted flights.
function fixture(g,name) {
  if (!process.argv.includes('--fixtures')) return
  const site = view(g).getFloat64(ship+48,true)===56?'coast':'cape'
  writeFileSync('build/hand-'+site+'-'+name+'.sav',save(g))
}

// The HUD can share isolated colours with the runway. Real strips fill
// hundreds of pixels in this crop on short final and at ground level.
function lampPixels(g){
  g.frame(100)
  const pixels=new Uint32Array(g.memory.buffer,65536+640*85*4,640*200)
  const lamps=new Set([0xffb5faff,0xffa4efef,0xff427fd4,0xffefffff,0xfffaa645,0xff389bf5])
  return pixels.filter(c=>lamps.has(c)).length
}

function sample(g,aim) {
  const d = new Float64Array(g.memory.buffer,ship,14)
  const p = d.slice(0,3), v = d.slice(3,6), target = aim || d.slice(6,9)
  const r = Math.hypot(...p), up = p.map(x=>x/r), m = Math.hypot(p[0],p[2])
  const east = [p[2]/m,0,-p[0]/m]
  const north = [up[1]*east[2],m/r,-up[1]*east[0]]
  return {p,v,r,h:r-10000,up:dot(up,v),east:dot(east,v),north:dot(north,v),
    toEast:dot(east,target),toNorth:dot(north,target),fuel:d[12],heat:d[13]}
}

function select(g,id,touch,previous) {
  g.frame(100)
  const items = actionIds(g)
  assert.ok(items.includes(id),'expected '+id+' among '+items)
  if (touch) g.touch_action(g.scene.value,id)
  else {
    const focus = previous===undefined ? 0 : items.indexOf(previous)
    const steps = (items.indexOf(id)-focus+items.length)%items.length
    for (let i=0;i<steps;i++) g.key(12)
    g.key(1)
  }
}

function start(cape,touch,g=fresh()) {
  g.touchUI.value = Number(touch)
  g.boot(0)
  select(g,2,touch)
  select(g,cape?51:50,touch)
  // Ordinary first delivery. End assistance before entering the lander.
  for (const id of [15,15,16]) {
    if (touch) select(g,id,true)
    else g.key(id===16?7:1)
  }
  for (let i=0;i<7500 && view(g).getUint32(44,true)!==2;i++) g.update(0)
  assert.equal(view(g).getUint32(44,true),2)
  if (touch) select(g,15,true)
  else g.key(1)
  for (let i=0;i<180;i++) g.update(0)
  if (touch) select(g,99,true)
  else g.key(19)
  select(g,101,touch)
  select(g,930,touch)
  assert.equal(g.scene.value,48)
  const pin = cape ? 995 : 994
  select(g,pin,touch)
  select(g,933,touch,pin)
  assert.equal(g.scene.value,49)
  assert.equal(stage(g),1)
  assert.equal(word(g,112),0)
  assert.deepEqual([...new Float64Array(g.memory.buffer,ship+48,2)],cape?[1500,-1200]:[56,56])
  return g
}

function resume(g) {
  const bytes = save(g)
  g.suspend()
  assert.equal(g.scene.value,2)
  for(let i=0;i<20;i++) g.update(128)
  assert.deepEqual(save(g),bytes,'paused thrust changes nothing')
  const next = fresh()
  assert.equal(importSave(next,bytes),1)
  next.touchUI.value = 1
  next.boot(1)
  select(next,1,true)
  assert.equal(next.scene.value,49)
  assert.deepEqual(save(next),bytes,'cold resume preserves the entire campaign')
  return next
}

// Brake to a crawl on the larger lateral error. Keep clearance until the
// beacon is underneath the ship. Use short taps during the last 20 metres.
function descent({h,east,north,up,toEast,toNorth}) {
  const approach = d => Math.sign(d)*Math.min(110,Math.sqrt(4*Math.abs(d)),0.7*Math.abs(d))
  const x = approach(toEast)-east, y = approach(toNorth)-north
  const tolerance = h>20 ? 1.5 : 0.6
  let lateral = 0
  if (Math.max(Math.abs(x),Math.abs(y))>=tolerance) {
    if (Math.abs(x)>=Math.abs(y)) lateral = x>0?4:8
    else lateral = y>0?1:2
  }
  const margin = h-0.32*Math.hypot(toEast,toNorth)
  const sink = Math.min(45,Math.sqrt(5*Math.max(0,margin)+0.4))
  const vertical = -sink-up
  return lateral | (vertical>0.67*tolerance ? 128 : vertical < -tolerance ? 64 : 0)
}

function fly(g,launch,touch) {
  const phase = launch?2:1
  let coast = false, ticks = 0, mask = 0, peakHeat = 0
  while(stage(g)===phase && ticks<7500) {
    if (ticks===(launch?1080:2160)) {
      if (touch) g = resume(g)
      else fixture(g,launch?'accelerate':'air')
    }
    if (!touch && launch && ticks===2340) fixture(g,'coast')
    const a = sample(g)
    if (ticks % (a.h>20?18:6)===0) {
      // Launch with four ordinary holds. R to 300 m, W until 119 m/s,
      // coast until 1850 m and hold Q to arrest the climb.
      if (!launch) mask = descent(a)
      else if (a.h<300) mask = 128
      else if (a.h>=1850) mask = 64
      else if (!coast && Math.hypot(a.east,a.north)<119) mask = 4
      else {coast = true; mask = 0}
      if (touch) {
        g.touch_stick(mask&1?-60:mask&2?60:0,mask&4?-60:mask&8?60:0)
      }
    }
    const before = word(g,124)
    g.update(touch ? mask&192 : mask)
    assert.equal(word(g,124),before+1)
    assert.equal(word(g,112),0,'manual throughout the flight')
    if (launch && stage(g)===2) assert.equal(word(g,132),1)
    const b = sample(g)
    peakHeat = Math.max(peakHeat,b.heat)
    if (!touch && !launch && a.h>20 && b.h<=20) {
      assert.ok(lampPixels(g)>1000,'real field illuminated at 20 metres')
      fixture(g,'flare')
    }
    assert.ok(b.fuel<=a.fuel && a.fuel-b.fuel<=8/60+1e-10)
    assert.ok(Math.hypot(...b.p.map((p,i)=>p-a.p[i]))<2.5,'no position snap')
    if (ticks) assert.ok(Math.hypot(...b.v.map((v,i)=>v-a.v[i]))<0.2,'no velocity snap')
    ticks++
  }
  assert.equal(stage(g),launch?4:3,'flight completes')
  assert.ok(peakHeat>0)
  return {g,ticks}
}

// Independently derive periapsis from orbital energy, then fly one entire
// unpowered revolution in the same integrator to check the predicted height.
function verifyOrbit(g) {
  const {h,r,v,up,east,north,fuel} = sample(g)
  const speed = Math.hypot(east,north)
  assert.ok(Math.abs(h-2000)<=100 && Math.abs(up)<=3 && speed>=110 && speed<=114)
  const mu = 150000000
  const a = 1/(2/r-dot(v,v)/mu)
  const e = Math.sqrt(1-(r*speed)**2/(a*mu))
  const periapsis = a*(1-e)-10000
  assert.ok(periapsis>=1200)
  const period = 2*Math.PI*Math.sqrt(a**3/mu)
  const p = new Float64Array(g.memory.buffer,ship,14)
  let minimum = h
  for (let i=0;i<Math.round(60*period);i++) {
    assert.equal(g.tick(0,0,0),0)
    minimum = Math.min(minimum,Math.hypot(p[0],p[1],p[2])-10000)
  }
  assert.ok(Math.abs(periapsis-minimum)<0.001)
  assert.equal(p[12],fuel)
  return Math.round(periapsis)
}

function trip(cape,touch) {
  const entry = fly(start(cape,touch),false,touch)
  const parked = sample(entry.g)
  assert.ok(Math.hypot(parked.toEast,parked.toNorth)<2)
  assert.ok(Math.hypot(...parked.v)<=2)
  const arrived = save(entry.g)
  select(entry.g,998,touch)
  assert.equal(stage(entry.g),2)
  assert.equal(word(entry.g,132),2)
  if (!touch) fixture(entry.g,'armed')
  const armed = save(entry.g)
  if (touch) {
    // Cancel with the feet still planted. Thrust is the only release.
    select(entry.g,935,true)
    assert.equal(stage(entry.g),3)
    assert.deepEqual(sample(entry.g),parked)
    select(entry.g,998,true)
    assert.deepEqual(save(entry.g),armed)
    const broken = armed.slice()
    const v = new DataView(broken.buffer)
    v.setUint32(broken.length-4100+2304+132,3,true)
    reseal(broken)
    new Uint8Array(entry.g.memory.buffer,file,broken.length).set(broken)
    assert.equal(entry.g.unpack(broken.length),0)
    assert.deepEqual(save(entry.g),armed,'invalid launch mode cannot replace the flight')
  }
  for (let i=0;i<60;i++) entry.g.update(0)
  assert.deepEqual(save(entry.g),armed,'gear stays locked until lift')
  const exit = fly(touch?resume(entry.g):entry.g,true,touch)
  if (!touch) fixture(exit.g,'orbit')
  const orbit = save(exit.g)
  const copy = touch ? resume(exit.g) : null
  const periapsis = verifyOrbit(exit.g)
  if (touch) {
    const previous=sample(copy)
    const time=word(copy,124)
    select(copy,998,true)
    assert.equal(stage(copy),1)
    assert.deepEqual(sample(copy),previous,'return at the same position, fuel and velocity')
    assert.equal(word(copy,124),time)
    const back=resume(copy)
    back.update(0)
    assert.equal(word(back,124),time+1)
    assert.equal(sample(back).fuel,previous.fuel)
    assert.notDeepEqual(sample(back).p,previous.p)
  }
  return {arrived,orbit,descent:entry.ticks,ascent:exit.ticks,periapsis}
}

for(const cape of [false,true]) {
  const keys = trip(cape,false)
  const stick = trip(cape,true)
  assert.deepEqual(stick,keys,'reloaded stick flight matches continuous keyboard flight')
  console.log(cape?'Cape':'Coast','manual entry and launch ticks',keys.descent,keys.ascent,'periapsis m',keys.periapsis)
}

// Fly the far side by steering only. Leave the selected pin in the
// lander's memory unchanged even when steering to the same X,Y there.
function farSide(cape,offset,prior){
  let g=start(cape,false,prior && new WebAssembly.Instance(prior).exports)
  const wait=cape?18800:20232
  for(let i=0;i<wait;i++)g.update(0)
  const x=(cape?1500:56)+offset,y=cape?-1200:56
  const aim=[x,y,-Math.sqrt(10000**2-x*x-y*y)]
  let mask=0,air=false
  function picture(tag){
    const lamps=lampPixels(g)
    if(!prior && offset===-512 && tag==='contact'){
      // Same central sightline over dry basalt and open sea. Keep the
      // water reflection while rejecting a rim attached to the ground.
      const band=new Uint8Array(g.memory.buffer,65536+4*(640*164+230),180*4)
      let light=0
      for(let i=0;i<band.length;i+=4)
        light+=(.2126*band[i]+.7152*band[i+1]+.0722*band[i+2])/180
      assert.ok(cape ? light<145 : light>150,'horizon luminance '+light)
    }
    assert.ok(lamps<=10,'no duplicate runway on the opposite hemisphere')
    console.log(cape?'Cape':'Coast',offset,tag,'stage',stage(g),'tick',word(g,124),'lights',lamps)
    fixture(g,'far'+offset+'-'+tag)
  }
  for(let n=0;stage(g)===1&&n<7500;n++){
    const a=sample(g,aim)
    if(!air&&a.h<=60){
      if(!prior)picture('air')
      air=true
      if(!prior)g=resume(g)
      g.touchUI.value=0
    }
    if(n%(a.h>20?18:6)===0)mask=descent(a)
    g.update(mask)
  }
  assert.ok(air)
  assert.ok(sample(g).p[2]<0)
  assert.ok(Math.hypot(...sample(g).p.map((v,i)=>v-aim[i]))<3)
  if(prior){
    // v31 admitted four landings on ground that the corrected water
    // test rejects. Let a parked pilot lift off without a new citation.
    if(!cape&&offset===-512)return assert.equal(stage(g),5)
    assert.equal(stage(g),3)
    const next=resume(g)
    select(next,998,true)
    for(let i=0;i<60;i++)next.update(128)
    assert.equal(stage(next),2)
    assert.equal(next.tower_strikes(),0)
    assert.ok(sample(next).h>1)
    console.log('PASS v31 departure',cape?'Cape':'Coast',offset)
    return
  }
  assert.equal(g.tower_below(),3)
  // Only the western Cape control lies on dry land. Its actual
  // district is Planetary. The five water rescues incur no citation.
  const dry=cape&&offset===-512
  assert.equal(stage(g),dry?3:5)
  assert.equal(g.tower_strikes(),Number(dry))
  assert.equal(g.tower_breach(),dry?3:0)
  assert.equal(g.tower_fine(),Number(dry))
  picture('contact')
  const after=resume(g)
  assert.equal(stage(after),stage(g))
}
for(const cape of [false,true])for(const offset of [0,-54,-512])farSide(cape,offset)

const old=process.env.V31_DIST
if(old){
  const prior=new WebAssembly.Module(readFileSync(old+'/'+inventory(old)['game.wasm']))
  for(const cape of [false,true])for(const offset of [0,-54,-512])farSide(cape,offset,prior)
}
