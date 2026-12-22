// Diagnostic build only. Count distinct source lines beginning executable
// statements in function and control bodies, before stack-syntax lowering.
// Exclude declarations, operands, inline tests and standalone stack tokens.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const root=resolve('build/lines')
const cli=process.env.WATT || '../watt/target/debug/watt'
const env={...process.env,WATT:cli.includes('/')?resolve(cli):cli}
delete env.GAME_WASM
const files=['sim','frontier','manifest','convoy','voyage','quarry','calendar','legacy','refit','records','foundry','passage','flotilla','tides','guild','watch','ascent','descent','footprint','siteworks','lander','trail','base','pilot','clearance','duel','shipyard','register','fitters','customs','dispatch','intercept','strata','icepath','icewalk','echo','traces','storm','underground']
const bodies=new Set(['func','loop','block','then','else'])
const skip=new Set(['test','local','param','result','export','import','type'])
const ids=new Map()
function measure(name,source){
  let start=0,line=1,out='',last=0
  const stack=[]
  for(const match of source.matchAll(/;;[^\n]*|\(;[^]*?;\)|"(?:\\.|[^"\\])*"|\(\s*([^\s()]+)|\)/g)){
    const [token,op]=match
    if(token===')'){stack.pop();continue}
    if(!op)continue
    for(;start<match.index;start++) if(source[start]==='\n') line++
    if(stack.includes('func') && bodies.has(stack.at(-1)) && !skip.has(op)){
      const key=name+':'+line
      if(!ids.has(key)) ids.set(key,ids.size)
      // Use the gap between the coast camera backup and 3D terrain picker.
      assert.ok(ids.size<8000)
      out+=source.slice(last,match.index)+'(i32.store8 (i32.const '+(7292000+ids.get(key))+') (i32.const 1)) '
      last=match.index
    }
    stack.push(op)
  }
  assert.equal(stack.length,0,name)
  return out+source.slice(last)
}

mkdirSync(root+'/build',{recursive:true})
for(const folder of ['scripts','src','web','LICENSE'])cpSync(folder,root+'/'+folder,{recursive:true})
// Keep the patrol oracle free of probes. This pure standalone module
// has no memory. The campaign copy below records the actual hit bytes.
env.INTERCEPT_WASM=resolve(root,'build/intercept-reference.wasm')
execFileSync(cli,['build','src/intercept.watt','-o',env.INTERCEPT_WASM],{env,stdio:'inherit'})
for(const file of files){
  const path=root+'/src/'+file+'.watt'
  writeFileSync(path,measure(file,readFileSync(path,'utf8')))
}
for(const file of ['flight','controller','samples','ephemeris','transfer','gravity']){
  const path='build/'+file+'.json'
  execFileSync(env.WATT,['test','src/'+file+'.watt','--coverage','--report',path],{cwd:root,env,stdio:'inherit'})
  console.log(file,JSON.parse(readFileSync(root+'/'+path)).run.coverage)
}
const run=(args,opts={})=>execFileSync(process.execPath,args,{cwd:root,env,stdio:'inherit',...opts})
run(['scripts/build.mjs','--ledgers','--instrumented'])
run([resolve('tests/link.mjs'),'--instrumented'])
const hit=new Uint8Array(ids.size)
for(const name of ['sim','migration','steering','replay','ui','campaign','recovery','quarry','convoy','calendar','foundry','charter','refit','rover','veil','sight','relay','drift','passage','flotilla','tides','guild','watch','landing','cancel','base','underground','traces','icewalk','sitepreview','beacons','clearance','freeflight','shipyard','intercept','register','fitters','customs','orbits','course','ascent','descent','footprint']){
  run(['--import',resolve('scripts/collect.mjs'),resolve('tests/'+name+'.mjs'),...(name==='shipyard'?['--fixtures']:[])],{env:{...env,ASCENT_WASM:'build/game.wasm',DESCENT_WASM:'build/game.wasm',FOOTPRINT_WASM:'build/game.wasm',LINE_COUNT:String(ids.size)}})
  const flags=readFileSync(root+'/build/hits.bin')
  assert.equal(flags.length,ids.size)
  flags.forEach((v,i)=>{hit[i]|=v})
}
const report={}
for(const name of files){
  const rows=[...ids].filter(([key])=>key.startsWith(name+':'))
  const missed=rows.filter(([,id])=>!hit[id]).map(([key])=>Number(key.split(':')[1]))
  report[name]={total:rows.length,covered:rows.length-missed.length,missed}
  console.log(name,rows.length-missed.length+'/'+rows.length)
}
writeFileSync(root+'/coverage.json',JSON.stringify(report,null,2))
