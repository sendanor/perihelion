import {mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {assets,digest,inventory,runtime} from './assets.mjs'

// TODO: Record how title.png and portraits.png were generated and edited,
// including any reference images and reuse terms, keyed by each PNG's hash.
const site='https://sunwake.quest'
const read=name=>readFileSync(name==='game.wasm'?'build/game.wasm':name==='license.txt'?'LICENSE':'web/'+name)
const {files,html,worker}=assets(read)
const page=html.replaceAll('__SITE__',site)
for(const name of ['sunwake-eclipse.png','sunwake-square.png'])files.set(name,read(name))
files.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
</urlset>
`)
files.set('robots.txt',`User-agent: *
Allow: /
Sitemap: ${site}/sitemap.xml
`)
// Worker includes full integrity values for the active offline set.
const id=digest(JSON.stringify([page,worker,...[...files.values()].map(data=>digest(data))])).slice(0,16)
files.set('index.html',page.replaceAll('__VERSION__',id))
files.set('sw.js',worker.replaceAll('__VERSION__',id))

// Only an explicit release build carries the previous HTML's dependencies.
// Never silently use whatever happened to remain in a developer's dist/.
const prior=process.argv[2]
if(process.env.npm_lifecycle_event==='release' && !prior)throw Error('Use npm run release -- /path/to/previous/dist')
if(prior){
  const paths=inventory(prior)
  for(const name of runtime){
    const path=paths[name], bytes=readFileSync(prior+'/'+path)
    if(files.has(path) && !bytes.equals(Buffer.from(files.get(path))))throw Error('Collision at '+path)
    files.set(path,bytes)
  }
}
// Only retire known generated files. Avoid carrying an arbitrary extra
// file into a public release or silently deleting a developer's work.
mkdirSync('dist',{recursive:true})
const stale=readdirSync('dist').filter(name=>!files.has(name))
for(const name of stale){
  if(!runtime.includes(name.replace(/\.[a-f0-9]{16}\./,'.')))
    throw Error('Unexpected file in dist/: '+name)
}
for(const [name,bytes] of files)writeFileSync('dist/'+name,bytes)
inventory('dist')
if(stale.length)mkdirSync('build/retired',{recursive:true})
for(const name of stale){
  const key=digest(readFileSync('dist/'+name))
  renameSync('dist/'+name,'build/retired/'+key+'-'+name)
}
console.log('Sunwake',id,'built in dist/ with',files.size,'files')
