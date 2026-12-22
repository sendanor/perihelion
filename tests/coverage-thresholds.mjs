// The success paths run in build, edges, intercept and strata. Prove a
// genuinely uncovered statement fails independently of assertion results.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const sibling='../watt/target/debug/watt'
const watt=process.env.WATT || (existsSync(sibling)?sibling:'watt')
for(const [name,count] of Object.entries({controller:4,flight:17,intercept:28,'strata-check':86,'footprint-check':83,'descent-check':116})){
  const source=readFileSync((name.endsWith('-check')?'build/':'src/')+name+'.watt','utf8').trimEnd()
  assert.match(source,/^;; @coverage lines >= 100%$/m)
  assert.ok(source.endsWith(')'))
  const file='build/'+name+'-miss.watt'
  const altered=source.slice(0,-1)+'\n  (func (export "uncovered") (result i32) (i32.const 0))\n)\n'
  writeFileSync(file,altered)
  const run=spawnSync(watt,['test',file,'--coverage'],{encoding:'utf8',
    env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}})
  const log=run.stdout+run.stderr
  assert.equal(run.status,1,log)
  const line=altered.split('\n').findIndex(s=>s.includes('"uncovered"'))+1
  assert.ok(log.includes('FAIL coverage '+count+'/'+(count+1)+' lines, missing ['+line+']'),log)
  assert.ok(!log.includes('FAIL test_'),log)
  console.log('PASS',name,'rejects uncovered statement on line',line)
}
