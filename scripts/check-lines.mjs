// Both diagnostic runners fail on any missed statement. The test ledger
// can supply exceptional inputs without exposing debug actions to players.
import assert from 'node:assert/strict'

export function checkLines(report){
  assert.ok(Object.keys(report).length,'No measured modules')
  for(const [name,{missed,covered,total}] of Object.entries(report)){
    assert.deepEqual(missed,[],name+'.watt untested lines '+missed.join(', '))
    assert.equal(covered,total,name+'.watt statement count')
  }
}
