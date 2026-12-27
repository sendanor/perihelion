// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Called by system-route's existing 1× journeys. No pose, reserve, time,
// permit or save edits. Keep the two branch flights out of the parent run.
import assert from 'node:assert/strict'
import {snapshot,textRuns} from './game-io.mjs'
import {automatic,flight,stage,tick} from './lander-state.mjs'

const now=g=>Number(g.timeline_now()),fuel=g=>flight(g)[12]
const pose=g=>flight(g).slice(0,6)
const seal=g=>new Uint32Array(g.memory.buffer,7103948,2).slice()
export function datedSurface(g,cold,act,run,damaged){
  const seed=snapshot(g),zone=damaged?2:1,prior=Number(damaged),funds=g.funds()
  const judge=h=>[h.tower_strikes(),h.funds(),h.berth_strikes(),seal(h)]
  const clean=[prior,funds,0,seal(g)]
  function draw(h){
    const before=snapshot(h)
    h.hd.value=1
    h.frame(0)
    assert.deepEqual(snapshot(h),before)
    return textRuns(h).join(' ')
  }
  function finish(h){
    const s=stage(h)
    let top=flight(h)[13]
    for(let i=0;i<6000&&stage(h)===s;i++){
      h.update(0)
      top=Math.max(top,flight(h)[13])
    }
    assert.notEqual(stage(h),s)
    return top
  }
  assert.deepEqual([g.tower_target(),g.tower_wait(),...judge(g)],[zone,90,...clean])
  // A diversion cannot inherit a pending reply or a completed clearance.
  for(const time of [89,90]){
    const c=cold(seed)
    run(c,time)
    assert.match(draw(c),time===90?/RADIO L \/ CLEAR/:/RADIO L \/ WAIT/)
    const before=[pose(c),now(c),fuel(c)]
    act(c,935)
    assert.deepEqual([pose(c),now(c),fuel(c)],before)
    const h=cold(snapshot(c))
    assert.deepEqual([h.tower_target(),h.tower_wait()],[3-zone,90])
    run(h,89)
    assert.equal(h.tower_wait(),1)
    h.update(0)
    assert.match(draw(h),/RADIO L \/ CLEAR/)
    finish(h)
    assert.deepEqual([stage(h),h.tower_breach(),...judge(h)],[3,0,...clean])
  }
  // Release authority at the flare. Check warning before the physical
  // contact, the original and the reloaded receipt, then a stale tap.
  const approach=cold(seed),contact=damaged?398755:292569
  run(approach,contact-now(approach)-10)
  assert.equal(approach.tower_below(),zone)
  act(approach,1131,1136,1137)
  const silent=cold(snapshot(approach))
  assert.equal(automatic(silent),0)
  assert.match(draw(silent),/NO PERMIT.*ASK BEFORE LANDING/)
  run(silent,9)
  assert.deepEqual([stage(silent),...judge(silent)],[1,...clean])
  assert.match(draw(silent),/NO PERMIT.*JET.*FIRE IN 3 S/)
  const last=cold(snapshot(silent))
  last.update(0)
  function receipt(h){
    assert.deepEqual([stage(h),h.tower_breach(),...judge(h)],[3,zone,prior+1,Math.max(0,funds-1),0,seal(g)])
    assert.match(draw(h),damaged?/CITATION \/ FINE WAIVED \/ HULL DAMAGED/:/CITATION \/ 1 CR PAID/)
  }
  receipt(last)
  const read=cold(snapshot(last))
  read.touch_action(65,1137)
  run(read,120)
  receipt(read)

  // Guided coast and cape quotes must describe the actual immediate lift.
  const abort=cold(seed)
  act(abort,936)
  abort.update(0)
  assert.deepEqual([stage(abort),now(abort),...judge(abort)],[4,now(g)+1,...clean])
  for(const pin of [931,932]){
    const c=cold(snapshot(abort))
    act(c,937,930)
    const peaks=[...draw(c).matchAll(/LAND OK \/ AUTO LIFT \/ FUEL OK LIFT PEAK (\d+)/g)]
    assert.equal(peaks.length,2)
    const expected=Number(peaks[pin-931][1]),initial=fuel(c)
    act(c,pin)
    finish(c)
    const left=fuel(c),ship=cold(snapshot(c))
    assert.equal(stage(ship),3)
    assert.ok(draw(ship).includes('AUTO LIFT / FUEL OK LIFT PEAK '+expected))
    act(ship,936)
    const peak=finish(ship)
    assert.deepEqual([stage(ship),Math.ceil(peak),...judge(ship)],[4,expected,...clean])
    assert.ok(initial>left&&left>fuel(ship)&&fuel(ship)>0)
    console.log('PASS dated quote',now(g),pin,'m/s spent',initial-left,left-fuel(ship),'peak',peak,expected)
  }
  // Real opposed thrust pulses push the reserve close to the lift cost.
  // Time changes the giant tide in both cases and ground wind on Coast.
  const pilot=cold(seed)
  for(let i=0;i<(damaged?1364:1278);i++)pilot.update(i%2?128:64)
  act(pilot,934)
  finish(pilot)
  assert.deepEqual([stage(pilot),now(pilot),...judge(pilot)],[3,damaged?399301:293699,...clean])
  for(const delay of [0,72000]){
    const wait=cold(snapshot(pilot))
    run(wait,delay)
    const h=cold(snapshot(wait)),ok=damaged?!delay:!!delay
    assert.deepEqual([now(h),tick(h),pose(h),fuel(h)],[now(pilot)+delay,tick(pilot),pose(pilot),fuel(pilot)])
    assert.equal(h.wx_kind(),delay&&!damaged?2:0)
    const report=draw(h)
    assert.equal(report,draw(wait))
    assert.match(report,ok?/AUTO LIFT \/ FUEL OK LIFT PEAK/:/AUTO LIFT \/ NOT ENOUGH FUEL PEAK UNKNOWN/)
    const manual=cold(snapshot(h))
    act(manual,998)
    assert.doesNotMatch(draw(manual),/AUTO LIFT|LIFT PEAK/)
    manual.update(128)
    assert.ok(fuel(manual)<fuel(pilot))
    act(h,936)
    const top=finish(h)
    assert.deepEqual([stage(h),...judge(h)],[ok?4:5,...clean])
    if(ok){
      assert.ok(report.includes('LIFT PEAK '+Math.ceil(top)))
      assert.ok(fuel(h)>0&&fuel(h)<0.2)
    }else assert.equal(fuel(h),0)
    console.log('PASS dated lift',now(pilot),delay,'wind',wait.wx_ground(),'reserve',fuel(pilot),fuel(h))
  }
  assert.deepEqual(snapshot(g),seed)
  console.log('PASS dated clearance at 89/90, citation once',contact,'prior',prior,'funds',funds,read.funds())
}
