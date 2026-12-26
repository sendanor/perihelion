# LS02 · Will Finch seal the hull in time?

On a leaking ship open Mayday. Mist carries fuel only. Next Ship selects
Finch. The flight is paused while comparing offers. ETA remains the rounded
time to contact assuming a coast. The patch estimate also counts the three
seconds of service, assuming immediate acceptance at rendezvous. Compare
again alongside before agreeing to use one kit and pay one credit. Suit
isolation still allows a repair. A lost link, missing kit or insufficient
credit can prevent service. Neither this forecast nor sending a call
reserves or buys a kit. The delivery code still checks availability.

The original d50c60b leak save reaches Finch in 340 simulation ticks.
Coast until the air reserve at contact will be 179, 180 or 181 ticks.
The old channel always showed 6 seconds to contact against 9 seconds of
air. Alongside, both 179 and 180 showed 3 seconds left and 3 seconds of
work. They differ because delivery happens before cabin draw on the last
tick. The forecast compares person-ticks instead of rounded seconds.

Generate the real impact files with `node tests/life.mjs --fixtures`.
Run `node tests/rescue-margin.mjs`, then serve dist locally and run
`node tests/rescue-margin-browser.mjs` with GAME_URL pointing to that root.
The spent-kit negative control alone changes the inventory in memory.
This slice covers the home lane. It adds no remote dispatch, stock,
network service, new save field or automatic order.

Native build ddaa7c9cee4c0e09. The old relative-vector approximation
rounded this direct intercept one tick late. The estimate now uses the
same absolute-coordinate arithmetic as pursuit. The 179/180/181 cases
predicted suits first, last breath and before suits at both checkpoints.
All three sealed the hull once for one credit. Cancellation at 179 cost
nothing. Mist replaced the single spent fuel unit without sealing the leak.
The existing life and mayday suites passed. Chrome 159 checked both
offline repairs and 16 phone layouts using touch emulation.

## AT04a in v39 · tested separately as ef1fb94b8ce2587e

After Send, the Finch report keeps the repair margin visible during
reply and approach. Sent speed and tank refer to the call time. Coast ETA
and the cabin margin follow current motion and air. Acceleration can change
the result even when both displayed estimates round to five seconds.
This does not store a transmitted trajectory or historical air snapshot.
The responder's dispatch policy is unchanged.

Run tests/life.mjs --fixtures, then tests/distress-report.mjs --fixtures
and tests/distress-report-browser.mjs against the corresponding build.
Ten offline browser cases cover keyboard and touch. Independent QA
compared six arrivals against v38. With 519, 520 or 521 person-ticks of
solo air, coasting took 340 ticks and left 179, 180 or 181 ticks.
Thrust for the first 60 ticks extended the wait to 343 ticks and left
176, 177 or 178 ticks. All arrival saves matched v38. Send, wait and
cancel cost nothing. Confirming service cost one credit once, including
a repeated command and cold restoration one tick before completion.
