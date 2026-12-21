# Working on Sunwake

Sunwake is the game. Perihelion is the project and recipe name. Echoes of the Ring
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
  Check the branch, diff and status. Preserve unrelated work. Do not push this
  repository or change Site visibility without permission.
- Work by module. The creator encourages parallel workers with isolated Git
  worktrees and WATTLE disks. See the adjacent WATT project's
  `docs/develop-toolchain.md`. Use a separate disk per worker and one client per
  disk. Review changes and integrate on develop. Keep the compiler checkout
  untouched. Never put credentials or host Git state in a disk.
- Use the WATT guide and adjacent WATT checkout, especially
  `docs/writing-watt.md` and the implemented profile in `bootstrap/seed.md`.
  Document actual compiler limits and reproducible suggestions for WATT.
  Keep a clean native build and test in WATTLE when supported.
- Use the Sites skill for hosting. Keep the browser build static, local-first,
  independent of Studio and WATTLE. Preserve the existing Site and its audience.
  Use Chrome to inspect visuals and test real input, storage and offline behavior.
- Keep this file and the README current. Separate measured results from plans.
  Record versions, fixtures, invocation, control, expected and actual outcomes,
  gaps and decisions. Never report a gate as passed on the strength of a screenshot.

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
3. Hold C, The Silent Orbit, for B evidence and review. Preserve the intended
   direct choice of human or nonhuman origin, authored mystery, satellite,
   recovered executable controller and repeatable journeys. See
   `perihelion-development-c-adventure`. Research bases, geography, acquisition,
   interstellar travel and deep time in `perihelion-development-d-expansions`
   remain optional experiments. Revisit the broader design as evidence emerges.

## Design and engineering invariants

- Give the pilot agency. Observe, choose, fly, act, see the lasting consequence,
  decide whether to return. Favor coherent fictional science, mystery and moments
  of wonder like the interactive eclipse at wattlang.site/demos. Use original
  visuals and legible retro instruments. Protect the flight view. Provide keyboard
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

## Evidence before expansion

Run `npm test` and browser verification documented in README. Keep adjacent WATT
tests, independent tests and a deliberately wrong expectation as a negative
control. Aim for 95% critical physics and economy line coverage where measurable.
Validate browser and second runtime reports separately against
`tests/fixtures/orbit-transfer-01.json` before comparing exact SHA-256 state
and event hashes. Include six versions and seed, save then immediately reload
at tick 30000, warp 2 at 60000, restore 1 at 90000, finish at 120000. Markers
are post-drain operations, never domain events.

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
