// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Run after node tests/tow-plan.mjs --fixtures. Never inject flight poses
// or assume that a predicted intercept creates a clamp. Only the negative
// reserve controls edit test copies, never the main traces.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,importSave} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {reseal} from './save-envelope.mjs'

const code = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const record = g => Buffer.from(snapshot(g))
const now = g => Number(g.timeline_now())
const tug = g => Buffer.from(g.memory.buffer,5451352,296)
const ship = g => Buffer.from(g.memory.buffer,7102304,48)
const rescues = g => new DataView(g.memory.buffer).getUint32(2708,true)
function cold(bytes){
  const g = new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  assert.ok(record(g).equals(bytes),'Continue changed the pending tow')
  return g
}
function controls(g){
  g.frame(0)
  return actionIds(g)
}
function act(g,...ids){
  for(const id of ids){
    const hits = controls(g)
    assert.ok(hits.includes(id),'missing '+id+' from '+hits+' at E'+now(g))
    g.touch_action(g.scene.value,id)
  }
}
function centre(g,body,e){
  const [x,z,u,w] = [0,1,2,3].map(i=>g.system_body(body,BigInt(e),i))
  return [x,0,z,u,0,w]
}
function pilot(g){
  const q = [...flight(g).slice(0,6)]
  if(stage(g)!==1)return q
  const moon = centre(g,2,now(g))
  return q.map((v,i)=>v+moon[i])
}
function match(a,b){
  const d = a.map((v,i)=>v-b[i])
  assert.ok(Math.hypot(...d.slice(0,3))<=0.0001,'position error '+d.slice(0,3))
  assert.ok(Math.hypot(...d.slice(3))<=1e-6,'velocity error '+d.slice(3))
}
const pose = g => Array.from(new Float64Array(g.memory.buffer,5451352+40,6))

// Reconstruct thrust from both observed velocity kicks, independently
// computing the two primary orbits. Check the midpoint drift as well as
// the scalar expenditure. An instantaneous position fix cannot pass.
const radius = Math.cbrt(9.75e9 / (2*Math.PI/9600)**2)/65
function gravity(q,e){
  const t = e * Math.PI / 288000, x = radius*Math.sin(t), z = radius*Math.cos(t)
  const [a,b,c] = q
  const giant = 9.6e9 / Math.hypot(a+x,b,c+z)**3
  const moon = 1.5e8 / Math.hypot(a-64*x,b,c-64*z)**3
  return [(-x-a)*giant+(64*x-a)*moon,-b*(giant+moon),(-z-c)*giant+(64*z-c)*moon]
}
function interval(a,b,e){
  const before = gravity(a,e), after = gravity(b,e+1)
  const accel = []
  for(let k=0;k<3;k++){
    const thrust = 60*(b[k+3]-a[k+3])-(before[k]+after[k])/2
    accel.push(thrust)
    const x = a[k]+a[k+3]/60+(before[k]+thrust)/7200
    assert.ok(Math.abs(b[k]-x)<2e-10,'midpoint drift at E'+e)
  }
  return accel
}
// Burn commands rotate at the midpoint. The short approach and both
// corrected final pairs are tracked in inertial coordinates instead.
function commanded(order,i,e){
  for(let p=136;p<264;p+=32){
    if(i<order.readUInt32LE(p) || i>=order.readUInt32LE(p+4))continue
    const u = order.readDoubleLE(p+8), v = order.readDoubleLE(p+16)
    const t = (e+0.5)*Math.PI/288000
    return [u*Math.sin(t)+v*Math.cos(t),order.readDoubleLE(p+24),u*Math.cos(t)-v*Math.sin(t)]
  }
  return [0,0,0]
}
function cancel(g){
  const h = cold(record(g))
  const before = pilot(h), dv = flight(h)[12], cash = h.funds(), e = now(h)
  if(!controls(h).includes(1243))act(h,1240)
  act(h,1243)
  assert.equal(now(h),e)
  assert.equal(record(h)[28],10)
  assert.deepEqual(pilot(h),before)
  assert.equal(flight(h)[12],dv)
  assert.equal(h.funds(),cash)
  assert.equal(tug(h)[28],0)
  const freed = cold(record(h))
  h.update(0)
  freed.update(0)
  assert.equal(now(h),e+1)
  assert.ok(record(h).equals(record(freed)))
  assert.ok(Math.hypot(...interval(before,pilot(h),e))<1e-7,'residual thrust after cancellation')
}

