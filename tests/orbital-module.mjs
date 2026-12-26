import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'

// These kernels have no host imports. Reopen compiled bytes for cold
// tests, including a WATTLE build supplied by the environment.
export async function orbitalModule(name,external){
  const output=external || 'build/'+name+'.wasm'
  if(!external){
    const sibling='../watt/target/debug/watt'
    const cli=process.env.WATT || (existsSync(sibling)?sibling:'watt')
    const env={...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
    mkdirSync('build',{recursive:true})
    const src='src/'+name+'.watt'
    // Only transfer imports another source. Unknown dependencies bypass reuse.
    const {unitRunner}=await import('../scripts/unit-cache.mjs')
    const libraries=name==='transfer'?['ephemeris.watt']:[]
    const cache=unitRunner(cli,env,process.argv.slice(2),libraries)
    cache.run('lint',src,['lint','--style','--strict',src])
    execFileSync(cli,['test',src,'--coverage'],{stdio:'inherit',env})
    cache.run('build',src,['build',src,'-o',output],{output})
    if(cache.stats.hits)console.error('Sunwake WATT cache',name,cache.stats.hits,'of 2 lint/build hits')
  }
  const module=await WebAssembly.compile(readFileSync(output))
  return ()=>new WebAssembly.Instance(module).exports
}
