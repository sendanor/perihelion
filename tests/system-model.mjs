// One isolated memory. Assemble the same source modules as the game
// without linking the test driver or its memory addresses into the release.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {assemble} from '../scripts/sources.mjs'
import {definitions} from './definitions.mjs'
const sibling='../watt/target/debug/watt'
const cli=process.env.WATT||(existsSync(sibling)?sibling:'watt')
const files=['src/system-catalog.watt','src/system-body.watt','src/system-epoch.watt','src/system-frame.watt','src/gravity.watt','src/system-flight.watt','src/system-impact.watt','src/system-admission.watt','tests/system-probe.watt']
const {source}=assemble(files)
// Compile the live casing sweep and the same selector as the flight UI.
const helpers=[
  definitions(cli,'src/collision.watt',['hull_entry','hull_clip','case_clip','mill_casing','haven_bank'],{docs:true}),
  definitions(cli,'src/sim.watt',['sim_length'],{docs:true}),
  definitions(cli,'src/shipyard.watt',['rig_capacity','rig_bus','rig_config'],{docs:true}),
  definitions(cli,'src/overflight.watt',['pass_rate'],{docs:true})
].join('\n')
const header=readFileSync(files[0],'utf8').split('\n').slice(0,2).join('\n')
const name='build/system-flight'
mkdirSync('build',{recursive:true})
for(const lib of ['ephemeris','traffic','impact','flight'])copyFileSync('src/'+lib+'.watt','build/'+lib+'.watt')
writeFileSync(name+'.watt',header+'\n(module\n'+source+'\n'+helpers+'\n  (memory (export "memory") 1 1)\n)\n')
for(const args of [['lint','--strict'],['test'],['build','-o',name+'.wasm']]){
  execFileSync(cli,[args[0],name+'.watt',...args.slice(1)],{stdio:'inherit'})
}
await import('./system-flight.mjs')
await import('./system-epoch.mjs')
const {checkReturns}=await import('./system-return.mjs')
checkReturns()
const {checkAdmission}=await import('./system-admission.mjs')
checkAdmission()
await import('./system-approach.mjs')
const {checkSources}=await import('./system-sources.mjs')
checkSources(cli)
await import('./system-contact.mjs')
