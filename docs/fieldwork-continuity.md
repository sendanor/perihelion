# Physical fieldwork only

The alpha previously offered two distinct routes from Kestrel's survey
page. Action 107 opened scene 21 without a lander, position or flight tick.
The old rover's grid coordinates changed immediately on each directional
command while the ship remained berthed. Action 930 opens the actual
landing chart, launches a guided or manual flight and permits deployment of
the real 3D rover only at contact.

The old stepped view, movement, action dispatcher, data and module are
deleted, not hidden. Survey Sites now has one **Land / Drive Rover** route.
The complete real Coast and Cape crystal journeys remain: land, drive,
collect, physically return, unload once and board. Existing rewards are
unchanged (one credit for field analysis, three for a working lab). The
claim, quarry, shipyard and remaining career ledgers stay separate. No
old 2/4-credit reward has been attached to the different crystal.

This does not join every existing flight scale yet. The initial lander
route still initializes an orbit from the berth. After physical ascent,
End Sortie reconnects the ship to the berth. Those remaining transitions
belong to continuous cross-scale flight work, not the removed rover.

## Retired content to reintroduce in the same world

Rounds 052–056 preserve their design contracts but no longer claim a
player can exercise them through an old stepped map. Do not equate Cape
with Ice or Ridge, or a crystal outcrop with a living vent.

- Coast vent: give it an actual geographical position, visible marker,
  non-destructive observation versus destructive core and actual sample
  cargo. The fictional colony previously distinguished 100/40 energy units,
  reserve loss, and restoration; re-derive the interactions through a
  consistent world owner, not a minigame or automatic remote reward.
- Ridge: derive the ruin and strata from actual explorable terrain.
  Preserve the observation from orbit; a real return of independently
  acquired evidence is required before a ground archive can confirm it.
- Ice: an accessible underwater/under-ice society must own its local
  resources, permission, refusal and equipment/repair terms. No implied
  passage, drilling right or shipment merely because a different pad exists.

Use actual coordinates and one owner per object, interaction only within
the legitimate physical context, continuous rover travel, inventory and
receipts, repeat-proof payment, save/reload and dated independent world
evolution. Validate those locations and dependencies before each mission
can be advertised again. A future design/implementation round must review
their economy and consequences; this removal does not invent replacement
charges or terrain.

## Alpha save behavior

The former 92 bytes at charter offset +100 through +191 are reserved and
must be zero. Nonzero old stepped-fieldwork records fail before promoting
the staged data; unaffected saves can still load. The game never silently
maps an old coordinate or sample to real terrain. An unreadable local save
does not offer Continue or trigger a write. The title advises starting a
new flight; an explicit new flight or import backs up the old raw browser
value before replacing the local slot. An invalid incoming file leaves
the current flight unchanged.

## Verification

Run the native `tests/rover.mjs`, `tests/ui.mjs`, `tests/quarry.mjs`,
`tests/sight.mjs` and `tests/veil.mjs` against the pinned linked Wasm.
The optional `FIELD_ROVER_CONTROL` points to the immutable prior game
Wasm and exercises the real removed action, then rejects its genuine
save without changing the new campaign. The current action regression
runs fresh first delivery, selects both Coast/Cape from the actual
landing chart and checks continuous flight ticks, rover movement,
sample return and once-only reward, ascent and cold restores.
