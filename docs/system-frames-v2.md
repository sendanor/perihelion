# Sunwake Quest · system frames v2

27 December 2026 · FL06k · read-only coordinate conversion

## What the game can identify

Coast and Cape lie on **one solid moon**. The moon, Haven and Kestrel
Mill belong to the same ringed giant system. The giant itself has no
landing pin. Each station requires its own trajectory and docking point.
A contract may call attention to one of them. A change of selection,
a permit and a physical capture are three separate events. This follows
the confirmed geography and the distinction between navigation, target
selection, encounters and docking in design rounds 43, 113, 126 and 134.

The wording “Home orbital platform” in the 42631ba README referred to
the [planner's existing return orbit](return-orbit.md). Index 0 has a
trajectory, fuel cost, a radio exchange and a violation record. Keep all
of them readable. In the previous build two different lane berths yielded
the same 44 planner bytes at C300210 after Nacre. Closing that view exposed
the original port and pose in each case. The label supplied no evidence
for a third station, a station alias or an automatic player preference.

This step extends [v1](system-frames-v1.md) from a pair in common axes to
two paths of moving axes. Its acceptance test requires signed tick and ID
checks, independent velocity estimates, real observations from both sites
and both lane ends, and rejection when a path is absent. It introduces
no new orbital elements, public game exports or persistent fields.

## Which paths exist

| Origin | Available child observations | Authority and missing information |
| --- | --- | --- |
| Nonrotating moon frame | Coast and Cape aim points | `clearance.watt` supplies X and Y. `descent.watt` supplies positive Z on the 10 km sphere. `pilot.watt` supplies east, north and up. A beacon, a touchdown and a survey origin can differ. |
| Lane frame | Haven and Kestrel points | The current lane uses x = 0 and 5600 m respectively. The approach IDs 3 and 1 map to docked ports 0 and 2. Speed is measured along lane axes. The station attitudes and orbital motion in the giant system are unresolved. |
| Giant system | Common membership | A flight across branches needs the moon and both station trajectories, physical boundaries, a common time origin and oriented moving sockets. Neither a scenery scale nor a contract ID can supply an edge. |

In the current local model, Coast is at (56, 56, 9999.686395) m and
Cape at (1500, −1200, 9813.765842) m. Their straight chord is about
1922.820442 m. The chord is a geometry check only.
The existing surface GM belongs to that sphere. Wisp remains a separate
identity even when coordinates happen to agree.

## One observation, one tick

[The WATT module](../tests/frame-chain.watt) takes a point and a bounded
tree of **known** frames. All data are transient, little-endian inputs in
a separate 64 KiB memory. The measurement exports six f64 results and
writes no memory. A failure returns six NaNs together. The bounded layout
is test input only.

| Record | Byte offsets and units |
| --- | --- |
| Point, 64 bytes | Entity and parent handles at 0 and 4, signed i64 tick at 8, position at 16 in m and coordinate derivative at 40 in m/s. |
| Edge, 160 bytes | Same prefix for the child origin. A row-major 3 × 3 basis at 64 maps child to parent axes. Angular velocity of the child relative to its parent, expressed in parent axes, starts at 136 in rad/s. |

The caller supplies the nonzero root, active hull, selected frame and
current tick independently. The point cannot supply its own authority.
All 1–16 table entries must be distinct, finite, at that same tick and
ordered parent before child. Reject disconnected parents, cycles, aliases,
a repeated hull ID, a missing address, zero target or an invalid basis.
Basis rows X and Y must be orthonormal and X × Y must equal Z within
1e−12 per check. This tolerance concerns representation only. It grants
no contact clearance.

Climb the higher row index until the two paths coincide. This finds
the nearest common frame without ever adding an unnecessary distant
origin. The highest index strictly decreases, bounding recursion by the
number of rows. Apply each upward transform and then the inverse on
each target edge. For child coordinates r, v and parent offset d,

```text
d = R r
P = origin + d
V = origin_rate + R v + angular_rate × d
r = transpose(R) (P − origin)
v = transpose(R) (V − origin_rate − angular_rate × (P − origin))
```

A socket offset rotating with its parent contributes a velocity even
when steady in local coordinates. Neither branch gets a second spin
term. The returned rate is in the selected axes. An origin match is
insufficient for docking. The point record deliberately carries no
ship orientation and the solver cannot approve a latch or service.

A common world tick is still required. The test only uses the observed
interval on a given route. In the two bounded sorties, C is campaign
ticks, H the previous weather history and F the active flight counter.
Neither test crosses a history wrap. The interval is ΔC + ΔH + ΔF,
including the committed Cape wait once. A forecast adds nothing. Folding
F into H adds nothing. This preserves a relative interval without
claiming an absolute epoch for an old file. A missing count of complete
144000-tick periods cannot be reconstructed from a remainder. The lane
test uses C in its own snapshot and never equates it with sortie time.
The signed range review at 8d6c8be remains separate.

## Reproduce

Use the [arrival build and fixtures](charter-arrival.md) at ed57306,
including `node tests/charter-arrival.mjs --fixtures`. Generate the
damaged Cape control with the existing `air-departure.mjs --fixtures`
sequence in the full test script. Use the same compiler pin as v1.

```sh
"$WATT" build tests/frame-chain.watt -o build/frame-chain.wasm
"$WATT" test tests/frame-chain.watt
"$WATT" lint tests/frame-chain.watt --strict
node tests/frame-chain-oracle.mjs
node tests/frame-chain.mjs
node tests/frame-chain.mjs --require-no-instant-return
```

The last command is a separate **failing requirement**. Keep it
visible until real capture replaces End Sortie. It checks preservation at
the command and after reopening. Even a disabled control could pass this
negative. Require a separate successful physical return with a permitted
service before accepting the journey. Test identities such as the active
point handle are scratch values, never proof of hull registry or ownership.
The game runs at 60 Hz. A query advances no world tick.

- Native and WATTLE C3 each passed six inline cases. Both built the
  same 1683-byte Wasm, SHA-256
  `94827f71d53b12fbdaa2aa26476300dc16c10cdef10386b67cfb5dbae68d89e0`.
- An independent [quaternion oracle](../tests/frame-chain-oracle.mjs)
  differentiates positions at six nearby times. 174 valid readings
  agreed within 5.57e−13 m and 1.38e−10 m/s. 472 malformed requests
  were refused. Memory stayed unchanged in all 646 comparisons. A
  separate build with only the upward Y transport sign reversed
  failed 122 comparisons. These artificial motions test the equations.
  They assign no game orbits.
- A second independent calculation used rational derivatives for
  71 cases. Maximum differences were 3.89e−12 m and 9.43e−14 m/s.
  All 84 valid and 72 rejected calls preserved the entire input memory.
  A point at the target position still had 5 m/s relative speed.
- Both the 42631ba and ed57306 games opened and re-saved the same
  156 synthetic files byte for byte. All 624 damaged or truncated
  inputs across the two readers left the active record unchanged.
  The SHA-256 of the concatenated files in filename order is
  `852348cce3ee733db83b320bfb0c20a2a7f56dbd7256e66a16fc121d504c08d6`.
- [Real game controls](../tests/frame-chain.mjs) yielded 46 measurements,
  84 refusals and 14 cold loads. Both sites used the actual aim vectors.
  The last guided ascent step and a manual coast reached the same pose
  and reserve. The held state did not move for 60 updates. Releasing
  guidance, saving and continuing moved the same ship one physical tick.
  The contact report was excluded from motion measurements. Both lane
  approaches used their actual reservations, speed and port. The
  [station tests](charter-arrival.md) check rejected approaches and
  one payment independently.

| Route | Descent | Ascent | Committed wait | Total elapsed | Remaining Δv |
| --- | ---: | ---: | ---: | ---: | ---: |
| Coast, 931 | 3368 | 2980 | 0 | 6348 | 339.595183 m/s |
| Cape, 932 | 4157 | 2980 | 72000 | 79137 | 349.034405 m/s |

## Remaining physical failure

On both routes command 1181 clears F without a physical approach.
The result persists after reopening. At C4551 the resulting (H, F)
pairs are (6348, 0) and (85645, 0). Cape air changes from 0 to 60 seconds
and fault 4 clears. Preserving the weather sum does not justify this
service. Until a viable flight replaces the legacy connection, simply
removing the command would strand the pilot.

Next, supply independently reviewed common-time trajectories and socket
frames. Bind them to the live hull, mass, resources and current target.
Prove the authorization, geometry, speed and orientation at actual
arrival, then service once. Preserve alternate stations, manual flight,
delegation, cancellation and cold recovery. Keep the planner's existing
dates and role separate. This step does not choose a default ship, home,
orbit size, phase or conversion from weather to world time.
