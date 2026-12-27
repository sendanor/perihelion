# A named recipient does not establish a landing place

FL06 · 27 December 2026 · local source review and executable diagnostic

**Result.** An already paid freight receipt stays paid exactly once. A second,
unpaid consignment of steel can be sold at Haven after closing a surface
flight without flying back. The normal menu and a fresh instance both
allow the sale. At Kestrel the same menu only offers to return the steel.
The game distinguishes the two markets. It has lost the distinction between
a remembered berth and a new physical arrival.

## Scope and reproducibility

This check is complete when a single synthetic career demonstrates station
identity, obligation, clearance, physical contact and payment independently,
including the wrong port, a refused command, a confirmed breach and a cold
restart. The check must reproduce the old failure before any future change.
It does not qualify a release or implement a new travel model.

- Game `42631ba2121b57a85544ba70f0be19bbe5ed6a0b8179b890d12900259665645b`,
  local build `da2b9725a5294c9f`. The parent of this test, `2f67480`, only
  changed documentation after that game revision.
- Existing native and guest matched core
  `c13771bb8cf7f698b0b051e150e7837c79c1ac1d6bc819e06106e1cccb8e6897`.
  No new build, browser or device run.
- Synthetic `build/land-berth.sav` from `tests/landing.mjs --fixtures`,
  SHA-256 `97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8`.
  Use the original 700 bytes. No live player state, memory edits to flight
  records or fabricated positions. The script selects HD text for label checks.
- With those two files under `build/`, run from the project root on Node 24.24.0.
  This standalone diagnostic is deliberately outside the release test list.

```sh
node tests/named-return-probe.mjs > trace.jsonl
sha256sum trace.jsonl
node tests/named-return-probe.mjs --require-return
node tests/named-return-probe.mjs --require-market
node tests/named-return-probe.mjs --require-clearance
```

The observation exits 0 with 41 JSON lines, nine entry trials, two surface
flights and 66 byte-exact loads, including repeated loads of the same state.
SHA-256 `067b088b1fda1f79c5d480ab86602cf4347fc1a5443211f34fb511d5186d4798`.
Each of the last three invocations independently exits 1 on this pinned core.
Check the precise reason below. A missing file, obsolete digest or failed
prerequisite is not evidence of the intended failure. A future candidate
needs its own reviewed pin and assertions, with the old trace retained.

The trace records C as the campaign tick and F as the local flight counter.
The six cargo entries are the freight flag, Rill cargo, paid run count,
last pay tick, spendable CR and citation count. The two tank entries are
onboard fuel and depot stock. Port is the stored lane leg or berth. Target
is the selected approach code on a flying leg. Neither identifies a physical
orbital socket.

## One payload, two separate promises

Continue at Kestrel at C4551 with 2 CR. Open 99, 108, 619, 622 and take
811, labelled `LOAD STEEL / HAVEN PAYS 1 CR`. Keep the steel aboard.

1. Choose 15, 53 and explicitly confirm 84. Acknowledge and release the
   scheduled slot using 1125 and 1127. The journal trip carries ordinary
   Haven freight in addition to the steel.
2. In a separate continuation use 15, 1120 and cycle to Haven. This flight
   only carries the steel. All 4,409 position and velocity samples match
   the first trip at the same campaign ticks. The attitude or steering
   record differs for the first 128 samples. The complete measured poses
   agree at the hold. Translation alone cannot prove a contract.
3. In a third continuation fly with freight, thrust for 120 ticks and
   select Kestrel. The original leg stays 3, the approach changes to 1,
   and retargeting leaves the measured pose intact. The contract does
   not follow the cursor.

Guide to a stop, wait and disengage guidance. Start each entry from the
same saved hold within its row. Request a berth or wait without a request.
Reload after 89 ticks, advance one tick and compare at the same pose.
The granted attempt uses ordinary manual capture. The unapproved attempt
opens the radio. Forced entry requires the separate rendered 1128 and 1130
confirmations.

| Destination and cargo | No approval, ordinary attempt | Granted, then optional steel action | Forced, then optional steel action |
| --- | --- | --- | --- |
| Haven, C9050, freight and steel | Held, 2 CR | 5 → 6 CR | 4 → 5 CR |
| Haven, C9050, steel only | Held, 2 CR | 2 → 3 CR | 1 → 2 CR |
| Kestrel, C5397, diverted freight and steel | Held, 2 CR | 2 → 2 CR | 1 → 1 CR |

Haven captures transfer 3,171 fuel units from the depot. Kestrel captures
transfer 476. At Kestrel the unsent freight clears without a run, and 812
returns the steel without pay. At Haven the separate action 814 pays 1 CR
once. Repeated handover and the stale confirmation leave the save intact.
An approved capture has no citation. Each forced entry adds one citation
and charges 1 CR in these cases.

