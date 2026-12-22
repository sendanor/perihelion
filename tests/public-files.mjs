// Read the release directly before a worker can serve a cached response.
// Check old page dependencies as well as assets in the active inventory.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'

export function matchesPage(expected,actual){
  if(actual===expected)return true
  const at=expected.lastIndexOf('</body>')
  if(at<0||!actual.startsWith(expected.slice(0,at))||!actual.endsWith(expected.slice(at)))return false
  // The host can append one challenge script immediately before </body>.
  // Never discard a replacement module, metadata change or extra element.
  const added=actual.slice(at,actual.length-expected.length+at)
  return added.startsWith('<script>')&&added.endsWith('</script>')&&
    added.includes('/cdn-cgi/challenge-platform/')&&
    !/<\/?script\b/i.test(added.slice(8,-9))
}

export async function verifyFiles(root,dir='dist'){
  const paths=readdirSync(dir)
  assert.ok(paths.includes('index.html')&&paths.includes('sw.js'))
  const stamp=String(Date.now())
  const pending=paths.values()
  async function check(){
    for(const name of pending){
      const url=new URL(name==='index.html'?'./':name,root)
      url.searchParams.set('verify',stamp)
      const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)})
      assert.equal(res.status,200,name)
      const actual=Buffer.from(await res.arrayBuffer())
      const expected=readFileSync(join(dir,name))
      assert.ok(name==='index.html'?matchesPage(expected.toString(),actual.toString()):actual.equals(expected),
        'Deployment differs from '+dir+' at '+name)
    }
  }
  await Promise.all([check(),check(),check()])
  console.log('PASS',new URL(root).origin,paths.length,'distribution files including previous page dependencies')
}
