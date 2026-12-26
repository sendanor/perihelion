# External study protocols

These four studies are open. Playwright and synthetic test inputs provide
no participant or reference-device data. See [PLAN.md](../PLAN.md) for the
acceptance criteria. Keep participant records outside the public repository.
No part of Sunwake uploads results.

## S01 · Reference device

Use the original B flight at revision `f915ca1`, release `285d02b21a068b9d`.
Build it in a separate checkout with the pinned WATT compiler. Record the
build ID, browser version, display refresh rate, thermal state, OS, trace
method and input script. Run on a 4 GB Pi 4 Model B under 64-bit Raspberry
Pi OS and Chromium. Retain the original 640 × 360 canvas.

The WATT 6604aca rebuild of this revision reproduces the release ID.
Check the 31,466-byte `dist/game.wasm` against SHA-256
`79efbf363697aaedaf437236e3b4ba4747dfb7fcfc83940cb140f811d3403737`.

For each of three independent runs, warm up for ten seconds and reset.
Record 30 seconds each of departure, ring crossing, active scanning with
navigation, then approach and docking. Keep all consecutive presentation
timestamps from the measurement window, including stalls between stages.
Use compositor presentation times. Browser animation callbacks alone
cannot establish this result. Measure peak allocated Wasm bytes including
warmup and record peak browser process memory separately.

Store a JSON array containing three objects. Each has `warmupMs`,
`presentedNs` (an ordered array of raw Perfetto ts values as decimal
strings), `peakWasmBytes` and `peakBrowserBytes`. Preserve acquisition order.
Use the same clock throughout. Legacy `presentedMs` numeric arrays are
accepted instead when each timestamp round-trips with nanosecond precision.
The scorer compares `p95Ns` directly with 33300000 before converting the
display field `p95` to milliseconds.
Start with the first presentation after reset. End with the first
presentation at least 120,000 ms later. Include that entire interval
even if a stall crosses the boundary. The scorer rejects later samples
so a fast tail cannot dilute a slow run. Keep the raw trace separately.
Run `node scripts/studies.mjs trace /path/to/measurements.json`.
Inspect all three results and the stage trace before reporting success.
Every run requires nearest-rank p95 ≤33.3 ms and Wasm allocation ≤32 MiB.
The scorer checks numbers only. It cannot certify hardware or trace provenance.

## S02 · First flight

Use the same B revision in a fresh browser profile per participant.
In Settings check NEW FLIGHTS / PLAIN DELIVERY for plain or NEW FLIGHTS /
SIGNAL ENABLED for pulse. Start a new flight without reloading. A fresh
page without a save defaults to signal enabled. Recheck after any reload.
Keep the assignment hidden until the participant is enrolled. Give the
same task to each novice. “Deliver the cargo to Kestrel. You have 15
minutes. Use any controls in the game.” Give no hints or outside assistance.
Record completion within the limit. In-game assistance is allowed.
Immediately ask “What changed at Kestrel, and why?” Score the explanation
independently. It must connect restarting production to the missing input
the pilot delivered. Keep the two measures separate.

## S03 · Autonomy

Recruit fresh participants. Use matching copies of the same observation
mission. Compare direct exposure to the recovered satellite controller.
Keep crew and beacon jobs out of the session. Use the same time limit
and assistance rule. Ask what made the observation possible and who
controlled its timing. Record completion and correct explanation separately.
In a separate observation across three trips, give the player freedom to
stop or continue. Record voluntary departures, perceived control, repetition
and what the pilot thinks changed on each return.

## Scoring S02 and S03

Run the following outside the repository. Generate each allocation once.
Use the next numbered slot for each new participant. Retain the full
assignment sheet and score a copy. Each field takes true, false or null.
Missing outcomes count as zero. Never delete or replace an assigned slot.

```sh
node /path/to/scripts/studies.mjs assign pulse > first-flight.json
node /path/to/scripts/studies.mjs assign satellite > observation.json
node /path/to/scripts/studies.mjs score pulse first-flight.json
node /path/to/scripts/studies.mjs score satellite observation.json
```

Each allocation has 20 per arm. Check that the control reaches 75% on both
measures. A decline of at least 15 percentage points on either measure
calls for simplification or removal followed by a new trial. Report counts
and both denominators. Do not combine the two experiments.

## S04 · Returning to the mill

Let a pilot finish the original restart, accept the later freight and leave
Kestrel. Before revealing a fresh report, ask what the dated log establishes
about the mill now. After the return ask what stopped the mill, which
evidence changed their view and whether the original delivery still mattered.
Record the responses in order. Count recognition only if the pilot distinguishes
a later shortage from an undone restart and cites the new evidence.

