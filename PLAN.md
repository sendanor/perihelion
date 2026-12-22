# Sunwake · Full game roadmap

The first adventure is playable. The complete Perihelion design remains in
development. A pilot should be able to make a living, follow uncertain evidence,
build and use technology, work with independent crews and return to a changed
world. Each system must give the pilot a reason to fly. Running an institution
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
- [ ] **R04 · Test coverage.** Map each critical physics, save and economy rule to a positive and negative test. Report measured line coverage where tooling permits, target 95% for physics and economy, and identify any unmeasured paths. See `perihelion-verification-performance`.
- [x] **R05 · Release records.** Update controls, save compatibility and build instructions in README. Record measurements, WATT limitations and reusable lessons in AGENTS.md. Keep this checklist accurate and commit finished changes in small steps on `develop`.
- [x] **R06 · Public release, repeat for each playable version.** Build from the tested revision. Use the existing public ChatGPT Site and its dedicated source repository. Deploy only the static game in `dist/`. Confirm deployment success and public access, then open [Sunwake](https://sunwake.jheusala.chatgpt.site) in Chrome and start a flight. Record the build and verification result.
- [ ] **Study S01 · Reference hardware.** On a 4 GB Raspberry Pi 4 Model B running 64-bit Raspberry Pi OS and Chromium, run three 640 × 360 traces. Warm up 10 s, reset, then spend 30 s each departing, crossing rings, scanning with navigation and docking. Each run needs nearest-rank p95 ≤33.3 ms across all presented intervals and peak Wasm allocation ≤32 MiB including warmup. Report browser process memory separately. See `perihelion-browser-verification-gates`.
- [ ] **Study S02 · First flight.** Preserve the original trial without campaign additions. Randomize at least 20 novices per arm to plain or pulse delivery, identical instructions, 15 minutes. Score unaided completion with assists allowed and immediate explanation of the restart and its cause separately. Count all assigned, missing as zero. Aim for ≥75% on both plain measures. If either drops ≥15 percentage points with the pulse, simplify or remove it and retest. See `perihelion-core-loop-and-scope`.
- [ ] **Study S03 · Autonomy.** Repeat S02 with new participants for direct versus satellite observation, excluding beacon and crew. Apply the same decline rule. Separately observe three trips and record voluntary continuation, pilot control, repetition and what players believe changed.
- [ ] **D04 · Manufacturing.** Compare rented and owned research on the same survey. Reserve a team and workshop once, cancel safely, validate a prediction, build a compatible sensor and record the new observation and cost. See `perihelion-research-bases`.
- [ ] **D05 · Geography.** Compare orbital, surface and buried sites. Extract 12 at site two of a 40/30/20/10 region. After reload, cache eviction and reversed survey order, expect 40/18/20/10 at the same sites.
- [ ] **D06 · Acquisition.** Compare purchase, restoration and construction. Preserve staff choice and existing agreements. Two orders for eight against ten units leave two available and one rejection, even for an unloaded site.
- [ ] **D07 · Route windows.** Test entry exactly at opening and rejection at closing. Dispatch 20 from a stock of 100 to a region with ten. A notice moves no cargo. After arrival verify 80 and 30 with none in transit, including a mid-route reload.
- [ ] **D08 · Long absences.** Compare yearly steps, event jumps and save/reload. A service spending one unit per year from 30 plus 20 at year 20 stops once at year 50. Add 60 at year 40 and verify ten remain at year 100. Warn before voluntary time jumps.
