import {masters,original} from './sound-input.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

export const runtime = ['game.wasm','touch.js','title.png','portraits.png','host.js','touch.css']
export const digest = (data, encoding='hex') => createHash('sha256').update(data).digest(encoding)
const sri = data => 'sha256-'+digest(data,'base64')
const stamp = (name, data) => name.replace('.', '.'+digest(data).slice(0,16)+'.')

// Hash a parent only after its children have final names. The same bytes
// must give the same URL even when the version or another branch changes.
export function assets(read) {
  const names = {}, files = new Map(), integrity = {}
  function put(name, data) {
    const path = name==='license.txt' ? name : stamp(name,data)
    names[name]=path
    files.set(path,data)
    integrity[path]=sri(data)
  }
  function rewrite(name, references) {
    let source=read(name).toString()
    for(const child of references){
      if(!source.includes(child))throw Error(name+' has no reference to '+child)
      source=source.replaceAll(child,names[child])
    }
    return source
  }
  put('license.txt',read('license.txt'))
  for(const name of runtime.slice(0,4))put(name,read(name))
  // Optional local pilot. Include the bytes in the integrity-checked host
  // so an offline update cannot mix a new caption with an old recording.
  const directory=process.env.SOUND_INPUT
  if(directory && process.env.BERTH_WAV)throw Error('Select one audio input')
  const chirps=directory ? original(directory,masters.collision) : Buffer.alloc(0)
  const clip=directory && masters.clearance ? original(directory,masters.clearance) : process.env.BERTH_WAV ? readFileSync(process.env.BERTH_WAV) : Buffer.alloc(0)
  if(!directory && clip.length>512*1024)throw Error('Berth pilot exceeds 512 KiB')
  put('host.js',rewrite('host.js',runtime.slice(0,4)).replace('__BERTH_AUDIO__',clip.toString('base64'))
    .replace('__COLLISION_AUDIO__',chirps.toString('base64')))
  put('touch.css',rewrite('touch.css',['title.png','portraits.png']))
  const html=rewrite('index.html',['host.js','touch.css'])
  const worker=read('sw.js').toString().replace('__ASSET_DIGESTS__',JSON.stringify(integrity))
  return {files,names,html,worker}
}

// Recover a release's active files from its worker without executing it.
// Ignore compatibility files it may have retained for the preceding page.
export function inventory(dir) {
  const worker=readFileSync(dir+'/sw.js','utf8')
  const hashes=JSON.parse(worker.match(/^const integrity = (.*);$/m)?.[1] ?? '{}')
  const names={}
  for(const path of Object.keys(hashes)){
    const name=path.replace(/\.[a-f0-9]{16}\./,'.')
    if(![...runtime,'license.txt'].includes(name) || Object.hasOwn(names,name))
      throw Error('Unexpected offline path '+path)
    const data=readFileSync(dir+'/'+path)
    if(sri(data)!==hashes[path] || (name!==path && path!==stamp(name,data)))
      throw Error('Wrong content for '+path)
    names[name]=path
  }
  if(Object.keys(names).length!==runtime.length+1)throw Error('Incomplete offline inventory')
  return names
}
