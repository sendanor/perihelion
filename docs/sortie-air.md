# LS01 · Shared air on surface sorties

Each committed lander clock increment costs exactly one ship tick (1/60 s).
Only descent and climb move that clock. A site, workshop, rover, map, gear
hold, orbit hold or paused report keeps the deficit. This does not model
separate rover breathing or merge the corridor job clock with the sortie clock.

Apply existing net generator power before interceptor fire. Sample power and
seal after contact and any strike, then settle the shared bottle once.
Each person consumes one person-tick in a failed cabin. Restored recycling
returns one per tick. The last of 10800 person-ticks puts the crew on suit air.
A fault inhibits fast time. The lander's independent return drive remains
available. End Sortie and tug recovery reconnect the home berth's air
supply. Neither repairs the hull. A leak on the next launch still matters.

Existing v6 and v9 campaigns preserve their original bytes before the first
live tick. A nonzero deficit uses the existing 12-byte v8 suffix inside v9
when applicable. Older builds can reject this new combination. Keep an
untouched save before testing. A v8 attached to an ordinary berth is invalid.

Run `node tests/sortie-air.mjs --fixtures` on a clean build. To test the
outer v9 wrapper, generate camp-port.sav with the waypoint and camp fixture
scripts and add `--camps`. Serve dist and run `node tests/sortie-air-browser.mjs`.
The actual control sequence delivers freight, optionally hires the Wisp crew,
approaches Coast, and releases the permit one tick before touchdown. On
9b8cff7 the seal failed but the air reading stayed normal. The new flight
records one or three missing person-ticks on impact. The tests cross the
last breath before and after a cold restore, retain the deficit across a rover
excursion and ascent, and verify refill at End Sortie. Chrome 159 checked
12 offline phone layouts with touch emulation. The parked receipt keeps its
own row. A live countdown there clipped the citation at 320 pixels.

## Orbital transfer

Stage 4 spends one person-tick per passenger per failed 1/60 s of actual
transfer. The existing navigation clock calls step for power and ship time.
The transfer settles air once after each such call. Planning, waiting for a
burn at port, shadow holds, matching and replots preserve the bottle. Fast
Time stops on the first failure and at suit isolation. The committed orbit
continues on suit air. Closing at home connects shore air without repairing
the seal. No new fields are required. Older clients may reject a nonempty
v8 bottle nested around a lander or navigation record.

After the sortie fixtures run `node tests/orbit-air.mjs --fixtures`, serve
dist and run `node tests/orbit-air-browser.mjs`. Before the change the first
fast update went to 22212 instead of 21957. Both crews now pause on the
first exposure and preserve their air state through pause, cold resume,
match and the return plan. The solo flight encounters the shadow before
isolation. Chrome 159 checked both warnings in four offline phone layouts.

## Thorn with a breached cabin

The matched ship and pilot share ship time. Motion on the tether advances
the clock and settles cabin air once per step. A stopped line, scan or
paused report does neither. The pilot can still reel back on suit air.
The number shown for a leak is cabin reserve only. There is no separate
suit countdown. The status survives intercept, match, scan and retraction.

Run the orbit-air checks above. After a real breach the solo and three-person
crews both reached Thorn at tick 97979, crossed the rim and stopped inside
at 98579, then reeled home at 99179 with the same empty cabin. A separate
boundary case varied only the remaining air and checks the final moving
tick after a cold restart. A pre-fix build lost the warning at intercept.
