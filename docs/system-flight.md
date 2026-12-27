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

## Remaining gate

The measured impulses cover these return legs only. Live departure,
surface dynamics with tides, attitude control, impact response,
thermal and life support accounting, voluntary guidance, abort,
persistent timeline identity and legal capture with one service remain
a combined acceptance requirement. The test continues to the opening
centre for measurement. It performs no coupling, fuel credit or berth
assignment. The old End Sortie boundary is still a failure.
