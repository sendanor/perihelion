# Local accessibility preferences

Volume and Ambient Motion are independent of the career and its save format.
The host reads `sunwake.preferences.v1` at startup, before the first sound can
be unlocked. A value from 0 to 7 encodes volume (low two bits) and ambient
motion (bit 2). A missing or malformed value keeps the previous defaults
(medium and on). Only an explicit change from Settings writes the key, in
that browser and origin. A denied read or write does not interrupt the game;
the setting remains usable during the session. Exported career files do not
carry browser preferences. Clearing site data removes both local preferences
and the local career.

## Verification

With the original checked-in Sound masters, run `SOUND_INPUT="$PWD/assets/sound"`
for the production package. Use the normal build and an existing `land-berth.sav`
fixture from `node tests/landing.mjs --fixtures`. Serve `dist/` locally and run:

```sh
node tests/assets.mjs
node tests/preferences-browser.mjs
```

The native test checks all eight preference values, rejects out-of-range values
and compares packed career bytes. The browser test uses a real 320 × 568 touch
viewport, rotates to 568 × 320, uses the settings controls, restores offline
and observes real audio scheduling after the first muted gesture. Switching
back to Low resumes sound. It rejects malformed stored values, simulates
storage denial, verifies saved career bytes and checks the desktop keyboard
path. No physical device or listening study is claimed.
