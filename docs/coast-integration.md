## Local Coast and expedition integration

### Coast save assertion

Use WATT `ee15a16f4e53a91d59156e52b15b779c01c85c80d2661fdafe07deb04fce16e5`.
The v6 save stores the bore mask at bytes 472–479 of a 512-byte site.
Moving the i64 to byte 480 still satisfies alignment and size checks, but
would write into reserved space. The module-level `assert` in
[`icepath.watt`](../src/icepath.watt) checks both constants at compile time.

| Frozen input | Digest |
| --- | --- |
| bootstrap/compiler.watt Git object | `6ef5cf5cc75008a0fc886564172aedbc4f115873f2aa8836361820c266427c56` |
| Native executable SHA-256 | `014b5239bf44b153207e9016e8db0982b02168899ace2c41f037949333811cb0` |
| C3 compiler.wasm SHA-256 | `a6378acfffe084eb09a1f33fa93cd50c610169525a7788858c7ce0d39d97e8c8` |
| Six-file toolset/SHA256SUMS SHA-256 | `3b35f3b4fde029c0045e1d05fe1edb2ee78b2a57e8b2c26ac4f30624e41cdb71` |

Build with `SOUND_INPUT="$PWD/assets/sound" npm run build`. Run
`node tests/icepath.mjs` and `node tests/icewalk.mjs --fixtures`.
In a disposable copy of the build directory, add `(runtime-assertions off)`
immediately after `(module` in `game-4.watt`. Run
`"$WATT" build game-4.watt -o probe.wasm` and compare with `game-4.wasm`.
Change only the field declaration to `offset=480` and repeat. Expect exit 2,
`ASSERT_FALSE` and an unchanged probe. Repeat from the original with
`(runtime-assertions on)`. Removing the assertion lets the wrong slot compile.

On game base `6dd2b70`, the 668e942 build and both ee15a16 builds (before
and after the assertion) matched across six Wasm objects, the link map,
the linked game and all 13 packaged files. The game SHA-256 was
`1e57bb30b69dcb1c4ac7bcfae24428cd0f9663ff471bb4390f0a1deec207765e`.
Both readers preserved 63 existing saves and exchanged 26 new saves exactly.

### Original 668e942 comparison

The integration source is `4c4e0761d0ee60016d888aeed6a0c297e22f1e7cae937a9e266b1e58430d824f`.
The two compiler-facing files scripts/compact.mjs and tests/compact.mjs
retain the exact 12effc3 blobs. The gameplay source differs from 2cee21b
only in icepath.watt and strata.watt. Both use the tested Coast layout.

This comparison used the frozen WATT revision
`668e942ac6a21633f80cc575d33b7300733d88064dc06616b86cbf7267b29d70`.
The pin is local. No compiler, disk, absolute path or credentials are
included in the game. Use WATT for the matching native executable.
A current development checkout can contain a different compiler.

| Frozen input | Digest |
| --- | --- |
| bootstrap/compiler.watt Git object | `c331feee4aca9b3df803f6518ef63b3d32b129538bd89776b4c110894b1e3e9e` |
| Native executable SHA-256 | `89cfec419f392e818e5ebc700f6a1b6c7b92ab97f008f53033bcc4b98d35b0f6` |
| Both compiler.wasm and compiler-c3.wasm SHA-256 | `87fed474383f7d38f1c744eb1f80e3aca79f01e873dc0aec3313878d974d48f2` |
| Six-file toolset/SHA256SUMS SHA-256 | `e8516724f8e64b90373cf27cc4ce6bf71a52fa6f463b79e96c0638ae27c3290b` |

Compare the guest on an empty directory disk. Copy only the verified toolset,
compiler.wasm, sources named in gameImports and game-0.watt through game-5.watt.
Run each guest translation using the frozen executable and a fresh output name.

```sh
"$WATT" run --wasi --disk "$disk" compiler.wasm -- test --emit-wasm \
  "game-$i.watt" -o "suite-$i.wasm" --module "game-$i.wasm"
cmp "$disk/files/game-$i.wasm" "build/game-$i.wasm"
"$WATT" test "$disk/files/suite-$i.wasm" --target build/game.wasm
```

