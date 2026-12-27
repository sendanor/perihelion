# Return Orbit on the transfer planner

27 December 2026 · FL06h · local presentation check

## What the pilot sees

**Plan Return** prepares the inbound leg. Its target is **Return Orbit**.
Cancelling before ignition restores the prior encounter, including its
permission state. Matching velocity at the return point still requires a
separate radio exchange and a docking decision. The action does not set
the pilot's home, select Haven or Kestrel Mill, or fulfill a contract.

This is the original planner endpoint 0. Its stored trajectory, radio
state and recorded violations matter to existing saves. For example,
after a Nacre visit, two careers can have the same 44 navigation bytes at
tick 300210 but different lane berths on closing the planner. Preserve
that distinction. The physical mapping of the planner and lane is still
open under the [system frame rules](system-frames-v1.md).

## Initial label revision at 43d6769

Use the repository's pinned compiler, build environment and synthetic
fixtures. Compare the game at parent 6016cac with 43d6769.
Save the parent binary before rebuilding.

```sh
node scripts/build.mjs --ledgers
node tests/landing.mjs --fixtures
node tests/orbits.mjs --thorn --return-radio
node tests/orbit-crane.mjs --fixtures
node tests/orbit-air.mjs --fixtures
node tests/cross-sortie.mjs --fixtures
node tests/berth-authority-probe.mjs --require-mooring
npm run lint:source
```

With the local build served as described in README, run these separately.

```sh
node tests/orbits-browser.mjs --return-radio
node tests/orbits-browser.mjs --mobile
node tests/paused-report-browser.mjs --crane-report
```

### Scope and evidence

- Game build `1fb7e98863116bda`. Both pinned native and guest links produced
  game SHA-256 `b96aa75310e1b31c3719cfddc6b6680fbde824f5606d40ae483c32e110a18de5`
  and ledger `8d9cfe26b0894b867d0002a24edc048047245f8382836534917ab2a12f4d2278`.
- Negative control with GAME_WASM pointing at the parent failed on the
  missing Plan Return label. The new planner also checks Return Orbit,
  Inbound and Return Fuel before ignition and the target after a cold
  load. Back must restore the exact receipt and ship state.
- The first build compiled six units for each link on C3. We rebuilt
  unit 5 in each for the final alignment, verified the other ten inputs
  and outputs byte for byte and relinked both. All 73 guest checks passed.
- Independent comparison of the initial text revision against the parent found identical executable
  sections and identical initial memory after accounting for the nine
  text substitutions. All 348 comparisons across a Nacre return agreed.
  The wrong track command left the save unchanged. The matched return
  still had no permit.
- That first revision (bc2bd6e1) passed the mobile transcript checks but
  failed the new cockpit geometry check. Return Orbit extended to x396.
  The reply began at x377. The aligned build changes only two code bytes in
  the radio row, starting the reply at x404. Independent cold replays
  covered silence, answer, grant and docking on each of Nacre and Return
  Orbit. All eight kept the same saves and choices. The widest reply
  ended at x548 in the 640-pixel buffer.
- Both readers reproduced all 156 archived fixture saves. Corrupting the
  last byte or truncating the input failed without displacing the current
  career in all 624 trials. The berth probe produced identical output.

### Offline browser evidence

The initial keyboard flight and crane report passed on the first text
revision. Running a new desktop context inside the mobile test failed
with an offline reload error and then exceeded a 50-second process
limit. Neither attempt counts as a pass. Run separate controls with
independent profiles. Stage a synthetic receipt at document start only
once. Establish worker control before disconnecting. Check the actual
response source and persisted bytes before Continue.

On the aligned build in Chrome 159, the desktop test started from the
Nacre coast return at tick 300210. The receipt SHA-256 was
`c5f1b32701b4374c0fda3584a2a6a9aec7b8c38d0981af6e942c6243c065590a`.
The worker served the disconnected reload. Enter resumed the same
receipt. The measured desktop line at 1280 × 720 ended its name at 792,
started its reply at 808 and ended at 1084. The independent mobile trip
used 63 fuel per leg at ticks 44045 and 300210. The labels fit both
orientations at 320 and 390 CSS pixels on the shorter side. Reloading
and cancelling the inbound plot recovered the exact Nacre receipt.
The second plan flew back and closed normally. These were browser
emulations. The crane keyboard case was not rerun after alignment.

This change provides no link between the two flight models. In particular,
End Sortie still restores a stored berth without flying the missing leg.
The distinct full regression, upgrade and release gates remain open.

## Reserve and return cost · FL06i

In 43d6769, a Nacre coasting return quoted 31 for injection and 32
for capture. The additional reserve was correctly zero on the last leg
but the row said Return Fuel 0. A powered return also showed zero.
A player could read this as a free trip.

Keep the cost calculation and storage unchanged. Show **Return Reserve**
outbound, equal to the additional coast allowance on either route. Show
**Return Total** inbound, from the same nav_need used by the departure
check. Verify both deductions, even when the displayed coast price
differs from the chosen powered price.

| Nacre route | Outbound minimum | Inbound minimum | Inbound charges |
| --- | ---: | ---: | ---: |
| Coast | 126 | 63 | 31 + 32 |
| Powered | 249 | 186 | 93 + 93 |

Independent checks accepted each minimum and rejected one unit less
in isolated memory copies. On the ordinary trip cancellation restored
the original receipt with no debit. The Vesper powered plan separates
the 138 reserve from the 218 return cost. The three targets and both
route types retain the earlier arrival dates, impulse prices, cumulative
charges and exact radio receipt. The previous game fails the updated
test at the outbound reserve label.

Build `9dbc204f09fd9ae1` uses the same pinned compiler. The new label
changed all generated compilation inputs. All six game and six ledger
units were checked again against C3. Links match the native game
`6a173eb5e49dcf90ee4bbebd98d9bd8a8edbbc4d6d77bb6d50aace535dc0019b`
and ledger `f4574df36557a766991f641a661a4e964acbd74efb1bbed0996b8580d637cd28`.
All 73 inline guest checks passed. The direct station probe produced
the same output. Both this and the original pre-label reader reproduced
156 archived saves each with 624 atomic refusals across both readers.

Chrome 159 on the final local build passed the independent mobile flight
and desktop receipt checks. The mobile test inspected both directions
at 320 × 568, 568 × 320, 390 × 844 and 844 × 390. Return Reserve 63
on the outbound plot became Return Total 63 on the inbound plot beside
the 31 and 32 impulses. Both legs actually consumed 63. The desktop
offline receipt retained the 792, 808 and 1084 pixel coordinates.
These checks cover the fare display and the earlier layout issue only.
