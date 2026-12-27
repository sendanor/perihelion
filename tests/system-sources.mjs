// Perturb the input to the isolated calculation only. The fifth row is a
// duplicate force at the existing moon centre, after two massless records.
// Nothing in the integrator or orbit solver may depend on two force rows.
import {strict as assert} from 'node:assert'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {createBuildScratch} from '../scripts/test-scratch.mjs'
import {reference} from './system-flight.mjs'

export function checkSources(cli){
  const original=readFileSync('build/system-flight.watt','utf8')
  const five=original.replace('(func $sys_catalog_size (result i32) (i32.const 4))',
    '(func $sys_catalog_size (result i32) (i32.const 5))')
  const second=five.replace('(block $giant',
    '(if (i32.eq (local.get $body) (i32.const 5)) (then (local.set $body (i32.const 2))))\n    (block $giant')
  assert.notEqual(five,original)
  assert.notEqual(second,five)
  const scratch=createBuildScratch('row')
  try{
    // Keep the whole probe, including system-model's import-source neighbours,
    // inside one owned directory. Never create a sibling in the shared build.
    for(const lib of ['ephemeris','traffic','impact','flight'])
      copyFileSync('build/'+lib+'.watt',scratch.dir+'/'+lib+'.watt')
    const source=scratch.dir+'/probe.watt',binary=scratch.dir+'/probe.wasm'
    function trial(text){
      writeFileSync(source,text)
      execFileSync(cli,['build',source,'-o',binary],{stdio:['inherit','inherit','inherit',scratch.fd]})
      return new WebAssembly.Instance(new WebAssembly.Module(readFileSync(binary))).exports
    }
    const g=trial(second)
    assert.equal(g.system_source_count(),3)
    const memory=Buffer.from(g.memory.buffer)
    memory.fill(0x5a)
    const ship=new Float64Array(g.memory.buffer,192,6)
    const input=[42000,-7000,6800,-2,8,3], impulse=[0.25,0.125,-1], e=575999n
    ship.set(input)
    const start=Buffer.from(memory)
    assert.equal(g.system_step(191,e,...impulse),0)
    assert(memory.equals(start))
    assert.equal(g.system_step(192,e,...impulse),1)
    assert(memory.subarray(64,128).equals(memory.subarray(128,192)))
    assert(memory.subarray(240).equals(start.subarray(240)))
    const expected=reference(input,e,impulse,[1,2,2])
    ship.forEach((v,i)=>assert(Math.abs(v-expected[i])<(i<3?1e-9:1e-11)))
    assert(Math.abs(ship[5]-reference(input,e,impulse)[5])>1e-8)
    for(const text of [five,second.replace('f64.const 150000000 f64.const 10000','f64.const 150000000 f64.const 0')]){
      const bad=trial(text)
      const bytes=Buffer.from(bad.memory.buffer)
      bytes.fill(0x39)
      assert.equal(bad.system_source_count(),-1)
      assert.equal(bad.system_step(192,e,...impulse),0)
      assert(bytes.every(b=>b===0x39))
    }
    console.log('PASS third force after two massless rows, exact scratch boundary, absent row and invalid radius')
  }finally{
    scratch.close()
  }
}
