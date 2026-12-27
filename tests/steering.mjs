// Hold and release through the public simulation API. The actual flight camera
// and analog stick are also exercised independent of the title menu ordering.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {snapshot,importSave,continueSave,textRuns} from './game-io.mjs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const g = new WebAssembly.Instance(module).exports
const view = new DataView(g.memory.buffer)
const word = p => view.getInt32(p, true)
const real = p => view.getFloat64(p, true)
const angles = () => [96,164,168].map((p,i) => word(p) + word(3000 + 8*i) / 1024)
const rates = () => [3004,3012,3020].map(word)
const tick = (n,mask = 0) => {
  for (let i=0; i<n; i++) {
    g.step(mask)
    assert.equal(g.steer_valid(3000),1)
  }
}
function launch() {
  g.init(1)
  g.command(1)
  g.command(1)
  assert.equal(word(44),1)
}
g.boot(0)
for(let i=0;i<4;i++){g.frame(0);g.key(1)}
assert.equal(g.scene.value,1)

// All three axes move on the first tick. Even while the instruments round
// to zero, the thrust vector and the forward camera vector must coincide.
launch()
tick(1,2|32|128|4)
assert.deepEqual(angles(),[0.375,0.375,0.375])
g.frame(1000)
for (const [component,axis] of [[80,20000],[88,20008],[156,20016]])
  assert.ok(Math.abs(real(component)/g.speed()-real(axis)) < 1e-12)
tick(12)
assert.deepEqual(rates(),[0,0,0])
const tap = angles()
assert.ok(tap.every(angle => angle > 0.7 && angle < 0.8))
tick(300)
assert.deepEqual(angles(),tap)

launch()
let previous = 0
for (let i=0; i<60; i++) {
  tick(1,2)
  assert.ok(rates()[0] >= previous && rates()[0] <= 1536)
  previous = rates()[0]
}
assert.equal(previous,1536)
tick(12)
const [yaw] = angles()
assert.ok(yaw > 86 && yaw < 88)
g.command(2)
let error = yaw
for (let i=0; i<80; i++) {
  tick(1)
  const [next] = angles()
  assert.ok(next >= 0 && next <= error)
  error = next
}
assert.equal(error,0)
assert.deepEqual(rates(),[0,0,0])

// Measure the nose against the previous optical axes, including after a
// bank or pole crossing where a change of heading has no intuitive sign.
const vector = address => [0,8,16].map(k=>real(address+k))
const dot = (a,b) => a.reduce((n,x,i)=>n+x*b[i],0)
let cases=0
for(const pitch of [0,89,-89,90,-90]){
  for(const roll of [0,45,90,135,180,225,270,315]){
    const orient=()=>{
      launch()
      if(!pitch){
        // Reproduce quarter and eighth turns with real helm inputs.
        if(roll)tick(roll/1.5+2,128)
        tick(18)
        assert.equal(word(168),roll)
      } else {
        view.setInt32(96,17,true)
        view.setInt32(164,pitch,true)
        view.setInt32(168,roll,true)
      }
    }
    orient()
    g.frame(0)
    const right=vector(20024),down=vector(20048)
    for(const device of ['key','pointer','stick']){
      for(const [mask,h,v] of [[1,-1,0],[2,1,0],[16,0,-1],[32,0,1]]){
        orient()
        if(device==='stick')g.touch_stick(60*h,60*v)
        if(device==='pointer'){
          g.pointer(320,158,1)
          g.pointer(320+110*h,158+110*v,0)
        }
        const keys=device==='key'?mask:0
        for(let i=0;i<5;i++)g.update(keys)
        g.update(keys|4) // Last tick alone applies thrust along the new nose.
        g.pointer(320,158,2)
        g.frame(0)
        const nose=vector(20000)
        const x=dot(nose,right),y=dot(nose,down)
        const context=JSON.stringify({pitch,roll,device,mask,x,y})
        // Six eased impulses sum to 5427 fixed-point units at full
        // travel or 4725 with the four-pixel touch dead zone.
        const expected=Math.sin((device==='stick' ? 4725 : 5427)*Math.PI/(180*1024))
        assert.ok(Math.abs(x*h+y*v-expected)<.002,context)
        assert.ok(Math.abs(x*v-y*h)<.00025,context)
        for(const [i,p] of [80,88,156].entries())
          assert.ok(Math.abs(real(p)/g.speed()-real(20000+8*i))<1e-12,context)
        cases++
      }
    }
  }
}
console.log('PASS cockpit-relative optical axes and thrust in',cases,'banked and vertical turns')

