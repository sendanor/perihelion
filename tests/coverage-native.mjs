// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// One synchronous CLI at a time per worker. Only the parent checks results.
// Keep the original argument parser, source queries and all guest calls serial.
import {spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdirSync} from 'node:fs'
import {basename,join,resolve} from 'node:path'
import {Worker,parentPort,workerData} from 'node:worker_threads'

export function stage(dir,index,path){
  const cwd=resolve(dir,String(index))
  mkdirSync(cwd,{mode:0o700})
  const file=basename(path)
  copyFileSync(path,join(cwd,file))
  // Same three sibling imports as in the serial probe directory.
  for(const lib of ['flight.watt','samples.watt','ephemeris.watt'])
    if(lib!==file)copyFileSync(join(dir,lib),join(cwd,lib))
  return {cwd,file}
}

if(parentPort && workerData?.coverageNative){
  const {watt,fd}=workerData
  const run=globalThis[Symbol.for('sunwake.timing')]?.spawnSync ?? spawnSync
  parentPort.on('message',({cwd,file})=>{
    const env={...process.env,PWD:cwd,TMPDIR:cwd,TMP:cwd,TEMP:cwd,
      LLVM_PROFILE_FILE:join(cwd,'compiler-%p.profraw')}
    delete env.WATT_TEST_CACHE_DIR
    delete env.WATT_BUILD_CACHE_DIR
    const result=run(watt,['test',file,'--coverage'],
      {cwd,env,encoding:'utf8',stdio:['ignore','pipe','pipe',fd]})
    parentPort.postMessage(result)
  })
}

export async function runPairs(cli,fd,jobs){
  const watt=cli.includes('/')?resolve(cli):cli
  let next=0, head=0, failed=false
  async function lane(){
    const worker=new Worker(new URL(import.meta.url),{workerData:{coverageNative:true,watt,fd}})
    // Even a clean worker exit without a response must fail the current case.
    const stopped=new Promise(resolve=>worker.once('exit',code=>{
      resolve([{error:Error('Native coverage worker exited without a result ('+code+')')}])
    }))
    try{
      while(!failed && next<jobs.length){
        const job=jobs[next++]
        try{
          worker.postMessage(job.input)
          const [result]=await Promise.race([once(worker,'message'),stopped])
          job.result=result
        }catch(error){
          job.result={error}
        }
        // Verify and report only a contiguous prefix, including the first
        // failure. Drain the other running child before releasing its lease.
        while(!failed && jobs[head]?.result){
          const {verify,result,message}=jobs[head]
          verify(result)
          if(message)console.log(...message)
          head++
        }
        if(job.result.error)return
      }
    }catch(error){
      failed=true
      throw error
    }finally{
      await worker.terminate()
    }
  }
  const done=await Promise.allSettled([lane(),lane()])
  for(const entry of done)if(entry.status==='rejected')throw entry.reason
  if(head!==jobs.length)throw Error('Missing native coverage result')
}
