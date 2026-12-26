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

## AT04a in v40 · Original readings on the active call

In build `905e3f0367aa1622`, Send records the crew-rated cabin reserve
in seconds and the inertial velocity vector in the outgoing call. During
the reply delay and pursuit the pilot can compare that copy with the
current cabin reserve and coast estimate. Components are rounded to cm/s.
The preview and original speed show `<1` for nonzero drift below 1 m/s.
The v7 save retains whole m/s, tank, recipient and timestamp as before.
A restored call labels the missing sent air and vector explicitly. It
keeps the recorded integer speed, including zero, without inferring an
earlier direction from the current ship. A failed import leaves the
original report usable. Closing a call or losing contact ends its display.
Dispatch and service authorization remain unchanged.

Run `node tests/mayday.mjs --fixtures`, `node tests/life.mjs --fixtures`,
`node tests/distress-report.mjs --fixtures` and
`node tests/transmission.mjs --fixtures`. For an optional compatibility
check set DISTRESS_CONTROL to the archived 9ad6ce1 game Wasm for the last
command. The old reader reproduced the selected saves byte for byte.
With the old game as the test target, the first packet check failed.
The newer test also rejects the original 0 m/s preview for a measured
drift of −72, −24 and +24 cm/s. Sending did not consume a kit or credit.

Serve dist and run `node tests/transmission-browser.mjs` and
`node tests/distress-report-browser.mjs` with GAME_URL pointing at the
server. Offline Chrome passed ten live and restored report checks and
ten coast and thrust checks. These cover the visible text and accessibility
tree at 640×360 with keyboard and both orientations of 320×568 and
390×844 with emulated touch. The 320, 568 and 640 screenshots showed
the report, current air and both call controls together. The transmission
fixture starts with a synthetic signed drift on a real impact save.
No hardware acceptance, permanent packet history or new dispatch rule
is implied.
