# Sunwake Quest in a headset

**Feasibility study.** Start with a seated virtual screen and tracked
controllers. This reuses the flight game and needs a small 3D scene around
it. A cockpit where you can lean forward, look around a strut and see the
docking ring in depth requires a new rendering path. No headset or controller
has been verified on physical hardware. The [Chrome study](controllers.md)
now verifies emulated input routing, a tracked ray and two XR views.

## What we can reuse

- [The host](../web/host.js) runs 60 Hz simulation ticks and composites
  WATT pixels, foreground samples and text into a 2D canvas. A separate
  XR-compatible WebGL canvas can put that texture on a screen fixed in the
  room. Use the complete desktop canvas in this mode. The mobile controls
  live in the DOM and would be missing from the texture.
- [The game](../src/game.watt) already accepts analog steering, held inputs
  and scene-checked actions. Read controllers from
  [WebXR input sources](https://developer.mozilla.org/en-US/docs/Web/API/XRInputSource).
  Intersect the pointing ray from `targetRaySpace` with the screen, convert
  to 640 × 360 coordinates and dispatch one action per `select`. Keep
  ordinary gamepad polling separate. Check each source's optional
  [XR gamepad mapping](https://www.w3.org/TR/webxr-gamepads-module-1/)
  before using thumbstick axes 2 and 3. Offer ray controls when sticks are absent.
- [The camera](../src/camera.watt) currently projects one view at a fixed
  centre and focal length. The backdrop cache depends on orientation, so
  turning the head can invalidate it every frame. For stereo, keep WATT in
  charge of the world and visibility. Prototype a WATT draw list for nearby
  meshes and a direction-based sky rendered by the GPU. Use each
  [XR view](https://developer.mozilla.org/en-US/docs/Web/API/XRView)'s supplied
  projection, inverse view pose and layer viewport. Convert headset metres
  to ship axes as right × x − down × y − forward × z after recentering.
  Head motion must leave thrust and navigation unchanged.

## Cost check

In one Linux x86-64 Node 24.24.0 diagnostic on Wasm SHA-256
`cbed1dc130689ec616d6cb82ef3e78f2438450173227942d97212010bf029d0d`,
one desktop HD WATT frame took 10.09 ms median and 23.00 ms p95 on
autopilot, then 10.12 ms median and 16.70 ms p95 while turning. At a
hypothetical 72 Hz the entire headset frame has 13.89 ms for all views.
Budget for texture uploads, compositing and tracking too. These CPU timings
exclude the browser and cannot predict headset performance.

To reproduce, call `boot(0)`, set `hd.value = 1` and call `frame(0)` before
each key in `[1, 1, 1, 1, 7]`, then issue 2,070 calls to `update(0)`.
In the same instance run 300 iterations
with input mask 0, then 300 with mask 2. Call `update(mask)` then time
only `frame(0)` with `performance.now()`. Discard the first 60 of each
group and take sorted samples 120 and 228 of the remaining 240, counting
from one.

## Proposed acceptance tests

1. **Session.** On each published HTTPS origin, check `navigator.xr` and
   `isSessionSupported('immersive-vr')`. Request a session on player action.
   Verify [WebXR permissions under section 14.1](https://www.w3.org/TR/webxr/)
   including `xr-spatial-tracking` when embedded. Unsupported, denied,
   cancelled and ended sessions must preserve the save and leave the flat
   game playable. Verify only one animation loop advances game time.
2. **Screen and controls.** Use the XR session frame loop for the room,
   updating the game texture independently. Fly to Kestrel, scan and
   transfer five cells with controllers alone. Test remapping, switching
   hands, disconnect while thrusting and restoring tracking. Release held
   inputs and pause on lost control. Resume from neutral without catch-up.
3. **Stereo flight.** From a seated berth, recenter, lean and rotate.
   Check nearby parallax, a stable distant sky and readable cockpit
   instruments in both eyes. Replay identical commands with different
   head movements and compare save hashes. Keep pause, exit, reduced
   motion and roll assistance within reach.
4. **Device gate.** Record headset, browser, refresh rate and resolution.
   Run three two-minute trials covering departure, totality and docking.
   Target at least 99% of frames presented on time at the chosen refresh
   rate using device compositor statistics. Record missed frames and
   player comfort separately. Emulator checks alone leave this gate open.
