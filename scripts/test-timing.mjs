// Opt-in local profiling only. Avoid changing the npm test command chain.
import {accessSync,appendFileSync,constants} from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
import {isMainThread,threadId} from 'node:worker_threads'
import {isAbsolute,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const path=process.env.SUNWAKE_TIMING_FILE
const enabled=!!path && isAbsolute(path)
const root=fileURLToPath(new URL('../',import.meta.url))
const entry=process.argv[1] && relative(root,resolve(process.argv[1])).replaceAll('\\','/')
let unavailable=false
function clock() { return {started:Date.now(),start:process.hrtime.bigint()} }
function record(kind,label,start,extra) {
  if (!enabled || unavailable) return
  const elapsedMs=Number(process.hrtime.bigint()-start.start)/1e6
  try {
    appendFileSync(path,JSON.stringify({kind,label,pid:process.pid,parent:process.ppid,threadId,
      started:start.started,elapsedMs,...extra})+'\n',{mode:0o600})
  } catch (error) {
    // Profiling failure must not mask a real test result.
    unavailable=true
    console.warn('Sunwake timing unavailable: '+(error.code || error.message))
  }
}

// Preload via NODE_OPTIONS to time every original Node test and its children.
// Nested phase/process rows overlap; do not sum overlapping durations.
if (enabled && isMainThread && entry && /^(scripts|tests)\/.+\.mjs$/.test(entry)) {
  const start=clock()
  process.on('exit',code=>{
    const usage=process.resourceUsage()
    record('process',entry,start,{args:process.argv.slice(2),status:code,
      maxRssKiB:usage.maxRSS,userCpuMicros:usage.userCPUTime,systemCpuMicros:usage.systemCPUTime})
  })
}

// Synchronous build phases only. Preserve the result and any thrown error.
export function phase(label,task) {
  if (!enabled) return task()
  const start=clock()
  let ok=false
  try {
    const result=task()
    ok=true
    return result
  } finally { record('phase',label,start,{ok}) }
}

// A normal invocation calls the same CLI directly. For a separate, optional
// Linux RSS trace, GNU time 1.10 appends wait4 results using the same ID.
// Record signals separately from the status returned by the timing wrapper.
let serial=0
function measure(call,cli,args,options) {
  const id=[process.pid,threadId,++serial].join('-')
  const timer=process.env.SUNWAKE_TIME
  let command=cli, argv=args
  if (timer && isAbsolute(timer) && !unavailable) {
    try {
      accessSync(timer,constants.X_OK)
      appendFileSync(path,'',{mode:0o600})
      const format='{"kind":"rss","id":"'+id+'","maxRssKiB":%M,"exit":"%Tx","signal":"%Tn"}'
      command=timer
      argv=['-qa','-o',path,'-f',format,'--',cli,...args]
    } catch (error) {
      console.warn('Sunwake RSS unavailable: '+error.code)
    }
  }
  const start=clock()
  let result
  try {
    const value=call(command,argv,options)
    result=call===spawnSync ? value : {status:0}
    return value
  } catch (error) {
    result=error
    throw error
  } finally {
    record('child',args[0],start,{id,argv:[cli,...args],timed:command!==cli,
      status:result?.status??null,signal:result?.signal??null,error:result?.error?.code??result?.code})
  }
}

if (enabled) {
  // Restrict tracing to the explicit WATT boundaries. In particular do not
  // instrument test doubles, generic subprocesses or arbitrary CLI arguments.
  const cli=entry==='scripts/build.mjs' || ['tests/coverage-thresholds.mjs','tests/coverage-native.mjs'].includes(entry)
  globalThis[Symbol.for('sunwake.timing')]=Object.freeze({
    phase,
    spawnSync:cli ? (...args)=>measure(spawnSync,...args) : undefined,
    execFileSync:cli ? (...args)=>measure(execFileSync,...args) : undefined
  })
}
