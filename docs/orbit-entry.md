# One final coast into a held orbit

FL06d · 27 December 2026 · isolated local change to the ascent integrator

The player can take over on the final tick of a climb. Automatic and
manual flight must then reach the same place at the same time if neither
asks for thrust. Once the hold begins, waiting must spend no simulation
ticks. Reloading a held ship must preserve the state originally saved.

## What moved

The ascent controller used to return success immediately on finding a
circular state within tolerance. The caller had already charged a tick.
Position stayed fixed at about 111.8 m/s. The same saved input under
manual control travelled 1.86339 m in that interval.

The controller now sends one unpowered step through the existing
integrator before returning success. Both the real flight and its
scratch forecast use this path. Gravity and cooling run once. No new
steering rule, time base, propellant charge or save field was added.
An already held ship never enters the climb controller.

## Acceptance checks

In the pinned source tree use the compiler specified in the verification
record. The standalone ascent test builds its own small module. The linked
test uses the actual game. The independent step starts from a copy of the
120 incoming bytes and calls the existing integrator with zero thrust.

```sh
npm run lint:source
node tests/ascent.mjs
npm run build
node tests/ascent.mjs --linked
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures
HELD_ORBIT_SAVE="$PREVIOUS_BUILD/land-reentry.sav" node tests/waypoint.mjs
```

With the earlier game from `42631ba`, the new step comparison fails
with “orbit acquisition must integrate its last tick”. Both launches
and four reversals pass on the new game. The tests also exercise a cold
ascent, an unpowered revolution, exhausted reserve and hard contact.
The independent check compares Coast and damaged Cape from ticks 6347
and 7136 with takeover 934. Both arrive in hold one tick later with the
same position, velocity, heat and reserve as manual flight. Cape has a
signed zero in the manual burn Y component. Its first free step after
998 gives identical bytes. Old holds load unchanged.

### Re-entry after the workshop rover trip

Use the two complete fixture digests in [the test table](../tests/orbit-fixture.mjs).
The rover route has 4105 weather history ticks, beginning its hold at
flight tick 6349. Other expeditions have different starting conditions.
The controller waits 34800 ticks for Coast or 36000 for Cape. The
scheduled and manually timed descents have identical touchdown saves.

| Hold | Destination | Descent ticks | First contact tick | Remaining m/s |
| --- | --- | ---: | ---: | ---: |
| Earlier 4ebed4a8 | Coast | 4847 | 45996 | 109.960949 |
| New 4720db9a | Coast | 4846 | 45995 | 110.023119 |
| Earlier 4ebed4a8 | Cape | 4695 | 47044 | 112.152422 |
| New 4720db9a | Cape | 4694 | 47043 | 112.205857 |

The old hardcoded re-entry and free-pin assertions failed on the new
trajectory. Fly each return to measure contact by stage, then check both
sides of the fuel boundary. From 465 m/s, descent to the far pin and
subsequent automatic ascent spent 461.00779264090636 m/s on the earlier
route and 461.0233600204351 m/s on the new one. Both retain the ±0.000001
m/s pass and fail controls, with a cold landing in between. The old
pre-weather control remains separate.

Serve the local `dist` over loopback. With Chrome and Playwright as in the
README, run `node tests/overflight-browser.mjs` and the same command with
`--touch`. The old desktop sequence chose Free Pin and timed out. Use
three Tabs from Coast to reach Plan Passes and verify that the persisted
order for Coast contains a positive wait. Stage a test save once at document
start, verify it before Continue and let subsequent reloads use normal storage.

### Remaining boundary

Ending a held excursion with action 1181 still clears flight without a
physical approach. It can restore air on a damaged ship. This work does
not authorize that operation, supply world geometry or bind stations to a
planet. Actual physical return and service admission remain open under FL06.

## Local evidence

27 December 2026, 09.46 Helsinki. Node 24.24.0, Chrome 159, compiler
`c710564fdb2ca4af1f598f79a3cc5d83f8eaa2e1132dafed2114f3ee3c9c9753`.
Build `f638e18690ab7c38`, 420070 bytes of Wasm, SHA-256
`4cfe0081497429179dbf7758619874096b14a937dbc20ea4975e054de4ed55e5`.
Source lint passed with the existing baseline. The eighteen focused
commands below passed after the contact and fuel corrections, including
reruns of the two failed groups. Reuse the complete synthetic prerequisites
from the 7e0d077 check when running a subset of the full suite.

```sh
node tests/ascent.mjs --linked
node tests/landing.mjs --fixtures
node tests/return-fuel.mjs
node tests/waypoint.mjs --fixtures
node tests/pin-weather.mjs
node tests/sortie-air.mjs --fixtures --camps
node tests/orbit-air.mjs --fixtures
node tests/air-departure.mjs --fixtures
node tests/cross-sortie.mjs --fixtures
node tests/siteframe.mjs --landings
node tests/weather.mjs
node tests/veil.mjs --wisp
node tests/wisp.mjs --fixtures
node tests/wisp-retarget.mjs
node tests/weather-geography.mjs
node tests/return-heat.mjs
node tests/wisp-drive.mjs
node tests/orbit-crane.mjs --fixtures
```

The compact game-3 unit alone changed. Its new WATTLE C3 build matched
native, with 81 passing inline cases. The other five input and guest
output pairs matched the frozen 7e0d077 check byte for byte. Relinking
all six guest outputs produced the same game hash.

The corrected Chrome test passed keyboard Coast, touch Cape with
reload and the additional 320, 568 and 844 pixel plan, 32× and cancel
controls. No device claim or full release approval.
