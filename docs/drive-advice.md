# Coasting with a failed drive

The crew can still reach a berth on momentum. At Wisp, the drive cuts
out when the crew seal their suits. The pilot can rotate the ship. A
rotation alone cannot divert the ship or brake it.

## Acceptance

- Keep the impact target, bearing, countdown and sound priority. With a
  disabled drive, replace an impossible burn with **Drive off** or
  **No fuel**. Preserve the active patrol radius. A working ship can
  turn and thrust to escape the police. Against the Navy, pitch and
  thrust to get above or below the lane.
- Leave a cargo lock available for observation in suit isolation or
  with empty tanks. Preserve a speed match already achieved. Suppress
  prompts to follow or match when the drive is unavailable.
- Use the physical capture predicate for advice on fixed approaches.
  Check range, speed and fractional yaw, pitch and roll, in that order.
  Keep radio clearance, the selected port and the contact lock as
  separate conditions. Preserve all flight, fuel, air and reward rules.

The WATT query `drive_warning()` returns zero for no drive warning.
Otherwise it returns the address of the existing short warning in the
game text pool. The phone needs only its truth value for tracking tips.
The HUD uses the actual pilot instruction at (158, 280) for patrols.
The live impact alarm remains first. The phone displays the service
and minimum distance before the maneuver.

## Wisp replay

Start with the three-person, leaking Kestrel test ship from
`air-departure.mjs`. Its packed SHA-256 is
`55e59ed568b6da233816a642d8c4a3676b9f1a1fdc4a8c4b990a802ff30009f1`.
Continue, choose 99, 108, 282, 287, 286, 289 and advance 240 ticks.

With guidance on, the last breath expires after 3,600 local ticks.
The HUD shows Wisp ahead and an impact in 10.0 seconds. A separate
comparison of coast, brake, yaw and yaw with brake reached the same
collision at tick 8748, after 597 further steps. With no guidance or
burn the ship instead remains stationary. After a confirmed tow the
air bottle is full but the leak persists.

From that tow receipt, engage guidance for the indicated number of ticks,
brake until the air runs out at 3,600, then coast to within 12 metres.

| Guidance ticks | Measured speed in m/s | Result with correct attitude |
| --- | --- | --- |
| 2,124 | 1.92 | Ready, dock even on suits |
| 2,125 | 2.0000000000022045 | Too fast, refuse without a write |
| 2,126 | 2.08 | Too fast, refuse without a write |

The comparison uses the unrounded value. On the first path, steer away
for the last 20 ticks to see **Align with port** instead. Capture
restores shore air. Route 293 then returns the crew in year three
with five credits. The ordinary Wisp traces use game commands only.
The dry-tank controls move the remaining propellant to the spent
counter in a disposable test instance, release guidance and cold-load
that result. No synthetic fuel changes occur in the browser.

## Reproduction

Use the pinned compiler and setup in the README. A fresh `npm test`
supplies the standard fixture chain and runs the cockpit check after
the air departure tests. With those fixtures available, run the focused
tests below. Serve the corresponding static build on the local test
server for the browser checks. Run one browser suite at a time.

```sh
npm run lint:source
node tests/drive-advice.mjs --fixtures
node tests/life.mjs --fixtures
node tests/pell-lock.mjs --fixtures
node tests/intercept.mjs --fixtures
node tests/customs.mjs --fixtures
node tests/collision.mjs --fixtures
node tests/movinghit.mjs --fixtures
node tests/drive-advice-browser.mjs --capture
node tests/life-browser.mjs
node tests/pell-browser.mjs
node tests/collision-browser.mjs
node tests/dispatch-browser.mjs
node tests/dispatch-browser.mjs --evade
```

For the negative control, set `GAME_WASM` to the prior ac054b9
module and run `node tests/drive-advice.mjs` without fixture output.
All ten message checks fail. Compare the seven `STATE` lines against
the candidate. Every SHA-256 must match. These comparisons establish
the tested controls and outcomes only. They do not certify every save,
a physical handset or a public release.
