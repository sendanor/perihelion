# Sprint 2 planning baseline

Design review reached 200/200. Round 200 guides the next decision. Jaakko-Heikki must explicitly approve implementation and release separately. Preserve the running alpha. A decision to make no change is valid. PS4 compatibility is a separate investigation.

## Code Cookbook references

Retrieve by slug and revision with both documentation and instructions. Two reads agreed on content, identity, editVersion and pending status for every entry. Recheck before use. Preserve Sprint 1 as history.

| Record | Slug | Revision | editVersion |
| --- | --- | --- | --- |
| 191 | perihelion-alpha-source-pin | b5962047-ae08-4ffd-999e-2e7f805549db | 1 |
| 194 | perihelion-return-to-pad-slice | 13d15433-38b0-41f9-80e6-79c1e21a81c4 | 1 |
| 195 | perihelion-pad-independent-qa | 829ab34b-e470-4a0a-a21c-9935d7407e73 | 1 |
| 196 | perihelion-round-traceability | b7ad6309-85d0-446f-8f99-1f3b01db915f | 2 |
| 197 | perihelion-design-dispositions | 381269b2-0813-49ee-8b5a-b8f43dc410c3 | 1 |
| 198 | perihelion-pad-delivery-sequence | f3ac0deb-a600-445e-9986-b1ad876bb48e | 1 |
| 199 | perihelion-final-readiness-audit | 1299d0e3-5188-4f3e-a5b1-6c1f8a299cae | 1 |
| 200 | perihelion-two-sprint-delivery-plan | 6c58512a-15c1-4464-a53f-f340089559e1 | 1 |
| hub | perihelion-game-design | c3ef67cf-0d39-4c5d-8137-db2d65633abc | 23 |
| S2 | perihelion-second-100-design-program | 60c09e7d-7ef7-4580-bdca-a6e52cec8d56 | 34 |
| S1 | perihelion-100-iteration-design-program | 53b855ad-3841-4280-8932-22526da5cae3 | 88 |

Round 196 covers 1–100 in documentation and 101–200 in instructions. Both halves together give 200 ordered rows with 189 distinct revision IDs. The index records earlier editVersions for rows 1, 101, 191 and 194–200. Use the direct checks above. Round 197 primary intervals expand to each round exactly once. Keep its requirement-level checks even where broader implementation is deferred.

## Source and release boundaries

A detached local clone from repository objects had an empty porcelain status including untracked files. Git reported SHA-256. Recheck with git rev-parse --show-object-format and git show -s --format='%H %T %P' on each independent checkout.

| Object | Full identifier |
| --- | --- |
| Round 191 commit | 8781a575a46bfaed243ff2ad95beef6c44f2628560e7d7d24fbd35e4b2fce7d5 |
| Tree | 94f300db0cd766c896d7285300169263041501e239b5a81d7b1e1a4ebc53a28c |
| Parent | 562a4e387c7734aac0cb585e114d2ab2a627141da822a36d61bcd81f41649252 |
| develop before this note, 34 commits ahead | 5d98dc25dacc9434e4b478c467893ec8aa50345301c50b0ca59aa61dee4c97f6 |
| Delivery fixture SHA-256 at both revisions | 9daca655b93746e39cdc97802a84e06539f6a4129b8b2e7032a4283540a9c2c9 |

Archived v34 build 8b2edc9096e5594d contains game.de9834884f531aba.wasm with SHA-256 de9834884f531aba1aaa04d97172ed9c1883b6693d29f62a185541b33d105136. Historical live parity remains unverified in this review. Keep the staged v35 candidate b6705457988df257, released v35 78e171c0b6efc350 and documented v36 67b67560f1281b2a separate. Preserve each version's saves. Never roll back the public site to obtain evidence.

On 2026-12-25 independent QA repeated the detached checkout in a separate local clone. Both checkouts had empty porcelain status including untracked files and matched all source identifiers and the delivery fixture digest above. Only AGENTS.md, PLAN.md, README.md, docs/verification.md and docs/outpost-approach.png differ from the sole parent. The earlier report of feb1d25aedc771a4 belongs to that parent. The separate reproduction below used the exact round 191 commit.

