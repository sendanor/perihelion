# B06 · Restoring a passage before the next tick

A saved ferry still records the departure berth. Showing the cockpit on
Continue or Import let a pilot undock between the restore and the first
update. The host immediately persisted that invalid combination. A Lyra
crossing could also open the flight journal or restart the return timer.

## Contract

The engine chooses the Veil or Lyra scene as soon as the validated
campaign rejoins play. A live file replacement pairs `unpack` with
`imported` synchronously. The low-level reader alone does not navigate
the interface. The departure guard checks both timers independently of
the scene. No host lock, added save field or file repair is involved.

A newly purchased passage starts at timer 1. Its duration is 240 or 420
scheduler updates. At restored timer T, the first update retains the old
entry step. The next N − T + 1 updates complete the trip. Repainting never
advances it. Even a restore on the final tick must still commit exactly
one arrival. Unreadable files remain subject to the existing rejection
and raw backup rules.

## Reproduction

Use the pinned compiler and the browser setup in README. Run these
commands from a built checkout, using another terminal for the server.

```sh
node tests/passage-restore.mjs --fixtures
node scripts/serve.mjs
node tests/passage-restore-browser.mjs --capture
```

The test flies to Kestrel from a new career. It makes both crossings
through the game controls and checks timers 1, 2, 60, 61, midpoint,
penultimate and last on both Continue and Import. It compares arrival
with uninterrupted play and checks another cold step. Free launch and
journal entry remain available at a real berth.

To witness the original failure, point GAME_WASM and GAME_URL at the
built predecessor `01c3ef5` and add `--expect-unsafe` to both test
commands. Without this diagnostic flag the old module must fail.

## Local observations

Chrome 159.0.8154.112 used synthetic careers, working service workers and
a blocked network. The first navigation stages the file once. Later loads
use ordinary local storage. The test drives only the game's animation
timestamp and counts actual updates. It checks the served Wasm digest.

| Before the first update | Previous build 0789a1df7919fa18 | Candidate 0e978518c5124a3b |
| --- | --- | --- |
| Veil timer 121, U | Port 2 became 3. Reload refused the file. | Stayed in scene 27. The file stayed identical. |
| Lyra timer 209, Enter | Scene 10 interrupted travel. | Stayed in scene 11. The file stayed identical. |

Both rows held on 320 × 568 Continue and 568 × 320 file import. On the
candidate, both cold arrivals matched the engine replay. A separate
1280 × 720 check with ordinary animation time also dispatched trusted
Enter and U events between updates. The previous build loaded the
cockpit and wrote the same invalid slot. The candidate kept the original
Veil file. The test demonstrates the risk. Its frequency in play is unknown.
