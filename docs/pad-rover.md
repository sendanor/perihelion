# MAP03 · Inspect a survey pad by rover

This branch covers a short drive on a completed remote home-world pad. Land within 20 cm of the recorded centre. The automatic returns to both nearby surveys meet this bound. Site Works stays available on the usual 16 m catchment. A logged site, draft or prepaid pad alone does not unlock the drive.

Select **Drive Rover**. The rover starts five metres east of the actual touchdown facing the ship. Reverse to see the landing gear and the surrounding deck. Steer manually or choose **Guide to Ship** (F). Steering or braking cancels guidance. Stop within 5.6 m and choose **Board**. Guidance itself cannot board, unload, collect a sample or spend resources.

The 7.7 m inspection limit keeps the wheel position inside the central 16 m plot even at the maximum allowed touchdown error. The 4.8 m ship exclusion and 3 m/s speed limit apply to both controls. The tangent frame follows the signed position of the parked craft. World Z may change sign while driving. The weather, model and camera use that location.

## Record compatibility

The ship stays parked. The existing v9 workshop and v6 stage 7 rover words hold the state. The active remote site resolves from the ship's actual position, independent of the requested destination. A remote drive stores wheel offsets from the ship in local east and north metres. Mode 1 points to the ship. Both depot cell words remain zero. A conventional drive keeps its beacon-relative interpretation. Earlier builds reject a save made during a remote drive. Board before returning to such a build.

Polar headings survive Site Works and driving. This fixes an existing rejection of a real polar editor save. Non-unit headings, remote headings outside the polar cylinder, invalid active workshops and unsupported steering modes still fail import before promotion.

## Local reproduction

Use the repository's pinned compiler and browser prerequisites. Run from the repository root.

```sh
npm run build
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures
node tests/camp.mjs --fixtures
node tests/pad-rover.mjs --fixtures
```

Serve dist with the usual local server and run `node tests/pad-rover-browser.mjs --pole`. For an independent replay of only the archived final approaches set `PAD_CONTROL` to a directory containing return-0-7.sav, return-1-7.sav and return-unfinished-0.sav. Run pad-rover.mjs with --fixtures and the browser script without --pole.

- Both complete routes reach A at tick 22158 and B at 22145. Check the first touchdown frame, the 119/120 construction boundary, a cold drive and a turn off the ship axis, interruption, a stale Brake release, the unchanged physical ship and workshop records, Site Works and lift to orbit.
- For the polar control, mine 12 ore after the first delivery. Select a free pin, turn twice toward the south pole and mark the centre. Land at tick 11498. Log A, open Site Works, add D4 and build. Save before advancing. The round 191 game rejected its own editor save at this point. Its 10572-byte sample SHA-256 was `c5d01ee0ccfab1dae19786a5182eb620fd9bce2f11b076fe01185795e1edf88a`. The updated game imports it. The pre-fix build 381348b188ce262b also fails the new cold-editor assertion.
- The active polar test finishes the pad, drives across Z=0, compares wind and camera axes to an independent calculation and boards at the unchanged coordinates. The browser test uses offline storage and actual keyboard or emulated touchscreen events. These tests do not establish physical-device performance or player comprehension.

Wider terrain routes, remote resource collection, other worlds and a new survey map remain outside this inspection drive.

Run `node tests/pad-rover-browser.mjs --repeat` on both portrait layouts.
On the six-button parked deck the passive site receipt occupies the former
Board position. Before this placement a third tap started ascent. Verify
two and three taps, pause, offline reload, unchanged flight and workshops,
then a deliberate Manual Lift and Auto that spends thrust reserve.
