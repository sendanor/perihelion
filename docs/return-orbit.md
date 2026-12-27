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

## Reproduce

Use the repository's pinned compiler, build environment and synthetic
fixtures. Compare the game at parent 6016cac with the game in this change.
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
  The reply began at x377. The final build changes only two code bytes in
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

On the final build in Chrome 159, the desktop test started from the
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
