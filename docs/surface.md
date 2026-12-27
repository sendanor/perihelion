# From orbit to a coastal lab

## Fly the Coast approach

Follow the [pilot guide](../README.md#land-and-build-an-outpost) after the first
delivery. From orbit, pick Coast or Cape. The lander tracks the beacon and
the atmosphere thickens continuously. Try taking over on the way down and
handing back to guidance before the flare. Lift off under guidance or use
the rescue tug after a hard landing. Each beacon keeps a separate outpost.

![Approach to the island in the orbital flight view](coast.png)

## Fly back by hand

**Manual lift** arms the controls. **Stand down** cancels before release.
Hold R or Lift to about 300 m, then W or stick forward until track speed
reaches about 119 m/s. Coast to 1,850 m and hold Q or Descend to brake
the climb. Follow the actual gauges if you take over mid-flight. F toggles
guidance. The gold ticks mark 2 km and 112 m/s. Capture also requires low
vertical speed and an orbit whose lowest point clears the atmosphere.
**Manual re-entry** resumes at the same position, velocity, heat and fuel.
Landing hints still require quick corrections near the ground.

## Plan a return pass

After lift-off, choose **Survey sites**. Rotate the globe to inspect the
other hemisphere. **Plan passes** predicts a return to each beacon from
your current altitude, velocity and reserve. The map is paused. **Back**
returns to orbit without spending flight time or changing your clearance.

The predictor tries a descent now and at ten-second intervals for up to
1,000 seconds. Each attempt simulates the intervening physics at 60 Hz.
The reported wait is the first successful sample. A short window between
samples can go undetected. If neither site is in reach, fly manually,
reconsider the approach or end the sortie.

Selecting an automatic approach starts the countdown. **Switch site**
checks the other beacon and keeps the existing plan if it cannot find
a safe return. The pilot can take over at any point. At ignition the
computer checks the landing again. A restored flight keeps the countdown
and resumes at 1×. The map preview itself is temporary. Older clients
can reject a save made during the countdown, so finish or cancel the coast
before moving a save back to an older client.

## Your first five pieces

This layout takes ten ore and ten seconds of construction time. Plan a pad
at D4 and a corridor at E4. Put power on E5, a store on F4 and a lab on E3.
Try starting in 3D, extending in plan view and returning to 3D before paying.
Each room needs a shared edge with a corridor. Blue indicates a draft, gold
shows current work. Construction advances only while landed at that site.

![Finished pad, corridor, power unit, store and lab in Site Works](outpost.png)

## Inspect the construction

In **Base Ops**, look for the pressure door between the blue ice fins
at Coast or the broken basalt shelves at Cape. The cutaway brings the
outcrops closer to the buildings. Use the survey grid to judge distance.

Open **Inspect 3D**. Swipe sideways to orbit. Spread two fingers to
move closer or pinch to pull back. A vertical drag also zooms. With a
keyboard, use A/D and W/S. Step through finished pieces in build order.
The sloped arrays power the site. Lit walkway arms follow connected plots.
The first three ore units light storage bays, and staffing changes the
laboratory windows. **Wide view** shows the relationship to the landing
strip. The same geometry appears from the rover and ship. Remote viewing
leaves the lander at home and advances no construction.

![Inspecting an occupied lab and its cargo store](inspection.png)

## Run a radio lab

**Base Ops** opens at touchdown once the pad is finished. The first
visit to a pre-existing outpost registers it to the current founder.
Build power, a store and a lab to recruit Nia at Coast or Orin at Cape.
Each accepts public research for one credit. A private offer costs
nothing and the specialist declines. Stores hold eight ore each.
Deliveries, withdrawals, contracts and fitting require a local landing.

![An ore delivery at Coast after a successful prediction](base-ops.png)

**One recorder** serves the entire career. Choose one source. A completed
trace is shared and the remaining labs can use it without booking again.

| Source | Survey fee | Required continuous flight |
| --- | --- | --- |
| Constructed outpost | One ore held until dispatch, in addition to the contract | 12 seconds |
| Staffed rental | 2 credits | 12 seconds |
| Satellite | 1 credit | 8 seconds within 1,800 m of the midpoint |
| Ship | Free | 4 seconds within 600 m of the midpoint |

Cancel before dispatch to release the held ore or recover the rental
fee. The contract stays in force. New bookings close after year 987.
Use the link in **Lander** at either home berth to monitor a reservation
or send an order. The cockpit and route map show the same outpost receipt.

1. The first two peaks give the period. Predict when the tenth following
   beat will arrive. On a new flight the team checks for a real peak at
   the chosen time. If the peak is absent, revise the forecast.
2. After confirmation, order the Pulse Vane. The workshop uses one local
   ore. If the store is empty, fly down with a delivery and retry. The
   workshop retains partial progress between flights.
3. After five seconds of flight, land again to fit the vane. Fly between
   Haven and Kestrel. A pulse within 120 m of the midpoint earns three
   credits once per completed instrument.

[Base tests](../tests/base.mjs) cover both founders, a private offer,
a missed prediction, a supply interruption, all four sources and a
staffed return through the Veil. Generate saves with
`node tests/base.mjs --fixtures` and `node tests/landing.mjs --fixtures`.
Run `node tests/base-browser.mjs` and `node tests/sitepreview.mjs --browser`
against the local server with Chrome and Playwright installed.

## Drive through the outpost

![The buildings at Coast from the rover](drive.png)

The white lander stays at the point where it touched down. Each site's
construction grid starts 20 m east and 64 m south of the beacon. The
rover map divides each 16 m plot into sixteen 4 m cells. It shows the
route as a dotted line. Rocks and paid rooms block travel. Pads and
corridors allow passage. The cyan crystal turns into an amber marker
after collection. [Driving controls](../README.md#take-the-rover-out)
cover manual travel, individual waypoints and crew orders.

**Review work** freezes an unfinished order and quotes the refund. Take
the ore to return unfinished parts to the draft, losing partial progress.
A finished piece is permanent. [Cancellation checks](../tests/cancel.mjs)
cover the final tick of a build, extra drafts, duplicate taps and refunds
after changing sites.

## Another layout for testing

The isolated footprint test uses steeper terrain. North is up.
Each dot is an empty plot. The player chooses each corridor segment.

```text
       A   B   C   D   E   F   G   H
  8    .   .   .   .   .   .   .   .
  7    .   .   .   .   .   .   .   .
  6    .   .   .   S   .   .   .   .
  5    .   .   .   +   P   .   .   .
  4    .   .   .   H   +   +   .   .
  3    .   .   .   .   .   +   L   .
  2    .   .   .   .   .   .   .   .
  1    .   .   .   .   .   .   .   .

  H   landing pad       +   corridor
  P   power             S   storage        L   lab
```

In this example, a steep plot at F5 forces a turn toward the south.
Each room needs a corridor on a shared edge. A diagonal corner gives
no access. The 8 × 8 grid and 16 m plots are trial dimensions.
The two in-game sites use different inclines and rock exclusions.

## Reproduce the flight

Use the [pinned WATT CLI](../README.md#build-and-play-locally).
Run `npm test` to test the isolated dynamics and layout rules, then the
linked game. For a shorter loop use `node scripts/build.mjs --surface`
to check those two modules alone.

- [Descent](../src/descent.watt) starts on a circular orbit 2 km above a
  fictional, nonrotating 10 km radius sphere. Gravity varies with radius.
  Air density grows continuously below 1.2 km. The controller requests
  acceleration in three axes. Manual input goes through the same limits,
  fuel reserve, drag and heat rules. Contact at up to 2 m/s is soft.
  The [flight test](../tests/descent.mjs) restores a raw state during
  entry and replays thrust through the manual input path. It checks
  position and velocity at each tick. This is a dynamics test. It does
  not establish how easy it is for a person to land.
- [Footprints](../src/footprint.watt) takes a plan cell or a local 3D
  point on a terrain triangle. Both use the same occupancy and slope
  checks. The nearest suitable empty plot can be suggested before
  construction. [Layout tests](../tests/footprint.mjs) compare memory
  after each action and verify the example above. The flight test also
  uses the actual touchdown on a flat test site to place a pad, connect
  a corridor from plan view and add a lab using a terrain point.

- [Ascent](../tests/ascent.mjs) checks liftoff at each beacon and four
  abort points. Reload during ascent and compare every tick, including
  fuel, until stable orbit. Coast unpowered for a full revolution.
- [Campaign](../tests/landing.mjs) starts a new flight, reloads a v3 berth,
  builds five pieces, checks staged work at ticks 599 and 600, visits the
  second site and returns to the first. It also checks failed imports.
- Run `node tests/landing.mjs --fixtures` followed by
  `node tests/landing-browser.mjs` with the local server running. Chrome
  imports actual flight saves offline, overrides guidance, builds two pieces
  by touch, rotates and resumes ascent on a 320 px screen.

- [Rover](../tests/landing.mjs) compares three ways of reaching the same
  crystal, checks the ship position after manual touchdown, verifies
  portable and lab analysis, then returns across the Veil and compares
  both site records byte for byte. Run `node tests/trail-browser.mjs`
  with the same fixtures for an offline crew run and return by touch.

- [Hand flight](../tests/freeflight.mjs) pilots both sites on local axes.
  [Clearance](../tests/clearance.mjs) checks hazards between ticks.
  [Beacons](../tests/beacons.mjs) compares the preview to the actual flight.
  Run the [Chrome sequence](../README.md#build-and-play-locally) to verify
  the continuous touch launch, desktop braking and both inspection views.

## Still on the roadmap

Flight contact uses a smooth sphere with separate volumes for buildings,
outcrops, the mast and deposits. Water is hazardous. The distant ridges
and fine gravel are visual. The older quarry expeditions have separate maps.
Equipment transfer and buried and orbital bases remain open. See
[recorded surface checks](../CHANGELOG.md#task-f01) and [open work](../PLAN.md#next-playable-releases).
