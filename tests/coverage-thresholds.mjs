// The success paths run in build, edges, intercept and strata. Prove a
// genuinely uncovered statement fails independently of assertion results.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
const sibling='../watt/target/debug/watt'
const watt=process.env.WATT || (existsSync(sibling)?sibling:'watt')
const disk=process.argv[2]==='--wattle'?process.argv[3]:null
if(process.argv.length>2)assert.ok(disk,'Usage: node tests/coverage-thresholds.mjs [--wattle DISK]')
const env={...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
function check(path,status){
  const stdio=['ignore','pipe','pipe']
  let args=['test',path,'--coverage']
  if(disk){
    const file=path.split('/').at(-1)
    execFileSync(watt,['disk','put',disk,file,path],{env,stdio})
    args=['run','--shell','--disk',disk,'watt.wasm','--','--compiler','compiler.wasm','test',file,'--coverage']
  }
  const run=spawnSync(watt,args,{encoding:'utf8',env,stdio})
  if(run.error)throw run.error
  const log=run.stdout+run.stderr
  assert.equal(run.status,status,log)
  assert.ok(!log.includes('FAIL test_'),log)
  return log
}
for(const [name,count] of Object.entries({controller:4,flight:17,samples:18,intercept:28,'strata-check':86,'icepath-check':138,'footprint-check':83,'descent-check':116})){
  const path=(name.endsWith('-check')?'build/':'src/')+name+'.watt'
  const source=readFileSync(path,'utf8').trimEnd()
  if(disk){
    const result=check(path,0)
    assert.ok(result.includes('PASS coverage '+count+'/'+count+' lines, missing []'),result)
  }
  assert.match(source,/^;; @coverage lines >= 100%$/m)
  assert.ok(source.endsWith(')'))
  const file='build/'+name+'-miss.watt'
  const altered=source.slice(0,-1)+'\n  (func (export "uncovered") (result i32) (i32.const 0))\n)\n'
  writeFileSync(file,altered)
  const log=check(file,1)
  const line=altered.split('\n').findIndex(s=>s.includes('"uncovered"'))+1
  assert.ok(log.includes('FAIL coverage '+count+'/'+(count+1)+' lines, missing ['+line+']'),log)
  console.log('PASS',name,'rejects uncovered statement on line',line)
}

// Keep a scalar import ABI but reject swapping two same-width arguments
// inside the typed interpolation kernel, before any pixels are produced.
const samples=readFileSync('src/samples.watt','utf8')
const wrong=samples.replace('(wrap $Weight (local.get $f))','(wrap $Sample (local.get $f))')
assert.notEqual(wrong,samples)
writeFileSync('build/wrong-sample.watt',wrong)
assert.match(check('build/wrong-sample.watt',2),/TYPE_MISMATCH/)
console.log('PASS interpolating with a sample in place of a weight fails at compile time')
