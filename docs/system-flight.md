# One clock and moving approaches · FL06L–P

The 27 December 2026 starting model has one ringed giant and one solid
moon carrying Coast and Cape. Haven and Kestrel Mill follow different
trajectories. Legacy chart return point 0 remains a distinct chart record.
It identifies neither station and establishes no home for the player.
Keep [the earlier frame controls](system-frames-v2.md) and their failed
instant-return check. This calculation runs independently of the career.
It supplies no new save format and cannot settle a contract.

## Reproduce

From the repository root with the documented pinned WATT compiler and
Node 24.24.0, run `node tests/system-model.mjs`. The same check is in
`npm test`. The driver assembles the WATT sources into a separate one-page
module with no imports. It runs strict lint, inline tests and Node controls.
The game does not load this module. The local browser build at `33f737b2`
has a separate set of [time controls](../README.md).

- [Clock](../src/system-epoch.watt) and [integer tests](../tests/system-epoch.mjs).
  Evaluate E = C + 144000Q + H + F at 60 Hz. C is unsigned campaign time,
  H non-campaign history modulo 144000, Q its known whole-period count
  and F unmerged flight ticks. Reserve space through C = 4294967040.
  Reject Q above floor((9223372032559808767 − H − F)/144000) before
  multiplication. Widen H and F before adding. Transfer F into Q,H and
  clear F in one transaction to leave E unchanged. Unknown Q returns −1.
  A weather remainder alone never assigns an epoch to an older career.
- [Catalogue](../src/system-catalog.watt) and [trajectory evaluation](../src/system-body.watt).
  Inertial barycentric XYZ in metres,
  Y along the pole. IDs 1 and 2 have radii 40000 and 10000 m and GM
  9600000000 and 150000000 m³/s² respectively. Their common period is
  576000 ticks, giving a separation of 283397.3478922173 m from Kepler's
  third law. At E = 0 the moon lies on +Z and moves towards +X. Reduce
  the integer tick before converting to floating point. The rotating
  in-plane basis starts on +Z,+X. Haven (3) is the leading triangular
  point. Mill (4) has its own periodic displacement, starting 5600 m away
  with 3.35366 m/s relative inertial speed. The displacement series uses
  a 128-bit fixed-point phase increment. Its derivative and the primary
  rotation both enter velocity. The two opening centres are test particles.
  Their zero GM implies no spherical station radius or hull clearance.
- [Motion](../src/system-flight.watt). The same [gravity kernel](../src/gravity.watt)
  advances the trial and commanded ship using both moving massive bodies at
  the two endpoints. The one-tick probe rejects a negative or overflowing
  epoch, non-finite commands and overlapping or incomplete storage.
  [Independent controls](../tests/system-flight.mjs) include off-plane motion,
  both single-body counterexamples, large epochs and moving endpoints.
  Enumerate the immutable rows in identity order. Count nonzero gravity
  sources before allocating scratch, then evaluate their positions on
  demand. [Source tests](../tests/system-sources.mjs) inject a third
  force after the massless openings in a disposable module. They compare
  the resulting step with a separate sum and reject an absent row,
  zero radius or a one-byte overlap before writing the ship.
- [Opening frame](../src/system-frame.watt). The local inward X axis
  points from the other station to the selected opening. Y remains fixed
  and Z completes the right-handed basis. Subtract the opening velocity
  and the angular transport term before measuring speed. Body 4 addresses
  Kestrel approach 1. Body 3 addresses Haven approach 3. An actual request
  also binds the registered hull. The existing traffic rule permits ages
  90 through 7289 ticks. A request at the start of a 10800-tick approach
  expires before arrival.

## Controlled return legs

[Transfer inputs](../tests/system-return.mjs) are two conditional samples
from the chosen model. They reuse measured lunar states and impose
synthetic example epochs three weather periods beyond their direct
residues. They do not recover the elapsed time in a legacy save.
In the test the rotating thrust vector is sampled at each midpoint.
A fresh instance continues from the exact position and velocity before
the last thrust tick. Omitting that tick leaves a speed error above
0.116 m/s even with a position error below 5 mm.

| From lunar hold | Coast to Kestrel | Cape to Haven |
| --- | ---: | ---: |
| Synthetic release E | 442899 | 522196 |
| Unpowered wait in ticks | 0 | 2700 |
| Transfer ticks including burns | 273000 | 228000 |
| E at 1200 m approach | 715899 | 752896 |
| Position error there in mm | 1.19 | 4.24 |
| Transfer Δv in m/s | 133.45828 | 122.80878 |
| Approach Δv in m/s | 20.98034 | 20.99158 |
| First tick within 12 m | 726011 | 763008 |
| First tick also within 2 m/s | 726039 | 763036 |

