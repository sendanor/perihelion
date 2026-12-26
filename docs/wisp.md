# Wisp ice flights and rover

MAP02 and AT03 remain partial. The ferry brings the pilot to the Wisp
corridor. Docking there unlocks two guided approaches in the orbital log.
Both use the existing 10 km reference sphere, gravity, drag, reserve and
60 Hz contact solver. Each starts a separate sortie. The pilot can take
control, resume the guide, abort, lift off and return to orbit.

This first route uses a dry frozen surface. Ice cracks are visual. The
home giant, maritime fronts, outposts, survey actions, patrols and surface
radio stay home. Wisp has no local authority. A hard impact still needs
the tug. Construction, independent
body constants and a continuous physical ferry-to-entry transition remain
open.

## Free pin

From the same log, select **Free Pin**. Drag the globe and tap a point
or turn with arrows and press **M** to mark the centre. Green marks
the target while orange marks the flight path. Review body coordinates,
coast and descent estimates and fuel cost. **Auto Land** schedules a
burn on the selected pass. **Manual** starts in orbit at once.
**Orbital Log** or **Esc** cancels the chart without taking flight.
There is no permit, beacon or saved outpost at these points.

## Rover on open ice

After landing via **Land North Ice**, **Land South Ice** or **Free Pin**, choose **Drive Rover**. Reverse away
from the ship or turn first. The wheels run at up to 3 m/s inside a
40 m radius from the actual touchdown. **Edge M** shows metres remaining.
**Guide to Ship** (F) follows the same terrain back. Steering cancels it.
Stop within 5.6 m and explicitly **Board** before **Lift Off**.
The two polar shortcuts retain their exact flight targets throughout the drive.

The drive uses the same spherical ice surface and touchdown frame as
the lander. The guide targets the stationary ship, even when the pilot
landed away from the pin. The Wisp drive cannot access a home workshop,
route map, underground entrance or crystal. This local driving circuit
adds no ore, construction or rewards.

## Save boundary

The existing excursion block stores flight marker 65539 at FlightState
+184 for fixed ice routes and 131075 for a free Wisp pin. An active flight needs campaign system 3, a docked berth,
and stage 1 through 5. Stage 7 is also valid on either route with the
existing 32-byte rover record at +132, the ship as its sole goal, and
the usual contact, speed and radius checks. A fixed pin must be (0, ±10000, 0) in metres.
A free point must be on the 10 km sphere within one micrometre.
The tower channel, local receipt and pending response must be clear.
A Kestrel warrant or historic citation can remain. Validate the incoming
world before promoting the save. The currently running world may differ.

Keep a separate export from before departure. The reader from 7a50e8f
rejects an active direct polar drive. Board the ship before transferring
back to it. The flight marker and target remain unchanged. The reader from 24bfef1
rejects an active Wisp drive without changing the open career and can
read the same ship again after boarding. The polar-only reader rejects
a free Wisp sortie. The polar-only reader can still open both fixed routes. End Sortie or recovery clears the marker and the tested
former reader can open the returned career.

## Local checks

With the native build in place, run the following from the project root.
Optionally set WISP_CONTROL to a pre-Wisp game.wasm for both import directions.

```sh
node tests/customs.mjs --fixtures
node tests/veil.mjs --wisp
node tests/wisp.mjs --fixtures
# Optionally point WISP_BEFORE_POLES at the 7a50e8f game.wasm.
node tests/wisp-drive.mjs --fixtures
```

With dist served on localhost and the normal Chrome test dependencies,
run `node tests/wisp-browser.mjs` and `node tests/wisp-browser.mjs --pole-drive`. Set GAME_URL if using a different port.

Local build 8062fc1e2345ab21 at f8b152c used dfa76bb as the reader
control. Both fixed paths made contact at tick 11498. Cold continuation
from 7 m reproduced the parked bytes. Disengaging at 7 m required rescue.
Taking over below 0.2 m with a home warrant preserved the citation count,
funds and co-located Survey A through the ferry home.

Chrome 159 ran offline at 320×568, 390×844, 568×320, 844×390 and 1280×720.
Each verified the terms before dispatch, manual override and a separate
final approach from a recorded 7 m state. After normal offline reload,
the parked flight and home records matched except for the running
weather clock at +180. Lift Off entered ascent. The desktop check used
Tab, Enter and the accessibility tree. Phones used emulated touch and
rotation. These are local functional tests only.

For the free route, set WISP_POLES to the Wasm from 58faab5 before running
the same fixture commands. Then run `node tests/wisp-browser.mjs --map`.
The two Node targets (115,116) on the initial globe and (175,180) after
four right turns reached the surface at ticks 3410 and 23885. The latter
coasts 20400 ticks. Restores either side of ignition and at final approach
produced the uninterrupted touchdown bytes. Both returned to orbit at
ticks 6390 and 26865 respectively. Fixed launches after cancelling the map
still use the polar marker. The previous reader rejected each new active
pin without changing its current save and accepted both returned careers.

## Equatorial ice

The polar XZ texture was almost edge-on near the equator. In the free
chart and free flight only, blend close facets towards XY near the two
Z faces and YZ near the two X faces. This changes neither the broad rifts
nor the collision surface.

After the fixture commands and `node tests/landing.mjs --fixtures` and
`node tests/waypoint.mjs --fixtures`, set GAME_WASM to 24bfef1 and COMPARE_WASM to the d25d795
game and run `node tests/surface-profile.mjs --wisp`. In the four
equatorial views, the vertical to horizontal neighbour contrast ratio
fell from 18.27, 32.63, 820.05 and 61.92 to 3.26, 3.15, 4.95 and 5.57.
The initial build fails the horizontal detail check. Both polar views
and four home controls retained every pixel. Depth, text and save bytes
matched in all ten scenes. Chrome 159 passed the free map route offline
in the five viewports above. These checks do not measure presentation time.

## Free drive checks

After the fixture commands, run `node tests/wisp-drive.mjs --fixtures`.
Set WISP_BEFORE_DRIVE to the 24bfef1 Wasm for the prior reader checks.
Run `node tests/wisp-browser.mjs --drive` against the local build.

On f42da218e86fb098 the four free landing fixtures returned to the
same ship, then orbit. Camera registration matched the independent
spherical calculation within 5 mm. The centre depth showed the
approaching hull and cleared on turning away. All four axis limits
accepted 40 m and rejected 40.001 m. After boarding, only elapsed
surface time and its checksum differed from the parked file.
Chrome 159 passed the two final approaches offline across four
emulated phone orientations and keyboard at 1280×720. This included
reverse, touch cancellation and rotation on phones, saved state before
Continue, guided return, boarding and separate lift-off. An initial
test compared bytes after Continue and observed normal clock progress.
The corrected check reads storage before the game resumes.
