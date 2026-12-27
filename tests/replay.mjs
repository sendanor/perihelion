// The same zero-import Wasm binary runs in Node and in a new browser context.
// Use --browser for both hosts. CHROME_PATH can select a local Chrome binary.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const fixture = JSON.parse(readFileSync(new URL('fixtures/orbit-transfer-01.json', import.meta.url)))
const bytes = readFileSync('build/game.wasm')
const input = { fixture, binary: Array.from(bytes) }

// Self-contained so Playwright can serialize this function into the browser.
async function replay({ fixture, binary }) {
  const worldBytes = 176
  const wasm = new WebAssembly.Module(new Uint8Array(binary))
  const fresh = () => new WebAssembly.Instance(wasm).exports
  let game = fresh()
  let view = new DataView(game.memory.buffer)
  const word = offset => view.getUint32(offset, true)
  const wide = offset => Number(view.getBigUint64(offset, true))
  const slice = (offset, end) => new Uint8Array(game.memory.buffer.slice(offset, end))
  const check = (ok, message) => { if (!ok) throw Error(message + ' at tick ' + wide(0)) }
  async function digest(data) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
    return Array.from(hash, n => n.toString(16).padStart(2, '0')).join('')
  }

  // Conformance vectors for the 36-byte marker and 64-byte empty world.
  const marker = new Uint8Array(36)
  const empty = new Uint8Array(64)
  for (const p of [0, 20, 28]) marker[p] = 1
  for (const p of [0, 8, 12, 16, 20, 24, 28, 32, 56]) empty[p] = 1
  check(await digest(marker) === '6544874357aac5cf56f214dbbf166b161450c2ef673e120aae786ec21df61771', 'Event vector')
  check(await digest(empty) === '95da04005edb35c7ec4c45b48a0dfed2b7bc701158bdfb083b6c22bfe12c6bd6', 'World vector')

  game.init(fixture.variant)
  check(wide(0) === 0 && word(124) === fixture.variant, 'Initial state')
  const operations = []
  // Each browser interval requests factor ticks, split at the next operation.
  // Commands for tick T apply to the state after T - 1. Save and warp follow T.
  let factor = 1, scheduled = 0, inputIndex = 0, checkpoint
  for (let tick = 1; tick <= fixture.terminal_tick;) {
    scheduled++
    const end = Math.min(tick + factor - 1, fixture.terminal_tick, fixture.operations[operations.length]?.tick ?? Infinity)
    for (; tick <= end; tick++) {
      while (fixture.inputs[inputIndex]?.tick === tick) game.command(fixture.inputs[inputIndex++].command)
      game.step(0)
      check(wide(0) === tick, 'Fixed step')
    }
    while (fixture.operations[operations.length]?.tick === end) {
      const { kind, factor: requested } = fixture.operations[operations.length]
      if (kind === 'save') {
        check(word(40) === 3 && word(56) === 5 && word(112) > end, 'Expected pending delivery')
        const size = game.save()
        check(size > 0 && size <= 1024, 'Invalid save length')
        checkpoint = slice(1024, 1024 + size)
      } else if (kind === 'reload') {
        const before = slice(0, worldBytes + word(128) * 36)
        game = fresh()
        view = new DataView(game.memory.buffer)
        new Uint8Array(game.memory.buffer, 1024).set(checkpoint)
        check(game.restore(checkpoint.length) === 1, 'Restore failed')
        check(before.every((byte, i) => byte === view.getUint8(i)), 'Restore altered state or history')
      } else {
        check((kind === 'warp_on' && requested === 2) || (kind === 'warp_off' && requested === 1), 'Invalid warp')
        factor = requested
      }
      const op = { tick: wide(0), kind }
      if (kind.startsWith('warp_')) op.factor = factor
      operations.push(op)
    }
  }
  check(inputIndex === fixture.inputs.length, 'Unapplied input')
  const event_kinds = [], event_ticks = []
  for (let i = 0, p = worldBytes; i < word(128); i++, p += 36) {
    check(wide(p) <= wide(0) && (!i || wide(p - 36) <= wide(p)), 'Out of order event')
    check(word(p + 8) === 0 && wide(p + 12) === i && wide(p + 20) === word(p + 28) && !word(p + 32), 'Event encoding')
    event_kinds.push(word(p + 28))
    event_ticks.push(wide(p))
  }
  return {
    seed: wide(32),
    versions: { engine: word(8), simulation: word(12), generator: word(16), catalog: word(20), math: word(24), schema: word(28) },
    operations, terminal_tick: wide(0), scheduled_intervals: scheduled,
    outcome: { phase: word(40), port: word(44), cargo: word(52), stock: word(56), consumed: word(60), pulse: word(116) },
    event_kinds, event_ticks,
    world_state_hash: await digest(slice(0, worldBytes)),
    event_log_hash: await digest(slice(worldBytes, worldBytes + word(128) * 36))
  }
}

