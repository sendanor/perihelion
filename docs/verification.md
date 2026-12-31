# Sunwake verification ledger

See [open acceptance tests](../PLAN.md) and [verified controls](../CHANGELOG.md) for the applicable pass conditions.
This ledger preserves the comparison that informed the implementation.
The version column identifies the evidence, including earlier builds for
historical comparisons. Test names refer to `tests/*.mjs`. Commands,
environment and limits are in [AGENTS.md](../AGENTS.md).

| ID | Version | Control and expectation | Observed result and decision |
| --- | --- | --- | --- |
| A01 | 27948c98cbb81e00 | Build native and WATTLE units and compare the linked game | Identical Wasm. Keep both builds in release checks. |
| A02 | aef2c045a59bde68 | Clean checkout of compiler and game should reproduce six files | All six matched. Repeat when the compiler changes. |
| A03 | 27948c98cbb81e00 | ui and veil compare burn and coast and take saves around HD draws | Instruments change and saves agree. Guard the labels separately. |
| A04 | 27948c98cbb81e00 | sim compares two braking forces and rejects fuel-free thrust | Stops at 1,000 and 2,000 m. Retain the solver for guidance. |
| A05 | 27948c98cbb81e00 | replay compares a continuous flight and a reload with warp | Tick 120,000 state and event hashes agree. Keep the fixture frozen. |
| B01 | aef2c045a59bde68 | manual and sim compare direct control and guidance near capture | Braking from 130 m/s succeeded. Retain pilot override. |
| B02 | 27948c98cbb81e00 | sim and recovery reload around delivery and processing | Five cells consumed once. Keep production independent of payment animation. |
| B03 | 27948c98cbb81e00 | sim and replay compare signal choices and normal delivery | The mill still processes the same five cells. Defer the pruning decision to S02. |
| B04 | eb3d6915a642fb04 | vistas, sky and ui compare totality, launch and observatory | The corona survives dimming. Keep the preview independent of the pilot save. |
| B05 | aef2c045a59bde68 | browser and update interrupt connectivity or fetching Wasm | The complete cache remains playable. Activate only after every asset arrives. |
| B06 | 27948c98cbb81e00 | migration and veil load old and corrupt records | Compatible history restores. Malformed imports fail. Keep atomic promotion. |
| B07 | 27948c98cbb81e00 | steering compares taps, held turns, release and capture | Fractional yaw and damping pass. Keep sub-degree state in saves. |
| B08 | eb3d6915a642fb04 | manual and vistas compare desktop, touch and landscape | Manual and assisted approaches remained readable. Keep HD glyphs and classic fallback. |
| B09 | eb3d6915a642fb04 | camera, planet, models and vistas compare orientations and routes | Depth and lighting vary with approach. Keep extra samples near berths. |
| C01 | 27948c98cbb81e00 | campaign and veil fly both origins | Both can restore production. Retain independent starts. |
| C02 | 01296f0e0aa28142 | sight compares mute, motion and observatory profiles | No hidden reading leaked. Keep alternate cues downstream of authorization. |
| C03 | aef2c045a59bde68 | campaign compares investigation and courier choices | Both routes end and permit further work. Keep investigation optional. |
| C04 | 01296f0e0aa28142 | campaign and relay compare archive evidence with a live reply | Prior activity and present research remain distinct. Require evidence before the follow-up. |
| C05 | 01296f0e0aa28142 | relay and recovery compare repaired and unserviced hardware | Repair leaves one spare. Decline preserves return travel. Keep repair separate from permission. |
| C06 | 01296f0e0aa28142 | relay compares private and shared outcomes before and after funding | Tide readings preserve location rights. Keep publication scoped. |
| C07 | 27948c98cbb81e00 | campaign and recovery compare expiry, recovery and in-flight reload | Reservations and evidence survive. Retain direct fallback. |
| C08 | 27948c98cbb81e00 | campaign compares direct observations and Lark-assisted observations | The recovered schedule runs in the bounded controller. Keep the version pin. |
| C09 | 27948c98cbb81e00 | controller and recovery reject excess budget and duplicate commands | Rejections leave the job recoverable. Keep authority in the flight engine. |
| C10 | 01296f0e0aa28142 | charter rechecks an old log after a later shortage | The dated report persists until return. Retain the original restart. |
| C11 | 27948c98cbb81e00 | recovery and veil repeat work and revisit ports | Later fares settle once each. Keep an exit at each berth. |
| C12 | aef2c045a59bde68 | campaign compares four journeys and three endings | Ending depends on earned knowledge and permissions. Keep flight available afterward. |
| C13 | 27948c98cbb81e00 | recovery tries rescue, expiry, equipment and fare limits | Unaffordable work is refused. Keep the protected passage balance. |
| D01 | 01296f0e0aa28142 | charter compares baseline and instrumented freight | A powered reading earns extra credits. Keep unmodified freight viable. |
| D02 | 27948c98cbb81e00 | veil compares direct and indirect travel and interrupts both | Chart gates costs and restores a crossing. Retain return margin. |
| D03 | 01296f0e0aa28142 | charter compares funded and unfunded district histories | The same skyline changes after a century. Preserve a pinned view for comparison. |
| D04 | 01296f0e0aa28142 | foundry compares lease, ownership, failure and a second measurement | Only the verified route builds working equipment. Retain the negative observation. |
| D05 | 01296f0e0aa28142 | sight and quarry compare survey order and revisits | Stocks remain 40/18/20/10. Keep survey visibility independent of ownership. |
| D06 | 01296f0e0aa28142 | foundry compares competing orders and acquisition methods | Two plates remain after the first order. Keep explicit staff and inventory reservations. |
| D07 | 27948c98cbb81e00 | convoy probes opening and closing edges and repeated dispatch | Freight conserves 110 units. Keep notices separate from physical cargo. |
| D08 | 01296f0e0aa28142 | calendar and charter compare annual steps, jumps, reload and resupply | First stops are years 50 and 110. Preserve the stop when local service resumes. |

The tests establish behavior for their fixtures. The Pi presentation study,
novice arms, voluntary continuation and an independent player explanation of
the second stoppage have no recorded observations. No design decision in
this ledger relies on a claimed outcome from those studies.

## X01 Encounter controls

In `0142af0fc11277e9`, run `node tests/shipyard.mjs`. Compare the first
3 CR independent escort from the same save four ways. A test-only abstract
shortcut charges a single hit and resolves after 600 ticks. Radio holds
position while guiding. Both armed runs hold fire continuously. Assisted
aim follows the drone. The scripted manual controller samples relative
bearing every 100 ms and issues ordinary yaw and pitch key presses.
Repeat each flown case with a cold transfer at tick 240.

| Ship and installed equipment | Shortcut | Radio | Assisted fire | Manual fire |
| --- | --- | --- | --- | --- |
| Cutter, pulse, no shield | 600 ticks, 78 hull | 600, 56 | 901, 34 | 901, 34 |
| Manta, tether, shield, boost | 600 ticks, 92 hull | 600, 84 | 481, 92 | 481, 92 |

All paid 3 CR. Both armed Cutter runs needed a 1 CR repair or a flight
at reduced thrust. The shortcut missed that consequence and erased the
Manta's time advantage. All restarted results matched. The held input
mask changed once per assisted run and 155 and 80 times respectively
for the scripts. These are control transitions, not measured human effort.
The two builds differ in several parts. This does not isolate a hull effect.
Keep manual flight available, assist by default and radio at full pay.
Revisit assist if players report unwanted steering or fail to disengage.
Revisit the shortcut if encounters delay routine civilian flights.

## Y03 Ship registry

In `d1241f655e676118`, [both founders](../tests/register.mjs) sell Peregrine
at Haven and fly Petrel to Kestrel. Remote buyback fails. Return and recover
the damaged Kite. The drive produces 3,360 N, then 4,200 N after hull repair
and 6,000 N after inspection. Compare uninterrupted play with fresh instances
restored after each leg. Lowering the buyback price by one credit in a
test build failed the balance check.

The [workshop test](../tests/fitters.mjs) measured 4,257 simulation ticks
for the restricted Kite, 3,980 for Rook and 3,827 for the serviced Kite on
the return leg. Reversing the expected Rook comparison failed the test.
The cheaper service network and faster equipment each offer an advantage.

Chrome 159 exercised cancellation and repurchase with a mouse and keyboard,
then touch and offline restoration on emulated 320 and 390 CSS pixel phones
in both orientations. Inspect the [narrow log](registry-phone.png). Physical
device performance remains unmeasured. On this host the HD registry took
4.05–4.61 ms at p95 across three snapshots, timing four simulation ticks and
one Wasm frame per sample, 40 warmups and 120 samples. This excludes browser
presentation. Chrome 159 measured a 16.8 ms p95 frame interval over 1,795
intervals in the desktop flight test. The nine offline files total 1,185,530 bytes at gzip level 9.

## Y07 Home patrols

Build `c5c085e28991a057` launched the police on the Haven leg and the Navy on
the return leg. On straight Manta flights, the warning preceded contact by
836 and 927 ticks at 60 Hz. [Turn for one second](../tests/intercept.mjs),
burn for 6.5 seconds and re-engage guidance. The same yaw cleared the police
and entered the Navy's wider radius. A pitch change cleared both. Reload
at launch, during the approach and after the patrol stands down. Compare
final save bytes and reject inconsistent launch times, roles and sectors.

[Chrome 159](../tests/dispatch-browser.mjs) exercised four offline restores
across desktop, 320 and 390 CSS pixel phone layouts and both orientations.
The straight flights matched those ticks. A separate touch run pitched,
burned and evaded the Navy, then docked under guidance with the warrant
intact. An [unarmed pilot](../tests/customs-browser.mjs) declined the theft
in four layouts, accepted it, lifted off, met [Coast police](patrol-phone.png),
surrendered and docked at Haven. The shipment stayed missing. Paid warrants
and a clean pilot produced no interception. This covers the home corridor.
Close encounters use a separate reference frame and suspend transit.

Local Chrome measured a 16.8 ms p95 callback interval over 1,801 intervals
and 9,764,864 bytes of Wasm memory. Jump drawing took 11.1 ms at p95.
At HD resolution on this host the police and Navy samples took 10.3 and
18.1 ms at p95. The two landed samples took 17.9 and 19.8 ms. Each sample
measured four simulation ticks and one Wasm render, with 40 warmups and
120 measured samples. Under concurrent test load the Navy reached 47 ms.
These figures exclude presentation and physical phone measurements.
The nine offline assets total 1,187,971 bytes at gzip level 9.

## F04 Ice and basalt

Build `f95cc1a119324258` used 307,796 Wasm bytes. A clean native build
matched the distribution and the linked WATTLE game matched SHA-256
`d17f6ed7615df20f0a4f4adee51cd62abdc20b2532bf5fc511f8fd7c43859d17`.
The nine offline assets total 1,192,344 bytes at gzip level 9.
WATT `6604aca` compiled the three units from `bb4f32a` with their
original function and global names. Each matched its WATTLE counterpart
on a fresh disk. Both 35-file and 90-file reports were byte-identical to
those produced before the change. The distribution and ledger binary
also matched. The test in [compact](../tests/compact.mjs) independently
executes named and numeric transitive calls across a unit boundary.
Six v24 shipyard snapshots re-exported unchanged, as did later local
service, patrol and excavation saves.

[Underground](../tests/underground.mjs) starts a new flight and pays for
a surface pad. Compare the same five cells on the upper deck. The pad
costs two more ore in each case.

| Site | Pilot | Underground ore | Ore left from 24 | Research |
| --- | --- | --- | --- | --- |
| Coast ice | Mara | 10 | 12 | Nia records the booking |
| Cape basalt | Iris | 13 | 9 | Orin records the booking |

Round 093 uses the same Coast flight. The crew analyzed a crystal in
the buried lab for three credits. After crossing the Veil the pilot
reloaded in a new Wasm instance, returned and landed. All 512 site bytes
matched, including both levels, storage, the earlier chart and the spent
crystal. A second rover trip paid nothing. The [regional test](../tests/quarry.mjs)
checks reverse discovery order and boundary heights independently.

Build `f95cc1a119324258` fixes an import failure found in `6feeec0822bf1dfe`.
The last 50 bytes at Coast used to be checked four bytes at a time,
including the first two plots at Cape. A legal pad at Cape A1 triggered
a false rejection. The new check reads exactly the requested span. Both
sites still reject a nonzero final reserved byte.

Both pilots staff the laboratory and reserve the recorder. The linked
surface lab costs ten ore including the pad. One generator supports local
instruments at either depth. To transmit from the lower deck takes a
second generator. A chart contains only received rooms on the requested
level. Before sending, the image of a lab and an empty excavation agree.
After sending, two revisions survive reload, including the addition of a
corridor at tile 26. A malformed chart referencing an unpowered deck, a
future room or another level fails before any live record changes.

The [Chrome test](../tests/underground-browser.mjs) imported a pad through
the file picker offline, built using both projections and accepted the
research agreement. Both desktop and touch restored the signature and
survey after an offline reload. Touch included 320 × 568 and 390 × 844,
both rotations. Reducing the tool label spacing kept Generator on one
line at 568 × 320. In Node the textured lab cutaway took 10.5 ms at p95
for both sites, compared with 1.8 ms for the plan. Each had 60 warmups
and 120 measured draws under test load. These are Wasm draw times.
Physical phones and external playtests remain separate. The updated
build passed all four campaign replays in Chrome 159 and Node, then a
touch-only delivery, simultaneous controls, rotation and offline resume.
Over 1,781 intervals, Chrome measured 16.8 ms p95, 33.4 ms maximum,
12.8 ms p95 for a jump draw and 9,764,864 peak Wasm bytes.

## F04b Flare Watch

Local release candidate `a0fee260c8dcfad1` uses 310,471 Wasm bytes.
The clean distribution matched all 13 files. The linked WATTLE game
and native game have SHA-256
`04173a3ff259232a8bbf21261267c1a1c93ca78cb181cce843a6d013735d6c08`.
The nine offline assets total 1,193,825 bytes at gzip level 9.
Six v24 snapshots and eleven later local saves loaded in fresh instances
and re-exported unchanged.

[Flare Watch](../tests/underground.mjs) compares three Coast laboratories.
Build costs include the pad, all links and one generator, store and lab.
The lower route sinks two shafts and connects the lab via tile 99.
The comparison uses a fixed dose of three game units at orbital ascent.
It tests the exposed detector alone. Ordinary research can continue.

| Lab | Build ore | Dose blocked | Repair ore | Local generators | Survey transmission |
| --- | ---: | ---: | ---: | ---: | --- |
| Surface | 10 | 0 | 3 | 1 | No underground map |
| 16 m | 12 | 2 | 1 | 1 | One generator |
| 32 m | 18 | 3 | 0 | 1 | Two generators |

Two ore failed to repair the exposed surface detector. Its reading
survived. In a combined flight, a surface lab and a 16 m lab shared
the pad. Both detectors opened on one ascent. Four ore recovered both
measurements for ten credits. Another ascent paid nothing for an
already recovered detector. Adding one spent ore to the cargo and
recomputing the checksum failed import without changing the flight.

[Rook Survey](../tests/traces.mjs) received no Lark packets. It
classified pad exhaust as ambiguous, a shaft as possible venting and
an upper generator as evidence of a powered base. One lower generator
kept the vent result. A second exposed grid harmonics. Returning from
a rescue produced no report. A repeat retained the previous distinct
observation. Both sites persisted through a fresh instance. In the
combined detector flight Rook retained grid and heat observations
while Lark kept its five-piece and three-piece survey prefixes.

The choice of two depths trades cheaper repairs against excavation,
radio power and discovery. Keep a fixed dose for reproducible comparisons.
Revisit attenuation when active cooling or shutdown can hide a signal.
A visibly damaged collector and a variable solar weather model remain
possible extensions. This test makes no claim about damage to other rooms.

[Chrome](../tests/underground-browser.mjs) ran the detector recovery
offline on desktop and with touch. Initially the phone highlighted the
surface button while the selected lab was at 16 m. A long report also
pushed the action out of view. The revised test checks selection,
button bounds and text at 320 × 568 and 390 × 844 in both orientations,
then repairs, reloads and checks that the paid action is gone.
[Desktop](flare-watch.png) · [Touch](flare-touch.png)

A clean `npm test` passed. Chrome 159.0.8154.112 completed the
touch-only delivery with simultaneous input and rotation. The desktop
offline flight preserved the save through a truncated import and accepted
a complete export. [Local timing](../tests/timing.mjs) measured 1,801
frame intervals over 30 seconds after warmup. The 95th percentile was
16.7 ms and the maximum was 16.8 ms. Jump drawing took 10 ms at the
95th percentile. Peak Wasm memory was 9,764,864 bytes. Physical phone
and low-end device measurements remain open.

## F04c1 Icefall

Candidate `b15ea769aa2d4ccc` uses 317,590 Wasm bytes. A clean archive
of e24602b reproduced all 13 files. The three WATTLE units linked to
the same game as the native compiler. Both produced SHA-256
`179cec28ab82bde66411bf65d5c8af015f778e56eebc0c0670370b717b7e8ab4`.
The nine offline assets total 1,198,430 bytes at gzip level 9. Six v24
ships and eleven earlier outpost, patrol and registry checkpoints
round-tripped byte for byte. Chrome accepted the original v2 flight,
rejected a truncated export and kept the old cache playable when a
candidate worker could not fetch the game.

[The pilot](../tests/icewalk.mjs) delivered the catalyst, extracted twice,
landed at Coast and spent seven of 24 ore on the pad, shaft, corridor
and store. The rover stopped at cell 895. From the natural gallery at
24, the pilot reached shaft 27, turned south and hit rock. Cutting 19
used one ore. The instrument stayed in store 20 during ascent. On return
the corridor at 19 cost one more ore. Direct construction on solid rock
costs two. The pilot carried the reading out via 28. After another visit,
the net reward was still six credits. A second loop exhausted the last
ore at the edge of the survey. A further cut failed. Cape and Lark's
charts were unchanged.

[Route controls](../tests/icepath.mjs) compare a flood fill with an
independent coordinate search. Invalid receipts, a disconnected cut,
a moving rover and a forged store failed import with a valid outer
checksum. The camera test compares a quarter turn at ticks 0, 6 and
12, then requires a cold restore to match the settled view. A previous
version updated the map while the old camera pose remained on screen.

[Chrome](../tests/icewalk-browser.mjs) starts with the completed store.
Touch followed the rover waypoint, drilled, installed, reloaded, drove
back, launched, restarted in orbit, landed, retrieved the reading by
the east route and left the cave offline. Desktop used a separate
post-landing save and the shortcut. The original 390 px portrait
view gave the passage 158 px of height. A separate copy of the WATT map
now leaves 457 px for the entrance. The walk uses steps and quarter turns
on one 16 m grid. Keep the two paths equally accessible without drilling
when a corridor has already been paid for. Revisit the grid if a moving
entrance or a second floor needs more precise collision tests.
[Desktop](icefall.png) · [Portrait](icefall-phone.png)

Chrome 159.0.8154.112 recorded 1,799 callback intervals over 30 seconds,
16.7 ms at p95 and 33.4 ms maximum. Jump drawing reached 12.8 ms p95.
After 60 warmup draws, 120 local Node draws from the stored instrument
checkpoint measured 11.3 ms p95. Wasm used 9,764,864 bytes. Physical
phone performance, cross-planet visual comparison and live deployment
remain open.

## M03 Coast and Cape

The [eight paired views](regions.png) use identical builds on plots
27, 28, 36, 29 and 20. The [route](../tests/regions.mjs) starts a new
pilot, lands, builds, launches, returns through 270 m altitude, inspects
the lab and turns the rover. The image shows construction, approach,
Base Ops, three inspection angles and two rover headings. Samples come
from the actual game layers before the browser adds text. Blank buttons
and guidance marks are part of the underlying frame.

In the original Base Ops view the two central crops were identical.
The new [diorama test](../tests/base.mjs) requires matching room layouts,
at least 1,000 different central pixels and the correct gate and rock
positions in the inset. The two sites now expose different foundations.
The Cape uses pale fractured columns. Coast shows the ice fan and
pressure door from approach and the ground. Crossing the lintel at
4.7 m passes, 4.5 m triggers rescue. At Cape the same offsets are safe.
Keep the landmark comparisons open for another planet and for players
who have not seen the labels.

On the phone, Base Ops presents one live pair of facility commands.
[Chrome](../tests/base-browser.mjs) tapped both on each of four sizes.
The [cave test](../tests/icewalk-browser.mjs) exercised the locator in
both orientations, stored the [instrument](icefall-sensor.png), restarted
offline and returned through orbit. The second band lights when recording
finishes. Rapid turns before an intervening frame previously spent one ore
on tile 13 while the last visible target was 4. Both keyboard and touch
now require a fresh offer. A repeated move still works.

Candidate `8dbc79bdf7ce7f8c` built from eab8833 reproduced all 13 files
from a clean archive. The native and WATTLE games match at 319,976 bytes,
SHA-256 `3239b5819150e842765786f17cad3a7899518b799e3957ff4bfd3f20d3966563`.
The nine offline assets total 1,200,312 bytes at gzip level 9. All sixteen
frames and save checkpoints matched a pre-refactor build. The separate
planet and galaxy modules also passed. All 17 previous saves round-tripped.
Chrome 159.0.8154.112 passed the v2 import, interrupted worker update,
offline transfer and touch delivery. The local timing test observed 1,800
callback intervals with 16.8 ms p95, 33.3 ms maximum and a jump draw p95
of 11.4 ms. Peak Wasm memory remained 9,764,864 bytes.

At 60 warmup and 120 timed draws in Node, the second comparison ran
the newer game first, then the prior Icefall build. These are p95
milliseconds for rendering a stationary view. Browser tools and build
processes can add variance. The measurements do not certify phone speed.

| Scene | Coast before | Coast after | Cape before | Cape after |
| --- | ---: | ---: | ---: | ---: |
| Approach | 11.89 | 12.23 | 10.50 | 15.97 |
| Base Ops | 2.20 | 2.22 | 2.67 | 3.72 |
| Wide inspection | 27.75 | 25.22 | 24.61 | 34.22 |
| Close inspection | 25.31 | 26.26 | 25.37 | 28.49 |
| Rover | 19.43 | 19.76 | 20.59 | 23.83 |

Keep Cape under review. Its wide inspection exceeded 33.3 ms. Measure
the cost of mineral sampling and columns separately before adding rocks
or increasing resolution. The earlier concurrent run reached 38.43 ms
on Cape close inspection. A paired test on physical hardware is open.

## M01a Phone views

**Rover compass follow-up, local build `4d35acf7e7a61731`.** At ten
degrees left the fullscreen button could cover all 36 arrow pixels on
a portrait phone. View could put the same pixels under Look. Moving
the tools down alone still clipped the ends on tall displays. The
rover now uses the visible canvas bounds to position the scale and
leave room for the arrow. The desktop spacing stays at 15 pixels.

[Native landing checks](../tests/landing.mjs) compare raw pixels for
both destinations, five bearings and three crops. [Offline Chrome
159](../tests/view-browser.mjs) checked all thirteen tick marks and the
whole arrow travel area against the viewport and control rectangles
at 320 × 568 and 390 × 844 in both orientations. Portrait also exercised
Wide and fullscreen. The HD compositor blends the marks into the
terrain, so the browser test compares local contrast. Both compilers
produced identical game bytes and WATTLE passed 418 embedded tests.
The [survey replay](../tests/survey-profile.mjs) kept 432 camera
comparisons and 54 earlier saves identical at the default crop.

A clean archive of `fcf3910` reproduced all 17 files with v34 as the
predecessor. Offline Chrome passed the weather and control checks, then
imported the 9,540-byte survey in separate phone and desktop profiles.
The ship returned to B within 11.64 mm at tick 22,145 and A within
12.68 mm at tick 22,158. The local two-tab upgrade from v34 kept the
last delivery and restarted offline. Missing dependencies and incorrect
HTTP 200 responses failed installation as expected. The worker and
active offline assets total 1,255,210 bytes at gzip level 9.

Build `4bbc5e28607d9fcc` from 9d09bdd reproduced all 13 files after
a clean Git archive build. The native and WATTLE games match at 319,976
bytes, SHA-256 `ec2ce0567c1b71281d00bcdf3076edcfab9134e70aefbf3e3875420f5d559c8a`.
The eight cached responses and the separate service worker total
1,202,722 bytes at gzip level 9. Three local [upgrade tests](../tests/update.mjs)
failed an installation with a missing Wasm, then installed a repair.
Activation waited for both old tabs. The replacement restored the exact
save offline and preserved a cache outside the game's scope.

[Chrome 159](../tests/view-browser.mjs) used local builds, a clean profile
and offline reload after worker activation. These are CSS viewport sizes
before and after tapping View. Smaller overlays in landscape can expose
more terrain without changing the box. A larger crop alone can lose a
landmark at the side of the frame.

| Scene | 320 × 568 | 390 × 844 | 568 × 320 | 844 × 390 |
| --- | --- | --- | --- | --- |
| Flight | 320×178 → 320×382 | 390×409 → 390×658 | 568×184 | 844×254 |
| Rover and lander | 320×283 → 320×430 | 390×516 → 390×706 | 568×192 | 844×262 |
| Base Ops | 267×176 → 320×211 | 390×257 → 390×390 | 273×179 → 341×224 | 405×267 → 506×333 |
| Icefall | 320×194 → 320×300 | 390×393 → 390×456 | 295×320 → 364×320 | 439×390 → 540×390 |

Checked Kestrel Mill, the coastal runway, the rover crystal, the helipad
and the seismometer. In the first Icefall layout, a flexible command
deck took room away from the cave. Giving surplus space to the viewport
and moving the mount closer to the centre of its cabinet kept the lamp
and casing visible. The test samples the amber light and checks the crop
at all four sizes. Tall Base Ops can pan the model to reveal the plot inset.
Use Controls for the complete map or report. Revisit the crop when adding
wider instruments, or if physical testers lose the plot inset.

The live View kept warnings, brake, landing abort and pause available.
In the initial cut the engines hid the right end of the FLOW scale.
The test projects rows 235–256 through the real canvas bounds and
checks clearance against the full-speed bars on all four displays.
Look opened a paused panorama. Swiping, rotating and pressing W left the
save unchanged before Resume in all five scenes. A second touch could
not hide held controls. The 320×568 fullscreen test rotated to 568×320
and checked links and buttons before tapping Exit fullscreen. A denied
request stayed in settings. Eight clean desktop sessions exited with Escape.
Wait for the fullscreen element to clear and the button label to update.
Chrome can dispatch fullscreenchange after the first condition is true.
The separate
[touch delivery](../tests/mobile.mjs) exercised rotation during a hold,
the signal, five cells, guild access and offline resume. Physical phone
and complete career testing remain open under M01.

For a short local comparison, `node tests/view-browser.mjs --timing`
uses a one-second warmup followed by five seconds in each layout at
390×844. On Chrome 159 the p95 callback interval in Controls and View
was 16.8 ms in flight, 33.4 ms in the rover and 16.7 ms at the store.
This is one emulation run with a concurrent build. It measures browser
callbacks, not unique displayed frames or physical phone performance.

## Sites v25

Published 2026-12-22 from 9d09bdd. Sites reported a successful public
deployment of `4bbc5e28607d9fcc`. Immediately afterwards, probes of
[sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) briefly
returned a mix of v24 and v25 files. R07 tracks this update risk.

After propagation, all 12 non-HTML files matched the clean build on
both origins, including the 319,976-byte Wasm. Sites adds its own
script to HTML. With scripts disabled, [sharing](../tests/sharing.mjs)
verified the canonical URL, license, author, both preview images,
structured data, crawler rules and sitemap. The simulated share action
carried the public link only.

Before rollout Chrome 159 stored a v24 delivery with five cells at each
origin. After updating and closing the last old tab, both games started
offline with only their new release cache. All seven non-HTML cache
entries matched the build. The restored save version, phase, port,
cargo and spent cells agreed. Both ships undocked and opened View
without a network connection. The simulation clock advances on resume,
so this comparison intentionally covers the specified fields.

## R07 Mixed release protection

Build `c83a85738cae57d5` from 1aca065 reproduced all 13 files in a clean
archive. The Wasm matches v25. The worker and eight cached responses
total 1,203,438 bytes at gzip level 9. On installation, Fetch checks the
integrity of seven exact files. HTML has a build marker so that a hosting
script can be added. Check all eight before opening the candidate cache.

[Chrome 159](../tests/update.mjs) rejected a 503, a valid Wasm with a
different custom section, an altered script of the same size, and HTML
from a previous release. With `PRIOR_DIST` pointing to the v24 files
it also rejected the old 12,870-byte host, the old 288,364-byte Wasm
and the actual legacy page when served one at a time with status 200.
The previous game restarted offline and retained fullscreen after each.
After a repair the same candidate installed successfully. It waited for
two tabs to close and preserved the exact save and unrelated cache.
This protects offline installations. A first online visit can still
see a transient mismatch while a hosting provider rolls out the files.

## Sites v26

Published 2026-12-22 from 1aca065, build `c83a85738cae57d5`. Sites
reported success. The clean native archive passed npm test and reproduced
all 13 distribution files. Both [Sunwake](https://sunwake.quest/) and the
[original Site](https://sunwake.jheusala.chatgpt.site/) served the 12
non-HTML files byte for byte. The host added its own script to HTML.

Chrome 159 upgraded a v25 delivery at each origin. After closing the last
tab, each origin had one v26 cache with eight entries. Seven file digests
matched, and the HTML release marker matched online and offline.
Save version, phase, port, cargo (five cells) and spent cells survived
offline resume. Both flights opened View offline. Separate QA runs
upgraded a clean v25, a cache with v24 host code and a cache with both
v24 host and Wasm. Each preserved the final save bytes across restart.
[Fresh sessions](../tests/public.mjs) and [sharing checks](../tests/sharing.mjs)
passed on both origins, including the sitemap and both previews. The
provider's injected network check logs a disconnected request offline.
The game itself started, resumed and had no page errors.

The same local distribution also passed the full offline Icefall
[touch round trip](../tests/icewalk-browser.mjs) from a parked rover,
including restart in orbit, landing and seismic data delivery, and the
desktop recovery route.

## Content-based filenames

Build `70ee029c6261510b` from 0ae13ab applies the
[webpack content hash pattern](https://webpack.js.org/guides/caching/)
in the existing Node build. It preserves the
[worker waiting phase](https://web.dev/articles/service-worker-lifecycle)
for old clients. Native and WATTLE parts match. The linked game is
unchanged at 319,976 bytes, now served as `game.ec2ce0567c1b7128.wasm`.
Seven stable files and six named by content form the current distribution.
The v26 migration package retains six additional files for its old HTML.
Only eight URLs enter the new cache. At gzip level 9 those files plus
the worker total 1,203,642 bytes, up 204 bytes from v26. This is a local
compression measurement. The worker still refetches every entry during
installation.

[Dependency tests](../tests/assets.mjs) changed every input separately.
[Chrome 159](../tests/rollout.mjs) loaded both pages with service workers
blocked, then upgraded v26 across two open tabs and resumed offline.
The last save after closing the final client matched exactly in three
runs. A synthetic follow-up appended an empty Wasm custom section. Only
the game and host URLs changed. It retained those two old files, dropped
the six v26 paths and passed the same upgrade. [Fault tests](../tests/update.mjs)
rejected missing files (404 and 503), incorrect HTTP 200 responses and
stale HTML. Repair accepted the unchanged v26 Wasm. The full measurement
remained 13,943 of 13,947 selected statements in 97 files.

## Sites v27

Published on 2026-12-22 from 0ae13ab. A clean archive passed npm test
and reproduced the 19 files of `70ee029c6261510b` with v26 as its previous
package. Sites reported success. On the first probe the original address
returned 4,730 bytes for the new CSS, the size of the old HTML. The next
probe matched all 18 non-HTML files on [sunwake.quest](https://sunwake.quest/)
and the [original Site](https://sunwake.jheusala.chatgpt.site/). The served HTML included
the provider script and the expected marker and references.

Chrome 159 passed the public and sharing tests at each origin. A profile
with an earlier delivery retained v26 on the first offline attempt at the
custom domain after a short online visit. After reconnecting and allowing
installation to finish, both origins restarted offline with one v27 cache
each. All eight URLs were present. The seven static digests matched.
Both restored five cells, the original save version, phase, port and spent
cells, and opened View in flight. Check the actual cache version before
calling an upgrade successful. A working old flight can mask a pending update.

The local phone sweep covered both orientations at 320 and 390 CSS pixels
in flight, descent, the rover, Base Ops and Icefall. On the tall 390 px
phone the enlarged operations model starts centred. A rightward swipe
brought the western gate and the entire 8 × 8 survey inset into view.

## Outpost approach feb1d25aedc771a4

Development revision `562a4e3` draws each completed survey layout at its
own signed XYZ, with D4 at the logged origin. The local east and north
axes stay fixed to the site. The same transform projects the camera
position and each direction. The two pads in this example are 28.78 m
apart. Facing the neighbour at B reveals the illuminated corridor leading
out of the foreground. From A the opposite view mostly shows the near
edge of the pad. Neither view changes the contact physics.

![View from B after an offline return on a landscape phone](outpost-approach.png)

After the [workshop fixtures](#remote-workshops-72435af3843b5d22), run
`node tests/camp-view.mjs --bench`. The two real approaches are compared
with restored copies. In test memory only, hide the corridor, then treat
the pad as paid but unfinished. Compare the central 224 rows without
text. A draft and a prepaid pad matched. Each finished pad changed 323
pixels at 200 m. At 30 m the counts were 12,201 and 12,086. The corridor
changed another 2,880 pixels at B. Synthetic checks on both poles, both
Z directions and an oblique axis hid the antipodal pad and preserved
all nine camera components.

After 20 warmups per case, 120 alternating samples with only B toggled
gave Node user CPU p95 of 11.67 / 11.07 ms at 200 m, 12.49 / 13.85 ms at
30 m and 16.00 / 16.69 ms parked. These timings exclude display and
browser work. WATT 6604aca and WATTLE matched on five parts and the
399,665-byte linked module. The guest passed 418 embedded cases and
the linked renderer comparison. Offline Chrome 159 restored 10,572
bytes on each device. The phone reached B on tick 22,145 within
1.17 cm and desktop reached A on tick 22,158 within 1.27 cm.
Ground shadows, position-specific
geology, the parked crop and remote rover operation remain open.

## Remote workshops 72435af3843b5d22

Local revision `99d4511` adds a mobile title to the game from `2ad2d2c`.
WATT 6604aca and WATTLE produced the
same five units and the same 399,157-byte game. The linked SHA-256 is
`8e116784f1fe65ae9392dff340818a019fabc26033d5f9b00a70fc2cf0cbc0ea`.
The guest passed 418 embedded tests and the linked camp test. The
offline payload including the worker measured 1,256,117 gzip bytes.

Run the fixture producers in order, then use the browser setup in README.

```sh
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures --rim
node tests/camp.mjs --fixtures
node tests/waypoint-browser.mjs --build-pad
node tests/waypoint-browser.mjs --camps --fly
```

[The campaign test](../tests/camp.mjs) starts with two logged touchdowns
and extracts 12 ore. At B, the first pad must occupy D4. Ordering the
pad and a corridor costs three ore. At tick 119 the shortcut still
reads Survey B. One more tick makes it Pad B. Refunding just the unfinished
corridor returns one ore. Reordering it and finishing the second pad
at A leaves seven ore. Coast and Cape retain their original bytes.

The ascent from A resumes cold at tick 123. Choosing B from the orbit
reached on that flight requires a new 90-tick clearance exchange. The
ship lands without a citation and opens the original two-piece layout.
A second immediate ascent exhausted the test sortie's remaining reserve.
The separate return to A uses a fresh dispatch from port.

The v9 campaign test reopens both pads after loading a bare v6 career
in the same instance. A power outage and a Mayday exercise v8 and v7
inside v9, both separately and together. Repaired checksums on altered
identity, position, funding, construction and terrain data must still
fail before the current save changes. The first coverage run missed
the outer checksum rejection and a rescue record wrapping an invalid
campaign version. Both cases now have explicit negative tests.
A clean `npm test` passed on `2ad2d2c`, including 29 negative coverage
controls. Its full run covered 17,588 of 17,588 selected
statement lines in 139 files across 81 programs. That includes all
40 measured lines in camp.watt. The mobile change leaves the linked
module byte-identical. The source lint baseline still contains 528
missing contracts and 99 inline test findings.

[Offline construction](../tests/waypoint-browser.mjs) spends two ore
at B using touch at 320 × 568, 568 × 320, 390 × 844 and 844 × 390
and a mouse at 1280 × 720. After reopening the editor, return to
the parked ship. The other survey layout remains empty. Repeat at A
after completing B with a corridor. Building A leaves seven ore and
preserves the full 512-byte B layout. All ten cases passed. The desktop
test reads stage 6 from the save because only mobile has a deck page.

The first phone layout filtered out the workshop title at y=12. Read
the site name directly from the WATT text pass, including the first
frame with a finished pad. Check Survey B before payment, Pad B on
completion and again on cold resume. The label ignores pointer events.
The Build Draft button kept the same bounds in all four phone layouts.

![Pad B in the 320-pixel mobile editor](survey-pad-phone.png)

![Completed remote pad and remaining ore after reload](survey-pad.png)

The two-pad career transferred 10,572 bytes via the offline file picker
to independent mobile and desktop profiles. After cold restart the
844 × 390 flight landed 0.01164 m or less from B at tick 22,145. The
1280 × 720 flight landed within 0.01268 m of A at tick 22,158.
[Replay against older modules](../tests/survey-profile.mjs) checked
54 saves and 432 camera pairs across two prior builds. Existing commands
and saves agreed across 19,440 steps, excluding the new local actions.

The first post-test package comparison used the newer mobile title
against the earlier build. Comparing each release to its own clean
archive with v34 as predecessor matched all 17 files in each case.
The local update test preserved the last save across two open tabs.
Missing dependencies and six incorrect HTTP 200 responses failed
installation. The complete retry reopened offline. This build remains local.

The signed XYZ identifies the survey. Each workshop currently chooses
one of two ground profiles by position. A and B in this fixture show
identical ground when built to the same plan. The title distinguishes
them. Local driving, full Base Ops,
structures registered in the approach view and construction on another
planet remain open in MAP03.

## Survey return preview 91970fd6a9e9ae37

Revision `1fae206` makes the destination explicit on the chart and in
flight. Moving the pin by one pixel restores the Free Pin title. The
parked receipt identifies the nearest recorded contact separately from
the range to the pin. The WATT 6604aca native and WATTLE builds produced
the same five parts and linked 397,632-byte game with SHA-256
`dd25201ca94cc10ba14077d79fa5956fc68f67f02b5eb56e825a2ef2616ce7c9`.
The guest ran 418 embedded tests. All 17 files in a clean release with
v34 as predecessor matched the reference package. The clean native test
run exited with signal 15 during the intercept tests. Rerunning from
intercept through braking in the same archive passed. In a separate
full measurement 80 test programs hit all 17,493 selected statement
lines across 138 files.

[Manual diversions](../tests/waypoint.mjs) take over below 68 m and
apply 66, 98 and 96 lateral ticks on three approaches to the same pin.
The last landing was 15.84 m from A and 1.47 m from B. The first
preview reported A because it stopped at the first qualifying match.
The corrected version reports B in that order and A with reversed
logging order. Both records survive loading and tapping the receipt.

The [survey check](../tests/coverage-thresholds.mjs) includes eleven
record pairs and seven nearest-site cases. Native and guest tests hit
25/25 lines. They rejected an additional line at 25/26. Excluding the
16 m boundary or awarding an exact tie to B failed named tests even
at 25/25. The wider campaign measurement is separate.

[Offline Chrome 159](../tests/waypoint-browser.mjs) completed the
desktop return to A on tick 22,158 and the landscape phone return
to B on tick 22,145. The respective errors were 12.68 and 11.63 mm
to two decimal places. Both flights reloaded before ignition.
The sender exported a save while offline. Each independent recipient
imported the same 9,540 bytes through its file picker and retained the
survey pair and both outposts across a cold start. Use
`node tests/waypoint-browser.mjs --surveys --fly` after generating the
[landing](../tests/landing.mjs) and [waypoint](../tests/waypoint.mjs)
fixtures with `--fixtures`.

A local update from v34 kept both tabs working and resumed the last
save offline. The six hashed assets resolve correctly. The worker and
active offline files total 1,254,978 bytes with gzip. The release also
contains the prior assets for tabs still running v34.

For a [legacy replay](../tests/survey-profile.mjs), run the landing and
waypoint fixture generators from revisions `9fc8808` and `91a356d` in
separate copies. Pass their build directories to
`node tests/survey-profile.mjs` in the current tree. The 26 and 28
fixtures produced 432 identical view pairs on rows 46 through 296,
including both input modes. At each checkpoint the saves and prior
commands matched across 19,440 steps. The comparison excludes the new
log and receipt commands. The browser trial checks them separately.

### First return preview 155c4073519ade3b

Local revision `91a356d` produced a 397,452-byte game with SHA-256
`0fd7256fd12bab3d1c504a5c38f53ae26a6dd67212b3ad6fd69d6f446df4f275`.
WATT 6604aca and WATTLE matched on five parts and the linked module.
The guest passed 418 embedded cases.

[Survey flights](../tests/waypoint.mjs) logged a far-side landing at
tick 22,158 and a second contact 28.779 m away. A return from the
post-ascent orbit missed A by 0.00017 m. A fresh sortie missed B by
0.01164 m or less. Both routes restored the flight at radio reply and
ignition. Each pilot had to order the approach after selecting the site.
Neither return incurred a citation. The two original 512-byte bases
retained their contents.

[Offline Chrome 159](../tests/waypoint-browser.mjs) checked the chart,
both shortcuts, a repeated press on the receipt and a cold restore at
320 × 568, 390 × 844, both rotations and 1280 × 720. A survey records
a location. It offers no construction or vehicle services yet.

![Site B receipt after landing on the far hemisphere](survey-receipt.png)

## Rover preview 35d15f56d3b0e0f9

Game revision `9fc8808` is a local preview. The release against v34 has
17 files. The active 396,618-byte module has SHA-256
`e20b4adcc25bb2bde19af440fb08d67f844d321941c9597a8c0a1fe79b72cd8c`.
Keep the legacy Wasm for open tabs separate from the current module.

- [Landing](../tests/landing.mjs) drives to both stops, holds forward
  and reverse against the obstacles, then withdraws. The 4.8 m ship
  and 3 m outcrop radii include wheel clearance. A tangent can pass.
  A stop does not transfer a core or credit. The two opposite-side map
  destinations 1455 and 940 are reached after a cold restore on tick 90.
- When a grid centre is inside the rock, start at the actual parked
  location. Coast and Cape return with Guide, Crew Run and Drive Here,
  including restores after 1 and 81 ticks. Only Crew Run unloads without
  another press. [Older contacts](../tests/rover-legacy.mjs) from
  `d0e7776` after 58, 61 or 64 drive ticks can escape both obstacles.
  Supply the older module via `COMPARE_WASM` after generating fixtures.
- [Phone trials](../tests/landing-time-browser.mjs) use a real touch
  press across arrival with `--brake --stop` and a changed waypoint with
  `--held`. Releasing Brake after Sample or Unload replaces it has no
  effect. A fresh press works. At 568 × 320 a map order goes directly
  from the stopped crystal to the ship. At 390 × 844 Guide does the
  same. The credit balance changes only after Unload.
- With `--brake --walls`, build `f25fe7d41bf9c211` still read 6 m/s on
  the first stopped frame. The new build read 0 m/s at both the yard
  wall and survey edge on all four phone layouts. The module matches
  `2b9f3fe`, where 80 programs reached 17,437 of 17,437 selected
  statement lines in 137 files. The browser change left Wasm intact.
- [Finish comparison](../tests/finish-profile.mjs) against `507d141`
  checks rows 32–317 of the depth buffer, campaign and text runs.
  At 25.88 and 6.33 m the hatch changed 566 and 22,610 pixels.
  Crystal facets changed 469 and 7,791. User CPU p95 for 120 alternating
  samples per build in the original paint experiment went from 23.88
  to 25.13 ms at the ship and 26.17 to 26.36 ms at the outcrop.
  These measure Node CPU time on the test host, excluding presentation.
- In the [pole comparison](../tests/surface-profile.mjs), blending
  mineral detail into the XZ plane brought the south pole's vertical
  to horizontal neighbour difference ratio from 10.93 to 2.56.
  The Coast and far-side controls retained their terrain pixels.
  Polar user CPU p95 went from 24.46 to 26.53 ms over 100 frames.
  The parked gauge records touchdown speed.

![Hatch at the six-metre guided stop](rover-hatch.png)

## Home surface preview ec23cfefc8d545fa

[Flight](../tests/waypoint.mjs) and [Chrome](../tests/waypoint-browser.mjs)
use the home lander, four keyboard turns or a 180-pixel touch drag and
a surface hit 64 pixels left of centre. The target lies on the far face
near (1986, 0, −9801) m. The auto approach files with Planetary Control.

| Departure | Coast ticks | Touchdown tick | Remaining delta-v |
| --- | ---: | ---: | ---: |
| Fresh sortie | 18,600 | 22,158 | 578.86 m/s |
| Held orbit at tick 6,349 | 15,000 | 24,749 | 117.90 m/s |

Both accelerated runs reproduced all saved bytes of the corresponding
1× arrivals. The first returned to orbit. The second showed a low return
reserve before launch. The warning uses a 260 m/s margin. Actual climb
cost depends on the flight. This early preview predates remote workshops.

Chrome offline at 844×390 by touch and 1280×720 by mouse and keyboard
resumed the flight after reload and both landed at tick 22,158, within
0.013 m of the pin. All four emulated phone layouts exposed the chart
controls. Selecting water left manual flight available. In a separate
[helm test](../tests/helm-browser.mjs), the two portrait views whose
fullscreen control obscured a duplicate port name hid that label, with
eight other views retaining it.

The Cape pin 1.923 mm outside the 256 m district had landed 7.664 mm
inside. Both this and the reverse crossing now give **Border / Move the pin**.
Four neighbouring launches and two returns after ascent land legally,
including a cold load one tick before ignition. Two final descents flown by
hand after releasing clearance still draw one salvo each. Both survive a
reload on either side of tick 180 and incur one citation at contact.

The [polar comparison](../tests/polar-profile.mjs) replays the same flight
on the previous game and this build. Pass the previous game.wasm as the
only argument after generating the landing fixtures. Compared with
f1e7e8f the right axis at ticks 11,330–11,331 went from a half-turn to
less than 0.001° of rotation. The physical state matched for all 11,498
steps. Both the old and new save at the crossing retain all six held
directions. The independent manual check compares successive impulses.
After generating both saves, run `node tests/polar-browser.mjs` while
serving the game. Ten offline runs on Chrome 159 checked each presented
right axis against the incoming meridian, at 320×568, 568×320, 390×844,
844×390 and 1280×720. Both save formats reached tick 11,498 at each size.

An interleaved local Node sample of 100 frames per build measured CPU
p95 of 23.65 and 24.69 ms. Browser presentation and hardware performance
need separate measurement.

At a42938e, all 60 rotated chart tangencies stayed visible. The immediate
outside misses, hidden back and inside neighbours passed too. The clean
native suite passed and reproduced all 17 files packaged over v34.
The full measurement ran 80 programs and hit 17,286 of 17,286 selected
statement lines in 136 files. WATTLE matched the five parts and the
393,881-byte linked Wasm, SHA-256
`1eb77549baa6023b491342738688c55bf3662f3d45dbbe45058d54b642928997`.
This preview is local. The verified public version remains v34.

For 596b9df, WATT 6604aca and WATTLE matched on five parts and 393,777
linked bytes. SHA-256 `66fb1f7986ed58548cc8125e0cd57c0b12f8fbf4b4dd81bc7b6d9be9debd5ad7`.
All 408 WATTLE cases passed. In an earlier preview a 548,407-byte first
measurement part exhausted the compiler budget. Twelve instrumented parts
brought that input down to 499,713 bytes. Release builds still use five.
The [photo regression](../tests/weather.mjs) reads the forecast after
an HD exposure. The parser now reserves both camera buffers before linking.

## Cockpit preview f98fd76ea252b0a7

Tested e08a8d0 with WATT 6604aca. All five WATTLE parts and the linked
389,995-byte game matched the native build byte for byte. All 408 inline
tests passed in WATTLE. The linked guest passed the camera, steering and
lock suites. The last full campaign and coverage figures below belong
to the previous build.

- [Helm](../tests/helm-browser.mjs) in Chrome 159 offline turned away
  from Kestrel using one finger. The port cue remained visible in ten
  combinations of phone size and camera crop. At 320×568, 568×320,
  390×844 and 844×390 the view stayed put and speed increased through
  the attempted changes with W held. D guarded Wide in both portraits.
  Fresh taps after release, browser exit, blur, orientation cancellation
  and an unrelated T command also worked. These are emulated devices.
- [Steering](../tests/steering.mjs) checks both sides, both poles, diagonal
  bearings, a half roll and the docking axis at 0.09 m. [Lock](../tests/lock.mjs)
  checks two three-frame PIPER passes with a cold restore on the middle
  tick and a switch between berths. On 18100afd009d32a8 these checks
  failed at 45 degrees and tick 16,393. Both passed here alongside
  camera, linked asset and distribution checks.
- [Defence](../tests/defence.mjs), berth and tower tests replayed cannon
  and ion strikes, shield absorption, protected funds, lawful entry,
  patrols and cold saves. Both Coast and Cape passed the landing suite.
  Chrome kept the range visible across twelve overflight views.

![Kestrel behind the left shoulder in View](port-aft.png)

## Development build 18100afd009d32a8

A clean archive of 137ae13 passed npm test with WATT 6604aca, including
23 negative coverage controls. Packaging against v34 reproduced all 17
distribution files byte for byte. The smaller campaign diagnostic
covered 5,191/5,191 selected lines in 39 modules. All five WATTLE parts
and the linked 389,793-byte module matched the native build byte for byte.
SHA-256 `46b215886028b111ef2f0f243623fdd8e9e4856188caec1de91b45b45f96e712`. All 408 inline tests passed in WATTLE.
The linked guest ran life support, guidance, locks, surface planning,
cancellation, Icefall and underground tests. On the final guard, 79 test
programs exercised 17,070/17,070 selected statement lines across 133
modules. This count includes rendering and audio. It excludes the web
host and does not imply full branch coverage.

- [Life support](../tests/life.mjs) starts with a collision and sets
  a precise remaining air budget in a copy of the save. At tick 9,551,
  IBIS requires 7,131 more ticks. One fewer rules out guidance. With
  exactly enough air, the last legal impulse can match velocity. Suit
  isolation then disables guidance without changing the velocity.
  The previous list still offered guidance in that state. Now the
  [offline phone list](contact-track-only.png) shows all six ships as
  **Track only**, including the locked ship. Verify both control layouts,
  cold restore and the healthy zero-fuel coast in [follow](../tests/follow.mjs).
- [Workshop](../tests/shipyard-browser.mjs) reads prices from the same
  WATT frame as Build. At the [bottom of the list](workshop-quote.png)
  the header can scroll out of sight. The button still shows 1 CR and
  1 ore on the Cutter, then 3 CR and 4 ore on the Manta. Its rectangle
  stayed fixed across part changes in all four phone layouts.
- [Chrome 159](../tests/contact-browser.mjs) checked the list offline at
  320×568, 568×320, 390×844 and 844×390. Generate the landing and life
  fixtures first and run with --suit. Local public-file checks, stale
  responses, two tabs updating from v34 and offline restoration passed.
  The v34-compatible archive has 17 files. The active offline set plus
  worker takes 1,250,203 bytes with gzip. These checks ran locally.
  The public site was still on v34 at the last deployment check.

### Extended statement measurement

The [scanner](../scripts/statements.mjs) now counts bare stack
instructions. With a missing final return path, both probe types reject
2/3 for both spellings and accept 3/3 after the second input. The
[control](../tests/statements.mjs) checks two-result call ordering.
A deliberately wrong expected result of 10 failed against 9. Native
and guest test harnesses had different length encodings, function type
tables and local grouping. All six instruction sequences, expanded
locals and four measured outcomes agreed. The actual game matched in full.

The initial wider run on the prior logic found 17,068/17,070. The
inspection arrow return needed a test verifying the toolbar stays put.
The other instruction was a trap after an unconditional loop back edge.
The predictor now declares its i32 result on the loop. Normal returns
and every rejection remain inside it. In a separate comparison the
12 approaches from two ports produced identical position, velocity,
tick and fuel on 78,278 steps, plus identical final saves. The smaller
diagnostic found 5,190/5,191 until it ran the rotating globe suite to
exercise hiding a marker on the far side. The revised checks passed
17,069/17,069 and 5,191/5,191 before adding the suit guard.

## Development build 5bf8a50c26a8948f

A clean npm test at 05b1e47 reproduced the 17 files with v34 as predecessor.
Construction changes f839dca and phone layout 05b1e47. WATT 6604aca and
WATTLE produced the same five parts and linked 389,787-byte game, SHA-256
`77c005cbc7050ce8a9b1b5b59d5723624264b44541e85bfaaa3c0733663d4a39`.
The guest passed 408 inline tests plus surface preview, cancellation,
Icefall and underground checks. The full diagnostic ran 79 programs and
hit 16,924/16,924 selected statements in 133 modules. This measures
executed lines, not every possible combination of inputs.

Test two distinct input races. A press can outlive a change of offer.
A fresh press can also arrive between an edit and the next frame.

- [Underground](../tests/underground.mjs) places a shaft on 27 and a
  corridor on 35. With 18 ore left, move from 26 to 34 and press F,
  click Build or use the touch command before drawing. The old quote
  was one ore. The balance stays at 18 until the two-ore quote appears
  and a fresh purchase leaves 16. Repeat after changing decks, tools
  and returning to the same tile.
- [Site Works](../tests/sitepreview.mjs) adds a corridor to a two-ore
  pad. An immediate Build leaves 12 ore and two unpaid pieces. A fresh
  confirmation of the displayed three-ore price leaves nine. Undo and
  add the same piece again to check that the old quote stays invalid.

[Chrome 159](../tests/underground-browser.mjs) ran both sites at 16 m
and 32 m in four emulated phone layouts offline. On the [lower deck](underground-32.png)
at 568×320 the last row now ends at y=316.31 instead of y=324.31.
All controls fit before tapping or scrolling. Each is at least 44 px
in both directions. The desktop and touch lab and flare journeys passed.

Local two-tab transitions from both 5ace6d7aaf24a406 and the public v34
files preserved the final save offline. The v34-compatible package has
17 files. The active offline set and worker take 1,250,000 gzip bytes.
These checks ran against local servers. The public site remains on v34.

A separate [Cape comparison](../tests/defence-render.mjs) checked the
silhouettes of both interceptors and all 14 lander values for 240 ticks
against a v32 flight. Both craft stayed inside the narrow touch crop and
clear of the desktop warning. Local frame calls after 30 warmup frames
took 16.18 ms median and 32.93 ms p95 with touch layout and 15.63 ms
median and 21.96 ms p95 on desktop. These are Node measurements on a
shared host, not device refresh rates. Offline Chrome exercised both
weapons, the two patrols and 24 phone receipt cases.

## Development build 5ace6d7aaf24a406

Local build from 3fdfca0. A clean npm test reproduced all 17 files.
The two diagnostics covered 16,921/16,921 and 5,150/5,150 selected
statements. WATT 6604aca produced a 389,749-byte game.
SHA-256 `19c05c4ce8c31323e28004aecc0414d2e13d5b61c5c019abe3209740991fc0a6`.
The five WATTLE parts and the linked module matched the native build
byte for byte. WATTLE passed 408 inline cases. The last part ran in
a second invocation after checking all four earlier binaries again.
The [workshop](../tests/shipyard.mjs), registry, site, cancellation, cave
and underground suites also passed against the guest build.
The active set and worker took 1,249,886 bytes with gzip. Chrome's
two-tab tests upgraded from 9dc13e49c5528f36 and separately from the
public v34 package using the corresponding previous dependencies.
Both kept the last save offline. These were local server tests.

[Workshop](../tests/shipyard.mjs) starts with 3 credits and 12 ore.
An ion mount on the Cutter costs 1 credit and 1 ore. Changing the hull
to Manta raises that to 3 and 4. In the previous build a click between
the edit and the next frame bought the Manta at the unseen price.
In Chrome 159 the two events were 9.4 ms apart on the corrected build.
The pilot retained 3 and 12 until a fresh click left 0 and 8. Test
keyboard, pointer and Tab on the same frame and a [held order](../tests/shipyard-browser.mjs)
through cancellation, a round trip, Space and continued model rotation.

[Registry](../tests/register-browser.mjs) exercises a separate hazard.
Previously a double click on Sell could transfer the hull and a third
click would buy it back at a loss. Repeat each desktop command three
times, 99 ms apart, including the link into the registry. The
[confirmation screen](registry-confirm.png) requires a distinct choice.
A separate
[desktop journey](../tests/register-keys.mjs) cancelled the offer with
Escape before completing a second offer. The touch test repeats the upper centre and corners 4 CSS pixels inside
the original button, including a scrolled deck, at 320×568, 568×320,
390×844 and 844×390. Check both ownership and the active hull.

## Development build 9dc13e49c5528f36

Local build from fc385dd. Clean npm test and 15 packaged files matched
the working build with e174af698bc2b5a9 as predecessor. All five WATTLE
parts matched, with 408 inline tests. The 389,740-byte Wasm has SHA-256
`19ccc47c1d9f6ca631cf2493b97800e364dfff1f69d854fb2bea8a15a7aa4582`.
The two statement measurements reached 16,919/16,919 and 5,149/5,149.
The two-tab update retained the final delivery offline.

[Compare the sites](regions.png) with the same five buildings.
The fixed camera reconstructs ground positions from the depth buffer
and samples the same continuous material across the grid. Three samples
toward the light darken the soil near a roof or rock. This is a
screen-space approximation. Occluders outside the image cannot cast shadows.
The [survey check](../tests/regions.mjs) measured 38,179 changed terrain
pixels on Coast and 38,043 on Cape. All 23,718 picking bytes per site,
depth values, floor plans, 16 saves and 14 other views matched exactly.

After 60 warm-up draws, the p95 user CPU time over 120 draws rose
from 2.84 to 6.55 ms on Coast and from 3.05 to 6.88 ms on Cape. The
corresponding wall times rose from 3.74 to 7.69 ms and 4.85 to 10.21 ms.
This measures Node rendering on the development machine. Physical
phone frame pacing and blind recognition on a second world remain open.

## Development build e174af698bc2b5a9

Local build from 4aeebc0. CLI WATT 6604aca and WATTLE matched on all
five parts and the 389,293-byte game. The linked SHA-256 is
5169323a876e4fc17f390f359e0d08d9a7aa0df6bb97c84d5dd192e42aeeaee7.
WATTLE ran 408 inline tests. A clean npm test and release matched.
The separate measurements reached 16,902/16,902 in 133 modules and
5,149/5,149 in 39 modules. The CLI and WATTLE rejected all 23 missing
line controls, an incorrect lab duration and the wrong ore unit.
The 17-file package retained the previous
underground build's dependencies. A two-tab upgrade from f73d374d4f4ac2c1
preserved the last save offline. The active set plus worker compressed
to 1,249,284 bytes with gzip.

[Site Works](../tests/sitepreview.mjs) starts with 12 ore. Hold the
two-ore order and add E4 with Enter. Releasing the old button must leave
12 ore with two proposed pieces and zero paid. A fresh confirmation
leaves nine ore and two paid pieces. Holding Add at occupied D4 while
moving to E4 must leave E4 empty. A blocked tap gets a
[separate refusal](site-refusal.png). Successful orders report payment
even though the cell now rejects a second placement. [Save checks](../tests/cancel.mjs)
accept the final legal ticks 120 and 60 and reject 121 and 61 atomically.

[Chrome 159](../tests/view-browser.mjs) checked 320×568, 568×320,
390×844 and 844×390 in Controls and View. On landscape phones,
the camera shifts only when the full [FLOW scale](flow-landscape.png)
would clip. The check covers x 264–375 and y 235–255, including the
bars at 120 m/s. A separate keyboard flight reached that speed in
all eight layouts. Devices were emulated.

## Development build f73d374d4f4ac2c1

Local build from 87f7bdb. CLI WATT 6604aca and WATTLE produced five
identical parts and the same 389,072-byte game. The linked SHA-256 is
45346b10af521766604a92c03ebf0589ec2239fb365fc08349e9b29b120bf6de.
WATTLE passed 404 inline cases and the two expedition suites. The
17-file local package retains the previous regional build's dependencies.
The two-tab update from that build retained the last save offline.
A clean npm test passed and the package matched across all 17 files.
The smaller measurement reached 5,142 of 5,142 selected lines in 39 modules.
After 50604f8 the source audit reported 72 clean modules, 569 missing
descriptions and 99 missing inline tests. The 22 threshold checks also
passed after 4036ebb switched pure rule extraction to compiler byte spans.
The journal, pass and optics samples survived UTF-8 comments and CRLF.
The broad run of 79 programs covered all 16,891 selected statement
lines across 133 modules. The separate [notice checks](../tests/notices-browser.mjs)
confirmed the workshop's two-tap refusal and single announcement.

**Reproduction in the old game.** In the Coast store at tile 20, hold
Advance facing south, turn east on the keyboard, then lift the finger.
Chrome could transfer the click to Drill. Ore fell from 16 to 15. Holding
Build on the shaft while moving to tile 28 spent one ore on a corridor.
The same input sequences now preserve both stocks and the construction log.

[Icefall](../tests/icewalk.mjs) checks the west and east limits, a wall
on each side, an opened bore in front of a blocked reverse, the last ore
and an interrupted drill after two opposite turns. [Underground](../tests/underground.mjs)
checks tile, tool and depth changes, including a return to the initial selection.
The revision lives outside the save. Only a fresh press on the rendered
control can act on its current target.

Chrome 159 ran the [cave route](../tests/icewalk-browser.mjs) and
[underground lab](../tests/underground-browser.mjs) offline with touch
emulation. At 320×568, 568×320, 390×844 and 844×390 all command centres
hit the intended buttons. The entire 44 px targets fit before and after a
[rejected Build](underground-refusal.png). The [cave warning](icefall-wall.png)
stayed readable with View and Controls.
The seismometer returned from orbit for one payment. Real phone testing
and other feedback surfaces remain open.

## Development build b680c416fecea0f5

The [eight paired views](regions.png) follow the same founder with the same
five plots at Coast and Cape. The updated cutaway uses the ice gate and
basalt meshes seen on the surface. The outer shelf compresses unoccupied
ground to keep the building scale. The survey inset and the construction
coordinates retain real distances. In the landscape the three ranges
sample world positions with decreasing detail. Snow collects along the
crests at Coast. Erosion leaves two resistant beds at Cape. The blend
returns to ordinary rock between 256 and 512 metres from each beacon.
The opposite hemisphere has neither beacon's local relief.

[Regional replay](../tests/regions.mjs) with `--turn --state-only` compared
all 16 saves against the weather build. Two 180-step rover turns in each
build returned the 960 cached heights to their starting values. The new
cameras passed the ordinary frame, geometry and save comparison across
the subsequent gesture fix. Differences in the [cutaway](../tests/base.mjs)
and skyline are deliberate. The two sites share a planet. Identification
on a second planet and recognition by an independent player remain open.

### Mobile inspection

[Camera tests](../tests/lens-browser.mjs) opened the snow and lightning
checkpoints offline in Chrome 159. Each layout handled all five plots,
close and wide presets, dragging, pinch, cancellation and Back. The
first numerical column is the former height. The second is the measured
viewport after fitting the focal length. The third is the new multiplier
relative to the 280 px camera.

| Screen in CSS pixels | Previous height | New height | Focal ratio |
|---|---:|---:|---:|
| 320 × 568 | 250 | 401 | 0.618 |
| 390 × 844 | 304 | 677 | 0.446 |
| 568 × 320 | 165 | 261 | 0.966 |
| 844 × 390 | 245 | 331 | 0.878 |

[Coast in portrait](inspect-coast.png) and [Cape in landscape](inspect-cape.png)
show the controls outside the terrain viewport. Keeping them visible
makes rotation, zoom and Back available on the first frame. Widening
the lens trades some pixel density for more ground and sky in portrait.
The flight camera and rover ignore the inspection multiplier.

In `6aa5495`, moving both fingers 80 CSS pixels at constant 120 px
separation could zoom out. Chrome delivered one move before the other
and the radius was clamped between the two. The new [regression test](../tests/base.mjs)
failed on that build. In `8454ca6` the starting radius survives until the
gesture ends. Both movement directions and both clamp limits now return
to the original depth. The integrated browser pass covered eight layouts.

The first pinch fix in `8454ca6` could still undo an S or W zoom when
the mouse was held. A native test reproduced the error with a nonzero
drag offset. In `35ee622`, keyboard zoom and preset changes establish
a fresh drag origin. [Desktop checks](../tests/lens-desktop.mjs) press
and hold the mouse, use both keys, then move six CSS pixels either way.
The old and new builds gave identical geometry and pixels in all 16
standard regional views.

### Local package

WATT 6604aca and WATTLE compiled five identical units. They linked
to the same 388,599-byte game with SHA-256
`4ed89236f5a3243284cbdb0c2089576a33d1c06d7bd6b3f24d8b77ef7555ce48`.
The WATTLE runs passed 114, 75, 108, 44 and 63 inline tests.
A clean archive of 35ee622 passed npm test and reproduced all 17 files.
The instrumented builds covered 5,133/5,133 selected lines in 39 modules
and 16,879/16,879 selected lines in 133 modules across 79 test programs.
Line coverage does not measure gesture ordering. Mixed inputs exposed
a separate bug in this build's underground controls, fixed above.
The isolated optics suite reached 14/14 measured lines with WATT and
WATTLE. Both rejected an uncovered statement and a camera clamp of
0.25 instead of 0.2. The latter fails even at full line coverage.
The [update](../tests/update.mjs) and [rollout](../tests/rollout.mjs)
checks covered incorrect downloads, two live tabs, a retained save
and offline reopening from the weather build. The local package includes
the previous local dependencies. Rebuild against the actual public
predecessor when preparing a deployment.

### Terrain and horizon measurements

The [right column of the horizon study](#surface-horizon-study) shipped
in the local build after a motion comparison in `37a1bb3`. Run
`tests/horizon.mjs` after generating the landing, freeflight and weather
fixtures. With COMPARE_WASM set to the weather game, the rim change
alone preserved depth and saves in 393 frame pairs. Those include two
full turns and both directions across 109/110/111 and 419/420/421 m.
At and above 420 m the sampled frames matched the old pixels. On the
far side the dry control fell from 184 to 130 while water went from 194
to 160. The two turns took 32.07 and 31.78 ms p95 respectively for the
old and adjusted renderers on the development host.

Distant oblique water edges can still show stepped turquoise bands.
A trial that blended all shoreline samples beyond 40 m changed 26,917
orbital pixels and left visible steps. Keep it out of the game. For
the next trial constrain the filter to grazing rays and preserve the
wet test, depth and near-field material response.

## Development build 977a67fbe28d135c

Local weather reached the playable home world in `05a58f2`. The current
game uses the [same field](../src/weather.watt) in the lander globe,
pass prediction, descent and vehicle readouts. [Surface optics](../src/stormlens.watt)
use local intensity, signed wind and the simulation tick for fog,
clouds, precipitation and lightning. [Choose a departure](../README.md#choose-your-weather)
on the globe to compare two approaches before committing the delay.

**Prediction and flight.** The first cargo delivery in
[the weather replay](../tests/weather.mjs) reached the berth at tick
4,551. The table gives the measured values at the end of the guided
approach. The game rounds the displayed cost up, and the time, heat
and surface wind to the nearest whole unit. Real players may spend
different amounts of time in the cockpit before opening the planner.

| Departure | Pad | Arrival | Wind m/s | Ticks | Used m/s | Peak heat |
|---|---|---|---:|---:|---:|---:|
| Now | Coast | Clear | 0 | 3,368 | 220.170 | 78.613 |
| Now | Cape | Clear | 0 | 4,157 | 209.962 | 120.003 |
| +20 min | Coast | Snow | 9 | 3,368 | 220.721 | 61.216 |
| +20 min | Cape | Lightning | 19 | 4,157 | 211.229 | 81.249 |

Both other windows were calm. All eight forecasts matched the flights.
The accelerated storm runs returned the same packed saves after cold
loads as uninterrupted normal time. The 1× safety check runs after each
tick below 1,200 m in lightning. Guidance and manual steering share the
relative air velocity for heat and drag. The ground speed still decides
whether the gear can survive contact.

**On the ground.** The rover crossed a rain boundary at weather tick
82,061 with intensity 779 at the wheels and 791 at the parked ship.
Checking both drives against an independent calculation at 56,000
positions caught the difference. The test also boards the ship again.
Reduced motion suppresses flashes and moving precipitation while keeping
the same warning, wind and 32-tick vehicle record. Local inspection in
[the construction test](../tests/base.mjs) advances weather, archival
inspection preserves the saved clock.

**Prior saves.** [The optional replay](../tests/weather-profile.mjs)
read 19 real landing saves from the cabin build. All 19 packed records,
the central 640 × 236 view and the HD layer matched the older Wasm.
The two former return flights still touched down on ticks 45,996 and
47,044 with 109.961 and 112.231 m/s left. Driving before the ascent
now consumes local weather time. That route reaches Cape in mist with
112.152 m/s left. A saved time outside 0…143,999 is rejected.

**Browser and packaging.** Chrome 159 ran [the offline checks](../tests/weather-browser.mjs)
on desktop and on 320 × 568 and 390 × 844 touch displays in both
orientations. The test checks the forecast before scrolling and measures
the visible button bounds before tapping. At 390 × 844 a muted pilot
chose the delayed Cape approach and flew to touchdown without a fixture
swap. Time returned to 1× in lightning. The pilot entered the rover and boarded the ship again. The separate inspection pass opened both completed
bases on every display. The [update tests](../tests/update.mjs) checked
invalid downloads, two live tabs, offline reopening and save recovery
from the cabin package. These tests use a local server.

**Compiler checks.** WATT 6604aca and WATTLE returned identical bytes in
all five units and the linked game. The unit test counts were 114, 75,
108, 34 and 57. All 21 WATTLE line requirements rejected an extra unrun
statement. The standalone weather kernel reached 27/27 and the isolated
descent suite reached 130/130. The linked binary is 386,517 bytes with
SHA-256 `996d3fd37804ee77c95f57ab1385109c55d55562c2e6d5bef1029f5f850aa57d`.
The original-source lint gate accepted 147 modules, 69 clean, with
588 missing documentation and 99 missing inline test findings still
tracked by name. No new exceptions were added.

**Diagnostic builds.** With the additional tests through `61ac8d2`,
the selected run reached 5,133/5,133 counted statement lines in 39
files. The full run reached 16,773/16,773 in 133 files with 79
programs. The storm time-limit branch needs the delayed departure in
the selected run too. These are statement counts. Keep the 27/27
WATT gate for the standalone field separate. A test-only ledger
export exercises an unaffordable forecast at both pads and then
retries with a full reserve, without changing production exports.

A clean archive of `05a58f2` passed all 96 commands of `npm test`.
Packaging against the retained cabin release produced the same 17
files byte for byte. Later tests through `29d19fa` preserve the game
sources and add the reduced-motion, construction and climate controls.
They reject a climate ID in place of time and lightning beginning one
point above the intended threshold even at full measured line coverage.

**Optical cost.** With other builds active, the paired Node replay above
used the same pose for a front and a calm clock. It alternated 40 warmups
and 80 timed HD touch frames per state. Values below are milliseconds
for the Wasm frame call alone. Repeat on idle reference hardware before
setting a mobile frame budget.

| View | Calm median | Front median | Calm p95 | Front p95 |
|---|---:|---:|---:|---:|
| Coast approach | 17.42 | 18.67 | 33.76 | 48.65 |
| Cape approach | 13.62 | 14.55 | 25.71 | 26.05 |
| Coast rover | 21.97 | 25.74 | 32.46 | 34.01 |
| Cape rover | 25.18 | 28.46 | 34.78 | 40.19 |

**Scope.** [Four profile comparisons](../tests/climate.mjs) covered
144,000 ticks each at the same coordinates. The counts with nonzero
intensity were 0 airless, 15,977 dry, 47,952 maritime and 59,940 wet.
Only the maritime profile is connected to these landings. The delay
advances local weather only. The precipitation renderer approximates
local down near the two polar sites. Free equatorial landings, shared
visibility limits in routing, other playable climates, fire and lava
remain open in [the roadmap](../PLAN.md#regional-weather-and-surface-hazards).

### Surface horizon study

These are isolated builds outside the weather package. The columns
show the package, a reduced atmospheric rim and the same reduced rim
with a limit on haze at grazing angles. From top to bottom the views
are the dry Cape far-side control, water on the far side of Coast,
the Coast strip, the rover and the Cape storm.

![Three horizon treatments at matched camera positions](horizon-study.png)

On the dry control, take the mean of the RGB channels weighted by
0.2126, 0.7152 and 0.0722 along row 164 at x = 230…409. The original
184 dropped to 154 when scaling the rim by the fraction of the climb
from 110 to 420 m, clamped to 0…1. A separate trial reducing haze over
the entire ground changed 84,739 pixels on the same view and tripped
the [far-side light check](../tests/freeflight.mjs). Discard that trial.

The right column instead used the greater of 44 times the ground ray's
angular offset and the complement of the climb fraction in the haze
denominator after the initial 1. This reached 130 with 5,358 changed
pixels on the dry control. The orbital frame was unchanged. All nine
sampled views retained depth and save bytes, and the six far-side
flights passed. The [later motion comparison](#terrain-and-horizon-measurements)
covers the narrower adjustment. The original weather package retains its
original rendering.

## Development build 7e5300b5994925dc

The [life support rules](../src/lifesupport.watt) through `39588bb` apply to
the active ship in the 60 Hz flight corridor. This local build is packaged
against 05645fe9e7124300. Its 381,096-byte game has SHA-256
`cba0b320e62e9753d5c4c91da4825f872d36253d89f1b960753ace11aaa0db61`.
The active assets and worker total 1,243,185 gzip bytes. The touch
client in `26ee7d8` shows both actions on combined power and pressure
loss. Chrome at 320 × 568 showed the three-digit countdown alongside
Coast + Mayday, then the repair prompt alone as the blower restarted.

**Endurance.** [The ship tests](../tests/life.mjs) fly for an hour with
an empty tank and an intact cabin. A 20 m/s backstop strike breaches the
hull. A solo pilot uses the bottle in 10,800 ticks. The pilot and both
Wisp specialists use it in 3,600. The reserve survives loading at the
last tick. A 20-year colony advance leaves it unchanged. A valid earlier
campaign clears an imported deficit. Malformed air records, contradictory
isolation states and broken nested checksums leave the live save intact.

**Blower restart.** With three crew, a prolonged burn from Kestrel
reached tick 9,695 with no power or bottled air and an intact hull.
In the first build, a held drive key spent the first four units the
blower needed to restart. Delaying the drive by only one tick caused
repeated isolation. The [regression](../tests/life.mjs) now checks the
recharge from 119 to 120 and holds the command through recovery.
In Chrome offline, thrust and brake each left 7,526 fuel and 205 power
at tick 9,900. Releasing and pressing again consumed propellant.

**Guidance.** The first three-person low-charge trial exhausted the
bottle and left the craft drifting into the port. Both guidance and
formation prediction now leave 120 units for the blower. Four starting
charge levels across both directions passed with a cold load during each
approach. A crew hired through the Base panel reached Haven in 6,076
ticks from 4,752 charge. At 120 charge, the berth slot expired at 7,290
ticks before readiness at 7,656. Guidance held until the pilot renewed.
The early IBIS pursuit uses 3,216 fuel in 4,116 ticks. Its final impulse
leaves exactly 120 charge. [Berth tests](../tests/berth.mjs) distinguish
two stranded ships. One exhausts the bottle after cannon damage, the
other drains propellant with short burns. Both recover at zero credits.

**Rescue.** A Finch repair costs one kit and one credit. With 179, 180 or
181 ticks left when ordered, the repair worked once after a cold restore.
Service on the last tick keeps the crew out of suits. With one tick less,
the drive locks first. The [offline replay](../tests/mayday-browser.mjs)
uses a real file import, keyboard and touch, reloads during pursuit,
checks the accepted repair against stock and hull history, and verifies
the return of working controls. [Phone layouts](../tests/life-browser.mjs)
cover the healthy, leaking and isolated cockpit in Controls, View and
Mayday at 320 × 568 and 390 × 844 in both orientations.

The systems outside this corridor still need continuous vehicle and
habitat handoffs. Mayday currently shows a live reserve estimate to
the pilot. Remote dispatch does not yet rank rescuers by endurance.

**Fresh career.** [The touch-only flight](../tests/crew-flight-browser.mjs)
started offline with a blank Chrome profile. The pilot delivered cargo at
Kestrel Mill and signed Nia and Tavi. After an offline reload on the way
back and rotation from portrait to landscape, the HUD still reported
three crew. Guidance reached Haven with no permit and waited for the
pilot's radio request. [The arrival view](crew-arrival.png) shows zero
range and speed, a working air loop and the request prompt.

**Compiler checks.** WATT 6604aca and WATTLE produced identical binaries
for all five parts and the linked game. The five WATTLE suites passed
114, 75, 108, 30 and 47 tests, respectively. All 20 independent coverage
gates rejected an inserted unexecuted statement in WATTLE. The diagnostic
builds reached 5,109/5,109 across 39 files and 16,549/16,549 across 131
files with 78 programs. These measure selected statement lines, not every
decision, rendering configuration or playthrough.

A clean archive of `39588bb` completed all 94 commands of `npm test`
in two runs. The process received SIGTERM during coverage thresholds.
The retry started at that command and ran the remaining sequence in
the same archive. The packaged predecessor comparison matched the
retained `d5983839bb877622` files. The later touch copy, tests and
documentation leave that Wasm unchanged. A fresh build of the final
touch client passed the asset, package and offline upgrade checks. The
full diagnostic report was byte-identical after the test reader and
Icefall documentation changes.

The [offline desktop pursuit](../tests/contact-desktop.mjs) held
75 m/s and 8,264 fuel after the cold return. In one Chrome 159 run,
240 frame intervals had a median of 16.7 ms and p95 of 16.8 ms.
This is a desktop sample, not a low-end phone benchmark.

The Icefall documentation pass brought 66 of 144 modules to clean
strict source checks. The remaining baseline has 588 missing function
descriptions and 99 missing adjacent tests. The refreshed build produced
the same linked game and all 17 packaged files. The shared HD run reader
passed the cabin, berth and collision checks.

**Local upgrade.** The 17-file package retained the active dependencies
of 05645fe9e7124300. Chrome 159 checked that both open predecessor tabs
kept working, the latest saved delivery survived, and the replacement
started offline. A missing file, old JavaScript, old Wasm and stale HTML
could not enter the new cache. The launch, offline return and sharing
checks used the local release. The public deployment remains v34.

## Development build 05645fe9e7124300

The Base Ops phone update at `929637b` keeps the same 379,090-byte
game as [the home traffic build](#development-build-c60adf7f98c265a1).
The touch module, styles and their dependent asset references changed.
Packaging against c60adf7f98c265a1 produced 16 identical files in two
directories. The active offline assets and worker total 1,241,565 gzip
bytes under the asset check.

On a 390 × 844 phone, the 316 × 208 source area fills 390 × 390 in View.
At the centre the old rendering showed the rightmost columns of the
survey, making the result look like a much smaller plot. The browser
now masks an incomplete grid. Show grid exposes the full 8 × 8 survey
and west pressure gate. Centre brings the buildings back to the middle.

[Offline Chrome](../tests/view-browser.mjs) checked the visible source
bounds, both button presses, an actual swipe, the separate Look crop,
rotation and return. The four sizes were 320 × 568, 568 × 320, 390 × 844
and 844 × 390. Normal and reduced controls passed in five views. A
two-tab test preserved the last save offline. The update test reused
unchanged game bytes, rejected stale scripts and HTML, and recovered
after a failed installation.

## Development build c60adf7f98c265a1

The clean `npm test` run at `b568ce0` passed. Its 17 packaged files matched
an independent build byte for byte. Additional browser, asset and
import checks are at `2ab62cd`. The 17-file local package retains the
previous 6c0c92c189ea8acb dependencies. The game is 379,090 bytes with
SHA-256 `93d07b371b9c2384263aac14e714bd4371c80b6749235878552f0c2bae00002e`.
The active assets and worker total 1,240,996 bytes under the
[asset test's gzip measurement](../tests/assets.mjs).

**Passage identity and controls.** [Lock tests](../tests/lock.mjs) cover
the fixed first flight, selection by name and projected hit, drag return,
cancellation, stale camera hits, clearance revocation, rejection of a
forged sector or generation, expiry at lane rollover and a v7 tow with
a conflicting nested v6 lock. Only the home corridor is eligible. The
list pauses time. The old port remains available on release but requires
new clearance. An active lock uses v6 +4060. Older readers expect zero.

**Flight.** [Guidance](../tests/follow.mjs) checked all six vessels from
each home port at tick 9,551. The nearest passing ship stayed at least
301.9 m away. Each pursuit used 1,736 or 1,737 drive units. The earlier
Kestrel departure at tick 4,551 needed 3,216 for IBIS. The controller
refused 3,215. The plan follows an offset corridor, with a 210 m/s
initial speed limit and at least 120 ticks of formation before expiry.
It does not search arbitrary paths around other bodies. A rejected
intercept still allows tracking. At the formation slot the pilot can
switch to Match at ±75 m/s without spending more fuel. Match alone
does no avoidance. From the station tunnel the same command can point
into its back wall. Both modes show a warning and replay the impact
after restoring a cold save.

**Contact.** [Moving hulls](../tests/movinghit.mjs) use a swept set
of boxes for the hull, wings, engines and cargo. These approximate
the visible meshes. The 10,800 endpoint checks span every remaining
duration from one to 600 ticks, six lanes and three positions at the
last live tick (exact and ±1 µm). Comparing fractions keeps a hit at
21/600 even when multiplication by 600 rounds just above 21. The
replacement passage never supplies the far endpoint of a sweep.

**Offline Chrome.** The [desktop flight](../tests/contact-desktop.mjs)
opened and cancelled K, selected IBIS from the map, engaged guidance,
reloaded and completed the approach at 2×. The [formation frame](formation.png)
shows 449 m range and zero range rate. After M the ship held 75 m/s
with 8,264 fuel. During pursuit 240 browser callback intervals measured
16.7 ms median and 33.3 ms p95 on this build host. This sample includes
concurrent compiler activity. It cannot establish physical phone speed.
The [touch flight](../tests/contact-browser.mjs) checked the four phone
layouts and both control modes, including the direction cue outside
the cropped canopy, interrupted gestures and lost capture.
[Muted alerts](../tests/collision-browser.mjs) passed 32 layouts across
two ports, free drift and passing traffic. The short countdown restarts
from the same save for each viewport. A simulated update from the local
predecessor preserved the last save across two tabs. Wrong HTTP 200
responses, a 404 and unavailable Wasm left the previous build bootable.

**Compiler checks.** WATT 6604aca and WATTLE produced identical binaries
for five units and the linked game. The units passed 93, 76, 108, 30 and
47 tests (354 total). All 19 WATTLE coverage controls rejected an extra
unexecuted line. The selected diagnostic measured 5,081/5,081 statement
lines in 39 files. The full diagnostic measured 16,463/16,463 in 129 files
from 77 programs **with tests at `2ab62cd` or later**. The earlier test
revision missed three executable lines. These counts apply to selected executable lines and
do not establish branch completeness or completion of the design.

The separate [renderer comparison](../tests/traffic-frames.mjs) found
all 228 image pairs identical to the previous build. The 95th percentile
of isolated drawing calls was 3.11 ms before and 3.07 ms after. This
excludes HUD work and presentation. Source lint checked 141 modules,
61 clean. The baseline still contains 604 missing function descriptions
and 99 missing adjacent tests. These remain open under R09.

## Development build 6c0c92c189ea8acb

Local flight code at `d830906`. The complete `npm test` run passed in an
isolated directory. Packaging against 1f0e9e47314cd8b9 produced the same
15 files as the staged distribution. The later camera fixture and rollover
checks ran against both native and WATTLE builds. Neither changes the
shipping Wasm or the previous release retained for upgrades.

[Passing ships](../src/flyby.watt) use
a stable passage ID for each traversal. A ship moving at 75 m/s travels
1.25 m per tick. The last pose of one ship and first pose of its replacement
are 17,398.75 m apart. The first ID expires at that transition. A cold
instance can recover the same passage from an ID and tick. This test uses
an isolated record. Player locks are still absent from the campaign save.

[Lane tests](../tests/flyby.mjs) cover 167,040 poses over two periods on
each lane, including the end of the unsigned clock, and 18 replacement
boundaries. [Model tests](../tests/models.mjs) hold cosmetic time still
while advancing the simulated traffic, then check both rollover points
on six lanes. The slipway renders the same mesh at a fixed origin.

Run `node tests/traffic-frames.mjs PREVIOUS.wasm` to compare against the
return-flight build below. The local comparison found identical 640 × 360
frames for 19 ticks, three sectors, two directions and both drawing modes
(228 pairs) with ambient motion on. The 95th percentile of the model
draw calls was 10.17 ms before and 10.94 ms after on a busy build host.
This is a renderer comparison. It excludes sky, HUD, presentation and
physical handset performance. A second comparison against the same
WATTLE bytes measured 5.21 and 5.00 ms as host load fell. These timings
do not establish a performance improvement.

The selected measurement covered 5,070/5,070 statement lines in 39
files. The full diagnostic exercised 16,114/16,114 in 125 files across
74 programs. The separate WATT measurement covers 39/39 lines in
flyby.watt. Both checks are deterministic. Neither measures all branches.

WATT 6604aca used five shipping units. The four-unit trial exhausted
compiler fuel while extracting test names. The linked binary is 371,814
bytes, SHA-256 `4a7467063484e17d02167631a130b60aeba12bf250d4bab37433837d0cf75615`.
The WATTLE units passed 84, 57, 108, 30 and 47 tests (326 total).
The separate flyby suite has 34 cases. Both compilers produced the
same 662-byte traffic module. All 19 WATTLE coverage gates rejected
a deliberately unexecuted line.

Chrome 159 exercised the two-tab update from 1f0e9e47314cd8b9, offline
resumption, free flight, target changes, emergency return and the two
landing approaches. QA also froze the view in photo mode with Ambient
Motion off, verified the save and 1280 × 472 PNG and resumed flight
on phone and desktop. Source lint reported 137 modules, 57 clean, 604 missing documentation findings
and 99 missing inline tests.

## Development build 1f0e9e47314cd8b9

The clean `npm test` at `9cd384d` passed. Its 17 packaged files match the
locally staged copy built with the same predecessor. Chrome accepted the
two-tab upgrade, retained the save and resumed offline. The public release remains
[version 34](#sites-v34). The landing work is separate from the
[queued v35 candidate](#candidate-b6705457988df257).

[Return tests](../tests/overflight.mjs) start in a real orbit after lift-off.
The manual and automatic approaches use the same craft state at
tick 6,349 with 338.674 m/s in reserve. The independent manual pilot chooses
the burn time. The computer checks candidate approaches at 600-tick intervals.

| Destination | Coasting ticks | Guided descent ticks | Touchdown clock | Reserve left |
| --- | ---: | ---: | ---: | ---: |
| Coast | 34,800 | 4,847 | 45,996 | 109.961 m/s |
| Cape | 36,000 | 4,695 | 47,044 | 112.231 m/s |

The two methods produce identical saves at each destination. A reduced
200 m/s reserve permits Coast alone. Asking for Cape retains that Coast plan.
A refused route stops fast time, then a fresh request can accelerate a safe
orbit again. Abort during coast holds the actual orbit. The countdown survives
a cold load and the multiplier returns to one. The local terrain and descent
tests cover two beacons on one world. Arbitrary sites are still open in MAP02.

Run `node tests/landing.mjs --fixtures`, serve the package and run
`node tests/overflight-browser.mjs`, then repeat with `--touch` and
`--touch --range`. The [offline check](../tests/overflight-browser.mjs)
flies Coast by keyboard and Cape by touch. It inspects the tools on both
orientations at 320 and 390 CSS pixels on the short side. The range test
loads Cape at ticks 1 and 36,000 and Coast at 8,100 into a moving cockpit.
It checks both directions, View, Wide and the return to ordinary controls.

WATT 6604aca and WATTLE produced the same four pieces and linked binary
(371,285 bytes, SHA-256 `0ce3792d0c49d38979ce70bc7435cd0013e72d6e3a4dc16da1733b3b7c4ccd4e`).
The WATTLE units passed 100, 105, 74 and 47 tests. The selected
measurement covered 5,070/5,070 statement lines in 39 files. The wider
one covered 16,115/16,115 in 125 files with 74 test programs. Source lint counted
136 modules, 56 clean, 604 missing documentation findings and 99 missing
inline-test findings. The source gate prevents new findings.

## Development build 2ab4ea4e6ba69383

Local package from `1c327e4`, checked separately from the Sites release.
A clean `npm test` at `897263d` passed including the funded Ridge check.
The 17 files packaged against the v35 predecessor matched the development
folder. The later re-entry test ran against both compiler outputs. At
`665a580` the two newly documented ship modules passed strict lint and
their packaged game, four compilation units and link manifest remained
byte-identical. Of 133 modules, 53 now have no source lint findings.
The baseline still lists 604 missing function descriptions and 99 missing
inline tests.
The four WATTLE units passed 100, 96, 74 and 38 tests. Each unit and the
linked game matched the pinned native compiler. The 368,182-byte game
has SHA-256 `3e8c1413a151d5dde1e31590cffa8e8c784153e5375d740ebea902300ba0522f`.
The selected campaign check reached 5,039/5,039 statements across 39
files. The full check reached 15,937/15,937 across 122 files using 74
test programs. Both enforced zero missing selected lines without any
per-line exemptions. See [measurement boundaries](#critical-rules-and-measurement-boundaries)
for what the counts exclude.

The [update test](../tests/update.mjs) rejected incorrect successful
responses. [Two tabs](../tests/rollout.mjs) kept the last delivery through
the offline handover from `b6705457988df257`.

- [Station contact](../tests/collision.mjs) includes a repeatable Kestrel
  collision after disengaging at 100 m. The core, back wall and rings
  stop the ship. The fast-time command stays at 1× during an active warning.
  [Muted phone trials](../tests/collision-browser.mjs) cover both ports
  and no target in both views across four phone layouts. Moving ships and
  struts still need physical contact tests.
- [Orbit controls](../tests/orbits.mjs) retain the previous arrival when
  cancelling a return plan. Old return plans with no radio record grant
  no clearance. [Landing time](../tests/landing-time.mjs) at 4× stopped
  at the reply on tick 90. Coast and Cape returned to normal on final
  at ticks 2,475 and 3,193 and touched down at ticks 3,368 and 4,157.
  [Re-entry](../tests/reentry.mjs) tested two valid coast intervals of
  34,800 and 36,000 ticks after ascent. In this earlier build, reopening Survey Sites
  reset the sortie. See [FL06a](../CHANGELOG.md#task-fl06a).
- [Charts](../tests/globes.mjs) with `--sweep` exercised 361 drag vectors
  on each of two selectable globes in both interface modes. All 2,286
  visible label centres selected their own sites and retained the same
  save after Enter. At Ridge, five credits and 24 ore survived Enter.
  Choosing Build Lift separately left one credit. The [browser checks](../tests/globes-browser.mjs)
  include the Veil, both poles, cancelled drags and rotated phones.
- In the [notice checks](../tests/notices-browser.mjs), repeating a
  rejected build after 180 ms leaves the mount alone. A visible notice
  survives a collapsed report. The live region was checked in the DOM.
  A user study with a screen reader is still outstanding.

The [depth and camera replay](../tests/view-depth.mjs) compared `ca8d864`
with its parent. All 560 frames and corresponding saves matched, including
the boundaries of the depth buffer and the restored camera. The timings
below are host measurements of 80 frame calls per scene, in milliseconds.
They do not measure display latency or physical phone performance.

| Scene | Previous p95 | Shared drawing helpers p95 |
| --- | ---: | ---: |
| Duel | 17.72 | 16.39 |
| Building | 2.14 | 2.03 |
| Driving | 28.36 | 27.19 |
| Approach | 13.71 | 13.32 |
| Cape interceptors | 20.48 | 20.12 |
| Base | 3.21 | 3.22 |
| Kestrel | 25.55 | 22.17 |

## Candidate b6705457988df257

The v35 candidate `5c7fa5e` is staged against the public v34 package.
The clean native suite passed. WATTLE passed 252 tests in four units.
The linked game is 355,884 bytes with SHA-256
`cbca0b58ee3d077525cbfcddf3b8f1d68f1485fae262456acab5ecfd47626aae`.
The two campaign diagnostics reached 4,978/4,981 and 15,442/15,446
before the remaining guard cases were added on develop.

[Mayday](../tests/mayday.mjs) exercises contact, pursuit and an explicitly
accepted service. [Chrome](../tests/mayday-browser.mjs) exercised the
offline channel. [Steering](../tests/steering.mjs) compared 480 banked
motions against the old camera axes. The [photo check](../tests/photo.mjs)
compared 60 more turns. [Phone controls](../tests/access-browser.mjs)
include locked routes, changing target in View and fullscreen refusal.
The [receipt test](../tests/tower-browser.mjs) separated citations from
hits in 24 cases during and after the flash. The independent
[depth check](../tests/defence-render.mjs) rejects a patrol silhouette
behind the warning panel and checks the phone crop across 240 frames.

## Sites v34

The public release `8b2edc9096e5594d` corrects shield warnings and
the interceptor framing and depth issues in [local defense trials](#local-defense-trials).
A clean archive of db002f8 passed `npm test`. All 15 distribution
files matched the package built with v33 as predecessor. WATTLE
passed all 247 embedded tests and produced the identical 347,157-byte
game. The active host is `host.42c9c19cb87d870c.js`. Wasm SHA-256 is
`de9834884f531aba1aaa04d97172ed9c1883b6693d29f62a185541b33d105136`.
The page, worker and active dependencies total 1,475,976 bytes or
1,219,955 bytes using gzip level 9 on non-PNG files, up 27 compressed
bytes from v33 before headers and hosting additions.

Chrome 159 exercised View, Controls and both port weapons offline.
The v33 to v34 two-tab update retained the delivery and rejected stale
assets, including wrong HTTP 200 responses. All 21 v32 fixtures also
continued on both input layouts.

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) passed
the live file comparison, flight, install, sharing and offline restart.
The first check of the new host path returned
different bytes. All paths matched after a 12-second retry and again
during the browser checks. The provider challenge script could not
connect while offline. The game continued normally. Both port weapons,
a radio stand-down and the compact pursuit ran on the public domain.
The persistent v33 test profile retained the cargo and only the active
eight cache entries on each origin. The additional inline shielded
ion test in e1367d0 passed in isolation, against the linked game and
in WATTLE. All 15 package files stayed identical.

## Sites v33

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`727556088013f744`. A clean archive of 24db9f7 passed `npm test` and
matched all 15 files packaged against v32. Only the host and game needed
additional compatibility copies. The four WATTLE units passed 62, 95,
65 and 25 embedded tests and produced the identical 347,060-byte game.
The active host is `host.5144b8d325ac88c6.js`. The Wasm SHA-256 is
`ee9fa3817f04a3ede8cd5ae260859076f0df7dc8c75df6af726cffce89482f34`.
The page, worker and active dependencies total 1,475,879 bytes, or
1,219,928 with gzip level 9 on non-PNG files, up 1,518 compressed
bytes from v32 before headers and hosting additions.

[Local defense trials](#local-defense-trials) cover phone framing,
flight and timing. Chrome 159 passed the two-tab update from v32, bad
HTTP 200 responses and offline restart. Generate the landing, course
and tower fixtures with e14b899 and its shipped Wasm to repeat the
legacy check. All 21 v32 saves continued byte for byte on both decks.
Two unlicensed finals then incurred exactly one response each and
reloaded at the new balance, charge and hull condition.

Both live origins passed two complete file comparisons allowing for the
Sites challenge script in HTML. Chrome 159 checked the active worker,
art, share payload and resume. A v32 profile with five cargo units also
returned to both origins offline after activation, with identical ship
fields and one eight-entry game cache per origin.

## Local defense trials

The [interception suite](../tests/defence.mjs) starts with the first
delivery. It uses controlled positions and velocities for boundary cases
and the real flight update for pursuit, contact and recovery. It tests
three districts, the last warning tick, a late call before and after the
reply, a hard landing, departure, a field shield, empty charge, malformed
imports, both station weapons and the 90-tick flash. A cold load after
a late call still remembers who fired. The [orbital suite](../tests/orbits.mjs)
checks ion drain against an unarmed Vesper entry. These responses use
the local installation and approach stage. They do not model free-roaming
fighter AI or a projectile hit probability.

[Chrome 159](../tests/tower-browser.mjs) exercised keyboard and touch
controls offline. At 320×568, 568×320, 390×844 and 844×390 the player
could request local clearance before fire, wait through a volley, read
a berth warning and confirm entry. A portrait capture revealed a fighter
under the View control. The initial fix fit normal controls but clipped
both outer wings in compact View on a 390×844 phone. The [updated
formation](interceptors.png) stays in the central 140 scene pixels in
both layouts. The depth test also caught a rock rendered in front of a
fighter. Clearing terrain depth once per flight of interceptors preserves
the aircraft faces without allowing meter scale scenery into that pass.
The Haven warning now distinguishes a shield hit from hull damage.

Run `node tests/defence.mjs --fixtures` and
`node tests/defence-render.mjs /path/to/v32` after packaging. The
[paired comparison](../tests/defence-render.mjs) alternates two game
instances over 240 identical Cape flight ticks. All 14 lander doubles
matched on every tick, and rendering left both saves unchanged.
These Node 24 timings include the whole Wasm frame without browser
presentation. The first 30 frames are excluded.

| View | v32 median / p95 in ms | With two interceptors |
| --- | --- | --- |
| Touch | 14.05 / 17.88 | 14.25 / 18.16 |
| Desktop | 14.40 / 18.92 | 14.68 / 19.30 |

These are single runs on a shared machine. They do not establish a
physical handset frame budget. Separately, the v33 Chrome 30-second cockpit
run recorded 1,800 intervals, p95 16.8 ms, peak Wasm memory 9,764,864
bytes and jump drawing p95 12.5 ms.

## Sites v32

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`ec702816bd6a623a`. A clean archive of e14b899 passed `npm test` and
matched the 17 files packaged against v31. Four WATTLE units passed 240
embedded checks and linked to the identical 343,847-byte game. The active
host is `host.d2644c00e08675f2.js`. The Wasm SHA-256 is
`250d2e21132068080840c9019512b9ddff0d7f0a719303b4548b2956dcd8f567`.
The page, worker and active dependencies total 1,472,602 bytes, or
1,218,410 with gzip level 9 on non-PNG files, up 2,411 compressed
bytes from v31 before headers and hosting additions.

[Surface jurisdiction](#surface-jurisdiction) includes the approach and
contact tests. Local Chrome 159 passed the two-tab update from v31,
wrong HTTP 200 responses, offline restart, keyboard and touch checks.
With ten seconds of warmup, fifteen seconds of coast and fifteen of
thrust, the cockpit recorded 1,799 callback intervals, p95 16.7 ms and
peak Wasm memory of 9,764,864 bytes. Jump draw p95 was 11.2 ms.
The [far hemisphere comparison](#far-hemisphere) covers landing scenes.

The first two live checks returned unexpected bytes at the new Wasm URL.
After about 25 seconds both sites matched all 17 files, allowing only the
host challenge in HTML. A second full comparison passed. Both origins
passed Chrome startup, sharing previews, sitemap and offline checks.
In a profile previously used for v31, both origins kept the pilot and
five cargo cells after updating, closing the page and reopening offline.
All seven non-HTML cache entries matched their hashes. The host challenge
could not connect offline. The primary site also passed the
[surface radio playthrough](../tests/tower-browser.mjs), including the
silent Cape launch and a held control across a Coast to Cape round trip.

The standalone radio experiment in 85c2af8 reproduced the same package
after a second clean `npm test`. Both coverage reports and the game and
ledger binaries for each diagnostic remained byte-identical.

## Sites v31

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`85f4a3498b116013`. A clean archive of beb0e88 passed `npm test` and
reproduced the 17 files packaged against v30. The native and WATTLE
games matched at 339,346 bytes. The active host is
`host.702acc6cc01b97ca.js` and the Wasm SHA-256 is
`cbf93092b698c101fce4f7b684d1ab4ea9e5d6852dfa6e96425e488b705ba8d6`.
The page, worker and active dependencies total 1,466,102 bytes or
1,215,999 with gzip level 9 on non-PNG files, up 3,514 compressed
bytes from v30 before headers and hosting additions.

The first requests after deployment saw a v30 worker and some HTML
responses at new script, stylesheet and Wasm paths. The file check
rejected this mix. Two subsequent complete checks at both origins
matched the distribution, allowing only the hosting challenge in HTML.
Chrome 159 passed the public and sharing checks. The host challenge
could not connect offline. The game resumed in both v30 profiles with
the pilot and five cargo cells. Each active cache had eight entries and
all seven non-HTML hashes matched. On the primary site, keyboard and
touch pilots restored an unassigned ship after a tow, took free flight,
changed destinations under manual and assisted control, used berth
radio, reloaded offline and returned to the station.

On the local release, the 120-sample p95 frame callback interval in
free flight and on approach was 16.7–16.8 ms on desktop and four
emulated phone layouts. Holding for a permit measured 33.4 ms at
844 × 390 and 1280 × 720, with a maximum of 50 ms. These are browser
callbacks on a workstation. Recheck on physical phones.
[Radio rules and stopping distances](#corridor-radio-rules)

## Sites v30

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`7da66f92f77ddf74`. The active host `host.c40e0d41ec7e2329.js` loads
`game.81d6072c9711090a.wasm`. The first probe after publication still
received the old worker and HTML at the new Wasm path. A repeat about
25 seconds later returned all 16 static files byte for byte and the
expected HTML with the hosting challenge appended. The host script
cannot reach the network offline. The game loads independently.

[Public tests](../tests/public.mjs) and [sharing](../tests/sharing.mjs)
passed on both addresses in Chrome 159, including the sitemap and
previews. Both v29 profiles retained the pilot and five cells after
closing the tabs and restarting offline. The active cache in each
profile had eight paths and all seven non-HTML hashes matched.

On the main address a keyboard and a touch pilot each recovered from
empty fuel and completed free launch, retargeting and return offline.
An installed Base Ops save opened in all four phone layouts. Toggling
View and Controls preserved the save and centred only the swipeable
model. These are Chrome emulation results.

## Home flight and phone corrections

A clean archive of 7ec9d76 passed `npm test`. Packaging against v29
reproduced all 17 files in build `7da66f92f77ddf74`. The native and
WATTLE binaries match at 334,504 bytes. Wasm SHA-256
`81d6072c9711090ae0a8df49062c18beb045bf43ed7dc01f84656b73b4aca511`.
The page, worker and seven active dependencies total 1,455,545 bytes,
or 1,212,485 with gzip level 9 on non-PNG files. These estimates
exclude hosting additions and headers.

- [Course](../tests/course.mjs) checked the chart at −1, 0, 1, 2799.99,
  2800, 5599.9, 5600 and 5601 m. Chart readings use clamped metres.
  The original lighting and eclipse calculation remains unchanged.
- [Browser flights](../tests/course-browser.mjs) checked the short
  landscape report and an empty tank with no destination. After a tow,
  the target prompt survives the return to flight. A cold offline start
  still allows a new choice with Tab or touch.
- [Mobile views](../tests/view-browser.mjs) checked both modes before
  and after rotation at 320 × 568, 390 × 844 and their landscape sizes.
  Base Ops shows its 316 × 208 model area in each fixed crop. Only the
  enlarged tall portrait view scrolls. A swipe reveals the western edge.
- Chrome 159 at 390 × 844 recorded p95 frame callback intervals of
  16.7/16.8 ms in flight, 33.4/33.4 ms driving and 16.8/16.8 ms in
  Icefall with Controls/View respectively. Three more alternating
  five-second offline samples per rover mode each gave 33.4 ms p95.
  The longest interval was 50 ms in View. These are emulated layouts
  on the development host. Real phone performance remains unverified.
- [Rollout](../tests/rollout.mjs) launched both pages without a worker,
  then upgraded two tabs with the exact delivery intact offline.
  [Update](../tests/update.mjs) refused a 404, a 503 and six wrong
  HTTP 200 responses while preserving the previous offline game.

## Sites v29

On 2026-12-22 both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`f685af8d58321b4d`. All 16 static files matched the local package. The
HTML retained the release and asset references with the hosting script
added. The active sequence is `host.1355b95e1fce0844.js` loading
`game.f4a839da393aa7c7.wasm`. Separate Chrome 159 profiles verified
both domains, flyer selection, departure, a cold offline launch, sitemap,
license, mobile share data and both preview images. The hosting script
cannot reach the network offline. The game still loads.

Both existing v28 origins updated in a persistent touch profile. Closing
the last old tab and reopening offline preserved the ship and five cells
in each origin. The eight paths and all seven non-HTML file hashes in
each offline cache matched the new package.

## Home flight and diversion

Clean archives of 8cb9937 and 0f6e26e passed `npm test`. With v28 as
predecessor both produced the same 17 files, release `f685af8d58321b4d`.
The native and WATTLE builds agree at 334,423 bytes. Wasm SHA-256
`f4a839da393aa7c7a6992619ef4be6f674e65dc8278f0408eef347f4bce5ef9d`.
The initial page, worker and seven active dependencies total 1,454,852
bytes, or 1,212,215 with gzip level 9 on non-PNG files. This is a local
size estimate excluding server additions and headers.

[Course tests](../tests/course.mjs) launch both founders from each home
berth with zero relative velocity, no job and no debit. They compare
the motion and economy before and after cycling, turning home with
freight, braking on a guided diversion, reloading the hold and rejecting
impossible saved flags. The pursuit still uses the original departure.
The zero-range marker follows the berth axis so the opposite port
cannot be labelled as the current berth.

The four [campaign journeys](../tests/campaign.mjs) preserve the original
final hashes in Node and Chrome. Each then leaves home without a course,
loads a v6 save in a new instance and returns to the departure port.
The ending, payment counter, runs and funds survive all three outcomes.

[Chrome 159](../tests/course-browser.mjs) tested keyboard, pointer and
touch offline. At 320 × 568 and 390 × 844 in both orientations, seven
layouts each passed text fit, centre hit and 44 px button checks.
A held Tab changed course once. Map cancellation, empty fuel, a manual
return after guided diversion and a legacy berth all passed. A separate
two-tab test preserved the delivery on upgrade and offline restart.
Stale successful responses did not replace the previous working cache.

With a 10 s warmup, the local 30 s 640 × 360 flight recorded 1,792
callback intervals, p95 16.7 ms and max 33.4 ms. Peak Wasm memory was
9,764,864 bytes. Jump draw p95 was 11.6 ms. The full 1280 × 720 host
with autopilot recorded 1,567 intervals, p95 33.4 ms and max 83.2 ms
during concurrent test work. These are browser callbacks on the
development host. Device performance and frame presentation remain unverified.

`node tests/course-browser.mjs --timing` took 120 intervals after ten
warmup callbacks at each stop. With no target and with Haven selected,
p95 was 16.7–16.8 ms across four emulated phone layouts and 1280 × 720.
At the Kestrel tunnel, waiting for manual capture, p95 rose to 33.4 ms
at 844 × 390 and 33.3 ms at 1280 × 720. The longest interval was 50 ms.
Retest the animated tunnel when adding arrival radio to this scene.

## Corridor radio rules

The [traffic tests](../tests/traffic.mjs) verify all four station and
ship pairs. At 60 Hz the 90-tick wait is 1.5 seconds, then
the permit lasts 120 seconds. Check both edges across a 32-bit clock
rollover. A different ship or port cannot use the grant. An automatic
attempt must wait without clearance. A pilot can enter deliberately
after a separate warning. On lost alignment even a confirmed attempt
must hold. If a grant arrives during confirmation the arrival is legal.
Revisit the timing if slower hulls regularly miss their slot.
At 9ec43cf a new instance checked each transition from a candidate word
and two 64-bit ticks. Both reply orders, silence, incorrect addressees,
duplicate requests, expiry, renewal and abort passed for all four pairs.
The native and WATTLE modules matched byte for byte. Both reached 48/48
lines and rejected a deliberate 48/49 miss. The [linked tests](../tests/berth.mjs) drive the actual cockpit and save
validator. They cover both founders, diverted and scheduled approaches,
an outstanding warrant, a pilot without spending money and stale commands.
[Chrome](../tests/course-browser.mjs) repeats the approach offline.
Holding an old command while switching away and back cannot authorize
entry, even when the station and ship match again.

[Braking](../tests/braking.mjs) compares 72 combinations of acceleration,
speed and charge against the sum of two stopping distances. On three
immediate free departures, the first approach took 4,109 ticks before
and after the change. The next two overshot by 630 and 658 metres in the
original run. Braking earlier at low power reduced 8,367 and 8,568 ticks
to 5,013 and 5,130. All three stopped without overshoot. This checks
three consecutive approaches in the starting ship. It does not establish
a maximum approach time for every loadout.

## Surface jurisdiction

The [district rule](../src/jurisdiction.watt) uses the polar map in metres.
The 256 m radius encloses the 8 × 8 construction grid around each
tower without overlap. Revisit this radius if a facility outgrows its zone
or pilots cannot identify the boundary on final approach. The far face
and remote ground on the same inhabited planet fall under planetary control.
Only a world marked uninhabited is exempt by default.

[Tests](../tests/jurisdiction.mjs) cover 3,200 combinations of stages,
authority, grant and recovery. Six controlled setups start one step
above the ground in the linked lander. They check both local arrivals,
both cross-field diversions, remote ground and a gentle splashdown.
After the collision and rescue checks the splashdown is a recovery,
even though the contact flag indicates a soft landing. Reloading a
parked ship cannot issue another citation. At this checkpoint the inhabited world used
these rules in flight. The uninhabited case was a rules test. The later
[landing checks](freeze-results.md#surface-permission-and-recovery)
include playable flights on Wisp.

The [radio flights](../tests/tower.mjs) cover an unanswered hail, a reply
without a request, a diversion, a manual release, a reversal, an abort,
existing warrants and cold saves. They exercise the 16 m final and an
assisted handover two ticks before touchdown. Ordinary requests take 90
live ticks. A shorter wait avoids a penalty during a physically safe guided
final. A restored v31 approach can acknowledge the call before the first
live tick and retains its previous clearance. [Record checks](../tests/tower-save.mjs)
reject stale addresses and impossible receipts, verify a new payment at
65,535 citations and preserve station history. The charge is waived
when the pilot has no unreserved funds.

For the ground below the ship, project the radial vector onto the sphere
of radius 10,000 m. At 2,000 m above Cape's centre the pilot is still in
Cape airspace. At 100 m over the same latitude, surface X of 1,740 m is
inside, 1,240 m outside. The exact 256 m edge belongs to the field.
[Offline controls](../tests/tower-browser.mjs) use a keyboard and simulated
touch at 320 × 568 and 390 × 844 in both orientations. A press started
before the pilot switches from Coast to Cape and back cannot confirm a
release on the new approach.

### Far hemisphere

[Six manual flights](../tests/freeflight.mjs) retain the near beacon while
steering to negative Z at the same XY and at offsets −54 and −512 m.
At 60 m and after contact, reload from a new instance. Earlier builds
painted and raised the apron twice. All four false pads now yield a water
rescue, as does the western Coast control. Only the western Cape control
is dry, with one planetary citation for a pilot carrying local clearance.
The old build failed the new light check. The new build produced at most
four matching pixels in each far crop, compared with 2,555 and 3,856
in the real Coast and Cape finals at 20 m. Twelve near-side checkpoints
rendered identically before and after the change.

With v31 in `build/v31`, run
`V31_DIST=build/v31 node tests/freeflight.mjs` to recreate the old
landings in the previous Wasm. All five parked ships, including the four
now over water, resumed in the new build and lifted off under manual
control without a retrospective citation.

With the same saves, 12 warmups and 96 interleaved Wasm draws per build,
p95 draw times in ms changed from 18.76 to 19.41 at Coast and 16.47 to
19.91 at Cape. On the far side the two low passes went from 18.42 to
8.51 and 20.24 to 10.21. The remote dry landing went from 20.19 to
20.23. Other test jobs were running. Chrome 159 offline file imports
verified all three coordinates within 20 m while the ship was moving.
At the dry landing, 90 callback intervals per layout gave p95 33.4 ms
both at 1280 × 720 and emulated 568 × 320. These are local samples,
not a measure of presented frames or performance on physical phones.

## WATT source checks

`npm run lint:source` invokes strict source-only style checks before
composition. The release compiler stays pinned. `npm run test:source`
exercises the real CLI, including a different name at the same
count, a new rule on an old name, an anonymous export, a truncated
report, an unsupported compiler, a line shift and removal of a resolved
entry. A compiler probe first verifies both required diagnostics. A separate
check rejects a function documented only by TODO, @todo, FIXME or @fixme.
A task may accompany a description of the current behavior.

The 110-module baseline for this feature started at 907 missing
contracts and 106 inline test findings. The first two passes retired
230 findings. At 73fe4a5, 20 modules are clean and 683 documentation
and 100 inline test findings remain. A diagnostic may overlap a
different rule on the same function. The [course](../tests/course.mjs),
[flotilla](../tests/flotilla.mjs) and [orbital](../tests/orbits.mjs)
suites exercise stateful exports through real transitions. Keep their
remaining inline findings visible for review. Adding the isolated traffic
module brought the count to 111 modules, 21 clean, with no new findings.
Documenting seven record functions at eec90f0 left 22 clean modules,
676 documentation findings and 100 inline test findings. At bb76800,
the three Base Ops modules were also clean. That left 25 clean modules,
658 documentation findings and 100 inline test findings. The corridor
radio and surface district modules added no findings. Documenting
the lander removed 15 more. The five surface radio and citation modules
were clean on arrival. After documenting water and relief, 35 of the 120
v32 modules were clean. The standalone radio path adds one more clean
module. Both defense modules also pass, giving 38 clean modules out of
123. The remaining counts are 641 missing contracts and 100 missing
inline tests.

After sharing the [test transport](../tests/game-io.mjs), all 19 course
and landing saves and the individual hit bitmaps from course, berth,
braking, landing and orbits matched byte for byte. A second instance
rejected a short and a corrupted import without changing either flight.

## Sites v28

On 2026-12-22 a clean archive of a81fe07 passed npm test. Packaging
against v27 produced 17 files, identical to the release candidate.
Both [sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/) served
`57208cf5afb5b611` publicly. The worker, sitemap and other static files
matched byte for byte. The host adds a challenge script to HTML. Its
network request can fail offline without affecting the game.

Chrome 159 verified the active chain from `host.a81e0400e3feff73.js`
to `game.36edf9752a4c86e8.wasm`, save restoration, sharing and a cold
offline launch on each domain. One early offline check still had the
old cache. Waiting for worker installation and closing both origins'
game tabs brought the prior cargo profiles to v28 with matching offline
files. A separate public touch run reached Nacre at 44,045 and Home
at 300,210. Keyboard reached Nacre at 44,045 on the original address.

## F05a Orbital predictions

The [ephemeris](../src/ephemeris.watt) uses the polar plane of the
lander, a 10 km sphere and the same gravitational parameter of
150,000,000 m³/s². Both slots and the rock use a single unsigned
60 Hz epoch. Reduce it modulo the orbital period before conversion to
floating point. This preserves one-tick resolution beyond 2⁵³ ticks.
The provisional periods give exact repeatable phases. Revisit the
slots if the player needs an inclined orbit or another parent.

| Candidate | Period in ticks | Radius in m | First shadow tick | First sunlit tick |
| --- | ---: | ---: | ---: | ---: |
| Inner berth | 48,000 | 13,447.364 | 32,654 | 43,636 |
| Outer berth | 60,000 | 15,604.284 | 27,646 | 37,717 |
| Rock | 72,000 | 17,621.032 | 70,808 | 7,627 |

The rock starts in shadow. The [reference test](../tests/ephemeris.mjs)
calculates each circular radius independently, compares both velocity
components, and tests ray clearance to the sun on every tick of one
revolution per body. Maximum disagreement was below 3×10⁻¹¹ m and
3×10⁻¹³ m/s. Native and WATTLE modules were byte-identical.
Both rejected an extra uncovered line and a zero velocity multiplier. The test reopens the eight-byte
epoch in a new instance, including the maximum unsigned 64-bit value.
The game now imports this code. The campaign uses a shorter clock,
bounded by its existing 32-bit job records. The separate flight checks
below use actual pilot saves.

### Comparing six transfer arcs

The [planner](../src/transfer.watt) starts on a 40,464-tick circular
orbit at 12,000.211 m, one eighth of a turn west of the pole at tick zero.
For an opposite-side arrival, both paths have semilatus rectum
p = 2 r₀ r₁ / (r₀ + r₁) and specific angular momentum h = √(μp).
The powered arc adds an inward impulse of 0.08 μ/h at both ends.
The first reduces transit time. The second cancels outward motion.
The [test](../tests/transfer.mjs) independently integrates r²/h over
half a turn to check each quoted duration. It then applies the quoted
impulses and integrates the trajectory at 60 Hz with velocity Verlet.

| Track at tick zero | Coast arrival tick | Powered arrival tick | Coast Δv m/s | Powered Δv m/s |
| --- | ---: | ---: | ---: | ---: |
| Inner | 44,045 | 30,936 | 6.184 | 18.467 |
| Outer | 61,112 | 53,925 | 13.700 | 21.699 |
| Rock | 97,979 | 91,986 | 19.362 | 25.382 |

Across four epochs, all 48 arrivals cleared the atmosphere, passed
within 1.6 m of the target and matched velocity within 0.02 m/s.
The two charges rounded up by less than 2 mm/s in total. Starting
at tick 10,906 misses the inner powered departure by one tick. The
next powered departure is 257,732 ticks away, so the coast arrives
first. Compare actual arrivals before labelling an option faster.
Both modules read the same initial phase in eighths of a turn. A separate
angle calculation checks the last valid departure for each arc before
the unsigned 64-bit limit. The following tick has no valid future arrival.
No campaign fuel or player input was involved. Recompute durations
and check launch windows when changing gravity, periods or inclinations.

The WATT arc sampler solves Kepler's equation from the injection state
and elapsed ticks. This gives random access to position and velocity
without replaying every tick. Use the exact initial state at age zero
because the trigonometric series rounds one unit below one at the peak.
Against the independent integrator, 31,032 samples including midflight
cold starts disagreed by at most 0.413 mm and 0.00286 mm/s. WATTLE
and native bytes matched. These are isolated trajectories.

### Campaign flights and orbital radio

Build `57208cf5afb5b611` from a81fe07 includes the same 332,423-byte
game from the native compiler and WATTLE. SHA-256
`36edf9752a4c86e83f47667ddb0b2994b57a55a92d8397523fe4a29bd92784f2`.
The release retains the four changed dependencies of v27. The existing
v3 Cutter checkpoint opens this chart without a new career.

| Destination | Coast arrival / return tick | Powered arrival / return tick | Fuel per leg, coast / powered |
| --- | ---: | ---: | ---: |
| Nacre | 44,045 / 300,210 | 30,936 / 53,528 | 63 / 186 |
| Vesper | 61,112 / 181,326 | 53,925 / 186,173 | 138 / 218 |
| Thorn | 97,979 / 183,816 | 91,986 / 187,184 | 195 / 255 |

[Campaign tests](../tests/orbits.mjs) cover both directions with identical
outbound and return route choices per row. The clock stops at a decision.
The Nacre coast leaves at 21,956 and stops at shadow ingress on 32,143.
It costs 32 to inject and 31 to match, reversed coming home. The 125-unit
tank cannot plot that round trip. A tank with 126 can. Equal spans at
normal and accelerated time gave identical saves. Reopening on the other
side of a burn retained the debit. Forged epochs, duplicate flight modes
and permits for the rock failed without replacing the active save.
For the 900 kg Rook the independent two-body calculation gives 29 and
28 fuel units. One combined rounding would give 56 instead of 57.
A tank of 113 cannot leave. Starting at 114, both legs finish with zero
fuel remaining at Home. Each receipt loaded over a live 1,000 kg Cutter.
The [independent timing sweep](../tests/transfer.mjs) covers 2,548 relative
phase classes. Maximum residuals were 1.340 m and 0.01209 m/s.

[Chrome 159](../tests/orbits-browser.mjs) played offline, passed a window,
resumed in flight, stopped at the shadow and docked at Nacre and Home.
Sixteen touch layouts cover sites, plot, shadow and hail in both orientations
with 320 and 390 px short sides. Repeated taps across repaints could
previously turn an override prompt into payment. Fixed slots separate
these actions. Pointer, keyboard and touch now preserve the decision.
The pilot can leave without answering, request a berth or explicitly
accept a recorded violation. A paid violation leaves the original Coast
warrant intact. The call here is a text exchange. AT02 and AT03 cover
other flight modes. The two platforms are fixed facilities.

### Gravity experiment

The separate [gravity integrator](../src/gravity.watt) sums sources in
an inertial frame at both ends of a 60 Hz step. Its 892 bytes match
under WATT and WATTLE. The [oracle](../tests/gravity.mjs) uses RK4 and
compares six unpowered passes plus controls with the moon's field
disabled. Each pair starts at the same energy. At 30 m/s initial radial
speed, passing behind the moving moon changed final speed relative to
the parent by +4.14830 m/s and passing ahead by −3.05409 m/s. Clearances
were 214.262 and 156.035 m. The 40 and 60 m/s passes preserved the sign.
Position agreed to within 1 mm and velocity within 0.00001 m/s.
Reloading the test state at closest approach with 256-tick batches
reproduced the final state exactly. Campaign transfer, preview, collision
and save integration are pending. The playable chart still assumes one
primary body.

## Returning to flight from Mayday

The local candidate `f6a15a8` uses build `309b9c14f64feb8b`. The WATT
game and both Sound recordings match the frozen `f039be4` package.
Only the touch module and the three files naming changed assets differ.
With v46 as predecessor, the 16-file manifest has SHA-256
`39e3d09f32e04eef12887b5a475a9c915cd6e3a9ceeef2b91a2c9a3bf638223c`.

Run `node tests/mayday.mjs --fixtures`, serve the game and run
`node tests/radio-exit-browser.mjs`. Seed one flight in a new browser
profile. Check the bytes before Continue and use normal persistence on
the next reload. The first flight is a real launch with five cells.
Mist reaches the ship before End Call. The two Jade fixtures come from
completed tows with an empty tank.

| First action | Chrome 159 offline control on `f039be4` | Corrected result |
| --- | --- | --- |
| Return to Flight at 320×568 | A second press at (48,480) after 166.8 ms started autopilot. A third stopped it with 9,988 fuel remaining. | Manual throughout, 10,000 fuel |
| Send Mayday at 390×844 | Map interrupted the call display | Call pending in flight |
| End Call or Close Report | Time reached 2× and a third tap restored 1× | Both stayed at 1× |
| Take Fuel at 320 or 390 wide | Map opened | One transfer, still in flight |
| Take Fuel at 568 or 844 wide | Log opened | One transfer, still in flight |

The test captured the state before the third tap as well as after it.
All eight controls reproduced the unwanted action. All eight corrected
runs accepted a later tap at the same spot after 450 ms of quiet. The
four refills moved 1,500 units from depot to tank exactly once, with
no second offer after offline reload. The 350 ms and 16 CSS pixel
limits use the existing freight rule. Next Ship stays in the panel.
The same build passed four freight departures, eight service acceptance
checks and keyboard and touch refuelling at both ports.

## Mayday radio experiment

[Radio path](../src/radiopath.watt) tests one body at a time against the
line between two antennas. The caller supplies simultaneous coordinates,
checks all intervening bodies and passes the weaker radio range for each
leg. The [independent comparison](../tests/radiopath.mjs) solves a quadratic
for sphere crossings. It agrees in both directions for 1,024 cases.
A surface contact is valid unless the signal crosses the interior.
An initial projection divided by the squared segment length and failed
direction reversal for 1,964 of 16,129 deliberately tangent pairs.
Clamp to the endpoints first. For an interior closest point, compare
the squared cross product with squared radius times squared length.
A one-nanometre allowance at the limb is for this local experiment
within 150 km of the body centre. Revisit the bound for larger systems.
The independent tangent construction puts both endpoints on
`3x + 4y = 50000`. Both directions, plus and minus one micrometre and
relay selection now pass for all those pairs and a smaller reproduction.
An inclined case exercises all three vector components.

All 27 combinations of three link statuses prefer a clear direct path,
otherwise require both legs via the relay.

In a test with endpoints 40 m apart, a 10 m sphere blocks direct
contact. At 14 m above the centre the repeater clears both horizons
for nine ticks at 1 m per tick. The first blocked tick remains in range.
Cold restart during contact reproduces acquisition and loss. This test
does not exercise the cockpit or deliver a rescue service.

## Critical rules and measurement boundaries

WATT measured controller 4/4, flight 17/17, samples 18/18, ephemeris 45/45, transfer 123/123, gravity 68/68, traffic 48/48, jurisdiction 23/23, radiopath 35/35, impact 159/159, salvo 4/4, flyby 39/39 and intercept 28/28. Each
declares a 100% minimum. The independent controller and flight suites
meet the same minimum. Copies with isolated site fixtures reached 86/86
for strata, 138/138 for strata with icepath, 83/83 for footprint and
116/116 for descent, including the fixture functions. The raw strata,
footprint and descent modules reached 22/86, 71/78 and 3/107.
Keep the four fixture thresholds on the tested copies. The isolated
journal dates reached 5/5 and the pass-rate and chart interpolation
rules reached 6/6. The test extracts the actual declarations with their
types and inline cases. Reversed construction and save years fail type
checking. An incorrect pre-build result fails even with all five lines hit.
Both native and WATTLE rejected one extra unexecuted statement in each
of the nineteen units. Passing a lane as a ship identity fails type checking. Exchanging a weapon and a shield also fails at compile time.
They also rejected a sample used as a blend weight and a hull used as an approach with TYPE_MISMATCH. The same check keeps the actual district distinct from a grant and a body radius distinct from a radio range.
Three mutations kept samples at 18/18 but failed named assertions. For an
independent reference, 32-bit multiplication and shifts give high bytes
104 for key 1, 71 for key 307, 54 for −1, 0 for 0 and 41 for 306.
Scale by the f32 constant 0.003921569. Interpolating the latter two
adjacent pairs (−1, 0) and (306, 307) at 0.75 then blending at 0.5
gives 0.1509803980588913 at (−0.25, 0.5). These checks catch a zero
multiplier, a changed row stride and truncation in place of floor.
`npm test` runs the positive and negative controls. Check results in
[coverage-thresholds](../tests/coverage-thresholds.mjs).

The [shared statement scanner](../scripts/statements.mjs) has a
[hand-labelled comparison](../tests/statements.mjs). Both diagnostics
produced byte-identical coverage reports and instrumented game and
ledger Wasm before and after the extraction at 25fb214.

The current scanner counts lines beginning folded statements and bare
stack instructions in function and structured control bodies. A line with
several instructions counts once if any runs. Operands, declarations
and inline tests are excluded. Both diagnostics omit the browser host.
Neither measures every branch. Reports before a10e20a counted only folded
statements. The older totals below use that definition.

- `npm run coverage` reached 4,916/4,919 selected statement lines across
  39 files in build `8b2edc9096e5594d`. It inserts hit bytes in a separate
  five-unit build. Three units previously exhausted the WATT 6604aca compiler fuel
  while extracting embedded tests. See `build/lines/coverage.json` and the table below.
- `npm run coverage:full` used seven separate build units and exported
  bitmaps to include graphics and audio without changing camera memory.
  Six units exhausted the pinned compiler budget during test extraction.
  Across 114 files, 71 programs reached 15,074/15,078 selected statement
  lines. The defense rules reached 55/55 and the renderer 74/74. See `build/full-lines/coverage.json`. The earlier underground
  check moved from 13,124/13,340 to 13,336/13,340. New tests
  exercised 212 of those missing lines. Consolidating the duplicate voyage check removed a covered line.
  The bounded site check added one.
- Prior build `c5c085e28991a057` measured 4,332/4,424 in 32 files and
  12,572/12,891 in 86 files.

The four earlier gaps closed in the station-contact branch at `8fdd3dc`.
The small diagnostic reached 4,982/4,982 selected statements. The larger one
reached 15,580/15,580 in 121 files across 73 programs. This measures the
selected statements in that revision. Branch coverage and WATT source-line
thresholds are separate checks. New game modules must pass the same gates.

[Ledger-only probes](../tests/recovery.mjs) exercise real production
functions without exporting extra controls in the public Wasm. They check
empty, mixed and exhausted deck histories, all five valid relay ranks,
the sixth rank and the unsigned maximum. One metre per second of remaining
delta-v must reject launch at both sites, report the unsafe route and
zero the 128-byte excursion without changing either neighbour. A normal
800 m/s launch must still succeed. Both diagnostics now use the same
[gate](../scripts/check-lines.mjs) with no exceptions. A missing line,
an inconsistent count and an empty report each fail a negative control.

Historical results for individual files follow.

| File | Hit / eligible | Successful and rejected cases |
| --- | --- | --- |
| sim | 340/340 | sim, steering and replay compare burn and coast, braking and zero thrust, capture and overshoot, delivery and duplicate processing. Incorrect event histories are rejected. |
| frontier | 99/99 | charter and recovery check repeated settlement, fare holds, and spending above free credit. |
| manifest | 97/97 | veil and relay compare valid v2–v6 imports with truncation, impossible dates, altered measurements and unknown bytes, including recomputed checksums. |
| convoy | 119/119 | convoy checks exact route boundaries, pending cargo, settlement, duplicate dispatch and insufficient stock. |
| voyage | 151/151 | recovery and campaign compare paid lab and gate travel with retry, expiry and inconsistent balances. |
| quarry | 182/182 | quarry and sight check accessible deposits, forbidden extraction, power limits and revisited stock. |
| calendar | 186/186 | calendar and charter compare jumps with annual steps, timely with late contracts and supply with shutdown. |
| legacy | 86/86 | charter checks one-time reactivation, early and late replacement and revenue. Migration rejects malformed pins. |
| refit | 153/153 | refit checks three fairings, declined purchases, service, sale and illegal degradation. |
| shipyard | 192/192 | Fit, payment, raid, pursuit, retreat, guarded approach, free repair and lockdown. |
| dispatch | 56/56 | Alert, capture, missed patrol, surrender, return, bad clock and wrong jurisdiction. |
| intercept | 18/18 | Both lanes, warning thresholds, 3D burns and expiry. |
| customs | 45/45 | Confirmation, decline, missing shipment, enlistment, warrant, payment and return. |
| register | 110/110 | Both founders, remote refusal, trade and recovery, transfer dates and job limits. Check both distant ports. |
| fitters | 59/59 | Teach, install, supply, service and run out. Reject invalid production and stock. |
| duel | 193/193 | Linked encounter, guidance, heat, damage, drifting mine, short-range signal and staged restore. The standalone duel test is outside this count. |
| records | 72/72 | recovery verifies freight, tow, retry and unchanged history. Check rollover and restart dates. |
| foundry | 242/242 | foundry checks competing orders, team reservations, one assembly per batch, power refusal and a paid reading. Repeated panel draws preserve the ledger. |
| passage | 150/150 | Signed and unclaimed offers, blocked refits and rail payments. |
| flotilla | 223/223 | Tow and dome, two clocks, refusal and surviving debts. |
| tides | 170/170 | Two valid shifts, a forged third shift and a closed season. |
| guild | 180/180 | Suit fit, declined contracts, disputed title and crew agreement. |
| watch | 223/223 | Interrupted exposure, independent reports and a single payment. |
| ascent | 37/37 | Lift off at both sites, abort in flight, reject dry and crashed craft, resume on the same tick. |
| descent | 71/71 | Orbit, change target, refuse the far side, replay pilot thrust and compare soft and hard contact. |
| footprint | 69/69 | Both pickers, all 4,096 pad and corridor pairs, exclusions and slope limits. |
| siteworks | 219/219 | Draft, undo, charge once, build in order, refund only unfinished pieces and reject forged reservations across both sites. |
| pilot | 46/46 | Both manual ascents, bound orbit and touch thrust. Check the polar fallback. |
| clearance | 79/79 | Water, mast, basalt, structures, retarget refusal and dry reserve. |
| lander | 305/307 | Import a berth, pause, retarget, return, visit the second site test a silent launch and reject malformed trajectories. |
| trail | 222/222 | Direct drive, map taps and arrows, crew round trip, manual override, real ship coordinates, impossible route rejection and a single payment. |
| base | 106/106 | Public contract, refusal, founder and date checks, shared reservations, actual and predicted pulses, field trial and resupply. |
| strata | 70/70 | Ordered excavation, access rules, two decks and ore accounting. |
| icepath | 45/45 | Connected rock, surface entry, upper and lower boundaries, wrong store, paid excavation and reinforcement. |
| icewalk | 77/77 | Park, enter, move, block, drill, install, cancel, launch, collect, reload and prevent repeat payment. |
| echo | 50/51 | Deck power, hidden rooms, history, repeated receipt and forged maps. |
| traces | 14/14 | Independent spectra, repeated passes, rescue, both sites and fabricated observations. |
| storm | 36/36 | Expose two detectors on one flight, recover exact costs, refuse insufficient ore and reject duplicate payouts. |
| underground | 124/124 | Pointer, keyboard, stale orders, gear and underground research. |

Other rules have functional controls. Test pairs include operational and
rejected states in beacon (tow, claims, overdue confirmation), habitat
(heat and water), crew (delegation limits), survey (missing baseline),
bulletin (license withdrawal), relic (power and repair), drift (packet
budget and duplicate delivery), garden (sealed routes), boundary (abort
reserve), signals (spending limits) and archive (insufficient capacity).

## G01 · Connected adventure

This comparison covered the six files from revision `164cf93`, release
`ef780415d28bb45f`. Later releases have different assets and binaries.
For wider goals, see [G02](../PLAN.md#completion-goals) and the
[round checks](round-checks.md). Use `npm test` for the module cases
and the browser commands in [README](../README.md) for cross-system checks.
The [study procedures](studies.md) cover the work requiring outside observers,
new participants or reference hardware.

| Check | Exercise | Evidence |
| --- | --- | --- |
| First delivery and independent career | replay, campaign, recovery, expedition | The five cells are consumed once. Both founders can end the mystery or follow it. Independent work stays available. |
| Home district | charter, convoy, foundry, rover, refit | Leave stock in transit, observe a shortage, make a replacement and revisit the district after 110 years. Service diverges with resupply. |
| Distant ports | veil, contact, survey, crew, habitat, beacon, relic, bulletin | Take reports through interrupted jumps and restore the issued editions, loan receipt and Tern repair in a new instance. |
| Long returns | sight, relay, drift, return-browser | Different first observations and later permissions survive. Wisp intercept windows have different physical costs. |
| Far Side | archive, boundary, signals, garden, far-browser | Reject an oversized channel, wait for the receipt, spend it on a survey and fly to Lume. Compare the two nursery routes. |
| Same career across expansions | veil, reach-browser | With both founders, combine five records, deliver freight, visit Tern and Pell, sample or core the vent, restart the mill, travel to Lume and return. The lending rate stays 32 or 20, the vent supplies 20 or 8, the archive holds 60 MB and the trader balance is 70. |
| Save transfer | upgrade, expedition, reach-browser | Original v2 cargo and event prefix restored. Separate offline profiles transfer the Echo journey and a five-record v6 flight. |
| Rendering | photo, models, far-browser, display | No clock movement while the camera pans. Recenter restores the image. Chrome exports the field of view without controls. |
| Reproducibility | replay --browser --firefox, link, public | Both V8 and SpiderMonkey reproduce both pinned digests after 120,000 ticks. Anonymous Chrome checks the Wasm, JavaScript and art before an offline start. |

The tests use separate careers for mutually exclusive choices. No single
save can preserve every ending, a lost and a retained key, a tow and a
sealed dome, or both a disputed and a settled deed. Reproduce the alternatives
from a common starting point. The game uses local authored histories with
seeded variation. Keep speculative physics as experiments, conflict as
voluntary negotiation, and the original first flight accessible separately.
The external review of the pulse (081) and reference hardware (095) stays open.
The [coastal flight](surface.md) demonstrates construction, cancellation,
retrieving a crystal from the rover and revisiting the same two sites
after crossing the Veil. Staffing the new facilities and operating them while away remain open.


## Neighbouring outposts 946b8054d52b87c4

Local revision `83207ec`. Run `node tests/camp.mjs --fixtures` and
`node tests/camp-view.mjs` after the landing and waypoint fixtures.
The native and WATTLE builds matched for six units and the linked
400,741-byte game. The guest ran 418 embedded tests. SHA-256
`1a65efcf489e1406adaae230eb0a4db92bbeeedb634722070f07ee38ab2eca40`.

The two D4 centres are 28.78 m apart. The neighbouring corridor fits
12.78 m from the opposite centre. A lab 3.22 m away fails in preview,
on placement and when paying for a previously accepted draft. The
draft retains all 12 ore. Opposing corridors cannot occupy the same gap.
Both build orders work. Building the lab before surveying the second
location preserves the slot on a later touchdown at the occupied plot.

The model tests the projected squares on both tangent frames, with
half-widths of 8 m for rooms and landing plots and 2.6 m for corridor
hubs. It allows 2 cm for rounding. This is a placement rule. Manual
touchdown remains possible. An old paid room over a reserved pad stays
in the editor and save but is omitted from the approach view. On the
same legacy return at tick 22158, removing that lab from a disposable
drawing copy changed 142,957 of 143,360 pixels in `562a4e3` and zero
in this revision. Both loaded and exported identical save bytes.

Chrome offline checks with `node tests/waypoint-browser.mjs --build-pad`
passed ten builds across five sizes. The `--camps --fly` run restored
10,572 bytes and landed at A on desktop and B on a landscape phone,
12.68 and 11.63 mm from the marks. At this revision, late survey
rejection still permits flying inside a previously built lab. A paid
legacy lab can also block a new D4 even when omitted from the view.

## Outpost clearance 8c78d2d779653f19

Revision `4753497` gives a logged D4 priority over a conflicting legacy
room. A rebuilt legacy order retains all three paid pieces at B. Building
A's pad debits 6 to 4 ore. The reservation protects the pad even before
it is built. Only completed, visible structures participate in the roof
test. A draft cannot block flight.

The forecast and live flight project the endpoints of the same 60 Hz
step into the site's tangent plane. The landing gear sweeps a box
against each completed non-pad plot. The conservative roofs are 0.8 m
for corridor hubs and 5.9 m for rooms. These bounds approximate the
mesh. At the old one-pixel-west landing the forecast now withholds
Auto Land. In `tests/camp.mjs`, temporarily hiding completed rooms
recreates a previously allowed approach. Restore them before saving
at 10 m. Both guided and manual continuations from that save trigger
rescue above 5 m. The parked legacy control keeps its second slot free.

Native and WATTLE matched all six units and the 401,064-byte module,
SHA-256 `8c2f1e88df94b7720a06d58ba8ba15137cf2dbc191ea6db4e64b9e0e86c7ee12`.
The guest passed 418 embedded tests and both camp scripts. The native
landing, waypoint with rim cases, clearance, tower and free-flight checks
passed. Chrome offline `--camps --fly` restored 10,572 bytes and repeated
both contact ticks and errors from the previous comparison. The earlier
82-program result of 17,702/17,702 selected statement lines belongs to
`83207ec`.

## Survey outcrops 9d5b080fa30ea1ca

Development revisions `acfa236` and `6968709`. Reproduce the two
landings with `node tests/landing.mjs --fixtures`, `node tests/waypoint.mjs
--fixtures --rim`, `node tests/camp.mjs --fixtures` and
`node tests/camp-view.mjs --bench`. Run the offline browser with
`node tests/waypoint-browser.mjs --build-pad` and then
`node tests/waypoint-browser.mjs --camps --fly`.

The initial proposal of copying a regional template made both grids
identical. A seed per workshop would move rocks between overlapping
grids. The implemented alternative uses the same 10 km sphere and
signed positions as the lander. The independent enumeration checks 162
corner heights in decimetres and four lattice formations. The two
shared formations lie at the surface projections of (1997, −36, −9792)
and (1997, 28, −9792) metres. On the first site they belong to plots
10 and 42. On the second they occupy 12 and 44. Cell boundaries include
−8 m and exclude +8 m. A test with an inclusive upper edge failed even
with 8/8 lines covered on the CLI and WATTLE. Both rejected an unused
ninth line. All 30 CLI coverage controls passed.

![First workshop after a cold return](grade-a.png)
![Second workshop with two shared outcrops](grade-b.png)

The two workshop images are from the `acfa236` offline build. Both
sites passed construction and reload in four phone layouts and desktop.
Two earlier 10,572-byte v9 saves reproduced the old workshop and port
images and packed bytes exactly. The new reader verifies edition 2
heights and rock flags against the candidate coordinates before adoption.
Edition zero retains the legacy template. Older readers cannot open
edition 2 records. Keep an earlier export.

In the approach probe, removing the second copy of either shared rock
changed zero pixels. Removing all rocks changed 4,185 to 4,206 of the
143,360 measured pixels at 30 m. The four controlled vertical descents
hit basalt after a cold restore and all four 12 m offsets missed. These
are injected approach states after a real flight. They do not establish
free navigation to arbitrary world coordinates. The collision envelope
uses the original 5 m half-width and 3.9 m top. Pads retain a 10 m
setback. These bounds approximate the triangles.
The editor still interpolates between sample heights, and the flight
ground and workshop do not yet share every relief sample or shadow.

The clean `4753497` archive passed npm test and packaged 17 files
against v34. Its separate full meter reported 17,722 of 17,723 selected
lines. The missing branch continued a successful neighbour search.
Adding an eastward corridor beyond the neighbour exercised that path
in `acfa236`, which passed 17,788/17,788 across 140 files and 82 tests.
The later `6968709` guest matched all six native units and the linked
402,509-byte game, SHA-256
`e75603a038f3a6987b49e4fdd3bebb0f2db24692eb77ef8629a28c7d4282fe0b`.
All 418 guest unit tests and the two camp programs passed. Offline
returns at 844 × 390 and 1280 × 720 took 22,145 and 22,158 ticks,
11.63 and 12.68 mm from the marks respectively.

## Return to a built pad 9607925d0ec019a2

The round 200 design review closed planning. This local comparison
covers one return flight increment. The public v34 build and the staged
v35 candidate remain separate.

### Comparison inputs

The reviewed Git SHA-256 commit
`8781a575a46bfaed243ff2ad95beef6c44f2628560e7d7d24fbd35e4b2fce7d5`
resolves locally. Seven commits separate it from the start of this check.
Four changed the game. They reserved neighbouring plots, checked roof
contacts, generated survey grades and added shared rocks on approach.
Three recorded results. The fixed gameplay control is
`6968709c16e27d0ff3d435e6a40879179e65ae1f7d1a0a3094b1c0d5e8483442`,
build `9d5b080fa30ea1ca`, documented above. The camera trial is
`f58a864f9949ed3dc212a533a313aa7513a9a9d39c6307bfbd9cce511ed051a1`,
build `3a5ca49b92ed0100`. The readout candidate is
`5fe42d36e105c81c6f9d0288c7730f11b2164346e8719310a3fde47e1975a78f`.
NixOS 26.11 x86-64, Node 24.24.0, WATT 6604aca executable SHA-256
`2d94552ef5f83eebd8cae24d2c388d6c06d70d8ba093fcc5521174ae6739d477`.
The six native and WATTLE units and linked game matched. Guest tests
passed 418 cases and both linked camp tests. The 402,813-byte Wasm hash is
`eae0fced602ebdc45198b4b955a7bd1fb6b00cf3dbbd89d30de765ad594f92b7`.

After the landing fixtures, run from the project root with the usual
browser environment and local server for the last four commands.

```sh
node tests/waypoint.mjs --fixtures --rim
node tests/camp.mjs --fixtures
node tests/camp-view.mjs --fixtures --flare
node tests/waypoint-browser.mjs --build-pad
node tests/waypoint-browser.mjs --camps --fly
node tests/waypoint-browser.mjs --camps --fly --short-return
node tests/waypoint-browser.mjs --readout
```

The same 10,572-byte camp-port.sav SHA-256
`f33d68dc74d464c52460fc6a9ad51c8f2dfc367ecf1400bab9ba61b0f932cd2d`
starts each return. Keep both finished sites in memory. Compare B's
two completed parts to just the pad, then the pad to zero. A has one
part. Counting the neighbour as the target concealed the failure.
The control lost A for 149 ticks and its minimum was zero in the new
test. The camera now looks down near an anchor, blending out with
squared distance from 16 to 32 m. It stays independent of work status.

| Destination | Contact tick | Error | Pad pixels at 200 / 30 / 7 / 0 m | Minimum in central 160 rows |
| --- | ---: | ---: | --- | ---: |
| A | 22158 | 12.68 mm | 323 / 12202 / 39823 / 76821 | 9008 |
| B | 22145 | 11.63 mm | 323 / 12193 / 39790 / 76811 | 8952 |

The four samples count changed pixels in rows 64–287. The minima
cover every tick from the first sample at or below 30 m to contact
(275 frames per site). B's attached corridor contributed at least
2,887 pixels separately. Independent checks of the camera build
matched the control's 14 flight values and packed saves every tick
from 200 m. The whole H can leave the frame. Keep the text identifier.

### Construction and access

The work line reports completed parts out of paid parts. The parked
name uses the actual arrival site. A separate departure before work
starts returns to Survey B with 120 ticks left and zero of two built.
Tick 119 and a cold restore preserve that state. Tick 120 changes it
to Pad B with one of two built. The second payment is never repeated.
An unpaid draft adds no completed part. The shorter phone run needs
its own profile so the following flight starts at port.

Chrome 159.0.8154.112 ran offline construction and editor reload on
both sites at four phone sizes and 1280 × 720. The 568 × 320 return
to A matched the desktop contact tick. The monochrome check covers
18 cold starts at 320 × 568, 844 × 390 and keyboard-only 640 × 360.
It selects audio off and ambient motion off, emulates reduced motion
and achromatopsia and checks the accessibility tree for the site,
work and an action. Captures are taken after resuming, so the altitude
can differ from the saved 200, 30 and 7 m thresholds.

![Final approach to B with its attached corridor](return-flare.png)
![The same location with no completed pad](return-unfinished.png)

The control and candidate produced identical replay reports with
`node tests/replay.mjs --browser --firefox` in Node, Chrome and
Firefox 157.0. The orbit-transfer-01 fixture used seed 1 and six version
fields of 2. At 120000 ticks, the uninterrupted and save/reload
30000, warp 60000–90000 traces consumed all five cells once. World
and event hashes matched the fixture separately. Wasmtime is unavailable
here. The specific Wasmtime comparison remains open.

The module allocates 9,764,864 bytes. Gzip level 9 on each of the
eight cached resources and worker totals 1,258,073 bytes locally.
These values exclude browser process memory and hosting changes.
No physical phone, screen reader, Pi 4 presentation runs or unaided
4/5 recognition trial were measured. Keep the two 20-player delivery
arms separate. Release readiness and G02 remain open.

### Short phone and diversion checks 8855f26505b954ab

The readout candidate covered 17,857/17,857 selected statement lines
across 140 files in the clean 82-program run. The same 402,813-byte
game shipped in the local test package from
`9639038207f6baaef57607ff32a33509c69ce108deecf25dea317828e58a21eb`.
Only the landing CSS changed in the game. The 320 × 568 view had left
OFF alone on the next line. Balanced wrapping keeps LIFT OFF together.
The 18 monochrome starts passed again. All six parked phone cases
also checked the same text in View, including the unfinished order.
`node tests/tower-browser.mjs --defence` passed the keyboard and
four phone layouts with interception, radio and warning messages.

![Unfinished order in View on a short phone](return-phone.png)

In a separate rendering control, setting B's completed prefix to one
for just tick 22018 reduced its minimum corridor count to zero and
failed the corridor assertion while the pad minimum stayed at 8,952.
A manual diversion probe replaces the last 20 cm of position and
velocity with a vertical approach to the neighbour at 0.6 m/s.
In both directions, desktop and touch recovered the correct site after
reload and opened its own workshop. Pin M remained 29. Both workshop
records stayed identical. This is a synthetic contact test.

Node user CPU p95 for the completed B layout in the same control script
was 13.182, 16.766 and 22.341 ms at 200, 30 and 0 m on the control,
then 11.367, 13.110 and 21.137 ms on the candidate. Each height had
20 warmup pairs and 120 measured pairs with alternating render order.
The machine was shared. These figures do not establish a speedup.

Packaged with the v34 predecessor, 17 files matched an isolated
repack using the clean native build. The active offline set and worker
totalled 1,258,110 gzip bytes. Local Chrome rollout from v34 preserved
the saved delivery through two tabs and an offline restart. Missing
files and mismatched HTTP 200 responses failed installation as intended.
No public deployment was made.

Clean native checks used the 5fe42d3 archive. The first npm test
process exited with status 143 during waypoint fixtures. Repeating from
`node tests/waypoint.mjs --fixtures` through the final braking test
in the same directory passed, including 30 uncovered-line controls.
This was a split run. The later diversion check passed separately with
`node tests/camp-view.mjs --fixtures`. Source lint and its negative
tests passed with existing debt of 523 missing documentation entries
and 99 missing inline test entries in 155 modules.

### Partially built corridor on return

The additional camp.mjs comparison runs three actual orders from the
same draft at B. Cancel the corridor after pad completion, leave one
construction tick remaining, or finish both parts. Depart at elapsed tick 180
in all three cases by ordering one tick later in the pending case.
An earlier control left 59 ticks too soon and changed 33,288 pixels
at 200 m. Matching the weather clock removed that confound.

Both native and WATTLE builds reached B at tick 22145. After cold
restores at 200, 30 and 7 m and contact, the 640 × 224 image was
identical for cancelled and pending work. The completed corridor
changed more than 20 pixels at every checkpoint. The three reports
showed 1 of 1, 1 of 2 and 2 of 2 respectively. One more parked tick
finished the pending order without another charge.

### Pad clearance

Build `9072e189486d2217`. In `node tests/camp.mjs`, shift a synthetic
parked survey east and west of the same world node. Compare each editor
projection against a disposable copy with its rock flag cleared. Move
the cursor away first so a placement preview cannot mimic a rock.
At 9 m the images match and the editor reports pad clearance. At 10
and 11 m the stone remains visible. At 19 m it disappears after a
second survey is registered over the node and restored cold. Rejected
placements preserve the packed save. The previous `8855f26505b954ab`
Wasm fails the 9 m message check. Flight keeps one physical copy of a
shared rock while each workshop can show it in its own coordinates.

### Close approach range panel

Desktop build `56fc2338b0d3acb3` shifts the 88 px panel sideways by
104 px below 60 m. This leaves 60 px from the aim point to the nearer
panel edge. The brackets keep the original projection. Touch retains
the separate readout. Run `node tests/camp-view.mjs --fixtures --flare`
after generating the camp fixtures. The panel test fails against
`9072e189486d2217`. Test the height transition in both directions
at 59.99 and 60.01 m. The 275-frame minimum visible deck counts
increase from 9008 to 10092 for A and 8952 to 10045 for B. The B
corridor minimum remains 2887. Comparing packed state after every
update from the 200 m fixtures through touchdown gave identical bytes
for 807 A and 806 B updates with a draw every 60 updates. Chrome
offline `--readout` passed 18 monochrome cases. Player recognition
and physical device timing remain open.

### Outpost impact notice

Build `bc029d11f272134d`. Run `node tests/camp.mjs --fixtures` after
the paired waypoint fixtures. The old flight above a completed laboratory
ends in rescue under manual and automatic control. One Danger message
names the module. After a cold restore, one Info message reports the
available tug. The save records the rescue stage without an obstacle ID.
Persisting an exact cause remains open. The display reads the lander's
own severity independently of any preceding workshop transaction.

Run `node tests/waypoint-browser.mjs --impact` against the local build.
Chrome offline passed the approach and second reload at 320 × 568,
568 × 320, 390 × 844, 844 × 390 and desktop 1280 × 720. Check the
status role and message and require the complete mobile notice and
44 px return button inside the viewport. Seed the approach only after
the outgoing page saves. The second reload uses the browser's own save.

### Wide landing view

Run `node tests/waypoint-browser.mjs --wide-return` with the return
fixtures. Hold the first rendered frame from the 30 m Pad B save in
offline Chrome. On `bc029d11f272134d` tapping View at 320 × 568
changed the canvas width from 320 to 1084 CSS pixels inside the same
320 px viewport. Both groups of rocks disappeared.
On `89e40bb76bccccf0` the canvas image and crop relative to its viewport
match after View and Controls at 320 × 568 and 390 × 844. Compare
coordinates to 1/64 CSS pixel to suppress transform rounding noise.
Rotate to landscape and back and verify Close up still works. The
corridor and both outcrops remain visible. Wide still uses only 127
and 155 px of vertical space. Expanding this without cutting off the
edges needs a different projection. The Wasm matches the previous build.

### Portrait approach projection

Compare `89e40bb76bccccf0` and `7f5dd418bf55cdd5` on the same
Pad B approach at 30 m. Wide now uses 400 of 640 columns and 0.625
of the focal length on both axes. Both pads fit vertically with the
corridor and lateral rocks in view. The window grows from 127 to
203 CSS pixels at 320 × 568 and from 155 to 248 at 390 × 844.
The tradeoff is lower horizontal sample density. Close up retains
the original detail. The first experiment kept the old 49 px marker
inset and put the brackets outside the crop. Scaling their angular
limit gives a 151 px inset in the tall projection.

- Chrome offline `node tests/waypoint-browser.mjs --wide-return`
  holds simulation time while permitting redraws. The canvas changes
  on Wide, stays identical through View and Controls and returns to
  the original pixels in landscape and Close up.
- `node tests/overflight-browser.mjs --touch --range` exercises real
  moving approaches on both sides. `node tests/landing.mjs` checks
  projected marker positions to one pixel and unchanged metres.
- `node tests/camp-view.mjs --tall` compares packed state every tick
  through touchdown against a second instance. Over 275 frames per
  pad, the central 400 × 160 samples contained at least 6544 and 6515
  destination deck pixels respectively, plus 1132 corridor pixels
  at B. These counts describe the source crop before browser scaling.
- `node tests/camp-view.mjs --tall-cost` alternates order per pair
  at 30 m. After 16 warmups, 100 draws per projection gave user CPU
  p95 of 12.30 to 14.07 ms at A and 12.48 to 12.81 ms at B in Node.
  Phone hardware and Pi 4 presentation timing remain unmeasured.

### Construction refund warning

Build `78e171c0b6efc350`. From the unfinished Survey B fixture run
`node tests/waypoint-browser.mjs --refund`. Open Site Works and
Review Work. The three-ore quote remains visible with Resume Work
and Refund Ore. A separate amber triangle identifies the loss of
partial progress. The WATT notice has its own Caution tag because
both choices are available. The first 21 px icon overflowed the
34 px strip at 320 px width. A 17 px icon fits.

Chrome offline at 320 × 568, 568 × 320, 390 × 844 and 844 × 390
kept both buttons at least 44 px high. After rotating before accepting,
ore increased from nine to twelve and stayed at twelve on reload.
The desktop mouse path also passed at 1280 × 720. `node tests/cancel.mjs`
checks the single tagged warning, duplicate refund commands, draft
recovery and retained finished pieces. The warning test fails on
`7f5dd418bf55cdd5`.

### Return and delivery control

Use the full 6968709 control revision and WATT pin recorded above.
Rebuild it separately. Generate the paired survey and camp fixtures
on the candidate, then run
`node tests/return-profile.mjs /path/to/control/game.wasm`.
The test requires the fixed control Wasm and camp-port file hashes.
Set `GAME_WASM` to the guest-linked candidate to repeat. The test
compares authoritative records after every step. A draw occurs every
600 steps and on each checkpoint, so this is not a frame benchmark.

Candidate `f98c2d2`, build `78e171c0b6efc350`, native and guest SHA-256
`d2ba8d18eebe422aa8d6d9536c10fb7d20ad9412452b6c99f5357c40436df4a2`.
Both runs matched the continuous control at all 44,303 steps. Cold
candidate restores at 200, 30 and 7 m and on contact retained the
same bytes, no citation and access to Site Works. SHA-256 over the
concatenated post-step saves in order was

| Site | Contact tick | Trace |
| --- | ---: | --- |
| A | 22158 | `15d70c0f99f3a269be1cc0fb08a1eb0abd3a698179d7e689d297978f4b137f39` |
| B | 22145 | `32d9954900172a91e6f644050c1e3efc3f32605aad1b32be3fbca199a181751e` |

A temporary 22157 expectation failed on the next A step. Five contract
paths from plain delivery through signal disclosure each matched 6,180
steps and all commands. Repeated transfer and settlement commands
retained the 5/0/0 → 0/5/0 → 0/0/5 ledger and one ordered event sequence.

Run `node tests/replay.mjs --browser --firefox` in each build root.
The complete reports for the 120,000 tick fixture matched across builds
on Node 24.24.0, Chrome 159 and Firefox 157. These are deterministic
checks, independent of player recognition and hardware acceptance.

### Local upgrade and player trial preparation

Local candidate `78e171c0b6efc350` with public v34 as predecessor.
Use `npm run release -- /path/to/v34`, then
`node tests/rollout.mjs /path/to/v34`. Before closing the two tabs
Chrome checked all eight cached response bodies per version against
the local source directories. The local HTML has no hosting injection.
Both offline opens retained the last saved five-cell delivery. Only the
new cache remained. Replacing the waiting worker's cached page with a
wrong body in a disposable test caused the content comparison to fail.
Separate `tests/update.mjs` runs with PRIOR_DIST for v34 and LEGACY_DIST
for v24 each rejected the missing files and six mismatched HTTP 200
responses. No deployment was attempted.

Use the [facilitator sheet](return-trial.md) with a local copy of
`dist/` and copies of `build/return-0-200.sav` and
`build/return-1-200.sav` named `cases/1.sav` and `cases/2.sav`.
Keep the cases outside the web root. After generating the fixtures,
`node tests/waypoint-browser.mjs --trial` passed the real offline file
chooser, reload, automatic approach and retained construction bytes
on desktop for A and touch emulation for B. These are preparation
checks. There are no participant outcomes yet.

### Sites v35

Published 2026-12-25. Public build `78e171c0b6efc350`, gameplay revision
`f98c2d2`, packaged again at `35375a8` with the verified v34 predecessor.
All 17 distribution files matched the tested release. The archive also
contains the hosting manifest. Wasm is 403,185 bytes, SHA-256
`d2ba8d18eebe422aa8d6d9536c10fb7d20ad9412452b6c99f5357c40436df4a2`.
Clean npm test and coverage:full passed on the gameplay revision
(82 programs, 17,875/17,875 selected statement lines across 140 files).
The WATTLE build matched all six native parts and the linked module.

Sites reported succeeded, public and active. Chrome 159 ran public.mjs
and sharing.mjs against both sunwake.quest and sunwake.jheusala.chatgpt.site.
Both passed 17 file checks, launch, offline resume, static share metadata
and preview images. An injected host challenge script lost its connection
in each offline test. The game resumed in both cases.

The return study still needs a controlled start. Ordinary import immediately
resumes flight, so elapsed time before reload can change the initial altitude.
Do not score participants from the import-based rehearsal.

### Controlled return setup for v35

Use a fresh profile and the revised [facilitator sheet](return-trial.md).
Copy `tests/return-start.html` to `start.html` at the archive root beside
`dist/` and `cases/`. Serve only the unpacked study folder on loopback.
The preparation page checks the assigned file against its pinned SHA-256
and writes it before opening the game at its title screen. An occupied
slot or a different case file stops setup. Keep the loader outside the
public distribution. This supersedes the timed import rehearsal above.

Run `TRIAL_URL=http://127.0.0.1:8173/ node tests/waypoint-browser.mjs --trial`.
Compare all 10,572 bytes after offline reloads following 200 ms and
2,000 ms waits, then again after turning off audio and ambient motion
immediately before Continue. Check construction records at arrival
separately. The ordinary game import tests still use the real file picker.

Chrome 159 passed both waits and the final byte comparison for A with
keyboard and B with emulated touch. Both landed offline. A truncated
case and an existing save were rejected without changing the slot.
These are automated preparation checks only.

### Phone approach brackets · def01b1b73c9a950

At d7ebab7, Chrome 159 offline reproduced a hidden upper edge on v35
at logical (133,72) in 320 × 568 Wide. With the new layout, both manual
approaches passed 11 views each in tests/landing-edge.mjs, including
rotation through both 320 and 390 short sides, compact tools and fullscreen.
The test holds simulation ticks while the browser keeps rendering. It
finds four matching corners in the framebuffer and checks the rectangle
against visible controls, the weather badge and the viewport.
Separate moving runs of weather-browser.mjs --fly and
overflight-browser.mjs --touch --range passed. Physical phones remain open.

All six WATTLE units and the final module matched native WATT 6604aca.
Weather replay passed on both. The isolated optics check measured 23/23
lines including the collapsed viewport and the exact bracket span.

### Phone flight compass

At 359° the 320 × 568 first-flight control (def01b1b73c9a950) hid nine
sampled pixels. The tape now uses the rover's crop measurements and
the flight toolbar and task bounds. It reserves ten intervals on
either side and one for the residual turn under the fixed index.

Chrome 159 offline on f7b7cd5cf564ef83 passed tests/compass-browser.mjs
at 359° and 0° after opposite manual yaw impulses. Four sizes in Controls,
View and fullscreen plus two portrait Wide cases give 28 checks. Verify
the marks in the game framebuffer, allowing for the orange nose index
over the central mark, then intersect each pixel with the viewport and
controls. These checks cover geometric visibility, not perceived contrast
on a physical device. Mixed holds, fullscreen exit, blur and rotation
also passed tests/helm-browser.mjs.

Run tests/compass-profile.mjs with the previous Wasm (071b017e…).
Seven desktop frames were identical. Fourteen phone frames changed
only within the old and new ten-row strips. HD text and packed saves
matched for every pair.

### Offline surface career

On candidate `f7b7cd5cf564ef83`, Chrome 159 passed both runs from empty
storage with touch emulation and a local game server.

```sh
node tests/surface-career.mjs
node tests/surface-career.mjs --iris
```

The two founders used 320 × 568 and 390 × 844 respectively. Each went
offline before starting, delivered the five cells (0 aboard, 0 in stock,
5 consumed), mined at Coast, landed, collected and unloaded a rover core,
then rotated to landscape and paid for a pad and corridor. A second offline
profile imported each export. After reload the entire 512-byte site record
matched, including the sample state. Both editors showed two completed
modules. No injected saves, clock overrides or privileged game commands.
This covers one shared career segment. Endings, facility operation, physical
phone input and unaided player comprehension require separate evidence.

Add `--facility` to either command to continue from the imported site.
Both founders passed in Chrome 159 on the same candidate. Each read back
the field analysis, placed power, storage and a laboratory on the floor plan,
paid the draft and waited for all five modules. Base Ops accepted one ore,
a local hire and a recorder reservation. The cancellation action appeared.
A second export verified the founder, five paid and finished structures,
one ore in stock and the Coast worker. The extended check resumes from
pause, lifts off to orbit, ends the sortie, then undocks without a route.
On both first flights the new profile's exported recorder reached 720
ticks, stock fell to zero and the delivery ledger stayed at (0, 0, 5).
The two profile runs spanned the host-only landing crop fix, with
identical game modules. See tests/base.mjs for the separate cancellation,
719/720 boundary, remote dispatch and fitted reading sequence.

### Restoring the landing controls after rotation

In Chrome 159 offline, tests/landing-edge.mjs reproduced a covered upper
left bracket on `f7b7cd5cf564ef83` after Wide, View, fullscreen exit,
rotation to 568 × 320 and Controls. The 37 × 27 logical rectangle began at
(31, 154) inside the canvas but intersected the stick. The toolbar can
move without a resize notification. Refresh the WATT crop after updating
button visibility. On `67b67560f1281b2a` both Cape lightning and Coast
snow passed the four-corner pixel and DOM checks through both rotation
orders, including the return to portrait. The same saved approach stayed
intact. This fixture holds the simulation still for visual comparison.

### Sites v36

2026-12-25 UTC, public build `67b67560f1281b2a` at a9a0c92, with v35 as
predecessor. The clean c91f5ad native build and WATTLE (418 embedded tests)
produced the same 403,471-byte module, SHA-256
`2d0a37fbba510a9e5b31275dac238fe1d0386980c7e3b88ac30da6e0af6e8622`.
The native suite received SIGTERM during movinghit. Rerunning from movinghit
through braking in the same archive passed. All 30 uncovered-statement
controls passed. Full instrumentation covered 17,893/17,893 selected
statement lines in 140 files with 82 programs. Node, Chrome and Firefox
matched the 120,000-tick reference. No WATT sources changed in a9a0c92.
A clean repack matched the tested distribution. Local update tests rejected
wrong responses, preserved the delivery across two tabs and opened twice offline.

Sites reported succeeded. Chrome 159 checked all 16 distribution files
on both public origins, launch, offline return, sharing and static previews.
A hosting script lost connectivity during the intentional offline step.
The game resumed. The active offline set plus worker measured 1,259,131
gzip bytes. The monochrome check used six saves in three layouts and six
extra parked View checks. Phone sizes use emulation. No new player study
or Pi 4 timing results. In the 320 × 568 cockpit the port name can cover
the compass at positive pitch. The level heading test alone missed this.

### Compass clearance in a pitched approach

The level compass sweep missed a conflict. After 1,650 forward ticks,
two nose-down ticks and release, the 320 × 568 Kestrel label covered
the heading index in v36. Chrome 159 rejected the first Controls frame
of `node tests/compass-browser.mjs --tilt`. On local `fa20421e5c66a2ec`
both that command and the additional `--one` variant passed 0° and 359°
in four phone layouts. The marker uses the same scale bounds as the tape.
Only its displayed brackets and redundant label move or disappear.

Run tests/helm-browser.mjs separately with --pole, --piper and no flags.
All three passed offline. The pole check found eight overlaps and two
clear labels. Counting the index after interpolation introduced a one-row
error. Locate its 30 orange source pixels before measuring composited
brackets. After hiding the task button at 13 left ticks the tape still
occupies the label slot. At 19 ticks the name reappears. Both retain the
ship identity and turn cue. Tests/lock.mjs also passed on this module.

### Sites v37

2026-12-26 UTC. Public alpha [Sunwake Quest](https://sunwake.quest/) and
[original Sites address](https://sunwake.jheusala.chatgpt.site/). Existing
public audience, domain and static hosting retained. Sites returned
`succeeded` at 09:31:21 UTC for deployment
`appgdep_6b2f895f6e8c8191a8e241035f0c31c6`.

**Release notes.** Compare descent and immediate guided return fuel on
Coast and Cape. Recheck on the ground as weather changes. Wisp supports
free landings and 40 m rover trips from Free Pin. Direct polar shortcuts
remain flight-only. Pell collision timing follows active Match acceleration.
Docking clearance has a spoken line, and collision warnings use two pulses.
The game retains text cues and works offline. The later direct polar drive
and foundry test branch, and experimental environmental damage, are excluded.

| Identity | Value |
| --- | --- |
| Game source | `15283d68fd32362d9c4dfcd739fe26689aa196c010a6591f3c3e271379bbc240` |
| WATT | `ee15a16f4e53a91d59156e52b15b779c01c85c80d2661fdafe07deb04fce16e5` |
| Release / predecessor | `a79f2a254c74e79b` / v36 `67b67560f1281b2a` |
| Wasm, 416247 bytes | `76707fdb01cfe29b851aeff88828c5912064d6cb3a2379b7b498a00d36f1b588` |
| 17 files, sha256sum dist/* piped to sha256sum | `7d3a939bac861559e8095cbdd949111d04f56498bb8bd551a14d8938053eb027` |
| Dedicated Sites source, dist changes only | `b989b468b3ad523b57ace9a3d88c0dd030d6b427` |
| Hosting archive SHA-256 | `f4b8ed8e08105974ed3a21004d42446af92e98c274ecbe24d8b5a4dc4a1d3044` |

With the [frozen tools](coast-integration.md) and SOUND_INPUT set to
assets/sound, **SUNWAKE_CACHE=0 npm test** passed in 12 min 32 s after
an interrupted run. All 56 product and 143 save digests matched. The warm
build had 36 hits. Independent QA verified both return outcomes at 463 m/s.
Native and C3 matched on all six game units and relink. Both rejected a
Coast mask at byte 480 with runtime assertions on or off.

Run npm run release with the verified v36 dist as its argument. All 13
active files stayed identical and four older dependencies were retained.
The offline set plus worker was 1,626,939 gzip bytes. QA checked rollout
and update with two tabs, failed responses, the final save and two offline
opens. The archive contained the 17 checked files and hosting manifest.

Chrome 159.0.8154.112 ran public.mjs and sharing.mjs on each live origin
in disposable signed-out profiles. All 17 paths per origin, active Wasm,
release marker, worker, pilot selection, first launch, offline reload and
Continue passed. The hosting challenge script reported the expected loss of
network during intentional offline operation. Static previews, crawler files
and share metadata passed. No novice or Raspberry Pi acceptance is inferred.

Independent live upgrade check from profiles created on v36 before deployment.
Chrome reported updatefound / installed after 60.654 / 60.902 s on
sunwake.quest and 60.219 / 60.464 s on sunwake.jheusala.chatgpt.site.
These are observations from two profiles, not an update deadline. The old
tabs stayed on v36 through installation. Closing the last old tab and
restarting offline twice produced v37 on each origin with all eight cached
responses correct and the final five-cell save byte-identical per profile.
A separate fresh run delivered all five cells and restarted production on
the primary origin. Offline resume retained that outcome.

### Sites v38

2026-12-26. Sites deployment `appgdep_6b2f9292c2ac8191a3bd8c1cb19a5f78`
succeeded at 10:10:38 UTC. Public access and static hosting retained.

**Release notes.** Drive from both Wisp ice pole shortcuts. Stay within
40 m of the ship and use Guide to return. Board before transferring a
direct polar drive to v37. Its reader rejects this new active state.
The foundry, Lumen Dock and Kite changes strengthen tests for completion,
payout and inspection without changing their gameplay.

| Identity | Value |
| --- | --- |
| Game source | `2984e4489bcfe9bcfe126c459728e04ab70feaf43d4c8ddf78de6bbb4bd43b27` |
| WATT | `ee15a16f4e53a91d59156e52b15b779c01c85c80d2661fdafe07deb04fce16e5` |
| Release / predecessor | `7e908788e25c00d1` / v37 `a79f2a254c74e79b` |
| Wasm, 416177 bytes | `7cf2bc8d2e0079dcd7e21e70da58f872df82336c9bfe296a7845f69487ff5dda` |
| 15 files, sha256sum dist/* piped to sha256sum | `f51b8c0b112eba9b95d371c4a86234e212d2f9786e6ab0e91381bb90e30ed90b` |
| Dedicated Sites source | `dee9d4949bfa340e679263eab72652b7c6d8f277` |
| Hosting archive SHA-256 | `26c080f2227e38bdbd06b0d8eece4231ffd37872dd1ecb3e09f98cf5546da0c0` |

Frozen compiler, SOUND_INPUT=assets/sound. SUNWAKE_CACHE=0 npm test
passed in 12 min 16.64 s. Checked 56 products. Native and C3 agreed on
all six units and relink. Both readers repacked 143 v37 saves identically.
The fresh saves also matched the old digests. npm run release with the
v37 distribution retained 13 active files and carried two dependencies.
Offline set plus worker measured 1,626,913 gzip bytes. Independent QA
matched all 15 files, tested two tabs, broken updates and a cold Wisp
rover trip after updating a v37 North Ice profile.

Chrome 159.0.8154.112 ran public.mjs and sharing.mjs signed out on
[sunwake.quest](https://sunwake.quest/) and the
[original address](https://sunwake.jheusala.chatgpt.site/).
Each returned 15/15 files and passed pilot selection, launch, offline
resume and sharing. The hosting challenge lost its network as expected
during the offline test.

QA measured installation, final old tab closure and activation on two
live v37 profiles. Times in seconds were 60.543 / 61.009 / 62.041 on
the primary domain and 60.392 / 60.893 / 61.931 on the original address.
Wait for installation before closing all old tabs. These measurements
do not establish a fixed delay. Only the v38 cache remained (8/8).
Both profiles reopened offline from a cold start with the final save
byte-identical and five cells on Continue. Gates D and E still require
novice responses and physical Pi presentation traces.

### F01e free-pin candidate · a507fa526a547796

Separate from Sites v38. The chart uses the landing trial's projected
contact state and weather for immediate guided lift. It keeps descent
cost separate. A failed descent offers no ascent claim. After touchdown
the report uses the actual parked state. Direct polar shortcuts skip
the chart. A manual launch remains available with a low fuel warning.

Reproduce with landing.mjs --fixtures, waypoint.mjs --fixtures --rim,
camp.mjs --fixtures, return-fuel.mjs, veil.mjs --wisp, customs.mjs --fixtures, wisp.mjs --fixtures
and camp-view.mjs --fixtures under tests. On the far-side point (90,170)
after four right turns from the held orbit, the old 260 m/s warning
appeared on both sides of the measured 461.0077926409 m/s departure
budget. At ±0.000001 m/s, the lower case needed rescue and the upper
case reached orbit. Both forecasts matched both before descent and
after a cold restart at touchdown. Wisp free pins reached the surface
at ticks 3410 and 23885. wisp-browser.mjs --map passed
five layouts. waypoint-browser.mjs --readout passed 18 monochrome
checks including incomplete work. The candidate kept the same 143
save digests as v38.

On the initial cb4c95b319f866e6 build, a short Node CPU check of parked frame calls with 5 warmups and 20
samples per case gave median 15.98 → 16.18 ms at the low-fuel pin,
11.08 → 11.36 ms at Wisp south and 17.59 → 18.94 ms on pad B. All
six runs preserved the save. Recheck on target hardware. Do not reuse
a cached decision across changes in local weather.

The initial chart drew the forecast condition at y=211 over the service
notice or survey buttons. The revised chart uses y=190 and y=251, leaving
the entire y=203–225 button strip clear. The waypoint check rejected
the earlier layout and passed on the revised one. No navigation or
landing inputs changed in that adjustment.

On a507fa526a547796, independent QA checked five previously overlapping
reports, six flights, 18 state digests and 14 boundary cases. Selecting
water cleared the old advisory. Run tests/return-fuel-browser.mjs --pin
after waypoint.mjs --fixtures. Desktop and both phone sizes (including
rotation) showed insufficient fuel on the second landing and allowed
manual gear release after a cold restart. The five Wisp map cases passed
again. No new damage or equipment fields are involved.

### Sites v39

2026-12-26. Deployment `appgdep_6b2f9c36408c8191bf4d957d50373e78`
succeeded at 10:51:44 UTC. Public access, static hosting and both
origins retained.

**Release notes.** Free Pin on both worlds separates safe guided
touchdown from fuel for an immediate guided climb. The parked readout
checks the actual contact point. Direct pole shortcuts show this check
only after landing. The Finch channel keeps the repair margin visible
during pursuit and distinguishes transmitted speed and tank from current
coasting ETA. Calling never authorizes payment. The separate experiment
with a sent velocity vector and air snapshot is excluded.

| Identity | Value |
| --- | --- |
| Source | `9ad6ce1630fb08b9efee540bd7b5a825ee45e4c7e96ea0ce483e7d359c52b851` |
| WATT | `ee15a16f4e53a91d59156e52b15b779c01c85c80d2661fdafe07deb04fce16e5` |
| Release / predecessor | `9b261dfe9ff4d209` / v38 `7e908788e25c00d1` |
| Wasm, 416230 bytes | `0aa1062b4701b4c6f8cb79d90dd3063c3afea93adc41bdd2c4cb41c10cf57b8a` |
| 15 files, sha256sum dist/* piped to sha256sum | `f8da7cc1c18b6a32495c2eeade4e90b865307063e6acdd1bb9e13a1f15327f9b` |
| Dedicated Sites source | `4580e7c48d7941295067dc7f3254f7ffa144038d` |
| Hosting archive SHA-256 | `801a19bb6c5af883b7f78762c3cb4810a60195af3cbf37973632a66896ba5d8d` |

SUNWAKE_CACHE=0 npm test passed in 12 min 19.225 s with frozen tools
and SOUND_INPUT=assets/sound. Native and C3 matched on all six units
and relink. Checked 56 products and 144 saves including all 143 v38
digests and the new return-pin-0.sav. Separate tests/unit-cache.mjs
checked live coverage, dependency changes and bypass. The release step
kept all 13 active files and two v38 dependencies. Offline set plus
worker measured 1,626,930 gzip bytes.

Independent QA reproduced the 15-file digest, rollout, interrupted
updates, 18 invalid pole imports, six flights and 14 return boundaries.
Finch reached the ship in 340 or 343 ticks. Explicit approval cost
one credit once. Local offline browser checks passed three low-fuel
pin cases, five Wisp map cases and ten Finch cases.

Chrome 159.0.8154.112, temporary signed-out profiles on
[sunwake.quest](https://sunwake.quest/) and the
[original Sites address](https://sunwake.jheusala.chatgpt.site/).
public.mjs and sharing.mjs passed on each origin, including 15/15 files,
active Wasm, worker, pilot selection, launch, offline Continue and static
previews. The hosting challenge lost its network during deliberate offline
operation. QA delivered the first cargo on the primary origin, with
ship / station / consumed at 0 / 0 / 5 on tick 4648 and unchanged offline
at 4690. A copy of tests/browser.mjs with only the URL changed to the
original address also completed the offline delivery, export, rejected
truncation and valid reimport.

QA seeded v38 profiles on both origins before publication. After the
worker finished installing, the last old tabs closed at 61.58 and
61.26 seconds respectively. Version 39 was active at 62.64 and 62.29
seconds. Both old and new caches matched their eight expected responses
at the corresponding stage. The last save was byte-identical across the
update and subsequent offline cold start on both origins. Wait for
installation rather than relying on these observed timings.

Gate D novice testing and Gate E Raspberry Pi measurements remain open.

### Sites v40

The Mayday screen now keeps a copy of the transmitted cabin air and
three velocity components during a live call. A burn changes the current
estimate while the original readings stay fixed. Nonzero drift under
1 m/s reads `<1`. Reopening a save preserves the older integer speed
and explicitly marks the original vector and air unavailable. Dispatch,
service consent, stock, price and the save format are unchanged.
See [Finch](rescue-margin.md) and [the offline test](../tests/transmission-browser.mjs).

| Item | Verified value |
| --- | --- |
| Source | `b674c14139965ec1cbbf3d86c63b18b8cace4ee3b0c42c95a46964ca2459e435` |
| WATT | `ee15a16f4e53a91d59156e52b15b779c01c85c80d2661fdafe07deb04fce16e5` |
| Release / predecessor | `905e3f0367aa1622` / v39 `9b261dfe9ff4d209` |
| Wasm, 416806 bytes | `a3aa6b714ab49cd73899d6a24dcb9981b5a8ec411018a8c5866eedf02ebb0c17` |
| 15 files, sha256sum dist/* piped to sha256sum | `e2e423f211aab5b7fa6526c1b27861383395b5b03e5b5e775eb15a45cbdec3ce` |
| Dedicated Sites source | `c6cc44bf7dd5f1ab23631df2e35958a726b95774` |
| Hosting archive SHA-256 | `2fdc676ffb98ca2aa059e64112e94f0a4593f0653a42872618c6debf3565f02a` |
| Sites deployment, 2026-12-26 11:31 UTC | `appgdep_6b2fa5a131988191a5c303d93c35c5ca` succeeded |

The frozen candidate passed SUNWAKE_CACHE=0 npm test in 12 min 39.181 s.
All 56 product and 147 save digests checked out. The 144 previous saves
matched v39. Independent QA verified both readers including the three
additional saves, eight fuel boundary rejections, rollout and interrupted
updates. Native and C3 agreed on all six parts and the linked module.
Source lint passed its existing baseline with 492 documentation and 94
inline-test findings. Packaging retained the 13 current files and two v39
dependencies. Offline resources plus worker measured 1,627,229 gzip bytes.

Chrome offline checks covered ten live and restored transmission views,
ten Finch service views and three free-pin views. The separate QA run
covered all five display sizes, mid-service recovery and a single debit.
The static deployment contained only the verified distribution and
hosting metadata. No console diagnostics or experimental damage rules
were included.

Chrome 159 public.mjs and sharing.mjs passed on [sunwake.quest](https://sunwake.quest/)
and the [original address](https://sunwake.jheusala.chatgpt.site/).
Each returned all 15 expected files. Anonymous launch and offline resume
used the correct Wasm. During deliberate disconnection the hosting
challenge could not load, without affecting the cached application.
QA's clean flight ended at Kestrel Mill at tick 4656 with ship / station /
consumed equal to 0 / 0 / 5. The same counts held offline at 4701.

Separate v39 profiles switched to v40 after installation and closure of
the old tabs. Activation took 62.083 and 61.960 seconds respectively.
Both caches matched their eight expected responses. Both distinct last
saves survived byte for byte with five cells, including offline cold
starts. These times are observations, not a deadline for activation.
Gate D novice results and Gate E Raspberry Pi measurements remain open.

### Sites v41

Jade still stops 24 metres from the agreed port. On a dry arrival,
open Mayday and review the berth offer. Taking fuel moves the lesser
of 1,500 units or the remaining depot balance into the empty tank for
free, immediately. Returning to flight leaves the offer available at
rest. Closing the report declines it. There is no docking, transfer of
cargo, new clearance, repair or draw from Mist's allocation.

The service uses the completed tow record, position, velocity, tank
and depot already saved. It rechecks them on acceptance. A cold start
requires the pilot to view the quote again. No new save fields. This
covers two emergency moorings in the original lane. It does not add
ordinary station entry or providers in other systems.

| Item | Verified value |
| --- | --- |
| Source | `e516e060c626413d38f9aa29c9dde5fde676f0480ba7ded4fd7bdf25cc4eba97` |
| WATT | `ca6a28562f907a7fc75b1e01400003fa6aa1b27071b431bb2e1e6a8a2af8eecd` |
| Release / predecessor | `b451751aa7902296` / v40 `905e3f0367aa1622` |
| Wasm, 417221 bytes | `69ea24e1149690a7569aa5304ee601aea281384b2cc425078db25257efc49679` |
| 15 files, sha256sum dist/* piped to sha256sum | `ef8e1fcae0bbb182b11a0c30f01c97e57e154c471d2428facef8da3cd7cf9c28` |
| Dedicated Sites source | `5a04735a66d395d8db3c6d5425274c0ec5bad8eb` |
| Hosting archive SHA-256 | `369ee73ce5dee522ec076de5e66de2c12c71b0149d25401e60efdaeb3825b72b` |
| Sites deployment, 2026-12-26 12:20 UTC | `appgdep_6b2fb11f50b8819186c1523cfb08b5ab` succeeded |

After the [compiler comparison](coast-integration.md), a fresh
`SUNWAKE_CACHE=0 npm test` took 10 min 38.058 s. Native and C3 agreed
on all six parts and the relink. Checked 56/56 products and 149/149 saves
including both new moorings. All 147 v40 saves retained their digests.
Independent QA verified the 447 linked cases and both readers, the
two-tab upgrade and failed installations. Source lint passed against the
unchanged baseline. The 13 active files and two v40 dependencies matched
the separately packaged candidate. Offline set plus worker measured
1,627,418 gzip bytes.

Run `node tests/mayday.mjs --fixtures` and
`node tests/emergency-berth-browser.mjs`. The old game failed the new
action-list assertion. The new game rejected stale amounts, nonzero
drift, displacement on each axis, a nonempty tank and duplicate orders.
Haven and Kestrel passed the offline touch and keyboard tests with a
cold restart. From v40 mayday.sav on a 320×568 phone emulator, the
pilot called Jade, resumed offline mid-tow, inspected the offer at Haven,
returned to flight, rotated to 568×320, reopened the channel, accepted
1,500 units and restarted offline. QA also checked partial fills of 1
and 91 units, separate Mist stock and a normal cleared docking at each
port. Selecting the distant port first can exhaust fuel under sustained
guidance. A separate Kestrel-to-Haven coast test reached capture readiness
with 304 units left. Target ordering remains open under AT04b.

The first public index comparison on [sunwake.quest](https://sunwake.quest/)
differed immediately after deployment. Two subsequent direct comparisons
passed on both that origin and the [Sites address](https://sunwake.jheusala.chatgpt.site/),
15/15 each. No redeployment was needed. Chrome 159 public.mjs and
sharing.mjs passed on each origin, including anonymous launch and offline
resume. A hosting challenge lost its connection during intentional offline
operation. The cached game remained playable. The emergency berth test
against sunwake.quest passed all four station and input combinations in
disposable offline profiles.

QA's existing v40 profiles installed v41 at 60.531 and 60.580 seconds,
respectively. The last old tabs closed at 61.254 and 61.096 seconds.
The new worker was active and the old cache gone at 62.298 and 62.165
seconds. Check installation status instead of using a fixed delay.
Both profiles retained all eight expected responses and their own exact
448-byte save with five cells, including on cold offline restart.
The anonymous cargo control reached Kestrel on tick 4433, completed
delivery at 4657 and resumed offline at 4696 with ship / station /
consumed equal to 0 / 0 / 5. Gate D and Gate E remain open.

## Sites v42

[Sunwake Quest](https://sunwake.quest/) and the [original Sites address](https://sunwake.jheusala.chatgpt.site/) remain public. The station fuel prompt is text. The existing docking clearance and warning recordings are unchanged.

| Release | Evidence |
| --- | --- |
| Game source | `61c4cc977c2fadca266988ff168731bae2c6a9800f74917f641fb336bb68641c` |
| Build | `712a912c40e930dc` |
| Wasm SHA-256 | `9ed151ae97e90ccc459f2897cf9b0ab2f726a0418494c1151cfcc78100f6a9d7` |
| 17 files, sha256sum dist/* piped to sha256sum | `2b0f26d099768c6a68eaa89e1693d358fa71006bca7b8f4813eb0d570d17e86c` |
| Dedicated Sites source | `dd619baa76f416e85c7798de19192436a03e1955` |
| Hosting archive SHA-256 | `00fa8de1b81cd25f0839cc176aab3d03b75989eb5ff0a50c84eeeb662fe9a3eb` |
| Deployment, 2026-12-26 12:52 UTC | `appgdep_6b2fb8a037348191a623e117ab7a8d75` succeeded |

With WATT ca6a285 and the approved sound inputs, `SUNWAKE_CACHE=0 npm test`
exited 0 in 10 min 21.692 s. Native and C3 agreed on all six parts and the
relink. Verified 56 products. All 149 save digests matched v41. Independent
QA checked both readers. Source lint passed against the existing baseline.
The 13 active files plus four v41 dependencies matched an independent
package. The offline set and worker totaled 1,629,028 bytes with gzip.

After generating the landing, Mayday and Icefall fixtures, serve the
v41-backed release locally. Run the browser tests for preferences, chart
focus, report rotation, emergency berth, Icefall and repeated rover taps.
Chrome 159 passed these paths offline. With a dry tow and explicit refill,
the first target cycle picked the local station at 24 m. The second still
allowed the distant station. No course, thrust or clearance was granted
by accepting fuel. A closed receipt leaves no transaction ID. An earlier
tow and an identical stationary position, tank and depot can reproduce
the same ordering. A partial ration does not promise enough fuel to dock.

The original rover test could take 355.1 ms between two clicks under
load. Board was correctly allowed beyond the 350 ms guard. The separate
test correction in `610cc98` records real event timestamps and ledger
snapshots inside the page. Across four viewports, all 12 rapid intervals
(136.9–223.6 ms) retained the rover, transferred once and allowed a later
deliberate Board. Independent QA observed 166.6–189.1 ms for its bursts.

The two-tab update retained the last save through two offline launches.
Failed installs included 404, 503 and stale HTTP 200 responses for the old
touch script and stylesheet. Both public origins passed the 17-file check.

Two independent v41 browser profiles upgraded on the public origins.
On sunwake.quest the last old tab closed at 61.311 s and the v41 cache
was gone at 62.348 s. On the original Sites address the corresponding
observations were 60.951 and 62.020 s. Each had all eight new cache
entries and its own byte-identical final save. Cold offline Continue
restored five cells in both profiles. Allow installation time before
closing the old tabs. These timings describe the test profiles only.

Chrome 159 passed public.mjs and sharing.mjs on both origins, including
the crawler metadata and both preview images. While deliberately offline,
the hosting provider's challenge script logged a disconnected request on
each origin. The game launched and resumed. Independent signed-out QA
on sunwake.quest observed five cells aboard at tick 39, a signal at 1830,
Kestrel at 4430 and five consumed at 4653. Offline Continue at 4703
preserved (0,0,5). Gate D novice responses and Gate E physical Pi 4
measurements remain open.

## Combined candidate eac5320

The first uncached attempt on aaf645b ended with SIGTERM (143) after the crew
output. Neither the npm log nor the available journal identified a sender.
The 85-command continuation is diagnostic evidence only.

On 2026-12-26 the new clean tree
`eac53201d10dc24b0bf0c054d70af9f004147d9bd6047db2df4e19037c295d64`
passed one uninterrupted `SUNWAKE_CACHE=0 npm test` (120 commands, exit 0,
10 min 9.309 s). WATT ca6a285 passed its ten file checks. All six C3 units
and the relink matched native. Independent QA checked 56 artifacts and
149 v42 save hashes with both readers. Source lint passed its existing
baseline. Build `3b99debf9cf226e1` has Wasm SHA-256
`9b7959b8000d953fc397ed941f8b24ebbde24fd5231ebd8ec8aaefe075b7c565`.
With v42 as predecessor, the 16-file manifest hash is
`50078d8bfbe238af83ba87067115863f4b755c198be3b4fb032be30e702b8f3e`.
Local rollout passed with two tabs, two offline opens and eight failed
response controls. Repeated Keep Building taps left the draft unchanged
in four phone layouts. Offline checks covered the Thorn locker, coastal
reflections, heat thresholds, incomplete forecasts and citation text.

For `tests/shoreline.mjs`, compare against the heat-only 79b4143 build.
A direct v42 comparison flags the new lift text on row 315. Across eleven
frames every pixel matched the combined independent changes from aaf645b
and 79b4143. Text differences were confined to rows 315–322. Against v42
all 393 horizon pairs retained depth and save bytes. These checks cover
optical changes and a read-only forecast. Damage rules remain unchanged.

## Sites v43

Published the [verified candidate](#combined-candidate-eac5320) on
2026-12-26 at 13:37 UTC. The public [primary](https://sunwake.quest/)
and [original](https://sunwake.jheusala.chatgpt.site/) addresses remain separate save origins.
The release adds the guided ascent heat preview, a view into Thorn's chamber,
smoother distant water highlights and protection against unintended corridor
placement after Keep Building. No damage or save rules changed.

| Record | Value |
| --- | --- |
| Game source | `eac53201d10dc24b0bf0c054d70af9f004147d9bd6047db2df4e19037c295d64` |
| Build | `3b99debf9cf226e1` |
| Dedicated Sites source | `a3d70106c4a79d5b891a76d2df75146ea198a70e` |
| Archive SHA-256 | `0d955464c704230bf4c660e615fd15a7e01424be701c2c2a33e30ad4da474b18` |
| Deployment | `appgdep_6b2fc31395ec8191b170e208e01537a6` succeeded |

Chrome 159 verified 16/16 files per origin under the public-files HTML
rule, including previous dependencies. Sharing, launch and offline resume
passed on both. The hosting challenge script could not load offline.
The game did not depend on it. In separate copies of the v42 test profiles,
worker activation and old cache retirement took 61.916 s on the primary
and 61.927 s on the original address. Both retained only the complete
eight-entry v43 cache and the exact prior save with five cells after
a second offline browser start. A clean signed-out primary flight used
the release Wasm, departed at tick 42, received the signal at 1831,
arrived at 4431 and recorded [0,0,5] at 4650 and offline at 4690.
These were developer live checks following independent preflight QA.

## Sites v44

The [public game](https://sunwake.quest/) and [original address](https://sunwake.jheusala.chatgpt.site/)
now show the full Flight Guide control in the short landscape layout at
the first freight berth. The compact Veil chart labels each route reserve.
Neither the route calculations nor the save format changed.

| Record | Value |
| --- | --- |
| Frozen game source | `3765df16fca989a526a7805ae9772dee89d57c1fcadbda8e3d7e8138a5edefcf` |
| Build | `857ce045f83182ec` |
| Wasm SHA-256, identical to v43 | `9b7959b8000d953fc397ed941f8b24ebbde24fd5231ebd8ec8aaefe075b7c565` |
| 16 files, sha256sum dist/* piped to sha256sum | `157b35cee071fa0bfa4ea36fb2230ace5da5a0c2fde4fe6a2b4cee43b3c6e53e` |
| Dedicated Sites source | `b96e598363e477232b6d1b9e04047678b8c3b72a` |
| Hosting archive SHA-256 | `8ca7ed23b3ee407d523c01c10714408f8076799344624ff354fa0527d0f71b77` |
| Deployment, 2026-12-26 13:59 UTC | `appgdep_6b2fc81ad0188191adcb02ae072ad221` succeeded |

One uninterrupted `SUNWAKE_CACHE=0 npm test` ran 120 commands and exited 0
in 9 min 16.704 s. Source lint passed its existing baseline. Independent QA
verified all 56 products, 149 unchanged saves in both readers and the six
C3 parts plus relink. Compiler c710564 used native SHA-256
`107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81`,
C3 `c85dc6125299f206c5bf0a1980eb8e291c43353567d7a6a2e336aae1e22020c1`
and tool manifest `8550448a85b3a8625e3cd685ae208ea1b69b9333ba1549cd843e630b9f7c9a7a`.
The active host includes both approved Sound recordings. Offline assets and
the worker total 1,630,100 bytes with gzip.

The unchanged 16-file package retained the four-layout Veil and first-contract
browser checks, including keyboard flights with both founders. The convoy test
distinguishes physical arrival in year 6 from the report and single payment
in year 7. Manual orbit and Cutter checks cover the 11,200 m and seven-unit
boundaries. Local v43 rollout covered two tabs, failed updates and two offline
opens. Both public origins passed the 16-file comparison.

Chrome 159 loaded the exact active Wasm, worker and host on both addresses.
Anonymous launch, sharing metadata and offline resume passed. The hosting
challenge script could not load offline, without affecting the game.
Independent v43 upgrade profiles retained their respective saves at ticks
4696 and 4779 byte for byte, including after closing Chrome and starting
offline. Both caches contained the expected eight entries. The first
original-address process received SIGTERM before installation. The completed
check used a separate copy of the same v43 starting profile.

Independent signed-out first cargo on sunwake.quest advanced from [5,0,0]
through [0,5,0] to [0,0,5]. Production restarted at tick 4656. The tick
4701 pause save survived a cold offline launch byte for byte and Continue
restored the completed delivery.

## Sites v45

Mist distinguishes a full tank, an empty depot and an exhausted allowance.
Finch distinguishes an intact hull, a spent kit and insufficient free credit.
The channel checks the service clock and receipt against recorded use on load.
Neither the save format nor the cost of help changed.

| Record | Value |
| --- | --- |
| Frozen game source | `8ce80753f75207874295ba855c12cc2dfbe156637d9446c3674d6610a90125cc` |
| Build | `f66d69dd831b0efb` |
| Wasm SHA-256 | `a1835d1b93a0b3fa557a037db20001ef57a36bc03f10af2d95e76eee36d359b5` |
| 16 files, sha256sum dist/* piped to sha256sum | `ae214dd0760c56e38886e6d6435055aba9207ad3871d13b4317500325333716e` |
| Dedicated Sites source | `b96b303ff33163268478e7ec2e7d25ace230cf28` |
| Hosting archive SHA-256 | `876517237b40f18c2bc4d6300df2bf35c06d502410d23a8ec90b44089dcaade7` |
| Deployment, 2026-12-26 15:19 UTC | `appgdep_6b2fdae806688191aaf013ee7721cbd6` succeeded |

One uninterrupted `SUNWAKE_CACHE=0 npm test` completed 120 commands in
9 min 34.336 s, exit 0. Same c710564 toolchain as v44. Independent QA
verified 56 products, all six C3 parts and the linked module, 149 unchanged
saves across readers and all 16 release files. Active assets and the worker
total 1,630,383 bytes with gzip. Source lint passed its existing baseline.

The clock check accepted 488 valid reloads and rejected 484 impossible
timelines without overwriting the active career. Offline Chrome covered all
six refusals. Two further taps 173–193 ms apart after approval no longer
opened Log or Photo. Service finished once. A later deliberate tap worked.
Local rollout covered two open tabs, offline recovery, a missing resource
and six incorrect HTTP 200 responses.

Both public addresses served all 16 expected files, including dependencies
for the previous page. Independent v44 Chrome profiles retained their
respective last saves at ticks 4739 and 4821 byte for byte through activation
and a cold offline launch. Both caches contained the eight active requests.
Activation took 62.900 s and 62.659 s in the two measured upgrades. A fresh
anonymous flight on sunwake.quest transferred five cells at tick 4471 and
started production at tick 4651. Continue restored the completed delivery
[0,0,5] offline from tick 4690. Chrome 159 passed public.mjs and sharing.mjs
on both addresses. The hosting challenge script failed offline without
preventing game startup.

## Sites v46

| Release | Evidence |
| --- | --- |
| Frozen game source | `25a907dac2b0c2b8d507a71ae40b0245296a6352299433f5932c52c6ec29723c` |
| Build | `11000a7556c80f41` |
| Wasm SHA-256 | `78f89fdfff0ab5045eaca5d01a46f16e6d43e57ff05fec44debb3762f9bc66b8` |
| 15 files, sha256sum dist/* piped to sha256sum | `988ba5d57dae53b2585cf06a98a1cea356dd33876f7e58d69e967d5d207d0a55` |
| Dedicated Sites source | `f9c61c7258f0e9fc498fbbeafa09b0bfbf2281a4` |
| Hosting archive SHA-256 | `b4fe6f1a2ceaf2f938c0a3ece693a6006b6c28a9a1a47beb08ba4e74fd90676a` |
| Deployment, 2026-12-26 15:53 UTC | `appgdep_6b2fe30af8388191bf91170b86f78035` succeeded |

One uninterrupted `SUNWAKE_CACHE=0 npm test` took 9 min 13.702 s, exit 0.
The pinned c710564 CLI and C3 agreed on all six parts and the linked module.
Independent QA verified 56 products, the 15-file rollout with v45 assets
and 149 identical saves in both readers. Gzip total for active assets and
the worker was 1,631,635 bytes. Source lint passed its existing baseline.

The first candidate passed the ordinary suite but abandoned some accepted
v45 tows between solar ribs. Jade now backs out before turning when needed.
With V45_WASM set to the previous game, tests/tow-station.mjs resumed all
4,047 ticks from 24 routes. QA retested the 80 failures and another 66
inclined cases. All reached the berth without a new impact. In 31 separate
cancel checks the pilot retained position, velocity and balances. Releasing
tow into an obstacle can still cause an immediate collision.

Chrome offline covered both sides of each station with --wings and --mill
in tests/collision-browser.mjs at four phone sizes in Controls and View.
Approaching rescue ships now draw after acknowledgement and hide behind
station geometry. This visibility change does not add responder collision
physics. Fine station trim and moving traffic under tow remain open.

Independent Chrome profiles on sunwake.quest and the original Sites address
activated v46 after 62.567 s and 62.536 s. Each live origin served all 15
expected files and retained one complete eight-request cache. Saves from ticks
4739 and 4866 survived cold offline relaunch byte for byte. Continue restored
[0,0,5] on both. These times describe the two observed upgrades only.

An anonymous Chrome 159 flight transferred five cells at tick 4519 and
started production at 4699. The tick 4741 checkpoint was identical after
restarting Chrome offline. Both origins passed public.mjs and sharing.mjs.
The hosting challenge script could not fetch offline. The game resumed.

## Mayday forecast candidate d6cd26f

The candidate from `d6cd26f4a538be3cd9d57a7fb355fa2bc16784ba1c12621e1509793e97038991`
has build ID `8f4a27318e898f82` and Wasm SHA-256
`b35ec53edcda6f24d0fc7a2f8055bdb5fb4b49d8fb67f73920dc56fb4b63f357`.
The v46 upgrade package has 15 files. The digest of the ordered
`sha256sum dist/*` output is
`e19c718b2833a142e755fbf109cd7db8a4edf25864f11dc7f68e2932ce73463b`.
Active gzip size including the worker is 1,631,781 bytes.

One uncached npm test completed 125 commands in 10 min 11.650 s, exit 0.
Independent checks covered 56 products, six matching C3 parts and the
linked game, 149 unchanged saves in both readers, rejected invalid imports
and a two-tab local rollout with interrupted updates and offline recovery.

The coast distance preview matched 42 independent encounters. In 28
separate tow releases the report predicted 12 hits and 16 clear trajectories.
Offline Chrome checked the visible and accessible text on four phone
layouts and desktop, including conditional warnings of 0.1 and 0.2 s.
The existing link-loss hint can still recommend recovery during a short
signal gap after a responder has started flying. This is separate from
the conditional warning. These are local results, not live verification.

## Home freight handoff

The archived public v44 package `857ce045f83182ec` at `3765df1` reproduced
the report. The live game had advanced, so the exact earlier deployment was
served locally. Both pilots accepted the first five cells at Haven. The
scheduled flight reached Kestrel at tick 4371 and processing ended at 4551.
The journal command **Freight to Haven** immediately released the ship,
switched heading from 0° to 180° and moved the camera from (4500, −305, −285)
to (5600, 0, 0) m. Ship position stayed at (5600, 0, 0), speed zero,
warp 1×. On a separate Chrome 159 offline flight at 844×390 the outbound
warp was 2× and arrival reset it to 1×. After selection the ship stayed
at Kestrel through tick 4876. An explicit guided return took 4109 simulation
steps. Arrival paid three credits once.

[Flight checks](../tests/pilot-continuity.mjs) compare both pilots, a
cancelled offer, an expired input, the pilot camera, real manual rotation,
thrust, coasting, braking and capture. The scheduled run checks the position
integral and payout on every tick, then restores from tick 2048 of the
return. The magnetic rail remains a distinct launch with initial velocity.
[Touch checks](../tests/freight-browser.mjs) replay physical bursts on
320×568, 568×320, 390×844 and 844×390. In the first revision `32d8d1b`,
another tap 174 ms after undocking at (43, 484) on the 320 px deck started
guidance. On build `e4cb5ae5d8fc0d63`, three taps at each control left the
ship stationary with the same attitude, fuel and camera until a separate
autopilot command. Both choices fit before scrolling.

[Fixed-time projection](../tests/freight-parallax.mjs) uses explicit
test poses, separately from the unedited flight. At tick 4551 facing
180°, moving from X 5600 through 4320 and 3400 to 2800 m, the same
fragment spans 3, 5, 8 and 17 pixels. Its front depth falls from 3396
to 591 m. At heading 0° the giant's limb on row 80 shifts from column
377 to 381 across the lane. The original home-lane sky already had
parallax. Keep the rocks and distant sky deterministic. These observations
cover the home corridor. They do not establish continuous world transforms
across the Echo, Meridian or interstellar passages.

### Freight handoff verification · 2026-12-26

This is a local R06 result for `823f4247295e284800f66b5bdbe7d06bf824a392d5c6721c798011d4d8a01470`.
The base is the public v46 game with its verification records. The separate
Mayday branch is outside this package. The build identifier is
`e4cb5ae5d8fc0d63`. These checks do not establish a public deployment.

- With pinned WATT `c710564`, `SUNWAKE_CACHE=0 npm test` finished all
  126 commands with exit 0 in 9m25.447s. The log contains 1,970 PASS lines.
  All 56 artifacts matched the frozen manifest. Source lint covered 155
  modules without new findings. All six C3 units and their independent
  link matched the native Wasm
  `827cc680f7c0fa78148b5bd469f744cf7b6b4c6720fcbd4459b1e5bdeb63361d`.
- Packaging with the approved two Sound masters and v46 as predecessor
  gave 16 files. The SHA-256 of the sorted `sha256sum dist/*` listing was
  `330a52d78eddacc1d45f73cbd24ad60ed7f45e29be4dfc3706db76c3da66f522`.
  An independent archive reproduced all 16. The v46 update checks covered
  two open tabs, incomplete and mismatched dependencies, and offline restart.
- Both readers reproduced all 149 v46 saves. Truncated and corrupted
  controls were rejected without replacing the open career. Two v46
  profiles also crossed versions in both directions at 11 stages each.
  The scheduled return paid nothing on step 4108 and exactly 3 CR on 4109.
- Independent offline Chrome runs with Iris on touch and Mara on keyboard
  kept the ship berthed on repeated selection. The two 48 px actions fit
  on a 568×320 phone through rotation. After undocking, the previous
  heading and camera held until deliberate controls. The completed saves
  at ticks 8842 and 8901 resumed with 5 CR available.
- A separate 1280×720 offline Chrome 159 run from a new career selected
  the offer at tick 4603. At 4707 the ship was still at X 5600 m, 0 m/s,
  heading 0°. D turned the ship to 132° in place. F started assistance.
  After C, coasting at −120 m/s kept velocity and fuel constant. F resumed
  the approach. At 199 m from Haven the payment was still pending.
  The ship was docked at X 0 with 5 CR available by tick 8973. An offline
  reopen preserved both the paused bytes and the one paid delivery.

A separate control found reused debris between different passage frames.
Haven and Echo reached identical positions and headings at nine matched
times. All 20,724 sampled foreground depths in the selected areas agreed,
despite the different sky. This is separate from movement within the home
corridor and remains outside this frozen build's fix.

### Local ring landmarks · 2026-12-26

`823f424` passed the home freight checks. It still drew the same
256 fragments in each of three local coordinate frames. The sky used the
passage, but the near field used only the system and an index from 0 to 255.
`bc42aba` reserves separate index ranges for the other two passages. There
is no clock, camera or target in that address. The home field, approach
clearance, motion, mission and save data are unchanged.

Run `node tests/models.mjs` with a game Wasm path to compare versions.
The old build failed on a shared rock in sectors 0 and 1. In the new build
a ray through each surveyed centre hit a near face only in the expected
sector. At 1,740, 930 and 600 m, the occupied scanline spans were as follows.

| Passage | Centre in local metres (X, Y, Z) | Looking along +X (px) | Looking along −X (px) |
| --- | --- | --- | --- |
| Haven to Kestrel | 2187.68, 341.92, 23.61 | 6 / 12 / 20 | 6 / 11 / 17 |
| Echo to Kestrel | 2194.45, −276.34, 61.92 | 5 / 9 / 14 | 3 / 9 / 15 |
| Lyra to Meridian | 3473.72, 128.63, 4.31 | 8 / 15 / 24 | 8 / 15 / 24 |

After 600 steps the same view reproduced the same front depth and edges.
A separate classic and HD comparison covered 140 poses, seven positions
and both directions. All 84 home, Pell and Wisp colour and depth pairs
matched the control. In the two changed passages 40 pairs changed while
looking into the belt, and all 16 looking away remained identical.

Independent checks used 36 original flight saves. At matched points the
two comparisons of nearby geometry went from 20,724 and 26,123 identical
depth samples to zero. The nine home images were unchanged. The central
40 px radius matched at 44 approach samples from 1,640 m through capture.
`node tests/campaign.mjs --vistas` retained all four campaign outcomes.
Chrome 159 loaded the resulting checkpoints with
`node tests/vistas.mjs --systems` at 1280×720 and 844×390. The four
offline freight touch tests passed. These checks cover fixed landmarks
within passages. Global coordinates across passages, selectable fragments
and dynamics of individual rocks remain separate questions.

## B06 local write failure

Local follow-up `6da3904` on top of the frozen Haven candidate `f039be4`.
Build `3b5477a64f7dcabf` has Wasm SHA-256
`bf72abe06ecaba54ab4c0dae4aa57c8bda9d1faab824a6a6cafb4644552e5886`.
This was a targeted check in an isolated worktree. The Haven package and
the public game were unchanged.

The original Pause screen offered no failed-write notice. In a 568×320
cockpit the touch crop hid all 24 sampled points of the warning. Collecting
a crystal and ordering a crane could also leave a failed checkpoint silent.
In each case the old slot survived and Export Save still held the new state.
The host now exposes the current WATT notice as an accessible alert. A
dedicated row keeps the text outside touch controls and the collision strip.
The desktop cockpit and Pause retain canvas text.

On the first revision (`0b7f2a0`), a sunlit Haven panel lowered the median
contrast of 1,355 sampled cockpit glyph pixels to 2.57:1. The regression
in `tests/ui.mjs` failed with the exposed panel. The dark backing now
covers all 1,944 tested background pixels. Independent Chrome checks on
the same approach measured 11.89:1 for all 1,355 core pixels and 10.02:1
on Pause.

* Native WATT `c710564` rebuilt the changed unit with five cache hits.
  The guest compiler rebuilt all six units in a fresh disk. All units,
  both links and the 54 test results for unit 5 matched. Source lint,
  `tests/ui.mjs`, `tests/assets.mjs` and 12 Haven wing tracks passed.
  The offline set and worker used 1,632,894 gzip bytes.
* Both readers preserved 149 previous saves byte for byte after a failed
  write and a successful retry. One changed checksum and one truncation
  per file per reader gave 596 rejections without changing the active save.
* Run `tests/haven-wings.mjs`, `tests/landing.mjs` and
  `tests/orbit-crane.mjs` with `node` and `--fixtures`. Serve the build
  and run `node tests/save-warning-browser.mjs`. Chrome 159 passed nine
  offline cases with 568×320 and 390×844 rotated both ways and desktop
  1280×720. The test seeds each flight once, denies only writes to
  `sunwake.flight` and checks the actual download. The 484-byte approach
  and both 9,540-byte exports matched the refused writes. Export kept
  the warning and previous slot. A successful local checkpoint cleared
  the warning. An ordinary offline reload restored the crystal and the
  crane order with nine ore. All four freight touch checks also passed.
* Independent checks covered an accepted import followed by a failed
  write, a rejected import, export, the final visibility change and cold
  recovery. A stale title in another tab could still overwrite progress
  on the older build. That is a separate successful-write conflict.

## B06 stale tabs

The local candidate `ec30d20` uses build `ffb992639e23c1fd` and Wasm
`1a0fc70b5b5bd41a4e4002933f74d4612fcf67bb4eca49c425c010231490f1d7`.
Use the two site fixtures from the preceding section. Run
`node tests/tab-recovery-browser.mjs` with the local server and Chrome.
The first tab loads the fixture once. Both tabs then use the same offline
origin and the ordinary browser save slot.

| First tab | Second tab checkpoints and closes | Expected first tab |
| --- | --- | --- |
| Title | Collect the crystal or order the crane | Continue with the new state |
| Driving or at the crane | Same actions | Keep the current flight, refuse a stale write and allow file export |
| Paused | Same actions | Resume the original session, export it and preserve the other tab's checkpoint |

On `6da3904` all six phone cases lost progress after a real storage event.
Opening Pause in the older tab changed one crystal back to zero or returned
ore from 9 to 12 and removed the crane order. On `96fca08` all six passed
on phones and six more passed at 1280×720. The exported active files loaded
with their original values. Each offline reload opened the newer state.

Independent checks also reproduced the loss in archived v46. Returning
from the Observatory could write stale bytes even without Continue. On
`96fca08`, the idle title picked up the newer checkpoint when the other
tab saved before or during the visit. The save stayed intact, but the
conflict alert appeared twice in the phone report and accessibility tree.
At 320 CSS pixels it occupied 48 pixels in a 24-pixel row. The focused
`--notice` run failed in all four cases. On `ec30d20`, each Pause page
showed one complete row before and after the download. The deck excludes
the current WATT notice by its actual text, including both error types.

The host compares the exact local value observed by the tab with the value
just before writing. A stopped clock can span several transactions, so a
tick comparison is insufficient. Only an idle title with no failed write
can adopt a changed checkpoint after WATT validates it. The game retains
its existing save format and one slot per origin. These checks cover writes
that finish in sequence. There is no lock spanning a simultaneous read
and write in different processes.

### Delayed notification and the first Continue press

The two-tab check also accepts `--missed`. It counts real storage events
while preventing the game from receiving storage and window focus events.
On `ec30d20` both active and paused games protected the second tab's save,
but both idle phone titles lost the first Continue tap. Unpack cleared
the action table between the press and the next render. The same issue
occurred with Enter in `tests/ui.mjs`.

On `b131b0b`, a title already showing Continue rebuilds that menu on
refresh before processing the input. If Continue is new, the previous
New Flight press cannot activate it. A failed write at the title now
says to continue before exporting. A 320×568 independent test returned
to the title with 9 ore in memory and 7 saved by another tab. The export
kept 9 and the offline restart loaded 7. A separate title showing 12 ore
in memory loaded 9 with a single tap despite both notifications being
withheld. Chrome 159 passed 12 cases with notifications and 12 with
both withheld, including keyboard input on the desktop.

The revised local build is `9c630d4069e36265` with Wasm
`2e0be35816ea7ad33517c8ad64a67c0dbb0bb2bf9cb7ec3bd1a90dda8fbea4d5`.
The six WATTLE units from the pinned C3 compiler matched the native
units and linked to this Wasm. The final unit passed the same 58
named checks in both runtimes. All 149 saved flights from `f039be4`
round-tripped byte for byte in both directions. Truncation and a changed
checksum produced 596 rejections without modifying the loaded flight.
Both pilots still needed to launch the Haven freight explicitly. A cold
mid-flight restore preserved the 4,109-tick journey and its single payment.

For the local upgrade test, package the candidate with archived v46
(`11000a7556c80f41`) as the previous distribution. The offline set and
worker totalled 1,633,559 gzip bytes. A missing dependency and six wrong
HTTP 200 responses failed installation. The complete worker waited for
both tabs, kept the delivery and an unrelated cache, then allowed two
offline starts. Chrome 159 and Node 24.24.0 matched the reference state
and event hashes at tick 120,000. These are local compatibility checks.

One desktop run stalled on the title after the loader disappeared. The
test could send Enter before the first frame drew a Continue control.
Both offline tests now wait for the real action before pressing Enter
once. All 37 checks passed on repeat, including the 24 two-tab cases,
nine failed-write and recovery cases, and four Haven launch checks. The
three crane cases returned to the title with writes still refused before
exporting. Neither the restored crane order nor the collected sample was
lost. The two-tab change was still local at this stage. The following
section records the subsequent combined regression.

## B06 freight receipts and the flight deck

The local combined build at `2f15e08` was `ff4c985414d6840f`. With
the pinned c710564 toolchain and both original recordings, a clean
`SUNWAKE_CACHE=0 npm test` finished in 9 min 36.613 s with exit 0.
The 126 commands logged 1,987 PASS lines. All 56 recorded outputs
verified. The six native units and six C3 units independently linked
to the same Wasm as `b131b0b`. Both readers accepted all 149 prior
checkpoints byte for byte and rejected each truncated or damaged copy
without changing the active career. The previous distribution was v46.
The 17-file manifest digest was
`26e33b45379ef1abd9da7204abe09e1a95d5f2ae78e22a03f1839cecf91c014c`.

### Two flights, one paid receipt

Run `node tests/flight-tabs-browser.mjs` with the local server. Take the
first job, fly out, deliver the five cells, select Haven, undock and
explicitly engage guidance. After 3,870 return ticks, stage that real
approach once. Pause tab A. Continue in tab B on the same origin and
wait until the freight is paid. Pause and close B. Resume A briefly,
pause, export its own flight and reload offline.

| Chrome 159 offline | First pilot, 320 × 568 | Second pilot, 568 × 320 |
| --- | --- | --- |
| v46 archived copy, stale checkpoint | tick 8,463, 2 CR | tick 8,460, 2 CR |
| `f039be4` stale checkpoint | tick 8,465, 2 CR | tick 8,460, 2 CR |
| `678ec30` preserved checkpoint | tick 8,668, 5 CR | tick 8,668, 5 CR |

Both controls lost the newer receipt. In the corrected run, both saved
receipts survived byte for byte, and both exports contained A's moving
ship and 2 CR. Each file replayed for another 400 ticks ended with
one payment and 5 CR. Check the bytes before replay. Comparing only the
final balances would miss the rollback. This tests ordered writes.
The storage read and write are separate calls with no atomic lock.

In another test B declined Jade's fuel while A took it. A's export had
1,500 units in the tank and 84,913 left in the depot. B's saved game
still had zero and 86,413. Four phone orientations kept both choices,
including repeated presses after closing the report. An independent
trial also confirmed that an older Jade tab could export its own flight
after a failed write while a newer Mist call remained on disk.

### Signal and warning together

Generate `berth-3900.sav` with `node tests/mayday.mjs --fixtures`.
Run `node tests/save-helm-browser.mjs` against the local server. Take
Jade's fuel with the optional signal available. Each trial starts with
a fresh profile. Only the flight write is denied in the failure cases.
At 568 × 320 with the 24 px save alert, Repeating Pulse covered 11 px
of the top edge of Thrust and part of left Roll on `2f15e08`. Tapping
5 px inside either button opened the signal and left fuel and bank
unchanged. A tap at the centre of Roll gave a false pass.

`678ec30` changes the short landscape layout only while the alert is
visible. The signal now clears those buttons by 4 px and the stick clears
the view controls by 6 px. Targets remained at least 44 × 44 px. Thrust
used one unit and left Roll changed the bank angle from
0° to 359°. Without a warning the original gaps stayed 9 and 9.8125 px.
An independent run checked the signal itself, both phone rotations and
640 × 320. In four held-input runs, including two fingers and a keyboard
with touch, a failed write at tick 1,800 left all 22 sampled states equal
to a separate replay. Release and cancellation ended the hold normally.
Chrome also passed the ten helm crops, nine failed-write cases and four
alert layout cases.

The local package `205733cd7ade524b` had 1,633,777 gzip bytes for the
offline set and worker. The v46 upgrade archive had 17 files, digest
`842960b8c987837331b130b1cd2669599e967509ee36285e0486e204db5f67ff`.
Run `node tests/rollout.mjs` with the previous dist, then set
`PRIOR_DIST` to that directory for `node tests/update.mjs`. The repaired
worker waited for both tabs and preserved the delivery, the unrelated
cache and two offline starts. The 503, 404 and eight incorrect HTTP 200
responses failed installation, including the previous active touch script
and stylesheet. The three-file legacy fixture retains its original scope.
With `node tests/replay.mjs --browser --firefox`, Chrome 159, Firefox 157
and Node 24.24.0 matched the reference state and event hashes at tick
120,000 after reload at 30,000 and warp changes at 60,000 and 90,000.
These later checks cover the layout and test changes. The full regression
above belongs to `2f15e08`. Neither local package was deployed.

### Repeated signal decisions

Use Chrome 159 offline with `node tests/pulse-repeat-browser.mjs`. Start
each pilot from the title, engage guidance and save at tick 1,801. Resume
once, open the optional signal and choose Decide Later, Dismiss, Keep
Private, Share or Return. Tap twice more at the same point and measure
the actual press times. On `678ec30`, eight of nine sequences disengaged
guidance. The ninth dismissed the receipt for a deliberate Share.

An independent first delivery started with 180 ticks of thrust and 30
of coasting before engaging guidance. At tick 1,797 the pilot opened
the report. One Decide Later led to docking at tick 4,397. On v46 and
`678ec30`, a second press at (406, 182) or (489, 182) on a 568 × 320 phone
hit Roll or Brake. Without further steering the ship struck the station
at tick 3,619 or 3,620. Power fell from 10,000 to 2,000. The hazard
warning had appeared 600 ticks before impact.

`b015f09` handles a repeated physical press on the replacement control
within 16 CSS pixels and 350 ms of the previous press. Both thresholds
are exclusive. A held second contact stays suppressed through release.
On 320 × 568, 568 × 320, 390 × 844 and 844 × 390 all nine sequences
kept the intended decision. The first run measured 18 intervals of
146.9–212.6 ms. The paused saves matched a single decision at the same
tick, byte for byte. Fresh instances reached Kestrel with five cells.
A new press after a pause took control. An independent check confirmed
that a separate immediate thrust input worked, as did a later roll
or brake. Scan and the rules for disclosure are unchanged.

The separate clean worktree at `b015f09` passed source lint against
the current baseline. On Node 24.24.0 with WATT `c710564` and both
verified recordings, `SUNWAKE_CACHE=0 npm test` finished all 126 commands
in 9 min 13.130 s with exit 0. The output contained 1,987 PASS lines.
All 43 Wasm files from `2f15e08` and the 149 saves from v46 and
`f039be4` matched exactly. Recompile all six units in an empty WATTLE
disk with the pinned C3 compiler. The units, linked game and 58 guest
checks matched. For each predecessor, both readers restored all 149
saves and rejected 596 damaged or truncated imports without changing
the active career. The guest and native game SHA-256 was
`2e0be35816ea7ad33517c8ad64a67c0dbb0bb2bf9cb7ec3bd1a90dda8fbea4d5`.

The local v46 upgrade package was `07a42c414a3b8c88` with 1,633,872
gzip bytes for the offline set and worker. The 17-file manifest
(`sha256sum dist/* | sha256sum`) matched the independent package at
`f076cebccbf20b0161b58be49052e1122637974728f9fa85baa2b87e88d54e66`.
The local upgrade waited for both old tabs, retained the exact delivery
and opened twice offline. The previous game survived a missing binary,
a missing dependency and eight mixed-version HTTP 200 responses. Chrome
159, Firefox 157 and Node 24.24.0 matched the reference state and event
hashes at tick 120,000. These checks cover the local package only.

The 15 Chrome runs on that package logged 86 PASS lines. They included
the nine pulse sequences, both Mayday exit and service tests, four
freight selections, two paid flights with stale tabs, the short-screen
hazard and signal tests, rover and works repeats, chart and crane focus,
emergency fuel, refused writes, two sets of tab recovery checks and the
mixed-input helm. Separate hybrid keyboard controls exposed a remaining
defect. On a touch device, Tab after Scan could move the canvas cursor
without moving focus to a visible button. Enter could then share the
report. In the freight confirmation, the large Cancel button could
stay highlighted while the smaller journal selected Undock. A second
test must verify the visible choice before activating it.

### Signal and freight focus

On a phone layout with a hardware keyboard, start a delivery, scan the
first signal and press Tab with focus on the page. In `b015f09`, the
invisible canvas selection moved to Share. The large buttons and
accessibility tree did not change. Enter shared the observation with
Kestrel, changing the private record from 3 to 4. A cold read confirmed
that choice. At the freight offer, the small canvas selected Undock
while the large orange button still said Cancel. Enter changed the
flight from berthed to manually released. The ship remained at rest.
On an explicitly focused native button, Space instead did nothing.

In `3005f27`, the first key restores visible focus to the current
panel. The native button and the two-choice journal highlight move
together. A release only activates a button after a new press there.
On the first attempt 18 of 20 checks passed. Holding Space through a
focus change could still activate Cancel. Preventing the key repeat
from arming a fresh target fixed both failures. A deliberate Space
held on Undock still produces exactly one activation.

Run `node tests/choice-focus-browser.mjs` after building and serving
the game. Chrome 159 offline passed 20 of 20 checks across both pilots
and 320 × 568, 568 × 320, 390 × 844 and 844 × 390. The same script
failed all 20 visibility checks on the control. Tests covered a second
press after cancellation, explicit undocking from rest, private and
shared reports, postponement, rotation during a held Space, cold
restoration and reverse traversal. The gameplay binary is unchanged.

An independent run on build `3fe9589ee996315a` confirmed five signal
cases, six freight cases and six Space controls. Moving focus before
releasing a key did not arm a replacement button in the signal,
journal, orbital or Mayday controls. A new held key shared or
undocked once. After a rotation, Shift+Tab could highlight the last
button without activating it. These are emulated viewports.

### Restart and review focus

At a completed first delivery, the restart question and the pilot
portraits replaced the canvas on the touch layout. On the v46 control,
two Tab presses moved the hidden selection to Start New Flight.
The picture and accessibility tree stayed the same. Enter twice started
Mara's flight. A cold read showed Mara's 412-byte first flight where Iris's
700-byte delivery record had been. The same issue reproduced on `3005f27`.

At 568 × 320, three taps at (132, 220) selected New Flight,
Start New Flight and Mara in that order. On the v46 control the taps
were 327 and 169 ms apart. At 320 × 568, 390 × 844 and 844 × 390
an intentional confirmation followed by one rapid tap selected a
pilot. A new launch writes the slot immediately.

In `3a979ec` the first Tab focuses Cancel. The second visibly
selects Export Save. The file matches the local checkpoint. An
activation held while changing panels cannot pick a pilot. During
a touch burst the new confirmation or portrait ignores a press
within 16 CSS pixels and 350 ms of the previous release. Cancel,
Export and Back remain available. A later deliberate tap still
works at the same point.

Chrome 159 offline passed all eight restart checks at the four sizes.
The old build failed all eight. Separate cold reloads after the bursts
kept all 700 bytes and all five delivered cells in four of four cases.
The desktop flight simulation and file format are unchanged.

The first burst guard used the press time. In a separate control,
a second finger contact lasted 486–500 ms, then a quick third press
chose a pilot within 143–150 ms of release. This still replaced the
old file in both orientations. `ec95fd7` restarts that interval at
lift or cancellation. The expanded `tests/restart-browser.mjs` passed
eight of eight against six on the first revision. A separate set of
four held presses kept all four careers. An independent run on build
`d23fac2887efcad5` passed ten cases including both cancellations,
a late repeat and immediate input at another point.

### Site Works review keys

Use the original `camp-unfinished.sav` from `tests/camp.mjs --fixtures`.
It has two paid modules and 120 ticks left on the first. Open Site Works
and Review Work. The review freezes construction. In both v46 and
`3005f27`, Tab and Enter could refund three ore while the picture and
accessibility tree stayed unchanged after Tab. A new order began at
120 ticks and lost the progress of the old one.

`0c3631b` routes arrow and keyboard choices through the visible
review buttons. The normal editor still uses W to select the next
plot. Chrome 159 offline passed 12 of 12 checks in
`tests/refund-focus-browser.mjs`. The control failed all 12.
Keep Building retained nine ore and the paid queue. A deliberate
refund restored twelve ore. Undo Last removed just the third,
unpaid plot. A separate reader checked the final saved bytes after
suspension. These checks cover emulated phone layouts.

### Title, pause, settings and rescue

With the touch deck visible, the title and pause screens hid the
canvas selection. At the title, Tab left Continue highlighted, yet
Enter opened Restart. In Settings, the same keys changed ambient
motion while Audio stayed highlighted. At the rescue question a
single Tab and Enter called a tug. The guided flight returned to
its departure point with a full tank. This is a separate action from
the freight offer. Compare v46 at tick 1821 on a 568 × 320 screen.
Before and after Tab the pictures were identical.

Run `node tests/menu-focus-browser.mjs` with the served package.
In `c9ebe29`, the first Tab selected Cancel. The ship continued under
guidance without spending a tow. Reverse traversal explicitly selected
Request Tow and Space returned the ship to its launch point once.
The test checked five units of cargo and one tow after a cold read.
The audio and motion controls kept focus while their labels changed.
Chrome 159 passed 12 of 12 offline checks at the four phone sizes,
compared with zero on `ec95fd7`.

An independent run at tick 1821 confirmed that Cancel continued the
approach. The two measured positions were 2268 and 2270 metres along the
route. A deliberate Request Tow returned to the origin and restored once.
Audio cycles through Off, Low, Medium and High. Two steps from Medium
mute it.

### Combined phone keyboard and touch checks

The local candidate `c9ebe29` uses build `6ff770bc5fec8a4a`.
The last public control was v46, build `11000a7556c80f41`.
This candidate includes the local Haven, save, radio and input
corrections. It has no publication decision.

On 26 December 2026 a clean Git worktree with compiler `c710564` and
the two original recordings ran `npm run lint:source` and
`SUNWAKE_CACHE=0 npm test`. The latter completed in 10m9.214s with
exit 0, all 126 commands and 1,987 PASS lines. The source baseline
held at 155 modules, 87 clean, 483 missing documentation entries and
94 missing inline tests. The 43 Wasm files matched the preceding
save and input build. WATTLE compiled six identical game units with
the pinned C3, passed all 58 tests in game-5 and linked to
`2e0be35816ea7ad33517c8ad64a67c0dbb0bb2bf9cb7ec3bd1a90dda8fbea4d5`.

The 149 save fixtures matched v46. With v46 and then `f039be4` as
the other reader, import and repacking preserved every file in both
directions. In each comparison all 596 truncated or altered imports
failed without changing the open career. Verification also covered
the saved state after a failed write, a conflict notice and a retry.

| SHA-256 input | Digest |
| --- | --- |
| Test log | `8d488510523d7297ca32b482a29fdc3116bcd3a91adac504631cf4253823a3f0` |
| 56 build files | `d860f029643a977ce54b206140c9b7e018647d42bb865a8d22ad91a936911292` |
| 149 saves | `6f753187a9ffb2be00104dd6199ae6cea6c75561200c92ccce93ee9af8154992` |
| 17 packaged files against v46 | `c7931db9527548b915e5c51ed874da34ad851650b0dc25ac3e8b882641ee8308` |

Recreate the manifests from the worktree root with
`sha256sum build/*.wasm dist/*` and `sha256sum build/*.sav`.
In the separate Git archive with the public predecessor supplied to
`scripts/package.mjs`, use `sha256sum dist/*`. Hash each manifest again.
The offline set and worker total 1,634,734 bytes with level 9 gzip.
An independent archive produced all 17 matching files.

The packaged game completed a local v46 upgrade. Both old tabs kept
working until the last close. Two offline starts returned the exact
last save. A 503, a missing dependency and eight wrong HTTP 200 responses
were refused, including both old touch assets. The repaired update
kept an unrelated cache. A separate rollout reproduced both offline
opens. The 120,000-tick replay matched the fixture state and event
hashes on Node 24.24.0, Chrome 159 and Firefox 157.

Run the browser scripts from the packaged Git archive with the saved
fixtures and the life, mayday and haven-wings fixtures. For each name
below run `node tests/NAME-browser.mjs`, adding `--missed` for the
second tab-recovery run. Use a fresh profile each time.

| Chrome 159 offline scripts | PASS lines |
| --- | --- |
| menu-focus, restart, refund-focus, choice-focus | 12, 8, 12, 20 |
| first-contract, preferences, pulse-repeat, radio-exit | 2, 2, 9, 8 |
| freight, flight-tabs, save-helm, aid-repeat | 4, 2, 4, 8 |
| rover-repeat, refund-repeat, chart-focus, crane-focus | 4, 4, 1, 4 |
| emergency-berth, save-warning, tab-recovery, tab-recovery --missed, helm | 4, 9, 12, 12, 1 |

All 21 runs finished successfully with 142 PASS lines in total.
The first attempt at the desktop preferences test timed out waiting
for the settings text after offline reload. A separate trace found
the expected audio and motion labels on all 16 reloads. The same
unmodified test then passed. This does not identify the cause of the
original timeout. In both v46 and this game, sending the first key
before the title frame creates its actions drops that key. The same
three Down presses and Enter can then open the Observatory.

An independent offline check confirmed Audio Off and Motion Off
through a cold start in both 320 × 568 and 568 × 320. In the idle,
paused and failed-write cases, the first tab retained its export
alongside the newer career on disk. A three-tap Mayday request did
not open the map. This covers sequential writes. The check and the
write to browser storage are still separate operations.

The desktop keyboard flight started offline in a fresh Chrome 159
profile. Enter transferred five cells at Kestrel. All five were consumed
by tick 4591. Selecting the Haven offer left the clock at 4611 and the
ship at X = 5600 m. A separate departure left the camera, fuel and
heading unchanged at tick 4715. Holding D turned to 132 degrees at rest.
F engaged guidance, T increased the tick rate and C allowed a coast at
−120 m/s. The tank reading held while X fell to 3324 m. After F resumed
guidance, the balance was still 2 CR at 199.47 m and −43.84 m/s.
By tick 8990 the ship was stationary at Haven with 5 CR and one freight
receipt. Pause, close, reopen offline and Continue preserved the file
and the 5 CR balance. The saved file had SHA-256
`e3c93d3d3f2a82479e68c5f3ebb4f69fe2d236489e4933338e97be47481f0f30`.

A separate calendar check found that the phone could still show
Cancel while the small canvas selected Confirm. A repeat at +2 Y
could advance from year 38 to year 40 in one gesture. This issue also
reproduced in v46. The checks above do not establish calendar safety,
physical device results or a public update.

### District clock and Return Log

Local source `92ccd0d`, build `5c40ce6d66461543`. Use the 700-byte
`land-berth.sav` from the landing fixtures, SHA-256
`97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8`.
In separate Chrome 159 profiles, install the package, disconnect and
check the file before Continue. Use Frontier and the district clock.
Reload normally after each decision.

| Input | Previous local build `6ff770bc5fec8a4a` | Corrected local build |
| --- | --- | --- |
| Offer to wait 50 years or pledge 2 CR, then Tab | Cancel stayed orange while the small canvas selected Confirm | The whole proposal and date appear next to a focused Cancel. Enter cancels with the previous file intact. |
| Repeat +2 Y in year 38 | The second press advanced to year 40, closing the pledge window | Year 38 and 12 cells until explicit confirmation, then year 40 and 10 cells |
| Return Log, Tab, Enter with 5 CR | The orange Pin Skyline button had no keyboard focus. The light cost 2 CR. | Pin Skyline has focus and leaves 5 CR |
| Repeat Pin Skyline or Co-fund in place | The next payment went through | Pinning is free. Co-funding leaves 3 of 5 CR. A fresh supplier decision leaves 2 CR. |
| Double-click the center of the desktop funding button | The second click signed the supplier too | The two 282 × 22 regions start at y = 214 and 242, leaving six virtual pixels between them |

`tests/calendar-input-browser.mjs` covered 320 × 568, 568 × 320,
390 × 844 and 844 × 390. All twelve cases failed on the old package.
The new one passed all twelve, including a held Space with a focus
change, a deliberate second press and an ordinary offline reload.
The old +2 Y repeats arrived 166–176 ms after release.
`tests/harbor-input-browser.mjs` covered eight touch cases, three
keyboard cases and one desktop mouse case. The old package failed all
twelve before the first separate supplier decision. The new one passed
all twelve after correcting the keyboard test to move back from the
last button with Shift+Tab. Forward Tab can move to browser controls.

The ordinary district and charter tests retained both supplier prices,
shutdown, the freight bonus and the pinned skyline. Only game unit 1
changed from the preceding six native units. The linked Wasm has
SHA-256 `31446b640a3c8649946d5a9ee2afa06a8308b1145d573725c27c38d9554eb6ef`.
The source check removed only the resolved documentation finding for
`$legacy_draw`.

Independent checks on `92ccd0d` covered 20 offline decisions and 18
unchanged files from `c9ebe29`. Repeats at 151 and 163 ms left the year
at 38. Confirming separately produced the same year 40 as two annual
steps. The two desktop funding clicks at (477, 226) left 3 of 5 CR.
Selecting the supplier at (477, 252) left 2. At years 11, 12 and 13,
the separate supplier costs were 1, 3 and 3 CR respectively.

### First delivery controls

On Chrome 159 offline, a rapid repeat of Accept could also release the
ship. The archived v46 interface and `92ccd0d` reused the same point.
The pilot still had five cells, zero speed and a full tank. An idle
ship therefore concealed the difference. Compare the berth and velocity
after six ticks of thrust, then load the saved flight in a new instance.
A moored ship stays still. A released ship reaches 0.5 m/s and moves
0.025 m. The trip to Kestrel still requires flight.

`tests/initial-berth.mjs` presses the actual desktop rectangle on both
pilots. It tries a second press before redraw and after zero, eleven or
45 ticks. All eight old cases launched. The separate rectangles and the
check for a retired WATT frame keep the new ship docked. From the loaded
checkpoint both explicit mouse departure and keyboard departure give the
same bytes. Six hundred idle ticks after departure leave the ship at rest.

The first fix in `e2e9648` passed ten center and departure cases across
four phone orientations and 1280 × 720, but missed two touch transitions.
`tests/cargo-repeat-browser.mjs` measures the time from the first click to
the next press. The old build failed all eight trials at 161–182 ms.

| Action | Before | Expected result |
| --- | --- | --- |
| Accept near its right edge, then move 10 CSS pixels right | Undock at all four sizes | Five cells aboard, still docked, including after reload |
| Transfer twice, 320 × 568 | Unexpected save download, no scene change | No download |
| Transfer twice, 390 × 844, 568 × 320 or 844 × 390 | Pause opened while processing | Stay in the berth with five cells at the mill |

The two home controls now have at least 16 CSS pixels between their
facing edges. A nearby repeated press during the first contract has
to match the changed phase to be filtered. The guard uses the existing
limits of less than 16 CSS pixels and less than 350 ms. All eight
cases passed. After pausing on purpose, a new document read the same
saved bytes offline. The mill consumed all five cells once. The path
does not edit a saved state, force a tick or start guidance on loading.

### Title readiness

Chrome 159, offline reload, `node tests/startup-browser.mjs`.
The title should accept a menu choice as soon as the loading notice
disappears. Both with a regular draw and with only the first draw held,
`af58149` removed the notice with zero WATT actions at 1280 × 720
(HD and Classic) and zero visible touch actions at 320 × 568 and
568 × 320. In the delayed desktop case, the first Down key disappeared.
Two more Down keys and Enter opened Observatory rather than Settings.
The touch test waited for a button, so only the readiness check failed
there. This test does not identify the cause of an earlier timeout.

Keep the notice until WATT has drawn the first frame and the touch
controls have been built. All four cases now pass in both timing
conditions. The title advertised four WATT actions and, on phones,
six DOM buttons. Settings opened in every case and no flight was
written. The separate preferences test retained Audio Off and Motion
Off and passed the denied-storage comparison.

### Touch adjustment at Haven

The eight relative positions above passed on `af58149`, but a separate
replay of the original absolute coordinates still launched the ship.
Increasing the gap alone did not prevent it. On Chrome 159 at 568 × 320,
the finger lifted at (469, 206). The browser moved the click to (459, 206).
The next press at (479, 206) was 10 CSS pixels from the lift and 20
from the click. On `25cbcf8` that was enough to launch with five cells.

Run `node tests/cargo-repeat-browser.mjs --gap` on a local server.
The first delivery now compares the next press with the matching physical
release when available. The old 174 ms pair launched. The new 163 ms pair
stayed docked, including after offline reload. A separate press on Undock
still worked. The game rules and save format are unchanged.

### Checks on the combined input and cargo candidate

The separate local revision `addd889` built `0292b06d11b3265c`. Production
remains at Sites v46. The alpha includes the earlier Haven return,
recovery, calendar and keyboard changes. It is separate from the
16-file Haven candidate `f039be4`.

* Node 24, pinned WATT `c710564`, both original WAV files. Source lint
  kept the baseline at 155 modules, 87 clean, 482 missing documentation
  and 94 missing inline tests. One clean `SUNWAKE_CACHE=0 npm test` finished
  all 127 commands in 9m30.805s, exit 0. The log had 1,995 PASS lines.
* All 56 outputs checked. Native and C3 agreed on all six production
  units, the linked Wasm `4a2f48215eea6ee3daa9c7123713e75581d4a19c387c6e7157856da4ad4c0a2e`
  and the six extra test units. WATTLE ran 58 cases from unit 5.
* A comparison with `c9ebe29` first flagged ledger-4. The compact
  compiler input balances units by size. The 119-byte air_rate function
  moved from ledger-5 to ledger-4, leaving a stub in the old unit.
  Its bytes did not change. Independent decoding found only stationView,
  legacy_draw and pointer changed. Both test links produced
  `ac0dbd3f6d2d234df01912164c1ae8063c5b70a00f4d5742799f9c1e2a2e2163`.
* All 149 v46 fixtures matched. Cross-reading the new files against
  v46 and separately against `f039be4` preserved every byte in both
  directions. Each reader rejected 149 truncated files and 149 files
  with a wrong checksum without changing its prior active flight.
* Independent packaging from Git with v46 as predecessor matched
  all 17 files. The SHA-256 of `sha256sum dist/*` was
  `dae687544af2148e7bd56c3b1f7da6e10967574288732a18ea60a646fff4d20d`.
  Gzipped active assets plus worker took 1,635,658 bytes. Independent
  Chrome tests passed three rollout checks and eleven update checks.
  The four delayed first draws exposed working controls when the loading
  notice disappeared.

### Workshop, register and contracts

Use a keyboard with Chrome's touch layout. Generate the saves with
`node tests/shipyard.mjs --fixtures` and `node tests/register.mjs --fixtures`.
Run `node tests/yard-focus-browser.mjs` on a local server. The first Tab
enters the actual controls. Pressing Enter or Space uses the outlined
button. The workshop quote must scroll fully into view before purchase.
The markup and focus routing belong to the browser. WATT supplies the
actions, prices, balances and contract effects.

On `addd889`, Continue to Frontier, the shipyard and Ship Design from
the saved berth. After each of the following touch paths, keyboard focus
was on the document body. The WATT cursor could change inside a clipped
or entirely hidden view. The large buttons stayed in place.

| Path | Old result | New first visible choice or outcome |
| --- | --- | --- |
| Select Hull or Mount, Tab five times, Enter | Built the draft. Landscape spent 2 CR and 3 ore. Portrait spent 1 CR and 1 ore. | Paint. All 3 CR and 12 ore retained |
| Proposed keel, two Tabs, Enter | Bought a hull for 4 CR and 6 ore | Back. All 8 CR and 29 ore retained |
| Open Transfer, Tab, Enter | Sold the second hull for 3 CR | Cancel. Both hulls retained |
| Armed ship, Contracts, Tab, Enter | Started a raid | Escort highlighted, then escort started |
| Same board, Tab twice | Enter then joined the police | Raid highlighted. One more Tab selects Join Police |

At 320 × 568, 568 × 320, 390 × 844 and 844 × 390, verify that the
focused choice has a visible outline, fits and accepts an input at its
centre. Compare explicit Build, Transfer, Escort, Raid and Join Police
against direct commands in a separate Wasm instance at the same berth
tick. Reload offline without staging the save again. The sale control
needs dark text on the amber focus background. Moving to Cancel while
holding Space must not complete the sale.

The first local fix stopped the invisible command. It also exposed
a mixed input problem. In the old held-quote exercise, pressing Enter
now highlighted Hull, leaving the Cutter quote at 1 CR and 1 ore.
Lifting the finger bought it. The failing assertion said “Manta”,
but the saved configuration was 64, the ion-equipped Cutter. Inspect
the quote and the purchased parts separately. With an actual change
to Manta the price is 3 CR and 4 ore. Return to Cutter and back to
Manta while holding Build. Neither the old quote nor its replacement
may commit on release. The test also checks that changing focus
before a purchase retires the held press while a normal deliberate
tap still works.

Run `node tests/shipyard-browser.mjs --offers` and
`node tests/register-browser.mjs --mouse --edges` for the touch paths
after preparing the fitter fixture. The separate desktop checks are
`node tests/shipyard-keys.mjs` and `node tests/register-keys.mjs`.

A mixed-input control at 568 × 320 initially kept the receipt intact
but focused a different weapon on release. The keyboard moved the view
by 29 CSS pixels from scrollTop 156 to 127 between the press on Build
and the lift. The browser then dispatched a mouse click to Mount.
On the retired touch only, cancelling the compatibility click at
touchend left Hull selected. The other fifteen held controls retained
their selected choices as well. A fresh tap can still build or transfer.

Local build `307797706fc4dae4` passed the 40 Chrome 159 offline
checks. Independent review repeated the 29 px scroll and confirmed
the visible and accessible focus on Hull. The 1,344-byte career stayed
identical. Independent controls included cancelled touches and deliberate
commission, transfer and raid. The game Wasm matched `addd889`.

### Kite workshop and fairing controls

At Haven, test the Kite with the Kestrel manual, 6 CR, 30 ore,
no patches and inspection due. The shipyard offers a 1 CR service
and a 2 CR refund for selling the fairing. These are different orders.
An inspection restores full thrust. Selling the fairing removes it. Check the actual debit and the installed equipment.

* Run `node tests/fitters.mjs --fixtures` to earn `fit-haven.sav` and
  compare four cold receipts from the same starting flight. The pointer
  check in that test repeats the original click on the previous hit table,
  after a redraw and after another 500 ms. Verify the following price
  remains available at its own position.
* Run `node tests/fitter-browser.mjs` for repeated clicks, touch, long
  second presses and cancelled touches. Stage the file once at
  document start, verify it before Continue and use normal persistence
  on the offline reload. Compare a separate direct command at the same
  berth tick with the full saved state.
* Run `node tests/yard-focus-browser.mjs --refit` after also preparing
  the register and shipyard fixtures. Verify the first key visibly
  selects a button. Holding a quote while moving to a different button
  cannot accept it on release. Check the refund separately from paid
  service and test an unaffordable Kite against a Rook that fits in
  the remaining budget.

The same 9,540-byte career on `cc35efe`, `addd889` and v46 put all four
paid actions at the same desktop coordinates. Repeated clicks at
(173, 326) could train a fitter, build the jig, make two patches and
use one for immediate service. The browser comparison against
`cc35efe` failed all 11 original checks. Nine cases charged another
order and two left the workshop. The separate keyboard and held-touch
comparison failed all 24 cases. At the first service prompt, Tab then
Enter sold the fairing for 2 CR, leaving 8 CR. The visible large button
had offered inspection for 1 CR.

The new rows use y=282 and y=315 in the 640 by 360 hit table.
A byte comparison with `addd889` identified a single changed function,
`fit_draw`, at index 711 of 2,009. All other Wasm sections matched.
The input fix uses the same phone repeat limits as first freight.
Keyboard input, a different position and a fresh press remain available.

The first candidate `deb2fe760fe9d1ea` passed the centre tests but
failed the physical edge. Chrome adjusted the click from y=289 to
y=284 on a 320 × 568 phone. The following touch at y=304 arrived
within 15 CSS pixels of the lift, but 20 pixels from the click.
It spent 3 ore on a jig. At `22971813bd990340` the same gesture
150 ms apart retained 30 ore. A separate 16 px press 145 ms later
in the paired control purchased the jig. The 13 offline mouse and
touch checks and all 24 keyboard or mixed-input checks passed.

The approach to the bench had a separate problem. At the bottom of
Kite Workshop, a touch at y=222 followed by another at y=230 bought
training on the 568 × 320 screen. With a trained crew on 844 × 390
the second touch bought a jig. The delays from lift to press on
`22971813bd990340` were 187 and 144 ms. Both extra orders persisted.

At `adfa9fd832ad67f1`, both 8 px repeats kept the opening save
byte-identical through offline reload. The delays were 184 and
148 ms. All 15 cases in `tests/fitter-browser.mjs` passed, including
the separate 16 px press and intentional later purchases. The
Kestrel notice check now verifies the manual receipt twice before
an intentional return. The old script tapped Back at the point where
it had just requested the manual. The repeat stayed at the receipt.
All four phone sizes and the desktop notice control passed.
The same package passed all six register checks with `--edges --mouse`
and all 24 shipyard and workshop focus checks with `--refit`.

## Radio confirmations and contract entry

The local comparison used Chrome 159 offline on two portrait and
two landscape phone layouts. The current game and the control
`e117846` used the same `ca3c9099` Wasm. Run
`node tests/radio-choice-browser.mjs` after packaging. The test
flies to Kestrel, transfers five cells, resumes from the actual
berth and flies three branches. The Haven approach stops in
alignment without clearance. Coast and Cape start with their
respective permits 200 steps into a guided descent.

On the control, No Permit followed by three Tabs and Enter
forced docking. The large Request Berth button remained highlighted.
The ship lost power, took one hull fault and paid one credit.
With a surface permit, Tab and Enter on the warning released
the filing and stopped guidance. No large button had keyboard
focus in these cases. There was also a distinct touch path.
In both 320 × 568 and 568 × 320, a second press 15 CSS pixels
from the first crossed the gap and confirmed all four warnings.

In `1c579664bf46a64e`, all 48 offline cases passed. The first
Tab selected Back. Three Tabs on the berth warning selected
Request Berth. Arrow Up could still select Force Dock, now
outlined before activation. Focus changes left the paused clocks
and stored career untouched. The test also covered a change of
selection during a held touch and rotation during a held key.
All eight 15 px repeats retained the warning. The paired 16 px
presses and a later deliberate confirmation still worked.
Each outcome matched a separate Wasm replay to the same tick
and survived an ordinary offline reload.

Run `node tests/yard-focus-browser.mjs --opening` with the register,
shipyard and fitter fixtures. After scrolling Ship Design, the
Contracts button can occupy the position of Raid at (458, 241)
on 568 × 320 or Enlist in Navy at (682, 311) on 844 × 390.
On the control, four rapid sequences committed a second choice,
including a long hold and a cancelled hold followed by a tap.
The unarmed pilot could not raid. The new package passed all
five checks. A later choice still produced the exact encounter
or service record, checked again after a cold start.

## Local release check · 27 December 2026

Build `1c579664bf46a64e` fixes unintended departures and orders,
keeps the active choice visible during keyboard and touch changes,
and warns before older tabs can replace a newer save. The flight
view keeps the departure attitude during ordinary freight selection.
Nearby rocks now depend on the passage as well as the system.
The home route retains its original field. There is no save migration.

| Item | SHA-256 |
| --- | --- |
| Source commit | `82ac4295576c41073c5ef1cda9dd1ab6a6224881d1777e99080682527e6bd2ef` |
| Source tree | `1c435123cb3301efb39e765d845dab452e8e59fee1632ea6a0a42133e7964d22` |
| WATT c710564 tool manifest | `8550448a85b3a8625e3cd685ae208ea1b69b9333ba1549cd843e630b9f7c9a7a` |
| Game | `ca3c909977fc4232db972aebe901bd0b5ccb82b69b916c06682487768f9858bb` |
| Test ledger | `2fe94110850eddcb149ac0295b561837c6d3cee3b93308db385fd42e5268792d` |
| Full log | `092ce2026207e881386c560df93b95d8a76cc4da2d702a8b6ad09e58fb865a78` |
| 56 build outputs | `769c702e9f132ebf4a23082af183928b3d0b2023fc1c4baee22ee03fb503e768` |
| 149 saves | `6f753187a9ffb2be00104dd6199ae6cea6c75561200c92ccce93ee9af8154992` |
| Public v46 input manifest | `988ba5d57dae53b2585cf06a98a1cea356dd33876f7e58d69e967d5d207d0a55` |
| Packaged 17 files | `6656cebdcccbb902e5a2191ed35d78a40b99218cd32168eaf3868e92796b8eea` |

On a clean checkout with Node 24.24.0, verify the pinned compiler
and two approved recordings, run `npm run lint:source`, then run
`SUNWAKE_CACHE=0 npm test`. The 127 commands exited successfully in
10 min 25.615 s with 2,008 PASS lines. The source lint baseline still
contains 481 missing contracts and 94 inline test gaps across 155
modules. Use `sha256sum build/*.wasm dist/*` immediately after the
suite for the 56 outputs and `sha256sum build/*.sav` for saves.

WATTLE C3 matched the six game and six ledger units and both
relinked binaries. All 58 guest checks passed. Compared with
`addd889`, only `fit_draw` at function 711 changed in either
binary. Its body grew from 248 to 257 bytes.

Both directions of the save comparison with v46 passed for every
file, including conflict and retry displays. A damaged last byte
and a missing last byte each failed without replacing the active
career. This gave 596 rejections across the two readers. The same
comparison passed separately against `f039be4`.

Package from the clean source archive with the checked game,
approved recordings and the verified v46 dist as predecessor.
The manifest is the digest of `sha256sum dist/*`. The compressed
offline set and worker took 1,636,270 bytes. Independent local QA
matched all 17 files, both links, the save comparisons, the v46
upgrade, four startup checks and 26 targeted offline tests for
radio, contracts and shipyard actions.

Chrome 159.0.8154.112 offline, 1280 × 720, fresh keyboard career.
After the five-cell delivery, selection and the freight preview
both showed tick 4605. Explicit Undock left the ship motionless
at X = 5,600 m at tick 4708. D turned it to 132° without moving
the ship. F started assistance. At tick 6578 after C, the pilot
coasted at 120 m/s, X = 3,332 m, with unchanged fuel and velocity.
After re-engaging guidance, the balance was still 2 CR at 199.47 m.
At tick 8975 the ship was stationary at Haven with 5 CR and one
completed trip. A new offline page read the identical paused save
and resumed the same paid flight. Node 24, Chrome 159 and Firefox
157 independently passed the 120,000-tick replay fixture.

This was a local checkpoint. The public deployment remained v46.
The later Research Works keyboard check reproduced an older issue
on this build as well. Keyboard navigation could select a different
lab agreement from the one highlighted on the phone.

## Flight, surface and input integration · 27 December 2026

Local candidate `9c5bbda791271d1f` combines the tested freight and
storage changes with the ordinary journal departures, physical rover
journeys, visible return controls, Wisp retargeting and title warning.
It also protects a newer choice when a file import finishes late.

| Input or product | SHA-256 |
| --- | --- |
| Source commit | `d92dc20b0e24c1dc05d46a50583ca2e8ce37ddeb811eed9c4a5e135b05ca27e0` |
| Source tree | `edab6537a5af59d56d328c2de17905ac88118278ae8e5f7e1fefb825ef8fdcf6` |
| Pinned WATT c710564 manifest | `8550448a85b3a8625e3cd685ae208ea1b69b9333ba1549cd843e630b9f7c9a7a` |
| 418,745-byte game | `04a22fa707ce01b564dcb9382f76deec83f74f47419b6edff6e5e6c4c4929e92` |
| Ledger | `8835b95c13c9d57f118154255f0af23cca50aa3468b5c0460057fe73727c3bf1` |
| Test log | `3391b5b3241332d1ed2e6015dc72541e9d8431867b919364f276b17c7ae7d04e` |
| 56 build and browser products | `f11f66c925984fea0a4d30f4ab8eddb5f26eb76af4fac6fae49c9cbbd2481c0e` |
| 149 saves | `6f753187a9ffb2be00104dd6199ae6cea6c75561200c92ccce93ee9af8154992` |
| 13 current dist files | `29a9e24f6e7d675c4408392ff3b4f1a815c30b7e40427a17e1442fb86f19581c` |
| Verified v46 predecessor | `988ba5d57dae53b2585cf06a98a1cea356dd33876f7e58d69e967d5d207d0a55` |
| 17 packaged dist files | `b398db331c8594a85dd649d8c0ef953d576accce5c45fc45ae21a028609483b4` |

From a clean source tree without build products, run `npm run lint:source`
and `SUNWAKE_CACHE=0 npm test` with the pinned compiler. Node 24.24.0
passed all 131 commands in 9 min 17.404 s. The log contained 2,015 PASS
lines. Lint matched the tracked allowances. It still reports 470 missing
contracts and 90 missing inline test entries in 154 modules. A clean
WATTLE disk reproduced each of the six game and six ledger units,
both links and 58 named game checks. Use both approved sound inputs
and the verified v46 dist when packaging the source archive. The
manifest hashes are over the output of `sha256sum dist/*` in each
package. The active offline set and worker took 1,635,236 gzip bytes.

Compare all 149 pinned v46 saves in both directions. Each matched
exactly. Flipping the last byte or truncating the save produced 596
rejections across both readers, each preserving the active career.
The same comparison passed independently against `f039be4`.
These 149 controls contain no retired grid record. Run `tests/rover.mjs`
with `FIELD_ROVER_CONTROL` pointing to the v46 Wasm and
`FIELD_ROVER_FIXTURES` to its pinned saves. A real old grid journey
was rejected. Ten physical Coast and Cape checkpoints reproduced every
save byte and every 640 × 360 RGBA pixel. The 92 retired bytes remain
reserved. No conversion, replacement reward or alternative world was added.

In the integrated layout Back is pinned above the list. Hold an order,
navigate to Back, then lift. The button moved outside the former focus
listener, so pending input now belongs to each real button. Another
failure on `7ec90fa` left Cancel highlighted during a held Undock and
launched on release. The common decision handling now retires that
press. Use `tests/freight-browser.mjs --hold` with and without
`--routes` for the four home layouts and five story departures.
The entry regression for the Kite workshop now measures the new position
of action 1050. At y = 222 the preceding Inspect action occupies the
old test point. Verify the actual pointer targets 1050 and 1052 or 1053
eight pixels apart before asserting that opening the shop costs nothing.

### Player changes and compatibility

Selecting freight now previews the job at Kestrel. Cancel keeps the
ship at its berth. Choose **Undock to Haven** to release, then steer
and apply thrust or press **F** for guided flight. The return job
reserves a berth. The other station awards the three credits on arrival.
Nearby fragments use stable placements for each passage.

**Land / Drive Rover** now uses the 3D terrain on Coast and Cape.
The stepped fieldwork activity is retired. A career containing its
old grid record cannot continue in this version. Keep an export from
the older version. The game must preserve an unreadable local save
before replacing it. The browser backup is local to the same origin
and profile. It does not convert an old grid visit into a 3D journey.

Return controls stay available above long lists. Choosing another
action while holding a confirmation cancels the old press. A save
failure leaves the current flight available for export. Use one tab
for play. If another tab saves a different flight, export your own
copy before reloading.

### Save file choice and completion order

Use `node tests/import-order-browser.mjs` after the landing, shipyard
and fitter fixture generators. Load the starting file only on first
navigation. Leave the service worker in control while offline and allow
normal persistence on every reload. The test pauses completion of
`File.arrayBuffer()` after the browser has read an actual file. It does
not edit the file, the Wasm instance or the simulation clock.

On `4e398d6` one unopposed slow read restored the intended pilot.
Five older reads also resumed the unwanted ship after the pilot had
made another choice. One example started at Settings with a 700-byte
berth save, selected a 9,540-byte ship with 30 ore, then exited,
continued the original flight and paused. Delivering the older result
left Pause and loaded the 30-ore ship. Choosing a 24-ore ship while
the first read was pending also lost that choice.

Each picker opening now owns one import. Leaving its menu retires it,
even if the pilot returns to the same menu or the file bytes have not
changed. The browser checks the request and the current storage slot
before it hands bytes to WATT. A superseded failure cannot display a
warning on a newer choice. WATT still validates the bytes. A new
selection can still deliberately replace the current flight.

A first fix in `2caaaf5` passed the six original controls. When an
idle tab read a file in Settings and another tab saved a pilot, the
first fix could ask for a Continue action that was unavailable. The
local copy in the other tab survived. In `d92dc20` WATT determines
where Back leads. On return to an idle title the browser checks for
a newer valid flight. On return to Pause it keeps the original
in-memory flight available for export and warns about the conflict.
Exercise both ways back from Settings. Check a blank title, an
unreadable checkpoint with its exact backup and a valid earlier
checkpoint. A new picker with a truncated file must also cancel the
older read. These checks cover ordered interactions. They do not prove
a lock across truly simultaneous browser processes.

### Return to Haven from a clean browser profile

Use Chrome 159.0.8154.112 offline at 1280 × 720, a fresh local profile,
the default founder and a normal keyboard. Deliver the five cells, transfer
them and wait for production. From Kestrel use the journal to select
Freight to Haven and confirm the explicit departure. On this run the
journal and preview both reported tick 4604. The preview left the save
unchanged. At tick 4707 the controls showed manual flight. The ship
was stationary at (5600, 0, 0) m. The 12 camera values, attitude, fuel
and free balance matched the docked view.

Hold D to turn, then release and press F. Use T to choose double speed
in the belt. Press C to coast, then F to resume guidance. The table
records observations before capture. The simulator continues during
capture and these numbers are not a scripted timetable.

| Observation | Ship tick | X, m | Speed, m/s | Heading | Free credits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Preview | 4604 | 5600 | 0 | 0° | 2 |
| Manual turn | 4835 | 5600 | 0 | 132° | 2 |
| Acceleration | 5392 | 5349.75 | 54.80 | 180° | 2 |
| Belt | 6496 | 3496 | 120 | 180° | 2 |
| Coasting | 6581 | 3326 | 120 | 180° | 2 |
| Approach | 7782 | 978.95 | 97.02 | 180° | 2 |
| Final | 8446 | 199.47 | 43.84 | 180° | 2 |
| Docked | 8975 | 0 | 0 | 180° | 5 |
| Offline Continue | 9006 | 0 | 0 | 180° | 5 |

A separate unchanged save at Pause had SHA-256
`54a8ba9a45775772b7ef20828d0b6d4156bee8e419dbae041ddc4812dca126e8`.
Close the page, reopen from the service worker and compare the stored
bytes before Continue. Check one paid delivery afterwards. Separately,
`node tests/replay.mjs --browser --firefox` matched both reference
digests at tick 120000 in Node 24, Chrome 159 and Firefox 157.

For the matched flight comparison use the Haven and Echo checkpoints
at ship tick 6447, X = 3,008 m, Y = Z = 0 m, heading 180°. Read each
save in v44 and in the candidate. Verify the 12 camera values and
the save before and after the frame. Count depth samples between
312 and 326 m at columns 497–530, rows 125–156 inclusive.
The v44 views shared all 690 samples. Haven kept all 690. Echo kept
none there. The fixed-time parallax control at tick 4551 measured
3, 5, 8 and 17 pixels across the home fragment at X = 5,600, 4,320,
3,400 and 2,800 m. The distant limb moved from column 377 to 381
when looking the other way across the full route. These measurements
describe the current local frames. A common frame for separate sectors
and a continuous transition from a berth to lander orbit remain open.

### Independent local checks and limits

A separate package reconstruction matched the 17 files, both module
links and the 149 reference saves. Independent offline Chrome 159
checks passed 34 cases with 48 image comparisons, three rollout checks
and eleven update checks. Two existing v46 tabs could finish before
the new worker took over. Interrupted and incorrect downloads left
the previous version usable. The old 240 and 243 control saved a
real grid excursion in v46. The new warning survived startup and
backing out of pilot selection. Replacing the career archived the
original bytes once. Verification covered the charter exit at 930,
a held Undock, pinned Back, coastal rover return and Wisp on both
sides of the planet. On one untimed startup the first status read
Online only. Both repeated offline launches showed Offline ready
without input and the original stored bytes were unchanged.

Additional checks on the same local package passed ten file ordering
cases, five title layouts, 28 research cases, both stale freight tabs
and 48 radio choices. These checks do not certify every menu. A
subsequent keyboard test at 320 × 568 measured Build action 1016
at y = 524.0625 to 568.0625, missing the strict viewport bound.
The price text ended at 561.0625. Separately, in Lumen, Tab could
highlight New Spine in the preview while the phone still highlighted
Convert 3 Docks. Enter saved the former. Keep these cases as follow-up
controls on the combined layout.

This archive was checked locally. Public v46 remains the last
verified deployment. No deployment, hardware benchmark, novice trial
or simultaneous cross-process storage guarantee follows from these runs.

## Lumen Dock and workshop focus

27 December 2026. Local candidate `0b9eb42234c4f854` built from `462edf7`.

**Player change.** On phones with a keyboard, choosing a Lumen Dock
project highlights the matching button and drawing. To commission
New Spine, move to its button before pressing Enter or Space.
Returning to Back while holding an offer cancels the press.
Consecutive build steps and ordinary work days still accept repeat
taps. Once the controls change, give the next offer a distinct tap.

**Controls.** Use the 700-byte berth from `tests/landing.mjs --fixtures`
with SHA-256 `97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8`.
In Chrome 159 offline, continue and use 99, 108, 294, 295. With v46
and `d92dc20` at 320 × 568, Tab moved the preview to New Spine.
The large native button still highlighted Convert 3 Docks. Enter
saved a 105-unit, 24-day project despite the visible 60-unit, 15-day
choice. After the change, Tab reaches the first native button.
Test with `node tests/yard-focus-browser.mjs --lumen`. Inspect the
actual WATT action, the visible focused button and the cold save.
Hold 401, focus the pinned Back control, release and verify that
the grant remains unspent.

With the same starting save, choose 400, three 402 steps, 403 and
three 406 steps. The day-four SHA-256 before letting the berth clock
advance is `190f073a21d6583c92b1df3d930e36dcd208f20f8db5b0cdf8cd1511e602e033`.
After reopening the menu the next 406 exhausts the water. In
`af862d2` another tap in that spot automatically hired the tanker.
The day-six flag persisted through a restart. The immediate credit
balance was unchanged, but the eventual fee was two credits.
Compare the final payout with the ice supply option at the same
compute setting.

Use `node tests/yard-focus-browser.mjs --grant` with the normal
service worker controlling the page. Eight negative controls on
`af862d2` advanced to the wrong action. They covered 400 to 402,
402 to 403 and 406 to 407. Four rapid repeats of the unchanged
402 and 406 commands worked. The new host uses the same press
handling as other offers, leaving the choice and pricing to WATT.
Check both an immediate repeat and a later deliberate order, then
reload offline and compare the entire saved file.

### Local release evidence

| Check | Result |
| --- | --- |
| Source revision | `462edf7d5b4e51167dc6ff2820d28b541027849aed577a21b93a92d8c8423c83` |
| Tree | `b4324bcb1f86ab76d8b94dc4613ccf6ae54c77223f45fd2616bbef5a848b917c` |
| Uncached log | `457242b60d4f8fd8408569a76a58c69169645ad796a4e87c23e79e8af3f62006` |
| 56 files | `24f2bf09a053e02d00e32657333e63959ce9877252076af6e9418dd305e2c5c7` |
| 13 active files | `6e7cbda03346d023c604e80bed05e6b55cdf76f10525f4b7f062b2054cfd2139` |
| v46 plus current, 17 files | `4905629a0b02566bae676a94039464666bc90b3d12a311f40afc6d074e61f295` |

With the same WATT c710564 inputs as the preceding check, a fresh
`SUNWAKE_CACHE=0 npm test` on Node 24.24.0 completed all 131 commands
in 9 min 19.137 s, with 2,015 PASS lines. The tracked lint allowances
were unchanged. All 43 Wasm outputs and 149 saves matched `d92dc20`.
Only the browser input and layout source changed in the game.

The clean WATTLE run reproduced six game and six ledger units,
both linked binaries and the 58 named checks. Reading all 149 saves
in both directions with v46 passed. Each reader rejected both a
short file and a changed checksum for every save, leaving the active
career intact. The same test also passed with `f039be4` as a separate
control. Ten physical Coast and Cape checkpoints retained the full
frame and save. In the matched v44 flight at tick 6447, all 690
near-field samples remained on the Haven route and none appeared
in the same depth band on the Echo route.

The v46-compatible package contains the current 13 files and four
prior dependencies. The active offline set and worker take 1,635,397
bytes compressed with gzip. The local ZIP contains only the 17 verified
files under `dist/`. Its SHA-256 is
`506dcffe0d2a42b519242cf92eef704eeb00d820a5ea439a91f05fc2bc219697`.

Independent review confirmed the 610 source files, 56 product and
149 save checksums, both WATTLE links and the complete distribution.
Chrome 159.0.8154.112 ran 29 cases, 48 image checks, three rollout
cases and eleven update cases. The v46 save survived closing two
tabs and two offline launches. Other controls covered the retired
grid backup, delayed imports, launch and pilot holds, the pinned
exit, action 930, Coast, Wisp and both poles. The 320 × 568 Build
button measured 44 px high and ended at 564.0625. Lumen's two
visible decisions each restored the expected project. Four separate
tap sequences on the same runtime files included a held tanker tap,
a repeated work day and a deliberate order. All twelve cases in
`--grant` passed. The day button advanced to day five and stopped
on the tanker quote until a distinct press.

An additional fresh offline keyboard flight reached Kestrel and
consumed all five cells. At tick 4603 the ship stayed
berthed throughout the preview. Neither the save nor the clock
changed. At tick 4705 after release the ship was still stationary at
X = 5,600 m with the same camera and heading. A manual turn
reached 132° at tick 4834. Guidance then accelerated
the ship and the pilot chose double speed. Manual coast restored
normal time. At tick 6580 the ship was at X = 3,324 m and moving
at 120 m/s. At tick 8444 it still had 2 CR at 199.47 m. At tick
8973 it had docked at X = 0 with 5 CR. A fresh offline page read
the same save before Continue, with one delivery afterwards.
The paused save SHA-256 was
`dc6466e2f4b72dbf6bb5d99c4ea25e0d8c8de40e23d4704af756c1d15796faae`.

On the frozen dist, both founders passed the ten first-berth
repeat checks across desktop and phone layouts. The three
`tests/helm-browser.mjs` modes checked ten display crops, steering
during a held keyboard command, touch release, fullscreen exit, blur,
rotation, polar port labels and PIPER brackets.

These results describe a local candidate. The last verified public
deployment remains [v46](#sites-v46). No new deployment was made.
Keep the next live launch and offline resume checks on both public
origins separate from local acceptance.

## Accepted offers

Local input review on 27 December 2026. All times below are Helsinki
time. Source `ae036ab` on top of `b06dc35` produces `02db8a337e668424`.
The comparison uses the unmodified `462edf7` build above.

The pass condition is one accepted command for a rapid repeat on a
replacement offer. A distinct second gesture must still purchase exactly
once. Check the visible native selection, WATT selection and entire
restored checkpoint. A refusal must leave the next choice available.

| Action | First accepted result | Separate second choice |
| --- | --- | --- |
| Kestrel Mill | Inspect the supply record, 12 ore retained | Send 4 ore, 8 remain |
| Tidal | Send the kit, 3 spares become 1 and 6 CR remain | Fund the link once, 5 CR remain |
| Tern | Complete the calibration, 2 CR remain | Select the 6 kg version, 1 CR remains |

The stale revision check rejected the first frame's token. The next
frame contained another valid command at the same coordinates. Inspect
and Send even shared action 105. WATT now supplies the current meaning
and group for a published row, and records the accepting action only
when the corresponding state change succeeds. A declined calibration
advances the revision without an acceptance. The pointer adapter uses
the capture and one-use receipt design from `cae39be` on both canvas
and native buttons. It checks the next drawn group for a new meaning.
The guard applies below 350 ms and below 16 CSS pixels, measured from
real lift to new press. Neither the receipt nor input history is saved.

| Time | Evidence |
| --- | --- |
| 03.02–03.05 | Independent Chrome 159 checks reproduced all six unwanted transactions on the previous build. On a phone with a keyboard, Tern could display 2 kg while Enter bought 6 kg. |
| 03.08 | [Three routes](../tests/offer-paths.mjs) from the 700-byte first berth at tick 4551 produced the independently pinned snapshots of 1,344, 700 and 5,444 bytes. |
| 03.10 | The historical negative control recorded two commands in all six trials. Repeat intervals were 118.1–154.9 ms. Each save matched the intentional purchase. |
| 03.11 | All six repeats on the candidate kept only the first result. A new press after the interval succeeded. Nine held, cancelled and keyboard trials also passed. |
| 03.15–03.16 | All six third-tap trials stayed at the first result after a long hold or cancellation. The later deliberate purchase persisted offline. The three new startup checks preserved every runtime byte. |
| 03.17–03.18 | The pinned WATTLE compiler reproduced all six game units and their linked bytes. The native and guest runs passed the same 61 final-unit cases. Independent review passed 34 browser cases, nine additional controls and 126 replay comparisons across 42 captured states. |

For the negative control, serve the old static files on an isolated
origin and point `GAME_WASM` to the corresponding binary. Use the
current harness with `node tests/offer-browser.mjs --reproduce`. The
option expects the historical two-command result. For the candidate,
run `node tests/landing.mjs --fixtures` and the four offer checks in
the [browser test list](../README.md). Archive staging happens only once.
The cold reload reads the browser's own slot. [Threshold tests](../tests/offer-input.mjs)
also exercise 349 and 350 ms, 15 and 16 pixels, refusal, stale input and
the expiry of a delayed compatibility click. The unchanged repeated
quarry command, movement to a new location and explicit keyboard
choices passed in the independent control.

The Wasm SHA-256 is
`8aa5003d549943cc7faadd41900305bbadba97118adb79eeaa6e9dd8a81c0481`.
The 13-file development manifest SHA-256 is
`69c02377ddf02b3eaa9abca316068cdae151b93fb7a908547035003a832eddfd`.
Source lint retained the existing 470 documentation and 90 inline test
findings. Asset, charter, relay and relic checks passed. This is a
scoped local review. Full R06 qualification, public deployment and
physical-device verification remain separate.

## Loans, optics and the Seam

The pilot can take a loan without immediately paying it back, test a
model without buying its sensor, and order a probe without also waiting
years for the result. Inspect the live offer, the granted action and
the whole offline checkpoint. A separate command must still work.

On 27 December 2026, Chrome 159 ran these checks in isolated profiles.
Times below are Helsinki time. The starting point is the 700-byte first
berth in [the offer routes](../tests/offer-paths.mjs). No balances were
edited. Compare against `ae036ab` using its own Wasm and static files,
with `--reproduce --follow-ups` on [the browser check](../tests/offer-browser.mjs).
Use `--follow-ups` and then `--follow-ups --controls` on the new build.

| Time | Measured result |
| --- | --- |
| 03.23 | Independent Seam checks on `462edf7` and `ae036ab` reproduced the unintended 2 CR shortcut, two-year wait and 5 to 10 m field switch. All 16 offline states matched the commands actually sent. |
| 03.28 | Seven repeats 119–163 ms after release committed both choices on `ae036ab`. The real desktop note and repayment were 10 CSS pixels apart at the tested edges. The phone used the same point. |
| 03.31 | Pinned native and guest compilers produced six identical units and a byte-identical link. Both ran all 67 tests in the last unit. Source lint stayed at 470 missing contracts and 90 inline test gaps. The asset, boundary, beacon, archive, charter, relay and relic checks passed. |
| 03.34 | On `3d49cf5`, seven repeats left only the first result. Each later press worked once. Seven controls covered long holds, cancellation, a third tap and native keyboard choices. All 14 cold reloads matched. |

The note changed 2 to 6 CR and only deliberate repayment left 1.
The straight-line test overlapped the sensor on desktop and the
curve test overlapped it on the phone. Either should leave the last
credit available. The archive cold start at year 5 has SHA-256
`e44ca95d4e44719145fe931c7c14a596eec7a5ffdee53277582c9b8fc04fc034`.
The probe time check initially started immediately after tuning, with
the tuning receipt still live. The revised setup starts cold from the
same independently reproduced field checkpoint. At zero credits, both
probe orders stay unavailable. Two presses 50 ms apart on the same
field switch still toggle it twice. The threshold check covers ten
paths including the previous three offers.

Local development build `49839c55a00d5e7e` at
`3d49cf5916865ce9ec73251b75ac5489294bd717c61552c0746ce187afed6407`.
Game SHA-256 `169b9a3109c700866cf79096b96da98ff159bcf47589a1a1a16fb4345f91c64f`.
The 13-file manifest SHA-256 is
`da08ccf85f19f3ec396f4bf976e2ced4b6f96c11206f0d932232aba2605d84e6`.
The host input code is unchanged. The public version remains 46.

At 03.37 the independent review of `3d49cf5` passed all 30 offline
Chrome 159 checks. They included ten Seam runs, four pairs at the
15 and 16 pixel boundary, three keyboard choices, three activations
without pointer input and all 30 cold reads. The earlier purchase
checks and eight paths through the new choices also matched.

## Workshop refunds and crew consent

A cancelled trial must remain cancelled. A refund or reservation must
not trigger its inverse. Neither keeping a record private nor sending
the readings releases the team. Reviewing a change of command must
leave command with the pilot until a separate confirmation.

Start with `node tests/landing.mjs --fixtures`. The [offer paths](../tests/offer-paths.mjs)
fly the return freight route, open the free bench, book a trial or
reserve eight plates. The crew path hires the team and flies to Wisp.
Advancing the charter before departure gives separate years 1, 19 and
21. These states match three independently derived 5,444-byte saves.

| Helsinki time, 27 December 2026 | Evidence |
| --- | --- |
| 03.34 | On `3d49cf5`, cancellation at desktop x 840, y 292 or 320 left 6 CR, then a repeat booked the opposite trial and left 4. At y 512, reservation and release exchanged places. The phone repeated cancellation at 320 × 568 and reservation at 568 × 320. |
| 03.37 | On `ae036ab`, seven independent repeats and holds released a crew or transferred command. At year 21, review followed by a repeat at (860, 402) appointed Nia. The private record at (860, 316) dismissed both specialists at year 1. Two deliberate controls worked. |
| 03.40 | On `3d49cf5`, all ten cases in `node tests/offer-browser.mjs --teams --reproduce` committed a second choice within 117–155 ms. The tested game and the service worker came from that build. Reload used normal persistence. |
| 03.41 | The new build passed those ten cases with `--teams`. Adding `--controls` passed seven more including a held second press, cancellation, a third tap and keyboard confirmation. After the repeat, a fresh choice still worked and the offline bytes matched the direct command. |
| 03.43 | The independent copy passed 29 of 29 offline browser checks, including short and long presses, cancellation, 15 and 16 pixel edges, keeping command and all seven direct routes. Checkpoints matched before Continue and after replaying the measured steps. |

WATT records the accepted change of page for Review Terms even though
it changes no save bytes. Opening those terms offers Keep Command first.
A year-19 snapshot cannot open or accept a handover. The two-credit
trial is unavailable at one credit. That refusal sets no receipt, and
releasing the plates allows a distinct order. The [input checks](../tests/offer-input.mjs)
now run after the first real berth in `npm test`.

The source revision is
`69a1d2cf993bc6629f5afaca97832994fdb1fa0fdad234db9e4eb0ca6ab1acfd`.
Game SHA-256 `1e1d49770652ccd0d889fd05501d3fed38573d51280cfb7b10d6274a9419b3f8`.
The 13 active files of `431551bb72568a24` give manifest SHA-256
`c13d044a7bca7c6f9de33ebe99d59dd9e7d94f4b9a0bf45fd76f9fb2f80e0f4e`.
Native and guest builds linked identically from all six game units.
The 73 final-unit test results matched byte for byte. The scoped
review covers these files and leaves publication separate.

## Combined offer and flight checks · 27 December 2026

The local candidate is `69a1d2c`, build `431551bb72568a24`. It includes
the eight offer paths above and the previous freight, 3D surface,
exit and save safeguards. Its source tree is
`7245c84c3f0cb374d11445081fb2d68ecf22c2ab73d56b0f56f6bb0232136ab9`.
The separate tow forecast remains outside this candidate.

At 03.43 Helsinki time a clean checkout started with no build products.
The pinned `c710564` compiler files matched their recorded digests.
`npm run lint:source` passed against the recorded baseline. Of 154
modules, 87 were clean. There were 470 missing contracts and 90
missing inline tests. With both compiler cache overrides unset,
`SUNWAKE_CACHE=0 npm test` finished at 03.53 in 9 min 38.591 s.
All 132 commands completed with exit status zero. The log contains
2,063 PASS lines, including checks that reject deliberately broken
rules. The manifest covers 56 build products and a separate list
covers all 149 saves.

On a new WATTLE disk all six game units and all six ledger units
matched the native outputs. Linking each set reproduced the respective
binary. The guest suite passed 73 checks. Each of v46 and the local
`f039be4` compared 149 saves in both directions. Each comparison
rejected 596 truncated or altered files without replacing the open
career. The old grid was tested separately. The ten physical route
checkpoints matched in both save bytes and the full 640 × 360 view.

At 03.54 the release script used the archived public v46 files.
The 17 files include four retained for updates. The initial game
resources total 1,637,304 bytes with per-file gzip at level 9.
The local ZIP was reopened, checked for extra entries and verified
against all 17 digests.

| Item | SHA-256 |
| --- | --- |
| Full test log | `5789770d64fe5955981af32cae09b13f4a7761f1a580d9cbdc6e2cc30202a395` |
| Native product list | `32a060a8ab95471a0abe5c1a035be7405062e044af4fe5017cc9d0f4dddd781e` |
| Save list | `6f753187a9ffb2be00104dd6199ae6cea6c75561200c92ccce93ee9af8154992` |
| Ledger | `481d7e8200db730e8d5d7cda6b34b9f226a907bf501174af4b70f18fc9a14f2b` |
| Distribution list from `sha256sum dist/*` | `e2861dcdd1aef96743d56915d146a97f6a0e5bd93d6036fd3ae6a57600b2cf15` |
| Local ZIP | `bca47045a54c508b7ea5c04c6b95e27bbfb4a0befd0de7deb7161ee868d3add4` |

### Returning to Haven on the combined build

The frozen package served all 17 files locally. With scripts disabled
`tests/sharing.mjs` checked metadata, the license, crawler files and
both social images. With scripts enabled the share payload contained
only the title and canonical URL on phone and desktop.

At 03.59, Chrome 159.0.8154.112 at 1280 × 720 loaded a clean profile,
waited for the worker and reloaded offline. Four separate Enter presses
chose a career and pilot, accepted and left. Guidance and double time
were explicit. After transfer at Kestrel the three cell counts were
0, 5 and 0, then 0, 0 and 5 when the mill began running.

| Action or reading | Simulation tick | X in metres | Speed in m/s | Available CR |
| --- | ---: | ---: | ---: | ---: |
| Open the freight offer, then inspect Cancel and Undock | 4602 for both | 5600 | 0 | 2 |
| Undock and wait for 1.5 s | 4704 | 5600 | 0 | 2 |
| Turn manually to 132° | 4833 | 5600 | 0 | 2 |
| Request guidance with F | 5392 | 5349.75 | 54.80 | 2 |
| Choose double time with T | 6496 | 3496 | 120 | 2 |
| Coast manually with C | 6588 | 3312 | 120 | 2 |
| Request guidance again and read the booked approach | 8446 | 199.47 | 43.84 | 2 |
| Dock at Haven | 8975 | 0 | 0 | 5 |
| Continue offline in a fresh page | 9003 | 0 | 0 | 5 |

The preview changed neither the clock nor the save. Undocking preserved
the camera, heading, fuel, speed and position. Coasting restored normal
time and held fuel at 8,663 units. The last two readings both had one
settled shipment. The paused save SHA-256 was
`ddbb29e58bfc1d718804262e9e180aa152ed1edb77b66ec0a02252a091049918`.
Separately, both pilots completed the uninterrupted guided return in
4,109 ticks. Their mid-flight cold loads paid once at arrival.

For the near rock, keep X = 3,008 m, Y = Z = 0, heading 180° and tick
6,447 fixed in each local route. In v44, Haven and Echo shared all
690 depth samples in the selected patch at 312.76–325.27 m.
The new build kept all 690 for Haven and zero at that depth for Echo.
This tests local scenery. A shared physical intersystem frame remains
outside the scope of the comparison.

### Independent review of the combined package

At 04.02 the independent local review accepted the same 17 files
and checked all 56 build products, 149 saves, the guest links and
the 73 guest results. Chrome 159 passed three rollout and eleven
update scenarios, plus 32 separate checks with 54 image digests.
These included upgrade from v46, the obsolete grid backup, pilot
choice, freight departure, pinned exits, 3D surface travel, Wisp
and replacement offers. The measurements used independent copies
of the package and browser profiles.

One extra check originally timed out waiting for an immediate refund.
The test had just reserved plates at the exact refund position.
Two controls separated the effects. After reservation 149, an
unaffordable 146 left the original protection intact. A tap at 53.8 ms
did not release the plates. A new press at 446 ms restored the
original save exactly. Starting from a cold reservation instead,
146 issued no receipt. Release 150 and trial 147 then succeeded at
32 and 20.7 ms. The available credits went from 1 to 2 to 0.
Separate timing and distance controls covered 349.99 and 350 ms
and the 16 CSS pixel boundary.

At 04.07 an independent adapter check replayed eight input sequences
on 18 recorded states. All 144 checks included a cold load. The
sequences included two pointers, a reused pointer number, cancellation
and delayed or ambiguous clicks. Six deliberately incorrect handlers
failed the controls. This was a synthetic check against the actual game
binary, separate from the Chrome runs.

### Final flight and offer controls

The original three offer paths passed 21 more Chrome cases and the
loan, Seam and sensor paths passed 14. With the 17 crew and workshop
cases on the same active files, all seven invocations of
`tests/offer-browser.mjs` covered 52 cases. The controls included
fresh intentional choices, a held second touch and a third tap after
release or cancellation. The first-berth test passed ten combinations
of pilot and layout. The four home and five story departures each
passed both the repeated input and held Undock tests. Moving focus to
Cancel before releasing a held Undock left the ship at the berth.

In a new archive, generate the story berths with
`node tests/corridor-preview.mjs --fixtures` and the contact with
`node tests/lock.mjs --fixtures`. The first story and PIPER attempts
stopped for these missing inputs. Both passed after generating the
fixtures. The three helm modes covered ten viewport crops, mixed
holds, release, fullscreen exit, focus loss, rotation, polar port
labels and PIPER visibility. At 04.10 the original 149 save digests
and all distribution digests still matched. The extracted ZIP also
served the same 17 files with the expected HTML, JavaScript and
WebAssembly content types.

### Release status

The combined package passed local review. At 04.10 the existing
public Site still reported [v46](#sites-v46) at both addresses.
The available Sites authentication method requires a write credential
in the terminal input. Automatic approval review disallowed this
transfer. No new source sync or deployment took place. Keep the
package and its manifest together. When an approved credential-free
terminal workflow is available, check the predecessor again before
publishing. Verify the resulting deployment, anonymous launch and
offline resume at both addresses. These live checks remain open.

## Charter selection and title refresh · 27 December 2026

The acceptance criterion for mobile lists is agreement between the
visible control, keyboard focus, WATT cursor and the action reflected in
the saved game. A refused order must leave both the funds and the focused
row unchanged. The globe pages must keep their own rotation keys.

For recovery, an idle title must pick up a newer valid career before the
next input, even when the update occurred in Guide or Settings. A paused
career and an unsaved local change must remain available for export.
All times below are Helsinki time.

### Input and recovery controls

Use the landing, shipyard, fitter, wing and crane fixtures in the
[README](../README.md). Serve the candidate on the local game URL with
Chrome and Playwright as described there. The starting berth is a real
700-byte flight at tick 4551. Seed it once, verify it before Continue and
reopen the stored result offline. For a moving ship compare the checkpoint
at the same simulation tick, including the save on suspension.

| Time | Measured result |
| --- | --- |
| 04.13–04.20 | On `69a1d2c`, enter Frontier, The Veil and The Reach via 99, 108, 619, then choose 620, 621 or 624. A single Tab kept the large highlight on 751, 780 or 880. Enter instead took 757, 781 or 881. There were six independent reproductions across 320 × 568 and 568 × 320. |
| 04.20–04.21 | A peer saved while the original tab was in Guide or Settings. Before a further key, Continue was missing on two ordinary returns and a third returned 0 ore instead of 24. A separate set found five stale titles. A paused export remained correct. |
| 04.24 | A first fix, `cffc79bf7d61ba14`, failed the rejected Kite purchase test. After declining a four-credit fit with two credits available, WATT had returned to action 840 while the same native 844 button was focused. All 9,540 saved bytes and the list were unchanged. |
| 04.25 | On `74515c335bff1bbc`, all 27 ordinary lists passed the [keyboard walk](../tests/charter-focus-browser.mjs). Both choices on all three pages matched direct WATT decisions, including the departure, both one-credit choices and the two-credit alternative. The rejected Kite stayed on 844. |
| 04.25–04.27 | All 14 [ordinary and delayed returns](../tests/import-order-browser.mjs), five obsolete-save checks, nine write-failure tests and 12 normal [two-tab checks](../tests/tab-recovery-browser.mjs) passed. The pinned exits stayed visible in four layouts, including six nested routes per layout. |

### Source lineage and review

The core is `0f871cc26a98a0697ee982b8a4366748cbb4fe20b4b6a16a9b34cb14617ff736`.
The explicit departure test corrections in
`cfca1f7e223f9ff6484573fdde6eb18ee282eba6aada9a10353661a1dc90ce6b`
are ancestors of this revision. The refit, guild and sight scripts
are unchanged from that child. The sibling title patch
`9b55c7ba51b0b643a1a3cc29384462fab8d0e4e460718c89f5a8f78ee0c26f2c`
was already applied as
`0eec2f56ac312cf5637e245725ce97807d311d22928ce91e245bbe6a3d773b98`.
The two outputs of `git show --pretty=format:` match byte for byte
with SHA-256 `3bfb96703138144c8117b83ad9620c2d2c9e584b44249e662bbfee8d6001ed7b`.
The title has one registered layout test and retains the native
phone warning when the home canvas is hidden. No duplicate integration
of the retired field, exit or title patches was required.

The title transition in `afc9f81` reads the slot once, after processing
any pending write. It uses the same adoption rule as storage events.
The list changes in `ff86933` use the shared focus and held-press
lifetime. Native focus moves the WATT cursor in its original order,
before Back is pinned. Recheck that index when a command has changed
the site revision but left every label and button in place. Command
authorization and offer receipts remain in WATT.

Reproduce the original keyboard fault with the pre-fix archive on
`GAME_URL` and the matching binary and landing fixture in the test
directory. Run `node tests/charter-focus-browser.mjs --reproduce`.
Use the normal invocation on the candidate. Run
`node tests/import-order-browser.mjs plain-empty plain-unreadable plain-title plain-paused-settings`
for the ordinary menu returns. Run the entire file without arguments
for the delayed reads as well. Repeat the two-tab suite with `--missed`.

### Same menu, different state

At 04.27 the desktop globe tests passed, then the phone test timed out
at Frontier. It sent only one Enter on the touch title. That key focuses
Continue and leaves the title open. The browser test in `8cdf0fc` stages
the fixture at document start and verifies its bytes, the offline response
and the actual focused Continue button before a separate Enter. The game,
scripts and all 13 active web files are unchanged from `ff86933`.

At 04.30 all 15 [globe checks](../tests/globes-browser.mjs) passed on
desktop and four phone layouts. They exercised rotation, pointer capture,
cancellation, direction keys and marker selection. At 04.31 all 12
two-tab checks also passed without storage and focus notifications.
The offer adapter retained the 349/350 ms and 15/16 px boundaries and
allowed the next independent trial after a refused order.

The independent reproductions used a different career in the second
tab. On the old build an additional Shift key fixed all five stale
titles. This is why the check now reads the first returned screen before
further input. For both builds we verified 20 original screenshot digests
and eight stored careers. The old Caravan response reduced the balance
from two credits to one while the visible button still described the
free choice. With the new keyboard path the first Tab and Enter keep
both credits. Selecting the second button explicitly still costs one.

### Clean combined candidate

Source `8cdf0fcdf9398b5aef87ddb1e69dd0f3b4ba8ff59c3d20a688ffc5cd915d293a`
has tree `2a9b0b7d155774b80af1c3331a9199f44c62e15418f54bc6caebc083d267bbf7`.
The local browser build is `74515c335bff1bbc`. The combined source
is on `codex/mobile-panel-focus`. It excludes the separate Mayday forecast.

At 04.31.30 the clean checkout had no previous game or distribution.
The README compiler pin `c710564` and all of its recorded file digests
matched. The baseline lint check passed for 154 modules, 87 clean, with
470 missing contracts and 90 missing inline tests still recorded.
Unset both WATT cache directories and run `SUNWAKE_CACHE=0 npm test`.
At 04.41.10 all 132 commands passed in 9 min 37.191 s. The log had
2,063 PASS lines, including negative controls. Check the 56 build
outputs separately from the 149 saves. All 44 Wasm files matched the
previous local build. The only modified distribution components were
the host and touch scripts, entry document and service worker.

WATTLE on a separate disk compiled six game and six ledger units.
All units and both linked outputs matched, and 73 guest tests passed.
Each of v46 and `f039be4` preserved 149 valid saves in both directions
and rejected 596 corrupt or truncated imports without clobbering the
active session. Ten 640 × 360 physical route frames and saves matched.
Both founders completed the guided freight return in 4,109 ticks, with
one payment. This checks local flight continuity, leaving a common
coordinate system across sectors open.

At 04.42.35 `npm run release -- "$PREVIOUS_DIST"` used the verified
v46 archive. Active resources compressed to 1,637,508 bytes by summing
per-file gzip at level 9. Four extra files support the upgrade. The
reopened static ZIP contains exactly 17 files, all verified.

| Evidence | SHA-256 |
| --- | --- |
| Test log including duration | `389a81b65d5abfa35c07b38bf4faf550ff4a1f35b5f6a868c376d23edf603551` |
| Build product list | `9c1180dbd345504545f7659b98e4e2066d3843f4203bb19f256716431d68548a` |
| Save list | `6f753187a9ffb2be00104dd6199ae6cea6c75561200c92ccce93ee9af8154992` |
| Game | `1e1d49770652ccd0d889fd05501d3fed38573d51280cfb7b10d6274a9419b3f8` |
| Ledger | `481d7e8200db730e8d5d7cda6b34b9f226a907bf501174af4b70f18fc9a14f2b` |
| Guest results | `38f4c2a3c2f5c577ee13fb74245d7a97e772f29be078f299c414b42ef6856179` |
| Active files | `68d170ff319b3768f17f9d6021cec42c26031ed073541b5fb2756497e5bbe71e` |
| Distribution list from `sha256sum dist/*` | `e6c28a202c47defedb7e4c85b7ac631fbb1bd35f61500ede7328c0be0aaf3087` |
| Static ZIP | `3fe090801f6b5ce86fc5f56a99cf6da80651f361de2fcfc19ff3c7c15f4eec66` |

### Independent browser and archive review

At 04.47 independent review of the clean release confirmed the product,
save and distribution manifests and the guest game link. Chrome 159
passed 32 combined checks with 54 image digests, three rollout checks
and eleven update checks. Two existing v46 tabs and two offline opens
preserved the flight. A damaged or incomplete update was rejected.
The focused recovery and selection sets passed 6/6 and 17/17. An earlier
time limit had stopped the last 320 × 568 trial before pressing Space.
The repeat on the final copy selected 881, spent one credit and restored
the same save. These groups overlap and are reported separately.

At 04.48 independent extraction of the ZIP verified all 17 names, CRCs,
file contents and the manifest, with 5,406,133 uncompressed bytes.
At 04.49 the owner finished a Chrome 159.0.8154.112 keyboard flight on
the same package. The first delivery used all five cells. At tick 4603
the offer kept the save unchanged and showed Cancel and Undock. Release
preserved position at 5,600 m, zero velocity, heading, camera and fuel.
Holding D turned the ship before F started assistance. After switching
to double speed with T, C returned to manual flight. The ship coasted
at 120 m/s without fuel loss. F resumed guidance. At 199.47 m the
available balance was still two credits. The docked sample at tick 8972 showed
five available credits and one delivery. The journal includes the ten
credits reserved for the laboratory and gate travel on this flight. After Pause, a new page opened from the
offline worker with the same stored bytes and kept the single payment.
The decoded checkpoint SHA-256 was
`8eddca20d66a7071e10d961ebf144a8b177e7dc94b057ceb635c9949f3c6ef23`.

### Local handoff

The owner repeated the 27-list walk, the six decisions and the refused
purchase on the frozen package. The three offer control groups passed
9, 7 and 7 checks. Run `node tests/offer-browser.mjs --controls`,
then repeat with `--follow-ups` and with `--teams` separately. The
local distribution and static share metadata also passed. All 17 files
matched the manifest after the browser closed at 04.50.52.

This is an independently accepted local combination. It has not been
merged into the separate Mayday revision on develop. Public v46 remains
in place. Publication requires an approved Sites write path. Retain the
existing audience and both origins, verify the current predecessor and
the 17-file manifest again, and publish only the static game. Confirm a
successful deployment, anonymous launch and offline resume on both URLs
before claiming a public update. Device timing and novice outcomes are
still open.

## Station return checks

27 December 2026, Helsinki time. The frozen local source is
`7e0d077fc58f12f25e74d76aca9a3107e115484fd3f5ba2f0001dc26d5e1346b`,
build `e03d0b14cd50fb10`. The branch includes the journal focus fix,
[service history and air](cabin-stock.md), [cold passage restoration](passage-restore.md),
phone passage captions, [drive advice](drive-advice.md) and
[station guidance](station-rejoin.md). The optional headset and time
experiments are separate.

### Reproduce the return

After generating fixtures, use the commands in [station guidance](station-rejoin.md).
With the old 3da70e9 game selected by GAME_WASM the extended run must fail
at 129 of 210 Kestrel arrivals. The new game reached the berth 210 times.
The registered six cases additionally check actual impulses and movement.
The flight from C11026 docked at C13128. Loading at C11027, C12251 or
C12814 produced the same packed result as uninterrupted guidance, SHA-256
`2162f1ede02204859674a7a3d1d0903187497cc5323292e5c5e96a99404975e8`.
Loading the old trajectory one tick later than C13026 still causes real
contact. The old C13027 input must never be treated as an instant capture.

In Chrome 159 the original 8200 ms manual burn escaped the Navy and
returned under guidance with the warrant intact. That run used the same
game bytes before the final phone CSS adjustment. The landscape radio
cut 5 CSS pixels off the longer Haven warning at 568 × 320. The final
layout passed all 64 muted checks across eight approaches, four viewports
and both control modes. Inspect the panel and every reading as well as
the button centres. A real line of clipped text can leave all button
targets reachable. The nine forced save failures also passed export,
recovery and cold resume on the flight, surface and crane screens.

### Local package

Run `npm run lint:source`, then `SUNWAKE_CACHE=0 npm test` with the
pinned compiler `c710564fdb2ca4af1f598f79a3cc5d83f8eaa2e1132dafed2114f3ee3c9c9753`.
The fresh run finished at 08.41.54 in 9 min 40.523 s. The sequence
contained 136 commands and emitted 2076 PASS lines. All 156 fixtures
matched their reference bytes. The two 149-save reader comparisons
each checked both directions and rejected 596 corrupt or shortened
files without replacing the active save. These groups overlap.
Both guest links matched their native outputs, all six components
per link and 73 embedded guest checks. Source lint retained 470 missing
documentation and 90 missing inline test diagnostics in the baseline.

| Material | SHA-256 |
| --- | --- |
| Game, 420034 bytes | `c13771bb8cf7f698b0b051e150e7837c79c1ac1d6bc819e06106e1cccb8e6897` |
| Test ledger | `0dd4dfdf575c57a1b02c3146832c01eba4e4b0c9014785d804890eaf23e47f9e` |
| Manifest of 56 outputs | `c2ce8b25fb52bfd4541926191d0d89c744e3798aa4a138aaf1fe88be1c961a5f` |
| Manifest of 156 saves | `4f010b81b0edb743cd62f0840847c8cfba6cc25c7e61ad5701b2f896f7a1e148` |
| Static v46 upgrade manifest | `818853f8d236ee48ca1ef3c91fde805e3afb9ff9f6fb23ef95f50ceb02c3b9d8` |
| Static ZIP, 17 files, 5409750 bytes unpacked | `e120e8b6c108a70ea921c0e8f8265955e13ad5eb106cc9107d7ed04a8c06a35c` |

Use `npm run release -- <verified-v46-dist>` and compare
`sha256sum dist/* | sha256sum` with the upgrade manifest above.
Paths in the archive start at the site root. The static package was
rebuilt from the frozen source and verified at 08.43.18.

From 08.45.10 to 08.47.21, Chrome 159.0.8154.112 ran the packaged
game offline with keyboard input. Kestrel consumed five cells.
The freight preview kept C4603 and the save unchanged. Undock kept
XYZ, velocity, camera, attitude and fuel. Turning under manual control
did not move the hull. Coasting at 120 m/s spent no fuel. At 199.47 m
from Haven there were still two credits and no receipt. The docked
sample at C8974 had five credits and one receipt. A fresh worker-served
page kept the exact checkpoint, SHA-256
`11b19c6e0fe73e59a54ae658ab96a0fb44625792034985306ade5e77c7784d51`,
and Continue kept a single payment. Frame timing affects sample ticks.

### Scope and follow-up

The independent comparison verified 519 source files, 56 product digests,
156 saves, both links and the actual static archive. A separate 390 × 844
run exposed a stale first-frame instrument reading after contact at C12942.
The engine predicted 4.4 s until the next impact but the phone could still
show 0.1 s until its 32 ms refresh. A second run allowing that refresh
showed 4.4 s with identical flight and checkpoint data. Keep the timing
case separate from the solver result and retest the first displayed frame.

This frozen package is local. The distinct Mayday work on develop remains
separate. Neither the local return nor the orbit experiments establish a
physical landing-to-berth handoff. No public deployment or live acceptance
is recorded here. Keep v46 and both origins until an approved Sites path
and the complete release checks are available.

## Phone contact follow-up

Local source `42631ba2121b57a85544ba70f0be19bbe5ed6a0b8179b890d12900259665645b`
builds `da2b9725a5294c9f`. The direct parent 6e72aee documents the
[station return](#station-return-checks). Since 7e0d077, the only
runtime source change is in web/touch.js. All game and ledger source,
build scripts and package.json are unchanged. Reuse the pinned game
`c13771bb8cf7f698b0b051e150e7837c79c1ac1d6bc819e06106e1cccb8e6897`
for this host comparison. This section does not claim another full run.

- 08.49, Chrome 159 on the 7e0d077 upgrade. The independent run exited 1
  with 8 of 9 groups and 23 of 24 cases passing. At C12942 the engine
  reported the next impact in 4.4 s while the phone still showed 0.1 s
  and speed 21 instead of 15 m/s. Waiting for the next instrument sample
  hid the problem. A running clock showed one stale callback in both
  reproductions, 16.1 and 15.8 ms. Saved bytes did not change.
- 08.56, [first-frame controls](station-rejoin.md#first-frame-after-impact).
  The earlier host failed the four 17 ms cases and passed the four 32 ms
  controls. The new host passed all eight, including removal of the old
  alert at C13041. Engine checkpoints matched the browser and cold read.
  Independent initial C12942 checks passed three times. The flight panel
  now refreshes on a changed WATT warning, without a second physics clock.
- 08.59, local v46 upgrade. The three rollout controls and eleven recovery
  checks passed. Both old tabs closed before activation, the delivery save
  survived and the new game opened twice offline. The asset graph, 18
  offer checks, both Veil invocations and free flight also passed. The
  Wisp orbit fixture matched the clean reference.
- 09.00, independent archive comparison. All 17 paths, sizes, CRCs and
  bytes matched an independent assembly of 13 current assets plus four
  earlier dependencies. The archive contains 5410433 bytes uncompressed.
- 09.03, independent replay of the failed approach group on this exact
  ZIP. All four passed with unchanged assertions on 320, 568, 390 and
  844 px wide screens. The 390 case showed 4.4 s immediately, with all
  four saved outcomes intact on reopen. The other eight groups were not
  repeated on this host. Keep full release approval and live checks open.

| File set | SHA-256 |
| --- | --- |
| Active manifest | `ebb803dfb1b7cee9f0c000ad42a2cf97d5d65f2a3ab2b1bd8171e449b2ef4f16` |
| Upgrade manifest | `5eb4be597cd59baff310282b55d226ed670fbfea7d2b9a70b9ac97983ca9c9c1` |
| Local test ZIP | `3bb6b0a84b8b0599b431d4bb27781e1c2486cff8cedc1fe1803d4e0f1dfb341f` |

## Sites v47

Published 27 December 2026 on the existing public [Sunwake Quest](https://sunwake.quest/)
and [original Sites address](https://sunwake.jheusala.chatgpt.site/).
This release adds [tracked moon flights](system-flight.md#tracked-career-in-the-local-game)
to a moving station, selectable coast rates and an optional v10 career copy.
It also brings the saved transit, station approach, tow and control fixes
recorded above. Older careers can remain undated. Their legacy recovery
shortcut cannot authorize a dated copy or count as physical capture.

| Item | Exact identity |
| --- | --- |
| Frozen game source | `818114dc0859a0bfeeb9d7100d1a207699104e1d89945d972cdf20cf58b77b9e` |
| Build | `86f13a0440a2ffed` |
| Game Wasm SHA-256 | `414b804418592d533ed99a8ede88695f59010786cc141f2fa63d8e0d192563bd` |
| 17 files, SHA-256 of ordered `sha256sum dist/*` | `4fd94b7460a54c17017f6ba93833d9142b0c02293c9ea1916723a7ded913fd0c` |
| Independently tested ZIP SHA-256 | `2917059853d7cb37a96430e4fc2496e0f8df99cb660dd5151504e98fdc7ecb82` |
| Dedicated Sites source | `38914952c8c0b46b5aa682f7abdcdee98b4a2ba1` |
| Local hosting archive SHA-256 | `df85ee9a7960305fdc923bf6b973e2415bc20b93034e9d89d35cd2629f9fb297` |
| Sites storage content hash | `sha256:f29e21207e93dd07ec036ba598c78414c85949472dc650ed41055fc77d54afdb` |
| Deployment at 14:55:17 UTC | `appgdep_6b3126ca83088191b1c2abbc22e79a31` succeeded |

The clean `SUNWAKE_CACHE=0` run passed 147 commands in 11 min 56.598 s.
Checked 707 source files, 57 products and 156 saves. The [v44](#sites-v44)
compiler pins still matched. Native and C3 agreed on all six game and
six ledger parts, both relinks and 76 guest checks. Independent Chrome
QA passed 11 groups on the extracted ZIP including failed updates, offline
recovery and six exports of the 10,884-byte save. Truncated, oversized,
unsupported and damaged inputs preserved the active career.

At 1× and accelerated rates the three tracked trips produced identical
receipts for Coast to Haven, Cape to Kestrel Mill and a damaged Cape
return to Haven. The last retained its leak after shore air was restored.
The separate undated 931 and 932 diagnostic still fails its strict physical
return test as expected. Keep these controls separate.

The dedicated source started at the [v46](#sites-v46) revision and matched
its 15-file digest. Only `dist/` changed. All 17 files in the local hosting
archive matched the ZIP and the new Sites commit, including four v46
dependencies. The extra file in the hosting archive is the static manifest.
The storage service reports its own hash separately.

Run `node tests/public.mjs` on the frozen package with each address as
`GAME_URL`. Keep the corresponding `build/game.wasm` next to the test.
The first local verification directory missed that comparison file after
the online file check. Restoring it from the frozen build allowed the
unchanged test to finish. Both anonymous Chrome 159 profiles passed the
17-file check, pilot selection, launch, offline reload and resume.
Offline Chrome logged a failed request for the hosting provider's challenge
script on each origin. The game used its complete eight-request cache.
With JavaScript off, both roots served directly without a redirect.
Canonical and social metadata, both PNGs, robots, sitemap and license passed.

### Independent live upgrades

Chrome 159 reopened two isolated v46 test profiles offline, then went
online to fetch the real worker. The new worker waited for the old page
to close. Each origin retained one current game cache with eight verified
responses. HTML allowed the provider's challenge insertion. The other
seven responses matched exactly. The decoded save bytes stayed identical
through activation and a separate offline Chrome restart, before Continue.

| Origin | Last v46 page closed | v47 active | Offline Continue and next observed save | Save SHA-256 prefixes |
| --- | ---: | ---: | --- | --- |
| sunwake.quest | 62.066 s | 63.115 s | 4780 → 4800 | `f35c28d6` → `0e97d43c` |
| sunwake.jheusala.chatgpt.site | 61.721 s | 62.782 s | 4908 → 5100 | `6c90c6f8` → `59206560` |

Times start at each monitor's launch and include the browser update
delay and deliberate wait with the old page open. Both pilots remained
at Kestrel Mill with five cells consumed, zero aboard and zero at the
station. Each used the same address throughout. The independent live
upgrade archive has SHA-256
`fade6e47b0221acbe300515b4f3da63ed10267eb2d400f7dbbb2d8b78e7a6d24`.

### Measurements and studies for v47

The initial assets and worker total 1,656,229 bytes using Node 24 gzip
level 9. The 13 current files including social previews total 2,394,406
bytes by the same method. The initial download meets the 2 MiB target.
Wasm uses a fixed 149 pages (9,764,864 bytes), within 32 MiB.
Of six local scenes, the yard drive (S51) had the highest measured draw
cost at both sizes. After 10 s warmup, a 30 s run recorded 1,086 Chrome
callback intervals at 1280 × 720 and 1,087 at 844 × 390. Both p95 values
were 33.4 ms with a 50.1 ms maximum. Draw p95 was 27.5 and 27.6 ms.

* S01 remains unrun on the reference Pi. Local callback p95 exceeded
  33.3 ms by 0.1 ms. Presented intervals and browser memory are unmeasured.
* S02 first-flight novice comparison remains unrun.
* S03 autonomy and voluntary continuation study remains unrun.
* S04 return-visit interviews remain unrun.
* S05 three-node economic benchmark remains undecided and unrun.

## Sites v48

Published on the existing public [Sunwake Quest](https://sunwake.quest/)
and the [original Sites address](https://sunwake.jheusala.chatgpt.site/).
The two origins still have separate saves. Return to the address used
for the flight. Close the older tabs once the update has installed.
Export the career before moving to another browser or origin.

This build adds [excursion rescue](flight-rescue.md), gamepad and calibrated
stick controls, a seated WebXR screen and a stationary stereo view. It repairs
a cold-read failure after a manual burn, distinguishes steering from thrust on
the excursion helm, checks the berth before paying for a report and quotes
Jade's corridor tow against a moving port. The [scope review](freeze-results.md)
relates the earlier game, the new tests and the remaining device requirements.

| Item | Exact identity |
| --- | --- |
| Frozen game source | `00032c2ac8302cf56195b2d750fb7accacb8dd476dfa266f055114e3bee0f7e0` |
| Build | `77af0aee3e97295c` |
| Game Wasm SHA-256 | `5f8d2bd4ac37fcec010efe4c0fb50b9162d2f9546a7c3abc718b0aa2f0972003` |
| 17 files, SHA-256 of ordered `sha256sum dist/*` | `1b7f9949fe30fed67ad633670b665ddeba6fade59c6144e58ec6e6d60e876b7a` |
| Independently tested ZIP SHA-256 | `e28c3011490b1cbbcb0144a330cb172bee6cf4230ee1b5797ca25e11da7dd45b` |
| Dedicated Sites source | `c40c822b937bc2730fba39694ebecedd6298353b` |
| Local hosting archive SHA-256 | `6f3a6451d89409595d996ec4fe22dfca895ae8ac385687c71631ae18d44232e0` |
| Sites storage content hash | `sha256:08a5d66f0b8e3eab2489f28aaa3dafd05605c408326a0680b2285dc854547f11` |
| Deployment on 27 December 2026 at 17:31:31 UTC | `appgdep_6b314b687350819182071314913b3281` succeeded |

### Local checks on the frozen package

With `SUNWAKE_CACHE=0`, 161 commands completed in 15 min 28.025 s.
The 2,548 PASS lines include individual examples within tests. The
clean snapshot retained 739 source files, 59 product digests and 163
save digests. Native and C3 agreed on all six game and six ledger units,
both linked modules and 87 guest checks using the [v44 pins](#sites-v44).
All 17 distribution files matched the extracted ZIP after adding the
four [v47](#sites-v47) dependencies. Seven integrity fields matched.

Two Node 24 replays, Chrome 159 and Firefox 157 independently matched
the [120,000-tick fixture](../tests/fixtures/orbit-transfer-01.json)
before comparison with one another. Cross-reading 156 pre-rescue
careers in both directions and rejecting 624 malformed inputs preserved
the expected state. A v11 rescue uses a checked extension until the
pilot cancels or finishes the tow. The v47 reader rejected active v11
missions and accepted the six ordinary careers sampled after release
or arrival. It cannot continue a tow.

Chrome exercised manual flight, braking, spin, contact, muted alerts,
controller handover, pilot selection, the tracked-copy dialogue and
both sizes of rescue offer. At 390 × 844 and 844 × 390 the player
exported an 11,124-byte rescue, changed careers, imported the export
and resumed offline. Truncation, 11,125 bytes, version 12 and a damaged
inner record all left the current file intact. Independent QA repeated
this with both the maximum v11 and a v47 10,884-byte save, checked
the predecessor upgrade including interruption and two tabs, and ran
the first delivery by touch for both pilots. Controller and headset
checks used simulated devices.

The 470,789-byte Wasm has no imports, 433 exports and 149 fixed pages
(9,764,864 bytes). With Node 24.24.0 gzip level 9 per file the eight
cached requests plus the worker total 1,680,778 bytes. The 13 current
files total 2,418,955 bytes compressed and all 17 total 3,046,244.
Only the initial load is below 2 MiB.

### Timing and device limits

At the busy S51 yard view, Chrome 159 on x86-64 Linux warmed for 10 s
and sampled 30 s at each size. The first pair overlapped the native
suite. Repeating the slower layout with v47 and v48 sequentially after
the suite isolated the comparison. The concurrent outlier remains in
the record. A single pair does not establish a performance trend.

| Scene | Intervals | Callback p95 | Draw p95 |
| --- | ---: | ---: | ---: |
| v48 desktop 1280 × 720, concurrent | 1,055 | 33.4 ms | 26.1 ms |
| v48 mobile layout 844 × 390, concurrent | 921 | 50.0 ms | 32.6 ms |
| v47 mobile layout 844 × 390, sequential | 1,059 | 33.4 ms | 28.7 ms |
| v48 mobile layout 844 × 390, sequential | 1,069 | 33.4 ms | 29.2 ms |

Both sequential samples peaked at 50.1 ms. The callback p95 exceeded
33.3 ms by 0.1 ms. Physical gamepads, flight sticks and a Quest headset
remain unverified. Keep in-flight stereo and hand tracking disabled.

- S01 remains unrun on the reference Pi. Presented intervals and browser memory are unmeasured.
- S02 first-flight novice comparison remains unrun.
- S03 autonomy and voluntary continuation study remains unrun.
- S04 return-visit interviews remain unrun.
- S05 three-node economic benchmark remains undecided and unrun.

### Published package

Only the static directory changed in the dedicated Sites source, starting
from the verified v47 revision. The hosting archive included the original
project manifest and 17 files equal to the tested ZIP. Both public roots
loaded directly. Anonymous Chrome profiles checked all 17 files, both
preview images, canonical metadata, crawler files and license without
JavaScript. With the game enabled, each profile selected a pilot, launched
and resumed offline. A hosting challenge script logged a disconnected
request while offline on both origins. No game asset failed.

In two separate existing test profiles the v47 worker remained active
until the older page closed. Both versions had eight cached requests.
The previous local save survived the change of worker. QA restarted
Chrome without network access, continued, and compared the resulting
bytes against native execution. The original delivery stayed settled at
port 2 with all five cells consumed. Short hashes are SHA-256 prefixes
of synthetic saves.

| Origin | Last v47 save | v48 continued offline |
| --- | --- | --- |
| [Canonical](https://sunwake.quest/) | C4835 · `282c1034` | C5100 · `37c2f194` |
| [Original](https://sunwake.jheusala.chatgpt.site/) | C5117 · `4b20af68` | C5400 · `00025d49` |

### Follow-up on the published build

A fresh four-leg offline flight caught an outdated assumption in the browser
test. Opening a route from the journal now previews departure with Cancel
selected. The old script waited at the Mill. With explicit confirmation of
both departures, the same browser build exported the Echo save at sector 1,
port 0. A separate offline session imported it, resumed during the survey,
crossed Lyra and finished the return at year 24. Five reception checks covered
weak, retuned and confirmed signals with keyboard and touch.

At C12942 a separate test of the muted collision alert found the final
instruction extending to x514 beyond the panel's x496 edge. In Classic the
Contacts button covered 32 lit pixels. The selected port, countdown and
stored career remained correct. Keep this failure against the published
artifact when testing a repair.

## Sites v49

[Play on the canonical domain](https://sunwake.quest/) or
[resume on the original domain](https://sunwake.jheusala.chatgpt.site/).
Each address retains its own offline saves. This release fixes the
clipped collision instruction in Classic and the overlap with Contacts
in HD. It changes no flight, rescue, save, input or pricing rule.

| Item | Exact identity |
| --- | --- |
| Game source | `163413b5cb9b9236cb30fb62f2a9b00a720f2a74727f772800285f5498a6b4aa` |
| Build | `32f476521e561b17` |
| Wasm SHA-256 | `6f1d4630d5fb160f68ce7af7803ebc129fec68a07434c62ea3a70787c49d47dc` |
| Ordered distribution manifest | `7292bac3a9997d15fd9427137bdebc2b58ef7ff6c71056574698c790af7b4da5` |
| Verified ZIP SHA-256 | `3a609dae9e0b05bfbcb7918bc9e442dd7f8e04019ac452b20902fb1460728b57` |
| Dedicated Sites source | `828b8579f4ef0c1e5cf8b444e9223554e7e863a6` |
| Archive SHA-256 | `7e8592abbf01adfacd6b96ba26e2fbfd0825120975fefab9404c14fab3720712` |
| Sites storage content hash | `sha256:8228ffc76af6a6c5dcc17538899b0e74b078702eda6939aa10d84eb8a5ecfe8b` |
| Deployment | `appgdep_6b315271f7108191928e452bdeec4861` succeeded at 2026-12-27T18:01:33.164567+00:00 |

### Reproduction and limits

Use the [v48 procedure](#sites-v48) with its 17-file release as the
predecessor. At the [pinned compiler revision](#sites-v44), the clean
`SUNWAKE_CACHE=0` run covered 161 commands with 2,548 PASS lines. All 739
source hashes were unchanged. Native and guest builds matched on six game
and six ledger units, both links and 87 guest checks. The ZIP retained the
v48 host and game. The two touch files were already identical. The initial
load was 1,680,782 bytes, all 13 current assets 2,418,959 bytes and the
15-file package 3,013,204 bytes under Node 24 gzip level 9 per file. Wasm
memory remained fixed at 149 pages or 9,764,864 bytes.

The first browser batch stopped at `brief-browser` with a missing input
before opening the scenario. We verified and staged all nine nested approach
and final-metre saves and continued at that test. All 163 other pinned saves
stayed byte-identical. Chrome 159 checked both preview images without
JavaScript, a manual arrival at 5 m and 0 m/s, a 32-frame muted contact
matrix, call and audio interruptions, copy consent, both towing offers,
a maximum v11 export, invalid imports, rotations and offline continuation.

Two offline returns used the game's time controls and a 10,572-byte
export. The flight on the 844-pixel layout reached pad B at F22145.
The desktop flight reached pad A at F22158. Distances
were 0.011631 m and 0.012675 m respectively. The saved plot records
survived entry to the editor. Reproduce with
`node tests/waypoint-browser.mjs --camps --fly`.

Independent Chrome QA checked the frozen ZIP and the v48 upgrade with
two open pages. The rollout had three passes. The update had nine passes
and two identical dependencies were reused. An interrupted update preserved
the old career and an unrelated cache.

In Chrome 159 on desktop Linux, the busy S51 view ran offline at an
emulated 844 × 390. A 10 s warm-up preceded 1,109 callback intervals in
30,032.2 ms. Callback p95 was 33.4 ms, maximum 50.1 ms and draw p95
26.9 ms. The previous v48 sample had 1,069 intervals at the same callback
p95 and maximum with draw p95 29.2 ms. These are single runs. Both
exceeded the 33.3 ms reference by 0.1 ms. The v49 sample SHA-256 was
`7c8f6da9c4a2a34725a96a2387a81121e1431ae7f681dc0a8c608d1d381ef700`.

S01 has no Raspberry Pi presentation result. S02 first-delivery comprehension,
S03 voluntary continuation and S04 follow-up interviews remain unrun.
S05 remains undecided and unrun. Simulated controllers and the stationary
headset view remain separate from physical hardware and comfort results.

Sites confirmed public deployment. All 15 files matched on each origin.
With scripts disabled, both previews, the crawler files and license were
available. Fresh anonymous profiles launched and resumed offline on both.
An external hosting challenge failed to load when offline on each origin.
No game request failed.

Independent testing used two existing v48 profiles. On each origin v49
cached all eight entries, waited until the last v48 page closed and
retired the previous cache. A new Chrome process opened offline and
continued the existing career. On sunwake.quest C5124 (`bd898f84`)
advanced to C5400 (`2ad58258`). On sunwake.jheusala.chatgpt.site C5428
(`c869f560`) advanced to C5700 (`09116a7d`). Both retained port 2 and
the 0/0/5 delivery record. Both versions in Node reproduced all four
save hashes. Independent public results archive SHA-256
`3a6fb828abaa5b786320c2aaa54626553a63a6ae3f56c84fe8b5bcc902bdbf9d`.

### Collision warning correction after v48

[VIEW02](../CHANGELOG.md#task-view02) uses the same eight fields in two
rendering paths. With a long brake instruction the right edge reached
x514 in a panel ending at x496 on the 640 × 360 grid. In Classic the
Contacts background painted over 32 lit pixels. The HD pass drew text
over the button instead. Muting the audio makes this instruction
especially important.

#### Check the repaired row

Start with the pre-contact save. Present the first frame after C12942
and leave the radio and Contacts visible. A late capture after the next
redraw can hide an instrument mismatch. Read the WATT text queue, render
Classic with the identical state, then compare the instruction to the
source glyphs after the buttons have been drawn. The original build failed
at the right edge. The repaired instruction uses x376 through x489. The
new timer starts at x340 and the longest value, 10.0S, occupies columns through x369.

- [Collision checks](../tests/collision.mjs) compare non-overlap, ink and
  unchanged saves. A supplemental control checked both stations, all six
  directions and 10.0 s and 4.5 s. All 24 rows fit.
- Independent controls found all 652 and 625 expected lit pixels at
  10.0 s and 4.4 s. The HD count inside Contacts fell from 193 to zero.
  The rendered rightmost pixel was x979 at 1280 × 720.
- The [expedition test](../tests/expedition.mjs) also checks the Cancel
  default and explicitly confirms departure to Echo and Meridian.
  This changes only the test driver.

#### What stayed the same

Source `163413b5cb9b9236cb30fb62f2a9b00a720f2a74727f772800285f5498a6b4aa`
has a single changed WATT file. Comparing its 2,344 compiled function
bodies with v48 showed only body 392 changed. Four integer coordinates
account for five changed bytes because 400 and 376 differ in both
encoded bytes. The same change appeared in the 2,355-body test module.
All other sections matched, including data, exports and memory.

The two versions read each of 163 saves in both directions. Each save
retained its bytes after storage errors and cold restarts. Two invalid
variants per direction failed without replacing the active slot, giving
652 checks. Two Node runs and Chrome and Firefox each matched the
[fixture](../tests/fixtures/orbit-transfer-01.json) at tick 120000 before
comparison with each other. Twelve controls changed consumption or a digest.
All twelve failed. Source lint showed the same 450 missing contracts and
90 missing inline tests as the reviewed baseline.

## Sites v50

[Play on sunwake.quest](https://sunwake.quest/) or
[continue on the original Site](https://sunwake.jheusala.chatgpt.site/).
Each address keeps its own saves. On the station approach release the turn
and watch for READY before docking. In Classic the repair message remains
legible when the save warning makes the game area smaller.

| Item | Exact identity |
| --- | --- |
| Game source | `dcc94fd10718c87236dfee9702bc112dbed44c8391b53e3be22ce066d12e35de` |
| Final test source | `13c62cbe88458b1eaac918f054ce5c96183ca1836e4e6a935b3cf56fab2975c0` |
| Build | `c6602620aa19be0d` |
| Wasm SHA-256 | `b4d27ae4b1903f39ac89356824ce425caae3ad778890e7b0f7fcefa7313281f6` |
| Ordered distribution manifest | `44496cc7907e6435285a2b55ba50073e19d2c0ae28075e6fbc6188b59e6f2032` |
| Checked ZIP SHA-256 | `4c3d14ec7410ad9c16d202a880f7604e90cdfc8980ea709f874bc4b10333e57f` |
| Dedicated Sites source | `0525da5a1c340efc62c45d8c2813de707328a1ad` |
| Archive SHA-256 | `32e337c7fd1bdbcd0892df6fe100828bf66812031007626b07402177d416ec49` |
| Sites storage content hash | `sha256:9c13c0228e4a86a22beee35f6eefa32ca78db3d44a167ef4ad74e011b9a13051` |
| Deployment | `appgdep_6b3169d86898819189f15924ae2df57f` succeeded at 2026-12-27T19:41:22.803173+00:00 |

### Reproducing the gate

Use the [v48 procedure](#sites-v48) with the 15-file [v49](#sites-v49)
distribution as predecessor. Run `SUNWAKE_CACHE=0 npm test` at the final
test revision with the pinned compiler and both recordings. This review
ran the 161 commands in their original order with two test-only
corrections and resumptions. The game, compiler, settings, dependencies
and package script stayed identical. Each earlier success was reused only
after checking the inputs and checkpoint files.

| Revision | Accepted commands | Reason for the next run |
| --- | --- | --- |
| `dcc94fd1` | 1–80 | Command 81 expected docking in mid-turn. The turn settled twelve ticks later. |
| `01ae4cd0` | 81–82 | Command 83 first predicted the Mill receipt without the updated arrival date. |
| `13c62cbe` | 83–161 | The courier check verifies both dates, settlement and the complete receipt. |

The first two processes exited 1. The last continuation exited 0.
The combined log has 2,559 PASS lines from successful commands only.
The [two failure controls](freeze-results.md#turn-timing-on-the-guided-return)
stay separate. Six test files changed at the first resumption and only
the courier test at the second. All 140 checkpoint files matched. The
five additional approach records matched before continuing at 83.

The three measured shell intervals totalled 838.591 seconds, including
17.191 seconds in the two unsuccessful commands and excluding gaps for
investigation. Successful Node process intervals totalled 813.018 seconds.
Child intervals already included in a parent did not count twice. The
uncached build took 174.727 seconds. The coverage threshold controls took
90.056 seconds and system-route took 83.302 seconds for four normal and
accelerated pairs plus intervention checks. The final braking process
replaced the last shell in place. Its PID and command were checked separately.

The separate WATTLE comparison first stopped in the compiler for unit
zero at the host default of 500,000,000 instructions. The fresh comparison
used the same pinned tools and inputs with `WATT_COMPILER_FUEL=100000000000`,
`WATT_COMPILER_TIMEOUT_MS=120000` and `WATT_COMMAND_TIMEOUT_MS=120000`
for that invocation. These settings apply to the build host only.

This comparison took 40.878 seconds by artifact timestamps, including
15.241 for the game units, 14.995 for the ledger units and 8.029 for the
guest test run. The two link intervals together took under 0.17 seconds.
These observations measure the chosen host and load.

The native and WATTLE results matched for six game and six ledger units,
both linked binaries and 87 guest checks. Each of 163 saves passed in both
directions. Invalid or truncated copies failed atomically 652 times.
The two Node traces, Chrome and Firefox each matched the 120,000-tick
fixture before cross-comparison. All twelve damaged controls failed.

The 16-file ZIP included three v49 dependencies. Independent Chrome QA
verified both old tabs, offline recovery, interrupted updates, refusal of
stale CSS and reuse of the identical touch script. The owner checks also
covered steering, offline landing and return, rescue, speech, warnings,
both built pads and [loaded final approaches](freeze-results.md#loaded-final-approach).
The [repair case](freeze-results.md#repair-offer-under-a-storage-warning)
compares actual scaled captures.

Node 24.24.0 gzip level 9 gave 1,680,986 bytes for the eight cached assets
and worker, 2,419,163 for all 13 current files and 3,030,691 with fallback
files. The game used 149 fixed pages or 9,764,864 bytes. In offline Chrome
159, S51 at 844 × 390 HD after ten seconds of warmup recorded 1,182
callback intervals in 30,015.3 ms. The p95 was 33.4 ms, maximum 50.1 ms,
draw p95 22.1 ms. The v49 callback p95 was also 33.4 ms. Sample SHA-256
`2348806d60eb48b21b895c0a29e4d99fcf07ffc2bb435add319bb69f1becd3e6`.

S01 still lacks Pi presentation measurements. S02–S04 remain unrun and
S05 remains undecided and unrun. Browser simulation gives no physical
controller, headset or comfort approval.

Sites reported a successful public deployment. Fresh anonymous profiles
at both addresses matched all 16 files, launched, loaded the pilot and
continued offline. Both preview images, static metadata, license and
crawler files passed with JavaScript disabled. A hosting challenge
script on each origin could not load once offline. Both games resumed.
The public checks log SHA-256 was
`120153f63bfe6fe9516b6ea2f2f9f04eab1dacdc2350cf83a831cf59555aeea0`.

Independent Chrome QA upgraded two retained v49 profiles on the public
origins. Each version had all eight cache entries. Closing the last old
page retired the v49 cache. Only v50 remained active. After restarting
offline the original 700-byte save was unchanged before Continue.

| Address | v49 before Continue | v50 after Continue |
| --- | --- | --- |
| sunwake.quest | C5423 `d42d14e1` | C5700 `dfa7369a` |
| sunwake.jheusala.chatgpt.site | C5720 `b38a71b3` | C6000 `1f5102fd` |

Both retained port 2 and the 0/0/5 delivery record. Node reproduced
both pre-upgrade saves byte for byte and matched the SHA-256 digests of
both new saves.
The local independent QA archive SHA-256 was
`ca5bedbf554dc85e0bf4b40040c5aaec5880b16e07228fae06de28e72b9f9172`.
The [public upgrade](https://sunwake.quest/) was detected 59.289 and
59.318 seconds after the direct worker script response on the respective
origins. Installation took 363 and 410 ms. Activation was observed 1.058
and 1.063 seconds after closing the last old tab. The earlier game
remained usable during the wait. Public QA archive SHA-256
`890234a85fbd753911066874c6c3286a6e6f82faa9945763c8098e10648baf9f`.

## Sites v51

The pilot can keep flying if an instrument tone fails. A failed receiver gives
a lost-contact message. Muting a delivered reply preserves its caption.
Site Works receives a fresh tap after landing and rotating the screen,
including the tested grayscale setting. The game and save formats are
unchanged. The release is public on both origins.

| Identity | Value |
| --- | --- |
| Source | `afb4d54f2377be338d1f9024a1dab44db0ca3b99eb8f990fd9bb24b49d7f006d` |
| Build | `eb82262081af2b04` |
| Wasm SHA-256 | `b4d27ae4b1903f39ac89356824ce425caae3ad778890e7b0f7fcefa7313281f6` |
| Ordered distribution manifest | `2f94db6a0946964fc65209ea016dbe735ce39d2ba1e82a3d9b2fc801b44ed864` |
| Checked ZIP SHA-256 | `849bebed395fc45fd6547facd404fb70682efa93b55ea37dfe7d8528985a7b50` |
| Source manifest, 754 files | `6ae6c37b267ecb2751dfe75f59bd4b8d5f925fb3cfdba3b05176eff1c8ac5a1d` |
| WATT c710564 | `107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81` |
| Dedicated Sites source | `2eb117af999ba8b5afa21a123bb5ed16f3c2bc5d` |
| Archive SHA-256 | `8a42c0c405a47cc91fb7071e2e6a46694f8aac39633acdead314adc9a83544cc` |
| Saved content | `sha256:b9ccc8220bf4ed152a8ee97ef22601d0bb948ab009fe56343181ccfee3e299e0` |
| Deployment | `appgdep_6b317bec24048191b455719b339d710e` succeeded at 2026-12-27T20:58:30.529137+00:00 |

### Reproducing the gate

Use Node 24.24.0, npm 11.21.3, the pinned compiler and the two recordings
from `assets/sound`. Enable the timing preloader and GNU time as described
in `docs/gate-timing.md`. Run
`SUNWAKE_CACHE=0 SUNWAKE_FRESH_PAIR=1 SUNWAKE_NATIVE_JOBS=2 npm test`.
The source, fixtures and compiler were checked before and after the run.
All 161 commands completed in order in one cold run with 2,559 PASS
lines. Elapsed shell time was 751.291 seconds. The browser suite ran on separate
CPUs while native checks were in progress.

The same 161 successful top-level processes took 742.761 seconds,
down from 813.018 seconds for v50. The 8.6% difference excludes failed
attempts and counts overlapping time once. C001 took 164.562 seconds.
C082 took 83.332 seconds, essentially unchanged. C105 took 47.597 seconds
with two workers and the same 51 ordered results. See the [timing report](gate-timing.md) for memory peaks, serial fallback and host load.

The guest comparison used `WATT_COMPILER_FUEL=100000000000` and
host compiler and command timeouts of 120,000 ms. Six game and six ledger
units and both linked binaries matched the native builds. All 87 guest
checks passed. The measured guest interval was 40.438 seconds. Readers
exchanged 163 saves with v50 in both directions. Each corruption and
truncation left the active state intact across 652 refusals.

### Play and update

Repackage with `node scripts/package.mjs` and the verified v50 distribution
directory as its argument. Both old host and stylesheet remain available
to the old page. All 15 files and seven integrity fields matched the
reviewed ZIP. With Node gzip level 9 per file the eight cached assets
and worker took 1,681,227 bytes. All 13 current files took 2,419,404 bytes
and the full set with fallback files took 2,806,835 bytes. The game has
zero imports and reserves 149 fixed pages or 9,764,864 bytes.

Both Node runs, Chrome 159 and Firefox 157 independently matched the
120,000-tick fixture. All twelve damaged comparisons failed. The 26 local
commands included two generations of approach saves, manual arrival,
rotation, phone controls, rescue and the v11 and v10 maximum saves.
The manual pilot carried five cells to a standstill at five metres.
The 640 and 1280 collision captures matched v50 byte for byte.
Instrument start and stop failures, a separate failed receiver, a
delivered but muted message and a covered display exercised distinct
failure paths. The grayscale handoff test used the identical 15-file
package in the earlier Site Works review.

Independent Chrome tests covered both old tabs, eight failed updates,
two unchanged dependencies, offline recovery and a successful upgrade.
After a ten-second warmup, the 844 × 390 HD offline Chrome 159 run
measured 1,188 animation callback intervals over 30,032.2 ms. The
p95 was 33.4 ms, the maximum 50.0 ms and the p95 drawing time 22.2 ms.
The v50 values were 33.4, 50.1 and 22.1 ms respectively. The local p95
remains 0.1 ms above the 33.3 ms reference. Sample SHA-256
`fad439ca9dc16aad7eb1dd51de3dd0ebc1df20a73f76530450eaee9cde41929e`.

S01 still needs Pi presentation measurements. S02–S04 remain unrun
and S05 remains undecided and unrun. Browser simulation gives no
physical controller, headset or participant results. VIEW03 remains open.

### Public upgrade and offline play

Sites retained public access to [sunwake.quest](https://sunwake.quest/)
and the [original address](https://sunwake.jheusala.chatgpt.site/).
Each address keeps its own browser storage. At both origins fresh
anonymous Chrome profiles verified the 15 files, loaded a pilot, launched
and resumed offline. With JavaScript disabled both social images, metadata,
license, robots.txt and sitemap.xml matched. A hosting challenge script
on each origin could not load once offline. Both games resumed.
The public log SHA-256 was
`dd3890e31175d56fb4d570a5b118e2a48ca99881d1814a6c722f72f4402cc1f6`.

Independent QA upgraded a separate existing v50 Chrome profile
on each origin. After a full restart offline, Continue used the same
700-byte save. Both pilots remained at port 2 with all five cells
consumed. Node reproduced both original saves byte for byte and matched
the two new save digests.

| Origin | Before upgrade | After offline play | New save SHA-256 prefix |
| --- | ---: | ---: | --- |
| sunwake.quest | 5722 | 6000 | `696026e7` |
| sunwake.jheusala.chatgpt.site | 6022 | 6300 | `526301fc` |

The two sequential upgrade checks took 148.195 seconds.
Each new cache held all eight expected entries. In the order above,
the update requests took 59.375 and 59.464 seconds to reach
`updatefound`. Installation took another 311 and 300 ms. Separate
requests for `sw.js` took 64 and 48 ms. These timings do not identify
the cause of the delay.

| Independent evidence | SHA-256 |
| --- | --- |
| Upgrade log | `353fb772e253531efa503c4d7591b648cbb7a466a0441b8b59d887ebd7040e02` |
| Native save check | `09eddc9947e35b2099926a2c3c88c0cf14372c6eedaf1d65a4108578534bdc91` |

## Sites v52

Approaching Coast, the range label now clears the pressure door.
The roof stays visible while the moon hides the lower part of the gate.
Lumen checks water, electricity and heat rejection together before each
shift. Pell shows the predicted mineral echo alongside the later return.
The save format is unchanged. The release is public on both origins.

| Identity | Value |
| --- | --- |
| Source | `bdda546d0a038b89eb4f2305b249108745646c1b77534f9ef043518608592001` |
| Build | `ee38c6bb419435ab` |
| Wasm SHA-256 | `d6800aa35873a0f953292a4a79dc536e54435ef32d9b0e8b4b328b69a73158a3` |
| Ordered distribution manifest | `755fbc8623e1baccbe3ec7b352cf65a235c81731219499c294368674e3421e3b` |
| Checked ZIP SHA-256 | `d486cb760434d6a09a5fc2e74325e77acd1703f47ae65feb1e876dc6df68d5e3` |
| Source manifest, 755 files | `adbe7e2029c4048a136f4c5eed0f9c0e5ab1524f67532e127d157447e8437e22` |
| WATT c710564 | `107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81` |
| Dedicated Sites source | `aa85a114ced8411e60017d4170ea30bcce60966e` |
| Archive SHA-256 | `0a9d44ee47334881fea4887390631e7ef9b89591f1097b1091221c48866a95e7` |
| Saved content | `sha256:33a4fd85455cea62a4a430cdafb3b85550ba827a36b04e172dbc8fbbb0f30f41` |
| Deployment | `appgdep_6b3188f694dc81918fd9cb7d940c2282` succeeded at 2026-12-27T21:54:08.813451+00:00 |

### Reproducing the gate

Use Node 24.24.0, npm 11.21.3, the pinned compiler and the two recordings
from `assets/sound`. Enable the timing preloader and GNU time as described
in the [timing report](gate-timing.md). Run
`SUNWAKE_CACHE=0 SOUND_INPUT="$PWD/assets/sound" SUNWAKE_FRESH_PAIR=1 SUNWAKE_NATIVE_JOBS=2 taskset -c 0,1 npm test`.
The source, fixtures and compiler were checked before and after the run.
All 161 commands completed in order in one cold run with 2,643 PASS
lines. Elapsed shell time was 849.701 s. Native, guest and browser checks ran in sequence.

C001 took 195.018 s, C082 took 82.853 s and C105 took 93.728 s.
The 74 coverage checks ran sequentially under the existing guard.
The timing report separates nested calls and wall time.

The guest comparison used `WATT_COMPILER_FUEL=100000000000` with
120,000 ms compiler and command timeouts. Six game and six ledger units
and both linked binaries matched the native builds. All 87 guest checks
passed. The measured guest interval was 42.587 seconds. Readers exchanged
163 saves with v51 in both directions. Each corruption and truncation
left the active state intact across 652 refusals.

### Play and update

Repackage with `node scripts/package.mjs` and the verified v51 distribution
directory as its argument. Both the old game and host remain available to
the old page. All 15 files and seven integrity fields matched the reviewed
ZIP. With Node gzip level 9 per file the eight cached assets and worker took
1,682,188 bytes. All 13 current files took 2,420,365 bytes and the full set
with fallback files took 3,014,822 bytes. The game has zero imports and
reserves 149 fixed pages or 9,764,864 bytes.

Two Node runs, Chrome 159 and Firefox 157 independently matched the
120,000-tick fixture. All twelve damaged comparisons failed. The 26
commands included old and current approach saves, cold return, mixed
controls, manual docking, rescue, maximum saves and both pad landings.
The collision images at 640 and 1280 matched v51 exactly.
The first browser invocation finished 20 commands before a process
interruption (status 143). The other six passed after verifying those
20 results and restarting at the incomplete loaded arrival check.

An additional 21 offline views covered Lumen, Pell and the Coast approach.
At 199.605 m altitude, 25 ice samples at x=320–330 remained clear of the
range label at x=378. Its 218 m reading still referred to the pad.
Across four phone layouts, 16 reports showed every measured line
and the action centres remained reachable. On desktop some Lumen
labels have lower contrast over the rings. The quantities and prices
have separate backgrounds. This check measured layout and interaction.

Independent Chrome checks covered three rollout scenarios and eleven
update outcomes, including reuse of two unchanged touch assets.
The S51 sample used the loaded yard, offline HD at 844 × 390, with
10 seconds of warmup and 1,141 animation intervals in 30.0155 seconds.
The callback p95 was 33.4 ms and the maximum was 50.0 ms, matching
v51. The drawing p95 rose from 22.2 to 24.6 ms. These callback
intervals do not satisfy the 33.3 ms device target. The raw sample
SHA-256 was `b666d0af072cc568e3ab2f7b7c4448de6a8b838465467db648de8f737d900b12`.

S01 needs Pi presentation measurements. S02–S04 remain unrun
and S05 remains undecided and unrun. Browser simulation gives no
physical controller, headset or participant results.

### Public upgrade and offline play

The existing Site retained public access to [sunwake.quest](https://sunwake.quest/)
and the [original address](https://sunwake.jheusala.chatgpt.site/).
Each address keeps its own browser storage. At both origins a fresh
anonymous Chrome profile verified all 15 files, loaded a pilot, launched
and resumed offline. With JavaScript disabled, both preview images,
metadata, the license, robots.txt and sitemap.xml matched. At
sunwake.quest a hosting challenge script could not load after going
offline. The saved game resumed. The public log SHA-256 was
`a9c3552c48b1d66e4dd23be1e20525b0c9e899227d18fa310ca3a7126f3a67be`.

Independent QA upgraded an existing v51 test profile on each origin.
The old cache continued serving the previous game during installation.
Each cache contained the eight expected entries. Closing the last old
tab let the new worker take over. After a full restart offline, Continue
used the saved career on each origin. Both accounts retained the original
cargo result of five cells consumed. Node reproduced both original saves
byte for byte and matched both new save digests.

| Origin | Before upgrade | After offline play | New save SHA-256 prefix |
| --- | ---: | ---: | --- |
| sunwake.quest | 6018 | 6300 | `b1440326` |
| sunwake.jheusala.chatgpt.site | 6300 | 6600 | `1c11079d` |

The two sequential upgrade checks took 150.185 seconds. In the order
above, the update requests took 59.211 and 59.282 seconds to reach
the installing event. Installation took another 296 and 521 ms. Most elapsed
time preceded installation. The measurements do not identify the cause.
Separate worker script requests took 50 and 54 ms. The two early
observations of registration on each origin caught `InvalidStateError`
during setup. The checks after the document was ready used the actual
worker lifecycle. Neither upgrade logged a page error.

| Independent evidence | SHA-256 |
| --- | --- |
| Upgrade log | `5f04a292095d405bf7b5bddf0e2f777ee6321f1d7640c655fea13ccc9cd4893c` |
| Native save check | `8d83d5296761c84f4c56b0e1d50bf271a52a386a32c4f6e79b3334b5c1cda667` |
| Local QA archive | `7d53f2c9202713cabd9f47d6e311bfc8d5cad85f328ae844ac193c08305fd9d7` |
| Public upgrade archive | `53f7bbbd22abf908a6f513e1a984beda3bdb88d6e80d54c5798bad647b105e8c` |

## Local v53 candidate

The terrain preview and landing now use the same outcrop flags at Coast.
The cockpit separates height above a raised surface from descent rate.
The calendar settles each year in order during jumps. A failed Web Audio
score start releases its source so that flight and radio inputs continue.
The phone title keeps both engine silhouettes and the bow in view.

| Identity | Value |
| --- | --- |
| Source | `97a9d4608d5d2318327411ba4288d8140368914fbf922471dd595fa2d9cd143c` |
| Build | `bf990e1ef3d1c063` |
| Wasm SHA-256 | `e470956e7543bed5dd31379ae3ee0cbf70cfe6073f780571b1bf4bb5e2333c0e` |
| Ordered distribution manifest | `96a3a9bd75226431c039e8059c790c128097df29ebf1174d23acc317a89234bf` |
| Checked ZIP SHA-256 | `76334b7c8298955bde5c45af65812315ffb4fed387942e51331d5d74e280efc9` |
| Source manifest, 761 files | `b01c4d41659c6c7b868e87e88f47cf1a9eb370a019bd927d2580ebfd2b26491c` |
| WATT c710564 | `107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81` |

### Cold run and restore checks

Use a fresh archive with Node 24.24.0, npm 11.21.3, the pinned WATT
and both original recordings. Use a fresh private timing file and the
per-process timing setup in [the timing guide](gate-timing.md).

```bash
export SOUND_INPUT="$PWD/assets/sound" SUNWAKE_CACHE=0 SUNWAKE_FRESH_PAIR=1 SUNWAKE_NATIVE_JOBS=2
export NODE_OPTIONS="--import=file://$PWD/scripts/test-timing.mjs"
taskset -c 0,1 npm test
```

All 162 commands passed in order in 741.211 s with 2,645 PASS lines.
The only added command was the annual order check, C062, in 0.819 s.
The previous 161 commands retained their order. C001 took 162.323 s
including 75.692 s for the six linked retests. The nine measured flight
sections ran inside C083, which took 81.380 s. Under the memory guard
C106 used two workers for 74 coverage calls. Those calls overlapped by
39.815 s. C106 took 45.922 s including 20 source queries. The v52 run
took 849.701 s on different game inputs with serial coverage. The wall
time difference cannot be attributed to one change.

The guest comparison used `WATT_COMPILER_FUEL=100000000000` and 120,000 ms
compiler and command timeouts. Six game and six ledger units and both
links matched their native bytes. All 87 guest checks passed, including
eight save notices. The guest interval was 40.166 s by file timestamps.
Both v52 and candidate readers accepted all 163 saves. Conflict and retry
renders matched. All 652 invalid inputs left the active state intact.

With the timing preload disabled, run `node scripts/package.mjs` with
the verified v52 distribution as its argument. The 17 files match the
ZIP. The older game, host, touch script and CSS remain byte-identical.
Both sets of seven integrity fields match. Node gzip level 9 per file
gave 1,683,132 bytes for eight cached assets and the worker, 2,421,309
for all 13 current files and 3,074,560 with the four older files.
The game has no imports and uses 9,764,864 fixed bytes.

### Local browser and update checks

The 26 browser groups completed on their first attempts in 574.417 s.
The run included the manual approach, loaded and empty docking controls,
touch and keyboard holds across rotation, interrupted rescue, local saves,
both sets of system-flight fixtures and the audio and visual alternatives.
All four replay paths matched the fixture at 120,000 ticks. All twelve
altered replay reports were rejected.

The following checks use the same 17 files. Use the local server and
the landing and Mayday fixtures described in the [browser instructions](../README.md).

- `node tests/score-fault-browser.mjs` took 5.657 s. On v52, a simulated
  score start failure stopped flight and radio painting. The candidate
  detached the failed source once and played a fresh block. The ordinary
  and injected paths each drew ten flight and six radio frames. They kept
  the pending Mayday receipt and matched the reference pause saves at ticks
  5262 and 5261 respectively. This addresses the playback failure in
  [AUD01](../PLAN.md#task-aud01). Listening and recognition remain open.
- `node tests/title-crop-browser.mjs` took 5.010 s. Before the fix the bow
  reached x=334.82 on a 320 px screen. An intermediate layout dropped
  footer contrast to 4.338. Both engine silhouettes and the bow now fit on
  all eight new and returning pilot views. The lowest measured contrast
  was 8.85. This v53 check used the original artwork. The later
  [Cutter comparison](freeze-results.md#the-cutter-in-the-opening-view)
  used a new local title image.
- `node tests/clearance-browser.mjs` took 3.801 s. The [survey and ridge comparison](freeze-results.md#observed-sites-and-ridge-clearance) separates the
  earlier logged contacts from the final package's 60 horizon cases,
  four phone layouts and cold reload. The same manual control survived
  the six-to-five instrument change.
- The additional Lumen, Pell and Coast controls used the five unchanged
  v52 inputs. All 21 offline states passed in 15.789 s. All 74 images
  matched v52. This includes 285 phone text rectangles across 37 scroll
  positions and 133 desktop ink rectangles.

With v52 as the predecessor, independent review ran the rollout and
update checks in 7.407 and 6.497 s. A missing game, a 404 and eight
wrong HTTP 200 responses failed installation. The prior version still
opened offline. The repaired update waited for both old tabs, retained
the save and the unrelated cache and started offline.

At 844 × 390 in HD the independent offline S51 check warmed up for 10 s
and sampled for 30 s. The 1,178 browser animation intervals had a
nearest-rank p95 of 33.4 ms and maximum of 50.0 ms. Draw p95 was
22.1 ms. The v52 comparison measured 33.4, 50.0 and 24.6 ms respectively.
The callback p95 remains above 33.3 ms. This is separate from target Pi
presentation timing, physical controls, headset tests and participant studies.

| Record | SHA-256 |
| --- | --- |
| Native log | `bbb584bbcb783915f23aef2b725d4d6d90a830ac1d0ce9854e4ff5538ba96231` |
| Timing log | `bf2350bd2ac3df27e06213dfbc21a5ac9a2ad9e932a122665629daf6ed1709ec` |
| Shared test manifest | `cfdf38f832035c5702b050488f5fb05f9a9ee9a5c3f4e0a0c2110535ce055ff8` |
| Additional browser manifest | `cab3c70633a4d99229b99b3cca7b666cfa010d809096445af4b2f8fc785e407f` |
| Independent local QA archive | `fa0bf919263e2914aba44c370facd3eec8633c8f6084e33fca3f00b5e540988d` |

The local review archive has SHA-256
`beca484362bc88d5f0b515bb671dc936692a4f7380f3f71c822c7cd42bcd4262`.
This record covers the local gate only. Public deployment and the two
live upgrades require separate evidence.

## Sites v53

The [approved build](#local-v53-candidate) went live on 30 December 2026
at 19:21:48 UTC. Both [sunwake.quest](https://sunwake.quest/) and the
[original Sites address](https://sunwake.jheusala.chatgpt.site/) remain
public. Each keeps its own browser storage.

| Record | Value |
| --- | --- |
| Build | `bf990e1ef3d1c063` |
| Dedicated Sites source | `a06a786cf9207b21f9273e44917f14ed2422eded` |
| Hosting archive SHA-256 | `0b9c14a86f175f0608400a2971c9a4aa8303dac31ebe893184250081725763a4` |
| Saved content | `sha256:e4c1203b9554e0f7783085f78afadad06c3a128564a1c42b62443d5da9b8fb21` |
| Successful deployment | `appgdep_6b3559c0f48c8191a0945d086b28d460` |

The prior Sites source matched all 15 v52 files. The new archive
contained the hosting manifest and exactly the 17 approved files.
The manifest is at `dist/.openai/hosting.json` in the archive and
`.openai/hosting.json` in the dedicated source checkout. The previous
game, host, touch script and stylesheet remain available to old tabs.

The first public check could not resolve the domain in the sandbox.
The first network comparison reported a Wasm mismatch on the custom
domain. A direct read then matched the approved 473,241 bytes on both
origins. The next check passed all 17 files but the test directory
lacked its local license reference. Restoring the matching original
license let the unmodified public test finish without a redeployment.

Fresh anonymous Chrome 159.0.8154.112 profiles verified all 17 files,
the eight cache entries, pilot selection, launch and offline resume.
`node tests/public.mjs` took 9.50 s on the custom domain and 9.06 s on
the original address with `GAME_URL` set to each origin. A hosting
challenge script could not load after disconnection on both origins.
The game resumed in each case.

On the same origins, `node tests/sharing.mjs` took 6.12 s and 6.20 s.
With JavaScript disabled, the canonical metadata, license, crawler
files and both preview images matched. The desktop and emulated phone
share controls sent only the game title and canonical URL to a test stub.

Independent QA upgraded two retained v52 Chrome test profiles. Each
kept its original save byte for byte while the new worker installed.
Both caches contained eight files until the last old tab closed. Only
the v53 cache remained after activation. After a full browser restart
offline, Continue advanced each save at port 2 with five cells consumed.
Node replay reproduced the saved results.

| Origin | Last v52 tick | After offline Continue | New save SHA-256 prefix |
| --- | ---: | ---: | --- |
| sunwake.quest | 6320 | 6600 | `10b15772` |
| sunwake.jheusala.chatgpt.site | 6622 | 6900 | `74db561b` |

The two sequential upgrades took 143.909 s. The independent live QA
archive SHA-256 is `0c0fb33f990c3918005fdb66885c4bfb8cff31cffa03daaaad6899ef39d8fcce`.

## Local v54 candidate

Five fixes at [the surface, flight and input boundaries](freeze-results.md#surface-flight-and-input-checks-on-31-december)
keep the rover stopped on the map, use the incoming ship's velocity
for the collision warning, retire a completed tow estimate, validate
the date of Pell's permission and measure the next phone press from
the last lift. The final change updates a rescue regression.

| Identity | Value |
| --- | --- |
| Source | `eb9ac7b4525b004361d418fc5d2ed173e73eae2f25a4f8638692443069f24f23` |
| Build | `0ac1f7ab58592d6d` |
| Wasm SHA-256 | `3ed7925ac60acc9669da2f1a9b146ab5d7beebd9773506cd49f815ab607db741` |
| Ordered distribution manifest | `5ba6185500f45a42e345e41b7032105f1c75b78a1447b786a86367d2a1c6237b` |
| Checked ZIP SHA-256 | `30de8b78b0815f5d67b82d94d385ea4b96f815a9477d236d46ae25260f3893f8` |
| Source manifest, 763 files | `4d92a9be31231aeb7dd220fb60df9507a4946a5493b8850da851a6a08c58683e` |
| WATT c710564 | `107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81` |

### Clean build and compatibility

Use the [cold run](#cold-run-and-restore-checks) with the same compiler,
Node 24.24.0, npm 11.21.3, both recordings and two native workers.
The first `npm test` on `e448362f` exited 1 after 571.375 s at C152.
The browser fixture producer hit the same outdated expectation.
[The corrected collision test](../tests/collision.mjs) passed seven
checks in 2.575 s. This was the only file that changed. Source lint
on the same 186 modules took 4.249 s. There were 119 clean modules,
429 existing missing contracts and 90 existing inline test findings.

In a new archive with `SUNWAKE_CACHE=0`, all 162 commands passed in
order in 784.104 s with 2,653 PASS lines. Build and linked tests took
210.917 s, system routes 72.231 s and the coverage checks 72.194 s.
The shell executed C162 in its own process. Match the arguments in
`package.json` before using parent process IDs to total the timings.
The WATTLE comparison took 45.451 s. All twelve modules and both
links matched their native bytes. All 87 guest results matched the
compiled tests. Both v53 and candidate readers accepted the same 163
saves. The 652 invalid inputs left the running game intact. The save
comparison took 23.649 s.

With the timing preload off, run `node scripts/package.mjs` with the
verified v53 distribution as its argument. Both builds and the ZIP
agreed on all 18 files, including five retained v53 dependencies.
Both sets of seven integrity fields matched. Gzip level 9 per file
gave 1,587,411 bytes for the eight cached assets plus the worker,
2,325,588 for all 13 current files and 3,458,183 with the five older
assets. The 473,776-byte game has no imports and uses 9,764,864 fixed
bytes.

### Local entry, controls and update

Ten successful groups used the first build. Of 642 recorded inputs
only the later collision fixture producer changed. The other 20 groups
used the final checkout, starting with that producer. The 30 successful
groups took 808.467 s in total. The manual approach and docking used
Chrome 159.0.8154.112. The two Node replays, Chrome, Firefox 157 and
Wasmtime 51.0.0 matched the independent fixture at tick 120000.
The uninterrupted replay has 120000 scheduled intervals and no
operations. The four others have 105000 intervals with the save,
reload and two warp changes. World and event hashes matched and
twelve deliberately altered browser and Node reports failed.

The offline A and B approaches preserved the workshop records.
The contact ticks were 22158 and 22145. Target errors measured
independently from XYZ were 12.675 mm and 11.631 mm. A keyboard
hold or a held finger through rotation left Site Works available
for a fresh action without changing either site.

The additional collision browser check first stopped at a missing
traffic file after two station cases and one idle case. Run both
`node tests/collision.mjs --fixtures` and
`node tests/movinghit.mjs --fixtures`. With the second input in place,
all four cases passed on four phone sizes in both control modes.
The Mayday check used a cold intercept and explicit fuel consent on
touch and keyboard. Chrome also exercised manual rover steering, a
waypoint, a manual override and offline crew delivery.

Independent review ran `node tests/update.mjs` and
`node tests/rollout.mjs` against the verified v53 package in 6.999 s
and 7.622 s. A first Chrome launch stopped before the test started.
The completed runs rejected a missing game, a 404 and eight mixed
HTTP 200 responses. The repaired update waited for both old tabs,
preserved the saved delivery and unrelated cache, and opened twice
offline.

At 844 × 390 in HD, the offline S51 check warmed up for 10 s and
sampled for 30 s. The nearest-rank p95 of 1,123 animation intervals
was 33.4 ms, the same as v53. The maximum was 50.1 ms. Draw p95 was
26.1 ms, up from 22.1 ms in the earlier sample. These callback
intervals remain above the 33.3 ms target at p95. Pi presentation,
physical controller and headset checks and user studies remain open.

The twelve additional checks took 299.370 s of successful test time.
The second driver exited 1 after the last result because it looked
for the original input manifest in its new output directory. A separate
reader verified the fixed manifest path, all inputs, exit statuses and
output hashes. It reused the recorded results without replaying the
game. All 74 screenshots and all 21 sets of rows and saved states in
the Coast, Lumen and Pell comparison matched v53. The lowest title contrast measured across
the four emulated phone sizes was 8.85.

| Record | SHA-256 |
| --- | --- |
| First native log, failed | `11d0da3eaed3fc6e569ec4fab24bde3d8119baa92ad9a923df3f9494a37a52f6` |
| Final native log | `4e0a16d44c0137c47e31fcd661ff378905dd15c909f66ea43c96af22ef5987b2` |
| Timing log | `ac9eddf086e744b370fa2fea0955bbc828afcc1b1790d09612d072058e6181ad` |
| Shared test manifest | `557172e2b61c4aa48f53950dcd8fa40f94359ffa777086617f254a76d77d7fb8` |
| Additional browser manifest | `c0f63b1cf8a1e6307090a3c69082ad004681f27660f047de198058d2e70d4654` |
| Independent QA archive | `ee17bd495e6c8e5b3d19833bdd79915d42bedfda04cf661d85e729380aeedd25` |

The local review archive has SHA-256
`a541925da9812938faae03d57fc22e7f646ced06d4da4c94d24ce33dc317f996`.
Independent review accepted the local R06 checks for this exact
distribution. Deployment and verification on the two public origins
are separate steps.
