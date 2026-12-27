import {readFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {digest,pins,verified} from './protocol.mjs'

const [dist,cases,out]=process.argv.slice(2)
if(!out)throw Error('Usage: node tests/gate-d/pack.mjs DIST CAPTURES NEW_DIRECTORY')
const source=name=>name.startsWith('dist/')?dist:cases
for(const [name,hash] of Object.entries(pins)){
  if(digest(readFileSync(join(source(name),name.split('/')[1])))!==hash)throw Error('Wrong source '+name)
}
mkdirSync(out)
for(const dir of ['dist','cases','scripts','tests','tests/gate-d'])mkdirSync(join(out,dir))
for(const name of Object.keys(pins)){
  copyFileSync(join(source(name),name.split('/')[1]),join(out,name))
  verified(out,name)
}
for(const file of ['../../scripts/test-scratch.mjs','../save-envelope.mjs','pins.json','protocol.mjs','run.mjs','score.mjs','checks.mjs','README.md']){
  copyFileSync(new URL(file,import.meta.url),join(out,file==='README.md'?file:'tests/gate-d/'+file))
}
