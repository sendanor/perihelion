# From orbit to a coastal lab

## Fly the Coast approach

Follow the [pilot guide](../README.md#land-and-build-an-outpost) after the first
delivery. From orbit, pick Coast or Cape. The lander tracks the beacon and
the atmosphere thickens continuously. Try taking over on the way down and
handing back to guidance before the flare. Lift off under guidance or use
the rescue tug after a hard landing. Each beacon keeps a separate outpost.

![Approach to the island in the orbital flight view](coast.png)

## Your first five pieces

This layout takes ten ore and ten seconds of construction time. Plan a pad
at D4 and a corridor at E4. Put power on E5, a store on F4 and a lab on E3.
Try starting in 3D, extending in plan view and returning to 3D before paying.
Each room needs a shared edge with a corridor. Blue indicates a draft, gold
shows current work. Construction advances only while landed at that site.

![Finished pad, corridor, power unit, store and lab in Site Works](outpost.png)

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

## Still on the roadmap

Flight contact uses a smooth sphere. The visible relief and structures do
not obstruct the lander yet. The survey globe remains illustrative. The two
landing sites share world positions, obstacles and buildings with the
rover. The older quarry expeditions have separate maps. Manual ascent,
flight route safety, staffing and remote lab work remain open. See
[F01–F06](../PLAN.md#next-playable-releases).
