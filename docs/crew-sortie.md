# A three-person trip from Kestrel to Thorn and back to Pad B

Local experiment on top of the protected rover boarding controls. Use a
separate browser profile. Export your existing career first. Older builds
cannot open a save containing a Thorn locker or a rover on an extended drive.
There is no downgrade for the locker. The original export still works.

## What to try

Start with two working outposts and seven ore aboard. Hire two specialists.
On a Coast descent, take an interceptor hit at the flare and launch again.
At port, compare the selected Cape and Coast previews. A damaged craft
breathes shore air, but the leak resumes in flight. Three people have
60 seconds. Cape needs 69 seconds. Coast leaves about four seconds.
The crew can change destination or go back before committing.

Use Orbital Flight to reach Thorn. Match and enter the mouth in a pressure
suit. Shift right twice and feed at 1 m/s. Inside, install the locker and
store one ore. The amber mark indicates a deposit. Reel back, fly home and
return to Pad B. Drive to the edge of the pad, choose Explore, then use
Guide to Ship and board separately. After a cold start either trip should
still account for the original twelve ore.

| Stop | A and B | Locker frame | Stored | Aboard |
| --- | ---: | ---: | ---: | ---: |
| Before installation | 5 | 0 | 0 | 7 |
| Installed | 5 | 2 | 0 | 5 |
| Deposit and remote drive | 5 | 2 | 1 | 4 |
| Separate retrieval from the inside save | 5 | 2 | 0 | 5 |

## Repeat locally

Use the pinned build and browser setup in README. The following fixture
chain works from the repository root. Start a fresh local origin for the
browser tests and keep the same build throughout.

```sh
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures
node tests/camp.mjs --fixtures
node tests/pad-rover.mjs --fixtures
node tests/survey-drive.mjs
node tests/sortie-air.mjs --fixtures --camps
node tests/air-departure.mjs --fixtures
node tests/orbits.mjs --thorn
node tests/thorn-locker.mjs --fixtures
node tests/cross-sortie.mjs --fixtures
node tests/paused-report-browser.mjs --air-chart
node tests/paused-report-browser.mjs --rim
node tests/paused-report-browser.mjs --cross
```

The cross test starts at camp-port.sav. The new fixtures cross-locker.sav
and cross-rover.sav come from one continuous career with cold reloads.
A negative control adds a thirteenth ore and recomputes all three checksums.
Import must fail without changing the prior state. The browser test reads
the accessible canvas description and reopens the browser save in a new
Wasm instance after each action. The pressure suit has no separate
consumption model. These tests do not establish human comprehension,
physical touch device results or Raspberry Pi presentation performance.

## Local evidence

Build `c79579a1789c1236` used the pinned 6604aca compiler. The six native
and WATTLE units matched, including the linked game
`3a2ddb6caa7de617dcee56e6c0da9e8ca177f3647af0fef3dfefa8e5f162472a`.
The guest ran 440 adjacent cases and repeated the cross sortie. The
source lint gate accepted the existing allowance of 504 missing contracts
and 95 missing inline tests. This was a targeted check.

Chrome 159 offline passed the three locker layouts, both remote returns,
eight forecast layouts, two keyboard rim corrections, two combined saves
and the desktop air preview. With the previous desktop report the rim
correction was missing. With the first combined build the forecast was
visible but the canvas description was empty. Both now follow the selected
action. The two remote returns resumed about 11.84 and 12.04 metres from
the ship and required deliberate boarding.

## Second route from the same homecoming

On local build `bb85ef178a02bd43`, the additional extraction makes 24 ore
available over the career. Five are in the two surface workshops, three
in Thorn including the stored unit, and 16 aboard. Match at Nacre, request
clearance and dock. Install the crane and send one pallet. The ship holds
11, Nacre holds five including the structure. Cold reload each transaction.
The cargo checks include both workshops and the sealed Thorn locker.

After the return to Kestrel, launch and coast for 3358, 3359 or 3360 ticks.
Call Finch, approve the patch immediately alongside, and try to approve it
twice. The forecasts differ by a single simulation step. All three leave
three credits until the final service step and two thereafter. From the last branch, request
docking, return to the pad selector and launch to B with a ten-minute
delay. Touchdown at tick 22145 must match the predicted weather and wind.

Run the fixture sequence in the test script through
`node tests/cross-sortie.mjs --fixtures`. On a local offline-capable
origin, run the keyboard checks separately.

```sh
node tests/life.mjs --fixtures
node tests/paused-report-browser.mjs --service
node tests/paused-report-browser.mjs --crane-report
node tests/orbit-crane.mjs --fixtures
node tests/crane-compat.mjs "$BEFORE_CRANES_BUILD"
```

The previous directory needs the d50c60b game and its camp-port, deck-A,
cross-locker and cross-rover saves. Four old exports round-tripped exactly.
Both founders at both stations gave 16 rejected imports into those four
old sessions without replacing the active save. No new version number
signals the new crane fields. Retain the original export separately.

Native and WATTLE outputs matched for six units and the linked 415088-byte
game. The guest passed 440 adjacent tests and both routes. Chrome 159
offline exercised both station transfers, dispatch and service, keyboard
selection, and the delayed flight to B. These are local automated results.
