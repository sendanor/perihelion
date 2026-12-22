// Run isolated scenarios on the module with no changes to its functions.
// The threshold includes the probe code. Shipping units contain neither.
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const sibling='../watt/target/debug/watt'
const watt=process.env.WATT || (existsSync(sibling)?sibling:'watt')
for(const name of ['footprint','descent']){
  const src=readFileSync('src/'+name+'.watt','utf8').trimEnd()
  assert.ok(src.endsWith(')'))
  const probes=readFileSync('tests/'+name+'-probes.watt','utf8')
  const file='build/'+name+'-check.watt'
  writeFileSync(file,src.slice(0,-1).replace('(module',';; @coverage lines >= 100%\n(module')+'\n'+probes+')\n')
  execFileSync(watt,['test',file,'--coverage'],{stdio:'inherit',
    env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}})
}
