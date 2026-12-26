# First-contract phone layout

A new pilot needs the Flight Guide before leaving Haven. In the verified
v42 build, the 568 × 320 landscape berth placed Map and Pause in the only
fully visible secondary row. Flight Guide occupied y=296–352, leaving
only 24 pixels of the target inside the screen. The pilot had to discover
that the briefing and commands could scroll before reaching it.

Only the original freight contract's stationary berth (phases 0–3) uses
the compact three-column secondary action grid. The primary cargo action
still spans the full row. Map, Pause and Flight Guide share the next row,
with at least 44 CSS pixels per control. Secondary tools and the complete
briefing retain their normal scroll behavior. Flight, later berths,
keyboard shortcuts, cargo rules and save format are unchanged.

## Offline browser check

Build and package normally. Serve the static package on a local port, then
run the focused browser test:

```sh
GAME_URL=http://127.0.0.1:4173/ node tests/first-contract-browser.mjs
```

Use `--touch` or `--desktop` to repeat just one sequential browser path.
The phone starts a new career from the offline title and chooses Mara.
Check the actual complete primary/Map/Pause/Guide rectangles before a tap
can auto-scroll them, at 320 × 568 and 568 × 320. Read the briefing, open
Guide and return, scroll to Photo and back, accept the five cells, repeat
the Guide check, undock and enable Autopilot. A normal simulator-generated
arrival is then imported through the game's file picker. Confirm the
identical cargo ledger and visible Guide through transfer, priming and
completion. The temporary layout must disappear after phase 4.

The desktop path chooses the other founder with keyboard input, opens the
Guide using H, returns, accepts and undocks using Enter, then presses F for
Autopilot. Observe the actual HD frame and saved cargo ledger.

The unchanged v42 package failed the landscape Guide bounds check. The
host-only correction passed both phone orientations, actual finger scroll,
all four initial contract phases and the desktop keyboard path. The Wasm
remained byte-identical to the verified v42 build. Physical devices and
novice study results remain separate open requirements.
