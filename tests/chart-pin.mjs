import assert from 'node:assert/strict'
import {textRuns} from './game-io.mjs'

// Read the last drawn chart before departure. The three body-fixed coordinates
// in flight retain all 24 bytes, even though the panel shows whole metres.
export function chartPin(g){
  const pin=new Float64Array(g.memory.buffer,7338960,3).slice()
  const runs=textRuns(g),label=runs.indexOf('BODY XYZ M')
  assert.notEqual(label,-1,'missing chart coordinates')
  const expected=Array.from(pin).flatMap(m=>{
    // WAT f64.nearest rounds half metres to even, then the HUD emits the sign.
    const lower=Math.floor(m)
    const n=m-lower===0.5 && lower%2===0 ? lower : Math.round(m)
    return n<0 ? ['-',String(-n)] : [String(n)]
  })
  assert.deepEqual(runs.slice(label+1,label+1+expected.length),expected,'signed BODY XYZ M')
  return pin
}
