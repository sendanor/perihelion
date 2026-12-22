import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const { attitude, memory } = new WebAssembly.Instance(module).exports
const basis = new Float64Array(memory.buffer, 20000, 9)
const bytes = new Uint8Array(memory.buffer)
const before = bytes.slice(0, 20000)
const after = bytes.slice(20072)
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-12, a + ' expected ' + b)
function check(yaw,pitch,roll) {
  attitude(yaw,pitch,roll)
  for (let i=0; i<9; i+=3) {
    for (let j=i; j<9; j+=3) {
      near(basis[i]*basis[j] + basis[i+1]*basis[j+1] + basis[i+2]*basis[j+2], i === j ? 1 : 0)
    }
  }
  for (let i=0; i<3; i++) {
    const j = (i+1)%3, k = (i+2)%3
    near(basis[j]*basis[k+3] - basis[k]*basis[j+3], basis[i+6])
  }
}
check(0,0,0)
basis.forEach((v,i) => near(v,i%4 === 0 ? 1 : 0))
check(90,0,0)
near(basis[1],1)
near(basis[3],-1)
check(0,0,90)
near(basis[5],1)
near(basis[7],-1)
for (let yaw=0; yaw<360; yaw+=11)
  for (let pitch=-89; pitch<=89; pitch+=2)
    check(yaw,pitch,(pitch*3+yaw+360)%360)
assert.deepEqual(bytes.slice(0,20000), before)
assert.deepEqual(bytes.slice(20072), after)
console.log('PASS camera axes, handedness, orthogonality and memory boundaries')
