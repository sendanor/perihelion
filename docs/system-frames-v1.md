# Sunwake Quest · system frames v1

27 December 2026 · FL06 · geography decision and local test contract

## Decision and limits

Coast and Cape are two sites on one solid moon of the ringed giant.
The giant is a separate body. Haven and Kestrel Mill have distinct
trajectories in the same giant system. Neither station can be inferred
from the body just left. A player has no default home. Defining a home
later would be a separate preference, never a new body or a way to move.

The established topology is sufficient to reject a false destination.
It does not specify enough initial conditions to fly the missing leg.
This document versions the coordinate and acceptance rules. It assigns
no new orbital elements, simulation clock, storage fields or rights to
dock. The executable measurement is isolated from the game build.

| Fact | Authority | Limit |
| --- | --- | --- |
| Same moon, two sites | Geography decision and the same 10,000 m sphere in `descent.watt` | Surface gravity 1.5 m/s² gives the **moon** GM of 150,000,000 m³/s². Do not assign this to the giant. |
| Local ascent | `ascent.watt` and `lander.watt` | Retain actual XYZ, velocity, thermal state, reserve and elapsed ticks. The contact velocity is a landing result. Held motion is suspended. Resume the local state with 998. |
| Nacre, Vesper and Thorn | `ephemeris.watt` and `navplot.watt` | Existing model tracks 1, 2 and 3. Shared scale and central parameter permit [conditional comparisons](named-flight.md). They provide no placement of the moon or lane in the giant system. |
| Haven, Kestrel Mill | `sim.watt`, `course.watt` | In the lane frame the endpoints are (0,0,0) and (5600,0,0) m. Stored ports are 0 and 2, approach legs 3 and 1. Facing is 180° and 0°. These are local conventions. |
| Legacy transfer endpoint | `transfer.watt` home_state, `navplot.watt` nav_body, `navcontrol.watt` and `navigation.watt` nav_close | Index 0 is an implemented return track in the old planner. It carries radio, breach and fuel consequences. It does not identify a lane berth or certify a third station. |

### Why the old map cannot be relabelled

Starting at Kestrel at C4551 or Haven at C8660 permits the same existing
Nacre arrival at C44045 and the same legacy return at C300210. Closing
the planner (1111) can reveal different stored berths. Therefore assigning
endpoint 0 to either station changes a real career. Keep existing plans
readable with their original interpretation. Exclude that index from any
new target resolver. Do not automatically redirect it to a station.

In `planet.watt`, planet_draw explicitly scales the **scenery** by
20,000 m per radius and uses a different origin for each passage.
Neither this projection nor the visual eclipse specifies a body
ephemeris. The earlier conditional corridor demonstration (1bfc7fc)
laid a chord on a chosen circular orbit. It tested a transform, without
establishing the radius or the motion of the two stations.

There is a direct falsification test for treating both stations as
permanently fixed in one moving lane. Let D be the simultaneous vector
from Haven's socket to Kestrel's, U its velocity and A its acceleration.
A rigid embedding requires all three conditions at every instant.

- |D| = 5600 m
- D · U = 0
- U · U + D · A = 0

Differentiating squared distance gives the last two conditions. Even if
they hold, roll about the line of centres remains unspecified. For a
changing separation, stretching the lane would change distances, approach
speeds and collision envelopes. Measure each moving socket separately.

## Authority for a future playable connection

1. **World model.** Evaluate the giant, moon and station trajectories at
   the same committed 60 Hz tick. A node supplies a stable identity,
   parent, position and velocity in SI units, basis and angular velocity.
   Supply the socket offset and attitude relative to each station.
   The giant's gravity and physical boundary, the moon and station
   initial states, and the orientations and rates of the socket frames
   still need a consistent authored solution. An unknown edge stops a
   coordinate conversion. It never means an origin at rest.
2. **Flight.** Carry one active hull, its load, pose, orientation, air,
   power, heat and propellant through the change of frame. An orbit
   insertion spends one physical step. A view or target change spends
   none. An elapsed tick advances the common clock and accounting once.
   Include the same gravity sources in guidance and actual flight.
   The existing standalone gravity test is no evidence of a linked
   multi-body game. No forced craft substitution or automatic refuel.
3. **Target.** Select an actual destination independently of the current
   body and the contract. The named receiver can be highlighted. Plotting
   or cancelling cannot change pose or settle a contract. Manual flight,
   delegated guidance and abort preserve the path and resources. Resume
   from the last committed sample. Release held device inputs on reload.
4. **Capture.** Resolve the selected socket at the actual tick and check
   available approach, geometry, relative speed, full orientation, hull
   and addressed permission. In the legacy lane the physical checks are
   12 m, 2 m/s and 10° per fractional axis. The new model cannot inherit
   an unverified socket from this rule. Keep the existing deliberate breach
   consequence separate from permitted charter handoff. A different
   station cannot complete the contract. An arrival transition is the
   single place to supply shore services or enable a claim. Replaying a
   command, importing a save or opening a menu cannot repeat it.
5. **Compatibility.** Keep current valid saves, historic receipts and
   the existing staging and atomic refusal paths. A paid bag plus a
   flying ship can be legal. Validate the authority at the operation,
   not by guessing its history. No schema change belongs to this test.

