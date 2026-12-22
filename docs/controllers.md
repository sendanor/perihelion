# Joysticks and gamepads for Sunwake Quest

**Verdict.** A standard gamepad is the smallest change. A configurable flight
stick is a medium project. Both can reuse WATT steering and fixed simulation
ticks. An immersive headset has a separate [rendering and input plan](vr.md).
These are proposals, outside the released controls.

## Evidence

On 2026-12-22 both public origins served the game over HTTPS. In desktop
Chrome the top-level document allowed `gamepad` and `xr-spatial-tracking`.
`navigator.getGamepads()` returned no connected pads. `navigator.xr` was
present and `isSessionSupported('immersive-vr')` returned false. Recheck
inside each desired embed and on the target hardware.

After a build, run `node tests/joystick-study.mjs`. With synthetic samples,
the production Wasm ignored idle noise and unknown bindings. Pitch and yaw
changed during a burn, autopilot disengaged, and disconnect left no turn rate
or acceleration after damping. This verifies the simulation interface only.

## Implementation order

1. **Standard pad.** Poll the latest [Gamepad API state](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API)
   each browser frame after interaction. Handle missing access, empty slots,
   disconnection and controller changes. Apply the following defaults only for
   [standard mapping](https://www.w3.org/TR/gamepad/#remapping).
   Show the current bindings beside the relevant control in the guide.

   | Control | Action |
   | --- | --- |
   | Left stick, axes 0 and 1 | Yaw and pitch |
   | Shoulder buttons 4 and 5 | Roll |
   | Left and right triggers 6 and 7 | Brake and thrust above a threshold |
   | Direction pad 12–15 | Navigate menus or tune the receiver |
   | Face buttons 0, 1, 2 and 3 | Confirm or dock, back, context action, autopilot |
   | Centre buttons 8 and 9 | Map and pause |

   Send one edge per discrete press to `game.key`, and held bits to each
   `game.update`. Quantize the stick to ±60 for `game.touch_stick`.
   Reuse its dead zone and response curve. Keep touch and pad state separate,
   and give steering to the last deliberately moved device. An idle device
   must never zero another input. On focus loss or removal of the active
   device, release held inputs, pause, and require neutral before resuming.
2. **Flight stick.** For unmapped hardware, ask the player to centre the stick,
   move each axis in turn and press the desired buttons. Show a live preview,
   min/centre/max, inversion, dead zone and a reset. Store bindings locally,
   independently of campaign saves. Avoid guessing from device names.
   Support buttons for thrust and roll first. Continuous throttle and twist
   require an explicit WATT input extension with deterministic replay checks.
3. **Hardware acceptance.** Start, launch, scan, dock, transfer, save and
   resume with a physical standard pad and a separate calibrated stick.
   Verify diagonal input, remapping, drift, cancelling a menu, disconnect
   during thrust, reconnect with a held button, switching to touch and
   restoring saved preferences. Record device, OS, browser and results.
   Keep the desktop and phone routes working with the API blocked.
