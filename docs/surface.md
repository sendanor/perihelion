# From orbit to a coastal lab

The [roadmap](../PLAN.md#next-playable-releases) tracks the playable work.
The decisions below set the direction for the next flight. Only the two
WATT experiments at the end run today.

## What the pilot should see

Choose a coastal site on the globe. Check the slope and approach.
If the ground is unsuitable, see why and preview a nearby alternative
before accepting. Track that location through the canopy. Watch the
horizon brighten, the headland resolve into ridges and the landing
marker settle over the same ground. Fly every metre yourself or give
the autopilot the selected destination. Take over during the flare.
The ship and the terrain stay in view when control changes hands.

On the ground, use the ship as a landmark. Preview a pad, place a
corridor and connect a power unit. Switch to the overhead floor plan
to sketch a branch toward storage and a laboratory. Look back in 3D
before ordering materials. A hillside or blocked entrance must give
the same warning in either view. Show cost and time for the whole plan.
Keep the draft editable until confirmed.

## One possible first layout

The following arrangement uses the current placement rules. North is up.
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
Construction costs, power flow and crew assignments remain open.

## Reproduce the experiments

Use the [pinned WATT CLI](../README.md#build-and-play-locally).
Run `node scripts/build.mjs --surface` or `npm test`. The two modules have
separate memories and compile to `build/`. Neither is linked into `dist/`.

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

The next integration step is to tie the survey globe, flight collision
surface and local triangles to one coordinate system. The smooth sphere
currently has no mountains or buildings to avoid. Camera rendering,
touch controls, liftoff, editing, campaign persistence and paid
construction still need implementation and browser playtesting.
