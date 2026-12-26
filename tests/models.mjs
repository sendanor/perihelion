import {trafficCamera} from './traffic-camera.mjs'
// Exercise station geometry, lamps and traffic independently of sky and HUD.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const { models, memory } = new WebAssembly.Instance(module).exports
const bytes = new Uint8Array(memory.buffer)
const words = new DataView(memory.buffer)
const upper = bytes.slice(32256,33000)
const lower = bytes.slice(36312,65536)
const art = bytes.slice(987136,2097152)
const score = bytes.slice(3018752)

function render(sector, x, direction, time = 0, phase = 0, tick = time) {
  words.setUint32(40,phase,true)
  const image=trafficCamera(memory,direction,x,sector,tick)
  const world = bytes.slice(0,32000)
  models(time,0)
  assert.deepEqual(bytes.slice(0,32000),world)
  assert.ok(image.subarray(0,40*2560).every(b => b === 0))
  assert.ok(image.subarray(276*2560).every(b => b === 0))
  return image.slice()
}

function difference(a,b) {
  let n = 0
  for (let i=0; i<a.length; i++) if (a[i] !== b[i]) n++
  return n
}
const start = render(0,0,1)
const later = render(0,0,1,300)
assert.ok(difference(start,later) > 4000, 'transiting ships and thrusters')
// Freeze station lights and decorative rotation while ships move.
const quiet=render(0,0,1,0,0,300)
assert.ok(difference(start,quiet)>4000,'ambient motion off still tracks physical traffic')
assert.deepEqual(quiet,render(0,0,1,0,0,300),'same moment stays frozen')
assert.deepEqual(start,render(0,0,1,0,0,13920),'the next group occupies the original lanes')
// A late saved tick plus the lane's initial phase must not wrap early.
// Hold the decorative clock still and compare each ship near its camera.
for(const [phase,dir] of [[4980,1],[5330,1],[4450,-1],[6250,1],[5910,-1],[6010,-1]]){
  for(const t of [2**32-phase,0xffffffff]){
    const age=(t+phase)%13920
    const x=(dir===1?-5900:11500)+dir*(1.25*age-480)
    const actual=render(0,x,dir,0,0,t)
    const expected=render(0,x,dir,0,0,t%13920)
    assert.equal(Buffer.compare(actual,expected),0,'early rollover at '+t+' for phase '+phase)
  }
}
const haven = render(0,1300,-1)
const echo = render(1,1300,-1)
const gate = render(2,1300,-1)
for (const [a,b] of [[haven,echo],[echo,gate],[gate,haven]]) {
  assert.ok(difference(a,b) > 10000,'station silhouettes')
}
const cold = render(0,5100,1)
const hot = render(0,5100,1,0,4)
const lab = render(2,5100,1)
assert.ok(difference(cold,hot) > 1000, 'the furnaces ignite after delivery')
assert.ok(difference(cold,lab) > 10000, 'telescope arrays replace furnaces')
// Flight deck at rest. Look down each local tunnel with ambient motion
// stopped and no labels. The bright guides must identify the berth even
// before turning towards the other end of the lane.
const guides = (x,dir) => {
  const rgba=render(0,x,dir,0,4,4551)
  const pixels=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.byteLength/4)
  return [0xffffc84d,0xff76c4ff].map(colour=>pixels.filter(p=>p===colour).length)
}
const [havenBlue,havenAmber]=guides(0,-1)
const [millBlue,millAmber]=guides(5600,1)
assert.ok(havenBlue>2000 && millBlue===0,'Haven blue guides')
assert.ok(millAmber>5000 && havenAmber===0,'Kestrel paired amber guides')
for (let sector=0; sector<3; sector++) {
  for (const x of [-60,-1,0,1,5599,5600,5625]) render(sector,x,x>100 ? 1 : -1,900)
}
assert.deepEqual(render(0,0,1),start,'history-independent rendering')
assert.deepEqual(bytes.slice(32256,33000),upper)
assert.deepEqual(bytes.slice(36312,65536),lower)
assert.deepEqual(bytes.slice(987136,2097152),art)
assert.deepEqual(bytes.slice(3018752),score)
console.log('PASS five station styles, vessel motion, furnace restart, clipping and memory isolation')

// In HD, subpixel geometry softens the silhouette without changing the
// sky, the next classic frame or any camera and simulation bytes.
const g = new WebAssembly.Instance(module).exports
const viewport = new Uint32Array(g.memory.buffer,65536,640*360)
const state = new Uint8Array(g.memory.buffer,0,32000)
g.attitude(0,0,0)
new Float64Array(g.memory.buffer,20072,3).set([4610,0,0])
const snapshot = state.slice()
function pass(hd) {
  g.hd.value=hd
  viewport.fill(0xff100804)
  g.resolve_models(135,8232)
  assert.deepEqual(state,snapshot)
  return viewport.slice()
}
const single = pass(0)
const smooth = pass(1)
assert.ok(difference(single,smooth)>1000)
assert.deepEqual(pass(0),single)
assert.deepEqual(pass(1),smooth)
assert.deepEqual(smooth.slice(0,40*640),single.slice(0,40*640))
assert.deepEqual(smooth.slice(276*640),single.slice(276*640))
console.log('PASS geometry supersampling, viewport bounds and independent frames')
