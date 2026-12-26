# A first orbital cargo module

Local F05b experiment on the existing Nacre and Vesper platforms. The pilot
chooses a host orbit and connects a single starboard crane to that station's
berth. The station retains control of its berth. The founder owns the crane
and its ore. A second crane at the other platform has a separate receipt.

## Operation

- Deliver the five cells, extract a quarry load and open the orbital chart.
  Choose Nacre or Vesper and a coast or powered intercept. A plot to a port
  with a crane lists its stock beside the sunlight prediction.
- Burn and match. Request permission, then Dock. A missed intercept, a radio
  grant alone or forced docking cannot operate the crane. Plan Home remains
  available without purchasing anything.
- Switch to Flight View to see the berth. Build the crane for 3 ore. Send
  2 Ore is a separate transaction. The platform holds one whole pallet.
  The feeder accounts for the two units at once. Neither is available on
  the ship while the pallet remains at the station.
- Return home and fly back. Request permission and dock again. Choose
  Take 2 Ore. One transfer is allowed per matched visit. Cancelling a home
  plan, reloading or switching views cannot reset the transfer receipt.
  The permanent frame cannot be refunded. Build and Send occupy different
  slots so a repeat tap on Build cannot send a pallet.

The operational rule uses the original survey tick of this visit. A delayed
order after a cancelled return plan still belongs to that visit. The plot,
match, flight camera and report share the existing orbital trajectory. A
crane is visible from its platform after matching, even before permission.
Nacre has cyan rails and Vesper mint. Daylight at the current position
lights the frame. The report lists the predicted light at arrival.

## Save and rollback

Excursion v6 +4068 (Nacre) and +4080 (Vesper) are twelve bytes each. A
legacy socket is all zeros. The first word contains held ore (3 or 5),
founder plus one and station ID in successive bytes. Its high byte is zero.
The following words contain the commissioning visit and the latest transfer
visit in campaign ticks. Zero transfer means the frame has never been loaded.
The reader checks both dates against legal outbound intervals, ownership,
current berth receipt where retained, and the same quarry balance as
Thorn and the ground workshops. Uninitialized ground records also participate
in the stock check. Only the latest transfer is retained.

Save size and version are unchanged. Keep a pre-build export before switching
branches. Earlier readers reject nonzero sockets even if the crane is empty.
There is no silent stripping or automatic refund.

## Boundaries

This increment does not place a free-orbit station, change a platform's
staffing, assign concurrent incoming ships, implement a docking tunnel,
or establish interstellar persistence. It uses the existing Match radius,
radio reply, berth and return path. These results cover part of F05b.

## Reproduce

Build the game first. Use a copy of the pre-change game for the optional
control and downgrade rejection.

```sh
GAME_WASM="$PRIOR_WASM" node tests/orbit-crane.mjs --control
LEGACY_WASM="$PRIOR_WASM" node tests/orbit-crane.mjs --fixtures
node tests/orbit-crane-browser.mjs
```

Serve the local build with the usual test environment for the last command.
The browser starts from real pre-match saves for the two visits. The Wasm
test flies every leg from both fresh pilots and adds a paid surface pad.
Synthetic safety checks perturb the launch instant at Match and reseal
invalid copies separately from the control careers.

## Local evidence

Build `b67e2ff902a8db46` at `c1b63f2` passed both founder careers.
The changed crane and freight pixels were opaque. The earlier build failed
this check for both the crane and the Thorn hatch. Chrome 159 passed six
offline visits with cold receipt checks, including touch rotation from
320 × 568 and 390 × 844 and keyboard input at 1280 × 720. The visits used
separate pre-match saves. The complete intervening flights ran in Node.
The orbits, orbit-air, thorn-entry, thorn-locker, lock, sitepreview and
cancel checks passed locally. Guest compilation, physical-device performance
and release acceptance remain open.