// Both poles are now representable. Reload with motion and held rates,
// then compare the exact result of crossing the pole and levelling.
for(const sign of [-1,1]){
  launch()
  view.setInt32(164,90*sign,true)
  view.setInt32(168,90,true)
  view.setInt32(3004,sign*1536,true)
  const saved=snapshot(g)
  const copy=new WebAssembly.Instance(module).exports
  assert.equal(importSave(copy,saved),1)
  assert.deepEqual(snapshot(copy),saved)
  for(const mask of [sign>0?2:1,0,0,0]){
    tick(1,mask)
    copy.step(mask)
  }
  assert.deepEqual(snapshot(copy),snapshot(g))
  assert.ok(Math.abs(angles()[1])<89)
  g.command(2)
  tick(240)
  assert.deepEqual(angles(),[0,0,0])
  assert.deepEqual(rates(),[0,0,0])
  // Form valid checksums around a bad fractional or integral pitch.
  for(const [degree,remainder] of [[90,1],[91,0]]){
    launch()
    view.setInt32(164,degree*sign,true)
    view.setInt32(3008,remainder*sign,true)
    const before=snapshot(copy)
    assert.equal(importSave(copy,snapshot(g)),0)
    assert.deepEqual(snapshot(copy),before)
  }
}
console.log('PASS polar motion, cold continuation, malformed pitch rejection and autopilot recovery')

// A grab on the canopy starts neutral. Moving a half stick produces
// quarter speed. Pulling past the display edge saturates at full speed.
launch()
g.frame(1000)
g.command(2)
g.pointer(172,134,1)
g.pointer(176,130,0)
tick(1)
assert.equal(word(48),2)
g.pointer(224,92,0)
tick(30)
assert.equal(word(48),0)
assert.deepEqual(rates(),[384,-384,0])
g.pointer(740,310,0)
tick(36)
assert.deepEqual(rates(),[1536,1536,0])
g.pointer(740,310,2)
tick(12)
assert.deepEqual(rates(),[0,0,0])
g.pointer(210,160,1)
g.pointer(110,160,0)
tick(1)
g.suspend()
tick(12)
assert.deepEqual(rates(),[0,0,0])

// Touch uses the same damping. Ignore tremor and stale or hidden actions.
g.touchUI.value=1
g.scene.value=1
launch()
g.frame(1000)
g.touch_action(0,16)
g.touch_action(1,7)
assert.equal(g.scene.value,1)
assert.equal(word(48),0)
g.touch_action(1,16)
assert.equal(word(48),2)
g.touch_stick(4,-4)
tick(10)
assert.equal(word(48),2)
g.touch_stick(-34,64)
tick(36,4)
assert.equal(word(48),0)
assert.deepEqual(rates(),[-384,1536,0])
g.touch_stick(0,0)
tick(12)
assert.deepEqual(rates(),[0,0,0])
g.touchUI.value=0

// Check boundaries explicitly with the in-memory snapshot validator.
for (const [field,bad] of [[3000,512],[3008,-513],[3012,1537],[3020,-1537],[3024,1],[3092,1]]) {
  launch()
  view.setInt32(field,bad,true)
  assert.equal(g.steer_valid(3000),0)
}

// A rounded 10 degree heading can still exceed the capture envelope.
launch()
view.setFloat64(64,5600,true)
view.setInt32(96,10,true)
view.setInt32(3000,1,true)
g.command(1)
assert.equal(word(44),1)
view.setInt32(3000,0,true)
g.command(1)
assert.equal(word(44),2)
assert.ok(new Uint8Array(g.memory.buffer,3000,96).every(v=>v===0))
console.log('PASS fractional thrust and camera, angular damping, analog stick, guidance and capture')

