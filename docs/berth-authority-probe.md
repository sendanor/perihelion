# Which state can authorize a station service?

FL06 · 27 December 2026 · Station command checks

**Original finding on 42631ba.** The dispatcher refused all 90 attempts to use hidden
controls. Direct calls into six WATT rules were accepted during descent and
during a Nacre transfer. One such operation can produce an unreadable save.
No normal player route to that operation in flight has been demonstrated.
This is a reason to check authority at the operation boundary before adding
new flight interfaces. It does not justify rejecting previously valid saves.

## Guarded station services

After generating the original berth fixture with
`node tests/landing.mjs --fixtures`, run
`node tests/berth-authority-probe.mjs --require-mooring` on the current
build. The argument selects the regression. The unflagged historical
diagnostic below still requires exactly the original Wasm.

The service commands reuse the free-launch test. The stored lane berth
is a valid reference throughout a sortie. Access requires control of
the ship at that berth. A player can close the planner with 1111 before
changing the mass. Once committed, the burn and receipt retain their
original mass. The planner's own return, settlement and cancel commands
remain independent. Selecting a trader role alone is still allowed.

On build `44c2031212cf412b`, the six legal purchases or orders survive
both launch paths (12 saves). The same 90 hidden UI attempts fail. The
104 additional refusals cover eight commands at 13 boundaries, including
the pre-burn window, the paid burn before motion, matching Nacre, contact,
climb and held and free orbit. Each leaves the save, scene and account
unchanged with no new save request. Closing the plan at the dock and
buying the 900 kg hull still works. The previous `4cfe0081` binary fails
the same requirement with twelve unauthorized changes.

The independent Seal and Key control reaches the named receiver using
752, 757, guidance for 4108 ticks, velocity match for one tick and 15.
A settlement before departure survives reloading in flight. Calling 753
on an unpaid bag during the sortie has no effect at ticks 0, 60, 3368,
3428 and 6348 in both directions. Returning via 1181 still erases the
flight and defeats the check after that point. This is a separate open
failure. No world mapping, travel time or save format changed.

## Reproduce the original finding

Use the same frozen game and synthetic fixture as [Named return](named-return.md).
This is isolated from shipping tests and the normal build.

```sh
node tests/berth-authority-probe.mjs > services.jsonl
sha256sum services.jsonl
node tests/berth-authority-probe.mjs --require-mooring
```

With Node 24.24.0, game 42631ba / c13771bb and the 700-byte land-berth
fixture, the observation exits 0 and emits 32 JSON lines. SHA-256
`ec7a00dbeb07e5690ebb67f11938d4c94acce97516b95143e2e2312daf50befe`.
The requirement exits 1 with **SERVICE OUTSIDE BERTH**. It skips the
historical timing witness and emits the same last 31 lines before failing.
Only that exact failure establishes the unmet condition. The diagnostic
pins old bytes and is not a future release test.

The test is complete when the same starting career enables all six real
menu controls, each has an independent direct-call control, and the same
inputs distinguish a real berth, a lane flight, a timed passage, a descent
and an orbital transfer. It uses no edits to game state. Negative cases
must protect the live campaign, including the first update after injection.

## Controls and outcomes

Complete the Echo and Lyra journey with the original pilot. Return to
Kestrel after 24 world years at campaign tick 16878. Visit the Tidal Relay
and Rill directories. This provides the actual homecoming, three spares,
an empty box, 6 spendable CR and the independent 100 CR merchant account.
All six actions were available from their own rendered pages and each
result matched a direct call byte for byte while moored.

| Page | ID | WATT export | Measured effect |
| --- | --- | --- | --- |
| 22 | 260 | refit_act | 6 → 4 CR, 1,000 → 900 kg, kit 0 → 1 |
| 42 | 752 | passage_act | Merchant account 100 → 80 |
| 44 | 811 | tides_act | Steel box 0 → 1 |
| 45 | 840 | guild_act | Pilot selection bit 0 → 1 |
| 33 | 520 | sight_act | Observation request 0 → 1 |
| 34 | 550 | relay_act | 3 → 1 spares and dated repair |

