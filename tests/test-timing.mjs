// Exercise the optional preload without a build, guest disk or shared logs.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createScratch} from '../scripts/test-scratch.mjs'

const box=createScratch('timing')
try {
  const tests=join(box.dir,'tests'), scripts=join(box.dir,'scripts')
  mkdirSync(tests)
  mkdirSync(scripts)
  const preload=join(scripts,'test-timing.mjs')
  copyFileSync(new URL('../scripts/test-timing.mjs',import.meta.url),preload)
  const fixture=join(tests,'coverage-thresholds.mjs')
  writeFileSync(fixture,`
    import assert from 'node:assert/strict'
    import {Worker,isMainThread} from 'node:worker_threads'
    import {once} from 'node:events'
    const hooks=globalThis[Symbol.for('sunwake.timing')]
    if (process.argv[2]==='off') {
      assert.equal(hooks,undefined)
    } else if (isMainThread) {
      const bad=hooks.phase('reject',()=>hooks.spawnSync(process.execPath,
        ['-e','process.exit(2)','a b'],{stdio:['ignore','pipe','pipe',3]}))
      assert.equal(bad.status,2)
      const worker=new Worker(new URL(import.meta.url))
      assert.deepEqual(await once(worker,'exit'),[0])
      assert.throws(()=>hooks.phase('throws',()=>hooks.execFileSync(process.execPath,
        ['-e','process.exit(1)'],{stdio:['ignore','pipe','pipe',3]})),e=>e.status===1)
      process.exitCode=7
    } else {
      const ok=hooks.execFileSync(process.execPath,['-e','require("node:fs").writeSync(1,"ok")'],
        {stdio:['ignore','pipe','pipe',3]})
      assert.equal(ok.toString(),'ok')
    }
  `)
  const run=(file,mode,timer='')=> {
    const env={...process.env,NODE_OPTIONS:'',SUNWAKE_TIMING_FILE:file,SUNWAKE_TIME:timer}
    const result=spawnSync(process.execPath,['--import',preload,fixture,mode],
      {cwd:box.dir,env,encoding:'utf8',stdio:['ignore','pipe','pipe',box.fd]})
    assert.equal(result.status,mode==='off'?0:7,result.stderr)
    assert.equal(result.stdout+result.stderr,'')
  }
  run('relative.jsonl','off')
  assert.ok(!existsSync(join(box.dir,'relative.jsonl')))
  for(const timer of new Set(['',process.env.SUNWAKE_TIME||''])){
    const file=join(box.dir,timer?'rss.jsonl':'timing.jsonl')
    run(file,'trace',timer)
    const rows=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
    const ofKind=kind=>rows.filter(r=>r.kind===kind)
    const children=ofKind('child')
    assert.deepEqual(children.map(r=>r.status),[2,0,1])
    assert.equal(children[0].argv.at(-1),'a b')
    assert.ok(children[1].threadId>0)
    assert.deepEqual(ofKind('process').map(r=>r.status),[7])
    assert.deepEqual(ofKind('phase').map(r=>r.ok),[true,false])
    assert.equal(ofKind('rss').length,timer?3:0)
    for(const child of children){
      assert.ok(child.elapsedMs>0)
      if(!timer)continue
      const rss=ofKind('rss').find(r=>r.id===child.id)
      assert.equal(rss.exit,String(child.status))
      assert.ok(rss.maxRssKiB>0)
    }
  }
  console.log('PASS isolated timing, disabled trace, CLI status, worker identity and process exit')
}finally{
  box.close()
}
