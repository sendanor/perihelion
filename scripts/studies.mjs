// Local scoring only. No participants or measurements are bundled.
import { readFileSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// TODO(S02): Study. Measure first delivery and causal understanding in both groups.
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

// TODO(081): Study. Record the decisions after S02 and S03, keeping both scores separate.
// TODO(S03): Study. Compare direct and delegated observations and record voluntary return trips.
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

// Perfetto ts values can exceed the exact JSON number range. Keep decimal
// strings as integers. Accept legacy milliseconds only if they round-trip
// at nanosecond resolution and adjacent nanoseconds remain distinguishable.
// TODO(GE): Study. Measure the pad return on the Pi using verified surface presentation times.
function presentationTimes(ms,ns){
  assert.ok((ms===undefined)!==(ns===undefined),'Supply exactly one timestamp series')
  const stamps=ms??ns
  assert.ok(Array.isArray(stamps)&&stamps.length>=2)
  return Array.from(stamps,t=>{
    if(ns!==undefined){
      assert.ok(typeof t==='string'&&/^(0|[1-9][0-9]*)$/.test(t),'Use decimal nanosecond strings')
      return BigInt(t)
    }
    const n=Math.round(t*1e6)
    assert.ok(Number.isSafeInteger(n)&&n>=0&&n/1e6===t&&(n-1)/1e6!==t&&(n+1)/1e6!==t,
      'Use presentedNs for imprecise millisecond timestamps')
    return BigInt(n)
  })
}

// TODO(S01): Study. Score three complete original B compositor traces on the reference Pi.
export function trace(runs){
  assert.equal(runs.length,3)
  return runs.map(({presentedMs,presentedNs,peakWasmBytes,peakBrowserBytes,warmupMs})=>{
    assert.ok(Number.isFinite(warmupMs) && warmupMs>=10000)
    assert.ok(Number.isSafeInteger(peakWasmBytes) && peakWasmBytes>0)
    assert.ok(Number.isSafeInteger(peakBrowserBytes) && peakBrowserBytes>0)
    const stamps=presentationTimes(presentedMs,presentedNs)
    const times=stamps.slice(1).map((t,i)=>t-stamps[i])
    assert.ok(times.every(x=>x>0n),'Expected increasing presentation timestamps')
    assert.ok(stamps.at(-1)-stamps[0]>=120000000000n,'Incomplete run')
    assert.ok(stamps.at(-2)-stamps[0]<120000000000n,'Extra presentations after measurement window')
    times.sort((a,b)=>a<b?-1:a>b?1:0)
    const p95Ns=times[Math.ceil(times.length*95/100)-1]
    return {intervals:times.length,p95:Number(p95Ns)/1e6,p95Ns:String(p95Ns),peakWasmBytes,peakBrowserBytes,
      withinTarget:p95Ns<=33300000n && peakWasmBytes<=32*1024*1024}
  })
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,command,arm,file]=process.argv
  const read=p=>JSON.parse(readFileSync(p,'utf8'))
  assert.ok(['assign','score','trace'].includes(command))
  const result=command==='assign'?assign(arm):command==='score'?score(read(file),arm):trace(read(arm))
  console.log(JSON.stringify(result,null,2))
}