// Check the actual HD glyph runs and bracket pixels. Inside ten centimetres,
// tiny lateral offsets must not fling the target off the instrument.
const labels = () => {
  g.frame(1000)
  const runs = new Map()
  for (let i=0; i<g.runsDrawn.value; i++) {
    const p = 5308416 + 128*i
    const text = new Uint8Array(g.memory.buffer,p+16,view.getUint8(p+14))
    runs.set(word(p)+','+word(p+4),new TextDecoder().decode(text))
  }
  return runs
}
const pixel = (x,y) => view.getUint32(65536+4*(y*640+x),true)
g.hd.value=1
g.scene.value=0
for(const ready of [1,0]){
  g.offline(ready)
  assert.equal(g.cacheReady.value,ready)
  assert.equal(labels().get('45,330'),ready?'OFFLINE READY':'ONLINE ONLY')
}
g.scene.value=1
// The same physical port moves to the other side of a banked cockpit.
// Include both directions exactly abeam where perspective is undefined.
for(const [yaw,roll,turn] of [
  [0,0,4],[45,0,3],[315,0,5],[45,180,5],[315,180,3],
  [90,0,3],[270,0,5],[90,90,7],[270,90,1],[90,45,6],[270,45,2],
  [127,0,9],[233,0,10],[127,180,10],[233,180,9]
]){
  launch()
  view.setInt32(96,yaw,true)
  view.setInt32(168,roll,true)
  g.frame(0)
  assert.equal(g.lock_turn.value,turn,'port at '+yaw+' bank '+roll)
}
// Fly to each pole with the real controls, then wait for the dampers.
// A sideways target at the eye plane is still above or below the pilot.
for(const [stick,mask,pitch,turn] of [[6,32,90,1],[-6,16,-90,7]]){
  launch()
  g.touch_stick(0,stick)
  for(let i=0;i<20;i++)g.update(0)
  g.touch_stick(0,0)
  for(let i=0;i<18;i++)g.update(0)
  for(let i=0;i<62;i++)g.update(mask)
  for(const wait of [25,360]){
    for(let i=0;i<wait;i++)g.update(0)
    g.frame(0)
    assert.equal(word(164),pitch)
    assert.equal(g.lock_turn.value,turn,'port at pole '+pitch)
  }
}
launch()
view.setFloat64(64,5600,true)
view.setFloat64(72,0.09,true)
view.setFloat64(80,10,true)
assert.ok(Math.abs(g.margin()+21.91)<1e-8)
const fast=labels()
assert.equal(g.lock_turn.value,4,'use docking axis inside 0.1 m')
assert.equal(fast.get('262,23'),'-')
assert.equal(fast.get('269,23'),'21')
assert.equal(pixel(299,145),0xfff9e45e)
assert.equal(pixel(341,171),0xfff9e45e)
view.setFloat64(80,2,true)
assert.equal(labels().get('262,23'),'READY')
g.command(1)
g.command(1)
tick(90)
const half=labels()
assert.equal(half.get('42,157'),'CARGO RECEIVED. PRIMING THE FURNACE.')
assert.equal(half.get('42,176'),'SHIP   0 CELLS     MILL   5 CELLS')
assert.equal(pixel(42+146,218),0xffb7f972)
assert.equal(pixel(42+147,218),0xff30190d)
tick(90)
assert.deepEqual([52,56,60].map(word),[0,0,5])

// The route chart must identify the local system instead of reporting
// the home mill when the pilot is across the gate.
launch()
view.setInt32(4096,2,true)
g.key(12)
assert.equal(g.scene.value,8)
const chart=labels()
assert.equal(chart.get('157,210'),'THE VEIL')
assert.equal(chart.get('260,210'),'2')
console.log('PASS near-port guidance, braking warning, transfer progress and remote route chart')

// FL06S. Replay the loaded Kestrel approach. Within five metres the
// attitude fits, but passing through the alignment window is insufficient.
{
  const fresh=()=>new WebAssembly.Instance(module).exports
  const cold=b=>{
    const a=fresh()
    continueSave(a,b)
    assert.deepEqual(snapshot(a),b)
    return a
  }
  const advance=(a,n,k=0)=>{while(n-->0)a.update(k)}
  const read=(a,p)=>new DataView(a.memory.buffer).getInt32(p,true)
  const spin=a=>[3004,3012,3020].map(p=>read(a,p))
  const prompt=a=>{a.hd.value=1;a.frame(0);return textRuns(a)}
  const pilot=fresh()
  pilot.boot(0)
  pilot.timeline_seed(4n)
  for(let i=0;i<4;i++){pilot.frame(0);pilot.key(1)}
  pilot.key(7)
  advance(pilot,3996)
  assert.ok(pilot.range()<=100&&pilot.range()>99.5)
  pilot.key(7)
  advance(pilot,30)
  advance(pilot,316,8)
  advance(pilot,24)
  const before=snapshot(pilot)
  advance(pilot,4)
  assert.equal(read(pilot,0),4370)
  assert.ok(pilot.range()<5&&pilot.range()>4.95&&pilot.speed()<2)
  assert.equal(pilot.dock_ready(),1)
  for(const mask of [1,2,16,32,64,128,1|32,2|16|128]){
    const a=cold(before)
    advance(a,4,mask)
    assert.equal(a.range(),pilot.range())
    assert.equal(a.speed(),pilot.speed())
    const turning=snapshot(a),ratesAtFive=spin(a)
    for(const live of [a,cold(turning)]){
      assert.deepEqual(spin(live),ratesAtFive)
      assert.ok(spin(live).some(Boolean))
      assert.equal(live.dock_ready(),0,'turn inside capture window, mask '+mask)
      assert.ok(prompt(live).includes('RELEASE TURN TO SETTLE'))
      live.key(1)
      assert.deepEqual(snapshot(live),turning)
      assert.ok(prompt(live).includes('RELEASE TURN TO SETTLE'))
      advance(live,9)
      assert.ok(spin(live).some(Boolean))
      const last=snapshot(live)
      live.touch_action(1,15)
      assert.deepEqual(snapshot(live),last)
      advance(live,1)
      assert.deepEqual(spin(live),[0,0,0])
      assert.equal(live.dock_ready(),1)
      assert.ok(prompt(live).includes('READY'))
      live.key(1)
      assert.deepEqual([44,52,56,60].map(p=>read(live,p)),[2,5,0,0])
      cold(snapshot(live))
    }
  }
  console.log('PASS loaded five metres, six signed axes and two compound turns, live and cold, release 9+1')
}
