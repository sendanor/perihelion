// AUD04. Fly the same Echo delivery twice. Compare the receiver with the
// pilot's own cold save, never by changing a founder or a measured field.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
function tap(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable command '+id)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
function echo(origin){
  const g=fresh()
  function key(k){g.frame(0);g.key(k)}
  function fly(port){
    key(7)
    for(let i=0;i<10000 && word(g,44)!==port;i++)g.update(0)
    assert.equal(word(g,44),port)
  }
  g.boot(0)
  key(1)
  tap(g,50+origin)
  key(1);key(1)
  fly(2)
  key(1)
  for(let i=0;i<180;i++)g.update(0)
  tap(g,15,54,84)
  fly(0)
  assert.deepEqual([2600,2604,2608].map(p=>word(g,p)),[1,origin,0])
  const seed=snapshot(g)
  if(process.argv.includes('--fixtures'))writeFileSync('build/echo-'+origin+'.sav',seed)
  return seed
}

// Read the actual 640 × 360 pixels as light or dark. Sample left of the
// dial stem and below its cap so the pointer cannot win the peak search.
function shapes(g,dial){
  const rgba=new Uint8Array(g.memory.buffer,65536,640*360*4)
  function light(x,y){
    const p=(y*640+x)*4
    return 299*rgba[p]+587*rgba[p+1]+114*rgba[p+2]>=128000
  }
  const tops=[]
  for(let i=0;i<=32;i++){
    assert.equal(light(96+14*i,82),i===dial,'selected bin')
    let y=90
    while(y<192&&!light(94+14*i,y))y++
    tops.push(y)
  }
  assert.equal(tops.indexOf(Math.min(...tops)),21,'tallest Echo bar')
  assert.equal(tops.filter(y=>y===tops[21]).length,1,'unique peak')
  const wave=new Uint16Array(448)
  for(let x=0;x<wave.length;x++)for(let y=200;y<=212;y++){
    if(light(96+x,y))wave[x]|=1<<(y-200)
  }
  return {tops,wave}
}

function observe(seed,origin,dial,prefs){
  const g=fresh()
  continueSave(g,seed)
  g.hd.value=1
  g.restore_preferences(prefs)
  assert.equal(g.display_preferences(),prefs)
  tap(g,15,55)
  assert.equal(g.scene.value,12)
  g.sound() // Discard the menu click.
  for(let i=4;i<dial;i++)g.key(6)
  g.frame(0)
  const text=textRuns(g).join(' ').replace(/\s+/g,' ')
  const lock=dial>=20 && dial<=22
  assert.match(text,lock?/LOCK ACQUIRED/:/SEARCHING/)
  assert.match(text,origin?/IRIS \/ PHASE SENSE/:/MARA \/ SPECTROMETER/)
  if(origin)assert.doesNotMatch(text,/FREQUENCY|PEAK DETECTED/)
  else assert.ok(text.includes('FREQUENCY '+(1440+dial)+' MHZ PEAK DETECTED 1461'),'Mara dial and peak')
  assert.deepEqual(actionIds(g),[75,73,74,79])
  const view=shapes(g,dial)
  if(!prefs){
    g.frame(1370)
    assert.deepEqual(shapes(g,dial),view,'motion off')
  }
  assert.deepEqual(snapshot(g),seed,'tuning cannot record evidence')
  assert.equal(g.sound(),0,'no confirmation from tuning alone')
  tap(g,75)
  // WATT emits a single cue. The browser applies the volume setting.
  assert.equal(g.sound(),lock?2:1,'record cue or ordinary click')
  assert.equal(g.sound(),0)
  assert.equal(word(g,2608),Number(lock))
  const result=snapshot(g)
  if(!lock)assert.deepEqual(result,seed)
  return {...view,result}
}

const seeds=[echo(0),echo(1)]
// Only the founder and final checksum may differ in these two v3 saves.
const founder=180+36*new DataView(seeds[0].buffer).getUint32(128,true)+8
assert.deepEqual(seeds[0].subarray(0,founder),seeds[1].subarray(0,founder))
assert.deepEqual(seeds[0].subarray(founder+4,-4),seeds[1].subarray(founder+4,-4))
const traces=[]
for(const dial of [19,20,21,22,23]){
  const [mara,iris]=seeds.map((seed,origin)=>{
    const normal=observe(seed,origin,dial,6)
    assert.deepEqual(observe(seed,origin,dial,0),normal,'mute and motion off must preserve readings and saves')
    return normal
  })
  assert.deepEqual(mara.tops,iris.tops)
  traces.push(iris.wave)
}
// At the peak the two phase traces coincide. Each 1 MHz step shifts
// one trace by two columns. Compare silhouettes without using hue.
const reference=traces[2]
assert.ok(reference.every(mask=>mask && !(mask & (mask-1))))
assert.ok(new Set(reference).size>1,'phase must have visible crests')
for(const [i,wave] of traces.entries())for(let x=4;x<444;x++){
  assert.equal(wave[x],reference[x]|reference[x+2*(i-2)],'Iris phase at '+(1459+i)+' MHz column '+x)
}
console.log('PASS Echo 1459–1463 MHz, both pilots, lock, grayscale traces, single cue and muted still controls')
