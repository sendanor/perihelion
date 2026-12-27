# Excursion rescue and the active freeze

The [v48](verification.md#sites-v48) game revision is `00032c2ac8302cf56195b2d750fb7accacb8dd476dfa266f055114e3bee0f7e0`.
Use the [active checklist](../PLAN.md#round-by-round-checklist) with the
[44 retained histories](freeze-evidence.md). The first sentence of each
active row defines this iteration's work. The longer historical criteria,
device comparisons and human studies remain independently visible.

## Who can hear the pilot

For this system the two compatible listeners at known physical positions
are Haven and Kestrel Mill. Jade starts at a port. A lane label, a planet
marker or a hostile contact in a different coordinate system cannot supply
a third receiver. The warning on the call screen describes a disclosure risk.
There is no demonstrated enemy interception, independent listener log,
transmitted medical record or separate paid provider in this build.

The [radio model](../src/tow-radio.watt) uses 450 MHz, 1 W, isotropic
antennas and a receiver threshold of 10⁻¹⁴ W (−110 dBm). The free-space
limit is about 530 km. Test the finite ray against the moving moon and
giant at both epochs. Keep Kite’s 8 km radio separate. The link needs
an addressed listener or an open call, a visible outbound path, and a
visible reply 90 ticks later. A craft that comes into range only at reply
time cannot answer. A lost line of sight can silence a received call.

In [the horizon test](../tests/tow-radio.mjs), E315386 reaches Haven.
Kestrel Mill becomes visible during the wait and cannot answer. At E344387
Mill hears the request and loses the return path. Check all three call
choices in each of eight cases. The pilot continues on the same six-component
trajectory while awaiting an answer. The engine samples the actual motion
again at the reply. A call or an unaccepted offer creates no tow order.

## Choosing help

The [planner](../src/tow-plan.watt) evaluates candidate trajectories while
flight is paused. Only a viable offer shows a price, destination and separate
times to rendezvous and to berth. Jade charges 0 CR. A pilot can decline,
cancel in flight, choose to link after intercept, request clearance and
finally choose to latch at the port. No action grants the next decision
automatically. Check the actual velocity and opening even after clearance.
A rounded display time cannot grant docking rights.

The tug has its own 800 m/s budget. Its acceleration under load accounts for
the actual pilot hull. No frame change, reply, approach or coupling fills the
pilot’s excursion reserve. Cabin air can run out in transit. At a permitted
latch the existing port code owns settlement and air. Ending assistance in
flight leaves the vessel at its real position and velocity.

## Reproduction

Run the repository's clean native suite with the pinned compiler. The
[planning](../tests/tow-plan.mjs), [motion](../tests/tow-motion.mjs),
[rate](../tests/tow-rate.mjs) and [full career](../tests/tow-max-journey.mjs)
checks build on ordinary play and explicit boundary controls. Keep the
[synthetic format controls](../tests/towfile.mjs) separate from the career
that fills all 11,124 bytes. Serve the resulting package and follow the
[browser instructions](../README.md#excursion-rescue).

| Check | Observation |
| --- | --- |
| Long intercept and tow | 598,496 ticks. At 1× this takes 2 h 46 min 14.93 s. With eligible 128× coasts the comparison used 29,562 advancing updates. The 4,498 comparison points matched. Planning, input and rendering cost are separate. |
| Short route | 1,980 ticks at 1×, ten comparison points. Speed does not skip a decision. |
| Depleted drive | A 128-tick tow batch at zero pilot reserve was allowed. Cancellation restored 1×. |
| Permission | Arrival without a grant or with a pending response did not settle. Requests one tick apart can have the same displayed remaining seconds and a different expiry at arrival. |
| Versioning | An accepted mission adds a checked v11 trailer. Pending unaccepted radio state is transient. A normal tracked flight after release or latch uses v10 again. Older software must reject active v11. |
| Maximum career | The game produced `9fd95b1f6a38313bfdbc53a11b2fb5e06cc5d067f7ed5c1b9b3fee3fe7c592b2` at E315427. Compare with the v47 return fixture `ea84faa5`, which is 10,884 bytes. |

## Current controls and earlier evidence

The table describes the implemented boundary of each [roadmap item](../PLAN.md).
A local test does not close the item's broader criteria. In particular, keep
the five controller and headset hardware checks separate. Unless a row says
otherwise, the supplemental Node checks use game `5f8d2bd4`. Short hashes
identify test inputs or receipts, never a production player's data.

| IDs | Reproduction and observation |
| --- | --- |
| H01, H02 | Standard and calibrated inputs share the active helm. In scene 49, two roll controls conserve the excursion reserve and thrust uses it. The old mapping failed all eight comparisons. The corrected mapping passed eight plus four tracked-pointer comparisons. Reject malformed values before clamping. The exact ±1 endpoints remain available. Unplugging requires neutral rearm. |
| H03, H04, H05 | The screen carries the existing career through both berths. Loss, denial and exit release the pump. Exit wins over departure. The stationary view renders both eyes, preserves audio and saves, and keeps the failed-save warning visible. Results use simulated hardware. Moving stereo stays gated. Joint tracking is outside this input path. |
| FL06L, FL06M, GR01, GR02 | Compare a chart tick before and after a cold read. Check the common-frame moon velocity term separately from the isolated field probes. Identical observations with absent time or an exchanged station ID cannot admit either port. Mill E680365 and Haven E913923 each admitted live and after restore with their own valid grant. |
| FL06N, FL06S, FL06P, FL06Q, FL06, F01d.0 | Test a released manual turn at the v47 rounding boundary and refuse a future over-budget burn. Compare stopped and spinning arrivals. Independent Petrel replay on `3619042b` ran 611,748 ticks after a real hangar change. All 18 v47 saves matched, including the idle hull. The final reserve was 22.023547 m/s. A separate ±8 versus ±12 µm/s entry control distinguishes velocity from position. The Key flight pays only on a separate claim at the required port. |
| FL05, FL05a | Lyra C4551 selected contact 0x40000002 by list, key and pointer. At a staged passing encounter a stale Ibis identity failed and all three fresh paths acquired 0x40000008 at 39.625 m and −75 m/s. First matched impulse, contact and fuel agreed live and cold. |
| LS01, LS02, AT04 | Three people exhausted 10,800 person-ticks at F6967. A held drive did not restart after Finch repaired the leak. Across the first-lane refusal and later approved Mist transfer, honor the current stock, agreement and accounts. A staged change from 1,500 to 1,499 prevented stale delivery. Only the new order moved 1,499 units. The final air tick and the last service tick are separate boundaries. |
| BUD01 | Independent impulse prices on all three routes in both directions and modes. A staged Rook one unit short failed all twelve launch attempts. The original 24 receipts loaded and 48 resealed wrong-tank controls failed. |
| AT03, AT07, F01d.1 | Compare a prior warrant, automatic approach, withdrawal and real re-entry. Above Cape the live surface permit persisted after 7,290 ticks. The station grant expires at that age. Cancelling the surface permit instead produced pursuit and a single citation at actual touchdown. Acknowledgement alone does not clear a landing. No new damage law was applied. |
| F01d, F01e, MAP02, WX01, WX03 | Compare the cold 72,000-tick wait to immediate lift. Use both current and predicted thermal peaks, wind, cost and contact. Guidance can refuse a burn the pilot may attempt manually. Separate the tracked far pin, capped prediction and failed over-budget route from the legacy fixture. |
| AT04a, AT04b | Keep the 61-sample Kite test and Jade’s moving mooring separate from excursion rescue. At 239.952198 m the moving point needed 61 ticks, so the display rounds up to two seconds. One tick earlier on a paired control the displayed second suffices. |
| 019, 020 | The same outpost 618033990 survived both restores. Chart drift is a one-year sample of +590 m. The two-year detour arrives at −663 m. No moving interstellar intercept is inferred. The expired Wisp offer stayed closed and retry did not change the save. |
