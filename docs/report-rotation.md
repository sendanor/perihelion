# Phone report rotation

The mobile panel replaces its native controls after a resize. A disclosure
that the pilot deliberately opened must stay open in the same scene. Save
its scroll offset and summary focus before replacement, then restore them
after the WATT text has arrived. Actual navigation starts a fresh, closed
report. This is presentation state, not a save field or a purchase command.

## Offline browser check

Generate `build/land-berth.sav` with `node tests/landing.mjs --fixtures`.
Build and package normally. Serve the package on a local port, install the
service worker, and run:

```sh
GAME_URL=http://127.0.0.1:4173/ node tests/report-rotation-browser.mjs
```

The fixture enters Frontier → Research Works at 320 × 568. Open the full
report, scroll by touch, rotate to 568 × 320 and back. Check the visible
text, report disclosure, scroll position, and paused save bytes. Scroll
to the complete 48 px Back and Ship buttons, return to the berth, reload
offline and enter free flight. Read the stored research ledger and funds
from a fresh Wasm instance before and after the return; no lab is bought.

On baseline `085dd78`, the first rotation closed the report and erased
its reading position. The host-only correction passed both rotations,
actual touch scrolling and offline restart on repeated Chrome runs. The
same previously built Wasm was used on each side. No hardware phone or
full-career test is implied by this focused emulation check.
