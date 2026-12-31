# What changed and what was checked in v48

This index preserves the order of the checklist at `00032c2a`. Follow each ID to its [started requirement](../PLAN.md), [backlog entry](../BACKLOG.md) or [verified record](../CHANGELOG.md). The first 27 items cover Finish and the next 80 cover Verify. Each row describes the tested part of the current boundary. No full-scope checkbox, release gate, study or physical device is approved here. The 55 Hold items are outside this review.

See also the [focused v49 checks](#focused-v49-checks) and their later acceptance decisions.

## Reading the evidence

- The frozen local game is `5f8d2bd4ac37fcec010efe4c0fb50b9162d2f9546a7c3abc718b0aa2f0972003`. F numbers refer to lines of `gate-00032c2a/full.log` (exit 0, 2,548 PASS lines). W numbers refer to `local-web.log` in the same gate. See also its `browsers/build/owner-checks` for full browser traces. Test names abbreviate `tests/*.mjs`. They identify checks to inspect, not every optional invocation. The evidence column identifies actual runs.
- **A** and **T** refer to the additional controls and rescue checks in [Excursion rescue](flight-rescue.md). **Q** identifies independently reported QA, outside the two main logs. The Petrel replay and the late freight control used the earlier `3619042b` game. The latter used `year5.mjs` and `year.json` with receipt `ee6c28e6396f`. A separate v48 rerun of the payment case reproduced that receipt. The later Petrel check covered only the final latch.
- Supplemental checks on the frozen game are **L** in `flight/build/verify-boundaries.md`, **R** and **C** in `v11radio/build/finish-evidence.md` and `camp-evidence.md`, **D** and **S** in `v11save/build/edge/VERIFY.md` and `scene/VERIFY.md`, **U** in `v11ui/build/finish-boundaries.md`, **V** in `v11host/build/verify-joins.zip`, **K** and **J** in `v11plan/build/four-cold.log` and `four-followup.log`. U uses earlier saves as inputs. C includes disposable optical probes. Staged controls pin boundaries without proving a complete flown route.
- The [public release checks](verification.md#sites-v48) cover both origins. The development browser checks use local hosts and emulated layouts. Hardware, headset comfort, presented frame timing, blind identification and novice outcomes remain separate.

## Reading the release record

The SHA-256 digests of the original text logs are
`c8712f4cb2554aa42bd67834f038bc68a5083e4d5ae88346b6461856e90c9d12` for F and
`c284e19c724b5a3a354e05a5a8faa40215d59b092a6c6f37ac2ab63cb81a183c` for W.
Use the named checks and the source revision to repeat a measurement.
The log line numbers refer only to those two runs.

## Finish

| ID | Test | Evidence | Observed boundary and limits |
| --- | --- | --- | --- |
| [H01](../PLAN.md#task-h01) | `standard-pad` | F2100–2102, F2104, A, Q | Delivery and exact cold save, pause, axis denial, neutral rearm and fallback. Three QA pad cases used simulation. |
| [H02](../PLAN.md#task-h02) | `standard-pad` | F2103–2104, A, Q standard-pad-browser | Inverted pitch, remap, drift, profile reset and powered unplug in simulation. Twist and continuous throttle stay disabled. |
| [H03](../PLAN.md#task-h03) | `headset` | F2105–2108, A, Q | Two separate berth deliveries each used one simulated XR clock. Denial, stale grant and nine exits released control. QA repeated two XR paths. |
| [H04](../PLAN.md#task-h04) | `headset` | F2105–2106, A | Both stationary eyes, swapped order, audio, next frame and save matched. Moving stereo and physical presentation remain gated. |
| [H05](../PLAN.md#task-h05) | `headset` | F2105–2108, A | Tracked controller changes, stale pose, exit priority, loss and rearm. No joint-tracking evidence. |
| [FL06L](../CHANGELOG.md#task-fl06l) | `orbits` | F2765, A | Command 1106 at the tracked window matched one chart tick through reload. Only the alternate burn spent fuel. |
| [FL06N](../CHANGELOG.md#task-fl06n) | `system-max`, `system-fall`, `tow-max-journey`, `tow-max-browser` | F2367–2368, F2277–2321, A, F2369–2391, W61–64, Q | Five takeovers, 1,500 restores and 720 burn cases. Genuine 11,124-byte rescue restored offline. Future and damaged inputs refused. Petrel end-to-end is earlier evidence. The v48 final latch matched 995747b6 and left the other hull unchanged. Expired and duplicate requests failed. |
| [FL06S](../CHANGELOG.md#task-fl06s) | `system-max`, `final-metres-browser` | F2336–2365, A, W49–52 | Manual 100 m handover, six spins, overspeed, assisted settling and drift. Offline Mill at 4.995 m and 1.921 m/s, one latch versus wall at 681358. |
| [FL06P](../CHANGELOG.md#task-fl06p) | `system-courier` | F2320–2321, A | The named Key paid once after the permitted Mill latch and explicit claim. Airborne, Haven and cold retries refused. |
| [MAP02](../PLAN.md#task-map02) | `system-route` | F2181 (waypoint), F2284–2297, F2319, A, W20–23 | Near pin returned at E611738 with identical 1× and 128× receipts. Far pin, water, restrictions, fuel, capped preview and takeover tested. No far transfer inferred. |
| [F01e](../CHANGELOG.md#task-f01e) | `dated-surface`, `system-route`, `waypoint` | F2278–2281, F2299–2302, A, F2180–2183, F2712–2722, Q | Both routes checked fuel sufficiency and the rounded peak heat against the actual flight. Waiting 72,000 ticks changed the assessment. No numerical fuel prediction error was measured. Manual lift retained. On Wisp 299 and 625 the lift estimate stayed hidden live and cold through F11497, even at a rounded 0 m altitude. At actual contact F11498 both showed AUTO LIFT, FUEL OK and LIFT PEAK 144. Each one-tick cold continuation matched the frozen parked save. |
| [AT03](../CHANGELOG.md#task-at03) | `dated-surface`, `tower`, `tower-save` | F2282, F2303, F2811–2819, A, R | Retarget at 89/90 and one citation after reload. Prior warrant retained through abort, glide, rescue availability and exempt Wisp contact. |
| [AT04a](../PLAN.md#task-at04a) | `kite-window`, `tow-radio`, `tow-plan`, `towview-browser` | F2832–2835, A, F2374–2385, W57–60, T | 61 Kite samples, then 24 direct and open excursion calls. Receiver visibility at send and reply, intervening obstruction, retry, quote and cancellation before consent. |
| [AT04b](../PLAN.md#task-at04b) | `jade-moving`, `tow-motion`, `tow-rate` | F2836–2841, A, F2380–2391, T | Moving mooring, drift and fresh fill. Jade at 0 CR, loaded return and separate consent, clamp, release, grant and latch. 1,980 and 598,496 ticks, 42 cold boundaries. No paid peer. |
| [007](../PLAN.md#task-007) | `landing`, `underground` | F2093–2094, F2593 | Cold site, paid lab and rover held together. The range probe used the 7 m boundary and the next x coordinate to the west, 32 radius steps outside. |
| [FIELD05](../PLAN.md#task-field05) | `landing`, `rover` | F2034–2036, F2085, F2093, J | Cold Coast lab state 3 paid 3 CR. Cape kit state 2 paid 1 CR. Repeat pickup preserved both markers, ore and cash. |
| [F04](../PLAN.md#task-f04) | `underground` | F2593–2597 | Paid shaft and lower lab retained the previous chart. Disconnected corridor refused without ore loss. Coast and Cape records stayed separate. |
| [087](../CHANGELOG.md#task-087) | `foundry`, `charter` | F2025–2028 | Charter restored unfinished work at 599 and completed at 600. Foundry separately checked stock from one unit and three coils to two units, two plates and one coil, plus two readings at 2 CR each. |
| [070](../PLAN.md#task-070) | `habitat`, `charter` | F2052–2053, F2032, K | Both partial builds restored with their stages. The paths used 60 units in 15 days or 105 in 24. Premature water plan and fourth stage refused. |
| [071](../CHANGELOG.md#task-071) | `habitat` | F2052–2053 | Initial supply and remaining water read separately. Day five empty at 90%, one 407 delivery and 95% forecast within eight supervised shifts. |
| [021](../CHANGELOG.md#task-021) | `flotilla` | F2068 | Vote 784 gave 80/80 versus 32/74 across radio and blackout. Restored Wisp sale paid 2 CR once. Vote 785 did not authorize it. |
| [022](../CHANGELOG.md#task-022) | `archive` | F2064, J | Lume backup at 60 versus faded key at 55. Failed recovery preserved the external tide record and account. |
| [024](../PLAN.md#task-024) | `relic` | F2055 | Two delayed Tern windows preserved the prior reading. Repair used one finite spare and a later attempt with none failed. |
| [025](../CHANGELOG.md#task-025) | `contact`, `garden` | F2039–2040, F2066 | Pell sample and reference enabled the delayed report. The attempted repeat lacked new evidence. Nursery handover checked separately. |
| [091](../CHANGELOG.md#task-091) | `charter`, `convoy`, `watch` | F2022–2024, F2032, F2072–2075, Q (3619042b and 5f8d2bd4) | Annual, jump, cold Y20 and moving survey checks. Both versions recorded 30 actual versus 10 known at Y22. News dated Y22 paid 4 CR once at Y23. |
| [098](../CHANGELOG.md#task-098) | `berth-authority-probe`, `charter-arrival` | F2115–2147, F2095–2096, J | 90 hidden input refusals (18 docked and 72 away) plus 253 refusals across eleven active rescue records. Only a fresh latch permitted the signed 100 to 80 debit and a single cold receipt. |
| [M01](../PLAN.md#task-m01) | `offer-input`, `exit-routes`, `towview-browser` | F2148–2168, F2105–2108, W14–19, W57–64, Q | Six touch-only Charter receipts matched Node at 320 and 390. Held offers, refusal and rearm checked separately. Focus after rotation is a UI01 limitation. Held Accept across rotation left both tow quotes unchanged. Fresh input accepted the near offer or declined the far one. |

## Verify

| ID | Test | Evidence | Observed boundary and limits |
| --- | --- | --- | --- |
| [R09](../PLAN.md#task-r09) | `source-lint` | r09-recheck.log | Missing-contract test exists. Recheck pruned 20 findings in 13 files. Six game and six ledger compact inputs and link definitions matched across comment changes. |
| [FL06M](../CHANGELOG.md#task-fl06m) | `system-flight`, `system-admission`, `timeline` | F1853–1854, F1877, F2097, A, L | Wrong body and absent time rejected with identical pose. Valid Mill E680365 and Haven E913923 admitted live and cold. No inferred legacy epoch. |
| [GR01](../PLAN.md#task-gr01) | `lunar-handoff`, `system-route` | F2277, F2283, F2298, F2304, A | Four inward and outward translations matched six components at one tick. Omitting lunar velocity introduced about 182 m/s error. |
| [GR02](../PLAN.md#task-gr02) | `gravity` | F1589–1595, A | Both flyby sides at 30, 40 and 60 against the disabled-pull control. Isolated solver only. |
| [FL06Q](../PLAN.md#task-fl06q) | `system-return`, `system-approach`, `system-max` | F1875, F1910–1911, F2336–2365, A | Cold motion and omitted final thrust, 21,600 admission barriers, manual near misses and aided match. Earlier ±8 versus ±12 µm/s probe separates velocity from position. |
| [FL01](../PLAN.md#task-fl01) | `system-seam` | F2329 | Six moving wheel seam chords and twelve separating cold steps distinguish one impulse from clear travel and repeated contact. |
| [FL02](../PLAN.md#task-fl02) | `alarm-frame-browser` | W53–56 | First muted frame after contact on four phone sizes in Controls and View. All 32 frames used the current warning or a cleared strip. |
| [AT00](../PLAN.md#task-at00) | `crew-retarget` | F2842 | Cold Mill–Haven–Mill cycling refreshed relative readings by key and touch. Motion and fuel held, old clearance stayed absent and the cargo leg stayed fixed. |
| [FL05a](../PLAN.md#task-fl05a) | `flyby`, `follow`, `movinghit`, `lock` | F1631, F2892, F2906, L | Staged close passage at C8940 rejected stale Ibis. Guidance and collision agreed on 0x40000008. Live and cold first impulses spent one unit. |
| [FL05](../PLAN.md#task-fl05) | `lock`, `pell-lock` | F2907–2912, L | List, key and visible hit selected the same Lyra passage. Signed rates and loss on departure matched, with no unsolicited guidance or grant. |
| [LS01](../PLAN.md#task-ls01) | `sortie-air`, `life`, `orbit-air` | F2225–2232, F2850–2856, L | Three crew stopped at exactly 10,800 person-ticks on single and accelerated steps. A separate repaired drive stayed blocked until release and fresh input. |
| [LS02](../PLAN.md#task-ls02) | `crew-retarget` | F2843, A | 181, 180 and 179 ticks left. Cancel at 179 or pay one kit and one credit once after completing repair. |
| [AT04](../PLAN.md#task-at04) | `mayday`, `kite-window`, `tow-station` | F2824–2841, L | First-lane refusal and a staged 1,500 to 1,499 stock change protected job, cargo and balances. Only the fresh Mist order moved 1,499. |
| [FL06](../PLAN.md#task-fl06) | `system-route`, `system-courier` | F2249–2276, F2305–2321, A | Tracked returns preserved hull, destination and account through interruption. Physical service and separate parcel claim. Undated 1181 remains a legacy path. |
| [BUD01](../CHANGELOG.md#task-bud01) | `orbits` | F2744–2761, L | Twelve rounded quotes, actual impulse costs and 24 receipts. Twelve staged one-unit deficits and 48 resealed errors refused with the live tank intact. |
| [020](../CHANGELOG.md#task-020) | `drift` | F2062, R | Two missed windows matched moving Osprey positions. The Y3 home chart reported the expired Y0 route and sending preserved the save. See the [later orbital comparison](#replanning-after-a-missed-departure). |
| [F01d.0](../PLAN.md#task-f01d-0) | `register`, `system-admission`, `system-route` | F2729, F1910, F2277–2321, A (3619042b) | Registry, ownership and refill guards. Earlier switched Petrel replay matched all 18 saves and idle hull through E611748 with 22.023547 m/s left. |
| [F01d.1](../CHANGELOG.md#task-f01d-1) | `return-heat`, `tower-save`, `system-fall` | F2712–2722, F2815–2819, R | Thermal and airless controls plus a cleared versus withdrawn Cape re-entry. A surface grant persists past 7,290 ticks. Station expiry is separate. |
| [F01d](../PLAN.md#task-f01d) | `return-heat`, `waypoint` | F2175–2176, F2712–2722, A, Q | Immediate and delayed exits. QA on `3619042b` distinguished 898 from 899 at both sites and checked capped or stale forecasts with separate controls. |
| [WX01](../PLAN.md#task-wx01) | `weather-geography`, `weather`, `climate` | F2639–2641, F2709–2711, A, Q | Aligned exposure cycles and zero active Wisp ticks. QA on `3619042b` compared calm Cape E291353 and delayed rain E371886 with matched inputs. |
| [WX03](../PLAN.md#task-wx03) | `pin-weather`, `weather`, `cross-sortie` | F2202–2214, F2641, A, Q | Twelve pin forecasts and changed departures. QA on `3619042b` recorded 54 cold comparisons, matching landings at both rates. Contact and air-relative drag checked separately. |
| [M02](../CHANGELOG.md#task-m02) | `models`, `traffic-camera`, `system-flight` | F1962–1968, F1853–1854, R | Both station bearings and ranges matched. Rearward targets used AFT only. The displaced-eye occlusion control was a renderer probe. |
| [AT07](../PLAN.md#task-at07) | `defence`, `waypoint` | F2181–2182, F2820–2822, R | Cold Cape pursuit tick 179 to 180 caused one 6,000 power loss. Withdrawal gave one citation and 1 CR debit, retained permission gave neither. |
| [MAP03d](../PLAN.md#task-map03d) | `camp-view`, `pad-rover` | F2216–2222, F2410–2421, C, camp-pair.log | A/B 200, 30, 7 m and parked frames, contact F22158/F22145, cold turns, shared rocks, paid drafts and fixed-pose storm crops. Editor shadow only for remote terrain. |
| [MAP03](../PLAN.md#task-map03) | `camp`, `pad-rover`, `waypoint-browser` | F2185–2201, F2216–2218, S, ports.log, Q | Offline desktop survey export, import and cold A/B selection. Crossed data refused. Prepaid B stayed SURVEY until 120. On [v49](verification.md#sites-v49), `--camps --fly` reached B at F22145 and A at F22158 from the exported plots. Cold contact evidence below. |
| [M03](../PLAN.md#task-m03) | `regions`, `camp-view` | F2410–2421, F2612, C, F2604–2611 | Eight regional pairs, editor shade and picks, label-free cold turns. A/B buildings have shaded meshes. The 22–22.5 m shore stop and return used the same relief as the landing gear (F2223). The two fixed Coast and Cape regions include cast shadows. Remote A/B plots have no cast-shadow path into the flight terrain. Continuous shoreline parity under motion remains unmeasured. |
| [FIELD01](../CHANGELOG.md#task-field01) | `waypoint`, `siteframe` | F2172, F2177–2178, F2432–2436, F2612, verify-field.log 10–13 | 3,038 survey round trips, horizon neighbours, three cameras and hidden points. Separate preview checks preserve discoveries. The two sites are 28.778867 m apart. F2177 measured 0.000226 m at A. A separate set of 56 checks included a 90-tick wait and actual touchdown at F22158 (0.012675 m) and F22145 (0.011631 m). Inspect at 15 and 82 m preserved discovery. |
| [019](../PLAN.md#task-019) | `world`, `veil` | F2037, F2043, F2696–2708, R | Outpost 618033990 survived both reloads. Chart samples +590 m at Y1. Detour reaches −663 m at Y2. No moving interception implied. |
| [052](../PLAN.md#task-052) | `sight`, `landing` | F2057, F2093 | Both physical core flags stayed clear after remote sighting. Dated fixes did not grant a sample. |
| [M01d](../PLAN.md#task-m01d) | `waypoint-browser`, `helm-browser`, `waypoint` | F2179, W14–19, ports.log | Offline Wide returns at 320 and 390 with compact controls and rotation. Independent 45° touchdown speed and gear release check. |
| [UI01](../PLAN.md#task-ui01) | `offer-input`, `exit-routes`, `notices-browser` | F2148–2168, W14–19, W57–64, Q | Held, stale and refused offers plus 29 exits. In six offline rotations native focus dropped. Enter restored 1140 without activation or fuel change. Strict focus retention remains open. At 320 × 568 and 568 × 320 a 1 CR account could not spend 2 CR. Fourteen controller checks included cancelling the eight-plate reservation, a purchase, refund and two Back steps. |
| [VIEW01](../CHANGELOG.md#task-view01) | `view-browser`, `camp-view` | F2410–2421, S, ports.log | Parked, rover and prepaid overlays preserved full stock and save in 103 checks. 18 stale releases inert and 18 fresh actions matched. Browser view guards also repeated. |
| [VIEW02](../CHANGELOG.md#task-view02) | `dispatch-frame`, `alarm-frame-browser` | F2689–2690, F2890, W53–56, Q | Dispatch warnings, simultaneous contact frames and four muted phone sizes. A separate desktop comparison found a regression. At C12942 the Contacts button hid 32 lit pixels in the final word of the Classic warning. The HD run ended at x514 beyond the x496 panel edge. See the [v49 repair](verification.md#sites-v49) for a separate verification. |
| [VIEW03](../CHANGELOG.md#task-view03) | `camp-view` | F2410–2421, C | Horizon rejection and two cold turns. Classic and HD across standard and tall, Node CPU p95 10.943–22.900 ms. No phone presentation timing. |
| [VIEW04](../CHANGELOG.md#task-view04) | `camp`, `notices-browser` | F2190, F2438–2441, S | A120, B120 and B180 writes agreed across motion settings. Four vane paths reached one ready cue at 300, with none on refusal or suspension. |
| [VIEW05](../CHANGELOG.md#task-view05) | `assets`, `startup-browser`, `public-files` | F1310–1311, W2–4, crops.log | Asset checks plus both static social images, license, crawler files and no-script launch. The illustrations stayed unchanged. Six title crops retained the v47 asset c6503b51. Both desktop sizes showed the engines. At 844 wide the footer covered part of the exhaust, at 568 controls covered the lower ship. Portrait cropped the bow and hid exhaust. Full silhouette identification remains untested. |
| [PANEL04](../CHANGELOG.md#task-panel04) | `distress-report`, `berth-audio-browser` | W37–43, Q, fresh-expedition.log | Mist C6399 and C6400 straddled the response boundary. Delayed tower, mute and decoder failure checked. No strict native focus retention through rotation. The Echo receiver passed five checks across keyboard and phone input with sound on or muted. The four offline legs included explicit confirmation for Echo and Meridian. Its harness originally waited at port after choosing Cancel. |
| [PANEL09](../PLAN.md#task-panel09) | `camp`, `survey-drive` | F2185–2201, F2216–2222, S | 54 comparisons preserved 48 signed XYZ bytes. Paid B remained a survey at 119, gained pad access at 120 and showed two units at 180. |
| [GC2](../CHANGELOG.md#task-gc2) | `pad-handoff-browser`, `pad-rover` | F2185–2195, F2216–2222, S, Q | Separate A/B contact ticks and cold handoff with retained work, command guards and rover state. QA reported five checks on this candidate. Both pad approaches were replayed at 200 m, 30 m and rest across four phone sizes. See the short timing sample below. |
| [095](../PLAN.md#task-095) | `coverage-thresholds`, `replay` | F1946, F2541–2591, replay.log | Missing lines and malformed reports refused. Four 120,000-tick fixture comparisons including Chrome and Firefox. Measured modules only. Thirty thresholds covered 1,304 report slots with overlap. F2570 rejected uncovered statement 372. The separate verify-095 comparison rejected missing line 189. Independent checks failed when consumption or an event hash changed. No whole-game coverage percentage follows. |
| [FIELD02](../PLAN.md#task-field02) | `waypoint`, `clearance` | F2176 | Identical parked reserve. Snow ascent succeeded, clear failed and preview spent nothing. Both restored outcomes checked. |
| [FIELD07](../PLAN.md#task-field07) | `landing` | F2085 | Cold moving crew return stopped on 971. Core aboard, no payment. Actual unload paid once. |
| [F04c](../PLAN.md#task-f04c) | `icewalk` | F2601–2603 | Stored instrument persisted through orbit. 1098 next door refused. One retrieval and exit paid 6 CR, revisit paid nothing. |
| [F04c2](../PLAN.md#task-f04c2) | `thorn-entry`, `thorn-locker` | F2766–2791, U | Both founders matched again at C276753. Six rim and eight speed stops preserved cargo and locker owner. Retrieval refused at 479, available at 480. |
| [F05](../PLAN.md#task-f05) | `ephemeris`, `orbit-crane`, `orbits` | F1457–1460, F2792–2803, U | Both founders, both platforms, light and eclipse. Eight same-tick restored matches kept stock. Sixteen founder or berth substitutions rejected. |
| [F05b](../PLAN.md#task-f05b) | `orbit-crane` | F2792–2803 | Three ore in crane and two in pallet. Cancelled departure and cold retry gave no second transfer. Later visit permitted retrieval. |
| [F06](../PLAN.md#task-f06) | `charter` | F2027 | Lab lease with eight plates booked. One 5 CR purchase survived cold reload. Repeat preserved stock and refund restored it. |
| [028](../PLAN.md#task-028) | `garden` | F2066 | Dry 729 refused for Iris. Wet 730 admitted. Individual records restored the route and date. Both retries failed and preserved payment. |
| [092](../PLAN.md#task-092) | `convoy` | F2022–2023 | The first shipment moved 80/20/10 to 80/0/30. The fifth finished at 0/0/110. News lagged arrival. Both visit orders and repeat settlement checked. |
| [001](../CHANGELOG.md#task-001) | `charter`, `offer-input` | F2028, F2095, F2148–2168, v11save/build/first/VERIFY.md | Settled C4551 at 0/0/5. No 105 at Haven C8660. At Mill C12769 Inspect held 12 ore. Fresh Send took 12 to 8, funds 6, stamp C12769 and one request 1, cue 3. Two stale inspections refused. Held release and three live plus three cold retries kept b776e6c1 with no request or cue. [Separate tests of three causes](#three-reasons-for-a-different-offer). |
| [002](../PLAN.md#task-002) | `passage` | F2067, J | Signed Seal kept its price at Y2 after cold restore, paying 80 to 140. Unclaimed branch paid 80 to 115. Signed job did not reprice. |
| [005](../PLAN.md#task-005) | `calendar`, `charter` | F2024, F2029–2031, D | Y50 and Y110 restart branches. Zero ore refused. Four ore bought 20 cells once. Duplicate 220 inert through later exhaustion. |
| [013](../CHANGELOG.md#task-013) | `relay` | F2059–2061 | Both origin branches and timed exposure. Expired tender at Y5 cost nothing. Freight paid 3 CR once. |
| [031](../PLAN.md#task-031) | `bulletin` | F2056 | Local Lantern editions reached each buyer. Superseded sale refused without a second payment. |
| [032](../PLAN.md#task-032) | `charter` | F2029, D | Same Y0 lamp. Y11 contribution cost 1 CR, Y12 replacement cost 3. Restored repeat 222 inert even after a further 13 years. |
| [069](../PLAN.md#task-069) | `tides` | F2070, D | 80/20 and 40/60 kg allocations showed bills 760 and 1,040. Only funded branches paid the separate 3 CR freight once. |
| [080](../PLAN.md#task-080) | `guild` | F2071 | Contested title and three-year expiry. Both sale values and stale rights checked against the existing paid and unpaid records. |
| [003](../CHANGELOG.md#task-003) | `sight` | F2057 | Independent Moth and Lyre reopening, release and local review dates. Unqualified review kept the other fix hidden. [Later beacon comparison](#what-kestrel-knew-about-wisp). |
| [004](../CHANGELOG.md#task-004) | `survey`, `veil` | F2038, F2045, V | Real Pell and Tern crossings read 36 and 41 s. First buoy held 2 CR, second 62. The second crossing kept the first system pinned. [Reverse order and Pell radio](#tern-first-then-pell). |
| [008](../PLAN.md#task-008) | `crew`, `veil` | F2041–2043, V | Crew crossing paired with solo 331. Light alone could not release. Cold refit 332 and a second Wisp pass unlocked one 4 CR payment. |
| [009](../PLAN.md#task-009) | `offer-input`, `offer-paths` | F2164 | Cold 335 to 336 versus 339. Transfer and release mutually exclusive. Retired input and resealed conflicting stamps rejected atomically. |
| [010](../CHANGELOG.md#task-010) | `contact`, `relic` | F2039–2040, F2055, V | Pell refused the public feed, credits and alloy offers without losing the reference. Failed alignment 462 restored blank with the full 512-byte record intact. See [the comparison with Lume](#contact-and-optical-calibration). |
| [011](../PLAN.md#task-011) | `guild` | F2071, D | Two mismatched deputies denied both orders. Six altered sleeve records rejected. Expiry preserved owner, crew, title and lot. |
| [012](../PLAN.md#task-012) | `guild` | F2071, D | Rook and Kite replies preceded docking. Quiet paid zero, hailed paid 2 CR once. Reply retries changed neither service nor ownership. |
| [016](../PLAN.md#task-016) | `relic` | F2055, V | Restored ROM and copy survived invalid parameters for both masses without a reading. Separate valid 468 persisted. |
| [027](../CHANGELOG.md#task-027) | `sight` | F2057, V | Five cold maps at volume 0 and 2. Private Moth 2770, authorized Lyre 2830 and later K17. No unintended WATT cue. No speaker claim. |
| [030](../PLAN.md#task-030) | `relic` | F2055 | 2 kg and 6 kg equipment. 466 power and 467 heat refusals were distinct. Valid 468 fit once. |
| [035](../CHANGELOG.md#task-035) | `flotilla` | F2068, U | Same Y1 Tern save forked 782, 783 and inaction. Y10 gauge hidden until Y11 closure. Pell receipts and later Y13/Y15 ledger stayed distinct. |
| [038](../PLAN.md#task-038) | `boundary`, `offer-paths` | F2063, K | Ordinary 632 charged 2 CR once. Early optics refused. Independent reading preceded 635, a 1 CR fare and Y2 to Y23 passage. |
| [049](../PLAN.md#task-049) | `crew` | F2041, K | Cold 342 branches. No Y2 payout. Y3 launch recall, delayed recall and no recall returned 2, 0 and 5 CR respectively, once. |
| [050](../PLAN.md#task-050) | `watch` | F2072–2075 | One exposure, analysis at Y6 and Y8 and a delayed peer exchange. The 5 CR award survived restore. Installations 885 and 886 were then refused. |
| [051](../CHANGELOG.md#task-051) | `relic` | F2055 | Isolation followed actual delay. One repair preserved ROM. Exhausted supplies could not be consumed twice. [Later cold return](#replacing-an-optical-window-at-tern). |
| [061](../PLAN.md#task-061) | `recovery`, `tow-station`, `system-route`, `tow-motion` | F2018, F2319, F2836–2841, F2381–2391, Q | Cold ordinary recovery versus a bound excursion. QA confirmed retained cargo and separate authority. A v11 rescue still requires actual travel. |
| [067](../CHANGELOG.md#task-067) | `survey` | F2038, V | Opposite buoy signs. Both echo forecasts restored, two fits and two rejections. [Later stability measurement](#a-transverse-equilibrium-at-pell). |
| [075](../PLAN.md#task-075) | `signals` | F2065, K | Cold day two flag 1 and day three flag 3. Resealed premature 3 rejected. The 100 credits split 40/35/25 once. |
| [083](../CHANGELOG.md#task-083) | `relay` | F2059–2061 | One real commission forked paid repair and school tender. Both retained the commissioned fault. Offset 4292 stores one of 0, 3, 4, 7 or 8. Incorrect repair and charging after recovery refused. See [the second incident](#drift-and-rill-in-opposite-orders). |
| [089](../PLAN.md#task-089) | `veil`, `air-departure` | F2042, F2235–2246, Q (3619042b) | Earlier QA paired leaking and intact ferries. −7 refused unchanged. +3 crossed through cold restore with bottle retained. Local flight resumed leak consumption. |
| [097](../CHANGELOG.md#task-097) | `system-courier` | F2320–2321 | The [surveyor](../src/passage.watt) (751) could not claim the Key in flight or after capture. Choosing courier (750) enabled a separate claim (753) at Mill. The balance rose from 120 to 180 CR once. Cold retry byte-identical. See [the third career](#running-the-rill-press-between-jobs). |
| [014](../PLAN.md#task-014) | `berth-audio-browser` | W37–43, Q (3619042b) | Muted caption and cold silence. Three earlier QA grant checks through rotation and keyboard. Tab cleared the grant and cycling did not revive it. |
| [AUD01](../PLAN.md#task-aud01) | `sound-warning-browser`, `berth-audio-browser` | W33–43, Q | Four overlap checks. Speech at C4641 stopped before warning at C4655 with drive and score active. One 622 Hz fallback, zero on mute, no late replay. Same C4691 save 778f25cd. |

## Short pad timing sample

Chrome 159 loaded each pinned approach once from a fresh document and
continued offline. The two sites, three heights and four emulated screens
gave 24 cases. Both orientations used a 320 or 390 CSS pixel short side.
A 17 ms step advanced the game on each actual animation callback. Four
draws warmed each case. Each p95 below uses the nearest rank within 20
draws or the 19 intervals between them. The range spans twelve cases.

| Pad | Draw p95 | Callback interval p95 |
| --- | ---: | ---: |
| A | 14.9–31.6 ms | 33.3–50.1 ms |
| B | 15.1–34.4 ms | 33.4–66.6 ms |

These samples cover the approach labels and redraw cost. Use the longer
S51 samples in the release log to compare versions. Neither measures
frame presentation on the reference Pi.

## Focused v49 checks

On 27 December 2026 the five tests at
`4e0b22d530b4abb669ba2e7129dc017f4d745db37f76b6d4328f4fac4bd0bc35`
used the existing [v49 distribution](verification.md#sites-v49). All 15
files matched its manifest. The Node module matched the active Wasm in
that distribution byte for byte. These checks cover six parts of the
freeze. Their wider requirements stay open.

Use Node 24.24.0 and set `GAME_WASM` to the verified
`dist/game.6f1d4630d5fb160f.wasm`. Use a separate working directory
for the generated fixtures. For the last check serve that distribution
with `node scripts/serve.mjs`, set `GAME_URL` to its local root and use
the v49 `build/life-leak.sav` and `build/life-suit.sav` from
`node tests/life.mjs --fixtures`. Their SHA-256 prefixes are
`450da7582f7f5802` and `1515b08718b1d4a8`. Chrome 159 ran offline
after the initial page load with Playwright 1.66.1.

| Command with exported GAME_WASM | PASS lines | Elapsed |
| --- | ---: | ---: |
| `node tests/charter.mjs` | 7 | 4.647 s |
| `node tests/habitat.mjs` | 3 | 2.716 s |
| `node tests/underground.mjs --fixtures` | 9 | 6.196 s |
| `node tests/convoy.mjs "$GAME_WASM"` | 3 | 2.965 s |
| `node tests/rescue-margin-browser.mjs --keyboard` | 2 | 28.465 s |

All five commands exited successfully. Habitat used shell wall time.
The other rows use process timing. The first convoy draft failed to parse
because two helpers shared a name. The final check used distinct names.
Review also caught an extra flight allowance in the first charter draft.
The survey and final approach now share the original 7,500 steps after
the 600-step checkpoint. Only the affected checks needed another run.

- [087](../CHANGELOG.md#task-087) restored one unit, two plates and three coils
  at work tick 599. The fitting was refused. Tick 600 left two units, two
  plates and one coil. One fitted compass consumed 1,000 power and added
  500 heat beyond normal flight at tick 14,669. Reloading in the survey
  band kept the single 2 CR reading separate from the 3 CR freight payment.
  Transfer to a second ship remains outside this check.
- [070](../PLAN.md#task-070) and [071](../CHANGELOG.md#task-071) restored the
  second spine stage with 16 work days used and no free materials. The
  105-material build took 24 days. Day five exhausted the water supply.
  One tanker delivered 300 kg. Day six used 100 kg and left 200 kg.
  A stale shift command and a second tanker failed. At day eight the chart left a net gain of 3 CR after reload.
  The ten-day figure at 95% recovery remains a forecast.
- [F04](../PLAN.md#task-f04) returned to the staffed Coast shaft with
  13 ore spent. The recorder kept its one stored ore after reload.
  Corridor 44 touched only the lab and cost nothing on refusal. Tile 25
  connected to corridor 26 and cost one ore. The earlier chart stayed
  unchanged and the unsent extension stayed private. All seven generated
  underground saves matched the original v49 files.
- [091](../CHANGELOG.md#task-091) dispatched freight in year 18 and sent Kio
  in year 18 or 20. Both runs saw 30 units present but only 10 known in
  year 22. The signed report paid 4 CR in year 23. The separate 1 CR
  refund arrived in year 21 or alongside that payment. Annual steps,
  ten-year waits and a cold year-20 restart matched at shared checkpoints.
  This checks observable results, including the parked ship clock.
- [M01](../PLAN.md#task-m01) held Space on Return to Flight or Accept Repair while
  rotating the paused Mayday offer four times per save, covering both
  orientations at 320 and 390 CSS pixels on the short side. Replacing
  the panel cleared native focus. Releasing Space and pressing Enter
  restored visible focus to action 1140 without clicking, spending,
  resuming or changing the saved quote. A separate confirmation repaired
  the leak in each case. This checks safe rearming in an emulated viewport.

### Tracked and undated returns

Independent v49 save checks for [FL06L](../CHANGELOG.md#task-fl06l) matched
the air cutoff at E409557 and the ignition boundary at E438857 at
1×, 2×, 4×, 32× and 128×. [FL06N](../CHANGELOG.md#task-fl06n) resumed the
first outbound and inbound burns on both Peregrine and Petrel. These
are checkpoint comparisons. The full Petrel flight remains earlier
evidence. A prior appointment expiring during travel still needs a
separate comparison.

For [FL06P](../CHANGELOG.md#task-fl06p), hard landings on both branches
blocked 937, 1181 and 1215 before and after reload. Three permitted
latches reproduced their receipts. In a separate synthetic stock test
the main tank started at 8,500. With 1,499, 1,500 or 1,501 available
the resulting tank and depot pairs were (9,999, 0), (10,000, 0) and
(10,000, 1). A repeat could not claim another fill. The hull leak remained.

The [older orbital route](return-orbit.md) has its own radio decision.
At tick 300210 the restored Nacre receipt `c5f1b32701b4` already had
180 seconds of air. Closing with 1111 produced `a41d022f9b68`, kept the
epoch unknown and refused a stale 1215. For empty cabins the separate
[air test](../tests/orbit-air.mjs) in v49's full run (lines 2230–2231)
kept the debt at 10,800 through a match and cleared it after 1114,
1115 and 1111. Neither recovery establishes a tracked station latch
or a new timeline.

### Sample distance, observatory glass, contact and billing

Test revision `5e3bc12a3eb1b221693f410573e66c9fa6a387949b88f6783bf8ad4887e055bc`
used the same v49 Wasm and Node version. The arrival test used v49's
`build/land-berth.sav` (SHA-256 prefix `97d5fdce09a3`) and both
`tests/fixtures/charter-key-*.sav` records. Only the five changed
commands ran. The second charter run adds the order check below.
All five exited successfully.

| Command with exported GAME_WASM | PASS lines | Elapsed |
| --- | ---: | ---: |
| `node tests/landing.mjs` | 17 | 10.540 s |
| `node tests/relic.mjs` | 2 | 0.807 s |
| `node tests/contact.mjs` | 2 | 0.574 s |
| `node tests/charter.mjs` | 7 | 4.681 s |
| `node tests/charter-arrival.mjs` | 2 | 1.386 s |

- [007](../PLAN.md#task-007) uses controlled Coast poses. At (161, 32)
  the rover collected a sample exactly 7 m from (168, 32). Adding
  2⁻⁹ m north made the rounded distance 7 + 2⁻²¹ m, the next larger
  32-bit float. Both this and the original westward miss showed Brake
  and left the save unchanged.
- [024](../PLAN.md#task-024) flew to Tern in years 1, 3, 5 and 7.
  Casting the second window took the last 2 kg of glass with no further
  credit charge. In year 7 the display retained the year-6 reading and
  phase. Both a direct retry and one after a cold restart failed without
  a save request or a change to the packed career.
- [025](../CHANGELOG.md#task-025) used the existing 8 KiB memory copy to
  isolate the first sample, the reference signal and a later observation.
  Repeating 360 or 361 could not advance the exchange. A same-year pass
  and a year without a new observation both left the reply unavailable.
  The delayed echo appeared after the next year's sample at 1,800 m.
  This test does not restart a complete career.
- [098](../CHANGELOG.md#task-098) tried order 149 in flight with all ten
  plates available. A direct call left cash, stock and the save unchanged.
  Docking allowed one order costing 1 CR and left two plates. A cold
  retry could not charge again. In the separate Seal and Key flights,
  753 failed with clearance and speed matched until the actual latch.
  Each recipient then paid 60 CR once on explicit claim.

### Sable reunion

The [021 acceptance record](../CHANGELOG.md#task-021) uses test revision
`768b07c1` and the public v49 Wasm from `163413b5`. With that file at
`build/game.wasm`, run `node tests/flotilla.mjs`. Node 24.24.0 exited 0
in 3.571 s. The full output SHA-256 was
`12a77a410e187624d9e7fce5c27a6f6f1b84afb5e86a04d82dd7506819bc07c6`.

Both branches start from one saved pilot. The only initial difference is
the radio decision (780 or 781). Compare the same trip, council vote 784
and purchase 786. The pilot can consult both registries before Wisp learns
the terms. In years four and five the Wisp offer, comparison of the two
customs and delivery action are all absent. A sale attempt cannot change
the record. After receipt, try again over the ice and at the restored
berth. The first valid sale must match the original receipt exactly.

| Link | First paid save SHA-256 |
| --- | --- |
| Blackout | `bf06cd372b196758b8ae740573e197c3c0f9f31970559a4d179f08f75d707cf4` |
| Radio | `8b00f9ff9b5f60460f9ca0c71b57526866da2a031cd5b23d79bdffea76093553` |

With vote 785 the pilot earns 1 CR for the proposal. Wisp has no trading
rights even after a year-six reload. Each refusal preserves the entire save.

### First freight at Kestrel

The [loaded approach](../tests/loaded-dock-browser.mjs) at `768b07c1`
uses the same v49 Wasm
`6f1d4630d5fb160f68ce7af7803ebc129fec68a07434c62ea3a70787c49d47dc`.
Serve the matching distribution with `node scripts/serve.mjs`, set
`GAME_WASM` to its game module and run `node tests/loaded-dock-browser.mjs`
with Playwright and Chrome. Chrome 159.0.8154.112 ran four offline cases
at 1280 × 720, exit 0 in 64.073 s. The output SHA-256 was
`b79eeb852f222072f30af5139ef92ee20f68aaa8168068cca2cb0a72278d5b3c`.
The two faster coasts alone took about 34 s. Each kept the host draw loop
active through 5,147 ticks between the five-metre reading and the last
tick before impact. Keep the two branches separate for the input comparison.

Each fresh profile starts at tick 3995. Release guidance on crossing
100 m, coast for 30 ticks and brake. At 315 braking ticks, Dock at 4.982 m
and 2.0103 m/s gave the same rebound at tick 9517 and the same next cold
tick as uninterrupted drift. At 316 braking ticks, coasting at 4.988 m
and 1.9269 m/s reached the backstop at tick 9832. Choosing Dock instead
kept all five cells aboard. The next command moved them to stock. Repeating
it had no effect and production consumed them after 180 ticks. Each first
saved slot and its offline Continue matched the corresponding Node bytes
(`d2529b6e`, `55fa22a5`, `4a63aecc`).

The first freight corridor uses its original admission policy. The separate
tracked return checks in the v49 full log (2336–2365) and
`final-metres-browser` cover radio consent, a turn after matching and an
assisted approach. A separate four-tick left turn ending at tick 4370
exposed a lane defect in v49. Dock accepted a yaw rate of −1050 units per
tick (1/1024 degree each) inside the angular window. [FL06S](../CHANGELOG.md#task-fl06s)
now includes a [cold replay of this turn](#loaded-final-approach).

### Guided return fuel

[F01e](../CHANGELOG.md#task-f01e) used the [v49 module](verification.md#sites-v49) and the [paired flight check](../tests/forecast-pairs.mjs) in `5e2614a3`. Set `GAME_WASM` to the release module, `FORECAST_BUILD` to the fixture root and `FORECAST_QA` to its `forecast` directory. Run `node tests/forecast-pairs.mjs`. The nine input files include three archived v10 arrivals. Each loaded on v49 and saved back identically. The input manifest SHA-256 was `f09014774257db10015390ce3c1379ea9f6e703adae1d6ed15d6ecc4e2259d33`. The result log was `c33d993db10e12802529b01bfbd132b4f1ec3e62a05e4a01f14bde93496da22c` in 7.889 s. The committed test removes one final blank line from the executed copy.

At E287196, E289212 on each of two hulls and E394601, compare both destination forecasts with the actual descent and immediate guided ascent. All eight classifications and rounded heat peaks matched. The test records the fuel used in m/s separately. The display predicts sufficiency.

| Approach | Parked epoch | Reserve in m/s | Result now | Result 72,000 ticks later |
| --- | ---: | ---: | --- | --- |
| Haven to Cape | 291865 | 239.973784 | Depleted | 0.037524 left |
| Haven to Coast, courier | 293698 | 240.036338 | Depleted | 0.084002 left |
| Haven to Coast, Petrel | 293698 | 240.036338 | Depleted | 0.085717 left |
| Mill to Cape | 399300 | 240.052829 | 0.196703 left | Depleted |

Opposing control inputs put each pilot near the margin. The parked wait changed the weather while pose, flight tick and reserve stayed fixed. All eight cold comparisons matched. Manual launch 998 hid the recommendation and the first thrust tick used fuel. In the four failed guided ascents the pilot paused and imported the saved viable alternative before launching again. This recovery requires an existing checkpoint. The undated free-pin recovery used the separate 937 path.

For both Wisp poles the final 127 airborne frames, including a cold F11497 reading at rounded zero altitude, showed no launch estimate. Both first displayed FUEL OK and LIFT PEAK 144 at contact F11498. The ascent used 240.235240 m/s per pole. The earlier full v49 run covers both direct descents, dated and undated free pins and damaged Cape entry at F2169–2176, F2278–2282, F2299–2303, F2696–2700 and F2712–2722.

### Tracked berth service

[FL06P](../CHANGELOG.md#task-fl06p) combines the [v49 full run](verification.md#sites-v49) and independent checks of its saved approaches. The original [undated failure](system-flight.md#tracked-career-in-the-local-game) in `tests/frame-chain.mjs` stays reproducible on its earlier inputs.

| Condition | Observation and reproduction |
| --- | --- |
| Real return | Run `node tests/system-route.mjs --fixtures --require-no-instant-return`. In the v49 log, lines 2249–2276 and 2305–2321 cover Coast and damaged Cape. Before a physical approach, 1181 and a cold restart preserved the live flight, remaining reserve, empty air, fault and leak. Neither a saved berth nor 937 provided service. The routes reached the selected moving stations at E611748, E562137 and E677657. |
| Aperture | Lines 1876–1877 and 1910–1911 cover the separate [admission probe](../tests/system-admission.mjs) and [approach probe](../tests/system-approach.mjs). Both hulls and stations were tested. The 12 m and 2 m/s boundaries included equality and excluded the next larger double. The 4,802 attitude cases used both quaternion signs and combinations of yaw, pitch and roll at ±10° and adjacent steps of 1/1024°. An obstructed segment failed even with a valid endpoint. |
| Restored approach | The [arrival rule](../src/system-arrival.watt) reads consecutive positions during approach and securing. It checks hull, fit, current motion and live permission. A separate command rechecks the settled endpoint. On Petrel the response changed at age 89/90. A renewed grant and a cold read halfway through the 660 settling ticks reproduced the arrival. At E681146 another pilot lost permission at age 7290. Stage 13 returned to 12 with no latch. Nine moving or turning branches lost readiness while nine guided controls retained it. |
| Positive control | Three real endpoints at Haven and the Mill produced the expected initial receipts and identical cold copies. Suppressing command delivery or presenting the wrong scene in the test adapter broke all six positive checks. The limited-stock cases start from copies of a matched record with synthetic fuel balances. With 8,500 in the tank and 1,499, 1,500 or 1,501 at the depot, the tank finished at 9,999, 10,000 or 10,000. Only the last depot retained one unit. Air returned, the leak remained and retries did not grant another fill. |
| Payment | [System courier](../tests/system-courier.mjs) and four saved final approaches cover Seal and Key against each station. After the interruption at E611418 and a cold return, only a physical latch at the named berth enabled a distinct 753 claim. Two correct claims paid 60 CR each. Two wrong recipients, airborne attempts and cold duplicates paid nothing. The earlier lawful payment survived the active trip. |
| Other routes | The ordinary [lane override](../tests/berth.mjs) remained deliberate and fined, lines 2809–2810. A tracked excursion requires admission result 1. The [chart radio procedure](return-orbit.md) can separately restore air on an undated career. It establishes neither a tracked latch nor a new timeline. The hard-landing branches and the two old recoveries remain recorded above. |

The independent v49 record contains `expiry.mjs`, `readiness.mjs`, `disabled.mjs`, `stock.mjs`, `crash.mjs`, `courier.mjs` and 45 distinct synthetic saves. Its ZIP SHA-256 is `22938dafe34a696ed2a520c2b58fd14c1650df2fad9c6ca4a98c9b079cb2c800`. These results leave the full [clock](../CHANGELOG.md#task-fl06l) and [transfer](../CHANGELOG.md#task-fl06n) checks open.

### Loaded final approach

[FL06S](../CHANGELOG.md#task-fl06s) used `dcc94fd1` and Chrome 159 offline. The [freight comparison](../tests/loaded-dock-browser.mjs) ran at 1280 × 720 before the final narrow Classic CSS change. It used the identical game module `b4d27ae4b1903f39ac89356824ce425caae3ad778890e7b0f7fcefa7313281f6`. Neither changed media rule applies at this viewport. The five approaches took 70.759 s together. The log SHA-256 is `352cb0dbd6e60632eb92a1092b1c3aa0a6448bbabb2afd5f34034fa340009db2`.

At 100 m the pilot released guidance and coasted for 30 ticks. The four straight controls reproduced the earlier outcomes above, including the first five cells, delivery, consumption, one rebound per unlatched path and cold records. In the fifth run a four-tick left turn left the ship at 4.988283 m and 1.926892 m/s. Enter kept the actual slot unchanged at C4370. A cold read preserved the rate of −1050. After nine ticks −2 still blocked Dock. At C4380 the rate reached zero and a fresh Enter secured the load. The [steering check](../tests/steering.mjs) adds all six signed directions and two compound cases. The earlier module failed the same moving check. The independent warm and cold pairs rejected all twelve moving attempts.

### Repair offer under a storage warning

[VIEW02](../CHANGELOG.md#task-view02) used `node tests/finch-views-browser.mjs` against build `c6602620aa19be0d`. In Chrome 159 the muted workshop call and leaking hull appeared together at E8520 and E8521 on Classic 640 × 360, HD 1280 × 720 and both orientations of 320 × 568 and 390 × 844. All twelve cases passed in 12.529 s. The log SHA-256 is `908693f95fe85f59862baaec2625cfdd1ca4ae40027c4724ebd17522cf7a76bf`.

In v49 the 24-pixel storage warning reduced the Classic canvas to 598 × 336. The image lost the T in PATCH despite an intact source bitmap. The new [screen check](../tests/finch-views-browser.mjs) samples the actual screenshot after layout. Both visible timing messages, the repair terms, keyboard focus, touch bounds, contrast and the higher priority save warning remain distinguishable. Independent comparison recovered all eleven source points of the T in color and grayscale. Of 482 source points on the offer line, 482 met the independent red-channel threshold and 480 met the grayscale threshold. Some source points share a projected pixel. The other 22 captures were byte-identical.

#### Turn timing on the guided return

A 180° turn at zero linear speed first met the angular alignment limit at step 117. The yaw rate was still −1,488 units of 1/1024° per tick. Step 128 still had −301. [The shared test](../tests/berth-turn.mjs) checks the first 128 denied steps and verifies that the ship settles and latches on step 129. The two origins now start their optional new timelines at C4680 and C8879. Elapsed excursion time still starts at zero.

The first run caught the old 117-step shortcut. A later receipt prediction moved the lane clock and origin forward by twelve ticks but left out the newly dated Mill arrival. [The courier test](../tests/system-courier.mjs) now checks that the original shortage report stays at C8660. The return field remains zero at Haven. At the Mill it changes from zero to C8879 on the latch and stays there through payment. The new receipt hash starts with `3eb49077`. Recomputing the timestamps, cooling, charge and nested checksums of the earlier record independently gave the same result.

Chrome 159 offline used both original C4668 saves and records produced by the new C4680 route. Keep them separate. Use the four original v49 files with the earlier reader or `--v49-fixtures`. For the latter flight run [system-route](../tests/system-route.mjs) with `--fixtures --require-no-instant-return`, then [brief-browser](../tests/brief-browser.mjs) and [system-browser](../tests/system-browser.mjs) with no fixture flag. Both orientations at 320 × 568 passed. The new damaged Haven receipt at E677657 was `f88e787828d6ff7cd39561a72613fe611d33a755f91a769ff50cc5232660bd4c`.

### Thorn winch feedback

[VIEW04](../CHANGELOG.md#task-view04) covers the moving winch on the coasting and powered approaches. After the ordinary build and [orbital fixtures](../tests/orbits.mjs) from `node tests/orbits.mjs --thorn`, run `node tests/thorn-motion.mjs` separately. The [test](../tests/thorn-motion.mjs) reads both pre-match saves without editing them. It uses the displayed commands and their original menu revisions.

Accepting a move changed the text to **Tether moving** before the pilot moved. Reversing after 29 ticks changed it to **Reeling to ship** and retraced the view. When the same shift became available again, releasing the earlier press did nothing. The 3 m/s feed stopped at 5 m. Another fast command there left the save, text and view unchanged. Both refusals produced zero save requests and zero sound cues. Substituting the current revision for the stale one made the negative control fail with one request and one cue.

At 479/60 m, one tick short of entry, a cold reversal returned the pilot to the ship. Continuing instead reached **Inside Thorn / Tether secure** at 8 m with the exact uninterrupted save. On each route the two motion settings agreed on all 1,076 event records and 25 frame checks, including controls, text, view pixels and save hashes. The ambient chart moved only when enabled and matched at a common animation time.

Node 24.24.0 reproduced the same route-specific digests on [v49](verification.md#sites-v49) (`6f1d4630`) and [v50](verification.md#sites-v50) (`b4d27ae4`). The repository test repeated the v50 result in 1.174 s. This local check covers the actuator and its feedback. [Interior exploration](../PLAN.md#task-f04c) and [the asteroid interior](../PLAN.md#task-f04c2) remain open.

### Mayday reception and playback

[PANEL04](../CHANGELOG.md#task-panel04) passed locally on `7a924ea3`, host build
`0e8c12347411dec9`, with the [v50](verification.md#sites-v50) game
`b4d27ae4`. Chrome 159 ran offline after loading the local package. These
checks cover the cockpit, relay and local controls. The public v50 host had
the playback fault. [Version 51](verification.md#sites-v51) includes the correction.

**Playback.** A synthetic failure on the first 988 Hz instrument tone stopped
v50 from drawing. Independent comparison counted zero game frames during
ten browser callbacks and zero during six more after Y. The [local host](../web/host.js)
drew ten and six respectively. A rejected stop also escaped in v50. The
[playback test](../tests/audio-fault-browser.mjs) checked start and stop
separately. The failed source disconnected, a failed stop was retried
immediately and the remaining notes were discarded. Opening and closing
Mayday played two fresh key cues. Moving the selection to End call and
back preserved the checkpoint. Both paused saves at C5244 matched a
fresh engine advanced three ticks from the C5241 reply.

**Reception.** The [receiver test](../tests/receiver-fault.mjs) first linked the
ordinary units and checked the game byte for byte. It then compiled one
private unit with the pilot's receiver disabled only for the pending reply
at C5241, age 60. The radio geometry still ran. Both direct and relay input
were unavailable to that receiver during delivery. No test code entered the
package. The two paths shared the C5181 request and every save through C5240.

| C5241 outcome | Stored stage | SHA-256 of the checkpoint |
| --- | ---: | --- |
| Mist inbound | 2 | `1bedf38734ed46bc142450a2d6499989937f5a00ae01b5ce209c4185d3fbd01a` |
| Contact lost | 6 | `003aaead0b702fb96e65a235b55795f0022227deb51ce0add1a5f84be8eb9a75` |

Both paths saved their local status and emitted the same local cue.
Only stage 2 reported an incoming tanker. The restored Kite link did
not turn a loss into a reply, even after a cold read on the ordinary
game and another tick. Both retained two credits, zero fuel and no
clearance. Return to flight (1140) remained available.

**Independent channels.** The [report test](../tests/receiver-report-browser.mjs)
loaded the lost report in the regular offline browser and flew the working
case twice, once muted and once with the canvas made transparent. Muting
kept the caption with zero reply tones. A blank canvas left the accessibility
tree and keyboard usable. In all three cases Return to flight was selected,
Enter resumed the same flight and the saved outcome stayed unchanged.
[Echo](../tests/echo-reception-browser.mjs) passed five keyboard and touch
cases with sound on or muted, including phone rotation. Weak reception and
a tuning lock both left proof at zero. Explicit confirmation at lock set it
to one. These are controlled software faults and browser observations.
Physical device behavior and native focus across rotation remain separate.

### Site Works after touchdown

[GC2](../CHANGELOG.md#task-gc2) uses local build `eb82262081af2b04` at
`3c854a73`. Its v50 Wasm `b4d27ae4` and the [Mayday host](#mayday-reception-and-playback)
`a6ef79bd` are unchanged. Only the parked action row on landing page 49
with Site Works (938) gets the new stacking order. The canvas keeps its
crop and the same steering area in flight.

Chrome 159 with simulated achromatopsia reproduced a missed tap on
`0e8c12347411dec9`. Tab focused Site Works after rotation, but the
canvas covered its centre for hit testing in four cases. On pad A the
actual touch reached the canvas and left the ship parked. Ordinary colour
worked. After the change both centres received a fresh tap in both
colour modes. Each tap opened the editor once. Both 512-byte site records
remained intact. No held Manual command activated a replacement button.

| Round 191 save | Start | First parked tick | Restored work | Rotation in CSS pixels |
| --- | ---: | ---: | --- | --- |
| A · `26517b2f` | 22031 | 22158 | 1 of 1 | 320 × 568 → 568 × 320 |
| B · `0c32545f` | 22018 | 22145 | 2 of 2 | 844 × 390 → 390 × 844 |

Run the [handoff test](../tests/pad-handoff-browser.mjs) with the original
capture directory and `--charging --gray`. The offline check passed desktop
Tab and Enter plus touch and Space held through contact at each pad. The
[charge comparison](../tests/pad-charge.mjs) changes only the expected
charge at two units per tick, subject to capacity, and nested checksums.
Independent checks with sound and ambient motion off found all 28 phone
button centres accessible across six parked views. The original desktop checks
covered 127 HD text runs and accessible labels at 640 × 360 for A, B and
prepaid B. The phone-only rule leaves that layout unchanged. The prepaid
desktop frame also matched after the fix. At 320 × 568 the wind reading
changed from 11 to 12 between captures. Only 50 pixels around that digit
differed. All pixels in the bottom 108 rows matched.

Before each touchdown, including one tick before contact after a cold
restore, rover commands 970–972 left the saves intact. Deployment needed a
fresh command after contact. Prepaid B (`93c2f4f6`) kept 3 credits and 9 ore.
It refused deployment at 0 and 119 ticks and enabled it on the first
completed module at tick 120. Reopening the 0/2 receipt on desktop and
both phone layouts exposed no rover command.

The [v50 checks](verification.md#sites-v50) supply the unchanged engine
results. [Camp view](../tests/camp-view.mjs) compared 200 m, 30 m and
contact, diverted to the other pad, hid the far-side pad and
restored nine camera values. [Delivery](../tests/sim.mjs) included pulse
dismissal and retried before, during and after settlement. Five cells
moved from ship to mill to consumption with one restart. The independent
[mute and receiver checks](#mayday-reception-and-playback) used the same
host and game outside the parked row. They distinguish a delivered caption
from a lost reply. These are local software checks. Human recognition,
device timing and qualification remain separate. The [v51 review](verification.md#sites-v51) records public release.

## Coast, Lumen and Pell

The frozen source for this comparison is `bdda546d`, with engine
`d6800aa35873a0f953292a4a79dc536e54435ef32d9b0e8b4b328b69a73158a3`.
The v51 controls used `b4d27ae4`. None of the changes add a save field.

### Following the Coast pressure door

At 199.6 m the old desktop range label covered every ice rib on the gate.
The settlement centre could also set while the roof was still visible.
The [new drawing code](../src/landscape.watt) tests the roof independently,
clips the hidden part against the moon and moves the readout clear of the
gate. Range and bearing still refer to the pad.

Run `node tests/horizon.mjs --landmark` after the landing fixtures.
Start with `land-air.sav` (`1217dc71`) at tick 2110. Use a neutral
1× descent with zero weather intensity and a fixed rendering time.
The independent check traced rays to the contact shadow, frost and bare
ground under the same light. Classic and HD showed the same four sampled
ice colours. At 200 m, 30 m and contact the independent rays located
4, 125 and 42 contact-shadow samples, 11, 404 and 401 frost samples and
26, 743 and 747 bare-ground samples. This is a fixed-light check.
Angular spans refer to the visible ribs, measured from the
640 × 360 buffer. Costs are medians of five local thread CPU samples
before browser composition.

| Tick | Height (m) | Ice pixels, old desktop → new | Span | Classic / HD (ms) |
| ---: | ---: | ---: | ---: | ---: |
| 2584 | 199.605 | 0 → 25 | 2.250° | 10.615 / 10.935 |
| 3096 | 29.839 | 1364 → 1364 | 13.461° | 13.894 / 13.921 |
| 3368 | contact | 7143 → 7143 | 29.687° | 23.031 / 21.002 |

All 28 comparisons at seven heights across the two quality and two input
settings preserved colour, depth and the saved career after a cold start.
Turning the rover through 0°, 6° and 12° moved the door centre from x=531
to 488 to 450. In separate render-only poses the gate retained four ice
samples at x=−241 m, where its centre cleared the limb by 1.669 m.
At x=−550 m both ice and model-depth counts were zero. Three far-side
poses rejected the landmark at all three measured heights.
The independent view evidence archive has SHA-256
`99d000cedf311e53f9ba958be3e03cbf1937b3d83221fdac37c1bf227b7d6d5d`.

The [separate v51 layer check](../tests/camp-view.mjs) used parked and
moving A and B saves and the original prepaid B record, before any work.
In an independent Node probe, changing only the colour background isolated
46 draw operations. On both moving rovers, terrain, lander, heading marker
and instruments recomposed to exactly the same four full frames under the
two display settings. Each of 16 omissions changed a frame. Thirty stale
presses, 60 paused inputs and 32 fresh comparisons preserved the expected
time and stock. This covers those specific components and controls.
The layer probe is in the independent VIEW01 archive, SHA-256
`c24a80d824653ca544a1a6c08143d4f822587158fe75e0998ce1a818974da0a3`.

### Water, power and waste heat

In [Lumen](../tests/habitat.mjs), crew use 600 kg of water per day and
the reef uses 400 kg. At 90% recovery the loops return 540 and 360 kg.
At 95% they return 570 and 380 kg. The pumps need 450 or 475 kWh per day.
Each shift checks the 600 kWh electrical supply and the radiator budget.
At 300 K the model rounds the net capacity down to 36,330 W, then to
871 whole kWh per day. The first test expectation rounded up to 872 and
was corrected to match the two conservative conversions.

The initial 500 kg covers five days at 90%. The sixth shift was refused
until a 300 kg delivery, leaving 200 kg after use. At 95% the forecast is
ten days. The trial still ends on day eight with 100 kg. An independent
81-case check varied all three resources immediately below, at and above
the required amount for each of three plans. Their eight-day reserves
were 0, 100 and 20 kg with one, zero and zero deliveries respectively.
The construction log retained the three stages through absence and
reload. Conversion used 60 materials in 15 days, new construction 105 in
24 days. [070](../PLAN.md#task-070) still needs independent services and
ownership across closure, reuse and restoration.

### Reading a delayed answer

[The Pell check](../tests/contact.mjs) uses two crossings of 1,800 m on
the same instrument. A brief silence leaves both hypotheses possible.
After the delayed return, both a mineral echo and a response can explain
two tones at high tide. Sending three flashes at low tide distinguishes
them. The mineral model predicts zero tones. The observed three tones
make the private feed available only after a separate choice.

A passive test copy changed only the response flag in the call made by
action 361. Rebuilding the unit and relinking changed one byte in the
game, at offset 160976. Both engines produced matching
records at each crossing, `2f6126fd` at tick 14271 and `7aaa1f20` at
18381. After the second arrival they shared the same 9,540-byte radio
state (`602aee9c`). In the original, 361 reached stage four (`a7f418df`).
Only 362 opened the feed. With the passive instrument, both requests
left the encounter at stage three. The saved bytes, ledger, actions,
text and frame stayed unchanged, including after a cold start.
The separate probe took 2.594 seconds. Its log SHA-256 is
`e8035c8839d59a783c409eb05b38132c0d1c7380a113bcf5cb86cffc363e66d0`.

### Records, instruments and orders

At Kestrel the [Lume song and ledger](../tests/archive.mjs) explain why
the sixth chime belongs to the returning pilot. These are two sources
inside one archive. At Haven the song alone remains ambiguous after the
key fades in year six. A 55 MB copy in year five preserves the ledger.
A separate 60 MB backup also recovers it. A duplicate of either source
cannot supply the other. Six refused actions kept the saved tide record,
account and interpretations intact.

[The workshop comparison](../tests/foundry.mjs) uses ten plates and five
coils to make a reference unit and a flight unit. It checks the independent
18 to 24 ms forecast, one team, and cold starts at ticks 299, 300, 599
and 600. Two plates and one coil remain. The compass fitted on Peregrine
follows the pilot onto Petrel. Its first 21 ms reading paid 2 CR once.
It is a career instrument. There is no separate per-hull ownership transfer
screen. Repeating the fit or the reading cannot charge or pay twice.

Two 8-plate orders compete for one shared workshop. The ship travels
Kestrel–Haven–Kestrel in both cases. Changing which terminal orders
first gives one reservation, a single 1 CR payment and two plates left
after unloading. Twelve annual advances and one jump produce the same
1,344-byte v4 record (`0bff70a4`). The history includes the observation
ticks 5801 and 7101 and the current receipt. The charter ends at year 999.
It does not retain an independent ordering-office identity or an unlimited
event history. Eight faulty controls exposed gaps in the older test.
The independent check added 15 cold starts and 51 refusals.

[The Tern comparison](../tests/relic.mjs) preserves the year-six phase,
two tender windows and one local 2 kg repair. Releasing the tender
permanently stops its service. [024](../PLAN.md#task-024) still lacks
an upstream glass inventory and the ability to restore deliveries.

### Two hulls on the same clock

Run `node tests/system-journey.mjs` after producing the landing fixtures.
This comparison used the released v51 simulation and `land-berth.sav`.
The v52 edits cover the landscape, Pell and Lumen. The shared clock,
forces, steering, attitude, resource accounting and save logic are unchanged.
The new game's standard route, timeline and rescue checks remain separate.

Starting from a lawful Haven berth at C8648, each pilot kept the unknown
epoch on the original career and explicitly began a separate copy at E0.
The year-two convoy booking stayed dated year two through the flight.
Annual controls and a ten-year jump agreed on cargo at year six and one
4 CR receipt at year seven, including after reload. The charter calendar
and 60 Hz clock retain their own units. The radio grant really did expire
in flight, at E608238. Switching away and back also revoked authority.

The leaking Peregrine produced identical saves at all 41 checkpoints
at 1×, 2×, 4×, 32× and 128×. A first comparison assumed the requested
rate would stay active. It failed when Mill came within 1,200 m. The
corrected control requires a stop at E14760, no stale restart and a fresh
choice after E17265. The unchanged 1× trace from the first attempt was
retained. The resumed comparison also flew the equipped Petrel at 1×.
All 38 motion samples agreed. Peregrine reached an air debt of 10,800
and Petrel retained zero. The other hull's 84 bytes stayed intact.

| Burn | Start | Cold midpoint | End | Remaining (m/s) |
| --- | ---: | ---: | ---: | ---: |
| Outbound first | 10800 | 11033 | 11267 | 723.591689 |
| Outbound second | 283154 | 283477 | 283800 | 638.907941 |
| Inbound first | 327948 | 328405 | 328862 | 64.573180 |
| Inbound second | 600759 | 600853 | 600948 | 43.207637 |

Each mid-burn branch compared pause, cold continuation, cancellation and
one manual impulse. Takeover charged 8/60 m/s and removed future burns.
A hard contact at E292544 gave no service. The guided touchdown at E292580,
ascent to E295560, return and permitted Mill latch at E611748 spent
777.976452552384 m/s from one 800 m/s allowance. The main tank and depot
were unchanged. Air returned only at the latch and the leak remained.
Time folded to Q4 H35748 F0. Receipts began `88927402` and `2e24a12f`.
The original attempt took 14.787 s and the resumed comparison 49.698 s
in Node. These times measure test execution. See [the flight record](system-flight.md)
for player timing, legacy saves and the separate rescue controls.
[AT04a](../PLAN.md#task-at04a) and [AT04b](../PLAN.md#task-at04b)
retain their wider requirements.

### Two stores under Coast

The unmerged test branch at `4327c577` adds a second store beside the
one holding the seismometer. It leaves the v52 package unchanged.
Run `node tests/icewalk.mjs --fixtures` on engine `d6800aa3`. With
16 ore, a store at 21 still needs a corridor. Building corridor 29 and
the store uses four ore. Reload, walk into 21 and try 1098. It succeeds
only in 20. The test restores the original branch for the bore and exit.
A separate replay also carried the instrument out of the two-store
layout. Action 1099 paid 6 CR once, from 5 to 11. Retries paid nothing.

A test copy that used the player’s address in place of the instrument’s
passed the old checks and failed the new one. All three original fixtures
remained identical. [F04](../PLAN.md#task-f04) and
[F04c](../PLAN.md#task-f04c) still need their wider comparisons.

### A field receipt after a lab upgrade

The separate test branch at `3c3e8192` uses the same engine as the v52 gate.
With `node tests/landing.mjs --fixtures`, all 23 fixture files
matched. A stopped rover unloaded at 7 m and kept the core aboard
at 7 + 2⁻²¹ m, the next larger 32-bit float. The field kit paid 1 CR.
Completing the lab later did not alter that receipt. Taking the core
to an already complete lab paid 3 CR. Neither route paid a second
time, including after reload. Three incorrect variants that passed
the old comparison failed the added checks.

The older field receipt still exposes a display error. After building
the lab, open the rover map with 974. The map shows SPENT CRYSTAL and
LAB REWARD 3 CR together. The original 1 CR receipt and balance are
correct. [FIELD05](../PLAN.md#task-field05) and
[FIELD07](../PLAN.md#task-field07) remain open.

## Annual payments after v52

[091](../CHANGELOG.md#task-091) passed locally on `3d5b76c5` with Node
24.24.0 and game SHA-256
`2978e18335431cb2fefcf3871271549289e0d98af5ca06668082f14a977441e7`.
R06 and deployment are separate. The [year handler](../src/frontier.watt)
runs the same 21 handlers in their existing order once per elapsed year.
It publishes each year only after that year's events. Waiting in stasis
does not advance flight ticks or change an accepted booking.

Start from the 700-byte `land-berth.sav` generated by
`node tests/landing.mjs --fixtures`. Run `node tests/calendar-order.mjs`,
`node tests/calendar.mjs`, `node tests/convoy.mjs`, `node tests/crew.mjs`,
`node tests/watch.mjs` and `node tests/charter.mjs`. All six passed on the
same game. The charter test covers Kestrel's Night Line, succession at
year 20 and waits through 999. The separate Lumen Dock project already
had three completed modules at the year-2 comparison point.

| Starting event | v52 ten-year wait | Annual control and local ten-year wait |
| --- | --- | --- |
| Freight and Kio in year 18 | Kio, freight, then the district grant | Grant in 20, Kio +1 CR in 21, freight +4 CR in 23 |
| Kio in year 21 after freight in 18 | Kio before freight | Freight payment in 23, then Kio in 24 |
| Kio in year 20 after freight in 18 | Earlier evidence checked final balances | In year 23 net credits went from −2 to −1 on the refund and then to +3 on the receipt |

The cargo arrived in year 22. Payment waited for the signed receipt in year 23.
A balance-only comparison missed both reversed sequences. The permanent
test reads each annual publication in the linked Wasm. Separate probes
read the crew, freight and district steps and the year publication.
The first two cases matched 200 observations and 27 post-wait checksums,
including a cold year-20 branch. All seven 5,444-byte saves matched the
v52 annual controls at the same checkpoints. For the simultaneous case,
annual steps, a cold ten-year jump and five two-year waits with cold
starts in 20 and 22 agreed on 120 observations and 16 post-wait checks.
All three final files had SHA-256
`46a44b427ce7a426689670b1077007790138879244ba96455f6b2261ba013ac9`.

The [district](../tests/calendar.mjs) stopped once in year 50 without
support. With a pledge it held ten units at 100 and stopped once at 110.
Annual, direct and split waits retained that exact ledger at 140.
The [watch](../tests/watch.mjs) checks the lane observations against their
dated moving references. The independent [FL06L](../CHANGELOG.md#task-fl06l)
check used the booking and clock-copy portions of
[system-journey](../tests/system-journey.mjs). The pre-copy career and
the two hull choices retained the year-2 reservation. Annual, ten-year
and split waits including twelve cold reads gave the same inventory.
Stock changed from 80/20/10 to 80/0/30 on arrival in year 6. The balance
went from 3 to 7 CR in year 7 and stayed there on retry. This was a
booking test. The complete physical flights retain their earlier evidence.

The range is 0 through 999. The ledger retains fixed slots for dated
facts. No new fields or unbounded history were added.

| Record | Bytes | Occupied | Reserved |
| --- | ---: | --- | ---: |
| District | 128 | 20 for stock, pledge and three event dates plus 20 for local history | 88 |
| Convoy | 128 | 28 for a count, five launches and the paid count | 100 |
| Crew | 512 | 48 including 16 for Kio | 464 |

A nonpositive wait or a wait at 999 has no effect. The largest positive
signed wait reaches 999 and the cap survives a cold reload.

## Observed sites and ridge clearance

[FIELD01](../CHANGELOG.md#task-field01) uses the two local survey entries.
The comparison covers a recorded footprint and the unrecorded space
between known contacts. A dated, continuous coverage map and physical
phone measurements are outside this result.

### Flight and survey controls

Load the landing fixtures and run [waypoint.mjs](../tests/waypoint.mjs).
The first Coast preview on v52 offered automatic descent at (157,166).
It missed the initial basalt flags and the flight hit rock at tick 3287.
The correction uses the same initial outcrops in the preview and descent.
On `65d94f96` (game `39a2fbd7`) the warning reads NO SAFE PATH. An old
1201 cannot launch. Manual 1202 is available by deliberate selection.
The adjacent (158,166) crosses the ridge and touches down safely at 3390.

Four chart turns hid the selected pin behind the horizon. Four more
restored it with identical direction and survey bytes. Two returns to
contacts 28.778867 m apart missed by 0.000226 and 0.011631 m. Their
16 m recognition areas overlap, so a separate run started at patch-far.
Recording B two chart pixels away at x=152 produced a 57.518823 m
separation. Panning and changing Base Ops zoom between 15 and 82 m
left the restored save unchanged. The x=153 flight crossed the gap
and landed at 22145, 28.778867 and 28.740015 m from the two entries.
All 48 log bytes survived a stale recording request. Returning to B
at 22132 missed by 0.010664 m. Both final steps matched cold restores.
The independent check covers ten saved states and the starting fixture.

### Phone readings

On `97a9d460`, game `e470956e`, the rim section of the waypoint test
passed all 60 cases. The [offline phone test](../tests/clearance-browser.mjs)
uses the same game and the landing save in the [browser setup](../README.md).
The first five-column layout clipped a sixth reading at 568 × 320.
The revised layout passed 320 × 568, 568 × 320, 390 × 844, 844 × 390
and a cold portrait reload. All twelve label and value boxes fit at
tick 2765. The six readings stay separate while the gear is above rock.

| Tick | Altitude above datum | Gear clearance | Downward speed |
| --- | ---: | ---: | ---: |
| 2765 | 134 m | 130 m | 22.5 m/s |
| 2837 | 108 m | 104 m | 20.7 m/s |
| 2838 | 107 m | Extra reading removed | 20.6 m/s |

Holding the instrument refresh clock steady still let the next flight
step remove the extra reading. The manual control kept its identity
and all 256 flight bytes matched the direct simulation on both steps.
The phone test used the final package `bf990e1ef3d1c063`, including
`touch.js` from source `d70cb213` and CSS from `7e649fd1`. Its five
captures came from one 3.801 s run.

## Surface permission and recovery

[AT03](../CHANGELOG.md#task-at03) covers the home moon and Wisp. On 28 December
the [tower test](../tests/tower.mjs) from `c90af85c` ran against `f865cdfb`
(game SHA-256 `eb858114e5e6d3ae122313808735d90b49052bd1c0dfe73d7f4905857973624d`).
On Node 24.24.0, `node tests/tower.mjs --fixtures` passed all nine cases
in 6.111 s on one CPU. Both Coast and Cape saves matched the earlier
`44fb5a48` fixtures byte for byte. Independent review restored all 19 saved
states on the current game and verified both Abort paths, acceptance of
the tug and repeated inputs in 1.147 s (log `0582ae75`).

Release the Cape permit below 7 m and resume the same save at F4028.
The pilot already has a Coast cargo warrant, one surface citation and 4 CR.
After 27 ticks without thrust, Abort returns the pilot to orbit. After 28,
Abort leads to a tug offer. Accepting it and reloading preserves the same
warrant, citation and balance. Neither path adds a berth offence. On the
earlier build a test copy that cleared the warrant during rescue passed the
old eight checks and failed the new one.

The remaining evidence comes from `44fb5a48` (game `81afaa9f`). Its full
log `9a201f8d` records 3,200 jurisdiction transitions and six staged final
steps at lines 1786–1787. Lines 2379 and 2400 cover retargeting at ticks
89 and 90, a fresh wait, warning before touchdown and a single citation
across reload. Lines 2795–2802 and 2911–2920 cover Wisp’s exemption,
manual and guided arrivals, the two founders and separate station records.
Only the far-pin forecast function changed in the later game.

[Home](../tests/tower-browser.mjs) and [Wisp](../tests/wisp-browser.mjs)
each passed five local browser checks on that earlier build. A separate
eight-case offline check set Chrome 159 to 320 × 568 or 568 × 320 **before**
contact. Both layouts showed the Coast receipt at F3366 and Cape at F4154.
Pausing before reload kept each receipt intact. Touch Abort entered ascent
on both worlds in both orientations without a new grant or citation.
These are emulated layouts. Physical controls and release approval stay separate.

## Motion at the socket

At Haven E677656, take manual control (934) just before the last correction
or leave guidance on for the same tick. Both branches retain clearance.
At E677657 the ship coasting manually is 25.391 µm from the socket and
opening at 0.003046947 m/s. The guided ship is 2.87 nm away and moving
at 5.25 × 10⁻⁹ m/s relative to the socket. Only the guided ship offers
1215. On `f865cdfb` both branches display 0.0 m and 0.0 m/s.

The separate [FL06Q](../PLAN.md#task-fl06q) experiment `cab3239e` changes
three instrument readings in [system-glass.watt](../src/system-glass.watt).
In stages 12 and 13, magnitudes below 0.1 use six decimals in the existing
units. Direction still comes from CLOSING or OPENING. The manual branch
reads 0.000025 m and 0.003047 m/s. A displayed zero is rounded. The
physical capture check still decides whether the pilot can latch.

The final-step check in [system-route.mjs](../tests/system-route.mjs) at
`cab3239e` failed on game `eb858114` and passed on `c7326745` using cold
save `8747c655`. Only the affected steps ran. Classic glyph checks covered
three states on each build. Offline Chrome 159 checked the candidate at
320 × 568, 568 × 320, 390 × 844 and 844 × 390. All four manual views
matched their cold reloads pixel for pixel. Independent review checked
66 readings from 11 saves in both control layouts and 21 synthetic
precision cases.
This branch remains separate from the AT03 result.

In a separate test on `44fb5a48`, changing only the heat in a pre-ignition
copy from 2002 to 2003 reduced the applied acceleration from 7.050957 to
4 m/s² at E438858. The HUD reported MANUAL / PLAN CANCELLED.
[Flight control](../src/system-transit.watt)
clears the orders on cancellation. It retains no dated prediction for that
comparison. A planned [final coast](../src/system-legs.watt) can also have
an empty queue. The current socket readings cannot establish the historical
error. The [deferred comparison](../BACKLOG.md#unstarted-parts-of-active-requirements)
keeps the full requirement open.

## Latch and service cues

For [AUD06](../PLAN.md#task-aud06), the existing `f865cdfb` check on game
`eb858114` rejected a stale 1215 from save `1da7b37d` without a latch cue.
From the matched Haven save `5e95de84` at E677657, the full tank took
zero fuel. Five balanced test copies started at 8,500 with 0, 1, 1,499,
1,500 or 1,501 units in the depot. They took 0, 1, 1,499, 1,500 and
1,500 units respectively. All six latches emitted cue 10 once. Repeating
the command before and after reload left the receipt intact and produced
no second cue. The Node log `1680d7b1` covers event IDs and stock.

[Securing the ship](../src/system-arrival.watt) commits the
[latch and refill](../src/sim.watt) in the same action. The existing
[hatch drawing](../src/finish.watt) has no travel state to interrupt or
reverse. The [deferred motion check](../BACKLOG.md#unstarted-parts-of-active-requirements)
cannot be inferred from a cue, a stock change or a static model.

## Coast on return and the local eclipse

The flight and offline layout tests are in the separate `bdf72b5b`
test revision and the M02 evidence archive. They use the game at
`dd7258cb`. Its two game source differences
from `f865cdfb` are comments. The local package `9b8718f8e8cac4ee`
has 13 files and Wasm `eb858114`. No gameplay or rendering code changed.

### Bearings and light

At each epoch, select Haven and Kestrel Mill without stepping the clock or
changing the camera. Project the vector from the eye to each body onto the
three camera axes. Compare the range to a tenth of a metre and the gold
bracket to a pixel. A negative forward component must produce only the
orange AFT edge cue, never a forward bracket.

| Epoch | Haven, range in m and pixel | Kestrel Mill, range in m and pixel |
| ---: | --- | --- |
| 673873 | 328.2 at (197,158) | 7714.5 AFT |
| 673967 | 313.6 AFT | 7734.6 at (424,158) |
| 680806 | 8494.1 at (424,160) | 52.1 at (424,153) |

The v48 depth control remains separate. At E678407 the actual aperture
exposed 504 Haven samples. Moving only the test eye 500 m outward and
80 m along Y hid all 448 far samples under Mill. The two depth planes
agreed with the nearer surface. The independent reading of `7a6b90b2`
at E673872, E673968 and E680807 recovered the station separation to
within 0.44 mm. Using the following tick missed by more than 57 mm
each time. That comparison checks the measured separation only.

Hold the camera of each loaded checkpoint and change only the legacy
lane coordinate for a draw. Restore it before packing. At 25%, 50% and
75% the projected offset on the Haven lane is +100, 0 and −100 pixels
horizontally, with vertical displacement of −0.1 times that offset.
At the middle sample the moon (radius 44 pixels) covered the star
(radius 41 pixels). The star centre went from white to dark and back. The light factors were
256, 104 and 256. Echo and Meridian stayed at 256. Wisp stayed at 136.
The Wisp check uses the berth camera, with no transfer inferred.

The older `44fb5a48` log `9a201f8d` covers the separate orbital shadow
transitions (1534–1537), local sound and light, cloud motion, occlusion,
five station styles, moving traffic with ambient motion off and the three
[passage landmarks](verification.md)
from opposite directions (2038–2047). The freight view at 2048–2065 tracks the giant’s limb from column 377
to 381. The Veil comparison at 2120
covers six chart discs, drift, atmosphere and changing viewpoint.
The Coast and Cape round trip is at 2178–2185. The local stellar
crossing uses lane position and the existing projected discs. These
checks do not establish eclipses between arbitrary moving bodies.

### One installation before departure and on return

Start with the parked rover at Coast. The returning ship reaches the
same five plots at F2740, 135.76 m above the datum. From there 629
ordinary updates reached physical contact at F3369. Enter the rover
with 970. Of the 512 Coast bytes only the local sample changed, at
offset 362 from 0 to 3.

For each view remove one completed plot from the draw list, keeping the
other four in order. Count pixels where **both** colour and reciprocal
depth change in rows 32–317. Restore the list before any update or
save. The original full colour plane, depth plane and save must return
exactly. Counts include contributions from connected structures.

| View | Pad 27 | Corridor 28 | Power 36 | Store 29 | Lab 20 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rover before departure | 213 | 25 | 791 | 513 | 0 |
| Returning ship at F2740 | 621 | 309 | 428 | 398 | 494 |
| Touchdown at F3369 | 340 | 78 | 830 | 420 | 1 |
| Rover on return | 213 | 25 | 791 | 513 | 0 |

All five elements contribute to the overhead image. From the rover
the blue power array stays left of the orange store. The lab has no
separate visible depth samples there. The 844×390 crop and Range
overlay cover part of the overhead installation. The portrait view
also overlaps the store. The counts measure the HD game buffer before
browser controls. Independent comparison of the visible array and store
regions in the six rover screenshots matched all 4,415 sampled RGB
values, with 1,970 on desktop, 656 in landscape and 1,789 in portrait.
Other parts of the scene and HUD changed. Player recognition is untested.

### Frame cost alongside V06

Chrome 159.0.8154.112 loaded each save offline through Continue.
Use one fresh document for each checkpoint. Check the slot and the
loaded Wasm digest before continuing. Advance the host callback by two
60 Hz steps per observation. Discard four warmups and take the nearest
rank p95 of 20 calls per view. Each cell gives milliseconds for the
Wasm frame and the entire synchronous draw, in that order.

| Checkpoint | Desktop 1280×720 | Touch 844×390 | Touch 390×844 |
| --- | ---: | ---: | ---: |
| V06 Haven lane | 15.9 / 16.8 | 17.3 / 18.8 | 24.6 / 28.1 |
| V06 Echo | 19.9 / 20.6 | 20.1 / 21.6 | 27.7 / 29.3 |
| V06 Meridian | 21.9 / 22.5 | 21.7 / 22.8 | 23.4 / 24.9 |
| Wisp berth | 11.9 / 12.5 | 11.9 / 12.2 | 11.9 / 12.1 |
| Tracked Haven approach | 2.7 / 3.2 | 3.2 / 4.8 | 3.3 / 4.9 |
| Coast rover before leaving | 21.1 / 21.5 | 20.6 / 21.3 | 19.3 / 20.4 |
| Coast return approach | 13.9 / 14.9 | 13.3 / 15.0 | 13.8 / 15.6 |
| Coast rover after landing | 20.3 / 21.3 | 19.9 / 20.8 | 25.5 / 26.0 |

The V06 saves are the normal campaign views at their actual flight
positions. Only the optical control above matches the lane fraction.
All eight clock traces and final save digests matched across the three
layouts. Wasm memory stayed at 9,764,864 bytes. These short measurements
on one host exclude screen presentation, physical phone performance and
the Pi benchmark. Raw samples are in `landmark-times.json` (`fe8686ef`).

### Reproduction

Extract `Sunwake-M02-6cc546f8.zip` into a temporary directory
(SHA-256 `3537cacc3f3439e161a4af6cd5400c8020610e05be5a287a5ab563ffd2336a0d`).
It includes both tests from `bdf72b5b`, eight source saves, the returned
rover save and the matching local package. From `tree/` verify
the manifests, then run the checks with Node 24.24.0, Playwright and
`CHROME_PATH` set to local Chrome. Start the server in a separate
terminal in the same directory.

```sh
sha256sum --check ../logs/inputs.sha ../logs/dist.sha ../logs/scripts.sha
node tests/landmark.mjs --capture
node scripts/serve.mjs
node tests/landmark-browser.mjs
```

The first command writes `land-return-yard.sav` (`f39efe0e`). The
browser records all 24 views and their timings. The Node and browser
logs are `cacb63df` and `89dae8fc`. Independent checks of the station
vectors and the new evidence are archived as `7de38d04` and `3e157d01`.
This was a targeted local check.

## Survey B before and after construction

[PANEL09](../PLAN.md#task-panel09) remains open. The saved position stayed
fixed when the local name changed. Three B contacts from the `44fb5a48`
run (`camp-start`, `camp-unfinished`, `deck-B`) had the same F22145 ship
position, 11.631 mm from the mark. All 48 bytes of the A and B survey
coordinates matched the earlier comparison S (`1d8185f2`).

From the same prepaid save, the pilot lifted off at work tick 119 in one
run and 120 in the other. Each ascent took 2,980 steps. The chart and the
next flight at ticks 0, 89 and 90 showed the same B label as at departure.

| Parked work ticks | B label | Completed | Next unit in ticks | Drive Rover at B |
| ---: | --- | ---: | ---: | --- |
| 119 | SURVEY B | 0 of 2 | 1 | Unavailable |
| 120 | PAD B | 1 of 2 | 60 | Available |

Continuing live or reloading at 119 gave the same save at 120.
Across eight pairs from the ground to the next tower reply, only weather
history, completed count, remaining work and checksums differed.

On each of these two charts and the original `patch-pair` and `camp-port`
charts, select B, A, then B. All 28 retired presses for site selection
or Auto Land left the preview, flight state and save unchanged. A fresh
Auto Land targeted B and requested district 3 each time. The 90-tick wait
survived reload with one tick left and expired on the next step.

[The tower](../src/tower.watt) grants landing clearance.
[The label](../src/camp.watt) reads the completed count directly.
Neither establishes when a pilot learns of a remote change. Retiring a
press tests input timing. The [R130](round-map.md#r130) comparison with
an incoming report and an obsolete route [remains unstarted](../BACKLOG.md#unstarted-parts-of-active-requirements).

For source `11d09e49`, use the separate `Sunwake-PANEL09-11d09e49.zip`
(`e0bc15f3`). It contains the unchanged `f865cdfb` game (`eb858114`),
the five original saves and 34 snapshots (21 distinct). Run `python3 read.py` to
inspect the files or `node panel09.mjs` to replay the targeted check
(Node 24.24.0, 1.303 s). Existing arrivals were reused.

## Two Maps on the same crossing

[027](../CHANGELOG.md#task-027) concerns the decision to focus on the
old local reading or track the moving mirror. Both pilots observed the
same crossing at tick 6,531 in year 0. The comparison counts search
flights **after review**. It excludes the original exposure, positioning
flights and review time.

| Cold map | Visible readings | Can the pilot select a focus? |
| --- | --- | --- |
| Private Haven | Mara, Moth at 2,770 m, warm plume | No |
| Private Kestrel and just after release there | Iris, Lyre at 2,830 m, Ridge Hall | No |
| Year 1 | Both at Haven. Only Lyre at Kestrel. | No at either port |
| Year 2 | Both at both ports | Yes, until K17 is found |

The old readings bracket 2,800 m. After two years the 24-year orbit adds
450 m, so the shared prediction is 3,250 m. Both old readings miss by
more than the 40 m tolerance. Starting from each reviewed save, compare
action 522 with 523 on the same leg. Each leg took 4,109 ticks. The table
gives the campaign tick of each scan, before docking.

| Year 2 departure | Old fix, first leg | Joint focus, first leg | Joint focus on return after the miss |
| --- | ---: | ---: | ---: |
| Haven, `599be88d` | 18,844 miss | 19,084 hit | 22,742 hit |
| Kestrel, `0691b19a` | 14,734 miss | 14,524 hit | 19,084 hit |

The return retained the first miss. K17 appeared only after a hit. For
each port the two v5 departures differed only at file offset 1408 and
the outer checksum. At first arrival only the miss and match bytes
(1420–1421 and 1424–1425) and checksum differed. The flight, funds,
observation and release date matched. Use the integer coordinate from
[track](../src/voyage.watt) when checking the first tick in range.

The 13 map states each had four cold views. HD ran at volume 0 and 2
with ambient motion off. Bitmap ran muted with motion off and at volume
2 with motion on. The HD text and both marker tests respected the table.
Each visible cross matched 20 of 20 sampled pixels, each hidden cross
zero. All 52 views preserved the save and emitted no new map cue. On
five early and four completed states both actions were absent. All 18
attempts through the touch action and all 18 direct requests were
ineffective. This checks game output, without a physical speaker claim.

The separate 28 December comparison used Node 24.24.0, game `eb858114`
from `f865cdfb` and berth `97d5fdce`. The game source at `dbcd816a`
differs only in comments. The separate archive `Sunwake-027-dbcd816a.zip`
(SHA-256 `628e0eba1f5967a9a3b8c6c324bbde04153d8a71d4f4dd6b29cad8262e2215f5`)
contains 20 v5 states. From the extracted directory use `python3 read.py`
to check all 80 checksums and the trace without flying. For a replay,
use `node compare.mjs game.wasm observed` with the exact module and a
new directory name. Compare stdout to `trace.jsonl` (`35538a0f`). The earlier
[sight regression](../tests/sight.mjs) passed on `44fb5a48` at line 2145
of log `9a201f8d`. The v48 control V also checked five maps at both
volumes in `stage2.log` (`b1a07f40`).

## The last report from Tern

[035](../CHANGELOG.md#task-035) uses one seeded habitat. For Tern,
[the sky function](../src/sky.watt) maps chart key 2 to 209. The low
two bits give 1, so the berth closes 10 + 1 years after enrollment.
Enrollment in year 0 predicts closure in year 11. Enrollment in 980
predicts 991. The [fleet regression](../tests/flotilla.mjs) checks both
epochs, including a direct 111-year wait and a staged wait to the same
record. Log `9a201f8d` at `44fb5a48` records the season checks at lines
460–463 and the fleet result at 2159.

The v48 comparison U started all three choices from the same first Tern
visit in year 1 (`46ee2f77`). The roster recorded 48 people at enrollment.
The final gauge reports the year of the last measurement. It carries no
new crew count.

| Action | Cost | Ark stores | First Pell receipt | What the crew record supports after closure |
| --- | ---: | ---: | --- | --- |
| Tow to Pell, 782 | 1 CR | 34 | Year 11 | All 48 in Pell orbit after the three-year tow |
| Seal the berth, 783 | 2 CR | 40 | Year 11 | All 48 sheltered under the dome at Tern |
| Leave the choice open | 0 CR | 70 | None | The berth was lost. The number of survivors is unknown. |

The last column follows the [report logic](../src/flotilla.watt) in
`sable_story` from the checked decision, elapsed years and last gauge.
The stored roster alone cannot establish survival. The archived run
checked the gauge text and all 256 registry bytes. It did not capture
the three crew sentences separately.

At year 10 the light loss had reached 80% but the panel still forecast
closure at 11. Only at 11 did it show the final reading dated 10, even
before the Pell approach. All three records matched after cold reloads on
both sides of closure and rejected both early and missing final dates.
Only Pell could add its own receipt. Tern passes in years 13 and 15 left
each post-Pell record byte-identical. Both late interventions failed on
the silent branch.

The retained U archive `finish-boundaries.zip` (`307d0a58`) contains
`verify-extra.mjs` lines 207–306 and `verify-035.log` (`454a42c6`).
It records save hashes. The original snapshots were not archived there.
Since v48 the only change in the fleet source before this review was a
comment. Universal stellar aging remains deferred under [X05](../PLAN.md#task-x05).

## A transverse equilibrium at Pell

For [067](../CHANGELOG.md#task-067) the pilot needs to know whether a small
displacement grows or shrinks. Both midpoints have zero acceleration.
A displaced ship accelerates back toward the lane at A and farther out at B.
The warning `B   DIVERGING` describes the midpoint sampled by the 20 m probes.
The same pair of attractive sources can also restore a displacement farther
from the lane.

### Prediction before flight

The system ID selects a repeatable scale of 0.16 or 0.26. The source
positions stay fixed at ±20 m for A and ±80 m for B. For each source,
divide the signed separation by 40 m to get `u`. Add the two contributions
`−u / (1 + u²/6)⁴`, then multiply by the scale and the along-track
weight. The weight ranges from zero to one. Each contribution peaks in
magnitude at `|u| = √(6/7)`, giving an absolute bound below 0.282204 m/s²
for every seed. The two flight windows never overlap.

In Pell the slopes at the midpoints at peak weight are −0.00462045 s⁻²
and +0.00228096 s⁻². The positive slope rules out B's midpoint as a stable
choice. Before launching, an independent calculation bisected the interval
from 79 to 80 m in B. It predicted a restoring zero at **+79.089880599 m**
with a negative slope. The test required opposite signs within 0.25 m on
each side and a linearly interpolated zero within 1 mm. A competing choice
at exactly 80 m would fail if both adjacent measurements had the same sign.
This prediction was external. The pilot's 35 or 42 s selection concerns
the timing of an echo.

### Measured crossing

From the Kestrel save `97d5fdce`, select 35 s and take the direct route
to Pell. After the A reading at tick 5932, release guidance at tick 6232,
pitch for 30 ticks and coast for 12. Thrust for 91 ticks until the straight
projection at x = 4000 m reaches the forecast. Release thrust. Record the
initial position and 60 times the change in transverse velocity per tick.

| Start tick | Along track (m) | Displacement (m) | Acceleration (m/s²) |
| ---: | ---: | ---: | ---: |
| 7097 | 3979.651899 | 79.030574 | +0.000230065 |
| 7098 | 3981.764635 | 79.133298 | −0.000168510 |
| 7106 | 3998.666519 | 79.955081 | −0.003365834 |
| 7107 | 4000.779255 | 80.057801 | −0.003765779 |

The first pair gives **79.089868208 m**, within **0.0124 mm** of the
prediction. The second pair rejects 80 m. Fuel stayed at 8572 through
all 261 coast steps from tick 6870 to 7131. An independent polynomial
calculation agreed with all 261 signs. The ship crossed the point at
speed. This establishes local transverse stability only. Capture,
three-dimensional orbital stability and other law profiles remain outside
this result. See [X03](../PLAN.md#task-x03).

B recorded the second reading at tick 7088 and the balance rose from
2 to 62 CR. Guidance resumed after the sample run. At the berth on tick
8588, cold restores before and after pinning the system reproduced the
respective saves byte for byte. Both reports retained A restoring and
B diverging. Starting another measurement with 304 cleared the readings
and warning, kept the pin and paid flag, and offered 300 and 301 again.

### Evidence for 067

- The local flight used Node 24.24.0 and game `eb858114` from `f865cdfb`.
  Only six source comments changed between that build and `fa73aa5e`.
  The flight used ordinary controls and unedited saves. The archive
  `Sunwake-067-fa73aa5e.zip` (SHA-256
  `1ba8c4b372e4e7334d315cb9c4c28530b40bd54a4786bb39b4fd45a600c6e112`)
  includes the forecast `1add6a35`, crossing script, 13 snapshots and
  recorded steps `a5e7348a`. Run `python3 read.py` and `python3 qa/read.py`
  from the extracted directory to check the recorded bytes.
- The `44fb5a48` log `9a201f8d`, lines 307–315, 956–964, 2121 and 2129,
  covers both central zeros, signed displacements, five system IDs, the
  detour and both pilots. See [survey](../tests/survey.mjs) and
  [Veil](../tests/veil.mjs). The v48 V log `91c349ab` covers the two
  correct echo choices, both rejected alternatives, the cold readings
  and a repeat without a second survey payment.

## Four choices at Kestrel

[EP01](../CHANGELOG.md#task-ep01) compares the four ways to start work at
Kestrel Mill and what the pilot keeps after delegating an unfinished Seal.
The shared save `98afaa17` is at tick 12769. The pilot has delivered the
Key from Haven, collected 60 CR once and unlocked paid rail launches.
The 20 CR Key fee and 60 CR receipt bring the trading account to 140 CR.
A borrowed box from Kestrel contains 5 kg of steel.

| Opening | Choice from the same save | Observed result |
| --- | --- | --- |
| Sighting | View the disused relay on the route chart and preview the 5600 m trip to Echo. | Cancelling leaves the save unchanged. The trip is free. |
| Invitation | Read Kio's offer to lend a skiff for a joint chart. | Both spending caps and the option to ask for exclusive rights appear. Leaving the offer spends nothing. |
| Commission | Take the Seal to Haven with 752. | The trading account falls to 120 CR. At Haven the pilot can deliver it or keep it aboard. |
| Self-funded research | Switch to surveyor and pay for a rail measurement with 755. | The trading account falls to 110 CR. At tick 14754 the ship records a dated reading. |

The pilot kept the Seal at Haven and returned to Kestrel. Each leg took
4109 ticks. Haven refused delegation. At Kestrel, action 754 delegated
the Seal at tick 20987. The 20 CR fee stayed spent and no Seal payment
was due. Trading funds stayed at 120 CR and the ship had 8 CR available.
A stale confirmation and repeated attempts to book, collect or delegate
the same dispatch had no effect.

Compare `5e5aea40` before delegation with `e47964c8` after it. In these
9540-byte v6 files only the Seal status at offset 6464 (1 to 3) and the
last four checksum bytes differ. The Key receipt and signing dates remain
intact. Three more pairs of saves show the same difference when the pilot
takes the same next action on each branch.

- Return the steel with 812. The empty box remains on loan after reload.
- Hire the rail with 758. The ship departs at −110 m/s with 100 CR left
  in the trading account. A cold restart preserves the launch.
- Ask Kio for exclusive rights. The refusal costs nothing. Accept the
  shared chart with a 2 CR cap instead. Available ship funds fall to 6 CR.

After delegation the pilot could still leave for Echo. A separate branch
funded the rail survey for 30 CR, leaving 90 CR. These alternatives were
checked independently. The result covers the existing Kestrel choices
and local port delegation.

The local evidence used Node 24.24.0, game `eb858114` from `f865cdfb`
and the original berth `97d5fdce`. The review used `fa73aa5e`.
The next revision `c38fc08f` changed only documentation and a survey comment.
The comparison script `478d6572` recorded 20 saves and 37 cold restores in
3.127 s. The trace `e87ffe82` includes 150 visible choices and eight unlisted
commands rejected by both the touch handler and the underlying action.

## Replacing an optical window at Tern

[051](../CHANGELOG.md#task-051) distinguishes three things the crew can
do at Tern. They can read the original optical map, run a calibrated copy
and make replacement optics. The archive has no plans for making the core.

**Recover and fit.** In the v48 V archive (`004b618c`), see
`verify.mjs` function `optics` and `stage2.log` lines 2–4. The radio probe
failed. Light worked, but the wrong calibration left the original map
intact with no copy after reload. Calibration 463 copied `0x54672310`.
The shop offered a 2 kg vane capped at phase 4 and a 6 kg vane reaching
phase 7. Both rejected excess load and excess heat separately. The
observatory circuit accepted both. After reload the same signal gave
phase 4 with the narrow vane and phase 5 with the full vane.

**Fail and restart.** The [Tern test](../tests/relic.mjs) on local
`44fb5a48` used actual ferry crossings for the following paths. See
`full.log` (`9a201f8d`) lines 2141–2143, game `81afaa9f`. Both paths
start with the year-one commissioning of a 6 kg vane and 4 kg of local
glass. The tender carries two additional windows.

| Branch | What the crew found | What survived a cold restart |
| --- | --- | --- |
| Release the tender after its first replacement in year three | Back in year five, the instrument was dark. Reloading showed the year-four reading and 4 kg of glass. | Action 470 cast and fitted one window and restarted the copy. The panel showed year five, phase 5, one window made and 2 kg left. Funds were unchanged. A second repair had no effect. |
| Release the tender immediately | The crew used 2 kg in year three and the last 2 kg in year five. | In year seven the last reading still dated to year six. With no glass, the panel offered no repair and a direct request left the save unchanged. |

**Reject incompatible parts.** The adapter rejected a 4 kg vane in
the rule check. The record validator also rejected a 3 kg vane. These
are negative controls below the menu, which offers only the two valid
masses. Both the original and the copy retained the optical word across
the repairs. The tender schedule remains separate from the open
[delivery route](../PLAN.md#task-024) requirement.

The review at `8a857fcc` matched the [controller](../src/relic.watt),
campaign validator, Tern test and save helper to `44fb5a48` byte for
byte. It reused those results without another flight.

## What Kestrel knew about Wisp

[003](../CHANGELOG.md#task-003) has two checks. For the private maps,
[the sight test](../tests/sight.mjs) reopened Moth at Haven and Lyre at
Kestrel independently. One year after release Haven showed both fixes,
while Kestrel still withheld Moth. An early request for joint focus had
no effect. Restoring the released record and waiting two years exposed
both fixes at Kestrel. See the local `44fb5a48` log `9a201f8d`, line 2145.

For the disputed beacon, the Lantern archive preserved both year-zero
accounts after reload at Wisp and Kestrel. The tug reported uninterrupted
light. The ice pilot reported darkness in shadow. The year-two near arc
measured 80 MW. The year-four far arc measured 8 MW. The light dimmed
without going out at the measured point. The original accounts stayed
attributed to their authors throughout.

The three paths shared the year-three Kestrel record after both desks
bought the near reading. Kestrel had the first issue by year four.
Each path returned with 12 CR before any fact check payment.

| Year-four evidence and disclosure | Year-five offer | Year-six offer |
| --- | ---: | ---: |
| Cross the same distance windows at Tern | None | None |
| Measure the far arc at Wisp and withhold the correction | 3 CR | 3 CR |
| Publish the correction from the same Wisp measurement | 3 CR in transit | None on receipt |

**Decision.** Require the pilot’s own Wisp observation and use the edition
held by the receiving desk. Accepting any passage through 4,900 m would
credit a pilot for visiting the wrong world. Closing the job when Wisp publishes
in year four would let Kestrel act on news that only arrives in year
six. Withholding the correction allowed one payment
in year six, taking 12 CR to 15 CR. A repeat left the save unchanged.

**Controls.** The first two year-six paths differed only at byte 4932
within the 512-byte Lantern record. Other flight data differed outside
it. Clearing only that observation date in a test copy and recomputing
the checksum also removed the offer. With the Wisp measurement fixed,
publication changed only bytes 4952 and 4960 before receipt, then 4968
as well, apart from the checksum. These are offsets in the 5,444-byte
v5 examples. The comparison varies where the pilot took the measurement
and whether the pilot disclosed it. It keeps both year-zero speakers fixed.

The local `8a857fcc` check reused Wisp saves and flew the Tern control
on game `eb858114`. See `compare.mjs` (`243ee5cb`) and `trace.jsonl`
(`b684c537`). All 12 cold openings preserved the packed records. Five
unavailable sales failed through both the panel and the direct command.
The [news desk](../src/bulletin.watt) and [Lantern regression](../tests/bulletin.mjs)
also remain covered by line 2144 of the earlier local log.

## Three reasons for a different offer

The three [001](../CHANGELOG.md#task-001) comparisons share a year-three
Kestrel save.
The pilot selected Tern with 281 or kept Wisp selected, scanned with
285 and boarded with 288. The ferry changed corridors. Each guided
3D approach took 4,109 ticks. The return ferry paid 2 CR for the log.
Waiting at Kestrel from year five to six was a separate choice.

* **Discovery.** Both flights crossed the same distance windows.
  Only Wisp supplied the 8 MW reading in year four. With the same
  licences and local edition, only that reading qualified for the
  3 CR fact check.
* **Disputed report.** With the reading fixed, withholding the correction
  kept the job available. Sending it also left the job open in year five.
  Only receipt at Kestrel in year six closed it. See [the two original
  accounts and the travel control](#what-kestrel-knew-about-wisp).
* **Shortage.** From the same Wisp stop with the correction withheld,
  the pilot ran Lumen Dock with worn or restored filters. Both ports
  showed the shift or delivery that the shared water balance required. The 3 CR offer at Kestrel
  stayed available in both cases.

| Lumen from 500 kg | Day five at Wisp and Kestrel | Day six at Kestrel | Balance after settlement |
| --- | --- | --- | --- |
| 90% recovery | 0 kg, tanker required | 300 kg delivered less 100 kg used | 12 to 14 CR |
| 95% recovery | 250 kg, ordinary shift | 250 kg less 50 kg used | 12 to 16 CR |

Both finished day six with 200 kg. The tanker cost 2 CR at settlement.
Before dispatch the paired saves differed only at byte 3404 and the
outer checksum. That byte selects the filters. The game derives water
from the operating history. One Lumen contract is shared across ports.

The local `031780ff` trace `270fdeff` on game `eb858114` records 15
saves, 13 cold loads and 18 refusals through both the menu and the
direct rule. The independent review (log `26145884`) checked all 60 nested
checksums. The [four-ore check](#four-ore-after-delivery) is separate from the
three causes above.

### Four ore after delivery

In the v48 Mill control, inspection at tick 12769 kept all 12 ore.
Sending four left eight. Stale input and repeat attempts before and
after reload kept the same receipt, `b776e6c1`. The first five cells
remained consumed. This case uses a campaign trigger. The three
offer comparisons above use the pilot’s own choices.

## Tern first, then Pell

For [004](../CHANGELOG.md#task-004) the observation panel offered two
predictions at Kestrel before each departure. The pilot signed one per
trip. The same instrument read two buoys on each survey flight.
The displayed time tolerance is ±2 seconds and the flux tolerance is ±1.

| World and year | Prediction | Echo | Flux at A and B | Credits before, at A, at B |
| --- | --- | --- | --- | --- |
| Tern, year 1 | Fixed, 42 s and flux 8 | 41 s | 8 and 8 | 2, 2, 62 |
| Pell, year 3 | Tidal, 35 s and flux 2 | 36 s | 2 and 2 | 64, 64, 64 |

Tern (system 2) is a basalt world. Pell (system 1) has an ocean under ice.
Their IDs select different transverse field strengths on the shared
approach model. The pilot pinned Tern, cleared the forecast and earned
2 CR for the flight log. The pin and the paid flag survived. In the
earlier V archive (`004b618c`), fresh careers also tried the opposite
forecast at each world. A rejected forecast earned the same single
60 CR grant for completing both readings. That archive also covers
Pell first and Tern second on one career.

**What changed the interpretation at Pell?** The hydrophone recorded a
chime on the year-three crossing of 1,800 m. Both paths reopened the
same arrival (`d0364001`), returned via Kestrel and flew through that
window again in year five.

* Without a reference, all 512 bytes of the Pell record stayed unchanged.
  The mineral explanation remained possible. Neither the low-tide
  challenge nor acceptance of the feed was available.
* After the two-flash reference, both models predicted the two tones
  heard at high tide. Reloading the pair still gave no access. Three
  flashes at low tide produced three tones where the mineral model
  predicted zero. The new offer survived reload. Only the pilot’s
  separate choice opened the feed.

At tick 16878 the two paths had identical flight and buoy records.
Only the radio stage and two dates differed before the final checksum
in the v5 saves. The [passive control](#reading-a-delayed-answer)
checks the same challenge against a mineral source.

The local `189e8ea1` comparison used game `eb858114` and the Kestrel
arrival `97d5fdce`. The trace `be7be38a` records 32 snapshots, 14 cold
opens and ten rejected commands. The independent review (log
`95c2c5a4`) confirmed all 128 nested checksums.
The earlier `44fb5a48` log `9a201f8d`, lines 2121–2123 and 2127,
covers forecast validation, contact and interrupted crossings.

## Replanning after a missed departure

[020](../CHANGELOG.md#task-020) covers the home orbit and its two moving
ports, Nacre and Vesper. The pilot compared two outbound routes to Vesper
from the same home berth. Times below are campaign ticks at 60 Hz.

| Route | Departure | Capture | Fuel for departure and capture |
| --- | ---: | ---: | ---: |
| Original powered flight, recorded match | 1,149,786 | 1,172,402 | 110 + 108 |
| Next powered flight, forecast | 1,274,061 | 1,296,677 | 110 + 108 |
| Coast after the miss, forecast | 1,154,632 | 1,179,588 | 71 + 67 |

At tick 1,073,407 the powered route would arrive 7,186 ticks earlier
than coast. At 1,149,786 the pilot passed the powered window with 1106.
The orbit advanced by one tick.
At 1,149,787 the restored display read `REPLOT OR GO BACK / NO BURN`.
The original burn and skip commands were unavailable. The coast route
now offered arrival 117,089 ticks earlier than the next powered route.

At that same tick, 1107 changed the intercept while preserving ship
position and velocity. Only the plan stage, departure tick, stored
starting fuel and checksum changed in the save. The planner still
showed Vesper’s survey tick 433,937. Nacre’s record stayed at 804,134.
Booking the new powered route, reloading and cancelling it restored
the entire planning save.

Choosing coast from the same save and waiting for the new window
allowed one burn. The tank fell from 10,000 to 9,929. Another 1105
was ineffective both immediately and after reload. This check stopped
at ignition. The 67 for capture remained unpaid. The separate reserve
for coming home was 138.

### Sources for the comparison

* On `44fb5a48`, [orbits](../tests/orbits.mjs) flew both routes to
  each staffed port and home. Skipping Nacre’s window matched one
  ordinary tick on a Vesper wait after both plans were cancelled.
  [The crane visits](../tests/orbit-crane.mjs) supplied the plan for
  the second visit and the actual Vesper match above. See `full.log` (`9a201f8d`)
  lines 2844–2851, 2865 and 2892–2897.
* The local `07ddbd10` check used game `eb858114` and the unedited
  `crane-plan-take-0-2.sav` (`3c0e3b7b`). Trace `2e9c3fe8` records
  16 snapshots, seven cold loads and ten refused inputs. Relative
  orbital phase independently predicted all three departure ticks.
  The separate review (`d036be6c`) checked 76 nested checksums in
  these snapshots and the three original fixtures. The pilot lost access
  to the first departure. Each route kept its fuel cost.
* The [Drift check](../tests/drift.mjs) covers a separate Wisp mail
  route. In v48 R, Osprey moved between the two missed windows at
  passage ticks 1,020 and 2,100. An instrumented copy exposed the model
  coordinates. After a cold return the game marked the year-zero chart
  expired in year three. Sending left save `c32ccad5` unchanged.
  The later `44fb5a48` log at line 2150 also checked the 347 and 136 m/s packet
  burns. These results cover the existing routes only.

## Contact and optical calibration

[010](../CHANGELOG.md#task-010) compares the response at Pell with
the silent optical device at Tern. The cross-mission check uses the
dust optics from Lume’s library. The Tern controller stays at Tern.

**A reference and a reply.** On the [journey from Tern to Pell](#tern-first-then-pell)
the 512-byte Tern record was empty at tick 6,052. At arrival on tick 8,660 it held
the optical word `0x54672310` with no working copy. The same bytes
(`a3bcdd7e`) survived both Pell branches through tick 16,878. Without
the high-tide reference the pilot could not elicit a reply. With it,
the third mark at low tide contradicted the mineral prediction and
offered access to the private feed. Opening it required a separate
choice. The independent review (`cacce96d`) read nine saved records
from trace `be7be38a`.

**Incompatible input.** In the reverse order, v48 V (`004b618c`) preserved the
Pell reference through three refused offers (363–365). At Tern,
radio input 460 failed. After optical input 461, a bad alignment
with 462 left the copy blank through a cold restore (`b6960f03`).
Only 463 copied the verified word (`585c6383`). The
[adapter checks](../tests/relic.mjs) also reject an invalid port,
a code outside three bits and an unsupported vane mass.

**A second job for the same curve.** The [Lume library](../src/archive.watt)
describes the response to one lamp as 0.40. Local calibration gave 0.30.
That reading gave a gain of 0.60 and a prediction of 0.40 for two lamps
using `gain × x / (1 + x)` for inputs 0, 1 and 2. The second local reading
was 0.41 with a tolerance of 0.02. A straight-line prediction of 0.60
could remain on record. Installation checked the two actual readings.

The [archive checks](../tests/archive.mjs) refused installation with
only the first reading. In separate direct tests the record validator
rejected an altered one-lamp reading of 0.40 and an altered two-lamp
reading of 0.42. The latter fit the tolerance but differed from the
actual measurement.

Fitting the calibrated sensor cost 1 CR. During flight the sensor
derived the gain from the saved one-lamp reading and used the same
curve to convert optical depth to signal. Controlled lane samples
yielded 0.40 and 0.30. Each survey paid 3 CR once.

On the [freight flight](../tests/veil.mjs), the pilot restored the
armed sensor, chose 53 and 84, and recorded a dust sample in flight.
The [moving midpoint check](../tests/watch.mjs) recorded its first
sample within 100 m of the midpoint and kept its tick through reload
and docking. See `44fb5a48`, `full.log` (`9a201f8d`), lines 2122–2123,
2130, 2141, 2152 and 2166. These are separate runs of the existing
instruments.

## Running the Rill press between jobs

[097](../CHANGELOG.md#task-097) counts a career by the work a pilot can
sustain. The Free Traders desk has two roles, courier and surveyor.
Running the filter press is a third activity with its own inputs,
production limits and a buyer at Haven. The pilot can leave the desk, work the
press and return with the same obligations.

**One ship and two accounts.** In [the connected flight](../tests/veil.mjs)
both founders armed the Rill sampler at Kestrel, signed for the Seal
and switched to surveyor. The salt observation survived a cold return
at Haven. The pilot switched back to courier, claimed the Seal and
took the Key to Kestrel. Each job cost 20 CR and paid 60. The cooperative
balance went from 100 to 140 to 180 CR. The pilot then pressed a filter,
paid 30 CR for the survey and carried the filter on the measurement flight.
At Haven the pilot fitted the filter and paid 80 CR for the rail phase sensor.
The remaining 70 CR survived trips to Tern and Pell and the return home.

**Independent production.** In the [market comparison](../tests/tides.mjs)
the pilot could send steel for 1 CR, but the depot stayed idle. A vent
sample revealed salt. Each filter used 6,250 g of reeds and 15 kWh.
Two shifts exhausted the annual 30 kWh. The next year allowed a third
cut while protecting the last 6,250 g. All seven retained production
saves have an unused dispatch book.

| Third filter | Ship funds | Evidence |
| --- | ---: | --- |
| Before the third cut at Kestrel | 17 CR | Two paid shifts, three completed freight runs |
| Arrival at Haven in year 1 | 20 CR | A fourth freight run paid 3 CR. The filter was still aboard. |
| Keep the filter through years 2 and 3 | 20 CR | The daily oxygen bid exceeded budget. Neither year allowed a sale. |
| Fit it in year 1 or wait until year 4 | 23 CR | Either choice paid 3 CR once. The dated receipts were alternatives. |

[Ship funds](../src/frontier.watt) include the
[ordinary freight proceeds](../src/journal.watt) and the
[filter payment](../src/tides.watt). The [cooperative book](../src/passage.watt)
covers dispatches and rail expenses. Both activities use the same
ship, itinerary, clock and [save](../src/manifest.watt).

**Open obligations.** In a separate round trip, the signed Seal and a
borrowed box of steel survived Kestrel, Haven and Kestrel again at ticks
12,769, 16,878 and 20,987. Starting from the last save, returning the
steel changed only byte 6984 before the checksum. Delegating the Seal
instead changed only byte 6464. The [return Key check](../tests/system-courier.mjs)
also rejected an in-flight claim, a claim at Haven and a surveyor’s claim
at the Mill after capture. Switching to courier at the Mill allowed one
payment from 120 to 180 CR. A cold retry left the save unchanged.

**Evidence.** At `b1931ba3` the local review reused the `44fb5a48`
gate (`9a201f8d`, lines 2131, 2156, 2161 and 2418–2419) and two separate
save series on `eb858114`. The [dispatch test](../tests/passage.mjs)
also exercised the option to leave the sensor unfitted. The evidence
archive `bf255f48` includes the 20 desk and seven production saves.
Independent review (`93c5e2cc`) checked 108 nested checksums.
[Voluntary continuation](../PLAN.md#task-s03) remains a separate study.

## Drift and Rill in opposite orders

[083](../CHANGELOG.md#task-083) compares a broken radio on the Drift
probe with air system damage at Rill’s midway dock. The relay fault
depends on the first Lark exposure. Salt damage at Rill is fixed.
Local observations, supplies, the oxygen budget and delivered parts
determine which actions are available and whether trade resumes.

**Before discovery.** The [relay](../src/relay.watt) accepts five of
twelve site, cause and repair combinations. The pilot triggered Lark
at tick 10,814 and received the reading at 10,934. Dividing 10,814 by
five leaves a remainder of four. That selects the fifth valid code, 8.
The year-zero commission held that code before either diagnosis.
The pilot armed the vent sampler in year one. Both routes restored the same save
(`3afdd780`) and flew from Kestrel to Haven and back.

| When the pilot waited one year | First observation | Second observation |
| --- | --- | --- |
| At Kestrel before departure | Radio loop open, year 2, tick 18,678 | Salt, year 2, tick 18,779 |
| At Haven before the return | Salt, year 1, tick 18,779 | Radio loop open, year 2, tick 22,788 |

**Separate remedies.** After the return at tick 25,096, sending a cell
to Drift failed without charge on both routes. Rewiring cost 1 CR once.
At [Rill](../src/tides.watt) the press refused work before the sample
and again when the year-two field was out of range. The oxygen bid was
1,040 CR per day against a 900 CR budget. In year four the bid fell
to 760 CR. The dock still reported damage.

Kestrel refused the handover. On arrival at Haven at tick 29,205,
ordinary freight had raised ship funds from 7 to 10 CR. Supplying
steel paid 1 CR and left trade closed. Fitting the filter instead
paid 3 CR and reopened trade on both routes. A second handover
or radio repair left the restored save unchanged.

**What differed.** At the year-two return, before loading in year four,
with the filter aboard, at Haven and after fitting, each pair differed
only at byte 6980 and the outer checksum. The sample stores year plus
one, so its values were 3 and 2. This comparison uses two different
incident families with one fixed salt diagnosis.

**Evidence.** The `44fb5a48` gate (`9a201f8d`, lines 2146–2149 and 2161)
covers [both founders](../tests/relay.mjs), the paid repair versus
the school tender in year five, and the [production limits](../tests/tides.mjs).
The new local comparison at `b1931ba3` used `eb858114` and the unedited
berth `97d5fdce`. One Node 24.24.0 run took 2.785 s. Trace `b3c91557`
records 16 cold entries including the starting berth, 25 panels and
23 rejected actions (two visible cell orders and 21 direct requests).
Independent review (`55417a1a`) checked the v5 commission save,
20 v6 saves and 84 nested checksums. The evidence archive is `6da0ca11`.

## Two receivers and a lost reply

[AUD04](../CHANGELOG.md#task-aud04) passed locally on `7243c16e`, game
`c7326745`, package `547590cac6ceae33`. Run
`node tests/receiver-calibration.mjs` to fly both pilots to Echo. The
two saves at tick 8660 differed only in founder and checksum. The
spectrometer and phase display peaked at 1461 MHz. At each frequency
from 1459 to 1463, Mara and Iris got the same lock decision. Only
1460–1462 allowed confirmation. Tuning alone made no record or sound.
The game issued cue 2 once on success and click 1 on a miss. The host
controls playback. Mute with motion off kept the same shapes, controls
and saves across all five frequencies.

The [calibration check](../tests/receiver-calibration.mjs) compares the
meter in grayscale and the phase traces column by column. On the earlier
`81afaa9f` control it caught a wrong frequency and a half-phase error
that the campaign replay missed. A separate cold check on `eb858114`
measured contrast ratios of 6.81 for the dial cap, 11.04 for the peak,
14.05 for the meter body and at least 11.53 for the phase trace. It
measured scheduled audio starts with a stand-in for the output device.

Reuse the saved Mayday request and the delivered and interrupted
responses from the [fault control](../tests/receiver-fault.mjs). Only
the test copy interrupted the incoming response. Serve the local package
and run `node tests/receiver-report-browser.mjs`. In offline
Chrome 159 at tick 5241, a saved loss of contact produced CONTACT LOST
in both the rendered report and accessibility tree. Neither report exposed inbound words.
The browser started no reply tones or recorded clips. Three delivered cases kept the same
receipt through mute with reduced motion, a hidden canvas and a failed
first tone. The hidden-canvas case scheduled 988, 784 and 988 Hz. The
failure case only attempted the first start. Return to Flight preserved
each save without replaying the reply or granting service.

Independent reviews `02d7d0c8` and `e29c59ae` cover the earlier contrast
measurements and the combined controls respectively. This checks the
information available to the player. [Listening and recognition](../PLAN.md#task-aud01)
remain separate.

## The Cutter in the opening view

[VIEW05](../CHANGELOG.md#task-view05) passed locally on `2401cfeb`,
package `ac8a428e9866c742`. The v53 crop retained the pointed hull.
The [new artwork](artwork.md) projects the installed, unarmed teal
KV-17 from the same model as Ship Design. Independent review matched
all 96 geometry and light records and the projected mask of 19,675
hull pixels. The blunt bow, twelve deck ribs and cyan trim distinguish
the model. The two blue exhausts alone could not establish its identity.

Run `node tests/assets.mjs` with the package's sound inputs. Serve the
local package and run `node tests/title-crop-browser.mjs` and
`node tests/sharing.mjs`. The capture copy saved the existing transparent
text reference for each comparison. All original assertions remained.

| Chrome 159 viewport | New Flight minimum contrast | Continue minimum contrast |
| --- | ---: | ---: |
| 320 × 568 | 8.98 | 8.98 |
| 568 × 320 | 8.85 | 8.98 |
| 390 × 844 | 8.92 | 8.92 |
| 844 × 390 | 8.85 | 8.85 |

Each offline view kept the sunlit planetary limb, wordmark, both drives,
bow and © 2026 Sendanor footer visible. All 952 sampled ship points per
view cleared the text. The 568 × 320 background changed some antialiased
footer edges by up to four levels out of 255. Solid copyright ink was
unchanged. The desktop capture also retained the menu and credits.

The script-free check verified the canonical URL, structured data,
crawler files, license and both social images. The game bytes and
sharing images match `7243c16e`. Capture archive `0f03c003` and
independent review `b9ccd8a8` cover desktop and emulated phone layouts.
No physical device or public deployment was tested.

## One recording and four schedules

[EP04](../CHANGELOG.md#task-ep04) passed locally on `2401cfeb`, game
`c7326745`. Mara chose Decide Later at tick 1771. After 173 more flight
ticks she reopened the log, scanned and kept the recording private.
All five cells were still aboard. The mill consumed them after transfer
and paid 12 CR. Mara had 2 CR free and 10 held for passage.
After a cold start, previewing Echo and cancelling left the tick 4551
save unchanged (`30d3f2a5`).

Mara booked [Osprey mail](../src/drift.watt) in year zero and reserved
the [Long Baseline](../tests/watch.mjs) recorder. On a paid flight to
Haven, the recorder sent ten pulses to both labs at tick 6491 after
240 ticks of listening. The previous tick had sent nothing. The 3 CR
freight payment came once at tick 8660. All four alternatives started
back at Kestrel in year zero, tick 12769, from the same save (`e5c865af`).

| Choice at Kestrel | Wisp mail | [Water dispatch](../src/convoy.watt) |
| --- | --- | --- |
| Leave immediately | Delivered in year 1 | Back in year 2 to dispatch 20 units of water |
| Wait one year before leaving | Delivered in year 2 | Refused at Wisp during the window. Back in year 3, next window in year 10 |
| Dispatch first in year 2 | Chart expired on arrival in year 3 | Paid 1 CR once before leaving |
| Wait for the first lab reply in year 6 | Chart expired, rebooking optional | Year 2 missed, next window in year 10 |

On both successful mail trips the game refused Send at tick 719
of the Wisp flight. Sending at 720 used 347 of the allowed 540 m/s.
The 5 CR payment came at 1440. Each water dispatch cost 1 CR. Neither
produced an immediate signed receipt. Both repeat attempts failed.

In year six, the lab reply unlocked clock A. B was still unavailable.
Fitting A earned nothing. The journal still matched the private
recording to Echo and offered freight as well.
Mara chose Echo. Testing the clock in flight paid 5 CR at tick 14712.
At Echo, she opened the receiver after a cold start, tuned to
1445 MHz and left without accepting the archive. Both tuning and departure
remained available. The final save matched the arrival at tick 16878
(`b1ee5e4f`), including the original freight receipt and unresolved lead.

**Evidence.** The [delivery controls](../tests/sim.mjs) include ignoring,
dismissing and sharing the signal. The earlier `44fb5a48` log `9a201f8d`
covers these alternatives and the separate mail and recorder checks
(lines 2027, 2150 and 2163–2165). The local comparison (`c3513878`)
used Node 24.24.0 and `node compare.mjs "$GAME_WASM" states` in a fresh
directory with the archived script and its helper. Trace `e5ac2165` records 124 panels,
95 visible selections and 13 refusals by both interface and command.
Independent review `22ed05cb` checked 32 saves and 21 cold returns.
The choices used the existing journal and booking screens. The comparison
table was assembled from those separate flights.

## When a job disappears

[013](../CHANGELOG.md#task-013) passed on review of the existing local
evidence. The earlier relay check showed one family of jobs. The
additional records show independent work at Rill and Wisp, with separate
conditions for offering, paying and withdrawing it.

**Vell’s letters.** Both founders completed the [Echo mystery](../tests/campaign.mjs).
In the paired [relay](../tests/relay.mjs) comparison, Lark had no exposure
at tick 10610. Both pilots recorded one at 10611 and received the result
at 10731. Mara kept the original chart private. Iris shared hers. The
new agreement covered annual tide letters only. Repairing the dish
when needed used two spares. Funding the link cost 1 CR.

Moving the one-year wait from Kestrel to Haven put the freight crossing
before the outage. Each pilot still reached Haven in year two with the
same payment. Only the flyby year at byte 1544 and the outer checksum
differed within each pair. Without a reading, neither repair appeared.
A delayed press from the observed save could neither create evidence
nor spend credits after loading the other save. A control that showed a
fictitious year-zero reading failed the panel check for both founders.

In the separate [school tender check](round-checks.md#013), waiting from
year four to five removed both repair choices even after a cold return.
The previous touch, action ID and direct command left the save intact.
Both pilots returned to Kestrel, took another shipment to Haven and
earned 3 CR once after reloading in flight.

**Rill’s filter order.** The [Drift and Rill comparison](#drift-and-rill-in-opposite-orders)
kept the radio and air repairs independent. Both instruments sampled
near the same route midpoint. Rewiring Drift did nothing for Rill.
Kestrel required a salt sample, an open field and an empty box to press
a filter. Each cut used 6,250 g of reeds and 15 kWh. The permit
protected the last 6,250 g, and the press had power for two cuts a
year. Steel earned 1 CR without reopening trade. The first filter
earned 3 CR and reopened it.

At [Haven’s market](../tests/tides.mjs), the pilot could sell the
third filter in year one or keep it aboard until year four. The oxygen
bid rose from 760 to 1,040 CR against a 900 CR budget in years two
and three. Action 814 disappeared on both cold visits. Rejected orders
left the filter and 20 CR intact. When the bid fell to 760 CR the sale
was available again. In either branch, selling raised the balance
from 20 to 23 CR once.

**A buyer in another system.** The [Lantern](../src/bulletin.watt)
issued a separate offer for the pilot’s 80 MW observation. Wisp
(system 3, port 2) paid 2 CR in year two, raising the balance to 4.
Kestrel (system 0, port 2) still offered its own licence in year three.
Accepting raised the balance from 6 to 10 CR. Waiting instead for
the first issue to reach Kestrel in year four removed action 490.
The pilot kept 6 CR.
[A later fact check](#what-kestrel-knew-about-wisp) required a separate
far-side reading and also closed on local receipt of the correction.

**Evidence.** The `44fb5a48` log `9a201f8d` covers the campaign, Lantern,
relay and Rill (lines 2096, 2144, 2146–2149 and 2161). The additional
records used game `eb858114`. Read the paired relay panels in `d4b072fb`,
the two repairs in `6da0ca11`, the four market visits in `2c0ef10f`
and the courier files under `previous/` in `36e6a43f`. Independent
review `1bc69f59` checked 40 saves across the latter three comparisons.
The separate test changes remain outside this documentation update.
[Trade geography](../PLAN.md#task-069) and [information pricing](../PLAN.md#task-031)
remain open.

## Returning to the paid Coast lab

[007](../PLAN.md#task-007) remains open. On the local `5f11c0dd` sources,
Chrome loaded the existing `44fb5a48` yard save `b454cc4f`. All five pieces
were paid for and built. The rover stopped at the crystal. Sample put
the core aboard and Crew Run drove it back. The lab paid 3 CR once,
raising the displayed balance from 13 to 16. The pilot lifted off,
ended the sortie and exported the career. The paused slot, download
and first import in a fresh browser context matched byte for byte
(`2599b440`).

After a cold start, the pilot chose Coast / Auto from the cockpit via
Frontier and Survey Sites. Contact changed from 0 to 1 as the flight
clock advanced from 3367 to 3368. The original visit recorded 3369.
The 24 target bytes matched. Measured from XYZ, the return missed
the beacon by 0.437436 mm and landed 0.077036 mm from the original
contact. Across both 512-byte site records only Coast byte 362 changed,
from untouched to carried to analysed. Drive Rover and a cold Continue
showed the same 3 CR receipt, rover position and balance.

**Limits.** Both driver segments exited 1 on comparisons between a running
game and a stopped save. After the first stop the test resumed from
the checkpoint one tick after import. On return the paused and cold
slots matched (`c4364ccb`). After Continue the next [rover autosave](../src/trail.watt)
recorded 32 more ticks. Only the rover and weather counters and the
outer checksum differed. The comparison covers one existing Coast
yard in Chrome touch emulation. Other sites and refusals remain separate.

**Evidence.** Package `80e606eff5861cbb` reused Wasm `67ec5ffc` from
`16c2edf8`. Archive `92cee23c` contains both traces (`83c73507` and
`9ed7acba`), the drivers, frames and a file reader. The reader checked
128 checksums across 32 saved copies with 19 distinct contents.
Independent reads `18a391e2` and `46f77c29` checked the initial stop,
the transfer, the final contact interval and the resumed rover.

## Surface, flight and input checks on 31 December

Five corrections from `4349e898` reached `e448362f`. The final test
change in `eb9ac7b4` touched only `tests/collision.mjs`. Both revisions
use game `3ed7925a` and the same 13 active distribution files.
The comparison game was `67ec5ffc`. These checks leave the full PLAN
requirements open.

### Returning from the rover map

For [007](../PLAN.md#task-007) and [FIELD05](../PLAN.md#task-field05),
opening the map with 974 already stopped the rover. The import reader
could accept a moving map. A copied, resealed save with 0.8 m/s in
the speed field let Back move the rover on the next neutral tick.
The old reverse attempt stopped at the hull. It provides no evidence
of reverse movement.

The corrected reader requires zero speed on the open map. It accepts
both signs of zero and preserves actual driving speed off the map.
Two live drives reached 0.8 and −1.4 m/s. Copies that put these speeds
back on the map failed on an empty slot and over an active route.
The saved route survived. The [landing test](../tests/landing.mjs)
also checks resealed positive and negative speeds. This comparison
covers the return from the map, independently of the earlier sample
payments and radius checks.

A second [007 control](../tests/pad-rover.mjs) used the final game and
the paid, unfinished B site from `camp-unfinished.sav` (`5ec80225`).
After 119 updates SURVEY B showed 0 of 2 and no Drive Rover action.
One update later PAD B showed 1 of 2. Selecting 970 and reloading
gave the deployed rover (`35f9c897`).

A separate import check copied only that stage and the 32 rover
bytes into each of the two parked frames and resealed both checksums.
The reconstructed later file matched the real deployment and loaded
on a fresh instance and over A. The earlier hybrid (`2e25706d`) failed
both imports. The active A save (`df522844`) and both 512-byte site
records stayed byte-identical. This tests a crafted contradiction.
The broader world, return and access conditions remain open.

### Passage bearing and rescue

- [FL02](../PLAN.md#task-fl02) and [FL05a](../PLAN.md#task-fl05a).
  In the synthetic [Pell control](../tests/pell-controls.mjs), Ibis
  first exists on the next passage. Reading its current speed returned
  zero. Match displayed AHEAD one tick before rollover. It now uses
  the closing velocity on the predicted contact segment. The pilot
  travels at +15 m/s and Ibis at +75 m/s. The cue reads AFT at ticks
  8939 and 8940. The impact gives +90 m/s at 8941. The miss control
  remains at +15 m/s. Nine 176-byte flight records matched before and
  after. This trajectory was set up for the test.
- [AT04b](../PLAN.md#task-at04b). An accepted Jade tow completed at
  tick 67. The receipt showed a new tow estimate as the pilot flew
  away. It rose from zero to one second at 68 and two at 1968.
  [Mayday](../tests/mayday.mjs) now keeps the estimate on the offer
  and active tow. Four completed views lost the estimate, including
  a cold restore. Six saved states matched, with only one tow.
- [AT04a](../PLAN.md#task-at04a). The first native and fixture runs
  both failed at the old line 481 in [collision](../tests/collision.mjs).
  The assertion assumed Mist would pursue a pilot at 650 m/s before a
  rebound. Mist checks the current drift at reply. At 550 m/s the
  pursuit starts and survives the rebound. At 650 m/s the live link
  returns NO INTERCEPT AT REPLY. The refusal survives impact and
  reload. A new request at −162.5 m/s reaches contact on pursuit
  tick 440, still separated at 439. Fuel, damage and money remain
  unchanged at rendezvous. Finch repairs only after separate consent,
  with the one-credit payment at service tick 180.

### Dates and deliberate choices

- [028](../PLAN.md#task-028). Three v6 careers, covering both founders,
  imported with isolation in the grant year. Three copies moving
  isolation one year before permission used to pass. The [reader
  checks](../tests/veil.mjs) now reject all three and three cases beyond
  the seal without replacing the active career. These are inconsistent
  files created for validation.
- [M01](../PLAN.md#task-m01). A held, suppressed tap used to update
  the time and keep the first position. On Release Permit and the
  Contracts list, the third press could confirm the replacement
  action just one CSS pixel from the most recent lift. Measure from
  that lift while the same warning or choice still owns the press.
  In Chrome, four unintended confirmations fell to zero. Five
  deliberate choices still worked, including the 16 px boundary
  and a later tap at the same warning. The paired checks compared
  152 saves and 608 checksums. Run [radio choices](../tests/radio-choice-browser.mjs)
  and [yard focus](../tests/yard-focus-browser.mjs) with `--opening`
  on the latter. The phone layouts use touch emulation.

### Separate polar check

[MAP02](../PLAN.md#task-map02) used intermediate game `31f9fadd`.
The home and Wisp north pins had the same 24 coordinate bytes.
Water blocked guided descent at home. Ice allowed it on Wisp.
Changing either world tag failed import over the other career.
The one guided Wisp flight touched down at flight tick 11498,
1.031897 m/s and 65.095 mm from the target. Boarding after a cold
rover restore reproduced the parked save `904c37eb`.

Two driver assertions failed. Opening the chart had already promoted
the v3 starting file to v4. The second assertion borrowed a 20 mm
distance limit from nonpolar examples. The solver uses a 16 m range.
The final comparison resumed from the retained landing. There is no
last-step replay for that flight and no combined-build polar result.
