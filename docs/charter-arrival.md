# Charter reports at capture

27 December 2026 · FL06j · existing physical lane

## Acceptance

At the same tick and with the same ship, freight, target and permit, a
manual capture and a guided capture must commit identical saved records.
Check the first write, before another simulation step. A velocity match
alone, the other station, an excessive speed and a missing permit must all
leave the report and payment untouched. Repeat the claim after a cold
start. The test compares the full save on each branch.

Previously manual docking settled freight between ticks and left the
shortage report for the next update. At Haven the report could be late.
At Kestrel the player could open the market before learning of the
shortage. The previous game failed both direct comparisons at offsets
712 and 720–721 or 724–725 plus the envelope checksums.

The existing first-event rule now runs after a successful permitted
manual capture too. The full frontier update still runs once per tick.
The arrival hook does not advance crops, radio, equipment or the clock.
The existing deliberate override retains its separate consequences.
This change grants no new berth, cargo or service rights. It preserves
the manual decision to deliver the sealed parcel with 753.

| Received at | Tick | Fuel returned to tank | Depot after | Dispatch balance | Report |
| --- | ---: | ---: | ---: | --- | --- |
| Haven, Seal | 8660 | 3151 | 83262 | 80 → 140 | first shortage 8660 |
| Kestrel Mill, Key | 12769 | 3203 | 80059 | 120 → 180 | first observation 12769 |

Start with the unmodified Cutter at Kestrel, tick 4551. Use 99, 108,
619, 620, 752, 757. Guide for 4108 ticks, then compare one guided step
with Match (17), one step and manual Dock (15). Speed falls from
2.013357 to 1.913357 m/s. One target cycle addresses the wrong berth.
Two restore the geometry and lose the reservation. The latter opens
radio without settling. Claim once and repeat in reverse.

Two synthetic fixtures preserve earlier manual arrivals from ae02da7.
To reproduce them, keep the first manual branch, claim and launch back
without an intervening update. Save before and after the second manual
capture. The former reader recorded the first halt at 8661. Opening an
old docked save must preserve it byte for byte. Finishing the old
approach must retain 8661 and add the observation at 12769.

## Replay

Use Node 24, the pinned WATT and the ordinary build prerequisites in
[README](../README.md). Keep a copy of the previous game module for the
negative control. The first test requires the original 700-byte Cutter.

```sh
SUNWAKE_CACHE=0 node scripts/build.mjs --ledgers
node tests/landing.mjs --fixtures
node tests/charter-arrival.mjs --fixtures
GAME_WASM="$PREVIOUS_GAME" node tests/charter-arrival.mjs
```

The last command expects an assertion failure on ae02da7
`6a173eb5e49dcf90ee4bbebd98d9bd8a8edbbc4d6d77bb6d50aace535dc0019b`.
Serve the new dist with `node scripts/serve.mjs`, then run
`node tests/charter-arrival-browser.mjs` with the browser environment
from README. Stage one approach at document start. Freeze game frame time,
use the actual Dock button or Enter, then reload from normal persistence.

## Local result

- Build `34ed6ca1b72e184c`, native and guest C3 matched on all six game
  and six ledger units, both links and 73 guest checks. Game SHA-256
  `542e8f361fccbdbbadb0329a6874509cf1418433adae80135164a4f3ea4c49ad`.
  Ledger SHA-256 `ed55fce27691a44e230a7b57aeee2e52056ada96173578cf7baba84cae9d68cd`.
- Source lint, charter-arrival, charter, passage, register, berth,
  defence, customs, station-rejoin and berth-authority-probe with
  `--require-mooring` passed. Independent Node validation had 66 cold
  loads including 18 older saves, two manual and guided pairs before
  and after payment, and six alternate role and input checks.
- Offline Chrome 159 passed four cases at 320 × 568, 568 × 320,
  390 × 844 and 844 × 390. The two first-write hashes are
  `7851285cca8c575e03c40db878d2e5b35247ab9963b7ca50e308b74f5ceef81b`
  and `c9b09c5141296bc2c90824600f96d394324a79092eeeeef319599fada4624764`.
  Each survived another offline opening.
- Scope stops at the current lane. Shared world time, surface orbit to
  station travel and the zero-step End Sortie return remain open. No
  device, release or public acceptance follows from this test.