function verify(runtime, report, { inputs, variant, ...expected } = fixture) {
  console.log(JSON.stringify({ runtime, ...report }))
  assert.deepEqual(report, expected, runtime + ' replay changed')
}

// The checkpoint and rate changes must not alter even one authoritative byte.
const baseline = { ...fixture, operations: [], scheduled_intervals: fixture.terminal_tick }
const uninterrupted = await replay({ ...input, fixture: baseline })
verify(process.version + ' uninterrupted', uninterrupted, baseline)
const local = await replay(input)
verify(process.version, local)
let wasmtime
if (process.argv.includes('--wasmtime')) {
  const { spawnSync } = await import('node:child_process')
  const { fileURLToPath } = await import('node:url')
  const driver = fileURLToPath(new URL('replay-wasmtime.py', import.meta.url))
  const { createHash } = await import('node:crypto')
  const digest = createHash('sha256').update(bytes).digest('hex')
  const result = spawnSync('python3', [driver, digest], {
    stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 120000
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stderr || result.signal || 'Wasmtime driver failed')
  const { runtime, ...trace } = JSON.parse(result.stdout)
  assert.match(runtime, /^Wasmtime /)
  verify(runtime, trace)
  assert.deepEqual(trace, local)
  wasmtime = trace
}
if (process.argv.includes('--browser')) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  try {
    const page = await browser.newPage()
    // An intercepted secure origin provides Web Crypto without a network dependency.
    await page.route('https://perihelion.test/', route => route.fulfill({ contentType: 'text/html', body: '<title>Replay</title>' }))
    await page.goto('https://perihelion.test/')
    const remote = await page.evaluate(replay, input)
    verify(browser.version(), remote)
    assert.deepEqual(remote, local)
    if (wasmtime) assert.deepEqual(remote, wasmtime)
  } finally {
    await browser.close()
  }
}

// Stock Firefox uses SpiderMonkey. A disposable profile talks only to
// this loopback harness for the module, fixture and final report.
if (process.argv.includes('--firefox')) {
  const {createServer}=await import('node:http')
  const {spawn}=await import('node:child_process')
  const {createScratch}=await import('../scripts/test-scratch.mjs')
  const {constants}=await import('node:os')
  const {once}=await import('node:events')
  const {randomUUID}=await import('node:crypto')
  const route='/'+randomUUID()
  const report=Promise.withResolvers()
  const server=createServer((req,res)=>{
    if (req.url!==route) {res.writeHead(404).end();return}
    if (req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/html'}).end(
        '<script type="module">const send=o=>fetch(location.href,{method:"POST",body:JSON.stringify(o)});'+
        'try{const trace=await ('+replay.toString()+')('+JSON.stringify(input)+');'+
        'await send({ua:navigator.userAgent,trace})}catch(e){await send({error:e.message})}</script>')
      return
    }
    let body=''
    req.on('data',d=>{body+=d;if(body.length>10000)req.destroy()})
    req.on('end',()=>{
      res.end()
      try{report.resolve(JSON.parse(body))}catch(e){report.reject(e)}
    })
  })
  const signals=['SIGHUP','SIGINT','SIGTERM']
  let interrupted
  function cancel(signal){
    interrupted??=signal
    report.reject(Error('Firefox replay interrupted by '+signal))
  }
  try {
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url='http://127.0.0.1:'+server.address().port+route
    for(const signal of signals)process.on(signal,cancel)
    const scratch=createScratch('replay')
    try {
      // Share the lease with the profile owner, even if this driver dies.
      const proc=spawn(process.env.FIREFOX_PATH || 'firefox',
        ['--headless','--no-remote','--profile',scratch.dir,url],
        {stdio:['ignore','ignore','ignore',scratch.fd]})
      proc.on('error',report.reject)
      const closed=new Promise(resolve=>proc.once('close',(code,signal)=>{
        report.reject(Error('Firefox closed before reporting: '+(signal??code)))
        resolve()
      }))
      const timer=setTimeout(()=>report.reject(Error('Firefox replay timed out')),30000)
      try {
        const {ua,trace,error}=await report.promise
        if(error)throw Error(error)
        assert.match(ua,/Firefox/)
        verify(ua,trace)
        assert.deepEqual(trace,local)
      } finally {
        clearTimeout(timer)
        // A failed spawn also emits close. Never signal an exited child.
        const live=()=>proc.pid && proc.exitCode===null && proc.signalCode===null
        if(live())proc.kill()
        const force=setTimeout(()=>{if(live())proc.kill('SIGKILL')},5000)
        try { await closed } finally { clearTimeout(force) }
      }
    } finally {
      scratch.close()
    }
  } finally {
    server.close()
    server.closeAllConnections()
    for(const signal of signals)process.off(signal,cancel)
    if(interrupted)process.exit(128+constants.signals[interrupted])
  }
}
