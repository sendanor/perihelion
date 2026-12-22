// The same world direction must stay fixed while the ship travels.
// Only the framebuffer and the private baked density map may change.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const game = new WebAssembly.Instance(module).exports
const { attitude, nebula, planet, memory } = game
const image = new Uint32Array(memory.buffer, 65536, 640 * 360)
const eye = new Float64Array(memory.buffer, 20072, 3)
const sector = new DataView(memory.buffer)
const background = 0xff180a03

function draw(yaw, pitch = 0, roll = 0, time = 0) {
  attitude(yaw, pitch, roll)
  image.fill(background)
  nebula(time)
}
attitude(0,0,0)
const bytes = new Uint8Array(memory.buffer)
const original = bytes.slice()
draw(0)
assert.deepEqual(bytes.subarray(0,65536), original.subarray(0,65536))
assert.deepEqual(bytes.subarray(987136,4067400), original.subarray(987136,4067400))
assert.deepEqual(bytes.subarray(4190280), original.subarray(4190280))
assert.ok(image.filter(pixel => pixel !== background).length > 15000)
assert.ok(image.every(pixel => pixel >>> 24 === 255))
const initial = image.slice()
eye.set([4300,200,-145])
draw(0)
assert.deepEqual(image, initial, 'the galaxy has no ship-scale parallax')
draw(0,0,0,96)
assert.ok(image.some((pixel,i) => pixel !== initial[i]), 'bright stars scintillate')
for (let yaw=0; yaw<360; yaw+=15) {
  draw(yaw, yaw%30 === 0 ? 89 : -89, yaw)
  draw(yaw, (yaw%179)-89, yaw)
}
draw(180)
assert.ok(image.some((pixel,i) => pixel !== initial[i]), 'camera orientation matters')
draw(0)
assert.deepEqual(image, initial, 'return to the same direction')
eye.fill(0)
const views = []
for (const id of [0,1,2]) {
  sector.setUint32(2600,id,true)
  attitude(0,0,0)
  image.fill(background)
  planet(0)
  views.push(image.slice())
}
const limb = 100 * 640 + 418
assert.notEqual(views[0][limb],views[1][limb])
assert.notEqual(views[0][limb],views[2][limb])
// Compare the corona of each actual primary. sky() alone renders the
// Observatory eclipse demonstration regardless of the current route.
game.boot(0)
for(const key of [1,1,1,1]){game.frame(0);game.key(key)}
function corona(id,x,y){
  sector.setUint32(2600,id,true)
  game.frame(0)
  return image[y*640+x]
}
const haven=corona(0,90,110)
const lyra=corona(2,113,197)
assert.ok((haven & 255)>(haven>>16 & 255),'Haven has a warm corona')
assert.ok((lyra>>16 & 255)>(lyra & 255),'Lyra has a blue corona')
assert.ok((haven & 255)>(lyra & 255))
assert.equal(corona(0,90,110),haven,'home light restored on return')
console.log('PASS celestial dust, stars, memory bounds, camera, sector color and light')
