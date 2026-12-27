# B06 · Continuing a sortie after a fuel delivery

A completed Mist delivery leaves its stock record in the file. On a
later descent, the first person-tick of missing cabin air adds a second
record. The old reader refused the combination. After a reload, a player
could see the invalid-save warning and lose access to Continue even
though the checkpoint was still present.

## Reader contract

An ordinary berth with no active excursion cannot carry air debt. During
a sortie the parked corridor record can legitimately coexist with active
flight. Find the staged campaign before checking the landing state, orbital
stage or damaged hull. Skip exactly one 72-byte v7 record when tagged.
Read its full inner version and check the lower length bound before
reading the 4,100-byte v6 extension. Return no address on mismatch.
Workshops have already been peeled by the outer reader.

The existing validators retain control over stock, orders, hull,
checksums, version order and promotion. No file migration, new fields,
writer changes, service authorization or clock changes are involved.

## Reproduce

Use the pinned compiler and the synthetic fixtures prepared by the
normal tests through `air-departure.mjs --fixtures`. Check the first
delivery on both paths in [the replay](../tests/cabin-stock.mjs).

| Input | Mist fuel consumed | First check | Expected |
| --- | ---: | --- | --- |
| air-port-3.sav | 652 | Cape descent tick 1 | Three person-ticks of air debt |
| camp-port.sav | 655 | Coast contact tick 3368 after releasing clearance | One person-tick of debt and both workshops intact |

At Kestrel, fly out and back, receive fuel, close the channel, request
clearance and dock. Launch toward Cape or Coast. The Cape clearance
reply triggers a save at tick 90. The next periodic one is at 300 and
the crew reaches suits at 3600. Each snapshot must import, repack and
continue for one real tick exactly like the uninterrupted branch.
The old engine refuses all five snapshots. The corrected engine must
also reject every corrupted control with the staged bytes and active
flight unchanged. One trap puts a paid citation 72 bytes beyond the
inbound flag on an inactive vessel. Reading from the wrong base would
permit an illegal debt.

```sh
node tests/cabin-stock.mjs --fixtures
node scripts/serve.mjs
```

With Chrome and Playwright configured as in the README, run
`node tests/cabin-stock-browser.mjs` in a second shell. The browser
stages only the valid launch once, checks offline delivery and taps
Continue. The first automatic save must match the independent tick-90
replay. Pause and reload from ordinary persistence, resume through
the exact periodic save, then check a second reload. The pause tick
can vary. Compare it with the matching tick in the engine.

For the negative control use the prior build from `e9c085e`, its
matching GAME_WASM and a separate local server on GAME_URL. Run the
browser test with `--expect-unreadable`. It must observe the old warning,
a missing Continue and the exact paused bytes still in the slot.
These are scoped local checks. The combined release and upgrade gates
remain separate. This does not resolve physical return from orbit.
