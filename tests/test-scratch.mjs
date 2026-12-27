// Exercise real exits, inherited descriptors and recovery in an isolated
// synthetic root. Never search the system temp directory for test remnants.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,existsSync,mkdirSync,readFileSync,renameSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createScratch} from '../scripts/test-scratch.mjs'

const self=fileURLToPath(import.meta.url)
if (process.argv[2]==='--fixture') {
  const run=createScratch('fixture')
  writeFileSync(join(run.dir,'output'),'mine')
  process.send(run.dir)
  switch(process.argv[3]) {
    case 'throw': throw Error('intentional test failure')
    case 'exit': process.disconnect(); break
    case 'close': run.close(); run.close(); process.disconnect(); break
    case 'hold': process.on('message',()=>process.disconnect()); break
    default: throw Error('Unknown fixture')
  }
} else {
  const box=createScratch('safety-check')
  const live=new Set()
  async function start(mode, env=process.env) {
    const child=spawn(process.execPath,[self,'--fixture',mode],{
      env:{...env,TMPDIR:box.dir,TMP:box.dir,TEMP:box.dir},stdio:['ignore','ignore','pipe','ipc',box.fd]
    })
    live.add(child)
    let errors=''
    child.stderr.on('data',chunk=>{ errors+=chunk })
    const done=once(child,'close').then(result=>{live.delete(child);return result})
    const dir=await Promise.race([once(child,'message').then(([path])=>path),
      done.then(()=>{throw Error('Missing fixture output '+errors)})])
    return {dir,child,done,errors:()=>errors}
  }
  function recover() {
    const next=createScratch('other',box.dir)
    next.close()
  }
  try {
    assert.throws(()=>createScratch('../other',box.dir),/label/)
    for (const mode of ['close','exit','throw','SIGHUP','SIGINT','SIGTERM']) {
      const signal=mode.startsWith('SIG')
      const run=await start(signal?'hold':mode)
      if(signal) run.child.kill(mode)
      assert.deepEqual(await run.done,signal?[null,mode]:[Number(mode==='throw'),null],mode)
      if(mode==='throw') assert.match(run.errors(),/intentional test failure/)
      assert(!existsSync(dirname(run.dir)),mode)
    }
    console.log('PASS explicit close twice, normal exit, failure, HUP, INT and TERM')
    const external=join(box.dir,'saved-report')
    writeFileSync(external,'keep')
    const a=await start('hold')
    const root=dirname(dirname(a.dir))
    const other=join(root,'run-user-ABC123')
    mkdirSync(other,{mode:0o700})
    writeFileSync(join(other,'notes'),'keep')
    const trap=join(root,'run-link-ABC123')
    symlinkSync(other,trap,'dir')
    symlinkSync(external,join(a.dir,'link'))
    recover()
    assert.equal(readFileSync(join(a.dir,'output'),'utf8'),'mine')
    assert(existsSync(trap))
    assert.equal(readFileSync(join(other,'notes'),'utf8'),'keep')
    const locked=existsSync(join(dirname(a.dir),'.owner'))
    if(locked) {
      // Even a copied valid marker and a link to it cannot authorize a sweep.
      copyFileSync(join(dirname(a.dir),'.owner'),join(other,'.owner'))
      const linked=join(root,'run-foreign-ABC123')
      mkdirSync(linked,{mode:0o700})
      symlinkSync(external,join(linked,'.owner'))
      a.child.kill('SIGKILL')
      assert.deepEqual(await a.done,[null,'SIGKILL'])
      assert(existsSync(a.dir))
      recover()
      assert(!existsSync(dirname(a.dir)))
      assert(existsSync(join(linked,'.owner')))
      assert(existsSync(join(other,'.owner')))
      // Model termination after removing work but before unlinking the marker.
      const last=await start('hold')
      const removed=join(box.dir,'removed-work')
      renameSync(last.dir,removed)
      recover()
      assert(existsSync(join(dirname(last.dir),'.owner')))
      last.child.kill('SIGKILL')
      assert.deepEqual(await last.done,[null,'SIGKILL'])
      recover()
      assert(!existsSync(dirname(last.dir)),'orphan owner marker')
      assert.equal(readFileSync(join(removed,'output'),'utf8'),'mine')
      assert(existsSync(join(other,'.owner')))
      for (const kind of ['malformed','sibling']) {
        const sample=createScratch(kind,box.dir)
        const owner=join(dirname(sample.dir),'.owner')
        renameSync(sample.dir,join(box.dir,kind))
        if (kind==='malformed') writeFileSync(owner,readFileSync(owner,'utf8').trimEnd()+'x\n')
        else writeFileSync(join(dirname(sample.dir),'report'),'keep')
        sample.close()
        recover()
        assert(existsSync(owner))
        if (kind==='sibling') assert.equal(readFileSync(join(dirname(sample.dir),'report'),'utf8'),'keep')
      }
      console.log('PASS final unlink recovery protects live leases, invalid markers and sibling reports')
      // A replacement may be a real private directory, not just a symlink.
      const replaced=createScratch('substitution',box.dir)
      renameSync(replaced.dir,join(box.dir,'previous'))
      mkdirSync(replaced.dir,{mode:0o700})
      writeFileSync(join(replaced.dir,'preserve'),'user')
      replaced.close()
      recover()
      assert.equal(readFileSync(join(replaced.dir,'preserve'),'utf8'),'user')
      const lease=createScratch('parent',box.dir)
      const child=spawn(process.execPath,['-e',
        "process.on('message',()=>process.disconnect()); process.send('ready')"],
        {stdio:['ignore','ignore','ignore',lease.fd,'ipc',box.fd]})
      live.add(child)
      const done=once(child,'close')
      await once(child,'message')
      lease.close()
      recover()
      assert(existsSync(lease.dir))
      child.send('finish')
      assert.deepEqual(await done,[0,null])
      live.delete(child)
      recover()
      assert(!existsSync(dirname(lease.dir)))
      console.log('PASS locked sibling, KILL orphan, copied marker, symlinks and inherited child lock')
    } else {
      a.child.send('finish')
      await a.done
      console.log('SKIP orphan recovery without Linux flock')
    }
    const fallback=await start('hold',{...process.env,PATH:box.dir})
    recover()
    assert(existsSync(fallback.dir))
    fallback.child.send('finish')
    assert.deepEqual(await fallback.done,[0,null])
    assert(!existsSync(dirname(fallback.dir)))
    assert.equal(readFileSync(external,'utf8'),'keep')
    assert.equal(readFileSync(join(other,'notes'),'utf8'),'keep')
    const unsafe=join(box.dir,'unsafe')
    mkdirSync(unsafe)
    symlinkSync(other,join(unsafe,'sunwake-test-runs-'+(process.getuid?.()??'local')),'dir')
    assert.throws(()=>createScratch('foreign',unsafe),/private/)
    console.log('PASS missing lock tool, unmarked data, saved output and substituted root')
  } finally {
    for(const child of live)child.kill('SIGKILL')
    box.close()
  }
}
