# Timing the next native regression

Use one cold run of the ready candidate. Share the source, compiler, config,
fixtures, commands, outputs and trace with the reviewer. Keep R06 and all
independent checks. A comparison of small inputs cannot certify a release.

## Capture

Use the usual pinned native WATT, compiler fuel, browser settings and
release inputs. Choose a new private evidence directory outside the checkout.
The optional RSS measurement below needs GNU time 1.10 on Linux. Omit
SUNWAKE_TIME to run the CLI directly and record only the parent peak.

```bash
export SUNWAKE_TIMING_FILE="${evidence:?}/timing.jsonl"
export SUNWAKE_TIME="$(type -P time)"
export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--import=file://$PWD/scripts/test-timing.mjs"
SUNWAKE_CACHE=0 npm test
```

Record the exit code and both output streams as usual. Keep raw arguments
and paths private. Use a new file for each invocation, including a resumed
gate. Check the original command sequence against **process** records.
**Phase** records time synchronous compact, link and route operations.
**Child** records include the WATT command, arguments, elapsed milliseconds,
status and signal. Match **rss** to **child** by ID within this run. GNU time
reports the CLI's exit or signal and peak KiB. The outer status is the
wrapper's when timing RSS. For a signalled child use the inner signal.
Check missing or incomplete records before drawing conclusions. A phase
can return a rejected command as data. The parent test judges that result.

Use interval unions for nested or concurrent work. Do not add a child's
wall time to its parent's time. A process peak already includes its workers.
Compare memory peaks separately. The unit cache keys include the runner and
build script. Editing either invalidates an earlier warm measurement.

## Optional native experiments

Leave both switches **unset** for the original cold source checks. Record
either opt-in in the run configuration and distinguish it from the baseline.

- `SUNWAKE_FRESH_PAIR=1` with `SUNWAKE_CACHE=0` and only `--test` lets the
  pinned c710564 CLI test its own fresh ordinary suite against this run's
  compact unit. No persistent unit, suite, lint or test result is reused.
  The runner checks source and sibling imports, compiler and output identity,
  report hashes and the exact ordered transcript. A mismatch fails. On a
  case failure the source command restores diagnostics. Unknown hosts,
  uncovered imports, contracts, coverage requirements, generated and trap
  cases keep the direct source test. Explicit `--no-cache` always selects
  that baseline. Keep strict lint and each independent linked-game execution.
- `SUNWAKE_NATIVE_JOBS=2` allows two threshold checks at once on a locked
  native run with at least two available CPUs and 2.5 GiB available memory
  at startup. Otherwise execution stays serial. The startup check
  reserves no memory. All source queries and WATTLE disk operations
  stay serial. Each native job has its own source snapshot, imports, working
  directory, temporary files, profile and captured output. The reader
  evaluates results in source order. The first failing check stops success
  reporting. An expected CLI failure must still have the right diagnosis.

`node tests/test-timing.mjs` checks tracing with a worker, missing opt-in,
nonzero exits and optional RSS. `node tests/unit-cache.mjs` checks fresh
and cached commands, changes to transitive inputs, report substitution,
replacement of output with identical bytes and a disagreeing transcript.

## Focused observations on 27 December 2026

