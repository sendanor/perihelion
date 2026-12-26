import {paired,verified,inspect,roster,filename} from './protocol.mjs'
import assert from 'node:assert/strict'
const full=Array(6).fill(true)
const four={P1:full,P2:full,P3:full,P4:full}
assert.deepEqual(paired(four),{counts:[4,4],complete:4,assigned:5,thresholdMet:true})
const split={...four,P4:[true,true,true,false,true,true],P5:[false,true,true,true,true,true]}
assert.deepEqual(paired(split),{counts:[4,4],complete:3,assigned:5,thresholdMet:false})
for(let i=0;i<6;i++)assert.equal(paired({...four,P1:full.with(i,false)}).thresholdMet,false)
for(const id of Object.keys(roster)){
  const start=verified('.',filename(id))
  inspect(id,start,false)
  assert.throws(()=>inspect(id,start,true),/Wrong checkpoint/)
  start[100]^=1
  assert.throws(()=>inspect(id,start,false),/Wrong checkpoint/)
}
console.log('PASS synthetic paired scoring and wrong checkpoint rejection')

// Exercise the actual operator scoring process with a disposable transcript.
import {score} from './score.mjs'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {digest,phases,expected} from './protocol.mjs'
const tmp=mkdtempSync(join(tmpdir(),'gate-d-synthetic-'))
try{
  const path=join(tmp,'P1')
  mkdirSync(path)
  const [name,width,height,touch]=roster.P1
  const answers=phases.map(phase=>{
    writeFileSync(join(path,phase+'.png'),'mock')
    return {phase,before:expected('P1',phase==='reopened'),checkpoint:expected('P1',true),
      actions:[938,936,998],image:digest('mock'),responses:[
      {reply:phase==='parked'?'synthetic':'',assisted:false},
      {reply:'prompted',assisted:true},{reply:'  ',assisted:false}]}
  })
  const original={
    id:'P1',dry:true,name,width,height,touch,start:expected('P1',false),finished:true,answers
  }
  const store=row=>writeFileSync(join(path,'session.json'),JSON.stringify(row))
  for(const phase of [0,1]){
    for(const change of [
      a=>a.before=expected('P1',phase===0),
      a=>a.checkpoint=original.start,
      ...['site','paid','built','tick','sha256'].map(key=>a=>a.checkpoint[key]=null),
      ...[936,938,998].map(id=>a=>a.actions=a.actions.filter(n=>n!==id))
    ]){
      const altered=structuredClone(original)
      change(altered.answers[phase])
      store(altered)
      await assert.rejects(score(tmp,true,()=>assert.fail('Reached grading')),/Wrong pre-Continue|Wrong landing|Missing landing action/)
    }
  }
  store(original)
  await assert.rejects(score(tmp,false),/Never mix/)
  await score(tmp,true,async()=>true)
  const {marks,result}=JSON.parse(readFileSync(join(tmp,'synthetic.json')))
  assert.deepEqual(marks.P1,[true,false,false,false,false,false])
  assert.equal(result.complete,0)
  assert.equal(result.assigned,5)
  console.log('PASS 20 inconsistent records rejected, isolated operator scoring, assisted, missing and blank controls')
}finally{rmSync(tmp,{recursive:true,force:true})}
