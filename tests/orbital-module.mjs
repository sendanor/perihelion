import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'

const sibling='../watt/target/debug/watt'
const cli=process.env.WATT || (existsSync(sibling)?sibling:'watt')
const env={...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}

// Keep strict typed lint in the fresh run. The same compiler process can
// check all eight sources, but each must return its own clean report.
export function lintOrbitals(names){
  mkdirSync('build',{recursive:true})
  const files=names.map(name=>'src/'+name+'.watt')
  const sources=new Map(files.map(file=>[file,readFileSync(file)]))
  const result=spawnSync(cli,['lint','--batch','--style','--strict','--json','--',...files],
    {stdio:['ignore','pipe','inherit'],env,encoding:'utf8'})
  if(result.error)throw result.error
  const lines=result.stdout.trimEnd().split(/\r?\n/)
  if(result.status!==0 || lines.length!==files.length)
    throw Error('Orbital lint failed or incomplete\n'+result.stdout)
  for(const [i,line] of lines.entries()){
    const report=JSON.parse(line)
    if(Object.hasOwn(report,'error') || report.omitted!==0 ||
      !Array.isArray(report.diagnostics) || report.diagnostics.length)
      throw Error(files[i]+' failed strict lint\n'+line)
  }
  return name=>buildOrbital(name,sources)
}

async function buildOrbital(name,linted){
  mkdirSync('build',{recursive:true})
  const src='src/'+name+'.watt', output='build/'+name+'.wasm'
  // Only transfer imports another source. Unknown dependencies bypass reuse.
  const {unitRunner}=await import('../scripts/unit-cache.mjs')
  const libraries=name==='transfer'?['ephemeris.watt']:[]
  const cache=unitRunner(cli,env,process.argv.slice(2),libraries)
  if(linted){
    for(const file of [src,...libraries.map(lib=>'src/'+lib)]){
      if(!linted.has(file) || !readFileSync(file).equals(linted.get(file)))
        throw Error(file+' changed after lint')
    }
  }else cache.run('lint',src,['lint','--style','--strict',src])
  execFileSync(cli,['test',src,'--coverage'],{stdio:'inherit',env})
  cache.run('build',src,['build',src,'-o',output],{output})
  if(cache.stats.hits)console.error('Sunwake WATT cache',name,cache.stats.hits,'of 2 lint/build hits')
  return output
}

// These kernels have no host imports. Reopen compiled bytes for cold
// tests, including a WATTLE build supplied by the environment.
export async function orbitalModule(name,external){
  const output=external || await buildOrbital(name)
  const module=await WebAssembly.compile(readFileSync(output))
  return ()=>new WebAssembly.Instance(module).exports
}
