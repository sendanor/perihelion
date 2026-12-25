// Local scoring only. No participants or measurements are bundled.
import { readFileSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export function assign(arms, size=20) {
  assert.ok(['pulse','satellite'].includes(arms))
  assert.ok(Number.isInteger(size) && size>=20)
  const control=arms==='pulse'?'plain':'direct'
  const deck=Array(size).fill(control).concat(Array(size).fill(arms))
  for(let i=deck.length-1;i>0;i--){
    const j=randomInt(i+1)
    const tmp=deck[i]
    deck[i]=deck[j]
    deck[j]=tmp
  }
  return deck.map((arm,i)=>({slot:i+1,arm,completed:null,explained:null}))
}

export function score(rows, intervention) {
  assert.ok(['pulse','satellite'].includes(intervention))
  const arms=[intervention==='pulse'?'plain':'direct',intervention]
  const totals=arms.map(arm=>({arm,n:0,completed:0,explained:0}))
  for(const [index,row] of rows.entries()){
    assert.equal(row.slot,index+1,'Keep all assigned slots in order')
    const group=totals[arms.indexOf(row.arm)]
    assert.ok(group,'Unexpected arm')
    group.n++
    for(const field of ['completed','explained']){
      assert.ok([true,false,null].includes(row[field]),'Use true, false or null')
      if(row[field])group[field]++
    }
  }
  assert.ok(totals.every(g=>g.n>=20),'At least 20 assigned in each arm')
  const [a,b]=totals
  const misses=[],declines=[]
  for(const field of ['completed','explained']){
    if(4*a[field]<3*a.n)misses.push(field)
    if(100*(a[field]*b.n-b[field]*a.n)>=15*a.n*b.n)declines.push(field)
  }
  return {totals,baselineBelowTarget:misses,requiresSimplificationAndRetest:declines}
}

export function trace(runs){
  assert.equal(runs.length,3)
  return runs.map(({presentedMs,peakWasmBytes,peakBrowserBytes,warmupMs})=>{
    assert.ok(Number.isFinite(warmupMs) && warmupMs>=10000)
    assert.ok(Number.isSafeInteger(peakWasmBytes) && peakWasmBytes>0)
    assert.ok(Number.isSafeInteger(peakBrowserBytes) && peakBrowserBytes>0)
    assert.ok(presentedMs.length>=2 && presentedMs.every(Number.isFinite))
    const times=presentedMs.slice(1).map((t,i)=>t-presentedMs[i])
    assert.ok(times.every(x=>Number.isFinite(x) && x>0))
    assert.ok(presentedMs.at(-1)-presentedMs[0]>=120000,'Incomplete run')
    assert.ok(presentedMs.at(-2)-presentedMs[0]<120000,'Extra presentations after measurement window')
    times.sort((a,b)=>a-b)
    const p95=times[Math.ceil(times.length*.95)-1]
    return {intervals:times.length,p95,peakWasmBytes,peakBrowserBytes,
      withinTarget:p95<=33.3 && peakWasmBytes<=32*1024*1024}
  })
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,command,arm,file]=process.argv
  const read=p=>JSON.parse(readFileSync(p,'utf8'))
  assert.ok(['assign','score','trace'].includes(command))
  const result=command==='assign'?assign(arm):command==='score'?score(read(file),arm):trace(read(arm))
  console.log(JSON.stringify(result,null,2))
}
