# Round checks and Code Cookbook index

Use [PLAN.md](../PLAN.md) for implementation status. These are the earlier
regression targets, including numerical examples and open study designs.
They are **test specifications**. Some use a direct module fixture or a
controlled starting save. An example can be narrower than the design or
require evidence still missing. See the [ledger](verification.md) for
recorded results and [studies](studies.md) for external comparisons.

The index covers the 136 Perihelion entries in the creator’s Code Cookbook
revisions tagged `perihelion` on 2026-12-22. Search by slug. A recipe
can inform multiple rounds. The separate `sunwake-watt-3d-camera` technique
is tracked in [camera.mjs](../tests/camera.mjs). No draft bodies are included.

### 001

**Flight and frontier** · [Roadmap](../PLAN.md#round-by-round-checklist)

Fly a self-chosen 3D circuit between settlements. A local shortage, disputed report and discovery must each change a destination or cargo decision.

`perihelion-game-design` `perihelion-universe-lore`

### 002

**Ships, routes and rivals** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare two viable ship upgrades, an inertial transfer and a costly shortcut. Let another courier take a job first and change the offer.

`perihelion-gameplay-progression` `perihelion-demo-roadmap` `perihelion-flight-physics` `perihelion-speculative-travel` `perihelion-economy-agents`

### 003

**Knowledge and history** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare conflicting dated accounts against a beacon reading. Test whether a station responds differently to disclosure and silence. Log the resulting design change and keep the rejected alternative.

`perihelion-iterative-creative-process` `perihelion-knowledge-and-history`

### 004

**Science and life** · [Roadmap](../PLAN.md#round-by-round-checklist)

Predict two possible scan results before departure. Repeat the test under changed conditions and retain a competing explanation for a possible life sign.

`perihelion-experimental-science` `perihelion-alien-ecologies`

### 005

**Settlement growth** · [Roadmap](../PLAN.md#round-by-round-checklist)

Supply a settlement by contract, leave it unattended and revisit. Compare its growth with a missed shipment and record the cost of adding direct management.

`perihelion-settlements-and-civilization` `perihelion-core-loop-and-scope`

### 006

**Technology diffusion** · [Roadmap](../PLAN.md#round-by-round-checklist)

Fly two loadouts through regions with different repair access. A familiar repairable unit must beat newer equipment on at least one route.

`perihelion-spacecraft-technology` `perihelion-technology-diffusion`

### 007

**Landing sites and bases** · [Roadmap](../PLAN.md#round-by-round-checklist)

Choose a site on the globe from a berth, move a rover to a sample and return it to the ship. Revisiting the same coordinates must show the earlier work.

`perihelion-local-expeditions` `perihelion-planetary-terrain-and-base-sites`

### 008

**Crews, software and probes** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare a crew assignment with an autonomous probe. Install a recovered program, test its limits and measure its effect on mission results.

`perihelion-personnel-and-expeditions` `perihelion-software-ecosystem` `perihelion-autonomous-space-systems`

### 009

**Generations and assets** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare continued command and voluntary succession after 20 world years. Preserve the facility, its maintenance history and any surviving obligations.

`perihelion-time-and-generations` `perihelion-long-term-infrastructure`

### 010

**Contact and computing** · [Roadmap](../PLAN.md#round-by-round-checklist)

Distinguish a dormant artifact from a responding source. A bounded adapter must reproduce one alien device function and reject an incompatible input.

`perihelion-first-contact` `perihelion-alien-computation`

### 011

**Origins, diplomacy and institutions** · [Roadmap](../PLAN.md#round-by-round-checklist)

Choose species, culture and profession independently. Check three groups’ site access, crew consent and contracts after purchase or a disputed transfer. Let either pilot decline a charter.

`perihelion-diplomacy-and-cultures` `perihelion-player-institutions` `perihelion-playable-species-and-origins` `perihelion-base-relations-and-conflict`

### 012

**Ship traditions and conflict** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare two culturally distinct hulls under the same thrust, thermal and habitat limits. Test an assisted encounter with a peaceful escape before considering detailed combat.

`perihelion-ship-design-and-combat` `perihelion-species-ship-traditions`

### 013

**Mission generation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Run a fixed mystery from both origins. Generate the next mission from actual evidence and agreements, then invalidate an offer without inventing evidence or blocking freight.

[Relay acceptance](../tests/relay.mjs) opens the actual Port Calls → Echo
Relay panel after the freight passage has delivered the repeater log.
Both founders retain the correct 1 CR offer through year four. Waiting
one year lets the school tender restore the link in year five. The
obsolete offer disappears; its delayed touch, stale ID and direct
command cause no charge or repair, including after cold restore. Return
to Kestrel, accept a fresh shipment for Haven, cold-restore with cargo,
inspect and cancel the available recovery option, then arrive for a
single 3 CR payment. The relay record remains unchanged. This runs by
keyboard for one founder and the touch-deck entry point for the other.

On v40 (`a3aa6b714ab49cd7`), both sequences passed. An isolated control
rendering the outdated repair offer after the tender, without changing
restoration or the command guard, passed the previous relay test and
failed the new visible withdrawal check. A second mission family at an
unrelated site remains open.

`perihelion-narrative-and-mysteries` `perihelion-mission-graph`

### 014

**Instruments and sound** · [Roadmap](../PLAN.md#round-by-round-checklist)

Check interactive map and cockpit prompts by keyboard and touch, verify docking muted and test that the procedural score leaves simulation memory unchanged. See B08 and [music](../tests/music.mjs).

`perihelion-interface-and-visual-language` `perihelion-audio-and-atmosphere`

### 015

**Shared simulation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare a staffed base, a satellite and a ship using shared reservation, observation and event rules. Confirm that changing views never duplicates work.

`perihelion-integrated-release-plan`

### 016

**Inherited WATT** · [Roadmap](../PLAN.md#round-by-round-checklist)

Let a crew run, copy and configure an inherited controller they cannot rebuild. Test offline replay without any external generation or AI references in the fiction.

`perihelion-contradictions-and-technological-inheritance` `perihelion-rare-ai-and-watt`

### 017

**Cosmology** · [Roadmap](../PLAN.md#round-by-round-checklist)

Hypothesis. Generate a repeatable fictional law from a seed. Test orbital and lensing predictions against a rival model. Keep nested universes and hidden dimensions unresolved unless evidence distinguishes them.

`perihelion-mathematical-cosmology` `perihelion-mathematical-world-design` `perihelion-hidden-dimensional-physics` `perihelion-parallel-realities` `perihelion-cross-disciplinary-discovery`

### 018

**Feeling a field in flight** · [Roadmap](../PLAN.md#round-by-round-checklist)

Cross an anomalous region by hand and under guidance. Give both pilots legible cues to the same drift and allow a safe detour without solving a puzzle.

`perihelion-experiential-physics`

### 019

**Interstellar wilderness** · [Roadmap](../PLAN.md#round-by-round-checklist)

Track a moving rogue world against diffuse dust. Revisit at a new epoch, verify its predicted position and retain a quiet stretch without scripted encounters.

`perihelion-interstellar-wilderness`

### 020

**Changing route networks** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare two dated routes to a moving port. Missing a window must change arrival cost or access. A stale map must keep its observation date.

`perihelion-temporal-geography`

### 021

**Cultural divergence** · [Roadmap](../PLAN.md#round-by-round-checklist)

Isolate two ports with shared customs. Reopen a route and compare one surviving practice and one changed practice against a continuously connected pair.

`perihelion-cultural-divergence`

### 022

**Cultural memory** · [Roadmap](../PLAN.md#round-by-round-checklist)

Recover the meaning of an archived signal from independent fragments. Losing one copy must preserve uncertainty without erasing the artifact.

`perihelion-cultural-memory`

### 023

**Long absences** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare a short absence with an extended expedition. Preview both clocks and return to a funded legacy whose state follows maintenance history.

`perihelion-deep-time-and-legacy`

### 024

**Machine ecology** · [Roadmap](../PLAN.md#round-by-round-checklist)

Disconnect a machine outpost from supply. Count finite replacements and verify inherited control software survives a repair without creating materials.

`perihelion-technological-ecology`

### 025

**Unfamiliar life** · [Roadmap](../PLAN.md#round-by-round-checklist)

Test a slow response against a passive phenomenon. A short silent observation must leave both explanations available to the pilot.

`perihelion-unfamiliar-life`

### 026

**Delayed contact** · [Roadmap](../PLAN.md#round-by-round-checklist)

Send a repeated reference pattern. Recover a delayed reply on a later trip and test a second reference before attributing meaning.

`perihelion-cross-timescale-communication`

### 027

**Different senses** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare Mara’s and Iris’s maps of the same approach. Combine complementary measurements and ensure muted or alternate cues never reveal a hidden contact.

`perihelion-perceptual-worlds`

### 028

**Alien buildings** · [Roadmap](../PLAN.md#round-by-round-checklist)

Visit the same habitat as two pilots with different mobility needs. Show shared rooms, a blocked route and a compatible alternate path.

`perihelion-alien-architecture`

### 029

**Living structures** · [Roadmap](../PLAN.md#round-by-round-checklist)

Damage a living berth. Compare regrowth with a conventional patch, account for material and light consumption and reopen access only after repair.

`perihelion-living-architecture`

### 030

**Technology combinations** · [Roadmap](../PLAN.md#round-by-round-checklist)

Fit two otherwise incompatible technologies through a tested adapter. Reject either an overheated or underpowered installation and preserve the original modules.

`perihelion-technological-symbiosis`

### 031

**Knowledge markets** · [Roadmap](../PLAN.md#round-by-round-checklist)

Offer a discovery in two markets. Track finite local demand, paid access and later public release while keeping the original observation intact.

`perihelion-knowledge-economy`

### 032

**Shared projects** · [Roadmap](../PLAN.md#round-by-round-checklist)

Co-fund a navigation light with another operator. Record voluntary contributions, maintenance rights and what happens if one partner withdraws.

`perihelion-collective-infrastructure`

### 033

**Service resilience** · [Roadmap](../PLAN.md#round-by-round-checklist)

Interrupt a service and exhaust its reserves. Restore it by a different supply path. Leave the historical cause of isolation uncertain.

`perihelion-resilience`

### 034

**Time travel** · [Roadmap](../PLAN.md#round-by-round-checklist)

Experiment. Compare a working time compensator and a damaged one. Show ship and world elapsed time before commitment. Keep backward travel and linked player timelines open.

`perihelion-temporal-travel-and-player-realities`

### 035

**Cosmic aging** · [Roadmap](../PLAN.md#round-by-round-checklist)

Advance a seeded system past a habitat limit. Compare evacuation with adaptation and preserve the last reliable report from the old settlement.

`perihelion-cosmic-lifecycles`

### 036

**Linked realities** · [Roadmap](../PLAN.md#round-by-round-checklist)

Design comparison. Replay two independent histories. For an optional exchange test, admit only dated incoming evidence after dispatch and reject circular causes.

`perihelion-reality-coupling`

### 037

**Law signatures** · [Roadmap](../PLAN.md#round-by-round-checklist)

Distinguish two candidate environments by a repeatable ratio. Test an artifact in both and show which compatibility prediction failed.

`perihelion-reality-signatures`

### 038

**Probes and boundaries** · [Roadmap](../PLAN.md#round-by-round-checklist)

Budget a boundary crossing with a stabilization device. Compare a delayed probe with a fictional shortcut, charge for each and preserve an abort reserve.

`perihelion-boundary-environments` `perihelion-quantum-probes`

### 039

**Information geography** · [Roadmap](../PLAN.md#round-by-round-checklist)

Send news by radio and courier. At three observation dates check which version each port could have received, including a failed delivery.

`perihelion-information-geography`

### 040

**Journalism** · [Roadmap](../PLAN.md#round-by-round-checklist)

Issue a dated bulletin from an actual observation. Deliver a correction later, preserve both sources and withdraw the affected offer without rewriting history.

`perihelion-living-world-journalism`

### 041

**First delivery** · [Roadmap](../PLAN.md#round-by-round-checklist)

Fly the first delivery with no pulse, a postponed pulse and a private scan. Each run consumes five cells once and leaves the furnace running. Measure novice outcomes separately in S02.

`perihelion-first-fifteen-minutes`

### 042

**Inertial handling** · [Roadmap](../PLAN.md#round-by-round-checklist)

Check the stopping display at 100 m/s against 1,000 m and 2,000 m braking runs. Override guidance, coast through a turn and match the port velocity. See A04 and B07.

`perihelion-flight-feel`

### 043

**Orbital navigation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Plot an intercept with a moving destination. Compare an early fuel-intensive burn and a later efficient one. Time acceleration must stop for a missed window.

`perihelion-orbital-navigation`

### 044

**Travel rhythm** · [Roadmap](../PLAN.md#round-by-round-checklist)

Take a quiet passage with and without an onboard task. Interrupt acceleration on a critical event, keep optional discoveries dismissible and compare elapsed ticks.

`perihelion-expedition-rhythm`

### 045

**Ship identity** · [Roadmap](../PLAN.md#round-by-round-checklist)

Refit a named ship, sell a component and restore the save. Verify hull identity, mass, prior voyages and the new component’s maintenance conditions.

`perihelion-ship-identity`

### 046

**Crew continuity** · [Roadmap](../PLAN.md#round-by-round-checklist)

Offer a named specialist a multi-year trip. Keep separate aging clocks and allow departure or succession without forcing recruitment or losing the ship.

`perihelion-crew-continuity`

### 047

**Mixed crews** · [Roadmap](../PLAN.md#round-by-round-checklist)

Resolve one observation with two specialists sharing a single instrument. Check that they cannot double-book it and provide a viable solo alternative.

`perihelion-mixed-crews`

### 048

**Delegation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Issue a spending cap and return condition to a crew. Delay a recall until its signal arrives. Report decisions and reject commitments beyond authority.

`perihelion-delegated-authority`

### 049

**Joint expeditions** · [Roadmap](../PLAN.md#round-by-round-checklist)

Launch a joint survey with an independent partner. Compare delivery, late withdrawal and refused terms. Account for each contribution and each party’s data rights.

`perihelion-federated-expeditions`

### 050

**Parallel invention** · [Roadmap](../PLAN.md#round-by-round-checklist)

Reach the same capability through two independent research paths. Verify that neither team knows the other’s discovery before receiving evidence.

`perihelion-parallel-invention`

### 051

**Technology archaeology** · [Roadmap](../PLAN.md#round-by-round-checklist)

Recover a damaged controller, test compatibility, repair it and reproduce a component. Track the difference between operating and manufacturing the device.

`perihelion-technological-archaeology`

### 052

**Historical landscapes** · [Roadmap](../PLAN.md#round-by-round-checklist)

Revisit a layered ruin after excavation. Preserve the exposed evidence, mark lost context and compare a non-invasive survey against a destructive one.

`perihelion-historical-landscapes`

### 053

**Environmental legacy** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare an untreated ecosystem and local restoration from the same seed. Bound the changes by available resources and show a dated consequence on return.

`perihelion-environmental-legacy` `perihelion-planetary-technology-constraints`

### 054

**Biospheres** · [Roadmap](../PLAN.md#round-by-round-checklist)

In a vent ecosystem, reduce energy input from 100 to 40 kW. Verify that consumers receive 0.8 kW against 1.5 kW demand and draw down reserves.

`perihelion-emergent-biospheres`

### 055

**Technology and environment** · [Roadmap](../PLAN.md#round-by-round-checklist)

Generate a submerged culture without open-air industry. Demonstrate biological or electrochemical fabrication while launch remains infeasible without another capability.

`perihelion-alternative-technological-origins`

### 056

**Planet-bound societies** · [Roadmap](../PLAN.md#round-by-round-checklist)

Offer passage or equipment to an advanced planet-bound society. Test refusal, conditional consent and whether local technicians can maintain the transfer.

`perihelion-asymmetric-contact`

### 057

**Meaning and agreement** · [Roadmap](../PLAN.md#round-by-round-checklist)

Ground a term with repeatable examples. Obtain consent for a specific use and recipient, then reject a similar request beyond the agreement.

`perihelion-semantic-agreements`

### 058

**Local value** · [Roadmap](../PLAN.md#round-by-round-checklist)

Trade for a berth where credits fail. Paying eight of 20 kg of alloy violates a 15 kg reserve. License a chart instead and reject an identical second sale.

`perihelion-alien-value-systems`

### 059

**Interstellar debt** · [Roadmap](../PLAN.md#round-by-round-checklist)

Test a loan with a payment executed in year 9, due in 10 and confirmed in 13. When the contract honors execution time, reconcile without double collection or a late fee.

`perihelion-interstellar-credit`

### 060

**Rescue networks** · [Roadmap](../PLAN.md#round-by-round-checklist)

Model rescue arriving on day 8 against six days of endurance. A day-3 cache adds four days. Limit two 600-credit claims to the agreed 1,000-credit pool.

`perihelion-rescue-networks`

### 061

**Failure and recovery** · [Roadmap](../PLAN.md#round-by-round-checklist)

Recover a stranded vessel by tow or salvage. Carry the loss, outstanding agreements and a flight record through recovery and keep a viable next job.

`perihelion-failure-and-recovery`

### 062

**Navigation risk** · [Roadmap](../PLAN.md#round-by-round-checklist)

With 100 fuel and a 25 reserve, compare a direct route and a detour. Show worst-case margins of −10 and +5. A favorable five-unit survey changes the direct margin to +6.

`perihelion-navigation-uncertainty`

### 063

**Incomplete maps** · [Roadmap](../PLAN.md#round-by-round-checklist)

Give pilots different last-known positions for one object. Recover its stable identity after a missed encounter and preserve both historical estimates.

`perihelion-incomplete-cartography`

### 064

**Shared credit** · [Roadmap](../PLAN.md#round-by-round-checklist)

Record two independent sightings before either report arrives. Let ports recognize different names until records meet. Preserve both discoverers afterward.

`perihelion-discovery-attribution`

### 065

**Archives across realities** · [Roadmap](../PLAN.md#round-by-round-checklist)

Hypothesis. Fit decoding context, observations and culture into a 60 MB archive channel. Reject a 65 MB bundle and verify receipt of the selected subset only.

`perihelion-cross-reality-archives`

### 066

**Transferable theories** · [Roadmap](../PLAN.md#round-by-round-checklist)

Hypothesis. Transfer a dimensionless relation between two fictional law profiles. Require a local observation before enabling a device in the new environment.

`perihelion-cross-reality-theories`

### 067

**Generated physics** · [Roadmap](../PLAN.md#round-by-round-checklist)

Measure two regions with zero central acceleration. Displace the ship, distinguish restoring from outward motion and choose a detour, a warning or another measurement.

`perihelion-generative-physics`

### 068

**Site-specific production** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare opening, closing and depleted extraction sites. Respect local production capacity and a biological limit on harvesting after reload.

`perihelion-place-bound-resources`

### 069

**Trade geography** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare landed costs at two settlements as a route opens and closes. One trade hub must gain or lose viability through actual supply costs.

`perihelion-economic-geography`

### 070

**District evolution** · [Roadmap](../PLAN.md#round-by-round-checklist)

Convert three dormant dock modules into research space for 60 materials in 15 days. Compare with 105 in 24 days for new construction and keep district history.

`perihelion-urban-evolution`

### 071

**Habitat resources** · [Roadmap](../PLAN.md#round-by-round-checklist)

At 1,000 kg water use per day with 500 kg in reserve, verify ten days at 95% recovery and five at 90%. Account for power and species needs.

`perihelion-habitat-metabolism`

### 072

**Moving communities** · [Roadmap](../PLAN.md#round-by-round-checklist)

Meet the same migrating habitat twice. Compare ship time with the community’s clock and verify its residents, stores and agreements travel together.

`perihelion-nomadic-civilizations`

### 073

**Diaspora** · [Roadmap](../PLAN.md#round-by-round-checklist)

Reunite two settlements with common ancestry after isolation. Compare a voluntary alliance with a refused merger and preserve both sets of prior obligations.

`perihelion-diaspora-and-reunion`

### 074

**Adaptation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Test an optional body adaptation in two environments. Charge the real cost and preserve identity, agency and access to a non-adapted route.

`perihelion-adaptive-embodiment`

### 075

**Synthetic persons** · [Roadmap](../PLAN.md#round-by-round-checklist)

Split two researchers from a shared archive. A day-1 report arrives on day 3. Preserve the receiver’s day-2 decision and allocate one 100-credit balance only once.

`perihelion-synthetic-personhood`

### 076

**Collective decisions** · [Roadmap](../PLAN.md#round-by-round-checklist)

With nodes at 0, 2 and 5 light-years, record a local decision in year 1 before distant replies. Reconcile exclusive 40/35/25 spending limits without double charges.

`perihelion-collective-intelligence`

### 077

**Different thinking speeds** · [Roadmap](../PLAN.md#round-by-round-checklist)

Send a request to two agents two light-days away. Test replies on day 4 plus one second and day 34. A day-10 timeout must imply neither consent nor refusal.

`perihelion-cognitive-timescales`

### 078

**Computing limits** · [Roadmap](../PLAN.md#round-by-round-checklist)

At a compute station with 30 kW supply and 5 kW baseline, reproduce 25 and 3.16 kW available at two radiator settings. Save and resume a job.

`perihelion-computational-ecology`

### 079

**Heat sharing** · [Roadmap](../PLAN.md#round-by-round-checklist)

Reuse 30 kW of waste heat through a transfer capped at 25 kW and 80% efficiency. Supply 20 kW, then require 12 kW backup when the source falls to 10 kW.

`perihelion-industrial-symbiosis`

### 080

**Infrastructure influence** · [Roadmap](../PLAN.md#round-by-round-checklist)

Give a dependent port a second supplier. Show changed bargaining terms while keeping ownership, service access and political authority separate.

`perihelion-infrastructure-influence`

### 081

**What to keep** · [Roadmap](../PLAN.md#round-by-round-checklist)

Study. Compare the plain and pulse flights in S02. Decide whether to retain, simplify or remove the pulse. Keep research, bases and diplomacy out of both trial paths.

`perihelion-identity-and-pruning`

### 082

**The Silent Orbit** · [Roadmap](../PLAN.md#round-by-round-checklist)

Recheck C03–C06, then compare a funded relay follow-up with an unfunded one. A repair alone may neither disclose a location nor create a research service.

`perihelion-signature-encounter`

### 083

**Story variation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Generate 12 candidate combinations from three sites, two causes and two fixes. Reject incompatible repairs and receivers to leave five. Keep each realized cause fixed on reload.

`perihelion-narrative-grammar`

### 084

**Attention and discovery** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare 1,060 ±10 m and 1,015 ±10 m against 1,000 ±20 m. Flag only the first discrepancy. Allow one optional cue, a bookmark or dismissal.

`perihelion-discovery-attention`

### 085

**Negative results** · [Roadmap](../PLAN.md#round-by-round-checklist)

Survey two waypoints. A reading of 2 ±1 rules out a prediction of 8 within that test only. Pay the funded 60-credit net upon valid completion even for a null result.

`perihelion-negative-results`

### 086

**Intuitive experiments** · [Roadmap](../PLAN.md#round-by-round-checklist)

Use two pulse timings to choose a model, commit a 35-second prediction, then compare an independent 36 ±2 second observation. Allow continuation without calculation.

`perihelion-intuitive-experiments`

### 087

**From discovery to equipment** · [Roadmap](../PLAN.md#round-by-round-checklist)

Validate an independent forecast, reserve one team and fabricate two sensors from ten materials and five components. Verify two materials and one component remain. Test one sensor in flight.

`perihelion-discovery-to-device` `perihelion-research-bases`

### 088

**Old equipment stays useful** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare equal cargo runs. With service included, check old and new totals of 220 and 180 at a supported port, then 230 and 260 at a remote port.

`perihelion-technology-longevity`

### 089

**Expedition planning** · [Roadmap](../PLAN.md#round-by-round-checklist)

Show a five-unit reserve margin before departure. Loading the optional parcel on the detour changes it to −7. Test removing the parcel and adding ten fuel within capacity.

The playable Veil chart starts with 100 gate fuel; unsounded direct is −10, detour +5. Parcel changes these to −22/−7. Removing it restores +5, adding the larger tank with the parcel yields +3 on the detour, and sounding with the larger tank gives gate fuel 105, direct +4, detour −2. `node tests/veil.mjs` verifies the actual two route labels and numbers, five denied passage attempts without a changed save, cold restore, a repaired three-year Wisp round trip and exactly 5 CR on the parcel return. The ferry reserves its own gate fuel and includes a berth; it is not the local ship's flight tank or a bottle endurance forecast. The local approach is separately flown and refuelled. Both phone reserve rows now name their route, since the compact report separates them from the departure buttons. The labels present only the existing measured WATT glyphs. `node tests/veil.mjs --margin-fixture` creates the companion input for `node tests/veil-margin-browser.mjs`.

The gate checks establish the implemented ferry constraints but not general LS01/LS02 expedition readiness, a consumable budget for subsequent sorties or a return-leg life-support forecast. Those remain open.

`perihelion-expedition-preparation`

### 090

**Coming home** · [Roadmap](../PLAN.md#round-by-round-checklist)

Bookmark a landmark and a project. Compare dated observations after 100 world years with and without resupply. Show unknown causes as gaps and allow a restoration attempt.

`perihelion-return-journeys`

### 091

**Time advancement** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compare annual steps, event jumps and reload at year 20. Verify identical state and event history, one stop at 50 or, with added support, ten units at 100 and one stop at 110.

`perihelion-temporal-simulation-equivalence`

### 092

**Causal world generation** · [Roadmap](../PLAN.md#round-by-round-checklist)

Visit two regions in opposite orders after a year-2 shipment. At year 4 verify 80 local, 20 moving and 10 remote. News at 5 moves nothing. Arrival at 6 leaves 80 and 30.

The [convoy cold-save check](../tests/convoy.mjs) flies the same home-port
legs in both view orders, using the actual campaign pack/unpack path. The
year-6 arrival raises physical stock at Auriga to 30. The report still
shows 10, dated year 0, and no payment is made.
The year-7 signed receipt reports 30, dated year 6, and credits exactly
4 CR, including a branch which skips to year 57 without seeing the
arrival. Both branches retain the same 128-byte route record. Invalid
premature or missing receipts and nonzero reserved bytes with valid
checksums leave the current campaign unchanged. Auriga remains report-only;
this is not evidence of independently generated, visitable remote regions.

`perihelion-causal-world-generation` `perihelion-world-generation`

### 093

**Persistent detail** · [Roadmap](../PLAN.md#round-by-round-checklist)

Extract 12 from site two. Verify 40/18/20/10 after reverse survey, reload and cache eviction. Check boundary heights, buried facility identity and per-observer visibility.

`perihelion-multiscale-contracts`

### 094

**WATT browser engine** · [Roadmap](../PLAN.md#round-by-round-checklist)

Build the browser module with WATT. Keep input, rendering and saves separate from authoritative simulation. Verify five-cell settlement once, replay and render isolation. See A01–A05 and B02.

`perihelion-minimal-engine-contracts` `perihelion-watt-architecture`

### 095

**Browser verification** · [Roadmap](../PLAN.md#round-by-round-checklist)

Study. Reproduce the pinned trace, run S01 and audit R04. Record presented frame intervals, peak memory, coverage and unresolved runtime differences.

`perihelion-browser-verification-gates` `perihelion-verification-performance`

### 096

**Release scope** · [Roadmap](../PLAN.md#round-by-round-checklist)

Scope. Keep the two-station reference available separately from the selectable origins, mystery, recovered controller and career endings. Verify ordinary play offline without forced base management.

`perihelion-release-scope-baseline`

### 097

**Careers** · [Roadmap](../PLAN.md#round-by-round-checklist)

Complete two paid deliveries from 100 credits to 180, survey to 150 and optionally refit to 70. Change careers without discarding obligations. S03 separately measures voluntary continuation.

`perihelion-career-arcs`

### 098

**Consistency** · [Roadmap](../PLAN.md#round-by-round-checklist)

Compete for ten units with two eight-unit orders. Only the first may succeed. Check the same two units remain when the site is unloaded. Record unresolved time and history limits.

`perihelion-final-consistency-audit`

### 099

**Development sequence** · [Roadmap](../PLAN.md#round-by-round-checklist)

[Audit and evidence](verification.md). Attach the control, expected outcome, version, result and next decision to each A–D milestone. Keep unrun player and hardware checks explicit.

`perihelion-development-sequence` `perihelion-development-a-browser-engine` `perihelion-development-b-first-flight` `perihelion-development-c-adventure` `perihelion-development-d-expansions`

### 100

**Consequences on return** · [Roadmap](../PLAN.md#round-by-round-checklist)

After the original restart, let a later shortage stop the same mill. Show the prior dated report until fresh evidence arrives. Preserve the restart and B fixture. S04 separately measures cause recognition.

`perihelion-design-baseline-and-readiness` `perihelion-100-iteration-design-program`