### Frame composition

For a child frame at an epoch, let O and V be its origin and velocity
in the parent, R the child-to-parent rotation and w its angular velocity
in parent axes. A local point r with local derivative v maps to

```text
P = O + R r
U = V + R v + w × (R r)
```

Compose each edge to the nearest common **known** frame. Include the
socket's offset motion once. Subtract the addressed point's position
and velocity. For target axes rotating with respect to the common frame,
subtract their transport term before rotating back into socket axes.

```text
d = P_ship − P_socket
u = U_ship − U_socket − w_socket × d
local position = transpose(R_socket) d
local rate     = transpose(R_socket) u
```

The norm of u is independent of the final orthonormal basis. Full
attitude and aperture checks still need the basis. Querying the common
frame is sufficient for two objects already expressed in it. That is
the bounded scope of `tests/relative-motion.watt`. It performs the
subtraction and transport term only. It never constructs a missing edge.

### Time and storage

A common epoch must include elapsed moon flight, activity on the ground,
travel and waiting exactly once. Forecast-only delay stays transient.
Folding a completed elapsed interval into history cannot advance time a
second time. Current campaign C and local elapsed F are not this shared
epoch. The weather remainder discards complete 144000-tick periods. One
period is exactly three Nacre revolutions and 2.4 Vesper revolutions.
Identical weather can put Vesper almost 30 km away. Existing grants and
burn windows use C. Do not reinterpret them against a guessed epoch.

See the separate 8d6c8be signed range review. Counting elapsed periods
could support newly tracked careers after a compatibility review. Old
remainders alone cannot reconstruct the count. No reserve bytes are
reassigned, and unknown time never becomes a grant or a default phase.

## Acceptance and outstanding failure

The test requires finite, same-frame, same-epoch inputs and an exact
selected identity. Wrong identity, missing samples, stale time, mismatched
frames or overflow yield no measurement. A successful measurement has
no side effects. It cannot grant clearance, choose a destination, spend
funds or change the campaign. The test handles are local scratch labels.

The [four conditional flights](named-flight.md) exercise actual manual
motion. The two real courier routes test the existing lane only.
Over-speed, wrong target and missing permission must fail independently.
A valid approach and the correct receiver must permit settlement once.
The [service tests](berth-authority-probe.md) prevent the original
station from authorizing actions while another flight is active.

The open negative remains `1181` on both Coast and Cape. Without an
update the current game still clears the flight and exposes the prior
berth. The damaged Cape cabin gains air. Retain the active flight on
an attempted end, including after reload, until the ship reaches the
actual chosen station and capture succeeds. Provide a real way back
before retiring that legacy exit. Never strand a player by removing the
only working exit in isolation.

### Reproduce the isolated measurement

Use Node 24.24.0 and the game and synthetic input files from
`d45a45deb17ef30c9c9f2c25b77b0f07d5bb89bea84e44797176233a21f38d43`.
The original named-flight experiment still selects its own older module
when run without the new option. The new path pins the guarded game.
The compiler is WATT
`c710564fdb2ca4af1f598f79a3cc5d83f8eaa2e1132dafed2114f3ee3c9c9753`.

```sh
"$WATT" build tests/relative-motion.watt -o build/relative-motion.wasm
"$WATT" test tests/relative-motion.watt
node tests/named-flight.mjs --relative-motion > motion.jsonl
sha256sum motion.jsonl
node tests/named-flight.mjs --relative-motion --require-capture
```

The native and C3 microbuilds match at 613 bytes, SHA-256
`315b1a1b039ec9a723a68e4a3b235781420e8d0f32b1595c29671cbb30f83f07`.
Two inline test cases pass in each. Output rows retain the original
`203b7e93e3dbb95e864f257c9b38d9f088ce028988beb16a92fd1559f207be3a`
digest. The final command must still exit 1 for the missing capture.

The probe reads two disjoint 64-byte scratch samples. Each carries
entity and frame handles, a signed tick, and six f64 components. The
caller supplies the active ship, selected point, current tick and angular
rate separately. Tenure, permission and craft provenance cannot be derived
from coordinates. A caller that labels unrelated frames identically or
invents an angular rate can supply false data. No user save holds this
test representation.

- 87 comparisons, 160 rotated derivative checks, 345 refusals and two
  real lane arrivals. Partial overlaps can present two plausible headers
  but corrupt component values. On the first build 42 of 42 aliases were
  accepted. The fixed version rejects all 42. The 12 adjacent and
  separated samples still work.
- An independent numerical derivative check with seed 20261227 and
  mixed-axis rotations measured peak absolute component error below
  2.57e-10 across 960 values. All 160 reversed-sign controls separated.
  All 99 malformed queries and seven active-craft mismatches failed.
  A second matching hull identity worked. All 320 comparisons of the
  full measurement memory before and after the call remained identical.

Version 1 follows the first-flight and baseline geography and the target
identity, common-time display and clearance distinctions in Code Cookbook
rounds 113, 126 and 134. Those guidelines do not supply orbital elements.
The next review needs independently checked station and moon states, a
shared time origin, and a recoverable save transition. Until then this
module belongs only to the nonshipping tests.
