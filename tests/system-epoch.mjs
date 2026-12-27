// Independent unbounded integer oracle for docs/system-flight.md.
// Inputs are synthetic scalar snapshots. No save or running clock is needed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const binary = readFileSync(new URL('../build/system-flight.wasm', import.meta.url))
const { instance } = await WebAssembly.instantiate(binary)
const { system_epoch, system_fold_q, system_fold_h } = instance.exports
const P = 144000n, S = (1n << 63n) - 1n, Cmax = 0xffffff00n, Fmax = 0xffffffffn
const L = S - Cmax, Qmax = L / P
assert.deepEqual([Qmax, L % P], [64051194670554n, 32767n])

// Compare the full mathematical product. Fold only H + F before adding Q.
// Reject out-of-width test vectors before WebAssembly can truncate them.
function check(c, q, h, f) {
  for (const n of [c, h, f]) assert.equal(BigInt.asUintN(32, n), n)
  assert.equal(BigInt.asIntN(64, q), q)
  const ticks = q * P + h + f
  const valid = c <= Cmax && q >= 0n && h < P && Cmax + ticks <= S
  const expected = valid ? [c + ticks, q + (h + f) / P, Number((h + f) % P)] : [-1n, -1n, -1]
  function read(periods, remainder, active) {
    const args = [Number(c), periods, Number(remainder), Number(active)]
    return [system_epoch(...args), system_fold_q(...args), system_fold_h(...args)]
  }
  const actual = read(q, h, f)
  assert.deepEqual(actual, expected, `C=${c} Q=${q} H=${h} F=${f}`)
  if (valid) {
    const [epoch, periods, remainder] = actual
    assert.deepEqual(read(periods, remainder, 0n), actual, 'fold conserves E and is idempotent')
    assert.equal(system_epoch(Number(Cmax), q, Number(h), Number(f)), epoch + Cmax - c)
  }
  return actual
}

const rejected = [-1n, -1n, -1]
assert.deepEqual(check(0n, 0n, 0n, 0n), [0n, 0n, 0])
assert.deepEqual(check(4551n, 3n, 0n, 6348n), [442899n, 3n, 6348])
assert.deepEqual(check(4551n, 3n, 78508n, 7137n), [522196n, 3n, 85645])
assert.deepEqual(check(Cmax, Qmax, 26419n, 6348n), [S, Qmax, 32767])
assert.deepEqual(check(Cmax, Qmax - 1n, P - 1n, 32768n), [S, Qmax, 32767])
assert.deepEqual(check(4551n, Qmax, 26420n, 6348n), rejected)
assert.deepEqual(check(4551n, Qmax - 1n, P - 1n, 32769n), rejected)
assert.deepEqual(check(4551n, 2n, P - 1n, Fmax), [4551n + 3n * P - 1n + Fmax, 29829n, 23294])
assert.deepEqual(check(4551n, 2n, P - 1n, 1n), [4551n + 3n * P, 3n, 0])
assert.deepEqual(check(Cmax + 1n, 0n, 0n, 0n), rejected)
assert.deepEqual(check(Fmax, 0n, 0n, 0n), rejected)
for (const h of [P, Fmax]) assert.deepEqual(check(0n, 0n, h, 0n), rejected)

// A current-sum-only test would pass. A wrapped product could even look like zero.
assert.equal(4551n + (S / P) * P + 44908n + 6348n, S)
assert.deepEqual(check(4551n, S / P, 44908n, 6348n), rejected)
assert.equal(BigInt.asUintN(64, (1n << 57n) * P), 0n)
for (const q of [-1n, -2n, -(1n << 63n), S / P + 1n, 1n << 57n, S]) {
  assert.deepEqual(check(0n, q, 0n, 0n), rejected)
}
for (const e of [(1n << 53n) - 1n, 1n << 53n, (1n << 53n) + 1n]) {
  assert.equal(check(0n, e / P, e % P, 0n)[0], e)
}

// Reuse the signed arithmetic boundary matrix in tests/sortie-clock-audit.mjs.
let accepted = 0, denied = 0
for (const f of [0n, 1n, 7137n, P - 1n, P, 2n * P + 1n, Fmax]) {
  for (const h of [0n, 1n, 6508n, 78508n, P - 1n, (L - f) % P]) {
    const last = (L - h - f) / P
    for (const q of [0n, last - 1n, last, last + 1n]) {
      if (check(4551n, q, h, f)[0] < 0n) denied++
      else accepted++
    }
  }
}
assert.deepEqual([accepted, denied], [126, 42])
console.log('PASS system epoch and fold, signed limit, forged and unknown Q, unsigned C/H/F, 126 matrix folds and 42 matrix rejections')
