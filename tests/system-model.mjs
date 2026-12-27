// One isolated memory. Assemble the same source modules as the game
// without linking the test driver or its memory addresses into the release.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {assemble} from '../scripts/sources.mjs'
const sibling='../watt/target/debug/watt'
const cli=process.env.WATT||(existsSync(sibling)?sibling:'watt')
const files=['src/system-body.watt','src/system-epoch.watt','src/system-frame.watt','src/gravity.watt','src/system-flight.watt','tests/system-probe.watt']
const {source}=assemble(files)
const header=readFileSync(files[0],'utf8').split('\n').slice(0,2).join('\n')
const name='build/system-flight'
mkdirSync('build',{recursive:true})
for(const lib of ['ephemeris','traffic'])copyFileSync('src/'+lib+'.watt','build/'+lib+'.watt')
writeFileSync(name+'.watt',header+'\n(module\n'+source+'\n  (memory (export "memory") 1 1)\n)\n')
for(const args of [['lint','--strict'],['test'],['build','-o',name+'.wasm']]){
  execFileSync(cli,[args[0],name+'.watt',...args.slice(1)],{stdio:'inherit'})
}
await import('./system-flight.mjs')
await import('./system-epoch.mjs')
const {checkReturns}=await import('./system-return.mjs')
checkReturns()
await import('./system-approach.mjs')
