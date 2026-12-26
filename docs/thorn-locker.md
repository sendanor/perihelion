# Thorn wall locker

F04c2 local experiment, following [pilot entry](thorn-entry.md). The first
fitting is a single flush cargo hatch on the starboard wall of Thorn's bore.
It moves with the asteroid. Its illuminated rails span axial metres 3–4
behind the lip. The amber diamond under the window appears only while full.

## Fly it

1. Deliver the five cells, open Frontier and extract a quarry load.
2. On the landing chart open Orbital Flight. Choose Thorn, plot, burn and
   match. Scan Mouth, then take Tether EVA. Shift right twice. Feed at
   1 m/s. A fast or misaligned approach stops short of the installation.
3. At the inside stop choose Build 2 Ore. The frame is permanent. Store 1
   Ore is a separate choice. Each command has a distinct position on the
   panel. The first action remains Reel Back. Tab and Enter operate the panel.
4. Reel back, fly home and dock. Revisit Thorn using the other transfer
   profile. Scan Mouth lists the owner. Re-enter to inspect the hatch and
   take back the stored ore. It cannot be withdrawn remotely.

The shared stock decreases from 12 to 10 on installation, then to 9 on
deposit and back to 10 on withdrawal. There is no excavation, automated
production, cargo lift, additional room, salvage refund or owner transfer.

## Compatibility

The former zero word at excursion v6 +4064 is zero for no locker. The low
byte is 2 for the frame or 3 for the loaded frame. Bits 8–31 hold the
founder plus one, following the surface registry. Validation requires the
campaign founder, a valid Thorn survey, and enough extracted material for
all commitments and available ore even before the first surface visit.
The latest survey may be a later arrival. It does not date construction.

The save version and length do not change. **Keep a pre-build export for
downgrades.** Previous readers expect zero padding and refuse a save with
the locker even when emptied. The original tether trial's downgrade advice
applies only before construction. Import does not strip the installation.

## Reproduction

Build with the pinned WATT toolchain. Use a copy of the pre-change game
for the optional control and downgrade test.

```sh
GAME_WASM="$PRIOR_WASM" node tests/thorn-locker.mjs --control
LEGACY_WASM="$PRIOR_WASM" node tests/thorn-locker.mjs --fixtures
node tests/orbits.mjs --thorn
node tests/thorn-entry.mjs
```

Serve this build with the usual browser test environment. Run
`node tests/thorn-locker-browser.mjs` to load the real empty-bay flight,
build and deposit offline, reload the same origin and withdraw. The browser
test starts at the inside stop. The Wasm route starts at the title for both
founders, returns via the home berth and pays for a surface pad afterwards.
Synthetic edits are isolated from the round trips. They exercise stock
limits, ownership, missing survey, padding and unfunded records.

## Local evidence on 26 December

With the native compiler, build `0c6cd4f97acbcf70` at `7642ff7` matched
the pre-installation control from `9dbf19f` byte for byte for both 9,540-byte
saves. Mara and Iris matched at ticks 97,979 and 276,753. At rest the
new hatch changed 6,483 pixels in the right half of the 316 × 262 visor.
Depositing one ore changed another 681. The left half was unchanged.
Both pilots came home with 10 ore and paid 2 for a surface pad. An older
reader rejected the loaded locker without changing its active record.

Chrome 159 passed the offline keyboard path at 1280 × 720 and emulated
touch at 320 × 568 and 390 × 844, rotating both before deposit. Repeating
a touch in the retired slot did not move ore. Local regressions passed
in thorn-entry, orbits, orbit-air, lock, sitepreview and cancel. No physical
device, full suite, guest compiler, player study or release was tested here.
