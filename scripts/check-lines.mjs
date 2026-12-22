// The report always includes the uncovered statements. A new missed line
// fails this diagnostic even if another module gains coverage in the same run.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Scope exceptions to a specific function and source, once per statement.
// See docs/verification.md for reachability and conditions for retesting.
const defensive=[
  ['echo','echo_end','(i32.const 0))'],
  ['relay','relay_bind','(i32.const -1))'],
  ['lander','land_launch','(memory.fill (global.get $position) (i32.const 0) (i32.const 128))'],
  ['lander','land_launch','(global.set $warning (i32.const 7148000)) return))']
]
export function checkLines(report){
  const remaining=defensive.slice()
  const gaps=[]
  for(const [name,{missed}] of Object.entries(report)){
    if(!missed.length)continue
    const lines=readFileSync('src/'+name+'.watt','utf8').split('\n')
    for(const n of missed){
      const func=lines.slice(0,n).findLast(line=>/^\s*\(func\s/.test(line))?.trim().split(/\s+/)[1]
      const text=lines[n-1].trim()
      const i=remaining.findIndex(([file,fn,code])=>file===name && '$'+fn===func && code===text)
      if(i<0)gaps.push(name+'.watt:'+n+' '+text)
      else {
        remaining.splice(i,1)
        console.log('Unreached guard',name+'.watt:'+n,func)
      }
    }
  }
  assert.deepEqual(gaps,[],'New untested statements. Review build/full-lines/coverage.json')
}
