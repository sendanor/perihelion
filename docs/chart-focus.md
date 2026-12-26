# Native chart focus recovery

Survey, landing and Veil charts have both canvas keyboard shortcuts and
native phone controls. Rotation and a change of chart can remove a native
button. The first Tab, Enter or Space after that removal restores visible
focus instead of activating the hidden WATT selection. A subsequent key
uses the visible native control. Selecting the canvas explicitly clears
native focus recovery. Arrow rotation, M, R, ordinary keyboard traversal and
physical touch gestures keep their existing behavior. No chart action,
price, flight state or save format is changed.

## Offline browser check

Generate `build/land-berth.sav` with `node tests/landing.mjs --fixtures`.
Build and package normally. Serve the package on a local port, install the
service worker, and run:

```sh
GAME_URL=http://127.0.0.1:4173/ node tests/chart-focus-browser.mjs
```

The fixture enters Frontier → Survey Sites → Lander. The native control
removed by this transition requires a fresh activation. At 320 × 568, tap
Preview Coast and use real Tab to focus Free pin. Rotate to 568 × 320.
Before the correction, focus became BODY, Tab stayed there, and Enter
silently changed Coast's 221 DV preview to Cape's 210 DV preview. After the
correction, Tab restores the native Free pin focus. A second key explicitly
activates it. The next mode replacement and opposite rotation also recover
native focus without activating a hidden choice.

Check every chart and pin control's bounds, captured touch versus Beacons,
actual drag and cancellation, and a release after rotation. A fresh tap still
selects a point, M marks the centre, and Beacons returns to the Coast preview.
The paused career bytes remain exact throughout. Tests use actual Chrome
and the unchanged previously built Wasm, not a physical phone.
