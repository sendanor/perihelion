// VIEW04. Run after orbits.mjs --thorn, without changing either fixture.
// Closed-loop winch control uses the real site revision and rendered controls.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const wasm=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const code=new WebAssembly.Module(wasm)
const secure='INSIDE THORN / TETHER SECURE'
const moving='TETHER MOVING'
const reeling='REELING TO SHIP'
const centred='CENTRED / CLEAR TO ENTER AT 1 M/S'
const stopped='SPEED STOP / USE 1 M/S'
const align='ALIGN WITH LIT RIM'

// Only the moving pilot's view. Exclude the clock, text and action panel.
function view(g){
  const pixels=new Uint8Array(g.memory.buffer,65536,640*360*4)
  const hash=createHash('sha256')
  for(let y=42;y<304;y++)hash.update(pixels.subarray(y*2560,y*2560+316*4))
  return hash.digest('hex')
}

function pilot(initial,preferences){
  let g
  const trace=[],frames=[]
  const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
  // The packed Thorn word stores x and z in 1/60 m, followed by the mode.
  function line(){
    const v=word(7104056)
    return [v&255,(v>>>8)&511,v>>>17]
  }
  function event(kind){
    const pair=[g.request(),g.sound()]
    trace.push([kind,word(0),...line(),...pair])
    return pair
  }
  function load(bytes){
    g=new WebAssembly.Instance(code).exports
    continueSave(g,bytes)
    g.hd.value=1
    g.restore_preferences(preferences)
    assert.equal(g.display_preferences(),preferences)
    assert.deepEqual(snapshot(g),bytes)
    event('continue')
  }
  function draw(){
    const before=snapshot(g)
    g.frame(word(0)%10000)
    assert.deepEqual(snapshot(g),before)
    assert.equal(g.display_preferences(),preferences)
    return actionIds(g)
  }
  function check(x,z,m,note){
    const ids=draw(),text=textRuns(g).join(' ')
    assert.deepEqual(line(),[x,z,m])
    assert.ok(text.includes(note),text)
    assert.equal(text.includes(secure),note===secure)
    if(m){
      const speed=m===5?3:[3,4,6].includes(m)?1:0
      assert.ok(text.includes('TRAVEL CM '+Math.floor(5*z/3)+' REL M/S '+speed+' '),text)
      if(x<120)assert.ok(text.includes('SHIFT RIGHT CM '+Math.floor(5*(120-x)/3)+' '),text)
    }
    let pixels=view(g)
    if(!m){
      // Fully reeled in. The ambient chart moves only with motion enabled.
      // Compare both charts at a common animation timestamp as well.
      const bytes=snapshot(g)
      g.frame(0)
      assert.equal(pixels!==view(g),preferences===6)
      assert.equal(textRuns(g).join(' '),text)
      assert.deepEqual(actionIds(g),ids)
      assert.deepEqual(snapshot(g),bytes)
      pixels=view(g)
    }
    frames.push([word(0),text,ids,pixels,digest(snapshot(g))])
    return pixels
  }
  function press(id){
    assert.ok(draw().includes(id),'missing button '+id)
    const receipt=[g.scene.value,id,g.site_epoch.value]
    g.site_touch(...receipt)
    event(id)
    return receipt
  }
  function reject(receipt,isStale){
    assert.equal(draw().includes(receipt[1]),isStale)
    assert.equal(receipt[0],g.scene.value)
    assert.equal(receipt[2]!==g.site_epoch.value,isStale)
    const before=snapshot(g),revision=g.site_epoch.value
    const text=textRuns(g),pixels=view(g)
    assert.ok(!text.join(' ').includes(secure))
    g.site_touch(...receipt)
    assert.deepEqual(event('rejected'),[0,0])
    draw()
    assert.equal(g.site_epoch.value,revision)
    assert.deepEqual(snapshot(g),before)
    assert.deepEqual(textRuns(g),text)
    assert.equal(view(g),pixels)
  }
  function advance(n){
    const c=word(0)
    for(let i=1;i<=n;i++){
      const [x,z,m]=line()
      g.update(0)
      assert.equal(word(0),c+i)
      if(m===6)assert.deepEqual(line(),[z?x:x-1,z?z-1:0,x+z===1?0:6])
      const [io,cue]=event('tick')
      assert.equal(io,Number(line()[2]!==m))
      assert.equal(cue,0)
    }
  }

  load(initial)
  press(1109)
  press(1220)
  press(1222)
  const origin=check(0,0,1,align)
  press(1224)
  assert.equal(check(0,0,3,moving),origin)
  advance(14)
  const out=check(14,0,3,moving)
  assert.notEqual(out,origin)
  advance(15)
  const end=check(29,0,3,moving)
  assert.notEqual(end,out)
  press(1227)
  assert.equal(check(29,0,6,reeling),end)
  advance(15)
  assert.equal(check(14,0,6,reeling),out)
  advance(14)
  check(0,0,0,'VELOCITY MATCHED')

  press(1220)
  press(1222)
  const old=press(1224)
  advance(60)
  check(60,0,1,align)
  // Same page, same offered command. Only the epoch invalidates this release.
  reject(old,true)
  press(1224)
  advance(60)
  const start=check(120,0,1,centred)
  press(1226)
  assert.equal(check(120,0,5,moving),start)
  advance(99)
  check(120,297,5,moving)
  advance(1)
  const stop=check(120,300,8,stopped)
  assert.notEqual(stop,start)
  reject([g.scene.value,1226,g.site_epoch.value],false)
  press(1225)
  assert.equal(check(120,300,4,moving),stop)
  advance(90)
  const middle=check(120,390,4,moving)
  assert.notEqual(middle,stop)
  advance(89)
  const last=check(120,479,4,moving)
  assert.notEqual(last,middle)
  // Same real penultimate tick for uninterrupted entry, reversal and cold entry.
  const fork=snapshot(g)
  advance(1)
  const arrived=check(120,480,1,secure)
  const arrival=snapshot(g)
  load(fork)
  assert.equal(check(120,479,4,moving),last)
  press(1227)
  assert.equal(check(120,479,6,reeling),last)
  advance(89)
  assert.equal(check(120,390,6,reeling),middle)
  advance(90)
  assert.equal(check(120,300,6,reeling),stop)
  advance(300)
  assert.equal(check(120,0,6,reeling),start)
  advance(120)
  check(0,0,0,'VELOCITY MATCHED')

  // Cold alternative, with no reversal: only the final tick earns secure.
  load(fork)
  assert.equal(check(120,479,4,moving),last)
  advance(1)
  const final=check(120,480,1,secure)
  assert.deepEqual(snapshot(g),arrival)
  assert.equal(final,arrived)
  assert.notEqual(final,last)
  const settled=snapshot(g)
  g.update(0)
  assert.deepEqual(event('idle'),[0,0])
  assert.deepEqual(snapshot(g),settled)
  assert.equal(check(120,480,1,secure),final)
  return {trace,frames}
}

console.log('game',digest(wasm))
for(const route of [0,1]){
  const bytes=new Uint8Array(readFileSync('build/thorn-'+route+'.sav'))
  // Mixer level 2 in both runs. Bit 2 enables ambient motion.
  const normal=pilot(bytes,6),reduced=pilot(bytes,2)
  assert.deepEqual(reduced.trace,normal.trace,'commands, clock, travel, save requests and cues')
  assert.deepEqual(reduced.frames,normal.frames,'display, choices, pilot view and saved state')
  console.log('PASS Thorn',route,digest(bytes),'events',normal.trace.length,digest(JSON.stringify(normal.trace)),
    'frames',normal.frames.length,digest(JSON.stringify(normal.frames)))
}