[Terminal controls](../tests/system-approach.mjs) use a half-cosine
1200 m approach over 180 s. A disposable coast prediction supplies
the velocity correction for each next step. Only the finite command
advances the actual test state. The wrong opening stays over 4 km away.
See [readiness](#readiness-at-the-moving-opening) for the corresponding
radio, braking and attitude checks.

## Time selection and moving station contact

[Coast tests](../tests/system-contact.mjs) use the flight selector from
`overflight.watt`. Each interval requests at most the selected number of
ordinary 1/60 s steps. The driver cuts the interval at the next burn,
the start of the approach or a predicted impact. Compare all six state
components at each ignition, the impulse cost and the final tick to 1×.
The scripted burns and the entire 10800-tick approach run at 1×.

| Selected free coast | Coast to Mill | Cape to Haven |
| --- | ---: | ---: |
| 1× | 78 min 50 s | 67 min 5 s |
| 2× | 41 min 4.2 s | 35 min 11.0 s |
| 4× | 22 min 11.3 s | 19 min 14.1 s |
| 32× | 5 min 40 s | 5 min 16.7 s |
| 128× | 3 min 53.8 s | 3 min 47 s |

These are return-only budgets at 60 calls per second, rounded to 0.1 s.
They assume no other interruptions. The estimate counts a partial final
interval as one full call and includes the initial Cape wait. Rendering,
player response and life support events are outside this calculation.

[Station contact](../src/system-impact.watt) uses each station's frame at
both ends of a tick. The local chord crosses the game's existing hub and
wheel profiles and both banks of attachments. Keep the Mill casing's
asymmetric Z extent. A test selects neither target nor permit. The earliest
contact wins. The clear state stays at byte 1024 and the uncommitted endpoint
at 1072 in the separate [probe](../tests/system-probe.watt). A new instance
replays the contact tick from those starting coordinates.

In the 28 m/s axial overshoot both stations allow 522 clear steps. The
backstop intersection falls inside step 523. The Mill casing and Haven
collector cases instead stop after 42 and 35 steps. The 1 m/s controls
stay clear for 700 steps. All rates preserve those results. No station
profile is entered along either scheduled return or final approach.

The sweep approximates each tick by a straight segment in the moving
frame. Subtracting large inertial coordinates can round a mathematically
tangent segment onto either side of the wheel at 334 m. Compare a clear
path 10 nm outside and a radial crossing ending 10 nm inside. This is a
roundoff check. It establishes neither continuous arc accuracy at that
scale nor clearance for every approach or attitude.

## Readiness at the moving opening

[Admission](../src/system-admission.watt) reads consecutive observations
from the integrator, the selected body, a validated ship register entry
and the current reply. The segment must be clear. Use the existing limits
of 12 m and 2 m/s relative to the rotating opening. Compare the three
unrounded angles with the inclusive 10° limit. Reject invalid fits, a
changed registered hull and replies addressed to the other station.
A manual warning and a confirmed violation remain separate traffic
outcomes. Neither can override a physical rejection.

The model takes the current unit rotation as an input. In the shared
lane the Mill expects yaw 0° and Haven 180°. At Haven the pilot faces
the opposite way with the same down direction. Using the opening's
inward X and unchanged Y directly as the ship's forward and right axes
would turn the ship upside down. [Angle checks](../tests/system-admission.mjs)
cover 4802 combined orientations, both quaternion signs and steps of
1/1024° on either side of the limits. The roundoff allowance is 16
binary64 spacings at one on the squared norm and direction products.

[Both approaches](../tests/system-approach.mjs) supply aligned attitudes.
Range qualifies at step 10112. Speed qualifies at 10140. Omitting one
braking tick fails even with a valid reply. For the same permission to
cover steps 10140 through 10800, issue the call between steps 3511 and
10050 inclusive. The earlier neighbour expires at the end and the later
one is still pending at the first qualifying sample. The test replays
the last 661 steps from an independent instance.

The decision is read-only. A clear segment cannot establish its own
origin. Only the flight integrator can supply the actual preceding and
current states, hull, attitude and common tick. A test that passes an
arbitrary pair of endpoints cannot establish a flown arrival.

## Remaining gate at the isolated checkpoint

The measured impulses cover these return legs only. Live departure,
surface dynamics with tides, attitude control, impact response,
thermal and life support accounting, voluntary guidance, abort,
persistent timeline identity and legal capture with one service remain
a combined acceptance requirement. The test continues to the opening
centre for measurement. It performs no coupling, fuel credit or berth
assignment. The old End Sortie boundary is still a failure.

## Tracked career in the local game

The preceding sections record the isolated experiments. The game now
links the shared physical modules. Its entry point for the moon is
[depart_moon](../src/system-controls.watt). Run the following controls
with the same game and fixtures as the full suite. The first three
commands after the model use the legacy flight files generated by the
suite. The browser scripts need the local game server and Chrome.

```sh
SUNWAKE_CACHE=0 npm test
node tests/system-model.mjs
node tests/timeline.mjs
node tests/system-departure.mjs
node tests/system-route.mjs --fixtures --require-no-instant-return
node tests/system-max.mjs
node tests/system-fall.mjs
node tests/timeline-browser.mjs
node tests/brief-browser.mjs
node tests/system-browser.mjs
```

The dated clock counts 60 Hz ticks. With campaign ticks C, completed
weather cycles Q, history remainder H and active flight duration F,
E = C + 144000Q + H + F − C₀ − H₀. A synchronized copy starts at E = 0.
The weather phase still uses the original history. Preserve earlier
campaign appointments. Use E for the giant, moon, station motion and
system docking exchange. An elapsed interval advances one owner only.
Folding F into history on attachment preserves E. Rate selection batches
ordinary ticks and discards the unexecuted tail at a stop.

The v10 envelope retains the inner stream. A bound flight adds 56 bytes
for attitude and angular rates, then zero to two 32-byte remaining burns.
Each burn uses a half-open interval of F ticks and three acceleration
components. The 36-byte footer stores Q, the two origins, timeline ID,
target, authority, registered hull, burn count, inner version and checksum.
The largest file uses 10728 + 56 + 64 + 36 = 10884 bytes. Check all layers
before replacing the live career. Restore orders and motion, release held
controls and start at 1×. The [format tests](../tests/timeline-envelope.mjs)
include resealed invalid state, identity, pose, order and clock controls.

A new browser career starts dated. Earlier careers remain undated unless
the pilot confirms a separate copy after a fresh lawful docking. A saved
position alone cannot earn that offer. The browser writes and verifies
the original first, and checks for a changed slot before writing the copy.
Local storage has no cross-tab compare-and-swap. Export important flights
and keep only one tab active. The original download belongs to the session
that made the copy. A previous reader needs the exported original.

The legacy [frame-chain diagnostic](../tests/frame-chain.mjs) deliberately
uses two undated saves. Its strict switch still identifies the historical
End Sortie shortcut. That recovery has no absolute epoch and cannot start
a synchronized timeline. Keep this witness separate from the strict
tracked test, which starts from the same two old careers, makes an
authorized copy at an actual berth and flies both ways. Wisp keeps its
separate ferry and local orbit. No connection to another system is tested.

### Local reproduction on game 414b8044

All three flights began with 800 m/s at release. The assignment survived
departure, transfer, descent, ascent and return. Each pair of 1× and
accelerated runs produced the same checkpoint and final receipt bytes.
These are simulated ticks, including any chosen preflight delay.

| Start and destination | Delay | Surface contact E | Orbit E | Latch E | Δv left before latch | Receipt SHA-256 prefix |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Haven via Coast to Haven | 0 | 292580 | 295560 | 611748 | 22.729 m/s | 22d110b6 |
| Haven via Cape to Mill | 0 | 291353 | 294333 | 562137 | 58.536 m/s | b56aec30 |
| Mill via Cape to Haven, leak | 72000 | 398758 | 401738 | 677657 | 71.181 m/s | c4bdccf1 |

The route test checks the last descent and ascent steps, persisted burns,
the station picker, manual cut, resumed guidance and loss of permission
on diversion. Recheck a swept step and current motion at the opening.
The scripted approach reaches 12 m before it meets the speed limit.
It enters securing at approach tick 10140 and permits a final latch at
10800 with a valid grant. A normal latch retires the allocation, records
the actual station, connects shore air and transfers only available fuel.
The leak persists. Ordinary lane inspections keep their prior behavior.
The existing deliberate radio breach remains a separate lane procedure.
The excursion latch requires clearance. A named courier still claims
payment separately at the correct station.

[return-max.sav](../tests/fixtures/return-max.sav) is a synthetic,
game-produced file with two remaining burns. The pilot returned to
Kestrel Mill at campaign tick 6658 after a Mist service, began a new
timeline, delayed 72000 ticks, chose Cape and took damage before contact.
The file starts the return to the Mill at E = 401738. The maximum-size
test branches before the call. At the same endpoint age 7289 permits a
latch, age 7290 requires renewal and an unanswered request gives no service.
A duplicate command and a cold restart cannot repeat the service.
The separate impact probes deliberately modify and reseal copies of this
file. They do not stand in for the flown routes.
