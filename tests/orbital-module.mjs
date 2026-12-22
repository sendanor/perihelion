import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'

// These two kernels have no host imports. Reopen compiled bytes for cold
// tests, including a WATTLE build supplied by the environment.
export async function orbitalModule(name,external){
  const output=external || 'build/'+name+'.wasm'
  if(!external){
    const sibling='../watt/target/debug/watt'
    const cli=process.env.WATT || (existsSync(sibling)?sibling:'watt')
    const run=(...args)=>execFileSync(cli,args,{stdio:'inherit',
      env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}})
    mkdirSync('build',{recursive:true})
    const src='src/'+name+'.watt'
    run('lint','--style','--strict',src)
    run('test',src,'--coverage')
    run('build',src,'-o',output)
  }
  const module=await WebAssembly.compile(readFileSync(output))
  return ()=>new WebAssembly.Instance(module).exports
}