The [v50 gate](verification.md#sites-v50) measured 174.727 s in C001,
83.302 s in C082 and 90.056 s in C105. The 53.378 s and 89.030 s suite
intervals inferred from file times contain several operations. The
following measurements isolate smaller parts on Node 24.24.0, with
v50 Wasm `b4d27ae4` and the pinned CLI `10704572`. Each comparison ran
the baseline first. Scheduling, warmup and order can affect these results.

| Sample | Before | After | Evidence |
| --- | ---: | ---: | --- |
| C001, unit 3 suite emission and execution | 8.584 s | 6.830 s | 54 cases in each run, identical suite and unit |
| Same unit, independent linked check | 13.034 s | 12.336 s | All 54 cases executed again in each run |
| C082, three saved intervals at 1× and accelerated | 891 ms | 715 ms | Six trace and save pairs, three deliberately wrong checks |
| C105, four native commands | 4.193 s | 2.877 s | Two workers overlapped, status 0/1/1/2, identical three PASS lines and empty stderr |
| Manual page load and menus, mouse and touch combined | 4.295 s | 1.821 s | Both started at 5,600 m, five cells and zero speed |
| Offline pad menus and layout checks through the fourth phone layout | 10.070 s | 6.241 s | 10,572-byte import, both named pins and their XYZ values |

The C001 sample used the archived compact source `658d30a3` on CPU 1.
The runner rebuilt `8b2f0fbd`, emitted `38d27f86`, ran the cases, linted
and tested the original linked game. Both transcripts including the CLI
version hashed to `230ab905`. The two harness times were 25.198 and 23.249 s.
Node peak RSS rose from 58,124 to 112,228 KiB. The largest CLI peaks were
63,056 and 63,248 KiB. The linked test was the longest child in this sample.

C082 used E673856–677657, E287196–291353 and E401738–439564.
The shared trace digest was `15f0b1be`. The accelerated terminal case alone
went from 84.97 to 86.93 ms. The reader refreshes the borrowed memory view
after instance replacement or growth and reads the clock again after each
cold checkpoint. C105 used the salvo positive, two missing-line negatives
and a wrong salvo argument on CPUs 0 and 1. The final paired sample started
with 2,748,059,648 bytes available. Separate test doubles covered low
memory, a guest, reversed failures, a worker exiting without a reply and
an interrupted parent with two live readers.

The browser samples measured menu readiness on a local Chrome copy of v50.
The manual sample ended at launch. The pad sample ended before flight.
The tests still run the original complete flights, physical holds, rotation,
contact and offline checks. The samples do not predict the full gate time.

## Cold measurements on 27 December 2026

The v51 candidate `afb4d54f` used the same compiler, engine, 163 saves and
161 commands as the accepted v50 checks. The host, stylesheet and test
tools changed. This run enabled both native experiments, kept the unit
cache off and recorded all 143 WATT children with GNU time. The 161
successful top-level Node intervals totalled 742.761 s against 813.018 s
in v50. The v50 total excludes two failed attempts. The v51 shell took
751.291 seconds in one pass. Browser work ran on separate CPUs. These are individual
observations with different host loads.

| Command | v50 s | v51 s | Peak Node KiB v50 → v51 | Measured work |
| --- | ---: | ---: | ---: | --- |
| C001 build and test | 174.727 | 164.562 | 289,676 → 356,372 | 49 CLI calls, six fresh unit pairs, six independent linked checks |
| C082 system route | 83.302 | 83.332 | 160,280 → 123,324 | Four pairs of flights and the far pin |
| C105 coverage thresholds | 90.056 | 47.597 | 59,464 → 99,716 | 20 serial queries and 74 isolated coverage calls on two workers |

The 51 ordered coverage messages matched the previous run byte for byte
(SHA-256 `d3045b6fb047d73548056038b7f8282e0d17946ade625c4d522e58a5daaf9ba0`).
Of the 74 calls, 13 exited 0, 49 exited 1 and 12 exited 2. Each expected
failure had to give the right diagnosis. Their 83.195 s sum occupied
42.011 s of wall time. The two workers overlapped for 41.184 s.
Low-memory and guest runs retain the serial path.

The six linked checks occupied 78.134 s. Compacting and linking the two
binaries together took under 0.7 s. The shorter route samples did not
predict a full-flight gain. The 1× cases took 44.326 s, accelerated
cases 33.466 s and the far pin 5.300 s. Any further investigation
should separate route planning and flight phases without timing
every individual tick.

Chrome manual docking took 81.504 s against 82.761 s. The complete pad
returns took 97.701 s against 101.738 s with identical output logs.
The separate loaded-ship check took 68.503 s. Its three coast cases
occupied 58.930 s including setup and reload. Keep every contact,
collision, held control and offline transition when measuring these cases.

## Isolated suite 3 comparison

The v51 release stays on c710564. After local acceptance, a one-CPU
comparison used the same 470,856-byte linked game and frozen suite 3.
Each CLI ran `watt test build/suite-3.wasm --target build/game.wasm` in
its own directory with caches disabled. Both produced the same 54
ordered PASS lines, empty stderr and status 0.

| CLI | Wall seconds | Peak RSS KiB |
| --- | ---: | ---: |
| Sunwake c710564, run first | 16.367 | 62,304 |
| Qualified WATT 8e96b47 | 11.814 | 62,680 |

The newer CLI matches the qualified artifact
`659a6a843b975e163278ce01eb6f91804cc9643ea8c8f97e7f57c45b26b33321`.
Its production source tree and Cargo inputs match WATT 960459f.
Both revisions contain the dedicated test engine from 053dc29.
This single comparison includes other toolchain changes. It cannot
attribute the difference to the compiler optimization level alone.

A suite shortened by one byte produced identical errors. A game shortened
by one byte produced status 2 and the same EOF offset 0x58c12, but only
the old CLI printed the WebAssembly validation prefix. The newer CLI
reads target metadata before loading the module. The exact stderr check
failed. Retain the existing hash guard and source fallback. This comparison
does not establish six-suite compiler, source or diagnostic equivalence.

## v52 cold measurements on 27 December 2026

Run `bdda546d` used the same compiler, 161 command positions and 163
saved inputs as v51. The game and some tests changed. This is a comparison
of complete checks on one host. It does not isolate a code speedup.
The cold shell took 849.701 s, up from 751.291 s. The 161 Node commands
occupied 840.583 s, up from 742.761 s. Nested timings overlap these totals.

| Command | v51 s | v52 s | Peak Node KiB v51 → v52 |
| --- | ---: | ---: | ---: |
| C001 build and test | 164.562 | 195.018 | 356,372 → 396,336 |
| C082 system route | 83.332 | 82.853 | 123,324 → 123,508 |
| C105 coverage thresholds | 47.597 | 93.728 | 99,716 → 61,136 |

All 143 native compiler calls have individual timings and memory readings.
Six linked-suite checks took 95.705 s in C001, up from 78.135 s. The six
standalone pairs took 38.527 s. The traces do not separate engine setup
from test execution. Keep the pinned compiler and every linked check.

C105 used a single worker despite requesting up to two. The guard checks
the scratch lease, CPU availability and 2.5 GiB of process-available
memory. The shell began with 2,253,676 KiB of system memory available.
The decision-time sample was not recorded. All 20 queries ran in 6.003 s.
The 74 coverage calls occupied 87.648 s with no overlap. In v51 those
calls occupied 42.011 s with 41.184 s of overlap. Both runs yielded the
same counts of expected statuses, 13 successes, 49 exits with status 1
and 12 with status 2. Preserve each diagnostic and record the guard inputs
at the next required run. A second cold run solely for timing would not
change this acceptance decision.

The six game units and six ledger units took part in a separate guest
check lasting 42.587 s. Its two links matched the native builds exactly.

The 26 local checks using the browser harness took 578.024 s
in successful child processes against 574.238 s in v51. The dedicated
offline inspection of the changed views took another 15.290 s. Both
timing sets exclude the separate upgrade tests and S51 sample.
The v52 total also excludes the incomplete first attempt at command 21.
The launcher returned 143 before the final rebound case finished. No
application error was recorded. The next invocation rechecked the first
20 results by digest and completed the last six commands, including a
fresh run of all five loaded approach cases.

| Selected check | v51 s | v52 s |
| --- | ---: | ---: |
| Manual arrival | 81.504 | 81.296 |
| Two pad contacts | 97.701 | 97.992 |
| Loaded approach and rebound | 68.503 | 69.004 |

These checks include flight, input holds and real browser rendering.
Compare each physical endpoint before considering changes to waiting
or scheduling. Keep actual travel and every independent cold resume.

## Cold measurements on 28 December 2026

The [local v53 run](verification.md#local-v53-candidate) used game
`e470956e`. The timing manifest matched 173 Node records, 13 phases
and 143 timed CLI calls with a corresponding resident memory record
for each. Eleven nested processes ran within the 162 package commands.

| Step | v52 seconds | v53 seconds |
| --- | ---: | ---: |
| Cold native shell | 849.701 | 741.211 |
| C001 build and test | 195.018 | 162.323 |
| Six linked tests inside C001 | 95.705 | 75.692 |
| Route, C082 then C083 | 82.853 | 81.380 |
| Coverage, C105 then C106 | 93.728 | 45.922 |
| Manual arrival | 81.296 | 81.240 |
| Two pad contacts | 97.992 | 97.856 |
| Loaded approach and rebound | 69.004 | 68.478 |

The 74 coverage calls used two workers for v53 and one for v52.
The v53 child intervals totalled 80.351 s and occupied 40.536 s
of wall time. The 20 queries took 5.242 s. Changes in inputs and
memory availability limit the comparison. The table contains nested
intervals. Do not sum its rows. All six suite binaries matched v52.
The new C062 calendar check took 0.819 s. Keep the independent linked
tests and the time spent flying and holding controls.
