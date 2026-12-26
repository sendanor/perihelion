# Read-only guided return heat advisory

This is one observational part of F01d/F01e, using the existing fictional
heat reading. The early environmental escape warning, protection, damage,
loss, equipment and save review remain open. No new heat meter, simulation
step, route gate, state field, service, hazard or damage is introduced.

The named and free-pin briefings report **Lift Peak** separately from the
descent's peak heat. Held-orbit rows each retain their own prediction. A
parked pilot sees the immediate guided return peak next to the existing
fuel advisory; the cockpit's Heat is the current reading. The forecast
includes initial heat and the maximum over the same bounded ascent, rounded
up. **Peak High** marks the existing 1800 fast-time threshold; **Peak >2000**
marks a peak above the existing strict thrust threshold, not a claim that
the solver actually derated on any step. The initial reading is included,
which can cool below that threshold before the first thrust step.

Only an ascent reaching stable orbit reports a number. Fuel depletion,
obstruction or an unfinished 4800-tick trial reports **Peak Unknown**.
The original fuel result remains visible and independent. This is not a
heat safety guarantee, an early escape warning or a prediction of damage.
Actual heat, weather, the manual option, recovery and clearance remain
unchanged.

## Repeat

Build with the pinned WATT. Use existing genuine fixture generators:

```sh
node tests/landing.mjs --fixtures
node tests/customs.mjs --fixtures
node tests/veil.mjs --wisp
node tests/wisp.mjs --fixtures
node tests/return-fuel.mjs --fixtures
node tests/return-heat.mjs
node tests/waypoint.mjs
node tests/beacons.mjs
```

Set `RETURN_CONTROL` to the unchanged v41 game Wasm to compare actual
launch, touchdown and completed ascent bytes from all eight named weather
runs, a far-side pin and an actual Wisp landing. The control at the valid
heat boundaries 1799, 1800, 2000, 2000.0001 and 1,000,000 also flies the
same route and preserves the exact save. The mixed held-orbit fixture
qualifies Coast's return but Cape's fuel-short trial cannot borrow its peak.
The held sites retain separate cached thermal forecast values.

The explicit capped-trial experiment modifies **only** the private trial
cap in an isolated copy of the linked Wasm. It is not a production build.

```sh
node tests/return-heat-cap-control.mjs build/game.wasm build/capped-ascent.wasm
RETURN_CAPPED_CONTROL=build/capped-ascent.wasm node tests/return-heat.mjs
```

The one-step private trial reports `AUTO LIFT / UNKNOWN PEAK UNKNOWN`.
The actual ascent reaches the identical orbit with the exact same saved
bytes as the unmodified candidate. This covers the incomplete branch
without editing a live clock, physics or save schema.

Serve the candidate dist to run `node tests/return-heat-browser.mjs` with
actual `return-first-0.sav` and `return-pad-0.sav` from return-fuel. The hot
input fixture is a valid test control, not an available gameplay command.
Chrome's desktop accessibility report and mobile notice include the peak.
The offline cold restart retains the staged bytes. Both lift buttons are
visible, and the notice fits 320×568, 568×320, 390×844 and 844×390. Generate
tower fixtures with `node tests/tower.mjs --fixtures` and repeat the actual
unfiled Coast/Cape landing in `node tests/return-heat-browser.mjs --citation`
to preserve the existing receipt and hull status alongside the advisory.

## Evidence boundary

The candidate is based on the verified v41 source e516e06 with its release
report at 9881035; v41 Wasm `69ea24e1149690a7569aa5304ee601aea281384b2cc425078db25257efc49679`.
Actual initial named round trips measured Coast ascent peaks 135.714
(clear) and 121.311 (+20 min snow), Cape 142.203 (clear) and 122.967
(+20 min lightning). The far-side pin and Wisp returns measured 123.315
and 143.610. Their forecast values round up, with no change to the actual
save or physical steps. Existing threshold, reserve, manual lift, beacon,
return, waypoint and tower checks remain required.

The final candidate Wasm SHA-256 is
`707926519f1df92ce6281774e5b6be90bf66dfe43cacaf72f520d990e56168b1`;
the test-only cap control is
`945949cb5f31cee3202540d9c8b934f6fbbd4403a0e54830232a880997bace2b`.
The candidate adds a local maximum to existing successful ascent trials
and no additional solver iterations or linear memory pages. Linked Wasm
417,221 → 417,550 bytes; gzip 199,552 → 199,691 bytes. Both instantiate
9,764,864 linear-memory bytes. In 30 interleaved local Node HD parked
frames after warmup, old/new p95 was 26.426/23.640 ms (complete return)
and 27.184/25.832 ms (insufficient fuel). These observed timings are not
a claimed optimization, Pi result or combined browser qualification. No proof of the required 180-tick
advance warning, human results, hardware results or combined release
qualification is implied by these checks.
