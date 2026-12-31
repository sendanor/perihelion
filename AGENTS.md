# Working on Sunwake Quest

**Feature freeze, 28 December 2026.** Follow the active scope in [PLAN.md](PLAN.md) before older development priorities or journal entries. Finish existing playable features and approved prototypes in the Finish rows, and verify shared behavior on the same candidate. Preserve the approved physical rescue and its separate tug reserve. Hold unstarted features and unapproved alternatives. Review impact and alternatives with the creator before activating or implementing new scope. Preserve the existing R06 checks and independent approval. Documentation and source comments may be maintained directly on develop after verifying unchanged program behavior. Keep functional changes separate.

For each work cycle, set a bounded goal against the existing PLAN IDs. Assign independent modules and their tests to parallel workers in isolated worktrees. Reserve intersecting paths and shared state for one owner. A separate reviewer checks the exact combined commit. Record the base, changes, commands, fixtures, output hashes, timings and remaining conditions. Keep the WATT project frozen.

Use focused controls while editing. Run only one heavy native, guest or browser workload at a time under memory pressure. Share one fresh full R06 run per frozen playable candidate. Recheck changed inputs and every affected gate. Keep human, hardware and independent acceptance separate. Stop at a safe checkpoint when the agreed resource guard requires it and retain exact worktree revisions, pending diffs and evidence.

Follow the [Sprint 2 baseline](docs/sprint-2-baseline.md) and current creator authorization before implementation. The bounded local baseline work on 26 December does not authorize recurring development, a push or a release.

The creator approved standing Sites releases on 27 December 2026 and reaffirmed that instruction on 30 December. Publish every stable playable version to the existing public Site immediately after its R06 checks and independent QA pass. Use the exact approved package. Keep both origins and the public audience. If publication is blocked, retain the verified package and report the blocker immediately. This approval leaves the implementation gates and the restriction on pushing the main Git remote in place.

For station guidance, preserve the [last recoverable tick](docs/station-rejoin.md) and its immediate successor. Check both steering and braking against the same thrust limit. Verify the physical contact surface and manual release separately from the cue. A patrol and an impact can occupy the same warning strip. Check that the warning text fits beside the radio at 568 × 320. A button can still pass a centre hit test while the line below its label is clipped. Compare the whole flight panel on the first frame after a rebound. Waiting for the next 32 ms sample can hide a stale time and speed.

For return comparisons reuse the pinned camp saves. New workshop terrain can change bytes on first opening. Verify actual contact ticks independently of landing range. For offline control captures stage a file once at document start, verify it before Continue and let the next reload use ordinary persistence.

Closing Mayday can retain a 72-byte stock record. Test both a fresh
channel and a completed fuel order before descent. Use a paid citation
at an inactive berth as a negative control. Its outcome is 72 bytes
after the inbound flag and must never qualify the ship for air debt.
Compare the staged input before repacking the active flight.

Check Mist against the drift at reply. At 550 m/s verify the active
pursuit through the rebound. At 650 m/s restore the refusal on both
sides of impact and make a fresh call before expecting contact.
For the browser collision check, generate the moving traffic save
with `node tests/movinghit.mjs --fixtures` as well as the three
approach saves from `node tests/collision.mjs --fixtures`.

