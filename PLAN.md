# Sunwake Quest · Full game roadmap

The [public game](https://sunwake.quest/) meets the playable
release goal G01 at `a981c78e7ee86830`. All 100 design rounds and 136
Perihelion recipes have been reviewed. The [verification ledger](docs/verification.md)
covers the 98 numbered gameplay and design checks. Rounds 081 and 095
depend on [external studies](docs/studies.md) and stay open. This count
describes the checklist, not a percentage of game quality.

A pilot can make a living, follow uncertain evidence, build and use
technology, work with independent crews and return to a changed world.
Each system must give the pilot a reason to fly. Running an institution
remains a choice.

This is one checklist. Each line gives its definition of done. Check it only when
the behavior works and the stated evidence exists. Keep test commands, build IDs
and remaining gaps in [AGENTS.md](AGENTS.md). The first public flight is the
reference build `285d02b21a068b9d` at revision `f915ca1`. Recheck affected items
after changes. **Study** items measure claims separately from shipping playable
builds. A completed campaign does not complete the game. Count a feature only
when its consequences survive saving, leaving and returning.

The Code Cookbook index is `perihelion-development-sequence`, with scope from
`perihelion-design-baseline-and-readiness` and `perihelion-release-scope-baseline`.
A through D refer to `perihelion-development-a-browser-engine`,
`perihelion-development-b-first-flight`, `perihelion-development-c-adventure`
and `perihelion-development-d-expansions`. The creator chose full 3D flight, a
complete adventure and ongoing public releases. Release `aef2c045a59bde68`
covers the first adventure. The creator requested the full design after that
release. Include the D experiments in development while keeping participation
optional in play. Preserve earlier proposals where the closing review left
competing alternatives open. See [README.md](README.md) for reproduction steps.

- [x] **A01 · Browser build.** The native WATT CLI and WATTLE produce identical game Wasm. Chrome runs it without native installation, an account or external inference. A deliberately wrong braking expectation fails and the correct one passes.
- [x] **A02 · Clean checkout.** Pin the exact compiler source and commands. Rebuild the shipped module from a clean checkout and compare its digest with the public build. Record OS, browser and Node versions.
- [x] **A03 · Input and rendering.** Keyboard and pointer reach the WATT interface. A burn changes velocity and canopy pixels versus coasting. Rendering the 640 × 360 frame leaves simulation bytes unchanged.
- [x] **A04 · Dynamics.** A turn while coasting leaves velocity unchanged. From 100 m/s, braking at 5 or 2.5 m/s² stops in 20 or 40 seconds over 1,000 or 2,000 m respectively. Zero fuel prevents acceleration.
- [x] **A05 · Determinism.** Verify seed, six versions and ordered commands against [orbit-transfer-01](tests/fixtures/orbit-transfer-01.json). Save and reload at tick 30,000, warp to 2× at 60,000 and return to 1× at 90,000. At 120,000 Chrome and Node match both expected hashes, including pre-save events. Both use V8.
- [x] **B01 · First flight.** Fly from Haven to Kestrel. Show relative speed, target, braking margin and reserves. Allow manual thrust, coast, match, assisted docking and immediate override. Reject capture beyond 12 m, 2 m/s or 10° on any axis.
- [x] **B02 · Relight the furnace.** Ship, mill and consumed cell counts progress from (5,0,0) to (0,5,0) to (0,0,5). Retry from saves before, during and after processing. Production restarts once and settlement stays complete on return.
- [x] **B03 · Optional pulse.** Scan, postpone, dismiss, retain or share the initial signal. Beacon and relay both fit. All paths and the plain flight leave the same five cells consumed and production running.
- [x] **B04 · Eclipse.** Fly through totality and see the scene darken. Drag the moon in Observatory and return to the menu without altering flight progress. Verify the return sky turns with the ship.
- [x] **B05 · Offline delivery.** After caching, disconnect, reload, deliver and save in Chrome. A failed Wasm update leaves the last complete game usable offline. Export and reimport work. A truncated file leaves the good flight intact.
- [x] **B06 · Recovery across releases.** Import an original flight into a clean profile on the new version. Restore its cargo and history. Reject incompatible, corrupt and truncated files atomically. Expose cache readiness and storage failure. Pause on suspension and resume without advancing the missing time.
- [x] **B07 · Smooth controls.** A one-tick turn moves less than 1°, held turns ramp to 90°/s, release stops within 12 ticks and guidance settles without overshoot. A drag starts neutral, ignores 4 px of jitter and supports fine adjustments. Confirm the thrust and camera axes agree through a turn and a reload.
- [x] **B08 · Flight readability.** Fly a manual approach and an assisted one in Chrome. Cancel and recover off course, switch to coast and open navigation. Check labels, target markers and touch controls at desktop and landscape phone sizes. All essential cues survive muted audio and reduced motion.
- [x] **B09 · Distinct 3D journeys.** Capture outbound, return, relay and distant-system views. Each destination has a recognizable silhouette or sky. Verify parallax, shadow, near-plane clipping, depth and legible instruments through roll, eclipse and tunnel entry. Compare render costs with the first build.
- [x] **C01 · Choose a pilot.** A new player can start directly as human or nonhuman. Show equipment, knowledge and sensory differences. Both pilots can accept, fly, dock and restore production. Save and reload preserve the choice. See `perihelion-playable-species-and-origins`.
- [x] **C02 · Distinct senses.** Feed identical authorized observations to both instrument profiles. Show a meaningful difference in how each pilot reads the approach. Switching cues, adjusting volume or muting never exposes an unobserved contact. See `perihelion-audio-and-atmosphere`.
- [x] **C03 · Follow the signal.** Offer a route to the source with a destination, cost and abort path. A pilot who postponed contact can return. Someone who declines all contact can still finish as a courier. See `perihelion-signature-encounter`.
- [x] **C04 · The Silent Orbit.** A dated log establishes past relay activity. An exchange about a new observation supports current agency. Only a separate, authorized habitat observation confirms a living researcher. Check every earlier screen and report for spoilers.
- [x] **C05 · Repair or refuse.** Repair spends exactly two of three compatible spares. Reject insufficient stock and duplicate repair after reload. Keep delivery stock separate. Local contact and a return flight remain available without repair.
- [x] **C06 · Consent.** Offer private retention and explicit disclosure. Check permission for the specific report and recipient. Repair alone grants no permission. The chart is a voluntary gift. Require a working uplink, keep coordinates private and award no credits for sharing or declining.
- [x] **C07 · Launch a satellite.** Show owner, task, energy, communications, expiry and fallback before launch. Save in flight. On reload one deployed instrument owns one reservation. Show distinct observation and receipt times. Lost contact, exhaustion and expiry yield no invented data.
- [x] **C08 · Recover a WATT program.** Identify the recovered controller and its version, install it and configure a permitted observation. Compare with direct control using the same evidence. The program changes the actual observation schedule and works offline. See `perihelion-software-ecosystem`.
- [x] **C09 · Enforce limits.** Test an incompatible controller, unauthorized request, duplicate command and exhausted execution budget. Each leaves valid equipment, resources and pending work unchanged. Manual operation remains available.
- [x] **C10 · Persistent journal.** Record source, date and result for campaign milestones. Revisit a changed site. Keep the latest dated freight report and total completed trips. Leave unknown dates blank for older imports. Preserve the first restart and distinguish known causes from open questions. See `perihelion-return-journeys`.
- [x] **C11 · Repeatable work.** Offer at least three trips with different outcomes and a stopping point after each. Contract terms show cost and reward before acceptance. A retry or reload never duplicates cargo or income. Further work remains available to a pilot who skips research. See `perihelion-career-arcs`.
- [x] **D01 · Research access.** Let the pilot fund a lab or base improvement using actual earnings. Show what it changes on a subsequent flight. Check costs, persistence and repeat purchase. A pilot who ignores the facility retains an independent route to an ending.
- [x] **D02 · A distant route.** Preview the destination, time and price before committing to travel. Enforce access, charge once and give the trip positive duration. Restore a mid-trip save and reach the same destination. Leave a route home.
- [x] **D03 · A changed home.** Show a visible consequence of the expedition on return. Compare a save that took the journey with one that stayed home. Changing screens or closing the browser never advances world history.
- [x] **C12 · Endings.** Finish independently and through the investigation. Each ending acknowledges decisions actually taken and omits secrets the pilot never learned. Save, resume, keep flying or start over with explicit confirmation. No mandatory grind or countdown.
- [x] **C13 · Avoid dead ends.** Try an empty tank, a missed approach, an expired probe and a refused invitation. Prove both lab choices leave enough for a round trip even without extra freight. Reject unaffordable orders if future upgrades exceed the guaranteed income. Every case offers a way to continue or recover without erasing the campaign. See `perihelion-failure-and-recovery`.
- [x] **R01 · Campaign regression.** Run `npm test` and the browser suite in README. Exercise both origins, all three endings, a declined mystery, a mid-mission reload and an offline return in Chrome. Check a fresh installation and one upgraded from the first flight.
- [x] **R02 · Replay the full adventure.** Preserve the B fixture unchanged. Add versioned campaign traces with controller inputs, save boundaries and expected transactions. Verify each on browser and Node, then compare state and event history. Run WATTLE tests and record any native/guest difference.
- [x] **R03 · Performance per release.** After 10 s warmup, reset, coast 15 s and thrust 15 s. Record interval count, p95 and peak allocated Wasm memory. Measure the busiest new scene separately. Keep peak memory ≤32 MiB and report compressed initial assets against the 2 MiB target. Separate callback timing from presented frames.
- [x] **R04 · Test coverage.** Map each critical physics, save and economy rule to a positive and negative test. Report measured line coverage where tooling permits, target 95% for physics and economy, and identify any unmeasured paths. See `perihelion-verification-performance`.
- [x] **R05 · Release records.** Update controls, save compatibility and build instructions in README. Record measurements, WATT limitations and reusable lessons in AGENTS.md. Keep this checklist accurate and commit finished changes in small steps on `develop`.
- [x] **R06 · Public release, repeat for each playable version.** Build from the tested revision. Use the existing public ChatGPT Site and its dedicated source repository. Deploy only the static game in `dist/`. Confirm deployment success and public access, then open [Sunwake](https://sunwake.jheusala.chatgpt.site) in Chrome and start a flight. Record the build and verification result.
- [ ] **Study S01 · Reference hardware.** On a 4 GB Raspberry Pi 4 Model B running 64-bit Raspberry Pi OS and Chromium, run three 640 × 360 traces. Warm up 10 s, reset, then spend 30 s each departing, crossing rings, scanning with navigation and docking. Each run needs nearest-rank p95 ≤33.3 ms across all presented intervals and peak Wasm allocation ≤32 MiB including warmup. Report browser process memory separately. See `perihelion-browser-verification-gates`.
- [ ] **Study S02 · First flight.** Preserve the original trial without campaign additions. Randomize at least 20 novices per arm to plain or pulse delivery, identical instructions, 15 minutes. Score unaided completion with assists allowed and immediate explanation of the restart and its cause separately. Count all assigned, missing as zero. Aim for ≥75% on both plain measures. If either drops ≥15 percentage points with the pulse, simplify or remove it and retest. See `perihelion-core-loop-and-scope`.
- [ ] **Study S03 · Autonomy.** Repeat S02 with new participants for direct versus satellite observation, excluding beacon and crew. Apply the same decline rule. Separately observe three trips and record voluntary continuation, pilot control, repetition and what players believe changed.
- [ ] **Study S04 · Return visit.** Ask returning pilots what stopped the mill, which report they trusted and what the first delivery changed. Record the answer before the new report and after docking. Score whether they distinguish a later shortage from a reversal of the first restart. Retain the dated record in both conditions.
- [x] **D04 · Manufacturing.** Compare rented and owned research on the same survey. Reserve a team and workshop once, cancel safely, validate a prediction, build a compatible sensor and record the new observation and cost. See `perihelion-research-bases`.
- [x] **D05 · Geography.** Compare orbital, surface and buried sites. Extract 12 at site two of a 40/30/20/10 region. After reload, cache eviction and reversed survey order, expect 40/18/20/10 at the same sites.
- [x] **D06 · Acquisition.** Compare purchase, restoration and construction. Preserve staff choice and existing agreements. Two orders for eight against ten units leave two available and one rejection, even for an unloaded site.
- [x] **D07 · Route windows.** Test entry exactly at opening and rejection at closing. Dispatch 20 from a stock of 100 to a region with ten. A notice moves no cargo. After arrival verify 80 and 30 with none in transit, including a mid-route reload.
- [x] **D08 · Long absences.** Compare yearly steps, event jumps and save/reload. A service spending one unit per year from 30 plus 20 at year 20 stops once at year 50. Add 60 at year 40 and verify ten remain at year 100. Warn before voluntary time jumps.

## Full game goal and definition of done

Finish the 100-round design as a coherent WATT flight game. The active goal
stays open until every gameplay check below works in the playable build and
has evidence. Record the outcome of each comparison. A proposed alternative
can be resolved by a documented comparison and a reasoned decision to retain,
merge or reject it. A missing feature alone never counts as a decision.
Separate hardware and human studies remain open until actually run. No
percentage based on completed design discussions measures game completion.

The following numbers trace design rounds in order. They do not prescribe
implementation order. Each identifier after a check names a Code Cookbook
recipe. Numerical examples describe separate fixtures. The Free Traders account
uses the 100-credit example and cannot spend the pilot’s travel reserve. Preserve unresolved alternatives. Recheck earlier passes when a
system changes. D04–D08 and the numbered checks can exercise the same system.

- [x] **V01 · Modern presentation.** Compare first launch, cruise, approach and totality on desktop and a landscape phone. Resolve text cleanly at display resolution, give the giant a sunlit atmospheric limb and the station moving highlights, preserve depth when turning. Check muted and reduced motion modes. Measure the actual browser display cost.
- [x] **V02 · Still camera.** Pause at a berth and in flight. Pan, roll and recenter without moving the ship or advancing a clock. Export a clean 1280 × 472 PNG from Chrome and compare the resumed cockpit with the original. Check the classic path and high-resolution hull silhouettes. See tests/photo.mjs and tests/far-browser.mjs.
- [x] **V03 · No keyboard required.** In Chrome touch emulation at 320 × 568 and 390 × 844 plus both rotations, check 44 px flight targets, hold thrust while steering and release on rotation. Complete a signal scan, five-cell delivery, Frontier dispatch and offline reload on the public Site. Run [mobile.mjs](tests/mobile.mjs).
- [x] **V04 · Public identity.** Keep QUEST clear of the bright planet, verify © 2026 Sendanor and info@sendanor.fi on desktop and phone, share only https://sunwake.quest/ and inspect both preview PNGs, Open Graph, large card and VideoGame metadata without JavaScript. Match deployed builds on both domains with [sharing.mjs](tests/sharing.mjs) and [public.mjs](tests/public.mjs).
- [x] **V05 · Controller study.** Probe both public origins, exercise analog input and disconnect with [synthetic controls](tests/joystick-study.mjs), measure one view and document device acceptance tests. Use [Chrome virtual devices](tests/controllers-browser.mjs) to launch with a pad, remap a stick and verify two-handed Quest input, a single trigger selection and pause on loss. The following hardware milestones are proposals.
- [ ] **H01 · Standard pad.** Navigate, fly, scan, dock, save and resume with a physical standard controller. Unplug during a burn and verify safe pause and neutral reconnect. Follow [the input plan](docs/controllers.md).
- [ ] **H02 · Flight stick.** Calibrate axes, invert pitch, remap buttons, persist preferences and repeat H01 with separate stick hardware. Verify throttle and twist against replay before enabling continuous input.
- [ ] **H03 · VR screen.** Enter and exit a seated virtual screen on a real headset, complete the delivery with tracked controllers alone and recover after tracking loss. Test denial and unsupported devices using [the headset plan](docs/vr.md).
- [ ] **H04 · Stereo flight.** Verify independent head pose, correct parallax and unchanged simulation on replay. Record comfort and achieve 99% on-time frames during three two-minute headset trials covering launch, eclipse and approach.
- [x] **G01 · Whole game.** Exercise all playable systems in connected careers with both origins. Export, import offline and demonstrate that a later encounter and a return visit reflect actual prior choices. Audit every numbered check, record exclusions with rationale and preserve optional independent flight. Require clean native and guest builds, regression checks, public deployment and a verified public start before closing the goal.
- [x] **001** Fly a self-chosen 3D circuit between settlements. A local shortage, disputed report and discovery must each change a destination or cargo decision. `perihelion-game-design` `perihelion-universe-lore`
- [x] **002** Compare two viable ship upgrades, an inertial transfer and a costly shortcut. Let another courier take a job first and change the offer. `perihelion-gameplay-progression` `perihelion-demo-roadmap` `perihelion-flight-physics` `perihelion-speculative-travel` `perihelion-economy-agents`
- [x] **003** Compare conflicting dated accounts against a beacon reading. Test whether a station responds differently to disclosure and silence. Log the resulting design change and keep the rejected alternative. `perihelion-iterative-creative-process` `perihelion-knowledge-and-history`
- [x] **004** Predict two possible scan results before departure. Repeat the test under changed conditions and retain a competing explanation for a possible life sign. `perihelion-experimental-science` `perihelion-alien-ecologies`
- [x] **005** Supply a settlement by contract, leave it unattended and revisit. Compare its growth with a missed shipment and record the cost of adding direct management. `perihelion-settlements-and-civilization` `perihelion-core-loop-and-scope`
- [x] **006** Fly two loadouts through regions with different repair access. A familiar repairable unit must beat newer equipment on at least one route. `perihelion-spacecraft-technology` `perihelion-technology-diffusion`
- [x] **007** Choose a landing site from orbit, move a rover to a sample and return it to the ship. Revisiting the same coordinates must show the earlier work. `perihelion-local-expeditions` `perihelion-planetary-terrain-and-base-sites`
- [x] **008** Compare a crew assignment with an autonomous probe. Install a recovered program, test its limits and measure its effect on mission results. `perihelion-personnel-and-expeditions` `perihelion-software-ecosystem` `perihelion-autonomous-space-systems`
- [x] **009** Compare continued command and voluntary succession after 20 world years. Preserve the facility, its maintenance history and any surviving obligations. `perihelion-time-and-generations` `perihelion-long-term-infrastructure`
- [x] **010** Distinguish a dormant artifact from a responding source. A bounded adapter must reproduce one alien device function and reject an incompatible input. `perihelion-first-contact` `perihelion-alien-computation`
- [x] **011** Choose species, culture and profession independently. Check three groups’ site access, crew consent and contracts after purchase or a disputed transfer. Let either pilot decline a charter. `perihelion-diplomacy-and-cultures` `perihelion-player-institutions` `perihelion-playable-species-and-origins` `perihelion-base-relations-and-conflict`
- [x] **012** Compare two culturally distinct hulls under the same thrust, thermal and habitat limits. Test an assisted encounter with a peaceful escape before considering detailed combat. `perihelion-ship-design-and-combat` `perihelion-species-ship-traditions`
- [x] **013** Run a fixed mystery from both origins. Generate the next mission from actual evidence and agreements, then invalidate an offer without inventing evidence or blocking freight. `perihelion-narrative-and-mysteries` `perihelion-mission-graph`
- [x] **014** Check interactive map and cockpit prompts by keyboard and touch, verify docking muted and test that the procedural score leaves simulation memory unchanged. See B08 and tests/music.mjs. `perihelion-interface-and-visual-language` `perihelion-audio-and-atmosphere`
- [x] **015** Compare a staffed base, a satellite and a ship using shared reservation, observation and event rules. Confirm that changing views never duplicates work. `perihelion-integrated-release-plan`
- [x] **016** Let a crew run, copy and configure an inherited controller they cannot rebuild. Test offline replay without any external generation or AI references in the fiction. `perihelion-contradictions-and-technological-inheritance` `perihelion-rare-ai-and-watt`
- [x] **017** Hypothesis. Generate a repeatable fictional law from a seed. Test orbital and lensing predictions against a rival model. Keep nested universes and hidden dimensions unresolved unless evidence distinguishes them. `perihelion-mathematical-cosmology` `perihelion-mathematical-world-design` `perihelion-hidden-dimensional-physics` `perihelion-parallel-realities` `perihelion-cross-disciplinary-discovery`
- [x] **018** Cross an anomalous region by hand and under guidance. Give both pilots legible cues to the same drift and allow a safe detour without solving a puzzle. `perihelion-experiential-physics`
- [x] **019** Track a moving rogue world against diffuse dust. Revisit at a new epoch, verify its predicted position and retain a quiet stretch without scripted encounters. `perihelion-interstellar-wilderness`
- [x] **020** Compare two dated routes to a moving port. Missing a window must change arrival cost or access. A stale map must keep its observation date. `perihelion-temporal-geography`
- [x] **021** Isolate two ports with shared customs. Reopen a route and compare one surviving practice and one changed practice against a continuously connected pair. `perihelion-cultural-divergence`
- [x] **022** Recover the meaning of an archived signal from independent fragments. Losing one copy must preserve uncertainty without erasing the artifact. `perihelion-cultural-memory`
- [x] **023** Compare a short absence with an extended expedition. Preview both clocks and return to a funded legacy whose state follows maintenance history. `perihelion-deep-time-and-legacy`
- [x] **024** Disconnect a machine outpost from supply. Count finite replacements and verify inherited control software survives a repair without creating materials. `perihelion-technological-ecology`
- [x] **025** Test a slow response against a passive phenomenon. A short silent observation must leave both explanations available to the pilot. `perihelion-unfamiliar-life`
- [x] **026** Send a repeated reference pattern. Recover a delayed reply on a later trip and test a second reference before attributing meaning. `perihelion-cross-timescale-communication`
- [x] **027** Compare Mara’s and Iris’s maps of the same approach. Combine complementary measurements and ensure muted or alternate cues never reveal a hidden contact. `perihelion-perceptual-worlds`
- [x] **028** Visit the same habitat as two pilots with different mobility needs. Show shared rooms, a blocked route and a compatible alternate path. `perihelion-alien-architecture`
- [x] **029** Damage a living berth. Compare regrowth with a conventional patch, account for material and light consumption and reopen access only after repair. `perihelion-living-architecture`
- [x] **030** Fit two otherwise incompatible technologies through a tested adapter. Reject either an overheated or underpowered installation and preserve the original modules. `perihelion-technological-symbiosis`
- [x] **031** Offer a discovery in two markets. Track finite local demand, paid access and later public release while keeping the original observation intact. `perihelion-knowledge-economy`
- [x] **032** Co-fund a navigation light with another operator. Record voluntary contributions, maintenance rights and what happens if one partner withdraws. `perihelion-collective-infrastructure`
- [x] **033** Interrupt a service and exhaust its reserves. Restore it by a different supply path. Leave the historical cause of isolation uncertain. `perihelion-resilience`
- [x] **034** Experiment. Compare a working time compensator and a damaged one. Show ship and world elapsed time before commitment. Keep backward travel and linked player timelines open. `perihelion-temporal-travel-and-player-realities`
- [x] **035** Advance a seeded system past a habitat limit. Compare evacuation with adaptation and preserve the last reliable report from the old settlement. `perihelion-cosmic-lifecycles`
- [x] **036** Design comparison. Replay two independent histories. For an optional exchange test, admit only dated incoming evidence after dispatch and reject circular causes. `perihelion-reality-coupling`
- [x] **037** Distinguish two candidate environments by a repeatable ratio. Test an artifact in both and show which compatibility prediction failed. `perihelion-reality-signatures`
- [x] **038** Budget a boundary crossing with a stabilization device. Compare a delayed probe with a fictional shortcut, charge for each and preserve an abort reserve. `perihelion-boundary-environments` `perihelion-quantum-probes`
- [x] **039** Send news by radio and courier. At three observation dates check which version each port could have received, including a failed delivery. `perihelion-information-geography`
- [x] **040** Issue a dated bulletin from an actual observation. Deliver a correction later, preserve both sources and withdraw the affected offer without rewriting history. `perihelion-living-world-journalism`
- [x] **041** Fly the first delivery with no pulse, a postponed pulse and a private scan. Each run consumes five cells once and leaves the furnace running. Measure novice outcomes separately in S02. `perihelion-first-fifteen-minutes`
- [x] **042** Check the stopping display at 100 m/s against 1,000 m and 2,000 m braking runs. Override guidance, coast through a turn and match the port velocity. See A04 and B07. `perihelion-flight-feel`
- [x] **043** Plot an intercept with a moving destination. Compare an early fuel-intensive burn and a later efficient one. Time acceleration must stop for a missed window. `perihelion-orbital-navigation`
- [x] **044** Take a quiet passage with and without an onboard task. Interrupt acceleration on a critical event, keep optional discoveries dismissible and compare elapsed ticks. `perihelion-expedition-rhythm`
- [x] **045** Refit a named ship, sell a component and restore the save. Verify hull identity, mass, prior voyages and the new component’s maintenance conditions. `perihelion-ship-identity`
- [x] **046** Offer a named specialist a multi-year trip. Keep separate aging clocks and allow departure or succession without forcing recruitment or losing the ship. `perihelion-crew-continuity`
- [x] **047** Resolve one observation with two specialists sharing a single instrument. Check that they cannot double-book it and provide a viable solo alternative. `perihelion-mixed-crews`
- [x] **048** Issue a spending cap and return condition to a crew. Delay a recall until its signal arrives. Report decisions and reject commitments beyond authority. `perihelion-delegated-authority`
- [x] **049** Launch a joint survey with an independent partner. Compare delivery, late withdrawal and refused terms. Account for each contribution and each party’s data rights. `perihelion-federated-expeditions`
- [x] **050** Reach the same capability through two independent research paths. Verify that neither team knows the other’s discovery before receiving evidence. `perihelion-parallel-invention`
- [x] **051** Recover a damaged controller, test compatibility, repair it and reproduce a component. Track the difference between operating and manufacturing the device. `perihelion-technological-archaeology`
- [x] **052** Revisit a layered ruin after excavation. Preserve the exposed evidence, mark lost context and compare a non-invasive survey against a destructive one. `perihelion-historical-landscapes`
- [x] **053** Compare an untreated ecosystem and local restoration from the same seed. Bound the changes by available resources and show a dated consequence on return. `perihelion-environmental-legacy` `perihelion-planetary-technology-constraints`
- [x] **054** In a vent ecosystem, reduce energy input from 100 to 40 kW. Verify that consumers receive 0.8 kW against 1.5 kW demand and draw down reserves. `perihelion-emergent-biospheres`
- [x] **055** Generate a submerged culture without open-air industry. Demonstrate biological or electrochemical fabrication while launch remains infeasible without another capability. `perihelion-alternative-technological-origins`
- [x] **056** Offer passage or equipment to an advanced planet-bound society. Test refusal, conditional consent and whether local technicians can maintain the transfer. `perihelion-asymmetric-contact`
- [x] **057** Ground a term with repeatable examples. Obtain consent for a specific use and recipient, then reject a similar request beyond the agreement. `perihelion-semantic-agreements`
- [x] **058** Trade for a berth where credits fail. Paying eight of 20 kg of alloy violates a 15 kg reserve. License a chart instead and reject an identical second sale. `perihelion-alien-value-systems`
- [x] **059** Test a loan with a payment executed in year 9, due in 10 and confirmed in 13. When the contract honors execution time, reconcile without double collection or a late fee. `perihelion-interstellar-credit`
- [x] **060** Model rescue arriving on day 8 against six days of endurance. A day-3 cache adds four days. Limit two 600-credit claims to the agreed 1,000-credit pool. `perihelion-rescue-networks`
- [x] **061** Recover a stranded vessel by tow or salvage. Carry the loss, outstanding agreements and a flight record through recovery and keep a viable next job. `perihelion-failure-and-recovery`
- [x] **062** With 100 fuel and a 25 reserve, compare a direct route and a detour. Show worst-case margins of −10 and +5. A favorable five-unit survey changes the direct margin to +6. `perihelion-navigation-uncertainty`
- [x] **063** Give pilots different last-known positions for one object. Recover its stable identity after a missed encounter and preserve both historical estimates. `perihelion-incomplete-cartography`
- [x] **064** Record two independent sightings before either report arrives. Let ports recognize different names until records meet. Preserve both discoverers afterward. `perihelion-discovery-attribution`
- [x] **065** Hypothesis. Fit decoding context, observations and culture into a 60 MB archive channel. Reject a 65 MB bundle and verify receipt of the selected subset only. `perihelion-cross-reality-archives`
- [x] **066** Hypothesis. Transfer a dimensionless relation between two fictional law profiles. Require a local observation before enabling a device in the new environment. `perihelion-cross-reality-theories`
- [x] **067** Measure two regions with zero central acceleration. Displace the ship, distinguish restoring from outward motion and choose a detour, a warning or another measurement. `perihelion-generative-physics`
- [x] **068** Compare opening, closing and depleted extraction sites. Respect local production capacity and a biological limit on harvesting after reload. `perihelion-place-bound-resources`
- [x] **069** Compare landed costs at two settlements as a route opens and closes. One trade hub must gain or lose viability through actual supply costs. `perihelion-economic-geography`
- [x] **070** Convert three dormant dock modules into research space for 60 materials in 15 days. Compare with 105 in 24 days for new construction and keep district history. `perihelion-urban-evolution`
- [x] **071** At 1,000 kg water use per day with 500 kg in reserve, verify ten days at 95% recovery and five at 90%. Account for power and species needs. `perihelion-habitat-metabolism`
- [x] **072** Meet the same migrating habitat twice. Compare ship time with the community’s clock and verify its residents, stores and agreements travel together. `perihelion-nomadic-civilizations`
- [x] **073** Reunite two settlements with common ancestry after isolation. Compare a voluntary alliance with a refused merger and preserve both sets of prior obligations. `perihelion-diaspora-and-reunion`
- [x] **074** Test an optional body adaptation in two environments. Charge the real cost and preserve identity, agency and access to a non-adapted route. `perihelion-adaptive-embodiment`
- [x] **075** Split two researchers from a shared archive. A day-1 report arrives on day 3. Preserve the receiver’s day-2 decision and allocate one 100-credit balance only once. `perihelion-synthetic-personhood`
- [x] **076** With nodes at 0, 2 and 5 light-years, record a local decision in year 1 before distant replies. Reconcile exclusive 40/35/25 spending limits without double charges. `perihelion-collective-intelligence`
- [x] **077** Send a request to two agents two light-days away. Test replies on day 4 plus one second and day 34. A day-10 timeout must imply neither consent nor refusal. `perihelion-cognitive-timescales`
- [x] **078** At a compute station with 30 kW supply and 5 kW baseline, reproduce 25 and 3.16 kW available at two radiator settings. Save and resume a job. `perihelion-computational-ecology`
- [x] **079** Reuse 30 kW of waste heat through a transfer capped at 25 kW and 80% efficiency. Supply 20 kW, then require 12 kW backup when the source falls to 10 kW. `perihelion-industrial-symbiosis`
- [x] **080** Give a dependent port a second supplier. Show changed bargaining terms while keeping ownership, service access and political authority separate. `perihelion-infrastructure-influence`
- [ ] **081** Study. Compare the plain and pulse flights in S02. Decide whether to retain, simplify or remove the pulse. Keep research, bases and diplomacy out of both trial paths. `perihelion-identity-and-pruning`
- [x] **082** Recheck C03–C06, then compare a funded relay follow-up with an unfunded one. A repair alone may neither disclose a location nor create a research service. `perihelion-signature-encounter`
- [x] **083** Generate 12 candidate combinations from three sites, two causes and two fixes. Reject incompatible repairs and receivers to leave five. Keep each realized cause fixed on reload. `perihelion-narrative-grammar`
- [x] **084** Compare 1,060 ±10 m and 1,015 ±10 m against 1,000 ±20 m. Flag only the first discrepancy. Allow one optional cue, a bookmark or dismissal. `perihelion-discovery-attention`
- [x] **085** Survey two waypoints. A reading of 2 ±1 rules out a prediction of 8 within that test only. Pay the funded 60-credit net upon valid completion even for a null result. `perihelion-negative-results`
- [x] **086** Use two pulse timings to choose a model, commit a 35-second prediction, then compare an independent 36 ±2 second observation. Allow continuation without calculation. `perihelion-intuitive-experiments`
- [x] **087** Validate an independent forecast, reserve one team and fabricate two sensors from ten materials and five components. Verify two materials and one component remain. Test one sensor in flight. `perihelion-discovery-to-device` `perihelion-research-bases`
- [x] **088** Compare equal cargo runs. With service included, check old and new totals of 220 and 180 at a supported port, then 230 and 260 at a remote port. `perihelion-technology-longevity`
- [x] **089** Show a five-unit reserve margin before departure. A detour changes it to −7. Test removing the detour and adding ten fuel within capacity. `perihelion-expedition-preparation`
- [x] **090** Bookmark a landmark and a project. Compare dated observations after 100 world years with and without resupply. Show unknown causes as gaps and allow a restoration attempt. `perihelion-return-journeys`
- [x] **091** Compare annual steps, event jumps and reload at year 20. Verify identical state and event history, one stop at 50 or, with added support, ten units at 100 and one stop at 110. `perihelion-temporal-simulation-equivalence`
- [x] **092** Visit two regions in opposite orders after a year-2 shipment. At year 4 verify 80 local, 20 moving and 10 remote. News at 5 moves nothing. Arrival at 6 leaves 80 and 30. `perihelion-causal-world-generation` `perihelion-world-generation`
- [x] **093** Extract 12 from site two. Verify 40/18/20/10 after reverse survey, reload and cache eviction. Check boundary heights, buried facility identity and per-observer visibility. `perihelion-multiscale-contracts`
- [x] **094** Build the browser module with WATT. Keep input, rendering and saves separate from authoritative simulation. Verify five-cell settlement once, replay and render isolation. See A01–A05 and B02. `perihelion-minimal-engine-contracts` `perihelion-watt-architecture`
- [ ] **095** Study. Reproduce the pinned trace, run S01 and audit R04. Record presented frame intervals, peak memory, coverage and unresolved runtime differences. `perihelion-browser-verification-gates` `perihelion-verification-performance`
- [x] **096** Scope. Keep the two-station reference available separately from the selectable origins, mystery, recovered controller and career endings. Verify ordinary play offline without forced base management. `perihelion-release-scope-baseline`
- [x] **097** Complete two paid deliveries from 100 credits to 180, survey to 150 and optionally refit to 70. Change careers without discarding obligations. S03 separately measures voluntary continuation. `perihelion-career-arcs`
- [x] **098** Compete for ten units with two eight-unit orders. Only the first may succeed. Check the same two units remain when the site is unloaded. Record unresolved time and history limits. `perihelion-final-consistency-audit`
- [x] **099** [Audit and evidence](docs/verification.md). Attach the control, expected outcome, version, result and next decision to each A–D milestone. Keep unrun player and hardware checks explicit. `perihelion-development-sequence` `perihelion-development-a-browser-engine` `perihelion-development-b-first-flight` `perihelion-development-c-adventure` `perihelion-development-d-expansions`
- [x] **100** After the original restart, let a later shortage stop the same mill. Show the prior dated report until fresh evidence arrives. Preserve the restart and B fixture. S04 separately measures cause recognition. `perihelion-design-baseline-and-readiness` `perihelion-100-iteration-design-program`
