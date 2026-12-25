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

On 2026-12-25 independent QA repeated the detached checkout in a separate local clone. Both checkouts had empty porcelain status including untracked files and matched all source identifiers and the delivery fixture digest above. Only AGENTS.md, PLAN.md, README.md, docs/verification.md and docs/outpost-approach.png differ from the sole parent. Local build feb1d25aedc771a4 (399665 bytes of Wasm) belongs to that parent. Gate A source identity is confirmed. Reproduction of the untouched build and baseline captures remains open.

The [historical verification record](verification.md) and QA archive document v34 checks on both public origins. All 15 paths passed after a retry, allowing a bounded hosting addition to HTML. The active 347157-byte Wasm matched the local archive. Complete original responses from both origins were unavailable for independent revalidation.

## Gate A fixture provenance

Static inspection of the round 191 tree identified this preparation order for a future approved run. No fixtures were generated in this review.

1. On the untouched baseline, `node tests/landing.mjs --fixtures` supplies land-berth.sav, land-reentry.sav and land-parked.sav under build/.
2. `node tests/waypoint.mjs --fixtures --rim` consumes those inputs and supplies build/patch-pair.sav.
3. `node tests/camp.mjs --fixtures` reads that pair. Preserve build/camp-start.sav for B and build/camp-start-a.sav for A. The pinned B case reaches two paid modules and zero completed after command 957. Preserve a separate snapshot there before advancing time. The starting save alone does not represent prepaid work.
4. Verify the B checkpoint has 120 ticks remaining and 9 ore. The later camp-unfinished.sav represents a different return phase and cannot substitute for this snapshot.
5. Preserve build/camp-port.sav for both camp-view and the offline return. Also retain build/patch-south.sav and build/camp-both.sav for the isolated geometry comparison. Record hashes before comparison and reuse the exact same inputs for each candidate. Keep copies used for geometry isolation separate from authoritative saves.
6. The pinned waypoint-browser script prints the contact tick without asserting baseline equality. Independently compare each candidate tick with its recorded control for desktop A and 844 CSS pixel wide touch B separately. A passing range check alone leaves timing unverified.

## Return to the Same Pad

Only consider a demonstrated presentation gap on develop after approval and baseline agreement. Compare existing behavior first. Preserve WATT/Wasm, CPU Canvas 2D, simulation, permissions, save format and rewards. Exclude WebGL, WebGPU and new gameplay. Record expected and actual results separately by requirement, build, host and reviewer. The following gates remain open.

| Gate and rounds | Required evidence |
| --- | --- |
| A · 191–193 | Independent QA and developer agree on source objects. Freeze tools, OS, browser, settings, inputs, saves and camp fixture preparation. Reproduce the untouched build and capture controls before any change. Stop if unavailable. |
| B · 91–95, 195 | Embedded and linked checks, camp-view, invalid saves and restoration of all nine camera values. Run node tests/replay.mjs --browser against tests/fixtures/orbit-transfer-01.json. Check Node and Chromium independently against six versions, 105000 intervals, outcome, ordered events and both hashes. Reload at tick 30000, warp at 60000, restore at 90000, finish at 120000. |
| B extension · 195 | **BLOCKED** pending an independently verified equivalent Wasmtime driver. Compare canonical state and full event history hashes separately with Chromium. Exclude operational markers. Wasmer is supplemental. |
| C · 91–94, 107, 136, 138, 141, 193–195 | After existing B checks, waypoint-browser --build-pad and --camps --fly may provide diagnostics. Capture 200 m, 30 m, final approach, contact, parked and offline reload. Compare desktop A and phone B to their own controls. Reconfirm reported contact ticks 22158 and 22145. Check adjacent sites, horizon, completed prefix, prepaid work, balances, available actions, no ghost geometry or carried input and zero network dependency after readiness. |
| C · 81–84, 99–100 | Always replay five-cell delivery including pulse refusal, one mill restart and no duplicate settlement. Repeat the separate randomized A/B study only if its own scope changes. |
| C/D · 14, 118, 124, 136, 184 | Compare muted reception with failed reception. Preserve knowledge boundaries. Check keyboard, touch, rotation, focus, reduced motion, grayscale, 640 × 360 clipping and assistive text independently. |
| D · 14, 194–195 | Pre-record truth from saves and enabled actions. Include completed and prepaid unfinished cases. Ask five first-time players independently about location, completed and remaining work, and an available action while parked and again after offline reload with no intervening feedback. The same four or more must each answer all six correctly. Missing, assisted or incorrect answers fail that participant. |
| E · 95, 185 | After C, alongside D, Pi 4 4 GB, 64-bit OS, Chromium, 640 × 360. Warm up 10 s then measure 120 s in each of three runs. Verify game-surface presentation feedback in Perfetto. Each nearest-rank p95 ≤33.3 ms, peak Wasm ≤32 MiB including warmup. Target ≤2 MiB compressed initial load. |
| F · 197–200 | Independent evidence per applicable requirement, discrepancies resolved and rollback documented. A blocked or missing mandatory check prevents qualification. Release requires a separate decision. |
