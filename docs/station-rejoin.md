# Recovering from a lateral burn

## Acceptance

After a Navy warning, let a player pitch and burn out of the scan cone and
re-engage guidance. The ship must approach the selected berth under power,
retain the warrant and honour the ordinary capture rules. The reverse route
must work as well. A manual input must take control immediately. A late
impact must still produce a real rebound, release guidance and checkpoint.

## What changed

The baseline controller chose a speed from range alone. After a strong
vertical burn, aiming at the berth and braking compete for the same vector
impulse. On the original 20/52/5/490/8 approach the ship passed the
berth plane at speed. At C12724 its closest sampled range was 1.681728 m
and its speed was 29.569404 m/s. It then hit the taper at C13037.

Only unlocked guidance in the switchable home corridor uses the new
budget. For a closing trajectory the controller deducts the projected
miss outside the 12 m capture envelope from the distance used to calculate
cruise speed. It keeps the true range for direction. Both the HUD and
the controller read the same unrounded closest point on the velocity
ray. The HUD alone truncates to an integer. When the ship has already
passed the selected axial plane and is still moving outward, guidance asks
for zero axial speed while centring. Once the ship can reverse, guidance
aims at the berth again.

These are requested velocities. The drive still clips their combined change
to the available impulse, spends fuel and power, and respects heat and
cabin isolation. The solver still checks each swept segment. A permit,
an actual capture and a manual override remain separate decisions.
The ten-second alarm projects current relative motion. Turning alone
changes attitude. A pilot trying to steer out of danger also needs thrust.

This is local control, not a path planner. A late approach can still hit a
station. The change does not connect the planetary lander to these berths.

## Reproduce

Use the project's pinned compiler and the regular build. Run the following
after the normal fixture producers, or run the registered test sequence.

```sh
node tests/landing.mjs --fixtures
node tests/shipyard.mjs --fixtures
node tests/station-rejoin.mjs --sweep
```

The two inputs are synthetic gameplay records, ship-pre-navy (SHA-256
d5baf2c6e04d8efa0f00ab31bc0fb974002b19f5bb93543999920b6be7936d71)
and land-berth (97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8).
Run with GAME_WASM pointing to the previous module to check the negative.

- At patrol launch C10451 use a neutral lead of 8, 20 or 32 ticks. Pitch
  for 45, 48, 50, 51, 52, 53, 55, 57, 60 or 62 ticks. Coast for 5, burn
  for 390, 425, 480, 490, 492, 500 or 510 ticks, coast for 8 and press F.
  Baseline 3da70e9 docked 129/210. The corrected module docked 210/210.
  The registered subset checks per-tick displacement, the maximum impulse
  for the loaded rig, conserved fuel and exact cold replay. The reference
  20/52/5/490/8 flight now docks at C13128.
- For Haven after Continue, open the journal, choose 53 and confirm 84.
  Engage guidance to C7952 and use 0/52/5/101/8. Docking succeeds.
  One extra burn tick reaches the back wall at x = −144 m. The resulting
  rebound is an expected failure of that manoeuvre.
- The two committed synthetic saves come from the original 3da70e9
  20/52/5/490/8 flight. Continue past C11026 under guidance and pack
  immediately at C13026 and C13027. No fields are edited. The original
  contact was at C13037. New guidance can still recover from the first
  file. The next one must hit the taper at C13041. Steering alone must
  release guidance while retaining the current speed.
- A rejected experiment braked straight ahead on a near-tangent approach.
  It added 20 contacts in a 160-case geometry sweep. Keep the 31.9 and
  32.1 m controls at both mouths in tests/collision.mjs and verify the
  near-tangent pair on each side of zero closing speed.

Serve the local build and run tests/dispatch-browser.mjs with --evade.
The actual touch test keeps the original 8200 ms manual burn. The shorter
--short-burn control is separate. Run tests/collision-browser.mjs in its
ordinary, --wings and --mill modes, plus tests/save-warning-browser.mjs,
to check the warning, target, radio and instruments while offline.

## First frame after impact

Keep the pilot and drive model unchanged. A collision can clear an alarm
or instantly replace it with a new prediction. The phone samples ordinary
instruments at 32 ms intervals, while a rendered flight frame may be just
16 ms after the preceding one. The WATT alarm publishes its time in tenths
of a second and the addresses of its object, direction and advice. If one
changes, refresh the whole instrument panel for that frame.

To recreate the C12814 fixture, follow the original 3da70e9 Kestrel route
above and save at C12814 after engaging F at C11026. The file SHA-256 is
`fa1604d8e7f953fe281a8d03d9bc83e9963eac3a788e91248cbe9c659e18a19c`.
Hold pitch up for 60 ticks and coast for 67 more. On the next tick the
ship rebounds at C12942 and the next impact changes from 0.1 to 4.4 s.
For the other case resume the C13027 save and let guidance run for 13
ticks. On the following tick at C13041 the old warning must disappear.

Serve the local package. Run `node tests/alarm-frame-browser.mjs`.
The test generates the two last pre-impact checkpoints with the shipping
Wasm. It advances the game callback by 17 or 32 ms in a real offline page
and compares the first contact frame with a new page restored from the
game's own saved result. Check the full telemetry, slot and warning. The
clock is controlled for ordering, so this is not a device timing study.

On 27 December 2026 Chrome 159 showed stale readings at 17 ms on
7e0d077 for both cases and both orientations, with fresh readings
at 32 ms. The isolated host candidate da2b9725a5294c9f showed the
correct time and instruments on all eight first frames at 390 × 844
and 568 × 320. Each checkpoint matched the direct game replay and
survived offline reload. Independent advancing-frame checks observed
one stale callback on the old host and immediate updates in three
new runs. No change to the packaged flight module.
