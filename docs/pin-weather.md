# WX03 · Comparing free-pin departures

From a port, open Survey Sites → Orbital Descent → Mark Centre. Select
a free point or a recorded site. **Delay** or **T** cycles 0, 10, 20 and
30 minutes. Read **At Contact** for the projected conditions and surface
wind. Choose another pin to compare at the same departure time, or return
to Beacons. A rejected route has no automatic landing offer or contact
forecast. A manual flight may reach a different point at a different time.

The clock offset uses the existing departure rule. Only launch commits
the delay to weather history. Browsing does not pay for a flight, advance
construction or issue clearance. Orbit hold does not offer a time jump.
The scratch descent samples weather at the trial's actual gear contact
and after its final tick. The report rounds tangent wind to whole m/s.
Changing delay invalidates the displayed launch offer, including an old
finger held down while the keyboard changes the slot.

## Repeat locally

Use a native build, the landing and camp fixtures, and the browser setup
in README. Serve dist with the matching build/game.wasm. The browser test
starts online only to populate the worker cache, checks the staged save
before Continue and reloads the launched game offline without reseeding.

```sh
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures
node tests/camp.mjs --fixtures
node tests/pin-weather.mjs
node tests/pin-weather-browser.mjs --fly
```

Set PIN_CONTROL to a pre-change game.wasm to compare the previous route
through the Beacons delay selector at 1× against the direct selector with
fast time and four restores. The older build as the subject fails because
the pin screen lacks the Delay offer.

With d50c60b as control and build 7f407dbc64b665fc, all twelve launch and
touchdown saves matched. The comparison used existing control fixtures.
A and B took 22,158 and 22,145 ticks. Immediate departures were clear
(0 m/s, 222 DV rounded up). The 30-minute departures arrived in snow
(21 m/s, 223 DV). The separate far-side pin at 20 minutes gave snow
at 14 m/s. All four Cape boundary cases remained blocked.

The local Chrome offline run used keyboard and mouse at 1280 × 720
and touch emulation at 320 × 568, 568 × 320, 390 × 844 and 844 × 390.
The browser's real berth time can change the wind (22 m/s observed).
The test flies each browser launch file separately to compare its exact
contact wind. The resumed touch flight reached B at tick 22,145.
No extra planet, new weather model or save format is introduced.

## WX01 · Geographic weather across two bodies

The full test suite runs [weather geography](../tests/weather-geography.mjs)
following the waypoint and Wisp fixture generators. It restores the actual
parked contacts from these flights, aligns them to the same phase by waiting
in the game and observes one full 144,000-tick (40-minute) cycle. Pell's
southern pin and Wisp's southern ice landing have identical contact XYZ.
The comparison uses actual game updates, not an edited clock or a standalone
climate module. It also checks the position and reserve, the live HUD,
cold restoration before a storm observation and the cycle seam.

| Contact | Active ticks | Peak strength / 1000 | Sum of strength |
| --- | ---: | ---: | ---: |
| Pell, sheltered middle latitude | 47,850 | 319 | 7,656,000 |
| Pell, exposed southern pin | 47,952 | 999 | 23,976,000 |
| Wisp, same southern XYZ | 0 | 0 | 0 |

At phase 72,000 the parked HUDs report mist, lightning and no maritime
weather respectively. An isolated control binary with Wisp's maritime
exclusion removed fails at phase 48,025, the first nonzero strength at its
actual southern contact. Tested with v40's 416,806-byte game Wasm
(`a3aa6b714ab49cd7`), unchanged from the approved baseline. The new
comparison does not introduce another climate, modify the model or resolve
WX01's dusty-world and remaining cross-scale requirements.
