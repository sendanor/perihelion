# Thorn tether approach

Local F04c2 experiment. Fly the orbit, match Thorn, choose **Scan Mouth**
and **Tether EVA**. The ship remains in matched flight. The pilot uses a
powered winch on a lateral guide at the airlock and a forward feed. There
is no propulsion charge, cargo transfer, landing clearance or new owner.

The rails measure displacement relative to Thorn's moving orbital
reference. One step equals 1/60 metre. The 1 and 3 m/s commands move one
and three steps per campaign tick, respectively. Trim moves one metre in
60 ticks. The mouth is 6 m ahead, 2 m right. Its radius is 1 m and the
suit radius is 0.5 m. Aim with two right trims and use the 1 m/s feed.
At 5 m a speed or alignment fault stops the winch a metre before the lip.
Trim or retry slowly. At 8 m the suit is inside the throat. Reel Back
reverses the forward and lateral travel in that order, including during
a partial trim. The 3D visor traces the lit lip and inner bore from these
same coordinates. This models a rail-guided pilot, not free EVA, a
rotating irregular body, a cargo lift or a constructed room.

The v6 word at extension +4056 still holds the previous arrival during
return planning. Only outbound matched Thorn, stage 7, permits an active
tether there. A zero value remains aboard. A return plan requires reeling
all the way back. Save size stays unchanged. Earlier builds reject a save
made during EVA. Reel back before transferring to an earlier build.
The source checks mode, position, clock headroom and the moving body's
actual survey history on import. The return window and sunlight survey
use current time after retraction.

## Reproduction

Run node tests/orbits.mjs --thorn, then node tests/thorn-entry.mjs --fixtures.
The two original pre-match saves remain valid. Compare the inventory at
both stops, after recovery inside, and back at the airlock. Fly a third
route carrying 12 ore. Check both the interrupted trim and the missed
approach before docking at home. No stock should move. With the local
build served, run node tests/thorn-browser.mjs --enter to test both
windows in Chrome offline using phone emulation and a cold return.

Use node tests/thorn-keys.mjs to repeat the offline approach with a
640 × 360 desktop keyboard. Confirming the scan twice must not send the
pilot outside. Tab to Tether EVA and choose it explicitly. A second
Enter on the replaced scan menu only places focus.

## Observable chamber

The bore now opens into a natural chamber rather than dropping the visor's
rays into black space at 6 m behind the lip. A 2.6 m radius cavity with its
centre 2.4 m farther in shares the bore's 1 m radius at the junction. Rays
can hit the textured far surface only when they pass through the actual
circular neck. The view and its range both use the same neck coordinate.
The existing pilot stop remains 8 m from the airlock; the neck is 12 m
from it. **Chamber ahead 400 cm / out of reach** is an observation, not an
entry command or a constructed room.

The original rim, alignment, speed, rail, air, locker, ownership and
material rules do not change. No new movement, excavation, cost, stored
record or save version is introduced. Later entry and room construction
need a separate design for extended reach/retraction, per-room ownership
and material commitments, and validation of reachable staged saves. Do not
reuse the return-plan word for an additional persistent room ledger.

### Local check

`node tests/thorn-chamber.mjs` uses the real pre-match and quarry-load
fixtures produced by the existing Thorn tests. Run with
`LEGACY_WASM=/path/to/prior/game.wasm` for the cross-build comparison,
and `--captures` for raw 640 × 360 RGBA frames. The independent JS oracle
checks the ray at both lip and neck; it rejects any visual change outside
their shared opening. On v41 the test fails because the ray hits black
space. On the candidate both routes retain identical save bytes and action
lists at every step. The missed rim is unchanged. The chamber adds 208
textured pixels in the initial approach, 1,324 after alignment, 1,808 at
the lip and 4,120 at the inward stop (including edge samples). Cold
restore retains the exact view. Installation, deposit and withdrawal
retain the original stock, owner and control semantics.

The existing Thorn entry, locker and orbital checks passed. Offline Chrome
passed both phone sizes in portrait/landscape (including the new range
line, build, deposit, repeat tap, cold restore and withdrawal) and the
desktop keyboard route. Alternating 100 Wasm frame samples of the same
stopped pilot after 30 warmup frames per build measured median 4.566 →
5.139 ms and p95 5.279 → 6.145 ms on the development machine. This is not
a physical phone or Raspberry Pi benchmark. No full release suite or
deployment is claimed.
