# Sunwake Quest in a headset

## Virtual screen

On a browser that reports immersive VR support, choose **Enter VR** on
the title, Pause or Settings page. Allow the request while seated. You
can cancel a pending request. If permission is denied, use the normal
page. Leave the headset via **Exit VR**, Escape or the headset menu.

Point either tracked controller at the screen. Release the trigger on
the same control to select it. Press and hold the flight controls to
steer, thrust or brake. The extra strip controls pitch and roll. A
controller with an XR standard thumbstick can also steer. Centre it
and release the triggers before taking control. The left cursor is cyan
and the right cursor is amber. Files require the ordinary page. Choosing
a file control leaves VR so you can select the file command there.

Choose **Recenter** to set the panel in front of you again. At a secured
berth on the original corridor, **Seated view** shows the ship's window
in stereo. Lean or turn your head to look around. The camera has a
limited field of view with dark borders. Choose **Screen** to return to
the full controls before departure. The seated view rejects a flight,
a pending jump, a ferry crossing or a different planetary system.
Head motion never steers. Hand tracking and in-flight stereo remain
disabled pending measured performance, comfort and recovery on hardware.

Loss of head or controller tracking, loss of focus or a session ending
during flight clears held controls, pauses and requests a checkpoint.
Resume explicitly on the ordinary page or re-enter from Pause and aim
at Resume. A stale grant, late frame or held trigger cannot restart
the flight.

If you select **Exit VR** and **Resume** on different controllers in
the same frame, Exit wins. You can select Exit immediately after Pause
even where the buttons meet. Release and press again on Exit. Dragging
a held trigger from Pause to Exit does not select it.

## Implementation and local checks

[The host](../web/host.js) switches ownership of the same 60 Hz
accumulator and the existing career. Both eyes see the same committed
state. [The input and display adapter](../web/touch.js) intersects the
controller ray with the same room-fixed panel used for both eyes. It
uploads the complete desktop canvas, including on touch devices. WATT
supplies action rectangles, revisions, continuous steering, camera
and world rendering. The ordinary page layout is rebuilt on return.

[The stationary camera](../src/camera.watt) uses the current lane
position, including the moving Kestrel socket on a dated career. Each
eye borrows the camera scratch and pixels for one draw. The host converts
metres from the recentered pose to ship axes as right × x − down × y −
forward × z. The [view](https://developer.mozilla.org/en-US/docs/Web/API/XRView)
supplies its own asymmetric projection and viewport. A tracking jump
over two metres, a callback gap over 100 ms or three consecutive
over-budget stereo frames ends the session. These are local safeguards.
They cannot measure headset presentation.

After building, run `node tests/headset.mjs` for two controller-only
deliveries on synthetic tracked rays, stereo views, stale commands and
session recovery. With the local distribution served on `GAME_URL` and
the browser dependencies in README, run `node tests/headset-browser.mjs`
for the offline host and WebGL path with synthetic session callbacks.
Real headset performance and comfort remain unverified.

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

## Physical acceptance checks

1. **Session.** On each published HTTPS origin, check `navigator.xr` and
   `isSessionSupported('immersive-vr')`. Request a session on player action.
   Verify [WebXR permissions under section 14.1](https://www.w3.org/TR/webxr/)
   including `xr-spatial-tracking` when embedded. Unsupported, denied,
   cancelled and ended sessions must preserve the save and leave the flat
   game playable. Verify only one animation loop advances game time.
2. **Screen and controls.** Use the XR session frame loop for the room,
   updating the game texture independently. Fly to Kestrel, scan and
   transfer five cells with controllers alone. Test switching
   controllers, disconnect while thrusting and restoring tracking. Release held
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
