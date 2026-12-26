import {checkLines} from './check-lines.mjs'
import {measuredModules} from './modules.mjs'
// Diagnostic build only. Count distinct source lines beginning executable
// statements in function and control bodies, before stack-syntax lowering.
// Exclude declarations, operands and inline tests. Include bare stack instructions.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import {statements} from './statements.mjs'

const root=resolve('build/lines')
const cli=process.env.WATT || '../watt/target/debug/watt'
const env={...process.env,WATT:cli.includes('/')?resolve(cli):cli}
delete env.GAME_WASM
const files=['sim','frontier','manifest','convoy','voyage','quarry','calendar','legacy','refit','records','foundry','passage','flotilla','tides','guild','watch','ascent','descent','footprint','siteworks','lander','trail','base','pilot','clearance','duel','shipyard','register','fitters','customs','dispatch','intercept','strata','icepath','icewalk','echo','traces','storm','underground']
// Use the gap between the coast camera backup and 3D terrain picker.
const meter = statements(id => {
  assert.ok(id < 5400, "Selected probes reached the berth radio labels")
  return '(i32.store8 (i32.const '+(7292000+id)+') (i32.const 1))'
})

mkdirSync(root+'/build',{recursive:true})
for(const folder of ['scripts','src','web','LICENSE'])cpSync(folder,root+'/'+folder,{recursive:true})
// Keep the patrol oracle free of probes. This pure standalone module
// has no memory. The campaign copy below records the actual hit bytes.
env.INTERCEPT_WASM=resolve(root,'build/intercept-reference.wasm')
execFileSync(cli,['build','src/intercept.watt','-o',env.INTERCEPT_WASM],{env,stdio:'inherit'})
for(const file of files){
  const path=root+'/src/'+file+'.watt'
  writeFileSync(path,meter.measure(file,readFileSync(path,'utf8')))
}
for(const file of measuredModules){
  const path='build/'+file+'.json'
  execFileSync(env.WATT,['test','src/'+file+'.watt','--coverage','--report',path],{cwd:root,env,stdio:'inherit'})
  console.log(file,JSON.parse(readFileSync(root+'/'+path)).run.coverage)
}
const run=(args,opts={})=>execFileSync(process.execPath,args,{cwd:root,env,stdio:'inherit',...opts})
run(['scripts/build.mjs','--ledgers','--instrumented'])
run([resolve('tests/link.mjs'),'--instrumented'])
const hit=new Uint8Array(meter.count)
for(const name of ['sim','migration','steering','photo','replay','ui','campaign','recovery','quarry','convoy','calendar','foundry','charter','refit','rover','veil','sight','relay','drift','passage','flotilla','tides','guild','watch','landing','waypoint','globes','weather','cancel','base','underground','traces','icewalk','sitepreview','beacons','clearance','freeflight','shipyard','intercept','register','fitters','customs','orbits','course','berth','tower','tower-save','defence','mayday','life','distress-report','transmission','collision','movinghit','lock','follow','braking','ascent','descent','footprint']){
  run(['--import',resolve('scripts/collect.mjs'),resolve('tests/'+name+'.mjs'),...(['landing','shipyard','mayday','life'].includes(name)?['--fixtures']:[])],{env:{...env,ASCENT_WASM:'build/game.wasm',DESCENT_WASM:'build/game.wasm',FOOTPRINT_WASM:'build/game.wasm',LINE_COUNT:String(meter.count)}})
  const flags=readFileSync(root+'/build/hits.bin')
  assert.equal(flags.length,meter.count)
  flags.forEach((v,i)=>{hit[i]|=v})
}
const report=meter.report(id=>hit[id])
for(const [name,row] of Object.entries(report)) console.log(name,row.covered+'/'+row.total)
writeFileSync(root+'/coverage.json',JSON.stringify(report,null,2))
checkLines(report)
