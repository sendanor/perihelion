# Sunwake · Echoes of the Ring

[Play Sunwake on ChatGPT Sites](https://sunwake.jheusala.chatgpt.site)

A first-person 3D spaceflight game written in [WATT](https://wattlang.site/).
The furnace at Kestrel Mill has gone cold. You have the five catalyst cells
that can relight it. Leave Haven, cross the moon's shadow and dock at the mill.
Listen for a repeating signal. You can finish the job without investigating it.

![Sunwake crossing the shadow](docs/eclipse.png)

## First flight

Choose **New Flight**. Press **Enter** to accept, then **Enter** to undock.
Press **F** for guided flight and docking. Watch the light across the rings.
At Kestrel press **Enter** to transfer the cells. Stay for the furnace restart.
You can return to Haven and see the spiral galaxy on the way home.

| Control | Action |
| --- | --- |
| W / S | Thrust / brake |
| A / D, ↑ / ↓, Q / R | Yaw, pitch, roll |
| F, M, C | Toggle autopilot, match velocity, coast |
| T, Tab | Change time rate, open or close navigation |
| E | Inspect the signal when detected |
| Enter | Accept, launch, dock or transfer |
| H, Esc | Flight guide, pause or back |

Drag the canopy to steer or use the on-screen controls. Landscape works best.
Manual docking needs range ≤12 m and relative speed ≤2 m/s. Level the ship
within 10° and align to 0° outbound or 180° inbound. Use **F** to recover
a bad approach. The rocks are scenery. This is one complete courier route
in the local frame of two co-orbiting stations.

**Observatory** lets you drag the moon through totality or use the arrows.
Settings include a plain delivery without the signal, volume and ambient motion.
Progress saves in this browser. Export from pause before clearing storage or
switching devices. A valid import replaces the active flight. On localhost or
HTTPS, allow a full first load for offline caching. A host or embedded browser
may restrict workers, storage, downloads or offline access.

## Build and play locally

Use Node 22+ and the native WATT CLI. With a sibling WATT checkout, run
`cargo build --manifest-path ../watt/Cargo.toml` if needed. The build looks for
`WATT` in the environment, then `../watt/target/debug/watt`, then `watt` on PATH.

```sh
npm test
npm start
```

Open [the local game](http://127.0.0.1:4173/). No npm dependencies are needed
for the build or default tests. For static hosting, serve the contents of
`dist/` after `npm run build`. Close old tabs after an update to let the new
service worker take over.

## Verification

Run the optional browser checks from a second shell while the server is running.
Set `CHROME_PATH` to an installed executable or install Chromium with Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/replay.mjs --browser
node tests/browser.mjs
node tests/update.mjs
node tests/timing.mjs
```

To repeat the build inside WATTLE, run the following from the project root
after `npm test`. Use a fresh disk name per worker.

```sh
export WATT="${WATT:-$PWD/../watt/target/debug/watt}"
disk="$PWD/build/flight-disk"
../watt/scripts/workspace.sh --dir "$disk"
"$WATT" disk put "$disk" flight.watt src/flight.watt
"$WATT" disk put "$disk" controller.watt src/controller.watt
"$WATT" disk put "$disk" game.watt build/game.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build game.watt sunwake.wasm
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm test game.watt
cmp dist/game.wasm "$disk/files/sunwake.wasm"
```

## Inside the game

This public demo explores AI-assisted game development in WATT. The opening
illustration was made with generative AI. During flight, Wasm computes the
three-dimensional view, instruments, eclipse and score from game state.
There is no runtime AI or external asset service.

- [Dynamics](src/flight.watt) and [simulation](src/sim.watt) implement the
  fixed 60 Hz trajectory, resources, docking, settlement and save format.
- [Camera](src/camera.watt), [planet](src/planet.watt), [galaxy](src/galaxy.watt),
  [solar transit](src/sky.watt) and [meshes](src/models.watt) share a perspective.
- [Game](src/game.watt), [cockpit](src/cockpit.watt), [instruments](src/instruments.watt),
  [pixels](src/pixels.watt) and [music](src/music.watt) run in that same module.
- The [host](web/host.js) connects canvas, input, storage, audio and timing.
  The [worker](web/sw.js) caches a complete release.
- See [AGENTS.md](AGENTS.md) for design sources, playtest goals, engineering
  lessons and WATT development feedback.
