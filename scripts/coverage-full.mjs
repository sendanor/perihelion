// Optional full campaign diagnostic. Run from the repository root with
// node scripts/coverage-full.mjs. Only build/full-lines contains probes.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import {statements} from './statements.mjs'
import {checkLines} from './check-lines.mjs'

const root = resolve('build/full-lines')
const sibling = '../watt/target/debug/watt'
const cli = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const env = { ...process.env, WATT: cli.includes('/') ? resolve(cli) : cli,
  DESCENT_WASM:'build/game.wasm', FOOTPRINT_WASM:'build/game.wasm' }
delete env.GAME_WASM
delete env.ASCENT_WASM
delete env.INTERCEPT_WASM
const run = args => execFileSync(process.execPath, args, {cwd:root,env,stdio:'inherit'})

const meter = statements(id => {
  const slot = '$qa'+(id>>>5), mask = 1<<(id&31)
  return '(global.set '+slot+' (i32.or (global.get '+slot+') (i32.const '+mask+')))'
})

mkdirSync(root+'/build',{recursive:true})
for (const folder of ['scripts','src','web','LICENSE']) cpSync(folder,root+'/'+folder,{recursive:true})
for (const file of readdirSync('src').sort()) {
  if (!file.endsWith('.watt') || ['flight.watt','controller.watt','samples.watt','ephemeris.watt','transfer.watt','gravity.watt','traffic.watt','jurisdiction.watt'].includes(file)) continue
  writeFileSync(root+'/src/'+file,meter.measure(file.slice(0,-5),readFileSync('src/'+file,'utf8')))
}
const count=meter.count
env.LINE_COUNT=String(count)
const hit=new Uint32Array(Math.ceil(count/32))
const declarations=Array.from(hit,(_,i)=>'(global $qa'+i+' (export "qa'+i+'") (mut i32) (i32.const 0))').join('\n')
const sim=root+'/src/sim.watt'
const source=readFileSync(sim,'utf8').trimEnd()
assert.ok(source.endsWith(')'))
writeFileSync(sim,source.slice(0,-1)+'\n'+declarations+')\n')
console.log('Measuring',count,'statement lines in',meter.size,'files with',hit.length,'globals')
run(['scripts/build.mjs','--ledgers','--full-lines'])
// Use the original pure intercept module as the independent patrol oracle.
cpSync('src',root+'/src',{recursive:true})
run([resolve('tests/link.mjs'),'--instrumented'])

// Include tests of the linked game and ledger, plus the two surface
// libraries on the linked game. No probes in standalone compiler suites.
const commands=JSON.parse(readFileSync('package.json','utf8')).scripts.test.split(' && ')
const tests=['descent','footprint'].map(name=>['tests/'+name+'.mjs'])
for(const command of commands){
  const [node,file,...args]=command.split(' ')
  if (['scripts/build.mjs','tests/assets.mjs','tests/compact.mjs','tests/statements.mjs','tests/edges.mjs','tests/ephemeris.mjs','tests/transfer.mjs','tests/gravity.mjs','tests/traffic.mjs','tests/jurisdiction.mjs','tests/link.mjs','tests/duel.mjs','tests/strata.mjs','tests/icepath.mjs','tests/coverage-thresholds.mjs','tests/surface-coverage.mjs'].includes(file)) continue
  assert.ok(node==='node' && /^tests\/[\w-]+\.mjs$/.test(file),command)
  tests.push([file,...args])
}
for(const [file,...args] of tests){
  run(['--import',resolve('scripts/collect-full.mjs'),resolve(file),...args])
  const data=readFileSync(root+'/build/hits.bin')
  assert.equal(data.byteLength,hit.byteLength)
  const words=new Uint32Array(data.buffer,data.byteOffset,hit.length)
  words.forEach((v,i)=>{hit[i]|=v})
}
const report=meter.report(id=>hit[id>>>5] & (1<<(id&31)))
for(const [name,row] of Object.entries(report)) console.log(name,row.covered+'/'+row.total)
writeFileSync(root+'/coverage.json',JSON.stringify(report,null,2))
const covered=Object.values(report).reduce((sum,row)=>sum+row.covered,0)
console.log(tests.length,'tests,',covered+'/'+count,'selected statement lines in',meter.size,'files')
checkLines(report)