The [historical verification record](verification.md) and QA archive document v34 checks on both public origins. All 15 paths passed after a retry, allowing a bounded hosting addition to HTML. The active 347157-byte Wasm matched the local archive. Complete original responses from both origins were unavailable for independent revalidation.

## Gate A fixture provenance

The initial source review identified this preparation order. The [runtime comparison](#runtime-comparison) below records the later local run.

1. On the untouched baseline, `node tests/landing.mjs --fixtures` supplies land-berth.sav, land-reentry.sav and land-parked.sav under build/.
2. `node tests/waypoint.mjs --fixtures --rim` consumes those inputs and supplies build/patch-pair.sav.
3. `node tests/camp.mjs --fixtures` reads that pair. Preserve build/camp-start.sav for B and build/camp-start-a.sav for A. The pinned B case reaches two paid modules and zero completed after command 957. Preserve a separate snapshot there before advancing time. The starting save alone does not represent prepaid work.
4. Verify the B checkpoint has 120 ticks remaining and 9 ore. The later camp-unfinished.sav represents a different return phase and cannot substitute for this snapshot.
5. Preserve build/camp-port.sav for both camp-view and the offline return. Also retain build/patch-south.sav and build/camp-both.sav for the isolated geometry comparison. Record hashes before comparison and reuse the exact same inputs for each candidate. Keep copies used for geometry isolation separate from authoritative saves.
6. The pinned waypoint-browser script prints the contact tick without asserting baseline equality. Independently compare each candidate tick with its recorded control for desktop A and 844 CSS pixel wide touch B separately. A passing range check alone leaves timing unverified.

## Runtime comparison

Local developer run on 26 December 2026 (Finnish time). Rechecked all eleven pending references above, including both halves of 196, plus the 192 and 193 revisions linked from 200. No change to the recorded revision or editVersion values.

Two independent detached local clones with clean status before and after the runs used the round 191 source above and develop at `c2069594b1e18c4eda339160177b50b40d24b92b62a21bf7280a26eb0437a0eb`. Linux 6.18.55 x86-64, Node 24.24.0, Playwright 1.62.1, Chrome 159.0.8154.112, Python 3.14.8 and Wasmtime 51.0.0. WATT 6604aca executable SHA-256 `2d94552ef5f83eebd8cae24d2c388d6c06d70d8ba093fcc5521174ae6739d477`. Each ran `npm run build` without a packaged predecessor, then the three fixture commands above and `node tests/camp-view.mjs`.

| Input | Build | Bytes | Wasm SHA-256 |
| --- | --- | ---: | --- |
| Round 191 | feb1d25aedc771a4 | 399665 | 70e3a7819a66ee6ba3839b1614248eab300b7aa16035e9231523b2f193cb8fcb |
| develop control | fa20421e5c66a2ec | 403592 | 4b3e50a3bb683db3b4436fce21e6451c7cccee331d7bedadff9d3b7e26a731e5 |

Use the reviewed test scripts from develop with each clone as the working directory. Keep generated files out of the source tree. Run `node tests/replay.mjs --browser --wasmtime` as described in the README. Both report streams matched byte for byte. The independent Python driver restored all 176 world bytes and the ordered 36-byte events in a fresh instance. The three scheduled reports matched the fixture separately over 105000 intervals and 120000 ticks. The uninterrupted control matched the same final state and ten events. Negative controls rejected a different module digest and separate changes to each expected hash. The initial stdin approach stalled under restricted process I/O. The final driver reads the module from disk and checks its SHA-256 against the bytes read by Node.

For the pad comparison, from the candidate root invoke `node tests/pad-baseline.mjs "$ROUND191_BUILD" "$NEW_CAPTURE_DIRECTORY"` with the original build directory and a new optional output directory. The test rejects the develop binary as a substitute baseline. It derives the paid B order from the original start save. The SHA-256 of that order is `11c9971eb9c5d11009d902148391583f0d74c62ae063dac280bcb2f9746b2e51`. At elapsed ticks 0, 119, 120 and 180 the completed counts were 0, 0, 1 and 2, with 9 ore throughout. Taking off immediately instead preserved 120 ticks of work until touchdown. Score the actual displayed state at each observation. The first module completes after only two seconds of parked time.

Newly generated camp-start-a, camp-both and camp-port saves differed between builds only in the workshop terrain fields, terrain edition and checksum. Retain the original inputs. Using the **same** round 191 saves, all 14 flight values, stages and clocks matched at every step. Complete save bytes matched on cold restoration at all 12 checkpoints.

| Return | 200 m | 30 m | 7 m | Contact |
| --- | ---: | ---: | ---: | ---: |
| A completed | 21351 | 21884 | 22031 | 22158 |
| B completed | 21339 | 21871 | 22018 | 22145 |
| B prepaid | 21339 | 21871 | 22018 | 22145 |

Chrome ran each local dist separately with the pinned saves, normal settings and offline reload after worker readiness. Use `node tests/waypoint-browser.mjs --build-pad` and `node tests/waypoint-browser.mjs --camps --fly`. Both versions passed 10 construction cases each. Actual contact was 22158 on desktop A (1280 × 720, 12.675 mm error) and 22145 on emulated touch B (844 × 390, 11.631 mm). The candidate also passed A at 568 × 320 with `--short-return`. For checkpoint pictures, stage a save once at document start and confirm its bytes before Continue. Allow ordinary persistence on the second parked reload. A live page can overwrite a staged save on unload. Pictures after Continue show a moving approach and cannot establish the exact tick.

The original phone view showed the adjacent H at B and omitted the built count. Existing develop showed the near pad edge, corridor and B 2/2 on arrival and offline reopening. Desktop A retained A 1/1 and Site Works. For `--readout`, use the captured return files and a disposable copy of return-unfinished-0.sav as camp-unfinished.sav. All 18 grayscale checks passed on develop including the prepaid B 0/2 case. This supports retaining current framing until observed confusion. Actual paired player answers, physical devices, performance qualification and release approval remain separate.

### Evidence limits

The four parked Chrome image pairs (two builds, A desktop and B emulated touch) were each byte-identical across offline reopening. The checkpoint captures used saves verified before Continue. The live browser test separately imported an exported save and exercised the active flight. The original v35 rehearsal launcher has two fixed hashes that differ from the round 191 captures. Keep its file checks intact. Use a separate verified preparation package for any future paired study, with a record of the visible construction state when the question is asked.

Both clones also passed `node tests/sim.mjs`, `node tests/migration.mjs` and `node tests/recovery.mjs` after `node scripts/build.mjs --ledgers`. The latter prepares the test-only ledger module missing from a normal build. The shipping Wasm hashes remained unchanged. The five delivery choices including dismissal preserved the five-cell transfer, consumption and single settlement across restores.

Independent QA reproduced the two builds, both replay hashes on all three hosts, four offline returns and 20 construction cases. QA also confirmed the B order at 0/2 with 9 ore and subsequent pad and corridor completion. Matched simulation checkpoints are the byte controls. Browser saves can include additional elapsed time in menus or while parked. No gameplay or renderer change was needed to obtain these captures.

The source and runtime comparison supports Gate A for this pair of builds. Record separate QA discrepancies before promoting any change. The replay extension has independent runtime evidence. Neither result qualifies the whole slice. Preserve the existing framing and labels until an actual remaining problem is identified. Full regression, paired first-time player outcomes and Raspberry Pi presentation traces remain separate.

## Return to the Same Pad

Only consider a demonstrated presentation gap on develop after approval and baseline agreement. Compare existing behavior first. Preserve WATT/Wasm, CPU Canvas 2D, simulation, permissions, save format and rewards. Exclude WebGL, WebGPU and new gameplay. Record expected and actual results separately by requirement, build, host and reviewer.

| Gate and rounds | Required evidence |
| --- | --- |
| A · 191–193 | Independent QA and developer agree on source objects. Freeze tools, OS, browser, settings, inputs, saves and camp fixture preparation. Reproduce the untouched build and capture controls before any change. Stop if unavailable. |
| B · 91–95, 195 | Embedded and linked checks, camp-view, invalid saves and restoration of all nine camera values. Run node tests/replay.mjs --browser against tests/fixtures/orbit-transfer-01.json. Check Node and Chromium independently against six versions, 105000 intervals, outcome, ordered events and both hashes. Reload at tick 30000, warp at 60000, restore at 90000, finish at 120000. |
| B extension · 195 | Developer and independent QA comparisons passed on both binaries with Wasmtime 51.0.0. Use the driver in 9b0de3a to compare canonical state and full event history hashes separately with Chromium. Exclude operational markers. Wasmer is supplemental. |
| C · 91–94, 107, 136, 138, 141, 193–195 | After existing B checks, waypoint-browser --build-pad and --camps --fly may provide diagnostics. Capture 200 m, 30 m, final approach, contact, parked and offline reload. Compare desktop A and phone B to their own controls. Reconfirm reported contact ticks 22158 and 22145. Check adjacent sites, horizon, completed prefix, prepaid work, balances, available actions, no ghost geometry or carried input and zero network dependency after readiness. |
| C · 81–84, 99–100 | Always replay five-cell delivery including pulse refusal, one mill restart and no duplicate settlement. Repeat the separate randomized A/B study only if its own scope changes. |
| C/D · 14, 118, 124, 136, 184 | Compare muted reception with failed reception. Preserve knowledge boundaries. Check keyboard, touch, rotation, focus, reduced motion, grayscale, 640 × 360 clipping and assistive text independently. |
| D · 14, 194–195 | Pre-record truth from saves and enabled actions. Include completed and prepaid unfinished cases. Ask five first-time players independently about location, completed and remaining work, and an available action while parked and again after offline reload with no intervening feedback. The same four or more must each answer all six correctly. Missing, assisted or incorrect answers fail that participant. |
| E · 95, 185 | After C, alongside D, Pi 4 4 GB, 64-bit OS, Chromium, 640 × 360. Warm up 10 s then measure 120 s in each of three runs. Verify game-surface presentation feedback in Perfetto. Each nearest-rank p95 ≤33.3 ms, peak Wasm ≤32 MiB including warmup. Target ≤2 MiB compressed initial load. |
| F · 197–200 | Independent evidence per applicable requirement, discrepancies resolved and rollback documented. A blocked or missing mandatory check prevents qualification. Release requires a separate decision. |

## Gate C automated evidence · 26 December

Keep the runtime comparison above as the flight and construction control.
The focus candidate changes only host keyboard routing in the game. With
the same predecessor-free packaging its build is 6d63793989754cba. The
403592-byte game, camera, inputs for flight, save layout and awards are
unchanged. The paired observation package still targets fa20421e5c66a2ec.
Do not present its results as observations of a later build.

| Check | Evidence and limits |
| --- | --- |
| Delivery, refusal and settlement | The paired sim, recovery and replay runs above already cover the unchanged module. The five choices in tests/sim.mjs require the 5/0/0 → 0/5/0 → 0/0/5 ledger and ordered single settlement, including after reload. |
| Approach and occlusion | The earlier camp-view runs isolated each pad and corridor from its neighbour. At 30 m, B contributed 13305 pad and 2887 corridor pixels. At contact the counts were 76811 and 8247. Both diversions selected the actual site. The far side stayed hidden and all nine camera entries returned. The camp test also kept a cancelled or unfinished corridor invisible until the last parked tick. |
| Work and offline continuity | Use the 12 matched controls and original Chrome construction and flight runs above. The separate paired rehearsal checked the exact offline save before Continue with the origin stopped, including prepaid B at 0/2 with 120 ticks left and 9 ore. These are automated observations. |
| Control handoff | With the candidate served locally, run node tests/pad-handoff-browser.mjs CAPTURES against the paired directory. Chrome 159 starts each run offline from a verified 7 m save. Desktop 640 × 360 uses Tab and Enter. Emulated touch holds Manual by finger or Space, releases at contact and rotates 320 × 568 to landscape for A or 844 × 390 to portrait for B. Require actual Tab traversal to Site Works, at least 44 CSS pixels per axis, a fresh activation, both 512-byte site records unchanged and zero successful page responses outside the worker after disconnect. |
| Timing | The scorer in scripts/studies.mjs compares integer nanoseconds. Synthetic three-run CLI checks at 33299999, 33300000 and 33300001 ns gave pass, pass and fail. See docs/studies.md for the trace format. No Pi measurement is implied. |

On the prior host a programmatic focus call masked the failure. Eight real
Tabs stayed on the body after the held control disappeared. The new host
lets the browser handle Tab from the body in the touch landing scene with
Site Works available. The desktop canvas keeps its own cursor. All five
handoffs reached the editor at the expected contact ticks (A 22158, B 22145).
The radio and receiver comparisons, physical devices, human comprehension,
performance and release decisions must be tracked separately from this result.

## Local charging comparison

The berth receipt, Thorn survey, paused reports and lander electrical bus
were combined locally as `215ced4484aa9caf`. Its Wasm SHA-256 is
`fb144f2aa8fefcf3e4a52ca3ee942833b154128bee6dbade5d2605f02355fab3`.
Both compilers agreed on all six parts and the linked module (426 WATTLE
cases). The delivery replay agreed in Node, Chrome and Wasmtime.

The historical return kit stays pinned. To compare a charging build use
`node tests/pad-baseline.mjs ROUND191_BUILD --charging` and
`node tests/pad-handoff-browser.mjs CAPTURES --charging` against the
unchanged historical inputs. Default strict checks retain their original
meaning. The separate comparison rebuilds each nested checksum on a copy
of the control with the predicted battery value. It never writes historical
captures. All 12 approach checkpoints and five offline control handoffs
passed, including the 127-tick final from A at 7 m (4752 to 5006).
The original build and its Gate D study inputs remain separate.

After a full recharge, flying straight until electrical failure collides
with the destination first. The nested-save test now cools at berth and
alternates thrust and brake near port before requesting help.

## Environmental flight limits

26 December 2026. After 200/200, retrieve Code Cookbook
`perihelion-environmental-flight-limits`, revision
`ccf71d5f-93cd-426e-ad3a-35afa7817d50`, editVersion 2, pending, live=false.
Both documentation and instructions reviewed. Limit current P0 work to observation.
Keep the existing flight rules for play and legacy saves. Approval of a
calibration experiment does not authorize a lethal encounter, migration,
later environmental profiles or deployment.


The [optional v42 replay](p0-exit-oracle.md) measures conditional exits only. It adds no live warning.

### F01d acceptance order

Use deterministic rules for every captain. Replay the same craft state, route,
weather, timing and effective commands under player and independent control.
Expect matching consequences. Vary protection, load or reserves individually
and check that the pilot can learn why an unconventional route works for one
ship and fails for another. Preserve uncertainty and manual choice. No
scripted access gates or player-only exceptions.

- **A · Return peak.** [Combined evidence](verification.md#combined-candidate-eac5320)
  covers the read-only guided lift estimate. A completed forecast describes
  that route only. Keep entry survival, contact, independent ascent and
  immediate escape distinct.
- **B · Warning study only.** Compare bounded private snapshots with actual
  immediate and delayed flights, including weather, fuel, takeover, timeout
  and offline restore. Discard stale estimates after input or context changes.
  A capped or missing result is unknown. Check unchanged live clocks, heat,
  controls, ledger and save bytes. Count live ticks from the first actionable
  cue to the last successful exit command, then test the next tick. The
  reviewed +20 min example leaves 47 ticks (851 to 898), and one abrupt
  takeover leaves 162. Neither meets 180. Include assessment and display
  latency. Warn before commitment or withhold the hazard if the window fails.
- **C · Review before migration.** Trace the registered hull through switching,
  leakage, thrust limits, dock repair and restore. Keep one condition owner
  per craft and distinguish sortie heat from cabin and ship resources.
- **D · Separate approval.** Review carrier and deployed craft identities,
  compatibility, independent clocks and authority. Require atomic transfers,
  conservation and cold restore without duplicated cargo or free repairs.
- **E · Separate decisions.** Keep prices, permanent damage, loss, recovery,
  insurance and migration on hold. P1, P2 and P3 each require their own
  review. Existing device, novice and release gates still apply.

### F01d learnability

**Planned, unrun.** The Cookbook file `learnability.test.ts` contains only a
comment describing manual checks and replays. It extends the existing P0
first-use study. All A–E conditions, healthy Coast/Cape controls, warning,
offline, device and performance requirements still apply.

Before either flight in each pair, independent QA records separate approach
and return predictions, the reason for each and the cue visible before
commitment. Hold route geometry, departure time, load, initial resources,
clearance and effective inputs fixed. Compare forecasts with independent
flights and cold replays. A stale or capped forecast remains unknown.

- **Ship pair.** In the same world and weather, change one approved ship
  property. The displayed cause must explain the difference in both the
  forecast and the actual outcome. If only a margin changes, specify its
  expected direction and range in advance. A reversed or unrelated effect
  fails. Leave unsupported equipment pending. Never infer liner condition
  from the legacy hull damage flag.
- **Environment pair.** Keep the same ship, condition and equipment. Vary
  one visible environmental factor. Both flights must reach the surface.
  One must allow a return and the other must prevent the assessed departure.
  The forecast must identify the limiting factor and an available action.
  The separate weather and second-sortie results in the [v42 replay](p0-exit-oracle.md)
  provide partial evidence only. They establish neither this pair nor a
  delivered warning.

After a familiar safe example, give each novice an unfamiliar, unnamed case
from the controlled pairs using only the HUD and permitted observations.
Ask each participant independently before flight. Before revealing the outcome,
record verbatim whether they expect to land and return, why for each, and
which visible cue would prompt which available action. Record uncertainty
separately. Count success only for two correct predictions explained by
relevant cues and an actionable response. Correct guesses alone fail.
At least four of the same five novices must each pass this check, identify
the danger, distinguish landing from return and execute an available escape
unaided, without hints or reliance on sound or color. Log each missed cue
or action by case and review HUD legibility when the reason is unclear.

### F01d.1 comparison plan

**28 December 2026 · design only.** This is the comparison requested in
[the entry brief](../CHANGELOG.md#task-f01d-1). The current game supplies the
controls below. The protection and stellar cases are proposed comparisons.
They have no playable outcomes. Keep [F01d](../PLAN.md#task-f01d) open for
the warning study and [F01d.0](../PLAN.md#task-f01d-0) for craft ownership.
The [specialist exploration question](../BACKLOG.md#task-f01d-2) stays separate.

#### Controls already measured

Read the archived local run at `44fb5a48` (game `81afaa9f`, full log
`9a201f8d`). Line numbers below refer to that log. The source review at
`dbcd816a` found a later change to the reason given for a blocked map
prediction. Keep that [map check](../src/waypoint.watt) separate from
the measured flights.

| Control | Expected result and recorded check |
| --- | --- |
| [Descent](../tests/descent.mjs), lines 49–51 | At 600 m, 200 m/s through still air adds 4 heat units after cooling. A final reading of 2,000 permits 8 m/s². At 2,000.01 the limit falls to 4 m/s². Compare reserve after one tick, including after restore. Wind changes drag work. Contact uses ground speed. |
| [Free flight](../tests/system-fall.mjs), lines 2463–2466 | In the staged 600 m comparison the moon has air and the giant has no modeled drag. At the lunar layer edge of 1,200 m and above, only cooling remains in this heat calculation. A wind-free location inside the layer can still heat the craft. |
| [Guided return](../tests/return-heat.mjs), lines 2812–2822 | Coast and Cape each use four departure slots. Check the return peak independently of descent. The advisory changes at 1,800 and strictly above 2,000. An incomplete return gives an unknown peak. Neither threshold predicts hull loss. |
| [Station](../src/traffic.watt) and [surface](../tests/tower-save.mjs) authority, lines 1716–1725, 1762 and 2911–2920 | Reject another station or hull, a future request and an expired station grant. The station window runs from request age 90 through 7,289 ticks. Acknowledgement alone gives no surface clearance. Check the actual district even after reload. |

The earlier [Cape re-entry](flight-rescue.md) holds braking fixed. The
surface grant still worked beyond 7,290 ticks. Withdrawing it before the
same re-entry led to pursuit and one citation at contact. Keep legal
consequences separate from thermal readings. After diversion recheck the
destination and obtain any required permission.

#### Paired comparisons for review

For each column start with the intact reference. Keep the route, epoch,
weather, load, initial heat, fuel and command timing fixed. Change just
the stated property. Repeat under manual control and guidance, comparing
identical effective thrust histories. Record takeovers separately. Size
alone cannot bar an attempt. A missing equipment record means unknown
condition. Never infer a worn liner from a legacy damage flag.

| Craft condition | Atmospheric entry | Stellar approach in vacuum |
| --- | --- | --- |
| Intact and correctly fitted | Establish the heat trace, contact speed and remaining climb margin. | Record incident heating and accumulated radiation separately over the pass. |
| Damaged | Hold the fit constant and compare damaged cooling with the reference. Check whether a climb remains feasible. | Repeat the same exposure with impaired cooling. Compare heat on withdrawal while holding radiation protection fixed. |
| Unsuitable | Fit protection for the wrong environment. Check that the warning explains the mismatch before descent. | Test an entry fit on the stellar path. It must confer no assumed radiation protection. |
| Underprotected | Compare a worn liner with the intact fit at the same airspeed. Locate the first point where the exit margin changes. | Reduce heat protection alone, then radiation protection alone. Separate lost thermal margin from degraded instrument readings. |
| Unprotected | Remove entry protection. Compare a mild pass with a severe pass, each against its own intact control. | Compare the same pass without protection against an early turn away. Record duration and exposure on both legs. |

For every pair include a zero-density control. Atmospheric work must
vanish. With the stellar source absent, retain ordinary cooling. With it
present, vary distance or dwell time separately. An airless pass can
still expose the ship to radiation. Never credit weather, permission or a
combat shield as thermal protection.

#### Conditions before any future consequence

1. Score survival of entry, safe contact, ascent and escape separately.
   Distinguish a stranded but intact ship, repairable damage and possible
   loss. Compare the ticks before, at and after each proposed boundary.
   Leave the result unknown wherever a limit has yet to be reviewed.
2. Before commitment show the limiting cause, margin and a reachable
   action. Check keyboard, touch after rotation, readable text and
   screen-reader output with sound muted, motion reduced and no dependence
   on colour. Test optional audio separately. On warning return to 1×.
   Measure from the first usable cue through the last successful command,
   allowing for computation and presentation. Try one tick later as well.
3. The [v42 replay](p0-exit-oracle.md) leaves 47 ticks from the first heat
   rise at 851 to the last successful abort at 898. Command 899 needs
   recovery. A late takeover leaves 162 ticks. Both fail the 180-tick
   minimum even before latency. Require an earlier actionable warning
   before commitment or withhold the hazard. Keep the [first-use study](#f01d-learnability)
   open.
4. In both control modes compare waiting, cancelling guidance, aborting
   to orbit or turning away, and diverting while fuel permits. Reassess
   after a takeover or course change. A stale or capped projection is
   unknown. Check actual fuel and time through withdrawal, with no delayed
   charge from a discarded prediction. At a compatible berth compare
   cancelling a quoted repair with accepting once and retrying the route.
5. Before considering a rule change, replay the [safe reference flights](return-heat.md)
   with their original builds and saves. Preserve Coast and Cape at
   0, 10, 20 and 30 minutes, the far pin and Wisp. Compare exact contact
   ticks, reserve, permits, rewards and packed states. In the v42 control,
   Coast contact and orbit were 3,368 and 6,348, Cape 4,157 and 7,137.
6. Pause and cold-start offline before and after each warning, exit,
   proposed damage, repair or loss. Compare uninterrupted saves and
   receipts, including duplicate commands. Keep old exports readable under
   their original rules through safe arrival. Refuse malformed imports
   atomically and preserve the original save.

A separate design review must precede implementation. Keep stellar flight
under its own P1 review. Damage, permanent loss, crew and salvage outcomes,
insurance and save migration remain undecided. This plan approves none of them.
