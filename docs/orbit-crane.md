# A first orbital cargo module

Local F05b experiment on the existing Nacre and Vesper platforms. The pilot
chooses a host orbit and connects a single starboard crane to that station's
berth. The station retains control of its berth. The founder owns the crane
and its ore. A second crane at the other platform has a separate receipt.

## Operation

- Deliver the five cells, extract a quarry load and open the orbital chart.
  Choose Nacre or Vesper and a coast or powered intercept. Before Plot,
  compare Ship Ore with the cost of a new crane and one pallet. Ore After
  shows what would remain aboard after both steps. Ore Short shows how
  much more to bring. A shortfall does not prevent a survey trip.
- At an installed crane, the plan counts only the pallet. A full bay
  offers pickup. With four ore aboard, collecting at Vesper would leave
  six, while supplying an empty Nacre bay would leave two. Next Target
  switches the estimate without spending or reserving cargo.
- At the departure berth with a full tank, choose **Find Ore** to select a stocked
  destination. If fuel is low the same slot offers shore service first.
  Find Ore checks Nacre, Vesper and Thorn in order, without ranking flight
  costs. It disappears when the current target already holds cargo or no
  cargo is stored. Use Next Target to compare alternatives. Neither action
  launches the ship or changes the route speed.
- Compare a staffed platform with the uncrewed Thorn cache. Thorn's locker
  costs two ore to install. It holds one more. Retrieving the unit requires
  a successful tether entry, and the pilot must reel back to the ship.
  Only the cargo is recoverable. Constructing a frame never creates a
  pickup. The locker can be used again during the same EVA.
- Burn and match. Request permission, then Dock. A missed intercept, a radio
  grant alone or forced docking cannot operate the crane. Plan Return remains
  available without purchasing anything.
- Switch to Flight View to see the berth. Build the crane for 3 ore. Send
  2 Ore is a separate transaction. The platform holds one whole pallet.
  The feeder accounts for the two units at once. Neither is available on
  the ship while the pallet remains at the station.
- Return to the departure berth and fly back. Request permission and dock again. Choose
  Take 2 Ore. One transfer is allowed per matched visit. Cancelling a return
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
node tests/orbit-crane-browser.mjs --plan
node tests/orbit-crane-browser.mjs
node tests/thorn-locker.mjs --fixtures
node tests/orbit-crane-browser.mjs --plan --locker
# With camp-port.sav from camp.mjs --fixtures
node tests/cross-sortie.mjs
```

Serve the local build with the usual test environment for the browser commands.
The browser's planning check starts from outbound saves, switches between
a full Vesper bay, Thorn and an empty Nacre bay, and reads the desktop
accessibility tree. The docking check starts from real pre-match saves for
the two visits. The Wasm test flies every leg from both fresh pilots and
adds a paid surface pad.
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

## Outbound estimate check

Local build `8e424e772b67b7f0` passed the two founder careers. The ship
carried 12, 7, 2, 4 and 6 ore before, between and after the trips. The
first plan with no ore showed a shortage of five and still allowed Plot.
Separate stock controls checked 3/4/5 ore before a build and 1/2 before
sending to an empty bay. Chrome offline passed both planning states at
320 × 568, 568 × 320, 390 × 844 and 844 × 390 in touch emulation and at
640 × 360 by keyboard. Physical devices remain untested.


### Supply search comparison

Local build `d016630003425089`. From Vesper in the mixed career, Find
Ore returned to the Nacre plan byte for byte. With eleven ore aboard
the quote gave thirteen after a berth pickup or twelve after a Thorn
pickup. The actual return careers tested both founders. An occupied
locker brought nine up to ten. The two cranes brought two up to four,
then six. A 9,999-unit tank retained the refuel command. A refilled
10,000-unit tank enabled search. No new bytes are saved. The uncrewed
destination is an asteroid locker. A deserted station remains open.

## Repair with the retrieved pallet

A leaking pilot can use the two ore just collected at a staffed berth.
Request clearance, Dock, Take 2 Ore, Plan Return and plot a return. At the
burn window choose **Patch Hull?** to see the service and revised injection
cost. **Cancel** returns to the decision without spending anything. An
ordinary burn carries the ore back and leaves the hull damaged. **Patch +
Burn** uses two ore, seals the active hull, refills cabin air from shore
and commits the return leg at restored thrust. There is no credit charge.
No service is available at the uncrewed Thorn locker.

The station needs a current licensed pickup receipt. The ship still has
to afford an ordinary flight before plotting. The repair commits only at
the burn because the previous fuel receipt describes the damaged drive.
The first implementation repaired immediately at the crane. That caused
the strict save reader to reject the paid outbound flight on reload.
The released receipt and the new burn now change together. No new save
fields or relaxed validation. Reloading a quote clears approval.

Run `node tests/orbit-crane.mjs --fixtures` and serve the build to
`node tests/crane-patch-browser.mjs` with GAME_URL set to the local origin.
The two founders earn a real Coast citation, return in suits to stocked
Nacre and Vesper and retrieve their pallets. Each quote shows four ship
ore dropping to two. The observed first burns cost 31 and 67 fuel units.
Cold returns preserve the empty bay and one repair. The ordinary burn
control retains four ore and the leak. Chrome offline exercises a repeat
touch on the quote, rotation, cancellation, reload and separate approval,
plus the keyboard and accessibility tree at 640 × 360.