`--require-clearance` fails at **NO GRANT**. A confirmed breach also settles
the 3 CR freight and transfers fuel. AT02 deliberately permits a physical
breach with a penalty. A receipt that requires prior permission cannot be
based on physical capture alone. Preserve the breach and its consequence.
Keep this distinction explicit when applying the approved rule to new
return contracts. No change to legacy payouts is made here.

## Two different paths to the same authority error

Retain the steel after each **granted** capture in rows one and three.
Select 99, 101, 930, 931. Verify first contact at 3,368 updates and the
hold at 2,980 updates after 936. Reopen that hold. The Haven save begins
`fd1070f9766c`, the Kestrel control `385557e000af`. Both have F6348.

- **Actual menu path.** In the hold, both a stale 44/814 command and
  a current 814 attempt with a fresh site epoch are refused.
  Select 1181, then 100, 108, 619, 622. Alternatively, reload after 1181
  and use 99, 108, 619, 622. No further simulation step occurs. At Haven,
  814 is now offered and pays 5 → 6 CR. Both paths give the same cold
  save beginning `863fa9e6e9bd` at C9050. The earlier freight count and
  pay tick stay at 1 and 9050. Time alone cannot distinguish capture.
  Actual manual entry also takes zero ticks, but changes the flying leg
  to a berth, clears readiness and transfers depot stock. In the sortie
  case port 0, readiness 0, radio status −1, fuel 10000 and depot 83242
  remain unchanged from the hold through payment. The 1181 handler
  calls no docking function. At Kestrel 814 stays unavailable. Both
  paths preserve the steel and give `3e28d78c5af9` at C5397.
  `--require-return` fails at **NO RETURN** when 1181 clears flight.
- **Isolated engine rule.** From a separate copy of the active Haven hold,
  the exported `tides_act(814)` itself accepts the parked lane address.
  The new 6 CR balance survives a reload with stage 4 and F6348 intact.
  Kestrel refuses. `--require-market` fails at **MARKET DURING FLIGHT**.
  This is a rule-level control. No market button was visible in orbit.
  The menu test starts again from the intact pre-call bytes.

A separate Node check using fresh site epochs reproduced the Haven hold,
manual capture control, refusal of the current in-flight UI command,
direct rule effect and both real menu paths. The review identified the
need to test current and stale commands and to pin readiness independently
of elapsed time. The observation now checks those explicitly.

## Source boundaries and implementation order

The return decision separates the chosen station, actual space and time,
and contractual recipient. A named station can be highlighted. There is
no default HOME destination, new home orbit, forced hull or automatic route.

1. **Destination and evidence.** Keep the selected body, active registered
   hull and destination independent of each job. See `course.watt:5–25`,
   `register.watt:29–38` and `passage.watt:86–139`. Seal and Key have
   opposite recipients and a separate account. A return must work even
   with no job. An approach code, coordinate coincidence, stored berth
   or old permission is insufficient.
2. **Physical state first.** Review the actual local body, the moving
   station socket, orientation and time reference before any playable
   bridge. Define which simulation advances motion and resource balances
   once per tick across launch, ascent, free orbit and return. Preserve
   local position, velocity, attitude, air debt, fuel and manual control.
   Unresolved inputs stay unknown. A historical weather remainder cannot
   supply an epoch. No new fields, mapping or conversion are authorized
   by this test.
3. **Continuous departure and return.** `lander.watt:217–249,380–405`
   starts the sortie and later clears 128 flight bytes on 1181. Replace
   that closure only when a reachable flight path exists. Keep the actual
   ascent state active across the menu and reload until a real approach.
   Retain retargeting, cancellation, no-job flight and recovery. Stage 5
   tug recovery is a separate rule. Removing the exit alone would strand
   the player.
4. **Shared WATT authority.** `game.watt:149` checks the corridor leg bit.
   `frontier.watt:104–110` can therefore report a berth while the lander
   is active. Bind station services to an actual present mooring. Recheck
   the body, station, hull, relative pose and rate, and addressed clearance
   at capture. Reuse `traffic.watt:137–157`, `berth.watt:39–63` and
   `sim.watt:202–230` where their lane assumptions apply. Keep the
   permission outcome separate from physical contact. No host-side grant.
5. **Settlement and persistence.** The lane currently settles through
   `course.watt:141–145`, `game.watt:169–186`, `voyage.watt:174–177`
   and `records.watt:60–66`. The wallet derives 3 CR per paid run in
   `journal.watt:214–219`. Rill uses `tides.watt:123–146` after a
   separate explicit choice. Require the correct recipient and permitted
   capture for the new return handoff. Recharge and credit once. Preserve
   the distinction between a station sale, local collection and an unrelated
   contract. Repeat the wrong port, stale authorization, collision, breach,
   no-update closure, save/reload and valid return controls on both sides
   of capture. Independent full, browser and release checks remain open.

This branch contains a diagnostic and source review only. No game code,
shipping assets, persistent format, compiler pin or deployment has changed.
