# F01d · Conditional exit replay (P0 Phase B, test only)

26 December 2026. Design decision: Code Cookbook
`perihelion-environmental-flight-limits`, revision
`ccf71d5f-93cd-426e-ad3a-35afa7817d50`, editVersion 1 at replay time.
The [current acceptance criteria](sprint-2-baseline.md#f01d-learnability)
use editVersion 2 (pending, live=false).
F01d remains partial. This study uses the actual fictional game and existing
controller actions. No new damage, loss, gear, physics, save fields,
control automation or production warning are implemented.

Follow the [reviewed A–E gates](sprint-2-baseline.md#f01d-acceptance-order). The proposed private adapter requires separate agreement and independent timing evidence before implementation.

## Reproduction

Run the optional [test oracle](../tests/p0-exit-oracle.mjs) using the
verified published v42 Wasm (source `61c4cc9`, release record `bd32669`)
and the genuine `land-berth.sav` produced by `tests/landing.mjs --fixtures`.
The script does not invoke a compiler or browser and does not change the
normal test suite. For the frozen comparison pass the exact identifiers:

```sh
GAME_WASM=/path/to/v42/game.wasm \
P0_BERTH=/path/to/v42/land-berth.sav \
P0_WASM_SHA=9ed151ae97e90ccc459f2897cf9b0ab2f726a0418494c1151cfcc78100f6a9d7 \
P0_BERTH_SHA=97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8 \
node tests/p0-exit-oracle.mjs
```

The controller provides a byte copy of an actual packed game, never the
live instance. A new Wasm instance cold-restores the exact state. Each
conditional branch then uses real 1× ticks with one stated input held,
followed by existing action 936 (Abort to Orbit while descending, Lift Off
if reached the surface). The control has to be present in the real HD
frame, not merely a known numeric ID. No fixture reserve modifications or
fake trajectory solver. Compare immediate action with the same action
following the illustrative 211-tick continuation (`180 + 30 + 1`). Stop
the ascent replay after 4800 ticks; a cap is unknown, not a guarantee of
survival or a death prediction. Recovery is an existing game outcome, not
destruction. A landed branch can independently reach orbit or need
recovery. The historical 2400 exposure reading is a *laboratory-only*
comparison; reaching orbit while crossing it is not present hull damage.
Current and future actual heat readings are fictional game units.

Every sampled pair leaves the original packed campaign identical. Selected
samples also hash the entire actual live Wasm linear memory before and after
both private trajectories with no intervening live writes. A second cold
private branch and uninterrupted actual flight match the full output save
hash, not just a scalar reserve. This tests deterministic conditional replay
under the enumerated controls and does not grant confidence in unknown
stick input, future arbitrary pilot choices, later equipment, concurrent
carrier behavior or failure models. The source branch adds only review
code/docs. No deployment claim follows from the test.

## Verified v42 observations

Sample time is **not** warning presentation time. The script checks every
30-tick candidate sample from the start until the first matching conditional
status for each calibration, with exact boundary tests at the last known
qualifying and next command times. The independent v41 sweep established
those boundaries; v42 reproduces them, not a new exhaustive sweep of all
later command ticks.

| Actual trajectory | First conditional sample | Last known qualifying command | Window before presentation latency |
| --- | ---: | ---: | ---: |
| Coast +20 minute manual Descend | 690 | 898 | 208 ticks |
| Cape +20 minute manual Descend | 690 | 898 | 208 ticks |
| Coast calm dive, experimental unexposed exit | 1050 | 1245 | 195 ticks |
| Coast abrupt manual takeover at 1900 | 1900 | 2092 | 192 ticks |
| Coast abrupt manual takeover at 2100 | 2100 | 2262 | **162 ticks (fails)** |

At 690 an immediate Abort reaches orbit 3847, peak 31.20055, reserve
415.590081; holding for 211 then aborting requires recovery at 1936. The
first positive local heat at 851 is not a useful warning trigger. At 898
Abort returns at 5069, reserve 280.805742; 899 instead needs recovery at
1991. At 1050 immediate peak 395.51673; delayed peak 2709.55592 with 667
experimental exposure ticks, still reaches orbit. At 1245 the exit remains
unexposed; 1246 has six experimental exposure ticks and still gets to
orbit. These are not new damage or survival outcomes. At both abrupt-change
samples the original guided continuation is assessed, not falsely marked
exit-closing; changing the input invalidates that conditional result. Even
zero compute delay after a late abrupt change cannot meet 180. A proper
specific preflight assessment or withholding the lethal scenario is needed.

All four departure slots (0/10/20/30 minutes) on both pads retain exact
healthy guided outcomes. Coast contacts at 3368 and gets back to orbit at
6348; Cape at 4157 and 7137. The late continuation first reaches the actual
surface; the oracle then follows the actual offered Lift Off and matches
the independently flown save byte for byte, not a false failed Abort.

A genuine second sortie from held orbit consumes the remaining return
reserve without a test-only edit. Coast sample45960 lands 45992, then its
attempted lift uses the remaining reserve and enters recovery at 46891.
Cape sample46740 lands 46781, then its attempted lift enters recovery at
47791. Both actual end reserves are zero, both predicted final save hashes
match uninterrupted flight, and the status is separately
`landing-without-assessed-return`. A one-tick capped control stops in ascent
and reports unknown while its uncapped counterpart reaches orbit. No new
failure, financial charge, or rescue reward has been added.

## Why this must stay a test, not a synchronous preview

Local Node measurements over 84 conditional pairs on the frozen v42 game
(author run) gave a median of 79.05 ms, p95 of 88.81 ms and maximum of 95.59 ms.
Independent QA measured p95 of 99.62 ms in a separate Node run. A whole fresh game
instance uses 9,764,864 bytes of linear memory. These include restore, game
entry points, frame and packing; they are test costs, **not** a measurement
of a future compact private solver or of presented frame time. Even this
modest cadence does not justify allocating/initializing a fresh game or
blocking the UI synchronously. An actual production forecast must stay
within the existing timing/memory limits and measure usable cue delivery,
including worst latency and acceleration. No Pi/device or human evidence.

`land_step` today advances grid, power, weather, tower, local clocks,
contact, recovery and other live side effects; invoking it against the
real active game for prediction is not allowed. The current bounded
`return_trial` in `clearance.watt` is intended for parked/immediate return,
not an arbitrary airborne continuation. Reconstructing the full private
state needs current control mode and effective input, coordinates/velocity,
reserve/heat, compass, held-coast and target, weather/body/time, actual
obstacle/authority and failure context, plus any future approved vessel
identity/equipment condition. Preserve live outcome and recovery ordering;
never conflate stage 5 recovery with loss. The clone oracle bypasses that
refactoring by using a **separate game**; it is not a drop-in solver.

Next research gate: isolate the required pure deterministic step and
private state without affecting existing game; benchmark bounded/resumable
continuation, avoid per-frame cloning, withdraw stale verdict on relevant
control, route, authority, condition, weather and identity changes. Test
pause, focus loss/restore, actual 1× transition before further accelerated
ticks, unknown presentation and real available commands. Warn earlier only
with real assessed context; never steer or spend for manual play. An actual
usable cue must leave ≥180 live ticks against the last actual qualifying
command under every approved new damaging/lethal scenario, including sudden
takeover and cold restart, or the feature remains withheld. The 162-tick
counterexample rules out asserting a generic passing warning today. Preserve
old safe routes and all existing QA/migration/economy gates. No new damage,
loss, equipment, price, schema or later environmental profile is authorized.
