# Berth permission pilot

Round 014 and sensory rounds 181–190. Only the directly addressed permit
transition from pending to cleared earns a 55 ms instrument tone. The
cockpit already shows Clear. The browser also sends “Docking clearance
granted.” to a polite status region. This is permission, not a physical
docking check. The existing hazard channel has priority. No new save fields.

## Reproduce

Build the game, run node tests/landing.mjs --fixtures, then run
node tests/berth.mjs. Serve dist with PORT=43666 node scripts/serve.mjs.
Use the README browser environment and node tests/berth-audio-browser.mjs.
The test starts offline at Kestrel, departs without a destination, targets
Haven, opens the radio and requests a berth. It checks the outgoing
instrument event, rotation, mute, accessible text and a second offline
load. The browser test observes scheduled Web Audio sources, not speakers
or human listening. Both founders exercise tick 89, the grant and restore
in the independent Wasm test.

## Optional speech input

The intended performance is a fictional station controller calmly
confirming permission in one interruptible English phrase, exactly the
status text above. No music, external speech service or voice cloning.
No reviewed recording is included. Sound generated a take but local file
recovery failed, so pronunciation, mix and playback remain unverified.

Only with a reviewed local WAV, set BERTH_WAV to that file before
node scripts/package.mjs and node tests/assets.mjs. Keep it below
512 KiB. Run the browser test with --speech. The worker verifies the
entire host including the embedded clip. Missing input defaults to captions
and the instrument tone. Decode errors skip the voice without retry.
A new scene or channel change stops the line.

For a scheduling check without a voice, write arbitrary invalid bytes to
build/invalid.wav and package with BERTH_WAV=build/invalid.wav. The
browser test with --mock substitutes a silent AudioBuffer on successful
decodes and forces rejection on the fault path. Restore the normal
package without BERTH_WAV afterwards. This test is not speech evidence.

## Real decoder transport control

In a disposable build, run `node tests/silent-berth.mjs`, set
`BERTH_WAV=build/silent-berth.wav` in the environment and rerun
`node scripts/package.mjs` and `node tests/assets.mjs`. With a fresh
browser profile use `node tests/berth-audio-browser.mjs --silent`.
Chrome 159 decoded two seconds of mono silence in the desktop and phone
cases. The test verifies the scheduled buffer contains only zeros.
Mute and forced decode rejection scheduled no clip. All four passed
on cfe071db0a84842c. This checks packaging, decoding and scheduling
without evaluating speech. Unset BERTH_WAV and repackage to return
to the asset-free pilot (015648977532b7ba).
