# Offline feedback compatibility check

Local comparison only, outside the return slice. Build 7a0077dcd8b560e2
combines the host handoff in 68c1699 with 00b934c, 3826c93 and 9b8286e.
The desktop accessibility description shares one rule for the visible
receiver and Mayday reports. Keep flight descriptions limited to the
existing status and action rows. The three feature branches remain separate.

After a clean build serve dist with scripts/serve.mjs. Use Chrome with the
browser environment in README. Prepare the real Iris export with
tests/expedition.mjs --outbound or reuse that unchanged echo.sav.
Run node tests/landing.mjs --fixtures and node tests/mayday.mjs --fixtures.
The relay boundary setup is synthetic. The saved call and subsequent
receiver interactions run in the actual game.

| Node entry point | Chrome 159 offline result |
| --- | --- |
| tests/echo-reception-browser.mjs | 5/5 weak, tuned, explicitly confirmed |
| tests/import-feedback.mjs | 9/9 rejected, flight retained, valid retry and Back |
| tests/reception-browser.mjs | 8/8 relay loss versus success, muted versus audible |
| tests/pad-handoff-browser.mjs CAPTURES | 5/5 desktop and touch, A 22158 and B 22145 |

CAPTURES is the paired Gate A directory. Touch is emulated. Inspecting
the accessibility tree does not verify spoken output. The narrow Mayday
failure report still repeats the retry instruction. No study, hardware
timing, independent qualification of this combination or release is implied.

## Combined local regression

Build `f09dd719c524ae01` starts from `b853210` and includes the feedback
changes above plus `e2c7b6c`. Keep the older combined build as a control.
Wasm SHA-256 `0880ab02ed10efd619e867caf0ddce589d7bded6575e8835ad39781050d3497c`.
This version keeps the retry hint in the cockpit, but the open report shows
the failure, inactive call and one next action. When there is no link the
rescue option remains. Retuning clears stale feedback in both directions.
A rejected import keeps the previous flight and its recovery controls.

Run the four checks above with a new offline export from
`node tests/expedition.mjs --outbound`. Verify Settings with a failed
clipboard write at 640 × 360 through 1280 × 720, and in both orientations
on 320 and 390 CSS pixel phones. Inspect actual pointer hits, not just
control bounds. Check accessibility descriptions on the desktop and visible
feedback on touch. Test real taps separately from grayscale emulation.

Chrome 159 passed all 27 checks on the combined build. The first run exposed
a test defect. Its text recorder merged the old cockpit hint into the new
Mayday report. The shared observer now clears on each full HD background
blit and checks the current frame against the accessible text. The actual
game was unchanged between runs. The five-cell replay matched the fixture
at tick 120000 in Node 24, Chrome 159 and Wasmtime 51. The game, UI,
campaign, landing, Mayday and asset checks passed. Adding the separately
reviewed bore mask contract from `9228952` preserved all 13 files and
passed icepath (138/138 selected lines) and icewalk.
