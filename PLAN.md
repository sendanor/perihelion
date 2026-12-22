# Sunwake Quest · Full game roadmap

**The first adventure is playable. The wider game is unfinished.** The
[public release](https://sunwake.quest/) reviewed here is `0142af0fc11277e9`
on 2026-12-22. Two founders can restore the mill, follow or decline a
mystery, reach three endings across different careers and keep flying.
Pilots can take jobs, cross the Veil, refit, trade, investigate a signal
and return to a district changed by their actions.

**Tested locally** on 2026-12-22, build `a0fee260c8dcfad1` includes the
[registry and workshop](README.md#ship-registry-and-kite-workshop) and
[home patrols](README.md#patrols-and-ground-warrants), plus two levels of
[underground construction](README.md#build-beneath-the-ice) and
[Flare Watch](README.md#flare-watch). Publication is pending.
The checklist below tracks the develop branch.

**Can I play without weapons?** Yes. Open **Frontier → Shipyard → Build Ship / Contracts**
after delivery. Guide a freighter to safety over the radio, work for the police or
join the Navy. Its escorts encounter [drifting mines](README.md#flight-contracts).
Armed freelancers can raid a freighter. An independent pilot can steal sealed ore
at a landing site even without a weapon. Either act can bring a patrol into
the home lane. A close interception switches to the local 3D encounter.

**Can I fly down and build a surface base?** Yes. After the first delivery
open **Frontier → Survey sites → Coast → Open track → Extract**. Choose
**Lander**, fly down to Coast or Cape and open **Site Works**. Draw a
corridor between a pad and the rooms, pay with ore and see the completed
buildings from the air when you return. Follow the [ten-ore example](docs/surface.md).
Choose **Drive rover** to collect a crystal manually, follow a waypoint
or delegate the round trip. A powered lab with a store earns three credits
for the sample. The portable kit earns one. The original quarry missions
still start from a berth. **Base Ops** lets you hire a radio specialist,
deliver ore and run a [pulsar survey](docs/surface.md#run-a-radio-lab).
Use **Coast Link** or **Cape Link** in the lander panel to send orders
while away. Return to fit the instrument.

**Design decision · 2026-12-22.** Fly continuously from orbit through the
atmosphere to the ground. Fly by hand or select a landing site for the
autopilot. Take over at any altitude. On the surface, place buildings and
connect them yourself in 3D. A second view lets you draw the same base as
a floor plan. These are accepted requirements. The proposed scale, room
types and costs can change after playtesting.

Jump to [next releases](#next-playable-releases), [open choices](#decisions-and-deferred-ideas),
[all 100 rounds](#round-by-round-checklist), [milestones](#shipped-milestones-and-regression-checks),
[studies and devices](#studies-and-optional-devices) or [completion](#completion-goals).

## What the review counts

The Code Cookbook review covers **100 rounds and 136 Perihelion recipes**.
The camera technique is a separate Sunwake contribution. The
[round index](docs/round-checks.md) maps every round to its recipe names
and original regression check. The [verification ledger](docs/verification.md)
records the earlier comparisons and their limits. An old check can pass
while a larger feature remains open. G01 measured connected careers.
G02 is the goal for the wider design.

| Round status | Count | Meaning |
| --- | ---: | --- |
| Done | 44 | The named behavior works at the stated scale. Keep the listed regression passing. |
| Partial | 49 | A narrower case works. The acceptance check identifies remaining work. |
| Decision | 5 | A related experiment exists. A broader design choice is unresolved. |
| Study | 2 | The decision depends on human or device evidence we do not have. |

These are round counts. They do not measure effort or percent complete.
The numbered entries link to an existing test or evidence record.
A link covers the current example only. **Open** entries outside the
rounds break down missing work. F, M and X criteria are proposed ways
to test the design. The Cookbook leaves many alternatives open.

## Recommended order

| Order | Player outcome | Depends on | Exit check |
| --- | --- | --- | --- |
| 1 | Survey and build a small working base on the coast | Existing rover, workshop and inventory | F01–F03, 007, 015, 087, 093, M01 |
| 2 | Reach a buried lab and dock at a player-built orbital station | Shared facility records and predicted trajectories | F04–F06, 011, 043, 080 |
| 3 | Fly between places with changing needs and competing carriers | Durable transactions, time and geography | 002, 005–006, 019–020, 068–071, 089, 091–092, 098, M02 |
| 4 | Make discoveries, operate equipment and work with other crews | Stable trade, evidence and ownership | 003–004, 008–010, 016, 021–032, 045–057, 075, 083 |
| 5 | Sustain independent careers and meaningful long returns | All retained systems above | 001, 013–014, 061, 090, 097, 100, G02 |

This order sets priorities. Every unfinished round below remains tracked
even if omitted from the table. Resolve X decisions before depending on a
deferred idea. Keep the original B flight available throughout. Repeat
R01–R06 and publish each new playable version. No mandatory institution,
experience grind, quiz, real-time wait or online service.

## Next playable releases

**First playable descent and construction.** The [campaign test](tests/landing.mjs)
starts from an older berth, restores atmospheric flight, builds five pieces,
visits a different beacon and returns to the saved footprint. [Chrome](tests/landing-browser.mjs)
covers offline entry, a touch override, both views, two paid pieces, rotation
and a resumed climb. [Ascent](tests/ascent.mjs) checks guidance and four aborts.
The [rover run](tests/trail-browser.mjs) resumes a delegated order offline.
[Refunds](tests/cancel.mjs) keep completed pieces and restore the rest to
draft. [Base Ops](tests/base.mjs) tracks local inventory, staffing and
remote orders. The [inspection camera](tests/inspection.mjs) orbits actual
completed plots. The flight tests cover both directions. The last metres
of a hand landing still demand quick reactions. Keep that usability check
open under M01.

- [x] **F01 · Done · Continuous 3D descent.** Fly by hand from orbit through the atmosphere to touchdown and back to orbit. Keep the cockpit, position, velocity, clock and visible landmarks continuous as terrain detail changes. No loading screen, scripted cut, menu jump or required autopilot. Save during entry and resume the same trajectory offline. [Manual round trips](tests/freeflight.mjs) and [Chrome launch](tests/freeflight-browser.mjs) check both control paths and an unpowered orbit.
- [x] **F01a · Done · Choose the autopilot destination.** Select either of two surveyed sites on the globe. Preview slope, surface, energy, access, approach cost and risk. Follow the selected site to touchdown under the same thrust, braking, drag, fuel, heat and contact limits as manual flight. Retarget, override, resume or abort safely. Reject unsafe pads. Compare both routes by keyboard and touch. [Preview](tests/beacons.mjs) and [swept hazards](tests/clearance.mjs) cover the two surveyed strips. Ground contact uses a spherical shell with separate obstacles.
- [x] **F01b · Done · Get out on the ground.** Derive terrain and rover coordinates from the same planet and landing position. Drive to a sample and return to the ship where it landed. Compare direct driving, waypoints and a delegated order. Revisit after unloading and verify the same terrain and changes. The [campaign test](tests/landing.mjs) checks an off-centre touchdown, a blocked drive and both stored sites after an interstellar round trip. See 007 and 093.
- [x] **F02 · Done · Build directly in 3D.** Place a pad, power unit, store and lab on viable ground. Choose the paths between their entrances yourself. Show the planned footprint, slope, clearance and cost before commitment. Reject overlapping, inaccessible or unsafe construction with a visible reason. Inspect the result by rover and from a returning ship. [Landing](tests/landing.mjs) checks the projected outpost against the same empty ground. [Previews](tests/sitepreview.mjs) include a synthetic steep corner because both landing grids have mild slopes.
- [x] **F02a · Done · Draw the same base in plan view.** Lay out rooms and corridors from above. Start in 3D, switch to the plan, move or undo a room, extend a passage and return to 3D. Verify identical positions, connections, costs and selection in both views. Repeat in reverse using touch. Changing views must never start construction or charge money. [Two-camera test](tests/sitepreview.mjs) compares the saved layout and the quote after extending the corridor and undoing it. Chrome covers mouse and 320 px touch offline.
- [x] **F02b · Done · Construct and return.** Preview time and materials. Confirm the shared plan, deliver materials and build in stages. Reject double spending. Cancel once, save mid-build and return from another system to the same visible installation. Store one owner, location and inventory per facility. [Return with staff and ore](tests/base.mjs) and [refund unfinished work](tests/cancel.mjs).
- [x] **F03 · Done · Work from the base.** Local sample analysis works. Assign willing specialists, reserve equipment and operate the lab while away. Run a survey, validate the prediction, manufacture a sensor in the workshop and test it on a subsequent flight. Restore an interrupted supply and compare with rented research, a satellite and flying solo. Track money, time and decisions. A courier can still finish without a base. [Pilot comparison](tests/base.mjs), [touch orders](tests/base-browser.mjs), [shared slot](tests/watch.mjs) and [independent route](tests/campaign.mjs). This covers one survey and one workshop job per lab. Ship transfer remains in 087.
- [ ] **F04 · Partial · Go underground.** The two landing sites support buried research and limited transmission. Close F04c before counting the wider setting.
- [x] **F04a · Done · Excavate and staff both sites.** At Coast and Cape, build from the same pad into cavities and solid rock. Connect two levels, run a working lab, transmit a survey and verify that Lark's old map stays unchanged after an extension. Test insufficient funds, rejected orders, staged save replay and offline touch. [Campaign](tests/underground.mjs) · [Chrome](tests/underground-browser.mjs) · [Comparison](docs/verification.md#f04-ice-and-basalt)
- [x] **F04b · Done · Protection and discovery.** Expose powered detectors to the same flare. Recover the surface, 16 m and 32 m samples for 3, 1 and 0 ore. Compare excavation and radio power. Rook distinguishes a warm pad, vent and grid without receiving a survey. Return, reload and verify its two observations separately from Lark’s two charts. [Comparison](docs/verification.md#f04b-flare-watch) · [detectors](tests/underground.mjs) · [observations](tests/traces.mjs)
- [ ] **F04c · Open · Interior sites.** Apply the construction rules to a connected natural cavern and inside an asteroid. Test access from outside, excavation, stored equipment and return. Revisit site scale if a 16 m cell cannot represent the entrance or an orbiting body's surface.
- [ ] **F04c1 · Open · Enter a natural cavern.** Trace a continuous route from a surveyed entrance to a natural chamber under ice or a mountain. Show the difference between natural void, excavated rock and a built corridor. Move equipment through the entrance, leave it in a connected store, depart, reload and retrieve it once. Test a blocked passage and a paid alternative route.
- [ ] **F04c2 · Open · Hollow asteroid.** Approach a moving body using the orbital prediction in F05. Match velocity and enter a marked opening. Build a linked interior from the same material ledger. Compare entrance clearance and excavation cost against the cavern. Revisit at another orbital phase and recover the same equipment and owner. Reject a missed approach without moving cargo.
- [ ] **F05 · Open · Assemble an orbital base.** Select parent and orbit, connect modules and add a berth. Predict position and sunlight at a future tick. Fly to it in 3D, dock and transfer stock. Reject an occupied port. Compare surface and orbital supply costs, coverage and upkeep. Reload at the same tick and match position, ownership and inventory.
- [ ] **F06 · Open · Transfer a real installation.** Trade with a friendly operator. Compare founding, purchase, restoration, lease and an optional disputed acquisition of the same kind of base. Settle control, access, staff choices, agreements and debts independently. Reject conflicting titles. Visit after transfer and verify exactly one owner and a peaceful route.
- [ ] **M01 · Partial · Complete touch and accessibility coverage.** On physical phones and in Chrome at 320 and 390 CSS pixels on the short side, finish a career including fieldwork, building and recovery without a keyboard. Test simultaneous steering, cancellation, rotation, long reports, mute, reduced motion and offline restoration. Include a second pilot’s instrument profile.
- [ ] **M02 · Partial · Show a living system in flight.** Fly to moving planets and stations from different bearings. Distinguish destinations by geology, orbital arrangement, traffic, light and silhouette. Show the same installation from approach, ground and return. Derive transits from local geometry where supported. Compare phone and desktop frame costs with V06. Keep the home eclipse local.

## Shipbuilding and armament

- [x] **Y01 · Done · Build a ship.** From a home shipyard preview two distinct hulls, select propulsion, utility, hardpoint and paint, compare mass, thrust, power and cost. Build from materials, reject incompatible or unaffordable fits without charging and keep the named ship and equipment through refit and offline reload. Compare actual acceleration under equal cargo. [Build test](tests/shipyard.mjs)
- [x] **Y02 · Done · Arm and fly.** Make the equipment visible. Test two distinct fictional weapons, heat, energy, defenses and a peaceful exit. Aim with help and by hand in 3D, disable a drone, take damage and recover. Resume an encounter offline with no duplicated outcome or lost equipment. Verify [keyboard](tests/shipyard-keys.mjs) and [touch](tests/shipyard-browser.mjs).
- [x] **Y03 · Done · Ship history and trade.** [Both founders](tests/register.mjs) can commission Petrel, board either vessel at its berth and recover a traded ship with the same fit, damage, service record, first escort and latest port. The pilot retains contracts and liability. Repeat with [touch offline](tests/register-browser.mjs) and [desktop controls](tests/register-keys.mjs).
- [x] **Y04 · Done · Contracts and pursuit.** [Protect a trader or raid it](tests/shipyard.mjs). Verify that a radio rescue pays the same as disabling a drone. Enlist and resign. Reject raiding in uniform, track wanted status through a flight, escalate from police to Navy and test flight, surrender, restitution and disabling the pursuer. Pay only once per leg.
- [x] **Y05 · Done · Drifting mine.** [Fly the Navy escort](tests/duel.mjs) with manual and assisted controls. Compare impact with a near miss, interrupt guidance and charge, resume after a hit, then complete a rescue without firing. Keep the warning visible on phones.
- [x] **Y06 · Done · Hidden bases.** Discover an unlisted facility through play. Identify its defense in the 3D view. Test a peaceful approach, retreat and hostile response. Retain the discovery and consequences across a return and offline reload. Avoid disclosing it in unexplored charts. [Hush](src/refuge.watt) opens via a radio rescue. [Tests](tests/shipyard.mjs) compare free repairs with permanent lockdown. This is one scripted orbital encounter. Player-built orbital stations remain separate.
- [x] **Y07 · Done · Route security.** Carry [theft at either pad](tests/customs.mjs) into ordinary flight. [Track a visible patrol](tests/intercept.mjs) in three dimensions. Compare police and Navy launches, warning distance, lateral and vertical burns, contact and escape. [Restore a stop offline](tests/dispatch-browser.mjs), surrender, then resume guidance without a second check. [Fly unarmed from Coast](tests/customs-browser.mjs). No incident means no mandatory combat. Jurisdiction is limited to the home corridor. [Evidence](docs/verification.md#y07-home-patrols)

## Decisions and deferred ideas

- [x] **X01 · Decided · Encounters.** Keep inertial flight with aim assistance on by default, manual override and equal payment for radio rescue. [Two builds after reload](docs/verification.md#x01-encounter-controls) produced the same disable outcomes with far fewer assisted inputs. A fixed outcome hid the Cutter repair. Revisit if unassisted trials show unwanted steering or routine encounters stall peaceful trips. Fleets, boarding, siege and tactical ground combat remain deferred.
- [ ] **X02 · Decision · Programming.** Compare configuring recovered software with composing a bounded controller on the ship. Demonstrate versioned permissions, budget limits, distribution, provenance and offline replay. Decide whether an editor, rare synthesis facility or broader software market improves a mission. Live generation stays outside ordinary play.
- [ ] **X03 · Decision · Fictional physics.** Test two seeded law profiles using independent predictions and local calibration. Record whether hidden geometry, unfamiliar dimensions or nested worlds add distinguishable observations and a flight choice. Preserve simpler rival explanations when the evidence cannot decide.
- [ ] **X04 · Decision · Time and realities.** Compare independent offline histories with a limited dated archive exchange. Check causal order, capacity, consent and save isolation. Decide separately on backward travel, time compensation, linked players and traversable realities. No shared timeline is running today.
- [ ] **X05 · Decision · Scale.** Measure terrain detail, memory and frame times during continuous descent. Compare detail levels on mobile while preserving flight and ground geometry. Review walkable interiors, full excavation, city simulation, evolving ecosystems, generational succession and cosmic aging individually against their smaller alternatives. Record a reason and revisit condition for each deferral.

## Round-by-round checklist

Read each line as current behavior followed by the acceptance check.
Round numbers are stable. Use the [recipe and fixture index](docs/round-checks.md)
for exact numerical comparisons.

- [ ] **001 · Partial · Flight and frontier.** Pilots can fly courier, research and relief routes through authored ports. Connect independent settlements to the same supply and knowledge model. A discovery must change a route or offer without a scripted campaign step. ([veil](tests/veil.mjs) · [check](docs/round-checks.md#001))
- [ ] **002 · Partial · Ships, routes and rivals.** Refits, ferry crossings, a launch rail and competing dispatches work. Show a rival reserving real cargo, moving it and changing the next price. Compare two drives on the same paid run. ([passage](tests/passage.mjs) · [check](docs/round-checks.md#002))
- [ ] **003 · Partial · Knowledge and history.** Ports keep different fixes and can reconcile reports. Carry a disputed report between groups. Let provenance and disclosure change a later job while preserving each older account. ([sight](tests/sight.mjs) · [check](docs/round-checks.md#003))
- [ ] **004 · Partial · Science and life.** Two forecasts compete and a null result can pay. Use a repeatable instrument on a second world. Let independent evidence narrow competing life hypotheses and unlock a follow-up. ([survey](tests/survey.mjs) · [check](docs/round-checks.md#004))
- [ ] **005 · Partial · Settlement growth.** Supply choices change the night tram and mill. Let a new resource or route attract a service at a second settlement. Verify its opening, upkeep and decline while absent. ([charter](tests/charter.mjs) · [check](docs/round-checks.md#005))
- [x] **006 · Done · Technology diffusion.** Carry a Kite manual from Kestrel to Haven. Train a fitter, build the jig and supply patches. Compare the same return flight with restricted thrust, a Rook and a serviced Kite. Verify paid fallback when supplies run out. ([workshop](tests/fitters.mjs) · [check](docs/round-checks.md#006))
- [ ] **007 · Partial · Landing sites and bases.** The globe offers Orbit, Coast, Ice and Ridge. Coast and Cape support atmospheric flight, two independent editable outposts and rover collection from the landing site. Three rover maps remember fieldwork. The track, drill, lift and relay have fixed locations. Complete [F01–F05](#next-playable-releases). Return to the exact built footprint from the cockpit after importing the save into a fresh profile. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#007))
- [ ] **008 · Partial · Crews, software and probes.** Lark schedules a satellite instrument. Kio can take limited orders. Connect reusable programs to more than one asset. Transfer a licensed version and prove offline operation, revocation of future assignments and safe fallback. ([campaign](tests/campaign.mjs) · [check](docs/round-checks.md#008))
- [ ] **009 · Partial · Generations and assets.** Command can pass on. Facilities age on local clocks. Hand over an operating facility with people, debt and repair history. Compare inheritance with sale and voluntary departure after the same absence. ([crew](tests/crew.mjs) · [check](docs/round-checks.md#009))
- [ ] **010 · Partial · Contact and computing.** Pell answers signals and Tern has an optical controller. Use evidence from a second culture to interpret a device. Reject an incompatible reading and carry the learned capability to a different mission. ([relic](tests/relic.mjs) · [check](docs/round-checks.md#010))
- [ ] **011 · Partial · Origins, diplomacy and institutions.** Two founders, eight deputy combinations, conditional deeds and crew preferences are available. Separate starting culture, profession and body at creation. Run a charter with its own assets, terms, representation and exit. Exercise F06. ([guild](tests/guild.mjs) · [check](docs/round-checks.md#011))
- [ ] **012 · Partial · Ship traditions and conflict.** Hull compatibility affects Bell. Quiet passage and hailing work. Extend X01 to compare two traditions under the same propulsion, heat and habitat limits. Include nonlethal disable and recovery. ([guild](tests/guild.mjs) · [check](docs/round-checks.md#012))
- [ ] **013 · Partial · Mission generation.** An authored mystery and filtered relay incidents respond to evidence. Generate jobs at two unrelated locations from stock, permissions and evidence. Withdraw a stale job without removing the pilot’s way home. ([relay](tests/relay.mjs) · [check](docs/round-checks.md#013))
- [ ] **014 · Partial · Instruments and sound.** Touch flight, procedural audio, mute and motion controls work. Finish M01. Verify long reports, alternate senses and every expedition action on a small screen with sound off. ([mobile](tests/mobile.mjs) · [check](docs/round-checks.md#014))
- [x] **015 · Done · Shared simulation.** Ship, satellite and observatory compete for one recording slot. A constructed Coast or Cape lab uses that schedule. [Base Ops](tests/base.mjs) compares all three alternatives and checks a single receipt across cockpit, map, local view and reload, including the last tick before dispatch. ([watch](tests/watch.mjs) · [check](docs/round-checks.md#015))
- [ ] **016 · Partial · Inherited WATT.** A recovered controller can run and be copied with limited resources. Track who can run, inspect, adapt and reproduce a program across crews and eras. Keep external inference unnecessary. See X02. ([relic](tests/relic.mjs) · [check](docs/round-checks.md#016))
- [ ] **017 · Decision · Cosmology.** Two fictional environments have distinguishable measurements. Run X03 before introducing a general family of generated laws, hidden dimensions or nested worlds. ([boundary](tests/boundary.mjs) · [check](docs/round-checks.md#017))
- [x] **018 · Done · Feeling a field in flight.** Both pilots can steer through anomalous drift or take another path. Replay manual and assisted crossings and retain equivalent visual cues. ([veil](tests/veil.mjs) · [check](docs/round-checks.md#018))
- [ ] **019 · Partial · Interstellar wilderness.** Wisp changes position with the epoch. Seeded skies and dust appear along selected routes. Find a moving object away from a named route, predict a future intercept and revisit it. Preserve an uneventful route too. ([world](tests/world.mjs) · [check](docs/round-checks.md#019))
- [ ] **020 · Partial · Changing route networks.** A moving receiver and a trade window have timed costs. Join the flight planner to a moving port network. Show how an old fix changes a connection and allow a safe replan. ([drift](tests/drift.mjs) · [check](docs/round-checks.md#020))
- [ ] **021 · Partial · Cultural divergence.** Radio contact changes which practices survive a reunion. Let separate settlements change practices under different contact histories. Make one difference affect trade after reunion. ([flotilla](tests/flotilla.mjs) · [check](docs/round-checks.md#021))
- [ ] **022 · Partial · Cultural memory.** Archive choices preserve or lose decoding context. Recover a custom from two independent sources. Show a different interpretation when one source is unavailable at another port. ([archive](tests/archive.mjs) · [check](docs/round-checks.md#022))
- [x] **023 · Done · Long absences.** Century jumps change a funded or neglected landmark. Retain warnings and distinct clocks. Compare both histories and a restoration after import. ([charter](tests/charter.mjs) · [check](docs/round-checks.md#023))
- [ ] **024 · Partial · Machine ecology.** Tern repairs use finite replacements and inherited control. Link a machine community to an actual supply route. Let an interrupted input constrain production and recovery at both ends. ([relic](tests/relic.mjs) · [check](docs/round-checks.md#024))
- [ ] **025 · Partial · Unfamiliar life.** One Pell reading leaves a mineral explanation possible. Repeated signals change the evidence. Let pilots use the same test to distinguish a slow response from an inert process at an unfamiliar site. Preserve uncertainty after brief silence. ([contact](tests/contact.mjs) · [check](docs/round-checks.md#025))
- [x] **026 · Done · Delayed contact.** Pell accepts repeated references before making an agreement. Retain the inconclusive short wait, a later reply, refusal and an allowed exchange. ([contact](tests/contact.mjs) · [check](docs/round-checks.md#026))
- [ ] **027 · Partial · Different senses.** Mara and Iris receive different authorized cues. Let the pilots combine readings for a decision an individual would need another trip to resolve. Preserve source permissions on shared maps. ([sight](tests/sight.mjs) · [check](docs/round-checks.md#027))
- [ ] **028 · Partial · Alien buildings.** The nursery offers dry and flooded paths. Reuse a habitat layout on a second site. Confirm shared room identity, species-specific access and a viable alternate route. ([garden](tests/garden.mjs) · [check](docs/round-checks.md#028))
- [x] **029 · Done · Living structures.** The nursery can be patched or regrown with different light and material costs. Retain both repairs, verify resource conservation and reopen the passage only after recovery. ([garden](tests/garden.mjs) · [check](docs/round-checks.md#029))
- [ ] **030 · Partial · Technology combinations.** Optical calibration checks power and compatibility. Reuse an adapter between independent technology families. Check heat, energy and fallback with the equipment installed on another asset. ([relic](tests/relic.mjs) · [check](docs/round-checks.md#030))
- [ ] **031 · Partial · Knowledge markets.** Licenses, finite buyers and corrections affect a local story. Let permission, exclusivity and delivery date affect a new buyer’s work and the original seller’s next offer. ([bulletin](tests/bulletin.mjs) · [check](docs/round-checks.md#031))
- [ ] **032 · Partial · Shared projects.** Harbor Light can benefit freight and lose support. Offer a second joint project. Make contribution, access, upkeep and withdrawal enforceable for each participant. ([charter](tests/charter.mjs) · [check](docs/round-checks.md#032))
- [x] **033 · Done · Service resilience.** Service stops when its reserve runs out. Restoration can follow. Recheck alternate supply, exact stop date and preserved history after restart. ([calendar](tests/calendar.mjs) · [check](docs/round-checks.md#033))
- [ ] **034 · Decision · Time travel.** A journey can cost two or 21 local years. Keep differential elapsed time. Resolve backward travel and shared timelines through X04. ([boundary](tests/boundary.mjs) · [check](docs/round-checks.md#034))
- [ ] **035 · Partial · Cosmic aging.** Ashfall, movement and survival choices affect one community. Forecast an environmental limit from the world and epoch. Check evacuation, adaptation and surviving evidence. Defer universal stellar aging to X05. ([flotilla](tests/flotilla.mjs) · [check](docs/round-checks.md#035))
- [ ] **036 · Decision · Linked realities.** A bounded archive exchange observes dispatch and receipt order. Test the independence of saves and the cost of optional contact in X04. ([archive](tests/archive.mjs) · [check](docs/round-checks.md#036))
- [x] **037 · Done · Law signatures.** Local measurements distinguish competing physical predictions. Retain repeatable ratios, alternative predictions and a failed compatibility check. ([boundary](tests/boundary.mjs) · [check](docs/round-checks.md#037))
- [ ] **038 · Partial · Probes and boundaries.** The Seam has two probe routes, a stabilization budget and separate shuttle and world clocks. Run a remote observation through the same contact and equipment rules as a local one. Reject a crossing with insufficient protection or return reserve. ([boundary](tests/boundary.mjs) · [check](docs/round-checks.md#038))
- [x] **039 · Done · Information geography.** Bulletins travel by courier or radio and can overtake each other. Compare three receipt dates and a lost courier. Never display news before arrival. ([bulletin](tests/bulletin.mjs) · [check](docs/round-checks.md#039))
- [x] **040 · Done · Journalism.** The Lantern keeps the original story and its correction. Retain attribution, withdrawal of an affected offer and access to both editions. ([bulletin](tests/bulletin.mjs) · [check](docs/round-checks.md#040))
- [x] **041 · Done · First delivery.** Plain, postponed and private routes restart the furnace once. Preserve the frozen first flight and all three outcomes. S02 measures learnability separately. ([sim](tests/sim.mjs) · [check](docs/round-checks.md#041))
- [x] **042 · Done · Inertial handling.** Manual burns, coasting, matching, assists and override work. Keep stopping predictions and measured braking in agreement at both thrust settings. ([steering](tests/steering.mjs) · [check](docs/round-checks.md#042))
- [ ] **043 · Partial · Orbital navigation.** A drone can intercept a moving receiver in two windows. Fly the player’s ship to an orbiting destination using an epoch, predicted position and burn estimate. Stop acceleration on a missed intercept. ([drift](tests/drift.mjs) · [check](docs/round-checks.md#043))
- [x] **044 · Done · Travel rhythm.** A quiet flight and an optional mail task share the same elapsed ship ticks. Check interruption on important events and dismissal of optional work. ([drift](tests/drift.mjs) · [check](docs/round-checks.md#044))
- [x] **045 · Done · Ship identity.** Refit Peregrine and trade it to the guild. Recover the hull after flying Petrel, verify the dated log, equipment, service due and damage after offline transfer. Interiors remain optional. ([registry](tests/register.mjs) · [refit](tests/refit.mjs) · [check](docs/round-checks.md#045))
- [x] **046 · Done · Crew continuity.** Specialists can join, age on separate clocks or leave. Command can pass on. Keep solo travel possible and preserve the ship and surviving agreements on succession. ([crew](tests/crew.mjs) · [check](docs/round-checks.md#046))
- [x] **047 · Done · Mixed crews.** Two specialists can share an instrument and solo pilots can repeat a trip. Reject double bookings. Recheck both solutions after save transfer. ([crew](tests/crew.mjs) · [check](docs/round-checks.md#047))
- [x] **048 · Done · Delegation.** Kio can act within a cap and receive a delayed recall. Keep an action report. Reject overspending and prevent a recall from changing earlier actions. ([crew](tests/crew.mjs) · [check](docs/round-checks.md#048))
- [ ] **049 · Partial · Joint expeditions.** Kio refuses exclusive terms and offers a joint chart. A delayed recall can affect the outcome. Reuse contributions and publication terms for two independent expedition owners. Resolve a withdrawal while the partners are out of contact. ([crew](tests/crew.mjs) · [check](docs/round-checks.md#049))
- [ ] **050 · Partial · Parallel invention.** Two labs can develop clocks before news travels. Derive the same capability through two different chains of evidence and materials. Preserve independent credit after the labs exchange results. ([watch](tests/watch.mjs) · [check](docs/round-checks.md#050))
- [ ] **051 · Partial · Technology archaeology.** Tern permits diagnosis, repair and copying an optical controller. The core cannot be fabricated. Fabricate a replacement component from a recovered design, fit it and resume a failed job. Preserve the difference between repairing an interface and rebuilding the core. ([relic](tests/relic.mjs) · [check](docs/round-checks.md#051))
- [x] **052 · Done · Historical landscapes.** The ridge preserves or loses the order of strata depending on sampling. Revisit both branches after reload. Only intact layers may support the stronger historical claim. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#052))
- [ ] **053 · Partial · Environmental legacy.** Coring and restoration change the vent’s future energy supply. Carry a dated local change into another service or settlement. Compare recovery with an untreated site from the same seed. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#053))
- [ ] **054 · Partial · Biospheres.** The vent colony loses reserves below its energy threshold. Generate different viable communities from local energy and chemistry. Prevent unsupported growth over long absences. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#054))
- [ ] **055 · Partial · Technology and environment.** The Brine Guild grows filters and lacks launch capacity. Local repair can extend the supply. Derive fabrication and launch options from the environment. Compare two worlds where the same industrial path succeeds and fails. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#055))
- [ ] **056 · Partial · Planet-bound societies.** The guild may decline passage or accept a licensed filter kit. Let another independently developed society initiate an exchange. Test support, refusal and local maintenance after the visitor leaves. ([rover](tests/rover.mjs) · [check](docs/round-checks.md#056))
- [x] **057 · Done · Meaning and agreement.** Repeated radio evidence can secure one bounded consent. Test the intended recipient and use. Reject a broader claim without losing the original agreement. ([contact](tests/contact.mjs) · [check](docs/round-checks.md#057))
- [x] **058 · Done · Local value.** An alloy reserve rules out a payment. A chart license can pay for passage. Keep the reserve intact and refuse a duplicate sale to the same buyer. ([contact](tests/contact.mjs) · [check](docs/round-checks.md#058))
- [x] **059 · Done · Interstellar debt.** A year-nine payment may be confirmed after its due date. Use the contracted clock and reconcile the late receipt exactly once. ([beacon](tests/beacon.mjs) · [check](docs/round-checks.md#059))
- [x] **060 · Done · Rescue networks.** A cache changes survival before a tow. Two claims compete for a pool. Replay with and without coolant. Enforce endurance, arrival and the combined claim cap. ([beacon](tests/beacon.mjs) · [check](docs/round-checks.md#060))
- [ ] **061 · Partial · Failure and recovery.** Linnet can be towed or salvaged. The pilot has separate emergency recovery. Recover the player’s own stranded ship or wreck across a long absence. Carry its losses, debt and usable next job into the resumed career. ([beacon](tests/beacon.mjs) · [check](docs/round-checks.md#061))
- [x] **062 · Done · Navigation risk.** A scan can change whether a crossing meets the return reserve. Preserve all three route margins and verify a detour remains available. ([veil](tests/veil.mjs) · [check](docs/round-checks.md#062))
- [x] **063 · Done · Incomplete maps.** Each observer keeps an earlier estimate of the same moving object. Restore the object after a miss without erasing either observer’s previous fix. ([sight](tests/sight.mjs) · [check](docs/round-checks.md#063))
- [x] **064 · Done · Shared credit.** Separate sightings can coexist before the reports meet. Keep both names and discoverers after delayed reconciliation. ([sight](tests/sight.mjs) · [check](docs/round-checks.md#064))
- [ ] **065 · Decision · Archives across realities.** A finite library channel admits selected records with their keys. Retain the capacity test. Resolve wider transfer between independent histories in X04. ([archive](tests/archive.mjs) · [check](docs/round-checks.md#065))
- [ ] **066 · Decision · Transferable theories.** A transferred relation needs local evidence before a sensor works. Compare the bounded example with generated law profiles in X03. ([archive](tests/archive.mjs) · [check](docs/round-checks.md#066))
- [ ] **067 · Partial · Generated physics.** A displacement distinguishes outward and restoring fields. Generate combinations from a bounded seed. Predict and verify a previously unseen stable point in flight and retain a bypass. ([survey](tests/survey.mjs) · [check](docs/round-checks.md#067))
- [x] **068 · Done · Site-specific production.** Rill production has windows, shift limits and protected brood. Quarry stock depletes. Retain the limits after depletion, a closed season and reload. ([tides](tests/tides.mjs) · [check](docs/round-checks.md#068))
- [ ] **069 · Partial · Trade geography.** Route costs affect a local market and oxygen offers. Have a route closure shift a hub’s viability through actual landed costs and traffic. Restore the route and observe recovery or lasting decline. ([tides](tests/tides.mjs) · [check](docs/round-checks.md#069))
- [ ] **070 · Partial · District evolution.** Lumen Dock supports conversion or new construction. Keep a visible district history as several independent services open, close or change use. Verify that old space and ownership survive redevelopment. ([habitat](tests/habitat.mjs) · [check](docs/round-checks.md#070))
- [ ] **071 · Partial · Habitat resources.** Water, heat and electrical limits constrain a lab. The crew and reef share a finite supply. Apply the same service limits to occupants with different needs at a player-built facility. Allow evacuation or resupply before failure. ([habitat](tests/habitat.mjs) · [check](docs/round-checks.md#071))
- [x] **072 · Done · Moving communities.** A migrating habitat carries people, stores and agreements between meetings. Compare both clocks at reunion and verify continuity of residents, stock and debts. ([flotilla](tests/flotilla.mjs) · [check](docs/round-checks.md#072))
- [x] **073 · Done · Diaspora.** Contact and isolation lead to different reunion terms. Replay a voluntary alliance and a refusal while preserving earlier obligations. ([flotilla](tests/flotilla.mjs) · [check](docs/round-checks.md#073))
- [x] **074 · Done · Adaptation.** A reversible mantle changes access to the nursery. Charge once, preserve identity and keep an unmodified route feasible. ([garden](tests/garden.mjs) · [check](docs/round-checks.md#074))
- [ ] **075 · Partial · Synthetic persons.** Researchers have separate decisions, delayed reports and finite balances. Handle voluntary copying, diverging commitments and succession explicitly. Reconcile memories without merging ownership or rewriting decisions. ([signals](tests/signals.mjs) · [check](docs/round-checks.md#075))
- [x] **076 · Done · Collective decisions.** Three separated vaults can spend distinct shares before replies arrive. Keep local decisions valid during disconnection and verify the combined spending limit. ([signals](tests/signals.mjs) · [check](docs/round-checks.md#076))
- [x] **077 · Done · Different thinking speeds.** A short timeout leaves a slower researcher’s answer unresolved. Test both reply times and allow confidential filing without inferring permission. ([signals](tests/signals.mjs) · [check](docs/round-checks.md#077))
- [x] **078 · Done · Computing limits.** Radiator and power settings constrain a resumable model. Repeat both settings and recover the same job after import. ([habitat](tests/habitat.mjs) · [check](docs/round-checks.md#078))
- [x] **079 · Done · Heat sharing.** A capped heat exchange can leave a backup requirement. Recheck input, losses and fallback consumption after the source declines. ([habitat](tests/habitat.mjs) · [check](docs/round-checks.md#079))
- [ ] **080 · Partial · Infrastructure influence.** Coolant suppliers and a contested deed affect bargaining. Let an independent port introduce a competing service through trade. Reprice the contract without silently transferring authority. ([guild](tests/guild.mjs) · [check](docs/round-checks.md#080))
- [ ] **081 · Study · What to keep.** A plain delivery and optional pulse exist. Scoring uses synthetic examples. Run S02 with new players and record a retain, simplify or remove decision. Run S03 before making delegation central. ([studies](tests/studies.mjs) · [check](docs/round-checks.md#081))
- [x] **082 · Done · The Silent Orbit.** An unresolved signal can lead to contact, repair and a later funded service. Retain a complete courier route and verify that repair alone grants neither coordinates nor research. ([relay](tests/relay.mjs) · [check](docs/round-checks.md#082))
- [ ] **083 · Partial · Story variation.** Five compatible relay situations survive the filter. Generate a second family at another kind of site. Check causes against the local history and keep them stable across reload and discovery order. ([relay](tests/relay.mjs) · [check](docs/round-checks.md#083))
- [x] **084 · Done · Attention and discovery.** Evidence thresholds gate an optional discrepancy cue. Recheck both uncertainty bounds, bookmarking and dismissal without interrupting flight. ([survey](tests/survey.mjs) · [check](docs/round-checks.md#084))
- [x] **085 · Done · Negative results.** A properly measured null result can earn the survey fee. Pay once for valid coverage and leave untested regions unresolved. ([survey](tests/survey.mjs) · [check](docs/round-checks.md#085))
- [x] **086 · Done · Intuitive experiments.** A pilot can commit a prediction and compare an independent reading. Retain both a guided choice and a path requiring no arithmetic. ([survey](tests/survey.mjs) · [check](docs/round-checks.md#086))
- [ ] **087 · Partial · From discovery to equipment.** A team can test a model, reserve plates and build a working instrument. [The Pulse Vane](tests/base.mjs) uses local ore and a contracted specialist at an owned facility. Connect the two-unit parts order to a constructed workshop, move a finished instrument between ships and verify its next reading. ([foundry](tests/foundry.mjs) · [check](docs/round-checks.md#087))
- [x] **088 · Done · Old equipment stays useful.** Repair access changes which of two kits is worth flying. Compare delivered cost including service at both ports and retain a route where the older kit wins. ([refit](tests/refit.mjs) · [check](docs/round-checks.md#088))
- [ ] **089 · Partial · Expedition planning.** The Veil displays fuel, route costs and the effect of a survey. Combine fuel, crew, consumables, equipment and return constraints in one departure preview. Fix a failed margin by changing route or load. ([veil](tests/veil.mjs) · [check](docs/round-checks.md#089))
- [x] **090 · Done · Coming home.** Pilots can pin the tram and compare a century of change. Keep old and fresh reports distinct. Demonstrate both maintenance outcomes and a restoration attempt. ([charter](tests/charter.mjs) · [check](docs/round-checks.md#090))
- [ ] **091 · Partial · Time advancement.** Annual and jumped histories agree for a supply contract. Resolve the calendar range and history budget. Compare fine steps, jumps and mid-save replay with interacting crews, facilities and shipments. Require equal state and event order. ([calendar](tests/calendar.mjs) · [check](docs/round-checks.md#091))
- [ ] **092 · Partial · Causal world generation.** A two-region shipment conserves cargo through a delayed report. Generate shared routes between independently loaded regions. Visit in opposite orders after long absences and compare events, goods and knowledge. ([convoy](tests/convoy.mjs) · [check](docs/round-checks.md#092))
- [x] **093 · Done · Persistent detail.** After extracting 12, recreate the four-site ledger in a new instance and survey in reverse. The result remains 40/18/20/10 with shared edge heights. Fly through the Veil, restore cold while away and return to the exact 512-byte site, two buried decks, depleted crystal, ore and earlier Lark map. This covers the two landing sites. Other interior environments remain F04c. ([quarry](tests/quarry.mjs) · [underground](tests/underground.mjs) · [check](docs/round-checks.md#093))
- [x] **094 · Done · WATT browser engine.** WATT owns simulation and the host handles input, storage and display. Keep the native and guest module identical and replay the pinned saves across render modes. ([link](tests/link.mjs) · [check](docs/round-checks.md#094))
- [ ] **095 · Study · Browser verification.** Replay and scoped line coverage exist. Presented-frame measurements on the reference device are missing. Complete S01 and distinguish measured lines, unmeasured paths and actual frame presentation from callback timing. ([studies](tests/studies.mjs) · [check](docs/round-checks.md#095))
- [x] **096 · Done · Release scope.** The original flight and expanded offline adventure both remain available. Start both versions. Finish the adventure without research management and preserve all endings. ([campaign](tests/campaign.mjs) · [check](docs/round-checks.md#096))
- [ ] **097 · Partial · Careers.** Freight, surveying and fitting share one account and carry obligations. Sustain a third independent career across several locations using the same economy. Allow exit and return without forfeiting open contracts. ([passage](tests/passage.mjs) · [check](docs/round-checks.md#097))
- [ ] **098 · Partial · Consistency.** Two orders cannot spend the same ten plates. Run the same contested order across remote sites and calendar jumps. Check ownership, staff, cargo and causal history with both load orders. ([foundry](tests/foundry.mjs) · [check](docs/round-checks.md#098))
- [x] **099 · Done · Development sequence.** The A–D milestones have comparisons, decisions and recorded versions. Keep the ledger reproducible. Report S01–S05 separately and record which comparisons remain unrun on each release. ([ledger](docs/verification.md) · [check](docs/round-checks.md#099))
- [x] **100 · Done · Consequences on return.** A later shortage can stop the same mill after the player restarted it. Preserve the first restart and stale report until new evidence arrives. Use S04 for player interpretation. ([charter](tests/charter.mjs) · [check](docs/round-checks.md#100))

## Shipped milestones and regression checks

The letters group existing checks by development stage. Checked entries
here record the bounded behavior tested in the [ledger](docs/verification.md)
or [release notes](AGENTS.md). They remain regression requirements.

| Cookbook phase | Current result | Still to verify or extend |
| --- | --- | --- |
| A · Browser engine | Reproducible WATT build, 3D flight, saves and replay | Longer histories and cross-region equivalence, 091–094 |
| B · First flight | Haven to Kestrel, delivery, optional pulse, offline return | Player and hardware studies S01–S02 |
| C · Adventure | Two origins, relay mystery, satellite, recovered program, repeat trips | Independent player choices and recognition, S03–S04 |
| D1 · Research | D01 and D04 cover a workshop, a prediction and a sensor | F03 connects the first staffed surface survey. Ship transfer remains in 087 |
| D2 · Location | D05 covers stock, local maps and access at four sites | Build comparable facilities and test concealment, F01–F05 |
| D3 · Acquisition | D06 covers limited transactions and reservations | Apply the same rules to constructed sites, F06 |
| D4 · Travel | D02 and D07 cover a paid crossing and freight windows | Moving destinations and causal route networks, 020, 043, 092 |
| D5 · Long returns | D03 and D08 cover the local tram, resupply and century jump | Link wider histories within a measured time budget, 091, 098. Run S04. |

The source order comes from `perihelion-development-sequence` and the
round 100 baseline. The first public flight is `285d02b21a068b9d` at
`f915ca1`. Build `aef2c045a59bde68` covered the first adventure.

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
- [x] **C12 · Endings.** Finish independently and through the investigation. Each ending acknowledges decisions actually taken and omits secrets the pilot never learned. Save, resume, keep flying or start over with explicit confirmation. No mandatory grind or countdown.
- [x] **C13 · Avoid dead ends.** Try an empty tank, a missed approach, an expired probe and a refused invitation. Prove both lab choices leave enough for a round trip even without extra freight. Reject unaffordable orders if future upgrades exceed the guaranteed income. Every case offers a way to continue or recover without erasing the campaign. See `perihelion-failure-and-recovery`.
- [x] **D01 · Research access.** Let the pilot fund a lab or base improvement using actual earnings. Show what it changes on a subsequent flight. Check costs, persistence and repeat purchase. A pilot who ignores the facility retains an independent route to an ending.
- [x] **D02 · A distant route.** Preview the destination, time and price before committing to travel. Enforce access, charge once and give the trip positive duration. Restore a mid-trip save and reach the same destination. Leave a route home.
- [x] **D03 · A changed home.** Show a visible consequence of the expedition on return. Compare a save that took the journey with one that stayed home. Changing screens or closing the browser never advances world history.
- [x] **D04 · Manufacturing.** Compare rented and owned research on the same survey. Reserve a team and workshop once, cancel safely, validate a prediction, build a compatible sensor and record the new observation and cost. See `perihelion-research-bases`.
- [x] **D05 · Four-site resource ledger.** Compare orbital, surface and buried sites. Extract 12 at site two of a 40/30/20/10 region. After reload, cache eviction and reversed survey order, expect 40/18/20/10 at the same sites.
- [x] **D06 · Workshop acquisition.** Compare purchase, restoration and construction. Preserve staff choice and existing agreements. Two orders for eight against ten units leave two available and one rejection, even for an unloaded site.
- [x] **D07 · Route windows.** Test entry exactly at opening and rejection at closing. Dispatch 20 from a stock of 100 to a region with ten. A notice moves no cargo. After arrival verify 80 and 30 with none in transit, including a mid-route reload.
- [x] **D08 · Long absences.** Compare yearly steps, event jumps and save/reload. A service spending one unit per year from 30 plus 20 at year 20 stops once at year 50. Add 60 at year 40 and verify ten remain at year 100. Warn before voluntary time jumps.
- [x] **V01 · Modern presentation.** Compare first launch, cruise, approach and totality on desktop and a landscape phone. Resolve text cleanly at display resolution, give the giant a sunlit atmospheric limb and the station moving highlights, preserve depth when turning. Check muted and reduced motion modes. Measure the actual browser display cost.
- [x] **V02 · Still camera.** Pause at a berth and in flight. Pan, roll and recenter without moving the ship or advancing a clock. Export a clean 1280 × 472 PNG from Chrome and compare the resumed cockpit with the original. Check the classic path and high-resolution hull silhouettes. See tests/photo.mjs and tests/far-browser.mjs.
- [x] **V03 · Touch delivery in emulation.** In Chrome touch emulation at 320 × 568 and 390 × 844 plus both rotations, check 44 px flight targets, hold thrust while steering and release on rotation. Complete a signal scan, five-cell delivery, Frontier dispatch and offline reload on the public Site. Run [mobile.mjs](tests/mobile.mjs).
- [x] **V04 · Public identity.** Keep QUEST clear of the bright planet, verify © 2026 Sendanor and info@sendanor.fi on desktop and phone, share only https://sunwake.quest/ and inspect both preview PNGs, Open Graph, large card and VideoGame metadata without JavaScript. Match deployed builds on both domains with [sharing.mjs](tests/sharing.mjs) and [public.mjs](tests/public.mjs).
- [x] **V05 · Virtual controller study.** Probe both public origins, exercise analog input and disconnect with [synthetic controls](tests/joystick-study.mjs), measure one view and document device acceptance tests. Use [Chrome virtual devices](tests/controllers-browser.mjs) to launch with a pad, remap a stick and verify two-handed Quest input, a single trigger selection and pause on loss. The H milestones are proposals.
- [x] **V06 · Local skies.** Compare Haven, Echo, Meridian and the Veil at the same transfer fraction. Only the Haven lane has the eclipse, shadow mix and cue. Verify Lyra’s blue stellar corona, comet parallax and camera roll. Check the unobstructed star in desktop and phone Chrome, then return to the original sky without changing campaign outcomes. Run [starlight](tests/starlight.mjs) and [system views](tests/vistas.mjs) with the campaign saves.

## Release checks to repeat

These marks record previous successful runs. See [AGENTS.md](AGENTS.md)
for individual build IDs, browser versions, limitations and measurements.
Recheck changed behavior for each release. Historical timings and coverage
apply only to the versions measured. Use the [build instructions](README.md).

- [x] **R01 · Campaign regression.** Run `npm test` and the browser suite in README. Exercise both origins, all three endings, a declined mystery, a mid-mission reload and an offline return in Chrome. Check a fresh installation and one upgraded from the first flight.
- [x] **R02 · Replay the full adventure.** Preserve the B fixture unchanged. Add versioned campaign traces with controller inputs, save boundaries and expected transactions. Verify each on browser and Node, then compare state and event history. Run WATTLE tests and record any native/guest difference.
- [x] **R03 · Performance baseline.** After 10 s warmup, reset, coast 15 s and thrust 15 s. Record interval count, p95 and peak allocated Wasm memory. Measure the busiest new scene separately. Keep peak memory ≤32 MiB and report compressed initial assets against the 2 MiB target. Separate callback timing from presented frames.
- [x] **R04 · Test coverage.** Map each critical physics, save and economy rule to a positive and negative test. Report measured line coverage where tooling permits, target 95% for physics and economy, and identify any unmeasured paths. See `perihelion-verification-performance`.
- [x] **R05 · Release records.** Update controls, save compatibility and build instructions in README. Record measurements, WATT limitations and reusable lessons in AGENTS.md. Keep this checklist accurate and commit finished changes in small steps on `develop`.
- [x] **R06 · Public release, repeat for each playable version.** Build from the tested revision. Use the existing public ChatGPT Site and its dedicated source repository. Deploy only the static game in `dist/`. Confirm deployment success and public access, then open [Sunwake](https://sunwake.quest/) and its [Sites address](https://sunwake.jheusala.chatgpt.site/) in Chrome and start a flight. Record the build and verification result.

## Studies and optional devices

[Study protocols](docs/studies.md) cover S01–S04. Sites hosts the game.
The Pi is a proposed low-end benchmark device only. Joystick and VR
experiments used a test adapter. Shipping support and physical acceptance
are open and optional.

- [ ] **Study S01 · Reference hardware.** On a 4 GB Raspberry Pi 4 Model B running 64-bit Raspberry Pi OS and Chromium, run three 640 × 360 traces. Warm up 10 s, reset, then spend 30 s each departing, crossing rings, scanning with navigation and docking. Each run needs nearest-rank p95 ≤33.3 ms across all presented intervals and peak Wasm allocation ≤32 MiB including warmup. Report browser process memory separately. See `perihelion-browser-verification-gates`.
- [ ] **Study S02 · First flight.** Preserve the original trial without campaign additions. Randomize at least 20 novices per arm to plain or pulse delivery, identical instructions, 15 minutes. Score unaided completion with assists allowed and immediate explanation of the restart and its cause separately. Count all assigned, missing as zero. Aim for ≥75% on both plain measures. If either drops ≥15 percentage points with the pulse, simplify or remove it and retest. See `perihelion-core-loop-and-scope`.
- [ ] **Study S03 · Autonomy.** Repeat S02 with new participants for direct versus satellite observation, excluding beacon and crew. Apply the same decline rule. Separately observe three trips and record voluntary continuation, pilot control, repetition and what players believe changed.
- [ ] **Study S04 · Return visit.** Ask returning pilots what stopped the mill, which report they trusted and what the first delivery changed. Record the answer before the new report and after docking. Score whether they distinguish a later shortage from a reversal of the first restart. Retain the dated record in both conditions.
- [ ] **S05 · Earlier economy benchmark.** The proposed three-node timing fixture is absent. If retained, version a 120-second trace with a perishable cargo and two carriers. Measure individual economy updates at p95 ≤1 ms alongside S01 and verify the input restarts production once. Record a decision if this experiment is superseded. See `perihelion-economy-agents`.
- [ ] **H01 · Standard pad.** Navigate, fly, scan, dock, save and resume with a physical standard controller. Unplug during a burn and verify safe pause and neutral reconnect. Follow [the input plan](docs/controllers.md).
- [ ] **H02 · Flight stick.** Calibrate axes, invert pitch, remap buttons, persist preferences and repeat H01 with separate stick hardware. Verify throttle and twist against replay before enabling continuous input.
- [ ] **H03 · VR screen.** Enter and exit a seated virtual screen on a real headset, complete the delivery with tracked controllers alone and recover after tracking loss. Test denial and unsupported devices using [the headset plan](docs/vr.md).
- [ ] **H04 · Stereo flight.** Verify independent head pose, correct parallax and unchanged simulation on replay. Record comfort and achieve 99% on-time frames during three two-minute headset trials covering launch, eclipse and approach.

## Completion goals

- [x] **G01 · Connected adventure.** The [career checks](docs/verification.md) exercised both founders across multiple releases, including departure, return, offline transfer and choices that changed a later visit. This is the scope of the historical pass.
- [ ] **G02 · Whole game.** Close every Partial round and F01–F06, Y01–Y07, M01–M02 with playable evidence or a documented scope decision that preserves explicit creator requirements. Resolve every Decision with a tested comparison, reason and revisit condition. Demonstrate two complete careers from clean starts, one independent and one operating surface, underground and orbital facilities. In each, export, resume offline, recover from a setback and return to a visible consequence. Verify both founders, all retained endings and an older save. Record a clean native and WATTLE build, passing module and Chrome checks, touch completion, measured release costs and a public Sites check. Report studies and optional hardware separately until actually tested. A passing fixture, a deferred proposal or a published build alone cannot close this goal.