For a replacement offer, capture the original WATT meaning, then check
the accepted command and the next drawn rows. Inspect and Send both
use 105. Even a rejected calibration can advance the menu revision.
Measure repeats from physical lift to the next press in CSS pixels.
Compare the stored bytes after a held second press, cancellation and
a third tap. Keep keyboard focus, deliberate choices and stable repeated
commands available. See [accepted offers](docs/verification.md#accepted-offers).

Use the live offer key to authorize input. A family number only groups
related commands. At zero credits, the Seam still has a field selector
but no probe order. Check that the selector can be used twice, and that
ordering a probe cannot also advance the charter to the report date.

Review Terms at Wisp changes only the page. A changed save is therefore
insufficient evidence for a new offer. Check the original receipt, the
actual new rows, the year-19 refusal and the final chair date. Compare
the final booking as well as the balance after a refund. Switching the
trial colour can leave the same balance. See [crew consent](docs/verification.md#workshop-refunds-and-crew-consent).

Test a refused purchase from two initial states. Immediately after
reserving plates, the original press still protects the replacement
refund. Reload an already reserved save to remove that earlier press.
Only the second setup isolates whether the refusal itself blocked a
valid refund. See [the two timing controls](docs/verification.md#independent-review-of-the-combined-package).

Check a pending file read before passing any bytes to WATT. Returning
to the same menu can leave its scene number and the checkpoint unchanged.
Hold one real file read, exit and reopen the menu, then finish the read.
Verify the paused export and reload separately. See `tests/import-order-browser.mjs`.

Bind pending choices to the buttons that own them. Moving Back out of a
scrolling list also moves it outside the list's focus listener. Hold an
order, focus the pinned return and release. Check the visible focus,
unspent balance and exact cold save. Phone titles hide the canvas, so
verify WATT's unreadable-save warning on the visible page as well.

At 568 × 320, exercise the upper edge of Thrust and the upper right of left
Roll with Repeating Pulse and a save warning together. A centre tap missed
the overlap on Roll. Verify the input recipient and the fuel or bank
change. For two tabs, check the exported approach and the saved receipt
separately before replaying either. Both can end with the same balance.

When a signal panel closes, compare the next press at the old coordinates
with a new press elsewhere. Read the autopilot mode at the third press
and compare the saved flight to one decision at the same tick. A single
frame of bank or braking can cancel guidance for the entire approach.

Check Tab from the page itself after replacing a menu. The journal
preview and the native button must indicate the same choice. Avoid
returning a Set deletion from a DOM keyup handler. An unheld key can
return false and cancel the browser's Space activation. Include a
held key whose first repeat lands on the newly focused button.

At Restart, keep an existing delivery in the slot. Hold the second
contact for half a second and tap again just after release. Also test
pointer cancellation. A timer that starts at press can already have
expired by the time the third tap lands. Check the original file after
a cold load and exercise a deliberate new pilot choice separately.
From Settings, keep focus on the same action when its value changes.

Sunwake Quest is the game. Perihelion is the project and recipe name. Echoes of the Ring
is the first playable journey. This repository is a public demonstration of
AI-assisted game development in WATT for the web. Keep code, comments, diagnostics
and documentation in English. Use concise replies (the user's caveman skill).
Keep persistent artifacts readable. Never include tokens, private drafts, local
absolute paths, agent conversations or machine credentials.

## Decisions and workflow

- On 2026-12-21 UTC the creator requested the game in this repository, then
  ChatGPT Sites support and a completion goal. This supersedes the older design
  hold for building this game. The Cookbook program itself still lists approval
  as pending. Do not edit or publish the author's drafts without instructions.
- Work on `develop`. Make small local commits as pieces are finished and tested.
  Check the branch, diff and status. Preserve unrelated work. Leave pushes
  to the main Git remote to the creator unless requested.
- The creator gives artistic freedom over the name, game and implementation.
  Cookbook ideas guide design. Keep the final direction of real 3D spaceflight
  with inertia, depth and scale in the spirit of Frontier. Avoid overhead
  arena combat and copying existing assets. Use WATT and Wasm performance
  to make the view, sound and controls feel connected.
- Work by module. The creator encourages parallel workers with isolated Git
  worktrees and WATTLE disks. See the adjacent WATT project's
  `docs/develop-toolchain.md`. Use a separate disk per worker and one client per
  disk. Review changes and integrate on develop. Keep the compiler checkout
  untouched. Never put credentials or host Git state in a disk.
- Keep orbital rendering quality as the reference for every environment,
  including ground installations and caves. Follow M03 for each playable
  site. Compare like-for-like routes, silhouettes, geology, construction
  detail, light and materials with labels hidden. Preserve distinctive
  landmarks through motion, approach, building, driving and close views.
  Use original visual designs. The creator cites the regional variety of
  X-COM. Compare two regions and another planet, then retest HUD legibility,
  motion and frame costs on desktop and both phone orientations.
- Use the WATT guide and adjacent WATT checkout, especially
  `docs/writing-watt.md` and the implemented profile in `bootstrap/seed.md`.
  Document actual compiler limits and reproducible suggestions for WATT.
  Keep a clean native build and test in WATTLE when supported.
- Use the Sites skill for hosting. Keep the browser build static, local-first,
  independent of Studio and WATTLE. **Publish each ready, QA-approved playable version** to
  the existing public [Sunwake Quest Site](https://sunwake.quest/).
  Retain its [original Sites address](https://sunwake.jheusala.chatgpt.site/)
  for existing local saves. Never redirect away from a player's only copy.
  Check the current audience, retain public access and use the dedicated Sites
  source repository. Deploy only the static game in `dist/`. Confirm the
  deployment succeeded and verify the live game. Documentation-only commits
  and unpublished experiments do not constitute a new playable version.
  Under R06, freeze the newest ready alpha instead of waiting for a later
  feature branch. Require fresh full regressions with SUNWAKE_CACHE=0,
  matching pinned compiler and artifact digests, independent review of
  the combined candidate, and browser, save and offline upgrade checks.
  Package against the last verified public dist. Check the actual archive,
  preserve the audience and both origins, and sync only the dedicated Sites
  source. Verify succeeded, anonymous launch and offline resume on both URLs.
  Record the source revision, deployment, release notes and evidence. Keep
  research and hardware gates separate. Never push the main Git remote
  as part of this workflow.
  Use Chrome to inspect visuals and test real input, storage and offline behavior.
- The creator wants optional radio exchanges between stations and ships.
  Normally request docking and inhabited landing clearance. Keep physical
  readiness independent, allow a deliberate breach and apply its visible
  consequence once on arrival. An inhabited planet normally requires permission even in a remote area. Resolve exceptions from the actual touchdown location. Separate a reply from a request, and ambient traffic from a directed call. Silence or diversion alone is legal.
  Preserve rescue and peaceful routes. Follow AT00–AT06 in [open work](PLAN.md) and [verified records](CHANGELOG.md).
  Offer undocking without a destination. Mayday is a call for help only.
  Simulate in-world radio even offline. Neither contact nor rendezvous
  authorizes service. Require specific player approval after showing
  cost, effect and ETA for towing, local repair or compatible fuel.
  Recheck responder equipment and stock at delivery.
- For [Wisp](docs/wisp.md), resolve world identity from the staged campaign
  and flight tag on import. The home sphere can have the same XYZ. Preserve
  its survey data and legal history, even on a manual polar touchdown.
  Verify the fixed marker after cancelling Free Pin and both sides of
  the delayed burn on a far-side flight.
- Closing the tow receipt clears its address. Check the exact stationary
  mooring, prior tow count and full or depot-limited emergency ration when
  testing local-first cycling. An identical state has no provenance bit.
  Never auto-select, start guidance or infer permission from a refill.
- Keep both surface pins on the same solid moon. The ringed giant and
  the two moving stations need distinct identities. Compare one tick in
  the [nearest known common frame](docs/system-frames-v2.md). Never
  substitute lane arrival ports 0 and 2 for approach legs 3 and 1, or
  use the planner’s index 0 as a destination in the physical resolver.
- Compare the first manual and guided arrival writes before another tick.
  Use the [charter arrival cases](docs/charter-arrival.md) in both directions.
  Running the entire frontier update on a button press would age unrelated
  services. Keep the date already stored on an old approach.
- Keep the transfer planner’s Return Orbit (index 0 and the legacy
  home_state API) distinct from a lane berth or a player preference.
  The same navigation receipt can close to different lane ports. Check
  the actual port, contract and permission, then [restore and cancel
  the plan](docs/return-orbit.md) before comparing the final approach.
  Compare the displayed return total against both actual impulse debits.
  A zero extra reserve on the final leg does not make that leg free.
- Keep one-key and one-tap target cycling accessible in active flight.
  Maintain real velocity, position and fuel when retargeting. The creator
  requires gravity from all physical bodies, especially passing moons.
  Apply the same mass-dependent 3D field to prediction and flight. Validate
  GR01 and GR02 separately from the original one-primary transfer model.
- Keep manual steering and engine holds continuous when touch and keyboard
  are combined. View, Wide, Look and Fullscreen use the same guard. Verify
  browser exit, blur and rotation in tests/helm-browser.mjs. Use signed
  camera depth for reticles. A projected coordinate of -4096 is possible
  for a forward contact. Keep hazard and radio cues ahead of directions.
- Keep every new game action usable without a keyboard. Test thumb reach,
  simultaneous contacts, pointer cancellation, rotation and offline resume.
  Keep WATT authoritative for actions, steering curves and simulation ticks.
  In portrait Wide, compare the actual projection after a change of
  controls and rotation. Freeze the animation timestamp while permitting
  redraws. A frozen canvas alone hides stale camera settings.
  Review the phone layout in both orientations at 320 and 390 CSS pixels
  on the shorter side. Keep the name clear of the sunlit planet.
- License Sunwake Quest under [FSL-1.1-MIT](LICENSE). Each version gains
  the MIT license on the second anniversary of its own availability. Keep
  the official license in the repository and distribute it as `license.txt`
  with the public build. Begin every WATT source file, including generated
  modules, with these lines. The build checks the headers under `src/` and `tests/`.

  ```watt
  ;; Copyright Sendanor <info@sendanor.fi>
  ;; SPDX-License-Identifier: FSL-1.1-MIT
  ```

- Preserve © 2026 Sendanor and info@sendanor.fi on title, pause and settings.
  Keep canonical links, static metadata, structured data and share URLs
  on https://sunwake.quest/. Never put a save or query string in a share.
  Keep the canonical game entry in [sitemap.xml](https://sunwake.quest/sitemap.xml)
  and advertise that URL in robots.txt. Verify both crawler files and both
  social images with JavaScript disabled.
- Use [controller experiments](docs/controllers.md) for feasibility checks.
  Track emulation and physical acceptance separately in PLAN.md.
- Keep [PLAN.md](PLAN.md) as a flat checklist of started work with stable IDs
  and the full testable definition of done. Keep one `TODO(ID)` at the
  responsible function or nearest test per row. Include existing prototypes,
  test work, and outstanding device and player checks. Keep unapproved
  extensions explicit. Only wholly unstarted rows belong in
  [BACKLOG.md](BACKLOG.md), each with one `HOLD(ID)` at its intended location.
  Record partial evidence separately. Move fully verified work from the
  plan or any backlog to [CHANGELOG.md](CHANGELOG.md) with its ID, anchor,
  acceptance text and evidence. Retire the marker and update all incoming
  links, including the [primary round mapping](docs/round-map.md).
  Step through the plan in small iterations,
  merge tested modules into `develop` and update it alongside this file and
  README. Exercise the game yourself in Chrome, including manual flight.
  Separate measured results from plans.
  Record versions, fixtures, invocation, control, expected and actual outcomes,
  gaps and decisions. Never report a gate as passed on the strength of a screenshot.
  Treat each iteration as a chance to learn. Save practical lessons here,
  including failed ideas, measurements and how to reproduce the result.
  Offer portable techniques as new tested Code Cookbook recipes for review.

## Recipe map and priority

In Code Cookbook look up the author's **revisions** with tag `perihelion`.
Unpublished entries need both slug and revision ID in get_recipe. Read
`perihelion-game-design`, `perihelion-100-iteration-design-program`,
`perihelion-design-baseline-and-readiness` (round 100) and
`perihelion-development-sequence` first. The latter replaces the early roadmap
order. Preserve alternatives and distinguish hypotheses from accepted decisions.
Follow specific recipes for work in each area.

1. `perihelion-development-a-browser-engine` covers the deterministic engine.
   Consult `perihelion-watt-architecture`, `perihelion-minimal-engine-contracts`,
   `perihelion-world-generation`, `perihelion-verification-performance`.
2. `perihelion-development-b-first-flight` covers the playable delivery. Consult
   `perihelion-first-fifteen-minutes`, `perihelion-flight-feel`,
   `perihelion-orbital-navigation`, `perihelion-interface-and-visual-language`,
   `perihelion-audio-and-atmosphere`, `perihelion-core-loop-and-scope`.
3. The creator requested the complete adventure, smoother controls and a more
   spectacular sky after the first public release. The earlier request to hold
   C no longer applies to this game. `perihelion-development-c-adventure`
   guides The Silent Orbit. Keep both origins directly selectable. Preserve
   discovery, consent, satellite programming and the independent career.
   All three endings and a playable return home complete the first adventure.
4. `perihelion-development-d-expansions` informs the lab, Lyra gate and
   changes during a long absence. On 2026-12-22 the creator asked to continue through the full
   100-round design. Audit each round against working behavior in PLAN.md.
   Build D1–D5 as playable choices. Include later systems and preserve open
   alternatives explicitly. Do not equate any single story ending with
   completion of the full game. Keep external studies separate. Preserve the original
   B revision for those studies. Public releases do not establish study results.

## Design and engineering invariants

- Give the pilot agency. Observe, choose, fly, act, see the lasting consequence,
  decide whether to return. Favor coherent fictional science, mystery and moments
  of wonder like the interactive eclipse at wattlang.site/demos. Use original
  visuals, modern lighting and crisp instruments. The creator explicitly
  asked for contemporary graphics. Keep classic bitmap output optional. Protect the flight view. Provide keyboard
  and pointer actions, pause, visual equivalents to sound and adjustable cues.
- WATT owns the simulation, commands, interface state and 640 × 360 RGBA8 software
  rendering. Aim for 95–99% of handwritten game source in WATT. Keep host code
  limited to browser capabilities. No mandatory account, external inference,
  installation or server simulation for the game. Keep AI terminology out of the
  fiction. No live generation in A–C. Technical docs should disclose AI assistance.
- Pin versions and units. Use 1/60 s ticks. Warp changes ticks per interval,
  never the step size. Pause on suspension and discard elapsed host time.
  Separate heading, velocity and target-relative motion. Manual and assisted
  flight share mass, thrust, fuel, heat, power and docking limits. Allow cancel,
  coast and velocity matching. Test coasting and braking at 100 m/s with
  5 and 2.5 m/s² (20 and 40 s, 1000 and 2000 m).
- Keep stable sites, trajectories, resource transactions, observations, scheduled
  events, agreements and facilities. Separate authority, dated observations and
  presentation. Hide unseen facts even through assists or audio. Commit once in
  tick, priority, sequence and ID order. Keep pending work and the full committed
  prefix across reloads. Reject invalid inputs atomically.
- For B, two stations orbit one giant. One ship carries five missing inputs.
  Ship, station and consumed counts must progress (5,0,0), (0,5,0), (0,0,5).
  Restart production and settle once. Preserve that result on retries and return.
  No ordinary countdown. Optional survey pulse permits scanning, delaying,
  dismissal, private retention and disclosure. Both beacon and relay fit.
  Do not reveal an answer. Preserve a plain variant with identical delivery.
- Keep save export/import, corruption and version checks, and offline recovery.
  Cache a complete version before activating it. Verify interrupted updates leave
  the old version usable. Warn that browser storage can be evicted.
- Distinguish the relative motion already achieved from permission to
  issue a drive command. At zero air the ship can still coast in
  formation. Keep contact locks usable, mark guidance unavailable,
  and test the last air tick and the first isolated tick after restore.

## Evidence before expansion

Use focused tests while changing a feature. For each frozen playable
candidate, coordinate one fresh full acceptance run between development
and independent QA. Share one record with the exact source and base build,
toolchain and runtime versions, settings, fixture hashes, commands in order,
exit status, elapsed time, logs and output digests. QA verifies that
identity, samples the behavior independently and reproduces risky cases
and failures. Preserve failed attempts. Resume interrupted checks from
verified inputs where possible. A change to a relevant input invalidates
the affected evidence. A changed playable candidate still needs the full
R06 gate. Documentation alone needs a diff and impact check. Keep distinct
runtime, coverage, device, user and public upgrade checks separate.

When any step takes minutes, start a lightweight parallel investigation
from the existing logs. Coordinate with anyone already investigating it.
Record the dominant measured cost, uncertainty and a concrete improvement
to test. Keep delivery moving. Capture missing phase times on the next
required run. Compare before and after with the same inputs, conditions
and acceptance checks. Count overlapping and nested processes only once
in wall time. Keep real-time flight and offline activation waits intact.

Run `npm test` and browser verification documented in README. Keep adjacent WATT
tests, independent tests and a deliberately wrong expectation as a negative
control. Aim for 95% critical physics and economy line coverage where measurable.
Validate browser and second runtime reports separately against
`tests/fixtures/orbit-transfer-01.json` before comparing exact SHA-256 state
and event hashes. Include six versions and seed, save then immediately reload
at tick 30000, warp 2 at 60000, restore 1 at 90000, finish at 120000. Markers
are post-drain operations, never domain events.

Run `npm run lint:source` on unmerged sources in addition to the compact
release tests. Use `SOURCE_WATT` for the newer style checker. The pinned
release compiler has its own role. Strict lint on packed units omits
source documentation. Add meaningful English contracts near functions,
including units, memory ownership and error cases, and named tests for
pure rules. Check state transitions with actual commands and cold reloads.
Avoid default getter tests whose only purpose is hiding diagnostics.
Remove resolved entries with `npm run lint:source -- --prune`. Do not
allow a new name because an unrelated function became clean.
Review duplicate computations by physical meaning and units before
sharing a helper. Keep independent test calculations separate.

Follow `perihelion-browser-verification-gates` and `perihelion-demo-roadmap`.
Keep 30 s diagnostics distinct from the full B benchmark. Target Raspberry Pi 4
Model B 4 GB, 64-bit Raspberry Pi OS, Chromium. Three runs each warm up 10 s,
reset, then measure 120 s (30 s each departure, rings, active scan with navigation,
approach and docking). Every run needs nearest-rank p95 ≤33.3 ms across all
consecutive presented intervals and peak allocated Wasm memory ≤32 MiB,
including warmup. Report browser memory separately. Aim for ≤2 MiB initial
compressed assets.

Randomize at least 20 novices per arm, 15 minutes each. Count everyone assigned,
missing outcomes as zero. Score unaided completion and immediate explanation
of production restarting because of the delivered input separately. In-game
assists are allowed. Aim for ≥75% on both plain measures. If either declines
by ≥15 percentage points with the signal, simplify or remove it and retest.
Retain the observation benchmark. Never substitute automated play for this study.

## Flight development journal · 2026-12-21 UTC

- **One camera gives the scene depth.** Compare [the earlier painted orbit](docs/orbit-study.png)
  with [the actual eclipse](docs/eclipse.png). Turning exposed the limitations of
  a single background. Give stars direction only, intersect rays with the giant
  and rings, and transform nearby vertices relative to the pilot. Use one basis
  for instruments, sky and models. Clip faces at one metre before dividing
  by depth. Interpolate reciprocal depth to avoid cracks in the docking tunnel.
  Test handedness and orthogonality on compound rotations. See
  `tests/camera.mjs` and the standalone `sunwake-watt-3d-camera` recipe
  submitted to Code Cookbook for review.
- **Let the player control the spectacle.** Tie obscuration to progress through
  the route. Apply it to the whole view and music even when the sun is behind
  the ship. Keep the pointer-driven observatory independent of the save. Show
  the cost of each maneuver and leave the pilot free to coast through totality.
  The return trip should reward looking in the opposite direction.
- **Profile individual layers.** An 8 m grid and eight-tick epochs for the
  distant sky reduced median Wasm frame time from 15.84 to 8.04 ms in a
  development comparison before adding the spiral. Node 24, 456 samples,
  first 24 frames in each 240-tick window across 4,380 assisted ticks,
  calling frame(0) after update(0). P95 fell from 19.32 to 17.32 ms.
  This excludes the browser. Always invalidate on rotation and viewport
  changes. Restore the exact eye for meshes. Do not quantize the simulation.
- **Test recovery by breaking things.** In a scratch copy of flight.watt,
  changing the 1000 m expectation to 999 made the native test fail as expected.
  In Chrome, serving a 503 for the next release's Wasm made the candidate
  worker redundant. The previous release started offline. The repair
  waited for both old tabs, retained the exact save and left an unrelated
  cache untouched. Check the eight cached requests by URL. The browser
  manages sw.js separately. Run `node tests/update.mjs` with the browser
  dependencies in README.
- **Give each worker a contract.** Isolated worktrees and WATTLE disks allowed
  parallel development of dynamics, rendering, sound, host and replay.
  Agree on offsets, units, axis conventions and exports first. Test sentinel
  bytes around writable regions and compare output samples across compilers.

### WATT tooling feedback

1. Pure `import-source` functions with distinct scalar units and adjacent
   examples worked well for the flight solver. Stateful modules need access
   to one memory. Currently `scripts/build.mjs` joins module bodies and
   removes redundant standalone memory declarations. Checked shared-memory
   imports or a compiler-supported include with original source locations
   would remove this step. For example, formatting cockpit.watt alone lacks
   the globals defined by the other fragments. Check the assembled entry.
2. Named data blocks with computed offsets and static overlap diagnostics
   would help with strings, music buffers and the framebuffer. Today a longer
   string in a data segment can overwrite the next label. Verify in Wasm.
3. Keep the guest compiler and native CLI independently testable. A guest
   command to compare named memory ranges after fixed inputs would make
   pixel, audio and replay checks easier without a custom Node host.

### First public build evidence

Release `285d02b21a068b9d` used the adjacent WATT 0.1.0 development checkout
at HEAD `4fc5124a` with local changes. Native and WATTLE game builds matched
byte for byte. The module has zero imports, 31,466 bytes on disk and fixed
4 MiB memory. All five static files total 519,293 bytes before compression.

`npm test` passed. Node 24.24.0 and Chrome 159.0.8154.112 matched both fixture
hashes at tick 120000. Both use V8. The local browser test completed a flight
offline, scanned, transferred, reloaded, exported, rejected a truncated save
and reimported. The public Site loaded in Chrome. Local headless Chrome on
x86-64 Linux, 10 s warmup followed by 15 s coast and 15 s thrust, yielded
1,785 animation callback intervals, p95 16.7 ms and max 83.3 ms.
These intervals measure callbacks only. Raspberry Pi presentation timing,
critical line coverage, independent engine replication and novice outcomes
remain unverified.

## The Silent Orbit · 2026-12-22 UTC

The public Site advanced through controls and vistas `73e7f4c8d9e50aaa`,
the campaign `ea1771902f260ad9`, the offline redirect fix `45782e16c170889d`
and dated records, freight, rescue and docking cues `aef2c045a59bde68`.
The last build at game revision `4941f3b` completed the playable goal.
Later test and documentation changes left all six release files identical.

### What changed after flying it

- The old angular steps made fine corrections difficult. Keep fractional
  attitude in 1/1024° units and round only the display. A one-tick impulse
  moves 0.375°. Held input reaches 90°/s and release damps in 12 ticks.
  Latch taps between frames. Start a drag at the press point, ignore four
  pixels of jitter and use a quadratic response. Reuse the same attitude for
  thrust, the camera and guidance. In the manual run a rounded speed could
  suggest capture too early. Ask the same WATT docking predicate for READY
  and capture, including roll and fractional degrees.
- Preserve the eclipse as a navigable place. Draw a distant nebula in strips
  while in menus and reuse it across frames. Cache the distant sky separately
  from the nearby moving ships, individual station models and lights. Test
  rotations, sector changes and the light during the jump. Keep the original
  AI-assisted portrait atlas separate from the procedural flight renderer.
- Distinguish the old record, a present response and observing the habitat.
  Only the tide chart can be shared. Lark v1 is a recovered, bounded WATT
  function with two configurable schedules. The player can take over manually.
  No external binary loading. The ship validates exposure and owns the camera.
  Timestamp exposure and receipt 120 ticks apart. Keep retries available.
- Long trips revealed depleted power. Recharge at shore, offer a tow for a
  dry tank and retain cargo. A repair uses two of three spares independently
  of the five cells. Twelve earned credits cover a 4 or 8 credit laboratory
  plus the 2 credit round trip. Freight adds 3 per completed return. The
  journal keeps milestones, the latest freight receipt and total run count.
  Each 420-tick passage advances history by 12 years, including after reload.
- Chrome failed offline on Sites when the service worker replayed a redirected
  response to a navigation. Sites redirects index.html to the scope root.
  Cache that canonical root directly. Test a redirect, a failed candidate
  update, and a real offline reload on the deployed host.
- v3 wraps the v2 flight stream with a checked extension for the voyage and
  steering. Validate the candidate before promotion. Preserve legacy events
  and leave unknown dates blank. The build now checks positioned UTF-8 data
  blocks for overlap. Native named data and collision diagnostics in WATT would
  help here. Additional exports in a test-only module let tests inspect the
  actual credit formula and try duplicate commands without a shipping debug API.

### Release evidence and coverage map

Follow [README](README.md) for all commands. Rebuilt clean Git archives of
the game and WATT revision
`4fc5124a4a65cf61aa442a327a5b776710314864a0a9c3a0ed641eb210ae98bc` with
Rust 1.98.1, vendored dependencies, `cargo build --locked --offline` and
`npm run build`. All six files matched. WATTLE and the native CLI produced
the same 60,141-byte zero-import Wasm with SHA-256
`e3d1c197100cf0f3653f296420ebd6745fcf6180a7634041b8681a4555460d70`.
Guest tests passed. Recheck the guest using
`GAME_WASM="$disk/files/sunwake.wasm" node tests/campaign.mjs`.

| Rule | Positive and negative evidence |
| --- | --- |
| Dynamics and docking | Adjacent flight tests and sim.mjs cover braking, coasting, resources, allowed capture and rejection. steering.mjs checks impulses, damping, off-axis thrust and the fractional capture limit. |
| Delivery and history | sim.mjs and replay.mjs check conserved cells, one settlement, retries and the original tick 120000 hashes. |
| Saves | migration.mjs, recovery.mjs and upgrade.mjs cover v2 import, v3 turns and invalid length, checksum, controller, stock, charge, ending and consent. |
| Controller | Adjacent schedule tests cover version and budget. campaign.mjs and recovery.mjs cover both bands, manual control, rejected exposure, duplicate commands, expiry and retry. |
| Economy and time | recovery.mjs checks repeated freight, reload, duplicate purchases, both labs, fares and rescue. campaign.mjs pins four complete save hashes including history, lab and travel state, private and shared outcomes and the courier route. |
| Browser | browser.mjs, manual.mjs, expedition.mjs, update.mjs and public.mjs exercise input, caching, failed update, transfers, independent profiles and the live Site. |

`npm test` passed. Chrome 159.0.8154.112 and Node 24.24.0 agreed on the
first flight and all four campaign traces. Both use V8. The manual Chrome test
reads the actual cockpit glyphs. It braked from 130 m/s, reached the dock at
5 m and displayed 0 m/s, then verified assisted recovery with landscape touch
at 844 × 390. The offline expedition exported at Echo, resumed in a second
profile, reloaded mid-survey and reached the Pathfinder return after 24 years.
A clean Chrome profile loaded the exact public module, flew Iris and resumed
offline. The original build's exported save retained cargo, signal and events.

Headless Chrome on x86-64 NixOS Linux, 640 × 360, 10 s warmup, reset,
15 s coast and 15 s burn yielded 1,782 callback intervals with p95 16.8 ms,
maximum 33.4 ms and 1,800 ticks. The 420 unpaced jump draws including
putImageData had p95 11.5 ms. Fixed Wasm memory was 76 pages or 4.75 MiB.
Six files totaled 1,093,863 bytes, about 1.06 MB as a gzip archive.
These are local callback and drawing measurements. Presented intervals on
the target Pi, independent engine replication, novice trials and WATT source
line coverage remain unmeasured. The test map gives examples and does not
establish the 95% target.

### Kestrel Charter · 2026-12-22 UTC

The full design remains the active goal. PLAN.md gives its acceptance checks
including G01, G02, V01 and all 100 round references. Judge completion by observable
behavior. In particular, keep the first adventure, the full game, exploratory
comparisons and external playtest results distinct. The creator asked for
modern visuals in WATT. Compare screenshots and frame timings after each change.
Favor light scattering, actual geometry, motion and crisp instrument text.
Retain the small software buffer and the optional original glyph path.

Release `5c89881daf27e8bc` at `e1150bc` is public. Native and WATTLE builds
matched (87,120-byte Wasm, 82 pages). npm test and the guest charter replay
passed. Chrome 159 passed the public offline charter trip, legacy upgrade on
retry, failed-update recovery, both replay fixtures and the first delivery.
One local file-picker wait timed out before the separate successful retry.
Use the README tests. The former 640 × 360 glyph reader runs on the classic
display. Test the default 1280 × 720 compositor separately. WATT queues
bounded text runs, copying temporary number strings at draw time. Avoid
drawing labels that a later opaque panel would cover, since the text pass
runs last. The standalone render cost for the new atmosphere increased by
about 1.2 ms at p95 (120 warmed samples, varying direction and position).
The new model lighting added about 1 ms at p95 (400 samples over one leg).
Those are Node component checks, excluding browser presentation.

- D1/D3. foundry.mjs compares renting, building, repair and transfer.
  Reserving 8 plates out of 10 leaves two. A second order fails, including
  after unloading. Cancellation before sampling returns the fee. The first
  observation costs one credit. A second buoy tests a prediction. A completed
  compass consumes power, adds heat and earns two credits on a good pass.
- D2. quarry.mjs checks adjacent terrain samples and the 40/18/20/10 ledger.
  charter.mjs restores the coastal harvest, active work and plate order through
  the shipping save path. A site permit models access. Per-observer discovery
  of buried structures remains open.
- D4/D5. convoy.mjs tests window edges and receipt delays. calendar.mjs and
  charter.mjs compare annual steps, a jump, and a year-20 restore through
  years 50, 100 and 110. A time jump advances a finite service and route
  manifest. The charter clock is bounded at 999 local years. It is separate
  from ship ticks and supports five dispatches. This does not establish
  unrestricted time or history scaling.
- Round 100. Only a charter freight arrival triggers the later shortage.
  Keep a dated report until docking, inspect the supply record to learn the
  timing, then spend four ore to restore production. The original delivery
  remains settled. The test checks the record and retry. A player's ability
  to explain the two events remains unmeasured.

## Surface release · 1db98ff5bc990bb8

Published from ce6931e. Chrome 159 checked the exact public Wasm, launch,
offline import of a v3 berth, the coast rover, reload after collecting a
sample, return, ship purchase, shipment and flight. Native npm test passed.
WATTLE matched the native Wasm and ran charter, refit and rover checks.
Assisted outbound and return ticks were 4109/4109 for Cutter, 3980/3980
for Rook and 3827/4257 for Kite with no service. Keep both legs in the
comparison. A faster hull can be slower away from its service network.

The HD display test measured 1,724 browser intervals over 30 s after warmup,
16.8 ms p95 and 50 ms maximum on this host. These are callback intervals,
not hardware certification. Confirm that terrain and samples survive a cold
start. Validation belongs to the module that now owns each byte, including
bytes reassigned from the quarry reserve to the rover.


## The Veil · d7daa92fca5e8274

Published from b26b3e0. Native npm test passed. WATTLE compiled identical
124,020-byte Wasm and ran the embedded suite plus tests/veil.mjs. Chrome 159
verified the exact public binary, offline import, reload during a ferry crossing,
a 35 s forecast, the two buoy readings, first contact and return to Kestrel.

- The UI career in veil.mjs completes five expeditions including three Pell
  visits, a Wisp crew and an unnamed world over 11 years. It resumes both
  legs of every ferry trip and flights cold. The v5 extension starts at the
  v4 length and uses a separate staging buffer. Keep v2 to v4 import and
  reject malformed v5 records without affecting the active career.
- Rounds 025/026, 055, 057/058. contact.mjs checks silence, two references,
  chart rights, refusals and vent monitoring. Local press capacity bounds
  self-supply. We model one submerged community, not an entire tech tree.
- Rounds 046–049. crew.mjs compares specialists with two solo passes,
  checks departure and succession, four results with spending limits and
  signal delay. Additional origins and social consequences remain open.
- Rounds 062, 067, 084–086 and 089. survey.mjs checks signed off-axis
  forces, ranges, dismissal, both predictions and one payment. Compare
  reserve before and after the scan or parcel stop. The gate fuel budget
  belongs to the ferry. Ranges of procedural terrain share three materials
  and a flight corridor. There are no claims of a billion unique stories.

### WATT toolchain feedback

The readable assembled source reached about 140,300 lexical tokens in
685 KB. Both the pinned and adjacent CLI failed with “compiler: capacity
exceeded”. Count closing parentheses too. scripts/compact.mjs emits stack
syntax for ordinary instructions, retaining structured control, declarations
and test cases. The entry falls to about 92,300 tokens. Recompiling the
previous release this way matched its full binary. Future WATT diagnostics
could name the failing arena, show used and available slots, and suggest
unfolded syntax when appropriate. Keep a test of binary equivalence. WATT
libraries that own private state or share an explicit memory interface would
help larger games grow without reaching one compiler arena.


## Port Calls · eb3d6915a642fb04

Native npm test passed at 0c65153. WATTLE compiled identical 148,080-byte
Wasm, passed the embedded cases and replayed tests/veil.mjs. The same
v5 file now uses all eight reserved blocks. The game has 106 fixed pages.
Chrome 159 ran the Wisp scenario offline and reloaded after settling the
claims. The guest hit an execution fuel limit resolving repeated symbol names.
At the time, scripts/compact.mjs used function and global indices in the build
entry. A clean rebuild of d7daa92fca5e8274 produced the same bytes. Keep
the WATT sources named. See the compiler update below for the current toolchain.

- V01. Compare launch, cruise, totality and approach with tests/vistas.mjs
  at 1280 × 720 and muted, low-motion 844 × 390. Keep the distant sky
  cached. Two geometry samples everywhere measured p95 33.3 ms over 1,668
  Chrome intervals. Selecting close geometry and berth views gave 16.8 ms
  over 1,740 intervals on the same 30 s cruise check. This leaves final
  approach cost to measure separately. The underlying scene is 640 × 360.
- 003, 031, 039–040. Keep two year-zero accounts, one near reading and
  a later shadow reading. Rejected instant universal publication. The
  separate port editions let a slow original arrive after its correction.
  In bulletin.mjs silence preserves the license market, disclosure opens
  the far receiver and the correction withdraws the bid.
- 004, 008–010, 016, 018–019, 024, 030, 051. survey.mjs compares both
  predictions and two locations. contact.mjs checks the mineral hypothesis
  remains viable after one observation. crew.mjs compares autonomous and
  staffed passes plus year-20 obligations. world.mjs measures Wisp at two
  epochs and after a full period. veil.mjs crosses both gradients manually
  and with guidance for both origins. relic.mjs checks the optical copy,
  rejected loads, isolated supply, repairs and offline operation. The
  adapter reproduces a bounded function. The core cannot be manufactured.
- 059–061. beacon.mjs models tow or salvage of a seed barge. The two
  owners receive 500 each and the pilot can still earn a return fare.
  Iris pays in year 9, receives confirmation in year 13 and keeps the
  original loss record. The rescue contract is optional.
- 070–071, 078–079. habitat.mjs compares construction, daily water use
  and four heat settings on one council contract. Work can continue during
  an absence. The tide computation resumes from the saved hourly ledger.
  The crew and reef share a finite supply. Long-term population remains open.


## Return Journeys · 01296f0e0aa28142

At 617e7b0 native npm test passed. WATTLE compiled byte-identical
152,874-byte Wasm, passed embedded cases and replayed Veil. No new save
version. Earlier v4 and v5 files have zeros in the newly allocated records.
Keep shared sensor results scoped to the reviewing port. Opening its screen
must never change the observation or release date.

- 005, 023, 032–033, 080, 090. tests/charter.mjs checks a short absence,
  pins year zero, returns at year 100 with and without a two-credit freight
  contract and compares both skylines at the same camera and animation time.
  Taking over a stopped line costs four ore and buys twenty years. The
  evidence preserves the stop date and leaves the isolation cause open.
  A second light operator costs one credit early or three after lapse.
  Local government keeps control. Require real freight before awarding pay.
- 013, 082–083. tests/campaign.mjs and tests/relay.mjs follow both pilots
  home. Five of twelve repair combinations fit. Bind one to a prior exposure.
  A paid request starts tide reports and leaves location rights unchanged.
  Waiting for the school's repair invalidates the job and leaves freight open.
- 020, 043–044. tests/drift.mjs compares a quiet passage with a missed
  and two completed intercepts. The packet uses an ideal two-impulse burn,
  347 or 136 m/s at the opening ticks. The ship state at tick 3300 agrees.
  Limit one payment per career. Keep the 60 s Osprey circuit on quiet flights.
- 027, 063–064, 093. tests/sight.mjs, quarry.mjs and rover.mjs distinguish
  the two observers, station-specific name, wrong year-two fix and confirmed
  K17. The ridge archive corroborates only the port with that measurement.
- 087. foundry.mjs checks one prototype at tick 599 and two units at 600.
  Ten plates and five coils leave two plates and one coil, including reload.

Chrome 159 measured 1,801 intervals at p95 16.7 ms in tests/timing.mjs,
peak 6,946,816 Wasm bytes, jump draw p95 10.1 ms. The HD flight saw 1,746
intervals at p95 16.8 ms. All six static files totaled 1,101,614 gzip bytes.
These are desktop callbacks. The Pi and novice studies remain open.
The WATT CLI reached its fuel ceiling extracting tests. Group local
declarations, resolve numeric local indices and coalesce adjacent UTF-8 data.
Compare the initialized memory before and after. The recipe relies on a
new zero-initialized memory with non-overlapping data.

Public Site verified after publishing 293140e. Chrome compared the served
Wasm byte for byte, launched anonymously, flew offline, restored the year-100
district and resumed a packet sent at tick 730 in tests/return-browser.mjs.


## Far Side · 27948c98cbb81e00

At d76b0c8 npm test, both strict lints and guest embedded tests passed.
WATTLE and the native CLI produced identical parts after linking to 175,311
bytes. Chrome 159 checked the public binary, launched anonymously, resumed
offline and ran tests/far-browser.mjs on the public deployment. The Lume
observatory p95 was 16.7 ms over 120 callbacks. tests/timing.mjs measured
1,801 intervals, p95 16.8 ms, jump draw 10.1 ms, peak 7,340,032 Wasm bytes.
Static files were 1,111,840 gzip bytes.

- 017, 034, 037–038. boundary.mjs checks seed 27, rival lens predictions,
  two probe routes and the independent shuttle and world clocks. The Lume
  view is an artistic lens approximation. Project the whole source through
  the flight camera and omit the local sun on that approach.
- 022, 036, 065–066. archive.mjs checks the independent pilot song, key
  loss, a 65 MB refusal, two subsets, local calibration and a powered survey.
  The incoming history is authored offline. No player timelines are linked.
- 028–029, 074. garden.mjs compares the two pilots, both repairs, all routes,
  local light and feed costs and removal of the living mantle.
- 075–077. signals.mjs checks the day-two seal, the day-three arrival, day
  four plus one second, day 34, the three limits on one trust and eventual
  reconciliation. The local hearing clock is independent of flight ticks.
- veil.mjs exercises all four in a career, including damaged staging data,
  reload, translation between v5 and v6, a physical flight to Lume and a
  successful garden delivery. Close approach uses frame copies at 5,636,096
  and 6,291,456 for 604,160 bytes each. Never place data there. The HD test
  caught an overlap invisible to a standalone module. Use 112 fixed pages,
  v6 labels from 7,000,000 and live records at 7,100,000 through 7,104,095.
  Validate all aligned fields and cross-record dependencies before promotion.
- Toolchain. Two generated WATT units keep the same ABI and run their own
  embedded cases including all transitive callees. scripts/link.mjs checks
  both objects and copies complete compiler-generated bodies. The old and
  new build of Return Journeys matched byte for byte. Run tests/link.mjs.
  A WATT project linker with explicit shared memory, symbol ownership and
  source locations would remove this build step.

## The Reach · 30feaef6b7e5be4e

At 881fa5c native npm test and WATTLE passed. Both builds linked the same
201,758 bytes. Chrome 159 checked the public binary and offline profile transfer.
The Reach chart p95 was 16.8 ms over 120 callbacks. tests/timing.mjs measured
1,801 intervals at p95 16.7 ms, jump draw 10.1 ms, peak 7,340,032 Wasm bytes.
The six static files totaled 1,124,036 gzip bytes at level 9. See
docs/verification.md for the 16-file coverage measurement.

- 001–002, 097. passage.mjs takes two dispatches at the original rate, pays
  for a rail survey and refit, and compares 4,109 normal ticks with 3,513
  hired and 3,505 fitted. Sign before year two to protect an offer. The
  cooperative ledger has no right to spend the pilot's protected fare.
- 011–012. guild.mjs compares eight deputies, two hulls, a quiet flyby
  and a paid survey. Crew agreements, disputes, sale and expiry survive.
  Retain peaceful flight. Detailed combat is outside this comparison.
- 015, 050. watch.mjs measures the same pulsar using three reservations,
  two teams and six flights. The exposure must stay continuous and
  knowledge must follow the dated report. One field reward per career.
- 021, 035, 072–073. flotilla.mjs compares radio and isolation, a tow and
  a sealed dome, alliance and refused merger. The 48 travelers experience
  18 months over a 36-month crossing. One migration at an idealized speed.
- 068–069. tides.mjs checks the disputed steel report against a salt sample,
  two shifts, protected reeds, annual reset and seasonal oxygen bids. Model
  the quotes at dispatch. There is no continuous oxygen inventory here.
- veil.mjs loads the real UI for both founders. Fly one domestic lane with
  five active records, visit Tern and Pell and compare deed and lending
  history after coming home. reach-browser.mjs imports v3, exports v6,
  transfers it to a new offline profile and gets paid. The original Chrome
  expedition's mouse import timed out once. Repeating via touch reached
  Lyra and returned after 24 years. Keep the two fixtures distinct.
- New records use v6 slots 1024 through 2303. Original files contain zeros
  there. Test both a prior file and a damaged file with a valid checksum.
  Avoid assuming a new save format is needed for every expansion.


## Still camera · ef780415d28bb45f

At 164cf93 the six release files matched a clean native build. A fresh
WATTLE disk containing only the pinned tools and four generated inputs
built the same 203,773-byte linked Wasm. Its SHA-256 is
`bc382158654cbeee63147c30b25c50b86adcfefe63591d0df612e5f60dd0e37b`.
Run npm test, node tests/studies.mjs, npm run coverage and the browser
commands in README. The current [verification ledger](docs/verification.md)
summarizes the G01 connected career checks.

- G01. Both founders kept the five Reach records on a round trip through
  Tern and Pell, surveyed the coast, restarted the mill, visited Lume and
  came back. Rerun tests/veil.mjs against the guest binary with GAME_WASM.
  Verify both lending outcomes and both vent outputs after the last reload.
  Tests use multiple careers to compare incompatible choices.
- V02. Use V in flight or the pause menu. Reset the camera from the actual
  attitude, including fractional degrees. Keep the four foreground samples
  in display order. A glint that passed one depth test and failed another
  drew stripes on the hull. Share one visibility decision per lamp across
  all four samples. The active depth buffer remains at 2,097,152. Film starts
  at 7,340,032. Reserve 149 fixed pages including the display layer. Flight
  retains the cheaper two-sample approach and single-sample cruise.
- R03. Chrome 159 on this x86-64 host measured 1,801 intervals at p95
  16.7 ms, jump draw 12.5 ms, peak 9,764,864 Wasm bytes. HD assisted
  flight recorded 1,746 callbacks at p95 16.8 ms, maximum 33.4 ms.
  Public orbital chart and hull p95 were 16.7 and 16.8 ms over 120
  callbacks each. Six static files totaled 1,125,510 gzip bytes at level 9.
  These are callback measurements. S01 needs presented intervals on the Pi.
- R04. 2,559/2,618 selected statement lines across 16 modules, plus 17/17
  and 4/4 in the two pure WATT libraries. tests/replay.mjs --browser --firefox
  reproduced the 120,000-tick fixture in Node 24, Chrome 159 and Firefox
  157. tests/campaign.mjs --browser reproduced all four journeys in Chrome.
- R06. The first public comparison after publication saw an older or
  different module. Recheck in a new anonymous profile after propagation.
  tests/public.mjs now verifies the Wasm, worker, host and art. All matched.
  A provider challenge script failed offline. Game requests and offline
  resume succeeded. Both far-browser and reach-browser passed against
  the public address, including PNG download and disconnected save transfer.
- Keep the 100-round design audit in PLAN.md. Studies S01–S04 remain open
  separately, including the two participant and hardware decisions 081
  and 095. Never use the synthetic scoring cases as observations. The
  original two-station trial stays pinned at f915ca1.

## Sunwake Quest · a981c78e7ee86830

- Published the touch release 933ecea5b910d246 and the contrast correction
  a981c78e7ee86830 to the same public ChatGPT Site. At 0e932ec all ten
  assets rebuilt identically from a clean archive. npm test passed and the
  WATTLE build matched the 204,218-byte module with SHA-256
  cbed1dc130689ec616d6cb82ef3e78f2438450173227942d97212010bf029d0d.
- tests/mobile.mjs passed against sunwake.quest in Chrome 159. It turned
  and accelerated simultaneously, rotated during contact, visited the map,
  log, photo and pause screens, scanned the pulse, delivered five cells,
  signed a dispatch and resumed offline. Confirmed both orientations at
  320 × 568 and 390 × 844. Physical phones and Safari remain unverified.
- During layout review the title crossed the bright limb and the landscape
  menu grew over the share panel. Limit the title run width and fix the
  landscape column's flex basis. A CSS width alone can still grow.
  Suppress hidden composites and rate-limit idle raster work independently
  of simulation and audio. Release contacts on loss of capture or rotation.
- tests/public.mjs passed on both origins, including cold offline resume
  under an active cache. A hosting challenge script failed offline without
  affecting game assets. tests/sharing.mjs passed on the canonical origin
  with static metadata, exact preview bytes and a captured share payload.
  Neither external network posting nor social platform caches were tested.
- tests/controllers-browser.mjs runs the release Wasm in Chrome with a
  test-only adapter. A virtual pad, remapped stick and IWER Quest 3 pair
  passed. The headset layer received two views. The game still presents a
  single view. See docs/vr.md for frame costs and the H01–H04 device gates.

## Meridian · 8a8e0fc7b617fe7e

- The player saw the Haven eclipse repeat en route to Meridian. Route
  fraction alone cannot identify a sky event. Keep the angular transit,
  canopy, model lighting, cue and music on the same `eclipse_lane` predicate.
  Observatory remains a separate interactive demonstration. The Chorus
  recording already required the home lane. Preserve that constraint.
- `src/starlight.watt` renders the distant primary before the foreground
  planet. At Lyra, the camera rays meet a comet's gas and dust in a sheet
  at 64 km in local coordinates. This is a visual approximation. No new
  orbit, collision hazard or save field is implied. Include sector, system
  and drift year when reusing the distant scene.
- Test actual flight views when comparing local primary colors. Calling
  `sky()` alone samples the Observatory demonstration. A bright star can
  be hidden behind the mobile stick even when the raw framebuffer looks
  correct. Run `node tests/campaign.mjs --vistas` before
  `node tests/vistas.mjs --systems` and check visible screen coordinates.
- The clean build and WATTLE both produced the 205,789-byte Wasm module
  with SHA-256 fa26f546168123a3a703f0594fdc60606d20ec3c7276ae0f2fc53ba716a81c74.
  Keep all 55 WATT headers and the distributed license on future releases.
- The existing public ChatGPT Site deployed build `8a8e0fc7b617fe7e`.
  Anonymous Chrome 159 passed tests/public.mjs on both public origins,
  including the exact Wasm, offline resume and shipped license. The system
  views passed on sunwake.quest at 1280 × 720 and 844 × 390. Keep the
  campaign saves as test inputs and regenerate them when the schema changes.

## Cookbook scope review · 2026-12-22

- The previous checklist overstated completion. G01 passed for connected
  careers. [G02](PLAN.md#completion-goals) remains open for the full game.
  Keep the 100 round statuses in PLAN.md. Keep the numerical checks and
  recipe names in [the index](docs/round-checks.md). Preserve earlier
  comparisons when expanding scope. Never mark a round complete solely
  because a fixture uses the same nouns as the design.
- This review matched 136 distinct Perihelion slugs to the tagged revisions.
  The Sunwake camera technique is separate. All 23 module test files linked
  by Done rounds passed against the Meridian build. Round 099 links to
  recorded evidence. Counted 40 Done, 53 Partial, five Decision and two
  Study. These are historical figures. Update the live totals in PLAN.md
  when a status changes. Verify one ordered entry and matching index heading
  per round, the linked evidence and each open acceptance criterion.
- A permit, a fixed drill, a workshop and a booked observatory answer
  different questions. For F01–F06, test one site identity from globe to
  ground, an actual pilot-selected footprint, resource debits, work while
  absent and return after a fresh offline import. Test staff, stock and
  observation permissions on the same facility. Keep independent play
  available. The creator subsequently confirmed seamless descent below.
- Keep S01–S04 tied to their [protocols](docs/studies.md). S05 records
  an earlier proposed economy benchmark without a fixture. The public
  game runs on ChatGPT Sites and needs no dedicated hardware to host it.

## Surface design decisions · 2026-12-22

- The creator chose continuous 3D flight from orbit through atmosphere to
  terrain. This supersedes the earlier Cookbook deferral. Preserve manual
  flight, destination selection for autopilot and immediate pilot override
  throughout descent. A map selects a site. It cannot replace the flight.
- Support direct 3D placement and player-routed connections between buildings.
  Offer a complementary floor plan for rooms and corridors. Both edit one
  persistent layout under identical placement, access and cost rules.
  Use original designs. Keep underground expansion compatible with this layout.
- Ask future design questions directly in the chat in Finnish when needed.
  The separate question widget was invisible to the creator.

### Surface experiments · 98ab8cc

- Run `node scripts/build.mjs --surface` for the two isolated modules and
  `npm test` for the campaign. Flight and site experiments both use memory
  starting at zero. Keep them separate until their records are assigned
  real campaign addresses and save validation. The released module still
  hashes to fa26f546168123a3a703f0594fdc60606d20ec3c7276ae0f2fc53ba716a81c74.
- With gravity evaluated only at tick start, a coast gained about 12 m
  over one orbit. Averaging the old and new gravity acceleration keeps
  altitude error under 1 mm in this test. At 60 Hz three approaches
  landed within 5 cm at 1.027–1.086 m/s. The controller knows a smooth
  sphere and the target. It cannot yet clear intervening terrain.
- For WATTLE copy flight.watt, descent.watt and footprint.watt to the
  disk. Run guest build and test for the last two. Point DESCENT_WASM
  and FOOTPRINT_WASM at those objects when running the Node tests.
  Both suites passed with WATT 0.1.0 and in WATTLE. Descent matched
  byte for byte at 1,868 bytes. Standalone footprint was 908 bytes
  native and 1,003 in WATTLE. The guest has padded lengths and repeated
  signatures. Compare the same behavior and layout bytes on both paths.
  All 4,096 pad and corridor pairs passed. See [surface notes](docs/surface.md).

### Coastal flight and Site Works · 197c21cb9105a400

- This release links the earlier experiments into the campaign. Build with
  WATT 0.1.0 and run `npm test`. A clean archive of f68cf7c produced the
  same 13 static files. WATTLE matched the 226,210-byte Wasm byte for byte
  (SHA-256 `2c4db91545a0ed7427a180fdf6ebe3463e54975d7f74227361e90dfd637f351b`).
  Use GAME_WASM for landing.mjs and ASCENT_WASM for ascent.mjs when checking
  a guest build. Both passed on native and guest.
- Reserve 7102304..7102559 for the v6 lander and initialization flag.
  The two 512-byte sites start at 7102560 and 7103072. Validate the entire
  staged record before importing it. Keep the old all-zero reserve valid.
  Closing an excursion clears the flight record and keeps both sites.
  Verify older saves in the new game. Back up files before downgrading.
- The 3D picker records visible plots at 7300000. Keep coverage probes
  within 7292000..7299999 between the camera backup and picker. Check both
  scripts/coverage.mjs and scripts/collect.mjs whenever memory moves.
  The [coverage ledger](docs/verification.md) now measures 21 modules.
- Generate checkpoints with `node tests/landing.mjs --fixtures` and run
  `node tests/landing-browser.mjs` locally and with GAME_URL on Sites.
  An action label can change while a thumb is still holding the stick.
  Refresh the label in place and release contacts when changing modes.
  Chrome tested 390 × 844, 844 × 390 and 320 × 568. The landing run uses
  checkpoints. The separate mobile.mjs run flew the first delivery by touch.
  Physical phone acceptance and the full career are still open.
- Chrome 159 timing.mjs recorded 1,800 intervals at p95 16.8 ms, jump
  draw p95 12.2 ms and 9,764,864 Wasm bytes. Initial static files including
  the worker total 1,148,571 bytes with individual gzip -n compression.
  For each Node fixture restore into a fresh instance, resume, warm up
  for 40 update(0) and frame calls, then time 120 pairs. The p95 times
  were 11.52 ms in orbit, 10.13 in air, 12.67 revisiting, 2.66 in the
  finished editor and 11.24 climbing. These exclude browser presentation.
- Public Sites version 19 supersedes the version 18 sitemap release.
  Both origins passed public.mjs and sharing.mjs including sitemap.xml
  and robots.txt. The canonical origin passed landing-browser.mjs.
  Flight still contacts a sphere. Treat the globe as an illustration until
  terrain, obstacles and rover share coordinates. Ground construction
  persists. Lab operations, manual ascent and paid cancellation remain open.

### Rover and construction refunds · c295ea8bbae3be4b

- The lander now deploys a rover at Coast and Cape. Keep the older quarry
  expeditions separate to preserve their field histories. In the 52 × 38
  route map each navigation cell is four metres across. The 8 × 8 plots
  start at (+20, −64) m relative to the beacon. Use the actual XY contact
  for ship position. Ship and rover share spherical ground and the same
  outpost coordinates. Flight still ignores building and mountain collisions.
- Save stages 7 and 8 resume the rover and map. Keep 7102436..7102467
  for movement and routing, and site byte 362 for sample state. Storing
  the next steering cell lets a restored crew order continue exactly.
  Rebuild the parent map and queue in 7150000..7157951. Never serialize
  the search buffers. Interpret imported coordinates against staged sites.
  Refund only unfinished orders and validate reservations against both
  sites and the staged quarry. Close and reopen review to see current cost.
- Run `node tests/landing.mjs --fixtures`, `node tests/cancel.mjs`,
  `node tests/landing-browser.mjs` and `node tests/trail-browser.mjs`.
  Exercise a manual landing away from the beacon. Direct, waypoint and
  delegated driving should pay once. Compare the saved district before
  and after a Veil trip. Also check the rendered horizon and ground.
  The two views differed in 230 of 137,600 pixels. Changes include small
  differences in touchdown and the replacement marker. Each immediate
  reload matched pixel for pixel. Fresh v19 landed and built saves loaded.
- WATT 0.1.0 reached its execution fuel limit in compress → digest during
  compilation of the instrumented build. Split the diagnostic source into
  three balanced units and run the same link checks in reverse order.
  The shipping build used two units at that point. Reporting source size, fuel used
  and the exhausted phase in WATT would make this limit easier to diagnose.
  See [coverage](docs/verification.md) for all 22 selected modules.
- Native npm test passed. WATTLE and the clean archive at 2b59940
  produced the same 237,261-byte module, SHA-256
  `905f5e30af10e58e0298295cce2be24cdca69e3f5bd8917907a3259aaf2dcba8`.
  All 13 clean static files matched. Core gzip total with the worker
  is 1,153,944 bytes. Same 40 warmups and 120 update/frame pairs as the
  previous release, with forward held on yard. Node p95 was 11.73 ms
  leaving the ship, 0.74 ms on the map, 12.78 ms beside the crystal,
  10.16 ms at the hull and 12.22 ms by the spent marker.
- Site owners, separate facility stocks and staff working while the
  player is away are still pending. Analysis currently pays 1 credit
  with the portable kit or 3 with local power, store and lab. Crew run
  is a delegated drive and does not model a personnel contract.
- Public Sites version 20 passed public.mjs and sharing.mjs on both
  origins. Chrome 159 also completed trail-browser.mjs at sunwake.quest
  using a 390 px portrait viewport, 844 px landscape and a 320 px offline
  resume. Test physical devices separately.

### Staffed observatories · 25ecc713305547d5

- The first completed pad registers its founder and year. Legacy pads
  register on first local Base Ops entry. Keep zero extensions valid.
  Stage 9 restores local operations. The orbital link is transient and
  must never allow physical transfers. Test imported records against the
  staged founder, year, site, quarry and recorder before adoption.
- Use site offsets 364..387 for founder, registration, ore, specialist,
  project and timing. Watch +52 identifies the owner of the recorder.
  Before dispatch hold one ore in that store. On cancel free the hold
  without issuing credit. After dispatch count the plate as spent and
  leave the receipt in place. Count a second ore once fabrication starts.
  Preserve the open-data route when another instrument already supplied
  the trace. Workshop time runs in flight. A forecast needs a continuous
  observation from a fresh peak. Keep both distinct from elapsed years.
- The model projects only finished buildings using a scratch footprint at
  7144000..7144063. Display that same image enlarged on phones with native
  controls below it. A scaled copy of all desktop labels and buttons was
  unreadable at 320 px. Test actual scroll gestures and all rotations.
  The two editor cameras now use the same height range and placement
  rule. Test a synthetic corner too, as neither shipping slope fails.
- Run the [surface checks](docs/surface.md#run-a-radio-lab) before release.
  Native npm test passed. WATTLE and the clean archive at b0b7a79 matched
  the 245,908-byte game, SHA-256
  `a6b0bdd1933a47bcc09fbd6d3c063f6694562f8471739aae29b7aaf2bacb3b65`.
  All 13 static files matched. Core gzip level 9 with the worker totalled
  1,159,241 bytes. Six version 20 saves resumed byte-identically including
  construction, driving and a spent deposit. Node 24, HD on, 40 warmups
  then 120 update/frame pairs gave p95 1.72 ms on the old pad, 1.92 ms
  after validation and 1.94 ms with a completed vane. These measure the
  operations panel only. The returning ship image changed 1,585 pixels
  when the outpost and shadows were removed at identical altitude.
- Keep the scope explicit. F03 is one contracted project per surface lab.
  Equipment transfers, terrain collision in flight, manual ascent,
  underground construction and orbital construction remain open.
- Public Sites version 21 passed public.mjs and sharing.mjs on both
  origins. Chrome 159 fetched sitemap.xml as XML with HTTP 200 and
  identical bytes on each, containing only https://sunwake.quest/.
  Both robots.txt files advertise the canonical sitemap. Automated
  offline checks cover the game files. A separate hosting challenge
  script on the original origin logged a network error after simulated
  disconnection. The game launched and resumed offline on both.
  On the custom domain, base-browser.mjs and sitepreview.mjs --browser
  also passed. Keep the 320 px thumb scroll and matched camera tests.

## Coastal flight and inspection · 2026-12-22

- Creator priorities apply after touchdown too. Match orbital quality in
  the scenery and in close views of the base itself. Use the same meshes
  and completed plots for inspection, rover and flight. Keep a legible
  schematic in the builder. Show occupancy and inventory in the geometry.
- The creator also requested ship construction, weapons and customization.
  See PLAN Y01–Y07, 012 and 045. Preserve the named keel and peaceful play.
  Compare fictional effects, resources and flight assists. Build and test a
  playable encounter. Keep geometry, handling and installed gear in sync.
- Native npm test passed. Clean archive 8ac282f, native and WATTLE
  produced 265,329 identical Wasm bytes, SHA-256
  `ea9ce7074f2cddca92de2ce7974e6843349568f5c5b78baa2e3523d1f44f93ac`.
  Use three matching WATT units for shipping and coverage. WATTLE passed
  all three object tests, landing, Base Ops and free flight. All 20 v21
  surface and base checkpoints loaded and repacked byte for byte.
- Chrome offline passed landing, rover, globe, Base Ops and inspection,
  including rotation, thumb drag, cancellation and keyboard orbit. A full
  touch launch reached 1,993 m with 270 m/s reserve. The independent manual
  tests give periapsis 1,538 m and 1,537 m. The descent hints remain
  demanding. A pilot following cues at 300 ms intervals made 137 changes
  in an experiment and failed at 350 ms. Retain the novice check.
- Node 24, HD on, 40 warmups then 120 update/frame pairs, p95 in ms
  9.39 in entry, 19.85 parked, 20.12 driving out of the yard and 23.24
  rotating around the occupied lab. Core gzip level 9 total with the
  worker was 1,169,936 bytes. These are local diagnostics.
- The old ship raster clipped roofs and foundations outside rows 40–275.
  Change viewport, scanline stamps, reciprocal depth and lights together.
  Restore the ship bounds after the land pass. Sample nearby gravel more
  densely. Keep the angular ridge profile out of the pixel loop. Distant
  mountains are silhouettes, surface contact still uses a spherical shell.
  Snap only rover camera XY to 1/4096 m, leaving the flight state exact.

## Shipyard and contracts · 7896e6b40fcedcbb

- Version 22 passed public checks on both domains, including the sitemap
  and offline cache. Carry existing campaign saves and the unarmed first
  delivery forward. Keep Y identifiers distinct from studies S01–S05.
- The creator wants viable peaceful play, paid protection, piracy,
  police and Navy careers, planetary responses, secret defended bases
  and space mines. Keep alternatives available when adding hostile traffic.
  A radio rescue earns full pay. Never require enlistment or a weapon to
  visit ordinary destinations. In that build patrols met wanted pilots at the
  next home docking. Track hidden bases and route patrols under Y06–Y07.
- Use the installed rig for both normal cargo acceleration and the
  encounter. Rotate a draft separately from the active ship. Settlement
  consumes the job once, even on a delayed touch. Keep final positions
  frozen until collection so an escape stays distinct from a surrender
  after offline resume. Test a mine hit, a dodge and delayed guidance.
- Native npm test passed. Clean archive 8cc4853 and WATTLE produced
  285,953 identical Wasm bytes, SHA-256
  `995fe44c8708fb4ab97fb9a3c9d7a53f7a08ebae3f0bd4161862b4ad28074c7f`.
  All three WATTLE units passed tests. Guest passed veil, shipyard and
  landing. All 32 v22 land, hand and base saves repacked byte for byte.
  Run node tests/shipyard.mjs --fixtures before shipyard-keys.mjs
  and shipyard-browser.mjs in Chrome. Both passed offline on desktop
  and touch, including a 320 px radio rescue. No physical device claim.
- Node 24, HD on, 40 warmups then 120 update/frame pairs gave local
  p95 of 5.37 ms for Manta design and 16.21 ms for an active encounter.
  Core gzip level 9 with the worker was 1,180,813 bytes. Keep browser
  presentation and hardware studies separate from these diagnostics.

## Hush · 0142af0fc11277e9

- Verified Sites v23 on the custom domain and original address. Both served
  the correct game, metadata, sitemap and offline worker. Live Chrome ran
  touch and desktop shipyard journeys including police fire and Navy retreat.
- A successful radio rescue reveals a beacon. At Hush, point the assisted
  helm and the transmitting reticle at the same receiver. An early version
  kept following the guard after hail, costing an unarmed pilot a hit.
  Test the switch at the first return shot and verify that the guard holds
  fire in range. Flying outside 410 m resets the uninterrupted signal.
  Leave retreat reversible. Keep access or lockdown in the v6 extension
  at +3776, beyond the cleared encounter. Continue validating zero padding
  from +3780. Hush is a scripted approach. See Y07 for moving patrols.
- Chrome touch completed a radio rescue, followed the beacon, hailed,
  thrust and braked to gain clearance with the browser offline. Node checks cover
  unarmed approach, a hit, retreat, offline transfer, free service after
  damage on another flight and the armed alternative with a single payout.
  All four v23 shipyard saves loaded and repacked unchanged.
- The clean 0c694fa build and WATTLE matched all 288,364 Wasm bytes,
  SHA-256 `938ccd1ee62f23f4c11dd7dd922f2bdd609775c21dd74d0dd177ba674572e728`.
  Native WATT ran all 178 generated unit tests locally and again against the
  actual linked module. Keep both. A valid Wasm file alone cannot prove
  correct function selection. WATTLE passed its three suites, the Veil,
  landing and shipyard tests.
- Node 24, HD on, 40 warmups then 120 update/frame pairs during assisted
  approach gave local p95 11.19 ms. Core gzip level 9 with the worker
  was 1,181,820 bytes. Retain the narrow portrait check. Before hailing,
  the guard is centered and part of the ring can be outside the viewport.
  Hailing brings the receiver into the assisted view.
- The combined native run was interrupted by SIGTERM after all 178
  unit assertions. Repeated strict lint on all three units and ran all
  56 remaining Node test commands separately. Both steps passed.
- Sites v24 succeeded. On the first anonymous request the custom domain
  still returned v23's sw.js beside the v24 Wasm. A fresh profile then
  confirmed exact v24 files, offline resume, sharing and sitemap on both
  origins. Chrome 159 passed the live desktop and touch journeys including
  Hush clearance. Keep checking both the worker and the module on release.
- [X01](docs/verification.md#x01-encounter-controls) compared the same
  escort from two equipped ships. The assisted and scripted manual
  outcomes matched across native, WATTLE and restored runs. Track the
  control burden separately from a human trial. Ship and weapon choices
  changed repair costs. Preserve the radio route.

## Registry · d1241f655e676118

- A hull carries its fit, damage, service and voyage record. The pilot
  carries employment, warrants and the last paid leg. Count both ships'
  journeys for that limit, including one in guild storage. No second job
  for changing ships. Record the system and sector before a gate changes
  the meaning of a local port number. Do not invent dates in earlier saves.
- In the v6 extension, +3780..3899 stores the second ship, title, berth
  and both logs. +3900..3931 stores shared Haven training and stock.
  +3932..4091 remains reserved. Reject malformed records before applying
  them. Re-exporting the six v24 shipyard snapshots preserved every byte.
- [Y03](docs/verification.md#y03-ship-registry) covers the two founders,
  offline transfers, touch controls and the return flight comparison.
  Always compare a restricted Kite with the freely serviced Rook and a
  fully supplied Kite. Time the entire leg. A paper thrust figure misses
  acceleration and braking. Check cancellation before testing confirmation.
- npm test passed, including 178 assertions replayed against the final
  linked game. A clean archive reproduced dist. Native and WATTLE builds
  matched at 295,353 bytes, SHA-256
  `0fffa0be006eb216ffcff1d2f3461dc42659bd8bf2a16514f0dd8cb8d89cf58d`.
  Verified locally. Public verification still belongs to the release.

## WATT build checks and Y07 trial

- Preserve the generated ownership plan alongside the three units. Never
  infer ownership from trap bytes. Source libraries precede entry functions,
  and a real abort can be identical to a missing body. Only non-owners
  should be checked for a stub. Compare bodies for shared definitions.
- Count anonymous parameters and locals in the same index space as named
  ones. Exercise original and transformed WATT with distinct nonzero
  arguments. The game compactor rejects indirect calls, with-object,
  nested comments, quoted identifiers, named data and non-hex escapes.
  Extend the compactor and probes before using those features here.
- Use `sizeof $FlightState` for reset and backup. Its 120 bytes are followed
  by two separate lander words in the 128-byte excursion header. The surface
  build probes offsets and live addresses. In a copy, widening automatic
  from i32 to i64 failed both size and contact offset. The final game stayed
  byte-identical with this record and the ownership changes.
- Controller and flight passed 4/4 and 17/17 measured lines even after
  individual changes to the channel check, charge threshold, timing window,
  braking factor and stopped boundary. The 22 independent WATT cases in
  tests/ caught all five mutations. Keep the tests with the build.
- The original Y07 probe ran separately. Run `node tests/shipyard.mjs --fixtures`
  then `node tests/intercept.mjs`. Native and WATTLE results agreed. The
  standalone probe differed in size (454 vs 486 bytes) because of section
  and body length encoding and grouping of locals. Expanded locals and
  instructions matched. The linked game itself matched byte for byte.
  Police reached a straight flight after 836 ticks and Navy after 927.
  The same lateral burn escaped police and entered Navy range. Pitching
  away evaded both. The test owns elapsed patrol time through a reload.
  Integrate a persistent dispatch clock, a visible ship and an accessible
  alert before counting this as playable. Leave civilian flights alone.

### Flight patrols and ground warrants · c5c085e28991a057

- A wanted launch now starts pursuit in flight. Save elapsed dispatch ticks
  at pilot +3932, phase at +3936 (1 alert, 2 contact, 3 evaded, 4 settled),
  service at +3940, destination at +3944, taken cargo mask at +3948 and
  the departure site at +3952. Keep +3956..4091 reserved. Paying resolves
  the warrant. It must never give back cargo or trigger a second seizure.
- Compare both headings on restored copies. On desktop and touch, two
  successive frames must leave all 9,540 packed bytes and the range alone.
  Keep the camera memory check intact. Six diagnostic units track statement
  lines with exported i32 bitmaps. Keep instrumentation out of distribution.
- As soon as deterministic WATT line coverage reaches 100%, enforce it with
  `;; @coverage lines >= 100%`. Check a deliberately unexecuted line also
  fails in native and WATTLE. Controller, flight and intercept enforce 4/4,
  17/17 and 28/28. Run the independent boundary suites separately. Typed
  ticks and axis offsets in duel guard argument order with identical Wasm.

### Ice and basalt · 6feeec0822bf1dfe

- Use local Base Ops scene 53 to open Underground at 60. Save stage 9
  and reset the cursor to the pad on reentry. A remote operator cannot dig.
  Test the shared view with keyboard, canvas picks and the phone deck.
  The controls must stay reachable on a 320 px short side in both rotations.
- Each site keeps the completed count at +388, three zero bytes, then
  32 ordered cell and kind pairs at +392..455. Add 64 to the tile index
  for the second deck. Validate every prefix against the pad and earlier
  links. Include both sites' excavation surcharges in the ore ledger.
- Build `f95cc1a119324258` fixes the tail check. Keep land_zero valid
  for arbitrary byte lengths. The original 50-byte site tail followed the chart.
  A word overread falsely rejected a legal pad on the next site's A1.
  Include both sites' last bytes and a cold return through the Veil.
- The six bytes +456..461 are paired deck records for sent, received
  and previous maps. Flare Watch now occupies +464..466. Keep each chart limited
  to its historical prefix and its own depth. Do not copy the owner's
  terrain marker to the observer scratch buffer at 7058500..7059011.
  Comparing a pad-only save and a lab save before transmission catches
  leaks through graphics, marker placement and tool text.
- A 16 m grid and instant, permanent excavation are current design choices.
  Test interior access and stored equipment separately under F04c.
- Keep WATT line requirements on the actual unit being tested. Seeded
  strata, footprint and descent coverage copies live only under build/.
  Run their negative controls with npm test and the linked statement
  checks with npm run coverage:full. Keep all missed lines visible in the
  JSON, including defensive branches. The limits measure different things.
  Test journal and layout immutability before and after each draw.
- After integrating parallel work, confirm patch equivalence, clean status
  and ownership before cleaning up the temporary worktrees and branches.
  Preserve unmerged work, local edits and any unrelated or active tree.

### Compiler update · 6604aca

- Preserve direct calls and global names in generated listings. Local names
  still become numeric slots before grouping adjacent declarations. Keep
  imported functions in the caller's table. Resolve named or numeric calls
  when tracing test dependencies. Both forms cross unit boundaries in
  tests/compact.mjs. Run the first unit independently so the final linker
  cannot hide a missing implementation.
- Use the WATT revision pinned in README for the full diagnostic. An
  earlier compiler could exhaust the execution budget on large units
  containing inline tests and named references. With 6604aca the clean
  native build and a freshly bootstrapped WATTLE disk agree on all three
  game units. Keeping symbols in generated WATT does not change the
  distributed assets or the ledger binary.
- Native and guest coverage controls need no standard input. Pass
  `stdio: ['ignore','pipe','pipe']` in the process runner. On this host an
  unused stdin pipe could report EPERM even when the child completed.
  Verify both the real exit status and the expected missing line.

### Flare Watch · a0fee260c8dcfad1

- Scene 61 opens locally from Base Ops. Keep the saved landing stage at 9.
  Record closed, open, exposed or paid for each detector at site +464..466.
  Reserve +462..463 and +467..511. Charge repairs only on recovery. Include
  the ore in base_material after payment. A single ascent must expose all
  open detectors at the selected site and leave the other site alone.
- Keep observations separate from building records. Use lander +164..167
  for Coast and Cape pairs. Derive a spectrum at orbital handoff. Rook sees
  only that evidence. Keep the previous distinct result when two passes
  agree. Permanent construction makes these observations monotone. Revisit
  validation before adding demolition, shutdown or a decaying heat source.
- On touch screens derive the pressed level from WATT's selected title.
  The first button can be a different level. The 320 px landscape check
  caught controls below the report. Put the controls first and verify
  the action rectangle and label again after rotation. A read-only
  cutaway has no cursor. Skip its draw before projecting a missing tile.

### Icefall · b15ea769aa2d4ccc

- Keep the stopped Coast rover in landing stage 7 at cell 895. Scene 62
  walks the upper 16 m grid from the west entrance at 24. A step or
  quarter turn commits immediately. Interpolate only the camera over
  12 ticks with ambient motion on. Handle its ticks before the general
  menu return in game.watt. Compare start, midway and settled images and
  require the settled pixels to match a cold resume. A correct map and
  save once concealed a frozen camera.
- Lander +168..171 hold cell plus one, heading (east, north, west,
  south), store plus one and sensor state (packed, installed, recorded,
  carrying data, paid). Zero cell resumes outside. Preserve the store on
  a paid receipt. Reserve +172..255. Coast +472..479 tracks drilled rock
  on the upper deck, including reinforced cuts. Keep +467..471 and
  +480..511 zero and reserve +467..511 at Cape.
- Validate the built prefix first. Flood from 24 over natural void,
  drilled rock and completed rooms. Reject isolated bores, equipment
  outside a connected store, and a walker away from the parked rover.
  Count raw excavation only while the normal building ledger has yet
  to absorb the surcharge. Keep bit 63 and second-deck alias controls.
- Test the portrait map against the WATT overlay. Crop the 3D view and
  copy the map from the same frame buffer. Preserve the full picture
  in landscape. Exercise the seven-button store as well as a wall.
- With WATT 6604aca the three-part selected measurement ran out of fuel
  during embedded test extraction in a 619,556-byte unit. That version used
  four units for that probe, six for the wider one and three for the game.
  The combined icepath and strata fixture adds a seventh deterministic
  coverage floor. Repeat all positive and negative checks in WATTLE.

### Regional detail and reusable WATT · 8dbc79bdf7ce7f8c

- The creator wants small, readable, reusable WATT functions. Give important
  boundaries distinct types and document units, zero values and failure
  results in English. Use short named tests next to the function. Keep
  untyped scalar imports at the ABI when a type is local to one module.
  In samples.watt a weight and a sample both lower to f32. Exchanging
  them inside the kernel must still fail with TYPE_MISMATCH.
- Keep the 307-stride field in samples.watt for both standalone renderers.
  The build gathers identical single-line imports once before the entry
  functions. Copy samples.watt into every WATTLE disk beside flight.watt
  and controller.watt. Use the same year stamp for all year-plus-one
  fields. Zero is reserved for an absent date. The compactor rejects
  macros until it can expand them and preserve source line mappings.
- For M03, start the same pilot twice, build tiles 27, 28, 36, 29 and
  20 and return from orbit. Run tests/regions.mjs with --capture and
  --bench. COMPARE_WASM points to the previous binary for a no-change
  refactor. Use --baseline on its own for pre-change measurements.
  Never infer that two landscapes are recognizable from a pixel diff.
  Use --turn for full-circle profile equality. For intentional artwork
  changes add --state-only to compare the 16 saves against COMPARE_WASM.
  Keep the ordinary frame and geometry comparisons for refactors.
- The 3D terrain, meshes, ridge cache and contact shadows must use one
  focal length. Only Inspect 3D adopts the phone aperture. A cutaway
  may compress the gaps outside the building site. The navigation map,
  terrain picker, clearances and building coordinates remain metric.
  Keep each region visible at the same viewing direction after a turn.
- Measure a pinch from the radius at capture. Chrome may deliver each
  finger separately at the same timestamp. Applying incremental zoom
  after clamping loses the original radius. Try parallel two-finger
  motion, both zoom limits, cancellation and release in lens-browser.mjs.
  When another input changes zoom during a drag, anchor the new radius
  at the latest pointer position. Run lens-desktop.mjs with W and S.
  Scene zero exists before boot. Wait for hidden loading status and
  a nonempty action list before sending the first key.
  Check the 320 and 390 CSS pixel sizes in both orientations offline.
- Use the actual site pointer for local terrain, even when another beacon
  is selected. Maintain the 5 m half-width and 3.9 m top of the basalt
  exclusions. The Coast pressure gate is at (74, 50) with a 4.6 m top.
  Check the flight sweep above and below the lintel. The thumbnail in
  Base Ops must not display clipped copies of the live touch commands.
  On phones, keep the map alongside the cropped Icefall view in landscape.
- A repeated command can arrive before a new frame. Discard a drill
  target on a turn, step or scene change. Accept it only after drawing
  the new target. Keep non-spending movement responsive. Verify installed,
  recorded and retrieved equipment in the view as well as in the save.

### Phone views and numeric controls · 4bbc5e28607d9fcc

- The creator wants more terrain on small screens, compact controls and
  an option to hide them. Keep browser fullscreen separate from camera
  width. Enter only on a user gesture and support refusal, rotation and
  touch exit. Measure the footer before the test driver can scroll to it.
- View keeps time running, steering and critical flight commands available.
  Never change the layout under a held stick or engine. Look freezes the
  last frame and isolates pans from gameplay. Discard elapsed time before
  resuming. Keep the full set of actions a single tap away from View.
- Test the actual visible subject. Enlarging the Icefall canvas first
  pushed the instrument outside the crop. Keep its lamp and casing inside
  the portrait and landscape views. For the tall Base Ops view, limit
  the swipe to the 316-pixel model column and end above row 254. Check
  tests/view-browser.mjs with the landing, base and icewalk fixtures.
- A zero hash multiplier, a unit row stride and truncating negative
  coordinates can each pass 18/18 lines. Check numerical outcomes for
  key 1, the next lattice row and a fraction west of zero. Re-run the
  three mutation controls in both CLI and WATTLE.
- Check peak meter bounds as well as button centres. The FLOW bars
  reach row 235 at full speed. Keep thrust and brake clear of both
  columns after scaling the portrait canvas.

### Sites v25 · 4bbc5e28607d9fcc

- Public on both addresses from 9d09bdd. The creator authorized Sunwake
  QA to publish stable versions. Coordinate each release with QA and
  avoid overlapping deployments. Check the actual served build, worker
  and offline start even after Sites reports success.
- A fresh request briefly returned v24 Wasm beside a v25 worker. Recheck
  both origins until stable. R07 covers the mixed HTTP 200 case. With
  a v24 five-cell save on both origins, Chrome restored cargo offline
  after the upgrade, undocked and opened View.
- When exiting fullscreen, wait for the element and button label to
  agree. Check the refusal label separately. Run tests/view-browser.mjs
  with --repeat-escape or --timing for the two diagnostics.

### Sites v26 · Mixed release protection · c83a85738cae57d5

- Verified both public origins from 1aca065. During future upgrades,
  keep a test profile on the preceding version with a real delivery.
  Check the save before resuming the simulation, all eight cache URLs,
  HTML release markers online and offline and the fullscreen handler.
  A fresh install alone will miss a previously contaminated cache.

- Build the site as a unit. The worker expects Fetch integrity metadata
  for seven files and a matching marker on the page. The source template
  alone is insufficient. Sites can add its own script to HTML. Never
  edit files inside dist after stamping.
- For tests/update.mjs set LEGACY_DIST to a pre-v26 distribution directory
  to add real 200 responses for its HTML, Wasm and host script. Test both
  a cold offline restart and a later successful install with two old tabs.

### Sites v27 · Content-based release names · 70ee029c6261510b

- Verified the public upgrade from v26 on both origins. Expect a short
  period of mixed edge responses, even at a new URL. Check actual files
  and a prior save. A successful offline start alone may still be v26.
  Use the worker lifecycle and final cache key instead of a fixed delay.
- WATT builds the three parts before link.mjs produces build/game.wasm.
  Hash after linking, then after substituting every dependent path.
  Keep a single graph for HTML, CSS, JS and the worker's integrity set.
  tests/assets.mjs changes each input separately. Check the four CSS
  references and verify that changing Wasm leaves the artwork untouched.
- Save the previous public distribution outside dist before compiling.
  After npm test run npm run release -- /path/to/prior/dist. A plain
  build omits compatibility files. Only publish the final release folder.
  Verify both pages without a worker, two old tabs and the saved delivery
  offline with tests/rollout.mjs and that same prior directory.
- Use PRIOR_DIST for v26 or later in tests/update.mjs. Resolve the old
  active names from its worker. Matching responses are valid even if
  served by an older release. Keep missing and corrupted file controls.

### Orbital navigation · round 043

- The small ephemeris.watt experiment uses unsigned 60 Hz ticks. Reduce
  before converting to f64. Keep direction and units consistent with
  descent.watt and the lighting vector in landscape.watt. Use the same
  epoch for both station slots and the rock. Never derive it from a
  browser frame time, a local countdown or a frame-dependent clock.
- The standalone ephemeris module has a 45/45 floor and an independent
  180,000-tick reference in tests/ephemeris.mjs. Imported WATT library
  coverage stays separate from campaign statement probes. Reopen real
  transfers and compare quoted burns with fuel debits in tests/orbits.mjs.
- Transfer has a 123/123 floor. The paired trajectories use the same
  starting ship and destination. Compare wait plus travel time. A powered
  arc can arrive later after a missed window. Pin the tick just before,
  exactly on and just after departure. Keep the two impulses separate
  in both the quote and the eventual fuel ledger. Recompute the six
  spans with tests/transfer.mjs when changing the system geometry.
- Scene 63 reads the campaign tick. Use v6 bytes +3956..3999 for its
  active transfer, latest three survey stamps, radio state and strike count.
  Never restore a pending confirmation or accelerated time. A repeating tap
  can outlive a repaint. Reserve fixed action rectangles across state changes.
  Read these rectangles in the touch layout and reset keyboard focus on contact.
- Keep the 68/68 gravity module and its independent RK4 test separate
  until the field is shared by the actual pilot, controls and preview.
  A selected moon is insufficient. Supply every physical body in stable
  order at both ends of a step and preserve the inertial coordinate frame.

### Sites v28 · 57208cf5afb5b611

- Use v28 as predecessor for the next release. Recheck the public
  worker on both origins, including a real return from an earlier save.
  Receiving new HTML while a worker is installing is insufficient.
  Confirm the new cache and compare its files offline after activation.
- The creator authorized direct coordination with Sunwake QA. Name
  one publisher per release. Hand off the tested revision, build ID,
  previous release and verification results. Keep credentials private.

### Home flight and course changes

- Keep the original leg in sim_port for freight, rescue and patrols.
  Use course_port for guidance, camera and the docking axis even when
  range is zero. In the v6 extension at +4000 the only legal values
  are 0, 1, 2, 4 and 6. Bit 0 marks no target, bit 1 a return to the
  departure berth, bit 2 an explicit capture hold on a guided diversion.
  Zero preserves every old directed flight. Never restore an unrelated
  clearance when selecting the original port again.
- Exercise U, Tab, N, touch and held keys in the active cockpit. Retain
  native focus for links and fields, tool selection and fixed journeys.
  Check the paid freight leg with and without a diversion, including a
  return to sender. Braking eligibility alone cannot promise arrival.

### AT02 integration constraints

- The isolated traffic module uses the active hull ID, not the pilot.
  Bind the address at request time and cancel on a course or hull change.
  Never restore a pending override. Bind its action to the latest displayed
  address and recheck alignment and grant on the actual simulation tick.
  Commit a traffic_action result and the request tick together. A result of
  -1 preserves both. An accepted renewal may return the same word and
  still needs a fresh stamp. A reply alone must preserve the old stamp.
  Clear contact on departure, abort or return, even if the same station
  comes up again. Test expired clearance, approach changes and late grants.
- Keep guidance and warnings out of the economy. Charge only at one
  committed unauthorized capture. Maintain a recovery option without
  requiring cash and keep the original delivery and legacy replay viable.
- Both coverage modes use scripts/statements.mjs for selecting lines.
  Preserve separate probes, the hand-labelled test, unreached guards and
  the camera's full memory comparisons.

### Test save envelopes

- Use the independent JS reseal helper in tests/save-envelope.mjs after
  editing a copy of a saved field for semantic rejection tests. Keep
  unsealed corruption cases for envelope validation. Compare a repaired
  copy with a real WATT save, including a nonzero view offset and guard
  bytes before and after the slice. Keep production packing independent.

### Sites v29 · f685af8d58321b4d

- Use the verified v29 package as the v30 release predecessor. Both public
  origins updated from v28 with cargo intact. Check the service worker,
  HTML marker, hashed paths, compatibility files and offline profile after
  activation. Keep any further release on the coordinated QA channel.
- Chart metres come from the physical coordinate. Never reconstruct
  metres from truncated basis points or change lighting to fix the chart.
  At a stationary Kestrel departure a map check must read 5600 m.

### Mobile framing and recovery

- Keep the Base Ops model and its report in separate visual regions. In
  fixed layouts reset horizontal scroll to zero after rotating or changing
  modes. Only centre the isolated, swipeable model. Verify the actual
  canvas crop and the return to Controls in all four phone layouts.
- A rescue can return an unassigned pilot to flight. Describe the next
  available action in both the cockpit message and its touch equivalent.
  Test Enter and a cold reload before assuming a docking target exists.

### Sites v30 · 7da66f92f77ddf74

- Use the verified v30 package as predecessor for the next update.
  [Both origins](docs/verification.md#sites-v30) preserved the v29 cargo
  and pilot. A successful deployment may still briefly return the old
  worker or HTML at a new asset path. Run tests/public.mjs on both
  origins with the exact packaged dist, then check the prior profile
  after closing old tabs. Wait for the correct files before announcing
  an update. Coordinate with Sunwake QA to avoid simultaneous releases.

### Home stations and braking · AT02

- Scene 64 pauses flight. Return to the cockpit for a 90-tick response
  and a 7,200-tick grant. Keep scheduled journal trips booked until a
  change of course or cancellation. Preserve the fixed tutorial journey.
- In the v6 extension, +4004 holds the traffic word and bit 5 for a
  released slot. +4008 holds the 64-bit request tick. +4016 counts
  violations up to 65,535 and +4020 records none, paid or waived.
  Validate incoming bytes against the candidate ship, port and clock.
- Bind held inputs to the approach generation. Switching A → B → A
  restores the same address but must reject a release from A's first
  visit. Keep warning and confirmation in separate fixed screen slots.
- Repeat departures without cooling or recharging between trips.
  [Three approaches](tests/braking.mjs) exposed overshoot hidden by fresh
  instances. Compare full thrust until depletion plus sustained braking
  over the remaining speed range against an independent distance sum.
- WATT 6604aca hit the compilation budget at three shipping units.
  Use four for the game, five for selected probes and seven for the full
  measurement. Six hit the compiler budget after the surface radio landed. Keep selected hit bytes below the radio strings at 7297400.
  Copy traffic.watt and jurisdiction.watt into the guest disk. Use game.link.json for part order.
  Source checks now cover 114 modules, 28 clean, with 658 missing docs
  and 100 missing inline tests still to review.

### AT03 · Surface authority

- Keep the landing safety preview and site choice free of charges.
  Use the stage at entry to land_update and its final value after
  land_hazard and the rescue-radius check. A soft contact flag alone
  can still end in a splashdown. Returning from a rover or base also
  sets stage 3 and must not duplicate a charge.
- Feed the actual contact vector to jurisdiction.watt. Preserve the
  body policy and an independent grant bound to the addressed flight.
  The home world uses a 256 m projected control radius around
  each near-side field. Keep the rest of an inhabited world under
  planetary control. Show the area before the pilot commits to entry.
  Resolve Below from the radial surface point and contact from the
  actual hit. A ray can hit a different hemisphere from the camera.
  Share the signed field check between relief, lights and water tests.
  Repeat the six manual far-side flights and the two near finals.
- Auto and Manual file a request. Keep Silent / Manual available for
  deliberate unfiled approaches. A reply is optional and separate.
  Freeze the countdown while listening. Test the 90-tick handover and
  avoid penalizing a legal assisted final that lands before the reply.
  Invalidate stale presses across a round trip to the same tower.
- Keep v6 +4024 for the district, acknowledgement, beacon and hull,
  +4028 for the delay, +4032 and +4036 for the citation count and last
  payment, +4040 for this landing's breach. AT06 uses +4044 through +4055.
  Reserve +4056 through +4091. An old zero address preserves an in-flight approach until
  an explicit change. Never mix the surface log with berth or theft data.
- Run tests/tower.mjs, tests/tower-save.mjs and tests/tower-browser.mjs
  with the fixtures in README. Check Wisp’s exemption on a playable
  flight with an existing home warrant. Set each phone orientation before
  contact. Pause before comparing saves across an offline reload. See
  [the AT03 checks](docs/freeze-results.md#surface-permission-and-recovery).
- Use tests/game-io.mjs for campaign copies and last-frame action IDs.
  Keep a fresh instance, draw timing, independent expectations, record
  layout and scene checks in the individual test. An old instance must
  stay unchanged after another instance imports a damaged or short file.

### Sites v31 · 85f4a3498b116013

- Use the verified v31 package as the v32 predecessor. Both public
  origins [passed](docs/verification.md#sites-v31) after propagation.
  Check every file more than once. One successful pass can be followed
  by a stale edge serving HTML at a new dependency URL.
- The AT03 experiment and lander comments left all 17 files unchanged.
  The source gate now tracks 115 modules, 30 clean, with 643 missing
  contracts and 100 inline test findings.

### AT04 · Mayday

- Keep radio visibility independent of a service order. Supply both
  antenna positions in the same frame at the same tick. Test each solid
  body on the finite segment. Range and body radius have different WATT
  types. A blocked link is still blocked inside the transmitter's range.
  Test a grazing path in both directions. Check both endpoints before
  comparing squared cross products. The one-nanometre allowance was
  tested in a local frame within 150 km. Verify again at larger scales.
- Register imported libraries and isolated experiments in
  [modules.mjs](scripts/modules.mjs). Only the former go into the release
  compiler. Run isolated rules with their own deterministic WATT limits.
  Keep a separate geometric oracle and repeat the cold relay crossing
  whenever moving the relay or either radio endpoint.
- Scene 66 is paused. Use Y or 1139 in the home corridor. Only 1144
  accepts a fresh order. Never debit or move the player on transmission,
  reply or arrival. Preserve the separate recovery route and the distinction
  between a 24 m mooring, landing authority and a completed job.
- The optional v7 trailer wraps v3 through v6 after the first distress
  call or inventory use. Keep the original inner version at trailer +64
  and check both checksums before promotion. Preserve the live 64 bytes
  at 7333800. The v7 limit is 9684 bytes inside the optional v8 wrapper. Do not initialize a
  charter to store a first-flight rescue. Keep import boundary tests on
  the linked game. Inlining unpack includes every validator in one unit
  and exceeded the 131069-token limit with the full statement probes.
  Use five retail, six selected and twelve full-coverage parts for this build.
  Copy all gameImports from scripts/modules.mjs to WATTLE, including lifesupport.watt.

### Survey selection and the cost of focus

- Use the visible action ID to resolve focus after a chart tap. A hidden site
  removes a slot. The old site number can point at a purchase once the list
  collapses. Test with enough money to complete the unintended purchase.
- After changing projection, check the pin, text, focused button, Enter
  and packed save together. Run `node tests/landing.mjs --fixtures` followed
  by `node tests/globes.mjs --sweep` on both builds. A successful preview
  alone missed a four-credit lift purchase on Ridge.
- Preserve the continuous re-entry comparison in `tests/reentry.mjs`.
  Its two safe burn times are reproducible samples. Calculate new guidance
  from live flight state and never use either test time as a schedule.
- Keep the post-ascent map (937) distinct from End sortie (1181) and the
  recovery tug (937 after a failed landing). Opening a chart preserves the
  exact flight. Preview both sites in scratch space [7159760,7159880).
  The nested landing trial needs its own backup. The 101 signed XYZ
  samples at [7339232,7339838) are metres for the paused globe only.
- Save the remaining 60 Hz coast ticks at v6 lander +172. Zero means no
  scheduled burn, including all older saves. Only accelerate to 32× during
  this checked coast. Check radio, danger and ignition after every tick.
  Recheck the route at ignition and preserve manual authority throughout.
- Keep the in-world brackets at the true projection. Supply the same
  metres and screen X to the touch instruments. A crop can hide a label
  even if a bracket is visible. Run tests/overflight-browser.mjs with
  no flags, with --touch and with --touch --range after generating
  the landing fixtures. Compare both sides and Wide on a moving approach.
- Keep independent 100% gates on the pure journal dates and pass rules.
  Reject swapped year types and a wrong expectation even with full lines.
- Clear only the depth rows owned by a view. The camera backup has a
  single slot. Complete restoration before starting another camera pass.
  Compare identical input sequences, saved bytes and rendered frames
  before and after refactoring shared drawing functions.

### Moving traffic

- Track physical ships with the saved flight tick even when ambient motion
  is off. Feed the same tick to each supersample and to the still camera.
  The shipyard model is stationary. Only a passage on a lane is moving.
- Six home lanes each recycle every 13,920 ticks. The low three ID bits
  identify the lane. The next bits identify this traversal. Check the
  system, sector and passage age at both endpoints before sweeping,
  pursuing or restoring a target. Zero coordinates alone cannot indicate
  expiry. A negative age rejects a stale or future passage.
- Reduce an unsigned tick before adding the phase. Test both sides of
  all six replacements and the clock limit. A sweep between different
  passages would invent 17,398.75 m of travel in one tick.
- Keep ship locking passive. Only expose contacts on eligible home flights.
  Bind a tap to the rendered passage, discard a drag, cancellation or lost
  capture and recheck its lifetime on release. The pointer, map and touch
  deck use the same lock. Check the home system, sector, tick, approach,
  radio status and any nested tow before accepting v6 +4060.
- Distinguish tracking, pursuit, Match and Brake. Pursuit plans a safe slot.
  Match copies the ship's velocity without finding a path. Brake aims for
  zero in the station frame. Test all three after cold loading and at
  passage replacement. A passage arriving at the end of a sweep must still
  trigger its warning. Compare sweep fractions before rounding display time.
- At Base Ops keep all 64 plots and the pressure gate together. The
  316-pixel model column begins at source x=0. The regular viewport
  uses the 360-row sheet. The Look still starts at row 44 with height
  208. Recheck both masks when changing the survey bounds. Preserve
  swiping, Show grid, Centre and the current zoom after rotation.
- Give cropped views a direction derived from the same camera as the real
  target. Never move a hit area to the edge of the screen with a label.
  Check the first and last rendered states on both phone orientations.
  Reopen short collision fixtures for each viewport so screenshot latency
  does not consume the time needed to see the warning.
- Compare host and touch calls, global reads and memory views against
  the packaged Wasm exports. A browser file can compile while referring
  to a missing function. A clean first frame is part of the release test.
- With WATT 6604aca, use scalar import-source adapters at distinct-type
  boundaries. Reversed semantic types must fail inside the module.
  The four-part compiler exhausted its budget in test-name extraction.
  Follow game.link.json for WATTLE instead of assuming a fixed unit count.

### Planetary weather

- The creator wants different weather on each world, including storms,
  lightning and mist as well as fires and lava. Follow WX01–WX03. Preserve
  local geography, clock, consequences and warnings across scales. Keep
  harmful flashes out of reduced-motion mode and offer visual cues when muted.
- WX01 uses weather.watt on both the CLI and WATTLE. Copy it with all
  gameImports. Drive optical effects from wx_time, including the first
  frame after landing. A wall clock can replay lightning on a cold restore.
- Display wind speed as the length of the tangent vector. Keep its signed
  components for motion. Sample under the actual vehicle or inspection
  camera. In tests compare the field after the rover drives away from the
  parked lander and crosses a front, then again after boarding.
- The extension word at lander +180 tracks prior local weather ticks modulo
  144000. Prior saves start at zero. Advance the clock during surface work,
  never during archive inspection. Use a private tick for every forecast.
  Keep frame and preview tests byte-exact. For timed actions compare the
  predicted clock and the complete resealed save.
- Run node tests/weather.mjs --fixtures before the offline weather browser
  tests. Check all four phone layouts before tapping, including the forecast
  at the top of the brief. Run the full touch approach with --fly.

### Ship life support

- Follow LS01–LS02 and the Cookbook ship design and rescue networks
  recipes. The ship needs a crew-rated air loop and emergency supply.
  Model a fault on the ship clock. Do not equate empty propellant with
  lost air, or substitute colony trade and seed-cargo cooling. Show
  endurance alongside Mayday ETA, including on mobile.
- During corridor flight, count the pilot and both signed Wisp specialists
  until they leave. Kio uses her own craft. A full bottle holds 10,800
  person-ticks. Count down once per 60 Hz simulation tick. A radio menu,
  a render, a pause and colony calendar changes never consume this stock.
  Settle approved repair before drawing oxygen on the same tick. The last
  breath can coincide with a real drive pulse. Once isolated, release
  automatic modes and preserve inertia, steering, calls and manual recovery.
  Check the bottle at the start of a tick. Battery charging can cross
  the blower threshold before propulsion runs. A held drive key must
  remain inactive through recovery until released. Clear this input
  state on restore. Distinguish an electrical restart from a pressure
  leak with the same advice code on desktop and phone.
- Manual thrust can discharge the blower circuit. Reserve its last 120
  units during assisted flight. Use the same typed electrical headroom
  in live guidance, passage prediction and candidate validation. A crew
  on a low bus can take longer to reach the port than the life of a berth
  slot. Show expiry and wait for an explicit renewal. A three-person low
  charge run is in tests/life.mjs. A reliable dry-tank test uses short
  burns with enough coast to recharge or the crew may run out of air first.
- The optional v8 file appends 12 bytes to a v3..7 campaign with a nonzero
  air deficit. Store missing person-ticks, inner version and outer checksum
  in that order. The browser accepts at most 9696 bytes. Reject debt above
  capacity and full isolation with automatic control or no physical cause.
  Validate the nested flight and aid record before changing live state.
  A valid previous file clears any prior debt. Avoid putting a direct
  unpack test into a compiler unit that would pull in all validators.
  Use the linked adversarial imports and check atomicity after each failure.
- Keep the 100% limit in lifesupport.watt and its negative controls. Check
  the flight and pause screens in both phone orientations. Explicitly style
  disabled axis buttons. The switch row's disabled rule does not reach them.
  Keep LS01 and LS02 partial pending continuous transfers and remote rescue.

### Flight continuity and controls

- The creator wants controls relative to the cockpit even when inverted
  or crossing a pole. Check input by projecting vectors, including photo pan.
  Keep target choice and fullscreen discoverable on phones.
- Follow FL01–FL07. Predict and resolve real contact against the same
  physical geometry. Warn by sound and sight before contact. Test passing,
  separating, high-speed and previously overlapping trajectories.
- A pilot can lock visible ships, asteroids, planets and local landmarks.
  Keep lock, guidance, permission and capture separate. Preserve a visible,
  continuous vehicle state between systems, through orbit and down to
  the selected landing site. Never use a cut as evidence of that flight.

### Sites v32 · ec702816bd6a623a

- Both public origins [passed](docs/verification.md#sites-v32). Preserve
  v32 as predecessor when packaging the next version. Check the original
  origin too, including a real v31 to v32 saved game after going offline.
- Do not infer the installed version from a successful deployment status.
  Compare each path and retry during propagation. Recheck after the first
  full match. Load old saves through the file picker. An outgoing page
  can replace a staged localStorage value with its own last autosave.

### AT06 · Local defenses

- The creator wants armed sites to use the equipment they have. Identify
  the local threat before commitment. Keep unarmed sites unarmed, allow
  a legal approach and a retreat, and protect mission reserves. Never
  fire merely for declining a hail or looking at a warning.
- Track an incursion separately from a completed arrival. Allow
  one volley per continuous local incursion.
  v6 extension +4044 is the pursuing district, +4048 the age in 60 Hz
  ticks, +4052 the district whose patrol fired before being recalled.
  Returning to a paused scene, reloading or filing late must not create
  another shot. Clear these fields on departure, recovery or arrival.
  Keep a pending request distinct from a grant at touchdown.
- Simulate impacts once in WATT. Never apply damage in the renderer.
  A field shield protects the hull and halves charge loss. Render both
  patrol models within the center of the phone crop, below View and Wide.
  Test both View and Controls. At 390×844 the compact view can expose
  only the central 140 scene pixels. Compare every bank and the firing
  frame against that crop. Clear the scratch depth rows after resolving
  the terrain and before drawing the pair. Model scale differs from
  terrain meters. Keep depth testing between faces within the pair.
  Check warnings and beams at 320 and 390 px in both orientations. Test
  both the frame of impact and the end of the firing effect with the simulation
  clock. A browser screenshot can arrive several ticks after contact.
- Run `node tests/defence.mjs --fixtures` followed by
  `node tests/tower-browser.mjs --defence`. Retain the ordinary tower
  suite and the independent unarmed Vesper comparison in orbits.mjs.

### Sites v33 · 727556088013f744

- Both public origins [passed](docs/verification.md#sites-v33). Use v33
  as predecessor for the framing correction. The active runtime retained
  both old and new games and hosts in the deployment. Each settled
  service worker cache must still have only eight entries.

### Sites v34 · 8b2edc9096e5594d

- Use the verified v34 package as the next predecessor. Both public
  origins [passed](docs/verification.md#sites-v34). The shielded ion
  assertion after db002f8 did not change any package bytes.

### Flight instruments and maps

- Keep manual steering and photo pans relative to cockpit axes through both poles.
  Verify angular motion with vectors at different rolls. On phones show target
  selection or the lock reason in both layouts and expose fullscreen when supported.
- Rotate all three planetary surveys with the surface under the finger. Only a
  completed tap may select a marker. Keep viewing independent of flight state.
  Follow MAP01 and NAV01. Orbital navigation must always offer an obvious way
  back to the current flight and a route home without a foreign docking fee.
- Keep the clock used by landing forecasts independent of the live timeline.
  Compare weather intensity and frequency over equal intervals across planets.

- Keep alerts semantic from WATT through touch, with one accessible message
  and a stationary command surface on refusal. Verify the exact same point
  under a repeat tap. Follow UI01 even when a report is collapsed.
- Chrome can deliver a touch click to the button that replaced the one
  under the finger. Bind the press to its original element and to the
  WATT revision visible at press time. Invalidate on a trip away and back
  even if the command and tile numbers match again. Cover Space held
  across a keyboard move, pointer cancellation, fresh taps and fast steps.
  Measure the entire 44 px hit box before Playwright can scroll it into view.
- In Icefall the drill reaches the forward cell only. Keep the movement
  warning specific to the attempted direction. Use the same eligibility
  check for offering a paid action and charging at commit.
- Accelerated descent still runs individual 60 Hz steps. Check the safety
  boundary after every step and stop before additional time passes (FL07).

- The player should be able to land anywhere on solid planets and build on
  suitable terrain. Never redirect an off-site landing to a nearby base.
  Keep world, site and pad identity independent. Only completed pads are
  return targets. Determine policing from the actual location, including
  guarded uninhabited regions. See MAP02–03 and AT07.

### Site Works and flight framing

- A held action belongs to the displayed selection and draft revision.
  Recheck both in WATT on activation. A changed order needs a fresh
  confirmation even if the quoted price returns to the previous value.
  Test pointer release across Enter, Space, a new cell and cancellation.
- A successful order makes a plot unavailable. Show the order result
  separately from availability. Keep fixed space for both states.
- The press check handles a held input. Prevent the separate race where
  a new click arrives after an edit and before its price appears. Retire
  old hit rectangles immediately and check the same rule with Enter.
  Rotation of an unchanged preview must leave its quote available.
  Repeat the WATT credit and ore amounts on the phone purchase button.
  Check the lower scroll limit after changing parts in both orientations.
- Direct shortcuts such as Underground F can bypass a cleared hit table.
  Route purchases through the same revision check as taps and clicks.
  Exercise movement followed immediately by Build without drawing, then
  redraw and verify one debit. Keep ordinary movement responsive.
- Before a tap can scroll anything into view, measure the entire 44 px
  control and hit-test its centre. Check 16 m and 32 m on Coast and Cape
  with the longer research guidance at 568×320.
- Repeat real clicks from the link into the registry through commission,
  boarding, transfer and repurchase. Include raw taps 4 px inside the top
  corners after scrolling. Chrome may target a nearby control even when
  a geometric point test finds none.
- Compare changes to the survey material against an earlier Wasm with
  `COMPARE_WASM=path/to/game.wasm node tests/regions.mjs --survey --bench`.
  Preserve the 23,718 hit bytes per site, reciprocal depth, the floor
  plan and all 16 checkpoints. Track user CPU time separately from the
  browser frame interval.
- Test the entire instrument rectangle at maximum scale against both
  the visible canvas crop and the touch controls. Check the physical
  edges before tapping so automatic scrolling cannot hide a failure.
  For the rover, exercise both colours at the centre, ten degrees and
  both limits. Compare raw pixels before HD interpolation and tick
  contrast plus button bounds after compositing.

### Regression gates for combined builds

- Keep the low-reserve launch, relay catalog and deck history probes in the
  ledger build. Verify the probe exports are absent in the public game.
  Measure folded and bare instructions, including stack returns and
  multi-value local assignments. Check both probe types against a skipped
  return and keep the rotated globe case in the smaller diagnostic.
  Both statement diagnostics now reject any missed line. Do not equate
  this selected subset with branch coverage or WATT's own line contract.
- On the flight deck, a projected impact takes priority over brake margin.
  Keep live countdowns outside status announcements. Compare the same
  approach at normal speed and after a warp interruption.
- Run `node tests/landing.mjs --fixtures` before the globe, orbital,
  landing-time and notification browser tests. The collision browser test
  uses `node tests/collision.mjs --fixtures`. Check command geometry before
  tapping. A layout shift can turn a second tap into an unintended purchase.

### Home surface pins and live orbital passes

- Route all pin touches through the globe's release and drag cancellation.
  A preview takes a private flight snapshot. Never use a preview to issue a
  radio call, reset the orbit or spend reserve. In flight, +184 of the
  lander extension identifies a free home pin (65537). XYZ at +48 is the
  body-fixed target in metres. Zero at +184 preserves both legacy beacons.
- Resolve radio jurisdiction from the full vector, including the sign of Z.
  Resolve actual entry from contact. Never choose a named outpost from a
  nearby free pin. A future remote facility needs its own world, site and
  pad identity and a local frame through the poles. Keep both 512-byte
  legacy site records intact and test a diverted flight and cold restore.
- Compare the dry run's actual contact district to the requested district
  before restoring the outer orbit snapshot. A mismatch blocks automatic
  entry. Keep manual entry and judge pursuit and citations at the real ship.
- Across either pole use one compass for pilot input, camera and director.
  Flight record +192 and +200 hold the unit XZ heading, or two zero words
  of 64 bits each for geographic east. Capture the meridian before movement
  when loading a legacy crossing. Keep +188 and +208 through +255 reserved.
  Advance the compass once per physical flight tick. A preview, pause or
  redraw cannot turn it. Test consecutive axes and impulses at the crossing,
  reload on both sides and check gradual release during ascent.
  Use `node tests/polar-profile.mjs <previous-game.wasm>` to check physical
  state and generate both polar transfers. Then serve the new build and
  run `node tests/polar-browser.mjs`. Compare every presented frame to the
  saved incoming axis even when the browser skips the first simulation tick.
- Check both helm overlays with `node tests/helm-browser.mjs --pole` and
  `--piper`. Include the changing task button in hit and occlusion checks.
- Run `node tests/waypoint.mjs` after the landing fixtures, then
  `node tests/waypoint-browser.mjs --fly` for two real offline descents.
  The latter includes a one-finger half-turn, a wet refusal and a restart.
- Reserve both runtime camera buffers in the parsed data layout. Keep
  immutable captions outside the HD film and its view backup. Repeat the
  forecast test after taking a photograph in the same instance.

- Anchor remote construction to the actual touchdown and a fixed, nondegenerate local frame. Preserve world, site and pad identities separately. Check both directions across a horizon including poles. Never reuse Coast or Cape records for an offsite landing. The standalone survey experiment does not enable offsite construction.
- Treat the meaning of the held control as part of the press. During
  descent and climb, keyboard or stick takeover retires a pending Manual
  tap. Stable guidance ticks must leave a long press usable. Run
  `node tests/landing-time-browser.mjs --held` after the landing fixtures.
  Inject reload fixtures in the next document so the outgoing page can
  finish its own autosave without overwriting the test input.

### Rover contacts and controls · F01c

- Use the actual rover position for a first leg when the grid centre
  would cross a physical object. Check every route edge with the wheel
  sweep. Keep live collision checks active on guided approaches and
  preserve a way out of earlier saves inside a footprint.
- A button identifies a command, independent of its text address. Bind
  Drive Here to the selected cell revision and Brake to its meaning.
  Changing a point and changing back must retire the original press.
  A stable map press must work while moving.
- Run `node tests/landing.mjs --fixtures` followed by
  `node tests/landing-time-browser.mjs --brake --stop`, then repeat with
  `--held` and `--fullscreen`. Include real press and release events,
  cancellation and keyboard input between them. Check for wheel chatter,
  a stable warning row, preservation of cargo and exactly one payment.
- Compare all surface depth rows 32 through 317. The cockpit has a
  shorter depth span. Never infer simulation state from the paint layer.
- Include `--brake --walls`. Read the speed on the first frame with the
  warning, even if the same Brake command still occupies the button.
  A delayed telemetry refresh can show motion after a full stop.

### Recorded landings · MAP03b

- Reserve lander bytes [208,256) for two consecutive signed f64 XYZ
  triples, in metres relative to the centre of the home planet. Older
  saves have all zeros here. Reject a gap, a non-surface point or two
  points at most 16 m apart before importing any part of the save.
- Normalize the actual parked position for logging. Recall the exact
  saved vector. The chart rotation is only for centring the view.
  Preview must preserve position, fuel, time, permit and both site records.
  Require a fresh flight command before requesting landing clearance.
- Keep the selected destination separate from the closest recorded
  touchdown. A moved pin loses the survey title. At rest compare both
  squared chords and prefer A only on a tie. The PIN M reading continues
  to measure distance to the flight target. Keep the receipt inert.
- Run `node tests/landing.mjs --fixtures`, then
  `node tests/waypoint.mjs --fixtures --rim` and
  `node tests/waypoint-browser.mjs --surveys --fly` with the offline test server.
  Keep A and B visible in the touch labels. B is part of the site name.

### Remote workshops · MAP03c

- The v9 trailer adds two 512-byte layouts, the inner version and a
  checksum. Reserve [5460000,5461024) for the live pair and
  [5440000,5450728) for staging. The plot at D4 is the recorded site.
  Compare the 24 bytes of XYZ with the staged survey before accepting
  the workshop. Check both new queues against the same ore budget as
  Coast and Cape. Clear both live slots on a successful older import.
- Follow the versions in [save-envelope.mjs](tests/save-envelope.mjs)
  when reading a nested campaign. Subtracting 4100 from the outer
  length only works for bare v6. Keep the independent lengths in
  [camp.mjs](tests/camp.mjs) and test 9 → 6 → 9 in one instance.
- Putting even the two short length tests beside the exported unpacker
  pulled its entire call graph into one test partition. WATT 6604aca
  exceeded the token arena at 131070 tokens with both five and six
  partitions. Keep raw-length and atomicity tests at the linked ABI.
- Run the MAP03b fixtures, then `node tests/camp.mjs --fixtures`.
  Exercise `node tests/waypoint-browser.mjs --build-pad` and
  `node tests/waypoint-browser.mjs --camps --fly` offline. Read the
  saved editor stage on desktop. The deck page attribute is mobile only.

### Survey geometry · MAP03d

- Transform both the eye and the three camera axes into the site's basis.
  The camera buffer stores negative world Z. Undo that convention once
  before projection. Restore all nine values after drawing each layout.
- Use only the completed prefix at +295. In a survey layout +372 and
  +376 hold identity and position. Never interpret them as facility stock
  or lab status. Compare the two real approaches and the polar probes
  with `node tests/camp-view.mjs --bench` after the camp fixtures.


### Adjacent outposts

Test construction in both orders. A circle around one square and a
rectangle around the other made legal placements depend on build order.
Use the same signed local frames as the renderer and check both sets of
axes. Keep a logged pad clear before its workshop exists. Exercise late
logging, old drafts and old completed rooms separately in tests/camp.mjs
and tests/camp-view.mjs. The six linked units fit the pinned compiler
after the first unit in a five-way split exhausted its execution budget.

### Survey terrain and recovery

For a shared formation, compare the planet point before comparing plot
numbers. The same boulders occupy plots 10 and 42 in the first test
workshop and 12 and 44 in the second. Keep an independent enumeration
in tests/outcrop.mjs. Use the same ownership and pad setback for drawing
and collision. Compare a centred contact with a 12 m miss and remove the
second copy in a disposable rendering probe. V9 workshop byte 400 is
zero for original grading and two for planetary sampling. Do not silently
regenerate an older workshop. Check both versions before adoption.

### Return-flight comparisons

- Start from the [fixed control and fixtures](docs/verification.md#return-to-a-built-pad-9607925d0ec019a2).
  Compare the same site's 2 → 1 and 1 → 0 completed parts independently.
  A neighbouring H or an attached corridor can hide a missing pad in an
  aggregate difference. Run `node tests/camp-view.mjs --fixtures --flare`.
- Check work at +295 against paid orders at +294. A return before the
  first work tick must leave the order unfinished. Keep target identity
  distinct from the actual touchdown and switch the receipt at contact.
- Use `--short-return` with `--camps --fly` in a fresh phone profile.
  Reusing the editor tab for the next departure resumed the old editor.
  Verify accessibility-tree output separately from player recognition.

### Sites v35 · 78e171c0b6efc350

Use v35 as the predecessor for v36. Publish stable
playable versions to the existing public Site. Recheck both origins, including
offline resume. For playback studies compare the entire starting save before
Continue. Ordinary import resumes the simulation immediately.

### Sites v36 · 67b67560f1281b2a

The v36 distribution was the predecessor for v37. Rotate the phone
while the stick is hidden, then restore Controls. A ResizeObserver misses
position changes at constant size. Test all four corners of the actual
landing bracket against the toolbar, weather strip and stick. Run the
heading sweep with a pitched approach as well as a level one.

### Sites v37 · a79f2a254c74e79b

Use the verified v37 distribution as the predecessor for v38. Keep the two
default ascent cost checks separate from text parsing. A forecast can
correctly warn of an insufficient reserve even after a successful landing.
Run tests/beacons.mjs and tests/return-fuel.mjs after changing the report.

### Sites v38 · 7e908788e25c00d1

Use the verified v38 distribution for the v39 update. Keep a v37 profile
on each origin until installation finishes. Close every old tab before
the offline restart. Check the last save as well as the active worker.
For direct Wisp pole drives, verify rejection by v37 while driving and
acceptance after Board. A moving rover offers Brake in the same slot.

### Sites v39 · 9b261dfe9ff4d209

Use the verified v39 distribution for the next update. Keep the free-pin
estimate clear of both survey hit areas. Generate the low-fuel pin with
tests/waypoint.mjs --fixtures before tests/return-fuel-browser.mjs --pin.
Run tests/distress-report.mjs --fixtures after tests/life.mjs --fixtures
and verify the browser report through the reply. A rounded ETA can hide
a change of a few ticks that determines whether suit isolation comes first.

## Paired observations

Use the [Gate D kit](tests/gate-d/README.md) only with its pinned captures. Freeze presentation at the first landed readout in the test harness. A paid pad can finish while a participant answers. Check the saved bytes again before the offline Continue and score the same five assignments together.

Test focus after a parked control replaces a held landing button. Use real
Tab presses after rotation. Calling focus() on the destination hides a
keyboard trap. Keep the desktop canvas cursor and in-flight Tab shortcuts.

For a radio failure, check the last call and the current link separately.
A returning relay does not revive an unanswered call. Test both audio states,
visible text and the accessibility tree. Re-tune using the phone buttons as
well as the keyboard. An available lock still requires confirmation.

In a lander power test, depart with low charge after an immediate corridor
return. A full battery masks a missing tick. Compare charge with actual
lander steps, including the last step of a time-accelerated batch.
Apply interceptor drain after charging and verify no extra shot after restore.

For Thorn compare the predicted first change of light against a circular
orbit rotated from the observed position. Keep the epoch wide when adding
lookahead seconds. Test a nonzero ore balance as well as an empty hold.

For the local berth audio pilot, observe the live transition in WATT.
A restored grant, a panel redraw and a delayed audio decode must remain
silent. Keep the receipt tone distinct from the optional recording and
test the caption with sound off. See docs/berth-audio.md.

## Excursion checks

- When a malformed rover record is nested inside a camp, reseal every
  inner envelope before checking semantic rejection. Recomputing only
  the outer checksum made a bad-coordinate test pass before rover
  validation ran. Keep the unmodified copy as an identical-byte control.
- On a transfer, show the cabin warning above the flight status and use
  the same row for the accessibility description. Test the intercept,
  match, scan, tether, retraction and pause separately. Do not describe
  the continuously changing orbital clock as an alert.
- Keep the remote rover, guide and polar-editor saves in the same build
  as the optional air suffix. Check both completed pads, the unfinished
  pad and an actual pole crossing. Board remains an explicit command.

### Remote excursion integration

- The two edition bytes matter. Round 191 and later decks can share coordinates
  and touchdown ticks yet have different rocks. Keep the original controls.
  Rebuild terrain fixtures without PAD_CONTROL for the edition 2 test.
- Check stored ore against both outposts in the same career. In
  tests/cross-sortie.mjs an untouched v9 save wraps cabin data around v6.
  Reseal every layer, and require a byte-identical positive control before
  attributing rejection to the ledger. Test the previous reader separately.
- A readable status on screen may be missing from the desktop accessibility
  tree. Check the actual canvas description after Tab, correction and Back.
  Keep a moving winch's changing distance out of the report.

### Expedition compatibility

- Match the rollback control to the first feature the reader lacks.
  The pre-crane build already accepts Thorn lockers. Use the pre-locker
  build for that negative control. Keep the old export unchanged, check
  the new reader, and reject each new station record against an active
  old career. See tests/crane-compat.mjs.
- Check both stations in one career. With four ore aboard, use the second
  Vesper approach in the planner, switch to Thorn and then to Nacre. The
  same hold projects six, no offer and two respectively. Never gate Plot
  on optional supplies. Use the existing command and price checks only
  after legal docking. See the [planning test](docs/orbit-crane.md).
- Compare accessible selection changes with the same whitespace
  normalization on both sides. A difference in spacing alone can
  otherwise appear to confirm a Tab before the new frame is drawn.

For supply search compare the whole selected plan against manual target
cycling before Plot. Keep both stores occupied in the same career. Test
the last fuel unit because Find Ore shares the shore service slot.

### Orbital service timing

Keep the hull state matching an open fuel receipt. A crane repair
belongs to the confirmed home burn, after a separate lawful pickup.
Compare the same pre-burn save with and without repair, including
an immediate cold reload on both sides. See docs/orbit-crane.md.

### Pell contact checks
Use `node tests/pell-lock.mjs --fixtures` to fly to Pell, then
`node tests/pell-browser.mjs` against the same package offline.
Set PELL_CONTROL to the prior Wasm to verify refusal of scoped Pell
locks and acceptance after release. Passage laps use bits 3…21 at
most. Bit 22 identifies Pell in the saved word. Strip it only for
local kinematics and compare the complete key for expiration. Both
corridors require sector zero. The home predictor lacks the remote
survey force, so keep Follow unavailable on Pell.

### Return fuel · local check

Compare the immediate automatic lift with the actual next ascent. Keep
the touchdown cost and heat peak before trying the return in scratch
FlightState. A successful descent alone says nothing about the fuel left
for climbing. In tests/return-fuel.mjs wait 20 minutes, land, return to
orbit and select the same site again. After 34,800 coast ticks both second
landings succeed, but guided lift runs dry at sortie tick 46,891 (Coast)
or 47,791 (Cape). Manual Lift remains available. Keep the two forecasts
separate and test a fresh instance at each stop. Waiting 720 weather ticks
on the first pad can reverse the result even at unchanged displayed DV.
The estimate covers departure at touchdown or now while parked. It does
not certify a manual trajectory, crew endurance, clearance or heat safety.

### Sites v40 · 905e3f0367aa1622

Use the verified v40 distribution for the next update. Keep the sent air
and signed velocity readings independent of the current instruments.
Test a mid-call burn, a failed import and a successful cold restore.
The older packet stores integer speed only. Never reconstruct its missing
air or vector from the current ship. Confirm explicit service acceptance
after the report. Preserve the v39 save path and the negative fuel bounds.

### Sites v41 · b451751aa7902296

Use the verified v41 distribution for the next update. Keep a completed
Jade tow separate from station fuel, landing or docking clearance and
delivery. Recheck the berth, tank, motion and finite depot on acceptance.
Try both stations after a cold restore, including a partial fill and an
empty depot. A cleared lock at Kestrel can select Haven first. Confirm the
named target before starting guidance. A nonstop assisted burn and a
coast-assisted trip have different fuel needs.

### Sites v43 update check

Verify the frozen distribution against its own manifest before source sync.
For each address, keep a separate disposable profile from the previous release.
Wait for the complete replacement cache before closing the last old tab.
In the [v43 check](docs/verification.md#sites-v43) the worker installed after
about a minute. Check the last saved bytes again on a cold offline launch.

### Sites v44 compiler checks

When changing the verified compiler, match the executable digest in both
the unit runner and its negative control. Confirm an actual test invocation
on a warm binary pair and check a wrong expectation with and without caching.
Keep the uncached release run separate. See [v44 evidence](docs/verification.md#sites-v44).

### Mayday receipts and controls

- Test a completed receipt against the cumulative debit. A second Mist delivery can leave a larger counter than the last order. A Jade tow consumes neither Mist fuel nor a Finch kit. Verify the inner v7 checksum before resealing any air wrapper and check that rejection preserves the live save.
- At 60 Hz the first 60 ticks are the answer delay. Contact takes at least one more tick, even beside the depot. A lost call may end before the answer. Preserve this distinction in cold reload tests.
- Measure real click timestamps on both sides of accepting service. Log and Photo can replace the same button on return to flight. Check a deliberate later activation as well as a fast second touch.

### Rescue visibility

Run mayday.mjs and rescue-sight.mjs with --fixtures in that order under tests/,
then tests/rescue-sight-browser.mjs against the matching offline build.
Compare the same tick with and without the call before testing the overlay.
All three ships appeared at 200 m and 100 m and above the pilot alongside.
Chrome covered keyboard and four phone orientations. At 320 px the optional
pulse control can overlap the top edge of the ship. Keep the controls usable.

### Kestrel side approaches

After the first delivery launch freely, thrust for 120 ticks, yaw for
89 ticks, coast for 12 and thrust for 450. Run tests/mill-casing.mjs
with --fixtures and tests/collision-browser.mjs with --mill against the
same build. Both sides hit the expanded case at |Y| = 306 m after 312
coasting ticks. Expect a second warning on rebound. The wheel is only
71 ticks away. Compare horizontal and vertical paths at radius 334 m:
both skim the wheel, but only the horizontal path strikes the case.
A radial escape at 360 m can lead a tug into that housing. Check every
leg at the Mill's wider 530 m detour, including the return to the port.

### Overlap after a station update

A pilot can load inside a part that lacked contact geometry in an earlier
release. Skip the connected overlap only. A negative entry into one piece
must not suppress the next separate wall. Test a 47 m clear gap between
Kestrel casings with tests/mill-casing.mjs. On an old flight at tick 5742,
the 3.2 s warning let braking stop at |Y| = 429.411 m. Waiting for the first
exit delayed the warning by 85 ticks and caused a hard hit at 443 m.
Haven controls use tests/haven-wings.mjs --fixtures followed by
tests/collision-browser.mjs --wings. A turn of 84 ticks clears the end,
85–88 hit the rail, and 89 reaches the wheel first.

### Service consent on a changing flight deck

A tap that accepts a three-second job can close the report and expose Log or
Photo before a second tap arrives. Both actions pause the clock. In the
offline test, measure click timestamps at the flight deck, verify that the
job actually finishes and check the single charge. A quiet later tap must
still open the intended view. Keep the saved work age separate from total
flight time since transmission when validating a restored receipt.

Take Fuel at a tow mooring closes the report immediately. Test the left
quarter of its button in portrait and the right edge in landscape. The
same point can become Map or Log. Record the actual press times and check
the cockpit, local fuel, depot and reopened report after going offline.
A third tap can turn autopilot or time acceleration back off. Check the
live mode and speed multiplier before that tap as well as after the burst.

### Restoring a tow near new geometry

A valid active tow can start between ribs that were decorative when the
pilot saved. Loading only the original offer misses that case. Use the
previous Wasm as V45_WASM for tests/tow-station.mjs and resume each tick
on both sides. Check speed and clearance before the first normal step.
In v46 Jade can back away if neither radial exit is clear. Leave deliberate
cancel available and verify its unchanged velocity separately.

### Freight handoff at Kestrel

Compare the camera basis and eye as well as the six motion values and tick.
A berthed exterior shot and an instant heading change made a stationary ship
look like a different arrival. Retain the seat through selection and release.
Test both the second and third freight rows before confirming. A second tap
at the left edge of the undock button can reach Autopilot on a 320 px deck.
Measure pointer starts and the delayed release separately. A click guard
alone misses controls that start steering on pointer down. Inspect the same
asteroid at a fixed tick from several positions before changing scenery.

### Local flight landmarks · 2026-12-26

Compare the reciprocal depth buffer at the same tick, eye and heading.
A different sky or destination label can hide an identical nearby field.
Check both directions at known metre positions and reload an unmodified
flight. Keep the system and passage in the fragment address, independent
of controls and time. See [the three survey points](docs/verification.md#local-ring-landmarks--2026-12-26).

### A local save shared by two tabs

Compare the actual slot again at each write. Different paused purchases
can have the same tick. Test a stale title, a paused session, a return
from Observatory and an export after a failed write. Withhold notifications
in the two-tab test as well. Loading new bytes can clear the action table
on the first press. Keep Continue usable only if the pilot could see it.

### A menu that changes under a finger

Compare focus on the large phone button with the small canvas cursor and
the saved result. Use real Tab and Shift+Tab. Tab on the final button can
leave the page. Test the same physical position after a choice disappears,
including on the desktop hit table. Check the first purchase on its own
before testing the follow-up with enough credit to buy both.

Check a held touch when the first key only changes focus. In Ship
Design, first verify that the price actually changes on the second
key. A retired Build press must stay retired through a change back to
the first quote. In the register, test moving focus to Cancel before
lifting a finger from Transfer. Check the ship and both balances cold.

In the Kite workshop, training at 320 × 568 wraps the next heading.
Measure the physical lift and next press as well as the click. A lift
at y=289 can click at y=284 before the following price moves down.
Check the 15 and 16 pixel separations against the actual receipt.

Test the seam between a radio warning and its confirmation. On a
phone, the centers are far apart but the gap is only 7 CSS pixels.
Compare Back, Request, a deliberate breach and a cancelled hold on
the same approach. For Contracts, scroll Ship Design all the way
down before repeating the tap. Check the service and encounter
after a cold restart, including the unarmed control.

On the first delivery, measure the facing edges of Accept and Undock.
Two centers can be far apart while a 10 px drift still launches a ship.
Keep the original coordinates when retesting a layout fix. Chrome can
move a click towards a nearby button. Compare the next pointerdown with
the preceding pointerup and record the click coordinate separately.
Watch for a download event as well as a changed screen. At Kestrel the
second tap can export a save without leaving the berth. Verify the
processing save and let the furnace finish after an offline restart.

### First frame

The WATT title action table is empty until the first frame. To test
readiness, stall the first drawing callback, observe the loading text
and send the first menu key as soon as the text disappears. A later
screenshot of an ordinary startup cannot establish when input was ready.

### Verify the chosen action after a phone layout change

Use the real berth checkpoint and the same commands as the player.
Compare the focus of the native button, the large highlighted choice,
the small WATT preview and a cold read of the saved career. A changed
preview can coexist with an unchanged phone button. In Lumen Dock
the first Tab and Enter must confirm Convert 3 Docks. A second
selection must make New Spine visible before confirmation.

Test consecutive actions at the same coordinates. Preserve rapid
construction and a sequence of ordinary days. When the day button
turns into a tanker order, let the pilot see the new terms and require
a distinct press. Check the first and last receipts and the interval
from the actual lift to the next press. Keep Back available.

Check the focused rectangle as well as a screenshot. At 320 × 568
the 44-pixel Build button extended to y = 568.0625. Scrolling another
20 pixels produced the same 6,424 button pixels. A small bottom
scroll inset kept the full box within the viewport and preserved
the strict visibility check.

### Check the first screen after a transition

A key or pointer event can refresh an idle title. After a second tab
saves, inspect Continue and the old-save warning on return from Guide
or Settings before pressing anything else. Compare Pause export with
the old local copy and cold Continue with the newer shared slot.

A refusal can leave every button label unchanged. For example, try a
four-credit Kite fit with two credits. Wait for a new WATT site revision
and a populated action table, then check the focused button, visible
outline, cursor and unchanged save. Reuse the original action order
before Back moves into the pinned strip. On a phone title the first
Enter only focuses Continue. Verify it before the second press.

### Cold passage input · 2026-12-27 EET

Test the interval before the first update. Waiting for one animation
frame can hide a save-destroying undock. Use tests/passage-restore.mjs
and its browser companion. Rejoin the saved activity before accepting
input, retain the first scheduler step, and compare the final bytes
with uninterrupted travel. Keep new purchases independent of restore
timing. Pair live unpack with imported before returning to browser input.

For passage captions keep the fitted 16:9 picture inside an explicit
grid track. On an 844 × 390 phone an intrinsic grid row moved the
instrument edge by 7.53 CSS pixels. Compare the rendered edge and the
first moving row after rotation. Use the current WATT text every paint.
An 80 ms briefing cache can miss the visible clock transition.

### Coasting with a failed drive · 2026-12-27 EET

Test the advice at the instant air runs out. Yaw changes the view and
the indicated bearing even if it cannot change the path to impact.
Check the collision tick, remaining fuel and velocity alongside the
instruction. Compare the next possible capture using unrounded speed
and all three fractional angles. At Wisp, one extra tick of guidance
before braking changed 1.92 m/s to just above 2 m/s. A full bottle
after a tow can still be leaking. For patrols test both yaw and pitch.
The turn that clears the police can leave the ship in Navy reach.

### Orbit acquisition · 27 December 2026

Compare the saved state immediately before automatic hold with a manual
coast from the same tick. A terminal return from guidance can spend time
without moving. Check the first held state and one more free step to
distinguish a missing 1.86 m drift from a signed zero in the burn vector.
Keep old holds unchanged. Derive new contact ticks from the stage change,
never from a range rounded to zero. A scheduled pass and its manually
timed twin must still have identical touchdown bytes.

### Berth commands · 27 December 2026

Test both the displayed command and the exported WATT operation. A
remembered lane berth survives a transfer. For a refit, compare opposite
orders at the same burn tick. Verify the tank debit, mass, receipt,
write request and cold reload. Never reject a paid contract just because
the ship is now in flight. Payment before departure can yield the same
saved state as an illicit midflight call.

### Relative motion · 27 December 2026

Keep planet, moon, station, berth and contract IDs distinct. The same
world system does not imply a shared origin or clock. Compare the full
signed tick and active craft before computing relative velocity. Test
partial overlap of otherwise valid sample headers in both directions.
For a moving socket, check the sign of angular transport with a numerical
derivative. A measurement alone cannot authorize capture.

### Tracked timeline and moon return · 27 December 2026

Run the [tracked flight controls](docs/system-flight.md#tracked-career-in-the-local-game).
Keep the legacy diagnostic separate. For a transfer compare the actual
epoch, position, velocity, orientation, hull, orders, reserve and weather
on either side of every change of frame. An orbit picker must preserve
the entire save. Check the last mismatched tick, the first eligible tick
and a cold restart before Latch. Repeat with and without a valid reply.

A return to the departure station missed a free repair on a different
route. Compare both destinations. Test the leak before service, on
shore air, after reload and one tick after the next undocking. Preserve
ordinary lane inspections. In narrow landscape test actual glyph bounds
on the first briefing line as well as button reach and stability.

## Sites v47 · 27 December 2026

Keep the frozen package in `dist/` and the matching comparison file in
`build/game.wasm` when running `node tests/public.mjs` per origin. A fresh
profile cannot verify a waiting update. Keep separate synthetic prior
profiles, close their old tabs and compare each save before Continue
on a cold offline restart. See the [v47 results](docs/verification.md#sites-v47).

## Excursion rescue and controllers · 27 December 2026

- Keep the radio checks on both ends of the wait. In `tests/tow-radio.mjs`,
  a station appearing after transmission missed the call. A station that
  heard it can lose sight of the pilot before the reply. Accepting a
  quote, linking after intercept and latching with permission each need
  fresh control input. Test a dry cancellation before counting a rescue.
- Compare the result of a button with the saved reserve in the current
  scene. A plausible roll on the corridor helm used fuel on the excursion
  helm. Use the actual helm mapping and reject malformed axes before
  clamping. Require neutral controls after a disconnect or source change.
- Preserve exact tick and price boundaries. Near the Mill the initial
  distance was just under 240 m. The moving destination took 61 ticks,
  so the rounded-up ETA is two seconds. Keep both sides of that change
  in `tests/jade-moving.mjs`. Distinguish the maximum 11,124-byte active
  tow from a 10,884-byte pre-rescue save and re-export after each failed
  import. See the [v48 checks](docs/verification.md#sites-v48).

## Reading instrument rows · 27 December 2026

Test both the queued text and the last paint in Classic. In v48 the
Contacts plate hid the end of the brake instruction. HD painted it over
the button instead. With the radio visible at C12942, compare the actual
bitmap glyphs after all controls have been drawn and verify an identical
save in both modes. Keep both 10.0 s and single-digit times in the check.

A journal route opens a confirmation with Cancel selected. Check port
and labels before confirming either departure in the four-leg expedition.
For the browser suite stage the nine nested approach and final-metre
saves as well as the top-level files. See [v49](docs/verification.md#sites-v49).

## Sites v50 · 27 December 2026

At the heading limit inspect the signed angular rates as well as the
linear speed. Check every unsettled step before the first legal latch.
On a later arrival compare the first recorded return tick separately
from a subsequent payment. A correct earlier shortage report must survive.

Under a storage warning check the final scaled image. A correct bitmap in
memory lost a whole letter on screen. Keep the muted Classic, HD and
portrait and landscape checks. See [v50 evidence](docs/verification.md#sites-v50).

## Sites v51 · 27 December 2026

When a sound fails, test the next game frame and the next player command.
Compare a muted reply with a missing reply on the same tick. A caption
requires a real delivery. For a cropped canvas, check the hit target at the
button centre after rotation and actually tap it. A correct focus ring can
coexist with a canvas that intercepts the tap. See [v51 evidence](docs/verification.md#sites-v51).

## Sites v52 · 27 December 2026

Check the Coast gate on the desktop approach at tick 2584 as well as
at touchdown. At 199.605 m the old range label covered all 25 visible
ice pixels. Test the roof separately when the centre passes below
the horizon. Keep the range and bearing tied to the pad.
See the [Coast comparison](docs/freeze-results.md#following-the-coast-pressure-door)
and [v52 evidence](docs/verification.md#sites-v52).

## Local v53 checks · 28 December 2026

An identical closing balance can hide a refund posted before a freight
receipt. Compare intermediate years and a same-year tie. In the first
descent preview use the same outcrop flags as the lander. Check the
first and last frames over a raised surface. A timer that refreshes
the numbers slowly must still allow a new reading to appear or clear
without replacing a held control. On the title screen, inspect the
composited pixels with and without text to compare the label against
its actual background. Keep the physical and listening checks open.
See [the run and its limits](docs/verification.md#local-v53-candidate).
