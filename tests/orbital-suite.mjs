// Keep the JS checks in separate processes so each releases its Wasm and
// compiler buffers before the next test. Standalone commands still work.
import {execFileSync} from 'node:child_process'
import {lintOrbitals} from './orbital-module.mjs'

const names=['ephemeris','transfer','gravity','flyby','traffic','jurisdiction','radiopath','impact']
const input=name=>name.toUpperCase()+'_WASM'
const fresh=process.env.SUNWAKE_CACHE==='0' && names.every(name=>!process.env[input(name)])
const build=fresh && lintOrbitals(names)
for(const name of names){
  const env={...process.env}
  if(fresh)env[input(name)]=await build(name)
  execFileSync(process.execPath,['tests/'+name+'.mjs',...process.argv.slice(2)],{stdio:'inherit',env})
}
