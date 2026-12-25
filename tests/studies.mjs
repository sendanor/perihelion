// Synthetic boundary cases. Never report these as player or hardware data.
import assert from 'node:assert/strict'
import { assign,score,trace } from '../scripts/studies.mjs'
for(const variant of ['pulse','satellite']){
  const rows=assign(variant)
  assert.equal(rows.length,40)
  const control=rows.filter(r=>r.arm!==variant)
  const trial=rows.filter(r=>r.arm===variant)
  assert.equal(control.length,20)
  for(const r of control.slice(0,15))r.completed=true
  for(const r of trial.slice(0,12))r.completed=true
  const out=score(rows,variant)
  assert.deepEqual(out.baselineBelowTarget,['explained'])
  assert.deepEqual(out.requiresSimplificationAndRetest,['completed'])
  trial[12].completed=true
  assert.deepEqual(score(rows,variant).requiresSimplificationAndRetest,[])
  assert.throws(()=>score(rows.slice(1),variant))
}
const run={warmupMs:10000,peakWasmBytes:33554432,peakBrowserBytes:100000000,
  presentedMs:Array.from({length:6001},(_,i)=>20*i)}
const slow={...run,presentedMs:Array.from({length:3001},(_,i)=>40*i)}
const runs=[run,{...run,peakWasmBytes:33554433},slow]
assert.deepEqual(trace(runs).map(r=>r.withinTarget),[true,false,false])
assert.throws(()=>trace(runs.slice(0,2)))
assert.throws(()=>trace([run,run,{...run,presentedMs:[0,0,120000]}]))
for(const warmupMs of [9999,'10000',Infinity])assert.throws(()=>trace([run,run,{...run,warmupMs}]))
// A fast tail must never dilute a failed run. Even one extra frame is invalid.
for(const n of [1,60000]){
  const extra=Array.from({length:n},(_,i)=>120002+i*2)
  assert.throws(()=>trace([run,run,{...slow,presentedMs:slow.presentedMs.concat(extra)}]),/Extra presentations/)
}
// Twenty intervals. Rank 19 is the first interval unless a second stall
// displaces it. Keep the final stall intact even when it crosses 120 s.
function boundary(first,second=20){
  return {...run,presentedMs:[0,first,...Array.from({length:18},(_,i)=>first+second+i*20),120100]}
}
const edge=trace([boundary(33.3),boundary(33.30001),boundary(33.3,50)])
assert.deepEqual(edge.map(x=>x.p95),[33.3,33.30001,50])
assert.deepEqual(edge.map(x=>x.withinTarget),[true,false,false])
console.log('PASS synthetic study scoring thresholds, missing results, and interval validation')
