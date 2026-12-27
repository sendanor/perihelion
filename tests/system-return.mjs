// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Coast-back, Cape-back from the approved long-check/probes.json
// SHA-256 006a7cb0c7b92deb40cfb6030d8100c9aec41d74a4e6873510bada59945a44f2.
// Epochs are conditional examples. Moon-relative inertial XYZ, m and m/s.
// Commands are rotating U,V,W accelerations in m/s². Reserve is Δv in m/s.
const cases = [
  { site: 'Coast', body: 4, start: 442899n, end: 715899n, wait: 0, time: 4550,
    pose: [3707.54803843297, 64.02743115533592, 11412.709007355796,
      106.33306954692965, -0.19010861336601556, -34.54345157558756],
    burns: [[914, -2.081068239144367, 7.017024843758939, 0.03061376701766884],
      [189, -6.348925081395373, -2.8815609542004044, -0.026788385363232994]],
    budget: 339.5951830804301, cost: 133.45827718942712 },
  { site: 'Cape', body: 3, start: 522196n, end: 752896n, wait: 45, time: 3800,
    pose: [5320.221853157143, -1371.9440475145782, 10668.315129996565,
      100.19379140977146, 4.07631911826651, -49.44285163993021],
    burns: [[707, -2.2262049337147864, 6.869512031937497, -0.9771678941076777],
      [317, -4.968276045163531, -4.897343094626699, 0.4750486239362592]],
    budget: 349.0344053078111, cost: 122.80877880034123 },
];
const ptr = 1024;
const slot = g => new Float64Array(g.memory.buffer, ptr, 6);
function advance(g, flight, count, [, u, v, w] = [0, 0, 0, 0]) {
  const magnitude = Math.hypot(u, v, w);
  assert(magnitude <= 8 && count >= 0);
  for (let i = 0; i < count; i++) {
    const theta = 2 * Math.PI * (Number(flight.e % 576000n) + 0.5) / 576000;
    const c = Math.cos(theta), s = Math.sin(theta);
    const {ship} = flight;
    const x = ship[0], y = ship[1], z = ship[2];
    assert.equal(g.system_step(ptr, flight.e, s * u + c * v, w, c * u - s * v), 1);
    if (magnitude) {
      assert.deepEqual(g.system_contact(flight.e, x, y, z, ship[0], ship[1], ship[2]), [0, -1]);
    }
    flight.e++;
    flight.spent += magnitude / 60;
  }
}
function begin(g, c, coast = advance) {
  const [x, z, vx, vz] = g.system_center(2, c.start);
  const ship = slot(g);
  ship.set([x, 0, z, vx, 0, vz].map((p, i) => p + c.pose[i]));
  const flight = {e: c.start, ship, body: c.body, spent: 0};
  const [a, b] = c.burns;
  coast(g, flight, c.wait * 60);
  advance(g, flight, a[0], a);
  coast(g, flight, c.time * 60 - a[0] - b[0]);
  return flight;
}

// Index 0 Coast to Kestrel Mill, 1 Cape to Haven. Result aliases XYZ/V at byte 1024.
export function replayReturn(g, caseIndex, coast) {
  const c = cases[caseIndex], flight = begin(g, c, coast), burn = c.burns[1];
  advance(g, flight, burn[0], burn);
  return flight;
}

function residual(g, {body, e, ship}) {
  const [x, z, vx, vz] = g.system_center(body, e);
  const [ex, ez, dx, dz] = [0, 1, 2, 3].map(i => g.system_axis(e, i));
  const arm = body === 3 ? 1200 : -1200;
  const goal = [x + arm * ex, 0, z + arm * ez, vx + arm * dx, 0, vz + arm * dz];
  const d = ship.map((v, i) => v - goal[i]);
  return [Math.hypot(...d.slice(0, 3)), Math.hypot(...d.slice(3))];
}

export function checkReturns() {
  const mod = new WebAssembly.Module(readFileSync(new URL('../build/system-flight.wasm', import.meta.url)));
  const fresh = () => new WebAssembly.Instance(mod).exports;
  for (const [i, c] of cases.entries()) {
    const g = fresh(), flight = replayReturn(g, i);
    const [position, velocity] = residual(g, flight);
    console.log(c.site, flight.e, {position, velocity, spent: flight.spent});
    assert.equal(flight.e, c.end);
    assert(Math.abs(flight.spent - c.cost) < 1e-9 && flight.spent < c.budget);
    assert(position < 0.1 && velocity < 0.01);

    // Reconstruct from a motion-only checkpoint during the last burn, before its final tick.
    const other = fresh(), checkpoint = begin(other, c), burn = c.burns[1];
    advance(other, checkpoint, burn[0] - 1, burn);
    const h = fresh(), cold = {...checkpoint, ship: slot(h)};
    cold.ship.set(checkpoint.ship);
    advance(h, cold, 1, burn);
    assert.deepEqual(cold, flight);
    advance(other, checkpoint, 1);
    const [near, miss] = residual(other, checkpoint);
    const impulse = Math.hypot(...burn.slice(1)) / 60;
    console.log(c.site, 'last thrust omitted', {near, miss, impulse});
    assert.equal(checkpoint.e, flight.e);
    assert(Math.abs(flight.spent - checkpoint.spent - impulse) < 1e-12);
    assert(near < 0.1 && miss > 0.1 && Math.abs(miss - impulse) < 0.01);
  }
  console.log('PASS both return legs, cold motion and omitted final thrust');
}
if (import.meta.main) checkReturns();
