# Joysticks and gamepads for Sunwake Quest

## Play with a standard gamepad

Press a button to let the browser discover your controller. Centre the
stick and release all buttons before making a choice. On a phone the
D-pad focuses a visible control. Confirm without focus selects the first
control, then a fresh press activates it. On desktop use the canvas cursor.

| Position | Action |
| --- | --- |
| Left stick | Yaw and pitch. Steer the rover on the ground. |
| Shoulder buttons | Roll left or right |
| Left and right triggers | Brake and thrust at half travel |
| D-pad | Navigate menus or tune the receiver |
| D-pad during station flight | Up cycles available targets. Down opens the radio. Left coasts and right matches velocity. |
| Bottom face | Confirm, depart, dock or transfer |
| Right face | Back |
| Left face | Guide at berth, signal in flight, controller bindings in Settings |
| Top face | Autopilot |
| Centre buttons | Map and Pause |

**Settings → Controller** shows the bindings once the browser reports
a device. The host samples the [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API)
in the ordinary frame loop. Only the [standard mapping](https://www.w3.org/TR/gamepad/#remapping)
gets default bindings. The first usable device owns input until disconnected.
Missing permissions leave keyboard and touch available. Browser restrictions
on sound, downloads and file pickers may require a key or tap.

Use a separate press for each action. Changing scenes retires held flight
inputs. Release the triggers before activating the next helm. Losing the
active controller, focus or sampling access during flight pauses the game.
Reconnect with controls centred, then explicitly resume. Idle controllers
leave the touch stick alone. A displaced stick must move again after a
deliberate keyboard or touch steering input.

## Calibrate a flight stick

Connect the stick on its own. Use a tap or mouse in **Settings → Controller**
to prepare an unmapped stick. Move each axis separately to identify its
number in the live display. Choose distinct yaw and pitch axes. Release
the stick, choose **Set centre**, move both axes to their limits in both
directions, then return to centre. Review the measured limits, choose
pitch inversion if needed and set a dead zone from 5 to 50 percent.

Press each button to see its number. Assign each number to one action
only. Leave unused actions blank. Choose **Save controls**. **Reset** clears
the profile. Calibration belongs to this browser and origin. It uses
the reported device ID and layout, independently of flight exports.
If storage is unavailable, the profile lasts for this tab only.
Continuous throttle and twist remain disabled. WATT receives its usual
stick values and held button bits on fixed simulation ticks.

## Verification

Run the following on the same build. Start the server in a separate
terminal before running the browser check.

```sh
node tests/standard-pad.mjs
node scripts/serve.mjs
node tests/standard-pad-browser.mjs
```

The Node check feeds the host adapter synthetic devices for a complete
first delivery, including a signal scan, one settlement and exact cold
recovery. It compares a calibrated stick replay with the corresponding
WATT commands byte for byte. The browser check uses a local offline
profile for blocked access, calibration, loss and reconnection.

On 27 December 2026 both checks passed locally using the v47 Wasm
`414b8044` and the controller-only host package `9b4196a44155db74`.
The offline Chrome run also checked keyboard and touch when access was
denied, saved stick bindings across reload, reset, phone menu focus,
blur during thrust and a byte-exact paused export. Browser samples
were injected before startup. The Node run rejected non-finite axes
and compared a 26-tick calibrated burn with direct WATT commands.

H01 and H02 still require separate physical runs. Record controller,
OS, browser, diagonal flight, unplug during thrust, neutral reconnect,
scan, delivery and resume. Repeat with a calibrated stick, including
drift, remapping and reset. Verify PS4 browser Wasm and actual device
access separately. The [headset controls](vr.md) have separate checks.

## Earlier feasibility evidence

On 2026-12-22 both public origins served the game over HTTPS. In desktop
Chrome the top-level document allowed `gamepad` and `xr-spatial-tracking`.
`navigator.getGamepads()` returned no connected pads. `navigator.xr` was
present and `isSessionSupported('immersive-vr')` returned false. Recheck
inside each desired embed and on the target hardware.

After a build, run `node tests/joystick-study.mjs`. With synthetic samples,
the production Wasm ignored idle noise and unknown bindings. Pitch and yaw
changed during a burn, autopilot disengaged, and disconnect left no turn rate
or acceleration after damping. This verifies the simulation interface only.

### Virtual devices in Chrome

Run the following with Chrome and Playwright installed as in the README.
[Meta's IWER](https://github.com/meta-quest/immersive-web-emulation-runtime)
stays in a temporary directory. The test serves a blank page and the built
Wasm from memory in an isolated profile. No extension or WebXR runtime is
added to the public game.

```sh
npm run build
xrdir=$(mktemp -d)
npm install --prefix "$xrdir" --ignore-scripts --no-audit --no-fund iwer@2.9.2
NODE_PATH="$xrdir/node_modules:${NODE_PATH:-}" node tests/controllers-browser.mjs
```

Chrome 159.0.8154.112 passed the following tests with release
`a981c78e7ee86830` on 2026-12-22.

- Substitute samples for `navigator.getGamepads()` in the test page. Hold
  confirm across two frames per action to start, select a pilot, load cargo
  and launch once. Turn, pitch, roll and thrust together. Remove during
  thrust, verify pause, reconnect neutral and explicitly resume.
- Switch to a simulated unmapped stick. Map axes 3 and 1, invert pitch
  and hold the trigger. Heading, pitch and speed change in the WATT module.
- Emulate Quest 3 with IWER and a WebGL2 layer. Read two view poses and
  the right controller ray. Move the left thumbstick while holding the
  right trigger. Check that release produces one select and removing the
  right source during the next burn pauses the simulation.

The earlier adapter exists only in that test. This bypasses OS discovery, real
device mappings, and the shipping host's input loop. The two view poses
exercise the XR session interface without drawing a stereo frame.
