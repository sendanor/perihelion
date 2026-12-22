// Optional full campaign diagnostic. Run from the repository root with
// node scripts/coverage-full.mjs. Only build/full-lines contains probes.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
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

// Same selection as coverage.mjs. Count one hit per source line that starts
// a folded statement in a function or control body. Omit inline tests,
// declarations, nested operands and standalone stack tokens.
const bodies = new Set(['func','loop','block','then','else'])
const skip = new Set(['test','local','param','result','export','import','type'])
const ids = new Map()
let count = 0
function measure(name, source) {
  let start=0, line=1, out='', last=0
  const stack=[], rows=new Map()
  ids.set(name, rows)
  for(const match of source.matchAll(/;;[^\n]*|\(;[^]*?;\)|"(?:\\.|[^"\\])*"|\(\s*([^\s()]+)|\)/g)){
    const [token,op]=match
    if(token===')'){stack.pop();continue}
    if(!op)continue
    for(;start<match.index;start++) if(source[start]==='\n') line++
    if(stack.includes('func') && bodies.has(stack.at(-1)) && !skip.has(op)){
      if(!rows.has(line)) rows.set(line,count++)
      const id=rows.get(line), slot='$qa'+(id>>>5), mask=1<<(id&31)
      out+=source.slice(last,match.index)+'(global.set '+slot+' (i32.or (global.get '+slot+') (i32.const '+mask+'))) '
      last=match.index
    }
    stack.push(op)
  }
  assert.equal(stack.length,0,name)
  return out+source.slice(last)
}

mkdirSync(root+'/build',{recursive:true})
for (const folder of ['scripts','src','web','LICENSE']) cpSync(folder,root+'/'+folder,{recursive:true})
for (const file of readdirSync('src').sort()) {
  if (!file.endsWith('.watt') || ['flight.watt','controller.watt','samples.watt','ephemeris.watt','transfer.watt','gravity.watt'].includes(file)) continue
  writeFileSync(root+'/src/'+file,measure(file.slice(0,-5),readFileSync('src/'+file,'utf8')))
}
env.LINE_COUNT=String(count)
const hit=new Uint32Array(Math.ceil(count/32))
const declarations=Array.from(hit,(_,i)=>'(global $qa'+i+' (export "qa'+i+'") (mut i32) (i32.const 0))').join('\n')
const sim=root+'/src/sim.watt'
const source=readFileSync(sim,'utf8').trimEnd()
assert.ok(source.endsWith(')'))
writeFileSync(sim,source.slice(0,-1)+'\n'+declarations+')\n')
console.log('Measuring',count,'statement lines in',ids.size,'files with',hit.length,'globals')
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
  if (['scripts/build.mjs','tests/assets.mjs','tests/compact.mjs','tests/edges.mjs','tests/ephemeris.mjs','tests/transfer.mjs','tests/gravity.mjs','tests/link.mjs','tests/duel.mjs','tests/strata.mjs','tests/icepath.mjs','tests/coverage-thresholds.mjs','tests/surface-coverage.mjs'].includes(file)) continue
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
const report={}
let covered=0
for(const [name,rows] of ids){
  const missed=[]
  for(const [line,id] of rows) if(!(hit[id>>>5] & (1<<(id&31)))) missed.push(line)
  report[name]={total:rows.size,covered:rows.size-missed.length,missed}
  covered+=report[name].covered
  console.log(name,report[name].covered+'/'+rows.size)
}
writeFileSync(root+'/coverage.json',JSON.stringify(report,null,2))
console.log(tests.length,'tests,',covered+'/'+count,'selected statement lines in',ids.size,'files')
checkLines(report)
