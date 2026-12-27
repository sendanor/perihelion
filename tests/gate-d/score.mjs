// Judge only after both observations. Missing participants stay in the denominator.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createInterface} from 'node:readline/promises'
import assert from 'node:assert/strict'
import {roster,phases,questions,paired,digest,expected,requiredActions} from './protocol.mjs'

// TODO(GD): Study. Score paired parked and offline answers from the same five novices.
export async function score(folder,practice,judge){
  const marks={}
  for(const [id,[name,width,height,touch]] of Object.entries(roster)){
    const path=join(folder,id,'session.json')
    if(!existsSync(path))continue
    const row=JSON.parse(readFileSync(path))
    assert.equal(row.dry,practice,'Never mix real sessions and rehearsals')
    assert.deepEqual([row.id,row.name,row.width,row.height,row.touch],[id,name,width,height,touch])
    if(!row.finished)continue
    const start=expected(id,false),landed=expected(id,true)
    assert.deepEqual(row.start,start)
    assert.deepEqual(row.answers.map(a=>a.phase),phases)
    marks[id]=[]
    for(const entry of row.answers){
      assert.deepEqual(entry.before,entry.phase==='parked'?start:landed,'Wrong pre-Continue evidence')
      assert.deepEqual(entry.checkpoint,landed,'Wrong landing evidence')
      assert(Array.isArray(entry.actions)&&requiredActions.every(n=>entry.actions.includes(n)),'Missing landing action')
      assert.equal(entry.image,digest(readFileSync(join(folder,id,entry.phase+'.png'))))
      assert.equal(entry.responses.length,3)
    }
    for(const entry of row.answers){
      for(const [i,{reply,assisted}] of entry.responses.entries()){
        marks[id].push(assisted===false&&!!reply.trim()&&await judge(id,entry.phase,name,questions[i],reply))
      }
    }
  }
  const result=paired(marks)
  writeFileSync(join(folder,practice?'synthetic.json':'scores.json'),JSON.stringify({practice,marks,result},null,2)+'\n',{flag:'wx',mode:0o600})
  return result
}

if(import.meta.main){
  const [folder,mode]=process.argv.slice(2)
  const practice=mode==='--practice'
  assert(folder&&(practice||!mode),'Supply a private cohort directory [--practice]')
  if(practice)console.log('Synthetic practice only')
  const terminal=createInterface({input:process.stdin,output:process.stdout})
  try{
    console.log(await score(folder,practice,async(id,phase,name,question,reply)=>{
      console.log(id,phase,name,question,JSON.stringify(reply))
      return await terminal.question('Correct according to the operator rubric? [y/N] ')==='y'
    }))
  }finally{terminal.close()}
}
