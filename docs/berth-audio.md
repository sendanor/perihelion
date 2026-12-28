# Berth permission pilot

Round 014 and sensory rounds 181–190. Only the directly addressed permit
transition from pending to cleared earns a 55 ms instrument tone. The
cockpit already shows Clear. The browser also sends “Docking clearance
granted.” to a polite status region. This is permission, not a physical
docking check. The existing hazard channel has priority. No new save fields.

## Current recording checks

[AUD00](../CHANGELOG.md#task-aud00) covers the two approved clips.
[AUD07](../PLAN.md#task-aud07) remains open. Use
`SOUND_INPUT="$PWD/assets/sound"` for the reviewed pair. Leave
`BERTH_WAV` unset. That earlier test path checks a 512 KiB size limit
alone. It cannot establish approval. With neither input the game uses
the instrument cues.

| Event and host slot | Reviewed extract | SHA-256 |
| --- | --- | --- |
| Clearance granted, 9, `tower` | [take-first-3600ms.wav](#clearance-review), `ad1e50b` | `f682c4f1a0756161df4e2bc4d55c67e566edf6522c408601d21b7090a61717b0` |
| Collision warning, 8, `warning` | [two-pulse.wav](#warning-review), `e1063a6` | `c0099dd70474fa50733d18bd19731c9c237d5f94c3f26351a63ec2d3c0f286ba` |

Both WAVs at `ca13aa57` matched the files in their original review
commits. The history below identifies the Sound takes, edits and
listening decisions. It records no named performer or separate voice
release. Do not infer consent for other uses from these decisions.

| PCM16 stereo, 48 kHz | Frames | Peak L / R | RMS L / R |
| --- | ---: | --- | --- |
| Clearance | 172,800 | 0.252197 / 0.251190 | 0.031928 / 0.031849 |
| Warning | 57,600 | 0.280579 / 0.280640 | 0.021617 / 0.021560 |

Each measurement uses the full channel and a reference amplitude of
32,768. Perceived loudness and the final mix require listening.

The local 13-file build `9b8718f8e8cac4ee` and the earlier 17-file
build `cbc21b9de85993ee` each passed all seven active integrity checks.
Only the referenced game filename differs between the two active hosts.
The earlier Chrome 159 offline logs cover four grant cases (`bb0f3c41`)
and three warning cases (`2e342eb1`). On decoder failure the grant
retained the caption and 1140 Hz tone. The warning test counted one
622 Hz start in the fallback pattern. Both mute controls passed.

In the separate test revision `95918534`, run
`SOUND_INPUT="$PWD/assets/sound" node tests/sound-input.mjs --recordings`
against the paired build. The previous check accepted a test table
with the roles exchanged or either entry missing. The revised check
rejected all three tables and a deliberately wrong expected host slot.
The host and WAVs were unchanged. The reader and logs are in
`Sunwake-AUD07-95918534.zip` (`ffe60654`).

Restoring an earlier build or rejecting an incomplete site update does
not demonstrate [optional pack rollback](../BACKLOG.md#unstarted-parts-of-active-requirements).
The [R190](round-map.md#r190) save-preservation check remains open.
The following pilot notes describe earlier builds in chronological order.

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

## Sound asset retrieval and acceptance

The Sound history lookup found the existing 2.4 s controller take
(460844-byte WAV and 33219-byte continuation). A separate original
1.2 s cockpit warning request returned a 230444-byte WAV reference and
a 16713-byte continuation reference. The latter was directed as two
short dry transducer chirps. Neither take has passed listening review.

The local Codex session exposed neither the file downloader nor Library
materialization. Sound's documented local helper received the resource
links through a nonterminal pipe. Both controller operations ended with
Node errors. Both warning transfers timed out (ETIMEDOUT). An independent
name resolution check for the controller download host in the same Node
environment reported EAI_AGAIN. The output directory contained no files.
The service returned references only, without a verified workspace path.
No recording, continuation, signed URL or runtime service is in this build.

For a future review, recover the original pairs from Sound history.
Keep original filenames and sizes privately. Listen for the precise
caption, clean consonants, natural ending, warning timing and a comfortable
level against the actual game. Keep the continuation outside the package.
Use the same reviewed game WAV as BERTH_WAV for packaging and for
`node tests/berth-audio-browser.mjs --speech`. The test now compares the
SHA-256 of the bytes actually decoded for the scheduled source with that
file. It rejects a first channel below 0.01 peak or 0.001 RMS, relative to
full scale. These are coarse rejection thresholds, not a listening test.

Chrome 159 offline rejected the existing silent decoder fixture as speech
and a mismatched reference file by digest. The asset-free four cases
passed including mute, caption, rotation and reload. Repackaging without
BERTH_WAV restored all 13 files of 215ced4484aa9caf byte for byte.

## Historical paired Sound review · rejected builds only

The pair is optional. Supply the two unmodified WAV files named in
`scripts/sound-input.mjs` together in a private directory. Keep credentials,
download links and Library identifiers outside the repository. The paired
build checks exact length, SHA-256, frame count and stereo PCM16 at 48 kHz
before writing the site. Missing or substituted masters abort that build.
The host carries both recordings under the existing service worker digest.
No network call supplies audio during flight.

Use the same game.wasm and fixtures for the control and the paired build.
Run the control without SOUND_INPUT or BERTH_WAV and omit the browser flags.
Serve dist with the usual test server and use fresh profiles per case.

```sh
export SOUND_INPUT="$PWD/build/sound-input"
node scripts/package.mjs
node tests/assets.mjs
node tests/sound-input.mjs --recordings
node tests/berth-audio-browser.mjs --speech
node tests/sound-warning-browser.mjs --recordings
```

Compare gzip bytes from assets and installed response bytes from the
warning test. Confirm the scheduled buffer digests after offline reload.
Listen for “Docking clearance granted” once at the live grant and two
short chirps at an impact warning. Check the mix with the original
instruments. A collision takes priority over tower speech. Late decoding
never replays an earlier event. The text remains available when muted.

Control only, e8cba04834e46f56, Chrome 159. Four clearance cases and
three impact cases passed without masters. The control measured 1,266,720
gzip bytes and 1,589,204 cached response bytes. Both a missing file and
a substituted file stopped packaging without changing any of the 13
output files. Paired playback, load delta and listening review remain open.

### Recovered masters, 2026-12-26

Paired local build `f17611b1c8367374` contains both exact Sound originals.
The checks above verified both SHA-256 digests and both channels per WAV.
Chrome 159 scheduled the tower recording once on each live grant in the
desktop and phone cases. Mute and rejected decoding retained the accessible
caption. Reopening the granted save did not repeat the announcement.
Three offline collision checks covered the scheduled warning, mute and
failed decoding with the original instrument fallback. The cached host
hash matched the local package. These tests inspect decoded PCM and
scheduling, not the sound at the speakers.

| Measurement | Control | Paired | Increase |
| --- | ---: | ---: | ---: |
| Gzip bytes, offline set plus worker | 1266720 | 1616984 | 350264 |
| Installed response body bytes | 1589204 | 2510924 | 921720 |

The same prebuilt game module was used throughout. Repackaging after
adding the Chorus and Thorn tests preserved all 13 files byte for byte.
The warning has four energy bursts near 80, 195, 310 and 430 ms. Confirm
by ear whether these sound like two chirps and whether the tower words
match the caption before adopting either recording. No listening approval.

### Listening decision for f17611b1c8367374

Rejected for gameplay after independent listening to both WAVs. Only
“Docking” was clearly understood. The remainder failed the unaided
“clearance granted” check. The warning sounded like four rapid clicks.
Both channels crossed the 5 ms RMS threshold of −43 dBFS at 55–125,
160–245, 280–355 and 385–485 ms. A 10 ms window at −36 dBFS also
identified four bursts. Keep this pair isolated for technical regression
only. Do not ship it. The game mix has no listening approval.

### Second listening decision · 2026-12-26

Do not package these takes. Independent listening rejected both before
integration. The dry speech did not convey the complete clearance and
included extra speech near the end. The warning was one rising sound.
At −43 dBFS the 10 ms RMS windows found only one active interval,
120–620 ms. There was no second chirp. Keep the existing caption and
instrument fallback. No new audio build was made.

| Local take | Bytes | SHA-256 |
| --- | ---: | --- |
| music-3.6s-89aa9a2a0251.wav | 691244 | 25d7b8851ecfc3e3bc9b4de4d0db0ce3952ef158ae2aea817953f798cea71df8 |
| music-1.2s-109024ac2101.wav | 230444 | 391800c17663cfb05d3ecdfb7868e9d5cc0e1836546a705be563ef608125e3ac |

An experimental end-of-playback assertion is retained for a future
approved recording. It is syntax-checked only.

<a id="warning-review"></a>
## Two-pulse collision pilot · 3b14884cc03b5564

This branch accepts only the edited warning under SOUND_INPUT. The berth
still uses the caption and instrument. Leave BERTH_WAV unset. Use the same
game module as 62b0438a3ecfc996 and the browser setup above.

```sh
export SOUND_INPUT="$PWD/assets/sound"
node scripts/package.mjs
node tests/assets.mjs
node tests/sound-input.mjs --recordings
node tests/berth-audio-browser.mjs
node tests/sound-warning-browser.mjs --recordings
```

Source Sound WAV music-1.2s-d85c0f6300ab.wav, SHA-256
6ea6c893c715070f54c61c7c7604748dc62fb4aed7297174c699564b070da885.
Keep the first and fourth pulses in place. Apply linear gain ramps at
44–53 and 126–138 ms, then 374–384 and 487–502 ms. Zero the rest.
No new synthesis or resampling. The edited stereo PCM16 clip has two
distinct events at 55–125 and 385–485 ms at −43 dBFS in 5 ms windows.
Independent listening accepted the edit as a warning.

Chrome 159 offline passed four permission cases and three alert cases.
The scheduled warning source matched the edited digest once. Mute
scheduled neither sound, and decoder rejection used the instrument once.
Offline response bodies totaled 1897912 bytes. Gzip including the worker
increased from 1267354 to 1307063 bytes. No change to game.wasm.

<a id="clearance-review"></a>
## Short clearance take · 720097258321befe

The Sound master music-30s-ce21bc2adb2f.wav (SHA-256
38d5f0ac1a75cfaee068af4e583b2305e5ed25f9a5138e7c6d45b1de253c0561)
contains eight timed copies. Keep the original and companion DAT outside
the distribution. Take frames [0, 172800) unchanged at 48 kHz stereo
PCM16. Independent blind listening identified “Docking clearance granted.”
The pause before the final word is long and the voice sounds mechanical.

Set SOUND_INPUT to the absolute assets/sound directory for packaging and
the recording tests. Chrome 159 offline passed four berth and three warning
cases with the approved clips, mute and fallback. Gzip including the worker
was 1624595 bytes. Offline response bodies were 2819572 bytes. The entire
30 second source stays out of the installation.
