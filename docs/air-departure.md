# LS01 / 089 · Guided descent with a breached hull

A damaged ship at port breathes shore air. Its first landing chart used to
show route cost, heat, time, weather and return reserve while hiding the leak.
Take a pilot and two specialists back to port after interceptor damage. Open
Survey Sites and the descent chart. Preview Cape, then Coast. The pilot can
take the shorter leg, go back, or accept suit isolation on the longer one.

The warning names the selected preview. It uses the guided trial's contact
tick, person-ticks already consumed and current crew size. At or beyond the
last breath, expect suits by contact. Both displayed second counts round
up, just as in flight. Changing a forecast window spends no bottle air
during the berth wait. Manual flight, a different unpreviewed destination,
a free pin, a subsequent ascent and a held orbit need their own estimates.
This comparison makes no claim about the full round trip.

From a built game generate the genuine inputs with
`node tests/landing.mjs --fixtures` and `node tests/sortie-air.mjs --fixtures`.
Run `node tests/air-departure.mjs --fixtures`. Serve dist locally and run
`node tests/air-departure-browser.mjs` with GAME_URL set to the local root.
Use the same air-climb saves in both builds for a byte comparison. Set
OUTPUT_PREFIX to a path prefix for the eight touchdown files.

Local native build 1afe0fe57ca3b4a5, compared with 9dbf19f on the same
two ascent saves. Coast landed at tick 3368 with 124 or 4 seconds left.
Cape landed at 4157 with 111 seconds or suit isolation. The crew of three
used its last breath on tick 3600 after a restore at 3599. All eight final
saves were byte-identical across builds. Both +20 minute crew forecasts
also matched arrival. Offline Chrome 159 showed weather and the leak
forecast together in both orientations at 320 and 390 CSS pixels. Selecting
Coast after the Cape warning launched a real descent with the live countdown.
