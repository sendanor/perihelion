// Check the public graph independently of the compiler and of cache state.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {matchesPage} from './public-files.mjs'
import {assets,inventory,runtime} from '../scripts/assets.mjs'

const read=name=>readFileSync(name==='game.wasm'?'build/game.wasm':name==='license.txt'?'LICENSE':'web/'+name)
const names=inventory('dist')
const bytes=name=>readFileSync('dist/'+(names[name] || name))
for(const name of runtime){
  const hash=createHash('sha256').update(bytes(name)).digest('hex').slice(0,16)
  assert.equal(names[name],name.replace('.','.'+hash+'.'))
}
for(const name of ['game.wasm','touch.js','title.png','portraits.png','license.txt']){
  assert.ok(bytes(name).equals(read(name)),name)
}
// The first playable frame must provide every API the controls invoke.
const api=new Map(WebAssembly.Module.exports(new WebAssembly.Module(bytes('game.wasm')))
  .map(({name,kind})=>[name,kind]))
for(const client of ['host.js','touch.js']){
  const source=bytes(client).toString()
  for(const [,name,usage] of source.matchAll(/\bgame\??\.(\w+)\s*(\(|\.value\b|\.buffer\b)/g)){
    const kind=usage==='('? 'function':usage==='.buffer'?'memory':'global'
    assert.equal(api.get(name),kind,client+' requires '+kind+' game.'+name)
  }
}
// Browser-local accessibility preferences are independent of flight archives.
{
  const game=new WebAssembly.Instance(new WebAssembly.Module(bytes('game.wasm'))).exports
  game.boot(0)
  const saved=()=>{const length=game.pack();return new Uint8Array(game.memory.buffer,5440000,length).slice()}
  const before=saved()
  assert.equal(game.display_preferences(),6) // Audio medium, motion on.
  for(let packed=0;packed<8;packed++){
    game.restore_preferences(packed)
    assert.equal(game.display_preferences(),packed)
    assert.equal(game.volume(),packed&3)
    assert.deepEqual(saved(),before,'preferences must not change the flight archive')
  }
  for(const packed of [-1,8,255,2147483647]){
    game.restore_preferences(packed)
    assert.equal(game.display_preferences(),7)
  }
  assert.deepEqual(saved(),before)
  console.log('PASS local preference bit bounds and unchanged flight archive')
}
const artwork=readFileSync('docs/artwork.md','utf8').split('\n')
for(const name of ['title.png','portraits.png','sunwake-eclipse.png','sunwake-square.png']){
  const hash=createHash('sha256').update(bytes(name)).digest('hex')
  assert.ok(artwork.some(line=>line.includes('['+name+']')&&line.includes(hash)),'Update artwork record for '+name)
}
const html=bytes('index.html').toString()
const sw=bytes('sw.js').toString()
const id=sw.match(/const release = prefix \+ '([0-9a-f]{16})'/)[1]
assert.ok(html.includes('data-sunwake-release="'+id+'"'))
for(const name of ['host.js','touch.css'])assert.ok(html.includes('"./'+names[name]+'"'))
const host=bytes('host.js').toString()
for(const name of ['game.wasm','touch.js','title.png','portraits.png'])assert.ok(host.includes(names[name]))
const images=Array.from(bytes('touch.css').toString().matchAll(/url\(([^)]+)\)/g),m=>m[1])
assert.deepEqual(images.sort(),[names['portraits.png'],...Array(3).fill(names['title.png'])])
assert.ok(host.includes("asset('sw.js')"))
assert.equal(names['license.txt'],'license.txt')
assert.deepEqual(assets(read).names,names)
for(const name of [...runtime,'license.txt','index.html','sw.js']){
  const changed=assets(path=>path===name?Buffer.concat([read(path),Buffer.from(' ') ]):read(path))
  const expected=new Set([name])
  if(['game.wasm','touch.js','title.png','portraits.png'].includes(name))expected.add('host.js')
  if(name.endsWith('.png'))expected.add('touch.css')
  for(const key of runtime)assert.equal(changed.names[key]!==names[key],expected.has(key),name+' -> '+key)
}
const size=['index.html','sw.js',...Object.keys(names)].reduce((sum,name)=>sum+gzipSync(bytes(name),{level:9}).length,0)
console.log('PASS',id,'six content hashes, dependency changes and stable names, offline set plus worker gzip bytes',size)

const challenge='<script>const path="/cdn-cgi/challenge-platform/"</script>'
const append=tag=>html.replace('</body>',tag+'</body>')
assert.ok(matchesPage(html,html))
assert.ok(matchesPage(html,append(challenge)))
for(const actual of [
  html.replace(id,'stale'),append(challenge).replace(names['host.js'],'old.js'),
  append(challenge+challenge),append('<script>other()</script>'),append(challenge+'<main></main>'),
  append(challenge).replace('Sunwake Quest','changed')
])assert.equal(matchesPage(html,actual),false)
console.log('PASS page comparison rejects stale releases, asset references and unexpected markup')