Link the six guest outputs in order with scripts/link.mjs and the native
game.link.json. Require byte equality before reusing the game tests.
Comparing the game against the preceding 2cee21b artifact separately,
the instruction streams and non-code sections matched. Removing one
unused trailing i32 local from 1875 of 1964 functions explains the
415088 to 411338 byte change. The ledger harness showed the same pattern
in 1886 of 1975 functions. No save conversion follows from this change.

The scheduled replay matched orbit-transfer-01.json on Node 24.24.0,
Wasmtime 51.0.0 and Chromium 159.0.8154.112 through tick 120000, including
the cold restore and both rate changes. This is a local integration check.
Novice observations and Raspberry Pi presentation measurements remain open.

## Local evidence for fa0c41f7e63f159b

- The frozen native and C3 tools emitted six identical game module pairs.
  The two linked games both have SHA-256
  `3f6366b6d819c2ec010abbc041226dfbb71fef78622b982fd8677721a558821a`.
  Each generated test suite passed against the linked game. The six totals
  were 113, 85, 83, 81, 24 and 54. Native and guest test containers differ
  in byte length. Their 440 ordered assertion results match.
- One clean `npm test` passed. All 103 generated save files compared equal
  to the corresponding 2cee21b exports. The older pre-crane reader retained
  each of four active careers after refusing each of four crane saves.
  The extra rollback test used `tests/crane-compat.mjs` with the d50c60b
  build directory.
- Both source checks passed with the frozen native checker. Of 155 modules,
  87 were clean. Existing allowances cover 504 missing documentation and
  95 missing inline-test findings.
- Independent offline Chrome checks imported a 2cee21b Coast save at tile
  27, drilled once, resumed and reached tile 19. Ore went from 17 to 16.
  A second check switched from empty Mist to Finch, paid once at completion
  and restored the receipt. The empty Mist offer still suggests waiting
  in this build. End the call and select another ship instead.
- Chrome 159 passed `node tests/icewalk-browser.mjs --round-trip` with
  offline cave entry, ascent, cold restart in orbit, landing and seismic
  delivery, plus desktop recovery. The crane keyboard consent check passed
  in four emulated phone layouts. The rescue keyboard check passed both
  leak and suit cases. These checks used the actual offline web package.

## Local flight and sound check · 4d7bfab

With the then-pinned 668e942 compiler and `SOUND_INPUT="$PWD/assets/sound"`,
the combined build was `ffa71b7f582542a3` (13 files, 1626115 bytes
gzip including the worker, 2822847 cached response bytes). Only the
two approved clips entered the host. The uncut speech and its companion
file are not build inputs.

Use the Wisp and Pell fixture instructions, then run
`node tests/landing.mjs --fixtures` and `node tests/collision.mjs --fixtures`.
Against that package Chrome 159 passed coast-hud.mjs --browser (two
desktop sizes and four touch orientations), pell-browser.mjs (four
layouts and Match cancellation), berth-audio-browser.mjs --speech (4),
sound-warning-browser.mjs --recordings (3) and wisp-browser.mjs (5).
Touch sizes were emulated. The journal and polar flight regressions
passed. For the pre-Pell control use the 58faab5 game with PELL_CONTROL.
Release the Pell lock before importing into that reader.

The continuous Match warning and the straight-line estimate answer
different questions. At tick 4682 the approaching LYRA 03 case gives
4.8 s under Match, 10.0 s after release. Test each mode from the same
snapshot before advancing. The original controller still hits the
wall at tick 4968 if left alone. No automatic steering was added.

## Wisp chart and Pell controls · d5e16b3

Use the same compiler and sound input as above. The combined build
`fcd87983e6eb8129` passed the two fixed and four free Wisp approaches.
Set WISP_POLES to the preceding polar-only build to verify that an
active free flight cannot be mistaken for a fixed arrival. Use the
[detailed chart checks](wisp.md) for cancellation and surface frames.

Keep the ten original Pell cases. The additional independent reference
from e65da8a uses integer steps at 17 starting points under five commands.
Run `node tests/pell-controls.mjs --prepare` once and then
`node tests/pell-controls.mjs build/game.wasm` against each candidate.
This build passed all 85 checks. Normal npm test prepares a fresh reference.