// Arrive at exactly the same moving socket without requesting a berth,
// one tick before the reply, and on the first cleared tick. All three
// must have the same momentum. Only the last may offer to latch.
function clearance(g,body,eta){
  const at = record(g), count = rescues(g)
  let endpoint
  for(const age of [0,89,90]){
    let h = cold(at)
    for(let i=now(h);i<eta;i++){
      if(i===eta-age)act(h,1240,1245)
      if(i===eta-1)h = cold(record(h))
      h.update(0)
    }
    assert.equal(now(h),eta)
    assert.equal(rescues(h),count)
    assert.equal(h.funds(),g.funds())
    assert.equal(h.life_fault(),g.life_fault())
    assert.equal(h.life_seconds(),g.life_seconds())
    assert.equal(flight(h)[12],flight(g)[12])
    match(pilot(h),centre(h,body,eta))
    if(endpoint)assert.deepEqual(pilot(h),endpoint)
    endpoint = pilot(h)
    const b = Buffer.from(h.memory.buffer,7104004,12)
    const status = h.system_radio(body,0,b[0]&31,b.readBigInt64LE(4),BigInt(eta))
    assert.equal(status,age===90?2:age===89?1:0)
    h = cold(record(h))
    assert.equal(controls(h).includes(1246),age===90)
    if(age===90){
      assert.deepEqual([stage(h),tug(h)[28],record(h)[28]],[13,3,11])
    }else{
      assert.deepEqual([stage(h),tug(h)[28],record(h)[28]],[12,0,10])
      const denied = record(h)
      h.touch_action(49,1246)
      assert.ok(record(h).equals(denied))
      assert.equal(rescues(h),count)
    }
  }
  return endpoint
}

// On separate copies of the short tow, change only Jade's reserve and
// the outer checksum. Check a normal command, a coupled pair of steering
// corrections and the last committed pulse at both moving masses.
function reserveBoundary(bytes,kg){
  const p = bytes.length-176
  const witness = cold(bytes)
  witness.update(0)
  function debit(ptr){
    // Read the controller's actual inertial command in m/s². Use the same
    // binary64 summation order for the deliberately single-ULP boundary.
    const [x,y,z] = new Float64Array(witness.memory.buffer,ptr,3)
    return Math.sqrt(x*x+(y*y+z*z))*kg/59400
  }
  function withFuel(value){
    const b = Buffer.from(bytes)
    b.writeDoubleLE(value,p+32)
    reseal(b)
    return b
  }
  const first = debit(5458144) // tow_force in motion scratch
  const second = tug(witness)[31] ? debit(5451352+136) : 0
  const sum = Float64Array.of(first+second)
  const bits = new BigUint64Array(sum.buffer)
  if(sum[0]-first<second)bits[0]++
  const exact = cold(withFuel(sum[0]))
  exact.update(0)
  assert.equal(now(exact),now(witness))
  assert.deepEqual(flight(exact),flight(witness))
  assert.equal(tug(exact).readDoubleLE(32),sum[0]-first)
  bits[0]--
  assert.ok(sum[0]-first<second)
  const low = withFuel(sum[0]), h = cold(bytes)
  if(bytes[p+31]){
    // The pending thrust is already known at restore time.
    assert.equal(importSave(h,low),0)
    assert.ok(record(h).equals(bytes))
  }else{
    assert.equal(importSave(h,low),1)
    const before = flight(h)
    h.update(0)
    assert.equal(now(h),now(witness)-1)
    assert.deepEqual(flight(h),before)
    assert.equal(record(h)[28],10)
  }
}

