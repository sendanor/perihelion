// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Isolated FL06 model. E is a known, nonnegative signed i64 at 60 Hz.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const module = new WebAssembly.Module(readFileSync(new URL('../build/system-flight.wasm', import.meta.url)));
assert.deepEqual(WebAssembly.Module.imports(module), []);
const { memory, system_body: body, system_center: center, system_axis: axis,
  system_mu: mu, system_radius: radius, system_step: step } = new WebAssembly.Instance(module).exports;
const bytes = new Uint8Array(memory.buffer), end = bytes.length, max = (1n << 63n) - 1n;
const gm = [NaN, 9.6e9, 1.5e8, 0, 0], radii = [NaN, 40000, 10000, NaN, NaN];
const n = 2 * Math.PI / 9600, a = Math.cbrt((gm[1] + gm[2]) / n ** 2);
function state(id, e) {
  const phi = 2 * Math.PI * Number(e % 576000n) / 576000;
  const r = (id === 2 ? 64 : -1) * a / 65;
  let x = r * Math.sin(phi), z = r * Math.cos(phi);
  if (id === 3) { // Haven is 60 degrees ahead of the moon as seen from the giant.
    x += a * Math.sin(phi + Math.PI / 3);
    z += a * Math.cos(phi + Math.PI / 3);
  }
  return [x, z, n * z, -n * x];
}
function close(actual, expected, limits, label) {
  assert.equal(actual.length, expected.length);
  expected.forEach((v, i) => assert(Math.abs(actual[i] - v) <= limits[i],
    label + ' field ' + i + ' got ' + actual[i] + ', expected ' + v));
}

// Decimal orbit integration samples for Kestrel Mill, ordered E, X, Z, Vx, Vz.
// vectors.json SHA-256 1a89bc633843c0456a763e171498aa0ad75003f5070db72f7a4aeaf052c4396b
const samples = [
  [0n, 250259.15281707465, 140172.88963034656, 88.1906803937364, -157.74065755977702],
  [1n, 250260.62264770104, 140170.2606115266, 88.18899476812699, -157.74160083114666],
  [4109n, 256059.7009370971, 129240.99867171196, 81.18269900412506, -161.46589565626525],
  [90196n, 257188.51630920797, -121629.8367687898, -80.33253239300595, -163.38236359297224],
  [144000n, 147188.8590003645, -240128.30685618537, -158.43517722613367, -93.09110391558362],
  [575999n, 252028.02942538686, 136362.05588360838, 87.04025247754251, -158.5997421686282],
  [576000n, 252029.48008207337, 136359.41254689326, 87.03854989909985, -158.60066364004643],
  [612459n, 285016.48346258793, 32306.14804635596, 20.213899813111507, -179.58593850803788],
  [612460n, 285016.8203449231, 32303.154945574126, 20.21198041420499, -179.58615530837392],
  [4294967296n, -271712.8707727797, -60783.50059376168, -43.508383675862255, 180.6921449359239],
  [9007199254740992n, 255440.6310741912, -106230.28944145769, -73.58623066543848, -171.73356701872504],
  [9007199254740993n, 255439.40462106589, -106233.15166093338, -73.58814436919035, -171.73277006026143],
  [9223372036854775806n, 283929.61395882495, -19046.627389983143, -14.91601864220044, -181.41095304970216],
  [9223372036854775807n, 283929.3653422111, -19049.65090475125, -14.917975019114872, -181.41081912016816],
];
const before = bytes.slice();
for (const id of [1, 2, 3, 4]) {
  assert.equal(mu(id), gm[id]);
  assert.equal(radius(id), radii[id]);
}
for (const [e, ...k] of samples) {
  const h = state(3, e);
  for (const id of [1, 2, 3, 4]) {
    const actual = center(id, e);
    assert.deepEqual(actual, [0, 1, 2, 3].map(i => body(id, e, i)));
    close(actual, id === 4 ? k : state(id, e), [2e-8, 2e-8, 2e-11, 2e-11], 'body ' + id + ' at ' + e);
  }
  const [x, z, vx, vz] = k.map((v, i) => v - h[i]);
  const d = Math.hypot(x, z), ex = x / d, ez = z / d, rate = ex * vx + ez * vz;
  const dx = (vx - rate * ex) / d, dz = (vz - rate * ez) / d;
  close(Array.from({length: 7}, (_, i) => axis(e, i)),
    [ex, ez, dx, dz, ez * dx - ex * dz, d, rate],
    [1e-12, 1e-12, 1e-14, 1e-14, 1e-14, 2e-8, 2e-11], 'axis at ' + e);
  // A fixed relative velocity or omitted rotating-frame transport changes the measured motion.
  if (e === 0n) {
    assert(Math.hypot(vx, vz) > 3);
    assert(Math.hypot(vx - n * z, vz + n * x) > 6);
  }
}
for (const [id, e] of [[0, 0n], [-1, 0n], [5, max], [4, -1n]]) {
  if (e >= 0n) assert([mu(id), radius(id)].every(Number.isNaN));
  assert.deepEqual(center(id, e), [NaN, NaN, NaN, NaN]);
  for (let i = 0; i < 4; i++) assert(Number.isNaN(body(id, e, i)));
}
for (const i of [-1, 4]) assert(Number.isNaN(body(1, max, i)));
for (const i of [-1, 7]) assert(Number.isNaN(axis(max, i)));
for (let i = 0; i < 7; i++) assert(Number.isNaN(axis(-1n, i)));
assert.deepEqual(bytes, before, 'queries wrote to memory');

