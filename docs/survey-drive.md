# MAP03 · Exploring from a survey pad

On a completed A or B pad, deploy the rover after a centred return. Drive to the edge of the deck and stop. **Explore** appears alongside Guide to Ship at 7.3–7.7 m from the lander. On a keyboard use Tab twice from Brake, then Enter. Drive with the same stick, engine holds or movement keys. Edge M now counts down to the 40 m survey boundary. Ship M and the turn cue still point home. Guide to Ship (F) can be interrupted. It stops near the hatch. Board requires another action.

## Constraints

- Speed remains limited to 3 m/s. The lander stays at its actual touchdown. The rover moves in that touchdown's east/north frame, including at the poles. The camera, weather, obstacles and shoreline use signed planetary coordinates.
- Explore selects the local ship cell in the existing rover goal word. The next-cell word stays zero. Old deck saves without a goal keep the original limit until Explore is selected. There is no new wrapper or save length. Earlier executables that require both words to be zero cannot load a survey in progress. Board before moving back to one of them.
- Stay within direct return range of the ship. A site or rock stop can mean the line home would cross an obstacle. Steering around it needs to keep the line open. Both workshops contribute paid plots, including work in progress. The home pad is traversable. The neighboring pad is reserved. The conservative limits around rooms, walkway spans and rocks are respectively 11.8, 8.6 and 3.5 m from their centres. Shore sampling starts outside the original deck, every half metre and at the wheels. This is a bounded excursion, without remote collection or cross-site boarding.
- Import checks the candidate's anchors and layouts before making the drive live. A different campaign already running in memory cannot add or remove a candidate obstacle.

## Reproduction

Use both edition 2 outposts for the rock check. The edition byte at offset 400 in each 512-byte workshop must be 2. Round 191 uses zero at the same coordinates. Keep those originals separate. To regenerate from a current build, unset `PAD_CONTROL` and run the [fixture sequence through pad-rover](crew-sortie.md#repeat-locally). The test also drives the same two lines on reconstructed legacy grades and checks a cold return without adding a modern obstacle. Run `node tests/survey-drive.mjs`. Serve that same dist and use `node tests/survey-drive-browser.mjs` with the browser environment from README.

The Node check exercises both sides of one planet-space rock, workshop reservations, legacy grades, water, extended polar driving, controlled rejection, manual takeover and separate boarding. To reproduce the shoreline, mine once from the first berth (101, 111, 114, 115), open Free Pin, turn right four times and tap (107,170). Land, log, build D4, wait for completion and deploy. Reverse to the rim, choose Explore, then reverse to the shore. The browser check starts at the two real parked states, then uses touch, rotation, cancellation, offline reload and a guided return. These checks cover emulated touch and local software rendering only.