function fly(name,body){
  let g = cold(readFileSync('build/tow-'+name+'-accepted.sav'))
  const start = now(g), first = tick(g), order = Buffer.from(tug(g))
  const meet = order.readUInt32LE(16), turn = order.readUInt32LE(20), end = order.readUInt32LE(24)
  const far = body===3, gate = far ? end-10800 : end, ask = far ? end-2300 : meet+100
  assert.deepEqual([start,meet,turn,end],far ? [315427,273530,314696,598496] : [678385,900,900,1980])
  assert.deepEqual([order[14],order[28],order[30],order[31]],[body,1,far?4:0,0])
  const kg = g.refit_mass()+40*new DataView(g.memory.buffer).getUint32(52,true)
  assert.deepEqual([order.readUInt16LE(8),order.readUInt16LE(10)],[kg,990])
  // Same thrust cap with unladen and attached masses.
  assert.equal(g.tow_debit(1900,4),7600/59400)
  assert.equal(g.tow_debit(1901,4),Infinity)
  assert.equal(g.tow_debit(990,4),4/60)
  const tank = flight(g)[12], credits = g.funds(), protection = g.life_fault(), count = rescues(g)
  if(!far)assert.deepEqual([tank,protection],[0,4])
  assert.equal(order.readDoubleLE(32),800)
  match(pose(g),centre(g,body,start))
  const pending = 136 + 32*order[30]
  const stops = new Set([meet-2,meet-1,meet,turn,gate-2,gate-1,gate,ask,ask+89,ask+90,end-1,end])
  for(let n=0;n<order[30];n++)for(const p of [136+32*n,140+32*n]){
    const i = order.readUInt32LE(p)
    stops.add(i-1)
    stops.add(i)
    stops.add(i+1)
  }
  let cost = 0, unladen = 0, corrections = 0, restores = 0, thrusted = 0, endpoint
  for(let i=0;i<end;i++){
    const e = start+i
    if(!far && [1,meet-2,meet-1,meet+1,end-2,end-1].includes(i))
      reserveBoundary(record(g),i<meet?990:990+kg)
    if(i===meet-1)cancel(g)
    if(i===meet){
      const truth = pilot(g)
      match(pose(g),truth)
      const held = record(g)
      g.update(0)
      assert.ok(record(g).equals(held),'meeting was not held for consent')
      cancel(g)
      act(g,1244)
      assert.equal(now(g),e)
      assert.equal(tug(g)[28],2)
      assert.deepEqual(pilot(g),truth,'coupling displaced the pilot')
      assert.ok(ship(g).equals(tug(g).subarray(88,136)))
      g = cold(record(g))
      restores++
    }
    if(i===ask){
      assert.equal(stage(g),12)
      endpoint = clearance(g,body,start+end)
      act(g,1240,1245)
      assert.equal(now(g),e)
    }
    const a = pose(g), fuel = tug(g).readDoubleLE(32)
    const armed = i+1===gate || i+1===meet
    assert.equal(tug(g)[31],+armed)
    const trim = armed ? [...new Float64Array(g.memory.buffer,5451352+pending,3)] : null
    if(!armed)assert.ok(tug(g).subarray(pending,pending+24).every(b=>!b))
    g.update(0)
    assert.equal(now(g),e+1,'tow interrupted at E'+e)
    const acceleration = interval(a,pose(g),e)
    if(armed){
      for(let k=0;k<3;k++)assert.ok(Math.abs(trim[k]-acceleration[k])<1e-8)
      corrections++
    }
    if(far && i>=10800 && i<gate-2 && (i<meet-2 || i>=meet)){
      const expected = commanded(order,i,e)
      for(let k=0;k<3;k++)assert.ok(Math.abs(acceleration[k]-expected[k])<1e-8)
      if(Math.hypot(...expected)>0)thrusted++
    }
    const magnitude = Math.hypot(...acceleration)
    const thrust = magnitude*(i<meet ? 990 : 990+kg)
    assert.ok(thrust<=7600,'excess thrust at E'+e)
    const debit = fuel-tug(g).readDoubleLE(32)
    assert.ok(debit>=0 && Math.abs(debit-thrust/59400)<1e-10,'impulse ledger at E'+e)
    cost += thrust/59400
    unladen += magnitude/60
    if(i>=meet)assert.ok(ship(g).equals(tug(g).subarray(40,88)),'detached in motion at E'+e)
    if(stops.has(i+1)){
      assert.equal(tick(g),first+i+1)
      assert.equal(flight(g)[12],tank)
      assert.equal(g.life_fault(),protection)
      assert.equal(g.funds(),credits)
      assert.equal(rescues(g),count)
      if(i+1===gate-1)cancel(g)
      const recordAtStop = record(g), resumed = cold(recordAtStop)
      // Use this real entry into Haven's terminal area for later checks
      // of a clearance that expires before arrival.
      if(far && i+1===gate && process.argv.includes('--fixtures')){
        assert.equal(stage(g),12)
        writeFileSync('build/tow-terminal.sav',recordAtStop)
      }
      g.update(0)
      resumed.update(0)
      assert.ok(record(g).equals(record(resumed)),'cold continuation differs at E'+(e+1))
      g = cold(recordAtStop)
      restores++
    }
  }
  assert.equal(corrections,2)
  if(far){
    let planned = 0
    for(let p=136;p<264;p+=32)planned+=order.readUInt32LE(p+4)-order.readUInt32LE(p)
    assert.equal(thrusted,planned-4,'two pairs of terminal corrections')
  }
  assert.ok(Math.abs(cost-(800-tug(g).readDoubleLE(32)))<1e-6)
  assert.ok(cost-unladen>10,'missing carried mass would pass')
  assert.deepEqual([stage(g),tug(g)[28]],[13,3])
  match(pilot(g),centre(g,body,now(g)))
  assert.deepEqual(pilot(g),endpoint)
  const held = record(g)
  g.update(0)
  assert.ok(record(g).equals(held),'delivery was not held for consent')
  act(g,1246)
  assert.deepEqual([now(g),stage(g),record(g)[28],record(g).readUInt32LE(44)],[start+end,0,10,far?0:2])
  const receipt = record(g)
  g.touch_action(49,1246)
  assert.ok(record(g).equals(receipt))
  assert.deepEqual([rescues(g),rescues(cold(receipt))],[count+1,count+1])
  assert.deepEqual([g.life_seconds(),g.life_fault()],[180,0])
  if(!far)console.log('PASS six exact reserve thresholds and six one-ULP deficits')
  console.log('PASS',name,end,'physical ticks,',restores,'cold boundaries,',corrections,
    'pending trims, impulse',cost.toFixed(6),'m/s, cancel before and after clamp, clearance 0/89/90, delivery once')
}

fly('near',4)
fly('far',3)
