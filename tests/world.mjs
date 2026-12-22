// Chart and cockpit share a body frame. Rendering may touch only the
// framebuffer and a private, reproducible noise table.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const binary = readFileSync(process.argv[2] ?? 'build/game.wasm')
const g = new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
const bytes = new Uint8Array(g.memory.buffer)
const words = new DataView(g.memory.buffer)
const image = new Uint32Array(g.memory.buffer,65536,640*360)
const sky = 0xff160904
const measure = () => {
  let n = 0, x = 0, y = 0
  for (let i=0;i<image.length;i++) if (image[i]!==sky) {
    n++
    x+=i%640
    y+=Math.floor(i/640)
  }
  return {n,x:x/n,y:y/n}
}
const set = (id,year=0) => {
  words.setUint32(4096,id,true)
  words.setUint32(3204,year,true)
}
const eye = (x=0,y=0,z=0) => new Float64Array(g.memory.buffer,20072,3).set([x,y,z])
const draw = (t=0) => {
  image.fill(sky)
  g.world(t)
  assert.ok(image.subarray(0,40*640).every(p=>p===sky))
  assert.ok(image.subarray(276*640).every(p=>p===sky))
  return measure()
}
const chart = id => {
  image.fill(sky)
  g.world_disc(id,320,180,90,25)
  return image.slice()
}

g.attitude(0,0,0)
set(1)
const before = bytes.slice()
const first = draw()
assert.ok(first.n>20000 && first.x>420 && first.y<158)
const coast = image.slice()
draw(700)
assert.ok(image.some((c,i)=>c!==coast[i]), 'clouds drift')
eye(5600)
const near = draw()
assert.ok(near.n>first.n && near.x>first.x, 'approach adds angular size and parallax')
eye()
g.attitude(180,0,0)
assert.equal(draw().n,0)
g.attitude(0,0,180)
assert.ok(draw().x<220)
g.attitude(0,0,0)
draw()
assert.deepEqual(image,coast)
assert.deepEqual(bytes.slice(0,65536),before.slice(0,65536))
assert.deepEqual(bytes.slice(987136,5410000),before.slice(987136,5410000))
assert.deepEqual(bytes.slice(5418192),before.slice(5418192))

const atlas = [1,2,3,20015,20016,1000000000].map(chart)
for (const [i,a] of atlas.entries()) {
  assert.ok(a.filter(c=>c!==sky).length>24500)
  for(const b of atlas.slice(0,i))
    assert.ok(a.some((c,j)=>c!==b[j]))
}
assert.deepEqual(chart(1),atlas[0],'chart appearance independent of prior destination')
g.world_disc(3,639,359,78,12)
g.world_disc(2,0,0,117,127)
g.world_disc(1,-10,255,90,22)
g.world_disc(1,100,255,0,22)
assert.deepEqual(bytes.slice(0,65536),before.slice(0,65536))
assert.deepEqual(bytes.slice(987136,5410000),before.slice(987136,5410000))
assert.deepEqual(bytes.slice(5418192),before.slice(5418192))

// Wisp is a rogue planet. Its observed vertical offset must agree with the
// forecast even after looking elsewhere and changing observation order.
set(3)
const origin = draw()
set(3,4)
const drift = draw()
assert.ok(g.world_offset(3,4)>3500 && drift.y>origin.y+26)
set(3,360)
assert.deepEqual(draw(),origin)
assert.equal(g.world_offset(2,4),0)
console.log('PASS seeded Veil chart, occultation, atmosphere, drift, parallax and memory bounds')