For each row, load a clean instance of each state. Attempt the hidden
action through its original page with the current epoch, the current page
with the current epoch and the current page through touch_action. The six
visible positive controls above run separately. No WebXR, browser,
concurrent touch, file persistence or device behavior is inferred.

| State in a fresh instance | Scene | Hidden attempts refused | Direct calls changing bytes | Changed saves accepted by cold reader |
| --- | --- | --- | --- | --- |
| Moored, cockpit | 1 | 18/18 | 6/6 | 6/6 |
| Free lane, one tick | 1 | 18/18 | 0/6 | — |
| Wisp passage, one tick | 27 | 18/18 | 0/6 | — |
| Coast descent, one tick | 49 | 18/18 | 6/6 | 6/6 |
| Nacre coast, one tick after injection | 63 | 18/18 | 6/6 | 5/6 |

For every comparison the script records the original and resulting hashes,
tank level and the fields listed in table order. For the last two rows,
`original` is the hash obtained by **first** using the real service at
Kestrel and **then** flying. The other rows use null. All twelve positive
preflight saves reopened successfully. The six descent results and four
orbital results were identical to those positive cases. The orbital relay
record retains the different campaign tick, 21957 rather than 16878. Its
late version also reloads. Inferring where a player acted from the final
inventory would discard real careers.

## Why the remaining transfer result fails

Fork the same stage 2 Nacre window at C21956. Apply the internal refit rule
and command 1105 in opposite orders, with zero updates in between. Both
end at stage 4, C21956, 900 kg, 6,000 N and 4 CR. These calls deliberately
isolate the rule from the UI. A separate positive branch fits the real kit
through the visible workshop before starting the entire transfer.

| Refit timing | Tank | Spent | Readable |
| --- | --- | --- | --- |
| Before injection | 9971 | 13173 | Yes |
| After injection | 9968 | 13176 | No |

The 9,540-byte results differ at 100 and 144, plus the four checksum
ranges 464–467, 696–699, 1340–1343 and 9536–9539. The impulse is 3,136
mm/s (`transfer.watt:126–128`). At 60 Hz the charge is the ceiling of
3,136 × 60 × mass / (6,000 × 1,000), or 29 for 900 kg and 32 for 1,000 kg.
The old engine applies the later kit without rewriting the earlier fuel
receipt. The loader correctly checks the candidate drive and mass against
the paid fuel in `navsave.watt:109–143,239`.

At C21957 the direct post-burn call also yields a rejected candidate.
A failed import leaves both the submitted bytes in staging and the active
flight intact. Selling the kit again in a separate control restores the
original mass and a readable receipt, with 5 CR remaining. The sale is a
diagnostic control only. An independent one-off check reproduced the six
Nacre effects, six current-page refusals, different burn prices and atomic
import refusal.

## Original source owner handoff

The 42631ba tree contains 23 direct uses of `$at_home_port` in 14 modules.
The predicate in `frontier.watt:107–110` excludes corridor flight and
pending passage but lacks lander and orbital ownership. See also
`game.watt:149,385–399,433–435`. The real behavior depends on what each
caller does, not on how often the predicate is mentioned.

| Concern | Call sites in src, grouped by role |
| --- | --- |
| Command and route entry | charter:73, course:38, lander:335, navigation:111 |
| Station operations | fitters:46, guild:94, passage:102, refit:68, relay:100, shipyard:330, sight:104, tides:125 |
| Arrival consequences | fitters:28, shipyard:147 |
| Presentation | cockpit:423, guild:244, journal:156/174/190, passage:248, relay:223, sight:222, tides:234 |

A future implementation should share one WATT test for a current physical
mooring, then check station, action and authorization separately. Keep a
remembered berth available for planning. Do not equate opening an orbital
plan at the dock with committing a burn. Preserve the active navigation
receipt and both positive preflight and negative late controls. Review
arrival effects in their original order. Restrict services without blocking
a legal return, cancellation, recovery or a legitimate historic save.
A current-mooring check cannot by itself fix 1181 once the active state
has been erased. The physical return still needs its own accepted design.
