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
const runs=[run,{...run,peakWasmBytes:33554433},{...run,presentedMs:run.presentedMs.map(t=>2*t)}]
assert.deepEqual(trace(runs).map(r=>r.withinTarget),[true,false,false])
assert.throws(()=>trace(runs.slice(0,2)))
assert.throws(()=>trace([run,run,{...run,presentedMs:[0,0,120000]}]))
console.log('PASS synthetic study scoring thresholds, missing results, and interval validation')