// Analytic moving primaries in SI. Advance position first, then average the two forces.
export function reference(ship, e, thrust, ids = [1, 2], next = e + 1n) {
  function accel(p, t) {
    const result = thrust.slice();
    for (const id of ids) {
      const [x, z] = state(id, t);
      const dr = [x - p[0], -p[1], z - p[2]], dist = Math.hypot(...dr);
      assert(dist > radii[id]);
      dr.forEach((v, i) => { result[i] += gm[id] * v / dist ** 3; });
    }
    return result;
  }
  const v = ship.slice(3), a0 = accel(ship, e);
  const p = v.map((u, i) => ship[i] + u / 60 + a0[i] / 7200);
  const a1 = accel(p, next);
  return [...p, ...v.map((u, i) => u + (a0[i] + a1[i]) / 120)];
}
const moon = [2300, 4500, state(2, 0n)[1] + 11800, 112, -23, -10];
const flights = [
  [1024, 0n, moon, [0, 0, 0]],
  [128, 575999n, [42000, -7000, 6800, -2, 8, 3], [0.25, 0.125, -1]],
  [end - 48, max - 1n, [19200, 82100, -91500, 4, 7, 3], [-1, 2, 3]],
];
for (const [ptr, e, ship, thrust] of flights) {
  const expected = reference(ship, e, thrust);
  const slot = new Float64Array(memory.buffer, ptr, 6);
  bytes.fill(0x3f);
  slot.set(ship);
  const old = bytes.slice();
  assert.equal(step(ptr, e, ...thrust), 1);
  close([...slot], expected, [1e-9, 1e-9, 1e-9, 1e-11, 1e-11, 1e-11], 'step at ' + e);
  for (const [start, stop] of [[128, ptr], [ptr + 48, end]])
    assert.deepEqual(bytes.subarray(start, stop), old.subarray(start, stop));
  for (const wrong of [reference(ship, e, thrust, [1]), reference(ship, e, thrust, [2]),
    reference(ship, e, thrust, [1, 2], e), reference([...ship.slice(0, 3), 0, 0, 0], e, thrust)])
    assert(wrong.slice(3).some((v, i) => Math.abs(slot[3 + i] - v) > 1e-10), 'weak velocity control at ' + e);
}
const rejected = [
  ...[0, 80, 120, 127, end - 47, end, -1].map(ptr => [ptr, 0n, 0, 0, 0]),
  [1024, -1n, 0, 0, 0], [1024, max, 0, 0, 0],
  [1024, 0n, NaN, 0, 0], [1024, 0n, 0, NaN, 0], [1024, 0n, 0, 0, NaN],
];
bytes.fill(0x3f);
new Float64Array(memory.buffer, 1024, 6).set(moon);
const original = bytes.slice();
for (const args of rejected) {
  assert.equal(step(...args), 0, 'accepted ' + args);
  assert.deepEqual(bytes, original, 'partial write on ' + args);
}
console.log('PASS system flight', samples.length, 'epochs,', flights.length, 'steps,', rejected.length, 'atomic rejections');
