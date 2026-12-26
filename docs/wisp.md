# Wisp polar flight

MAP02 and AT03 remain partial. The ferry brings the pilot to the Wisp
corridor. Docking there unlocks two guided approaches in the orbital log.
Both use the existing 10 km reference sphere, gravity, drag, reserve and
60 Hz contact solver. Each starts a separate sortie. The pilot can take
control, resume the guide, abort, lift off and return to orbit.

This first route uses a dry frozen surface. Ice cracks are visual. The
home giant, maritime fronts, outposts, survey actions, patrols and surface
radio stay home. Wisp has no local authority. A hard impact still needs
the tug. Arbitrary Wisp pins, rover travel, construction, independent
body constants and a continuous physical ferry-to-entry transition remain
open.

## Save boundary

The existing excursion block stores flight marker 65539 at FlightState
+184 for Wisp. An active flight needs campaign system 3, a docked berth,
one of the two targets (0, ±10000, 0) in metres and stage 1 through 5.
The tower channel, local receipt and pending response must be clear.
A Kestrel warrant or historic citation can remain. Validate the incoming
world before promoting the save. The currently running world may differ.

Keep a separate export from before departure. The previous reader rejects
a Wisp sortie. End Sortie or recovery clears the marker and the tested
former reader can open the returned career.

## Local checks

With the native build in place, run the following from the project root.
Optionally set WISP_CONTROL to a pre-Wisp game.wasm for both import directions.

```sh
node tests/customs.mjs --fixtures
node tests/veil.mjs --wisp
node tests/wisp.mjs --fixtures
```

With dist served on localhost and the normal Chrome test dependencies,
run `node tests/wisp-browser.mjs`. Set GAME_URL if using a different port.

Local build 8062fc1e2345ab21 at f8b152c used dfa76bb as the reader
control. Both guided paths made contact at tick 11498. Cold continuation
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
