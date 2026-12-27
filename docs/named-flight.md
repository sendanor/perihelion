# Flight from a real ascent toward named moving points

27 December 2026 · FL06 · standalone experiment on the
[corrected ascent](orbit-entry.md) in `9fab3f4`

**Result.** With an explicit comparison phase, the real lander can fly
from either of two held states to the position and velocity of either of
two orbital tracks. The pilot can change the outcome by withholding a
burn. Neither the target selection nor the moving clock is part of the
shipping game. The existing orbital planner still reads the campaign
clock, which stays at 4551. No port has been assigned to a track.

## Conditions and limits

Nacre and Vesper are the two staffed platforms identified in
`src/navigation.watt`. Their state comes from `src/ephemeris.watt`.
The two modules share the surface model's gravitational parameter
150000000 m³/s² and axis convention. The comparison uses the full
three-dimensional state with platform Y and Vy equal to zero.
Nacre begins at +Z, Vesper at +X. The periods are 48000 and 60000 ticks.
No third reference, home designation, port remapping or implied berth is
needed. The point comparison establishes no hull or station clearance.

The independent variable t counts 60 Hz updates since the explicit
manual release 998. **Test inputs** for the initial phases are 10899
for Coast and 90196 for Cape. During replay the comparison samples
these phases plus t without wrapping at the weather period. They coincide
with the two initial weather readings. Weather does not determine the
phase of either platform. No epoch is inferred for an arbitrary save.
The game itself gives a different result. At the comparison matches the
distances to the platforms as reported by the frozen campaign clock
are 7.67 to 24.25 km. At the Cape to Vesper match, comparison time
189296 and weather phase 45296 differ by one 144000 tick weather cycle.
Using weather alone misses Vesper by 29681.119 m and 186.492 m/s.
The same error would remain hidden at Nacre, with exactly three orbits
per weather cycle.

## Reproduce

Use the exact new game from the ascent check, the existing independent
ephemeris module and the two synthetic inputs. The test verifies their
digests before play. The Coast seed is the 700 byte Kestrel career.
The damaged Cape seed has a three-person crew, an existing leak and
6508 weather ticks. Its +20 minute preview leaves the packed state
unchanged. Launch 932 commits the delay once. This reproduces the
boundary cases from f7abb43 and a1488e9 on the new binary.

```sh
node tests/named-flight.mjs > named.jsonl
sha256sum named.jsonl
node tests/named-flight.mjs --require-capture
```

[Flight code](../tests/named-flight.mjs) and [stick events](../tests/named-pilot.json)
run in Node 24.24.0. A burst starts at an absolute t and contains one
or more [duration in ticks, horizontal pixels, vertical pixels] triples.
The stick returns to neutral at the end of each burst. Offline numerical
targeting was used to choose these input sequences. The replay has no
steering solver. It calls the game's normal inputs and update, never
assigns an in-flight velocity or a position and never restores a future
pose to complete a burn. The only state imports use ordinary cold saves.

Require motion on every free tick, bounded change of velocity, nonnegative
reserve, no shore account change, no automatic landing, no contact, and
the same full trajectory hash after reloads. Compare the entire 128 byte
flight record on every tick through one full neutral revolution after
the match. At the sampled checkpoints the full packed state must reload
exactly. Test bounds for that revolution are 0.2 m and 0.002 m/s. These
are measurements of tracking precision, never a docking policy.

| Start | Track | t at match | Maximum gap (m) | Maximum relative speed (m/s) | Remaining Δv (m/s) |
| --- | --- | ---: | ---: | ---: | ---: |
| Coast | Nacre | 57594 | 0.028360 | 0.000148 | 332.741 |
| Coast | Vesper | 62071 | 0.076966 | 0.000384 | 325.195 |
| Cape | Nacre | 219522 | 0.066771 | 0.000485 | 327.793 |
| Cape | Vesper | 99100 | 0.175537 | 0.001141 | 323.344 |

The observation exits 0 with 81 cold loads and nine JSON lines.
SHA-256 `203b7e93e3dbb95e864f257c9b38d9f088ce028988beb16a92fd1559f207be3a`.
The separate SI calculation tracked 216004 samples over the four full
revolutions, including the endpoints. Mid-burn reload needed the same
fresh stick input. The test plan is external and the save contains no
new target ID or delegated command.

## What must fail

- Twenty ticks before the match, position is already within 7 cm but
  relative speed is still 0.217 to 0.510 m/s. Without the final burst,
  the range at the scheduled match is 6.83 to 15.60 m and speed error
  is 3.05 to 6.92 m/s. The independent single-tick omission left at most
  3.06 cm of initial separation and drifted 26.66 to 75.24 m in one orbit.
- Switching the comparison to the other track misses by over 3.8 km.
  Shifting time by two ticks misses by over 3 m. These are comparison
  failures. Actual docking and target choice are still to be implemented.
- Stale End Sortie, capture and courier actions cannot act through the
  flight screen at the matched point. The damaged Cape cabin stays at
  zero seconds of air, fault 4. No handoff or receipt is awarded.
- `--require-capture` exits **1** after the same report. On both actual
  held states, before manual release, 1181 still clears flight in zero
  updates. A fresh reader confirms it. Cape receives 60 seconds of air.
  A future return must retain flight until real permitted capture, account
  for time exactly once and use a validated destination and physical frame.

The chosen comparison axes and phases remain conditional. This is separate
from the playable change to the final ascent tick, any map decision,
integrated release approval and device verification.
