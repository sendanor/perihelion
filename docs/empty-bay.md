# Restocking a remote bay

After returning home with an empty [cargo crane](orbit-crane.md) or
Thorn locker, open Orbital Flight. Refuel first if necessary. With no
stored cargo anywhere, **Find Empty** selects the first installed store
you can refill. It checks Nacre, Vesper and Thorn in order. If already
looking at that destination, read its offer directly. **Next Target**
still cycles through all three, even on a short budget.

The shortcut changes only the destination. Compare **Ore After** before
plotting. Fly to the station, match, request permission and dock to send
two ore. At Thorn there is no crew. Match, enter on the tether and stow
one ore instead. Neither transaction charges for construction again.
Return home and **Find Ore** takes precedence whenever any cargo is
available. No new fields, grants, or automatic transactions are involved.

## Local checks

With the native game built, run both commands from a fresh checkout.

- `node tests/orbit-crane.mjs --fixtures` checks both founders, a staffed
  supply and pickup (6 → 4 → 6), a synthetic Vesper-only ledger and the
  one versus two ore boundary. The pre-change game lacks action 1238.
- `node tests/thorn-locker.mjs --fixtures` checks both founders, an
  uncrewed resupply (10 → 9) and the return after reeling back.

Serve the build and run `node tests/orbit-crane-browser.mjs --empty`.
The two saved planning screens from each fixture family allow independent
replay. Chrome offline checks Mara at 320×568 and 390×844 in both
orientations and at 640×360 with keyboard and accessibility text. Verify
the quote and cold restore without time advancing or inventory moving.
