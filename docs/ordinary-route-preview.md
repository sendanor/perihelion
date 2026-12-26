# Explicit ordinary route departures

Isolated prototype based on `f039be4`; do not publish from this branch.

## Scope

The accepted freight action 53 remains the same cancel-first journal preview
and fourth-row Undock action 84. Extend that same route-selection contract to
54 (Kestrel to Echo), 60 (Haven or Echo to Kestrel) and 68 (Lyra Gate to
Meridian). Selection belongs to the current journal and records a transient
route action ID, not a save field. The independent physical berth still owns
pilot position and camera; selection displays actual origin, destination,
range and appropriate heading. Cancel/escape, cold Continue, stale action
and repeated old-row pointer cannot start flight. Launch validates the real
berth and sector, commits the existing departure/fuel/job path exactly once,
keeps its local heading and never engages automatic guidance. The pilot or
explicit autopilot turns during actual simulation ticks. The old gate crossing
and probe transactions remain separate. Existing tests explicitly choose the
new undock; no blanket auto-confirm helper or weakened capture assertion.

The ordinary story cockpit (legacy `system_id=0`, sectors 0,1,2) uses the
live saved pilot XYZ/basis while docked and flying. Explicit Photo Mode still
selects the exterior view. Other system berths retain their existing cameras.

## Exact boundary

The old lane-frame architecture is unchanged. For 54 from home sector 0 to
Echo sector 1 (and existing 53 return from Echo's lane), only explicit undock
changes the legacy sector. Local position/velocity/attitude and camera arrays
are equal before/after that commit. This does **not** prove preservation of
canonical world position, celestial direction or debris identity between
sectors. `planet.watt` still uses different local giant offsets, with unequal
radii from shared Kestrel at the same epoch. The accepted fragment address
ranges avoid duplicating local rocks but are not a canonical spatial catalog.
No made-up transform, random scenery, planet or collision geometry change,
save rewrite or fake inter-lane travel introduced. The separate developer
audit describes the needed common body/berth positions and frame transforms.

Free flight 1120 was already an explicit undock; it retains its legacy heading
and sector handling pending separate source/physical frame review. Lark
61–63 retains its explicit deploy-and-fly transaction; separate program preview
requires respecting the active-probe save validator and launch stamp. Do not
move its timing before actual launch; review separately. Fictional gate
crossings remain intentional time-bearing transfers (not normal corridor
teleports). The actual berth/orbit/lander sortie boundary requires a separate
physical rendezvous design and is not modified here.

## Local verification

- Pinned WATT `c710564`, host SHA-256
  `107045724ff55684778439f12eb473ef27718ee7510fcc9197054885d9f81e81`.
- Native shipping-only link 10.89 s, peak 200 MiB, local package
  `5ac52a82d3c85207`, Wasm SHA-256
  `b8b7cb9ff258beafe811677afd48113eb1254e58146896b0e2ab46e76df519f6`.
- `tests/corridor-preview.mjs`: actual fresh first cargo, both founders, route
  54 across sectors (local pose only), fully manual 60 Echo return, 54 within
  same sector, actual Lark/gate flight then 68 Meridian, and home freight then
  60 from Haven. All selection/cancel/stale pointer/held input/cold save and
  real physical capture checks passed. Baseline exact f039 game from the
  separate untouched build (`e55145c8539accbed155bcbc5d3e4cc7209e7fdd950bbb866255f8ad952fa6d9`)
  fails the first Echo preview assertion (scene 1 rather than 10), as expected.
- Previous `pilot-continuity`, `freight-parallax` and all four unchanged
  `campaign` outcome fixtures passed. Scheduled freight still takes 4109
  guided ticks and pays precisely once after physical capture.
- Specifically adapted `course`, `charter`, `convoy`, `relay`, `register`,
  `fitters`, `base`, `shipyard`, `tides`, `veil` tests passed sequentially.
  `camera`, `models`, `starlight`, `photo` also passed. `recovery` was adapted
  to explicit selection/undock; it requires a separately linked test ledger.
- Raw Wasm framebuffer captures show Echo's illuminated tunnel stays the same
  through a no-turn launch, and Lyra's ring giant and visible Meridian target
  retain the actual pilot angle. These are native local images, not physical
  browser/controller/offline validation. Existing docked-near-port HUD range
  misleadingly displays 5600 m while DOCKED; separate display-only issue,
  not changed by this patch. Do not change actual range/collision logic.
- No complete regression, native browser or release performed. Independent QA
  should exercise desktop pointer/keyboard and touch deck (portrait/landscape,
  orientation/focus transitions, offline reload), especially repeating the old
  first/second/third list row and never confirming without fresh input.
