# Sunwake Quest · Echoes of the Ring

[Play Sunwake Quest](https://sunwake.quest/) · Hosted on ChatGPT Sites · © 2026 Sendanor · [info@sendanor.fi](mailto:info@sendanor.fi)

Sunwake Quest uses the [Functional Source License 1.1 with the MIT future license](LICENSE)
(`FSL-1.1-MIT`). Each version becomes available under the MIT license two
years after Sendanor first makes that version available.

A first-person 3D spaceflight game written in [WATT](https://wattlang.site/).
The furnace at Kestrel Mill has gone cold. You have the five catalyst cells
that can relight it. Leave Haven, cross the moon's shadow and dock at the mill.
Listen for a repeating signal. You can finish the job without investigating it.

[Sites v25](docs/verification.md#sites-v25) includes the ship registry,
local Kite service, surface warrants, in-flight patrols, underground labs,
Flare Watch and the Icefall expedition. [Version 26](docs/verification.md#sites-v26)
checks that the offline files belong to the same release.
[Version 27](docs/verification.md#sites-v27) keeps the previous page's
files available during an update. Open the game online at the address
where you saved your flight. Leave it open while the update installs.
One Chrome check took just over a minute. Close all game tabs and reopen
the same address. Keep your site data and export a backup before moving
to a different browser or address.

![Sunwake crossing the shadow](docs/eclipse.png)

The [public game](https://sunwake.quest/) is on [v53](docs/verification.md#sites-v53).
The Coast preview and landing now agree on the position of rocky outcrops.
Time jumps settle each year's payments in order. Flight and radio controls
remain available if the music fails to start.
On approach to Coast, follow the pressure door as it rises over the horizon.
The range readout still measures distance to the pad.
If a Mayday tone fails, you can still read the radio and return to flight.
After landing, lift your finger and tap **Site Works** to manage the pad.
The control stays accessible when you rotate the phone.
At the berth, release the turn and wait for READY before docking.
The repair offer stays readable when a storage warning shrinks Classic.
The full brake instruction stays visible next to Contacts in Classic and HD.
Use a [gamepad or flight stick](docs/controllers.md), a [seated WebXR screen](docs/vr.md), touch or the keyboard. In a headset, stereo viewing is available while moored. Return to the virtual screen before departure.
In a tracked career, fly to Coast or Cape on the same moon and return
to a moving Haven or Kestrel Mill. Match the station's motion, request
clearance and confirm the latch. Fly at 1× or select 2×, 4×, 32× or 128×
on an eligible coast. You get one 800 m/s allowance for the whole excursion.

Older careers still work. After a fresh permitted docking you can start a
separate [tracked copy](docs/system-flight.md#tracked-career-in-the-local-game).
Export the original first. Version 46 cannot open the new v10 save format.

### Excursion rescue

Choose **Mayday** in manual system flight. Send an open call or address
Haven or Kestrel Mill. Calling for help can give away your position.
These two ports are the only compatible receivers currently placed in
this system. The moon and the giant can block either direction. Resume
flight for the reply. The [tow planner](docs/flight-rescue.md) checks
your motion again when the answer comes.

Check Jade’s destination, intercept time, arrival time and **0 CR** price.
Accept separately, fly until rendezvous and choose **Link to Jade**.
Request clearance before arrival and confirm **Latch at port** when ready.
You can cancel. Jade spends its own reserve and carries the mass of both
ships after linking. Air and damage still matter. The call cannot refill
your ship or guarantee a safe route.

Keep an export before starting. Active rescues use v11 (up to 11,124
bytes). Version 47 can read the ordinary tracked career again after the
rescue closes. Run `node tests/towview-browser.mjs` and
`TOW_MAX_SAVE=build/tow-max-real.sav node tests/tow-max-browser.mjs`
against the local server after the native tests generate their saves.

### Local lane assistance

Watch for the rescue ship after a reply. Jade can tow around the station
rim and wings. The estimated time may shorten as a direct path opens.
Canceling a tow keeps your velocity. Check your path before letting go.
Haven’s solar panels and Kestrel’s heat exchangers now trigger approach
warnings and physical contact.
When Mist or Finch cannot help, check the Mayday report for the reason.
After accepting a service on a phone, a quick second tap in the same spot
no longer opens the log or photo view.
At the first freight berth on a phone, open **Flight Guide** beside Map
and Pause. On the compact Veil chart, compare **Direct** and **Detour**
reserves before choosing a route.

**Lift Peak** estimates the highest heat along a guided ascent. An unknown
result means the forecast could not establish a peak. It gives no safety
guarantee. Look through Thorn’s opening to see the chamber. Distant
water highlights are smoother. In Site Works, a rapid second tap after
**Keep Building** no longer adds a corridor to the draft.

[Volume and Ambient Motion](docs/browser-preferences.md) now follow your
settings across restarts in the same browser at the same address.
After a dry tow, open **Mayday** to review fuel, accept it if you want
it and tap **Choose target** once for the local port before moving.
In Icefall, look for the underline on **Advance** to find an open path.
Rotating the screen keeps your place in an expanded research report.

Check **Plan Passes** for Coast or Cape, or **Free Pin** on either world,
to see if you have enough fuel for a guided return at touchdown. Recheck
after waiting or flying by hand. Manual lift remains available.

During a Mayday call to Finch, check the [repair margin](docs/rescue-margin.md)
again after a burn. **Sent** shows your speed, tank, remaining cabin air
and velocity along each axis when you called. **Coast ETA** changes as you fly.
After reloading, the original air and direction are unavailable. A repair
still requires your approval.

On Wisp, drive up to 40 m from a **Free Pin** landing or either ice pole
shortcut. Use **Guide**, wait for the rover to stop and
choose **Board** before exporting a polar drive back to v37.
Listen for docking clearance, watch for the two-pulse collision warning
and use the matching text cues when muted.

[Version 36](docs/verification.md#sites-v36) improved phone visibility.
On phones the heading scale fits the cockpit crop, and landing markers
clear the weather strip and stick when you turn the device in View.
You can call for help, fly using cockpit-relative controls and return to
your own landing pads. Station collisions, transaction
feedback, rotating maps, accelerated descent and the orbital view are in
[build 2ab4ea4e6ba69383](docs/verification.md#development-build-2ab4ea4e6ba69383).
[Return passes](docs/verification.md#development-build-1f0e9e47314cd8b9)
let you plan a second landing from the orbit you actually reached.
In the [home traffic build](docs/verification.md#development-build-c60adf7f98c265a1),
you can [track and follow passing ships](#ship-contacts). Traffic keeps
moving even when Ambient Motion is off. In the
[cabin build](docs/verification.md#development-build-7e5300b5994925dc),
a pressure breach or loss of electrical power puts the crew on bottled air.
The [weather build](docs/verification.md#development-build-977a67fbe28d135c)
adds [departure forecasts](#choose-your-weather) and changing conditions
between orbit and the ground. In the [surface update](docs/verification.md#development-build-b680c416fecea0f5)
you can identify Coast by its ice gate and Cape by its layered basalt.
Open **Base Ops → Inspect 3D** to orbit a building and pinch to zoom.
The [remote workshop build](docs/verification.md#remote-workshops-72435af3843b5d22)
lets you record two landings, build pads and return from orbit.
The [approach preview](docs/verification.md#outpost-approach-feb1d25aedc771a4)
shows finished structures on the ground, including nearby outposts.

## Free flight

Manual steering follows the cockpit. Pull up even when inverted and the
nose turns towards the top of your screen. Your ship keeps drifting along
its previous course until thrust or braking changes its velocity.

From [v29](docs/verification.md#sites-v29), after restoring the mill, choose **Free Flight** or press **U** at
Kestrel Mill or Haven Station. You leave at the station's speed with no
job, destination or automatic thrust. **Return to Berth** closes the
journal and keeps you docked.

![Haven selected from the touch cockpit](docs/course.png)

- Tap **Choose target** or press **Tab** to pick a destination. Use
  **Change target** or press **Tab** again to
  switch between Haven and Kestrel. **Map** or **N** lets you pick by name.
- **F** engages the autopilot. Change destination while it's flying and
  it will brake at the new berth. You need clearance to dock there.
- In [v31](docs/verification.md#sites-v31), open **Radio** with **L** or tap its status in the cockpit. You can listen,
  choose **Reply Only** or ask for a berth without answering the call.
  **Request Berth** resumes flight. Wait 1.5 seconds of flight time for
  **Clear**, then press **Enter** or tap **Dock** when aligned. The permit
  lasts two minutes. You can cancel, turn away or renew an expired permit.
  The [berth audio pilot](docs/berth-audio.md) announces clearance once and supplies a screen-reader status. For the reviewed spoken line and two-pulse collision alert, set `export SOUND_INPUT="$PWD/assets/sound"` from the project root before building and testing. An unconfigured build uses the instrument cues.
- If the tug returns you with no destination, tap **Choose target** or
  press **Tab** before engaging the autopilot. [Version 30](docs/verification.md#sites-v30)
  adds this prompt, corrects the distance on the map and keeps the
  Base Ops model in view when you rotate a phone.
- To stay close, select the station you left, turn to the indicated
  heading and match its speed. Returning there earns no freight payment.

![Haven calling Peregrine over the ferry traffic](docs/berth-radio.png)

A direct trip from the journal already has a slot. Changing targets
releases it even if you switch back. Without clearance the autopilot
holds. When aligned within 12 m at up to 2 m/s, **No Permit** followed by
**Force Dock** enters anyway. Each unauthorized arrival earns a citation
and costs one credit if available. Reserved passage funds stay protected.
Check the [local defenses](#local-defenses) before confirming.

This works in the home corridor. The first delivery and journeys through
the gate have fixed destinations. The fuel warning checks whether you
can brake at your current speed. Keep fuel for accelerating and turning.

In the [local cockpit preview](docs/verification.md#cockpit-preview-f98fd76ea252b0a7),
**Port · ← Aft left** means the station is behind your left shoulder.
Drag left until the brackets return. The cue follows your bank. If you
use a keyboard with a touchscreen, release the steering or engine key
before tapping **View**, **Wide**, **Look** or **Fullscreen**.

## Ship contacts

After your first delivery, leave Kestrel Mill or Haven in **Free Flight**.
Open **Contacts** with **K** or from the map. The list pauses time.
A negative rate means the distance is shrinking. Pick a name with the
arrow keys and **Enter**, or tap a ship through the canopy. A drag steers.

- **Lock** tracks one passage. Picking a different ship releases berth
  clearance and returns the helm to you. You can track a ship that is
  already too far away to catch. Check **Contacts** again as ships arrive.
- **Follow** with **F** or tap **Autopilot** when a safe route is available.
  The trial includes fuel, heat, power and time before the contact leaves.
  The pilot guides you above the station rings and trails the ship by four
  seconds along the route. Steering cancels guidance.
  In **Suit only**, the list shows **Track only**. You can still drift
  beside a ship at the same speed. Guidance needs the air loop back online.
- **Match** with **M** copies the ship's velocity along the corridor.
  Check your path first. Match alone can fly you into a station wall.
  **Brake** slows you relative to the stations.
- **Release Lock** restores the previous port selection or free drift.
  **Tab** selects a port. A ship leaving the corridor ends guidance. A new
  ship with the same call sign must be selected separately.

**Pell arrival.** During the ferry approach to Pell, open **Contacts**
to track a passing ship or match its speed. Manual **Match** does not avoid walls. If the Veil
Gate impact warning appears, brake or turn immediately.
**Match: Brake** predicts up to ten seconds of uninterrupted Match,
including thrust limits, passage expiry and survey forces. Press Coast to
return to the straight-line estimate. The two countdowns can differ even
at the same position and speed.
Automatic Follow is unavailable in the survey field. Use **Contacts →
Release Lock** before guiding the ship to its fixed destination. Home
and Pell share call signs but a lock belongs to one corridor.

![IBIS 01 holding formation at 449 m](docs/formation.png)

The saved lock uses a previously reserved field. Release it before
exporting for an earlier build. Keep a backup before moving between versions.

## Station approaches

An open berth has a back wall. On a manual collision course the cockpit
replaces the brake margin with **Impact**, the bearing, station and seconds
to contact. Brake or turn and thrust clear. The first alert interrupts fast
time. A second sounds at three seconds. You can fly with sound muted.
A hard hit costs power and creates heat. After your first delivery, a hard
unshielded hit can also leave hull damage. A rejected docking request by
itself causes no collision. The station core, rings, Haven’s solar banks, Kestrel’s side exchanger
casings and passing ships have collision surfaces. A moving ship can strike you while you are stopped. Follow
**Turn + Thrust** to clear its path. Jade routes around fixed station
profiles during a tow. Rotating struts and moving traffic under tow remain open.

## Life support

**Air loop OK** means the scrubbers have power and the cabin holds
pressure. The crew can keep breathing even if the drive tank is empty.
When Nia and Tavi join you, the second scrubber draws more current.
Autopilot and Match keep enough power for the blowers. The longer trip
can outlast an early berth request. If **Radio** says **Expired**, open
the channel with **L** and request another slot.

A warning in the cockpit gives the fault, remaining air in seconds and a
way to recover. Open **Mayday** to compare reserve with the time to
intercept. The radio pauses flight while you decide.

[See the cockpit warning on a phone](docs/cabin.png).

- **No power** — Release thrust and coast to let the bus recharge.
- **Hull leak** — Dock for repairs or call Finch in the home corridor.
  Keep enough time for both the intercept and the three-second patch.
- **Suit only** — The suits seal and propulsion shuts down. You can
  still steer, use the radio and accept repairs. If only power failed,
  let the blower restart. Release the drive controls before pressing
  thrust or brake again. If help cannot reach
  you, choose **Pause → Rescue Tug**. The tug refills the air bottle
  and tank. You still need to seal the hull.

At Wisp, turning with the drive off changes where you look. Your ship
keeps drifting along its original path. If your approach is already slow
enough, you can still line up and dock. Wait for **Ready**. A speed
display of 2 m/s can hide a small excess. See the [flight advice
checks](docs/drive-advice.md).

After a long sideways burn, release your controls before re-engaging
guidance. To avoid a collision manually, brake or turn and **apply
thrust**. Turning alone leaves your drift unchanged. See the [station
approach checks](docs/station-rejoin.md) and [locally tested build](docs/verification.md#station-return-checks).

A full bottle lasts 180 seconds alone or 60 seconds with both specialists.
A working recycler refills it gradually. A dock replenishes it immediately.
These rules apply to corridor flight. The separate lander and orbital
transfer still use their own systems.

## Mayday

In flight between Haven and Kestrel, press **Y** or tap **Mayday**.
This works even on your first delivery, with an empty tank or offline.
**Next Ship** cycles through three responders. Check the estimated
arrival time for your current drift. **Coast Drift M** measures how far
your ship would travel before contact if it kept its present velocity.
The estimate changes when you steer or brake. It does not account for
an intervening collision. **Send Mayday** calls the selected
ship. Resume flight to let it catch up. The cockpit names the responder after its reply. Look above the lane when it arrives. A station can block the view without blocking the call. Arrival does not authorize service. Open the channel again when
the ship comes alongside.

| Ship | Help after you accept | Cost |
| --- | --- | --- |
| Jade | Tow to a mooring 24 m from the named port. You keep your cargo and fuel. | Free |
| Mist | Transfer up to 1,500 units of drive fuel in three seconds, subject to depot stock and a total allocation of 3,000 units. | Free |
| Finch | Use its one repair kit to patch a damaged hull in three seconds. | 1 available credit |

If a ship is alongside but cannot help, check the reason above **End Call**.
A full tank, an empty depot and a spent Mist allocation are separate limits.
Finch checks hull damage, its kit and your available credit. Choose **End Call**,
then **Mayday** and **Next Ship** to ask someone else.

During a tow, Jade can turn around a station ring to reach the open
approach. **Tow Sec Est** can fall as a shorter path opens. If you cancel,
you keep the current velocity. **Cancel + Coast** warns of projected
contact in the next ten seconds if you release and coast. Leave the
tow engaged to keep following Jade instead.
During a patch or fuel transfer, **Service Sec Left** shows remaining
flight time, rounded up. Return to flight to let work continue.

A call or arrival never places an order. You can wait, end the call,
decline by leaving the channel without accepting, or cancel unfinished
work. If you see **Radio Shadow**, fly clear or wait for the Kite relay
and try again. At rest, **Kite / Wait Sec** suggests how many flight
seconds to wait for a send window covering the reply. The report pauses
time. Resume flight, then check the link again. Once a responder has
answered, a brief shadow does not end pursuit. On the original lane, **Pause → Rescue Tug** remains a separate recovery
option if you cannot get help. It returns you to your departure point
with a full tank. An ordinary Mayday tow leaves you outside the dock.
If your tank is empty when Jade stops, open **Mayday** at the mooring.
Check **Berth Fuel Units**. **Take Fuel** transfers up to 1,500 units
from the station depot immediately and free of charge. **Close Report**
declines the connection. Mist keeps its own allocation. This emergency
service does not dock the ship or deliver cargo. If the cockpit shows **Berth Fuel**, open Mayday to review the offer.
After filling an empty tank, stay still at the mooring. With no target
or traffic lock, press **Tab** or tap **Choose target** once for the
local station. A second press switches to the far station. Check the
range (24 m locally) before engaging autopilot. Emergency fuel may not cover a trip across
the lane. Request clearance before entering the regular dock.

For an offline check, run `node tests/mayday.mjs --fixtures` followed by
`node tests/emergency-berth-browser.mjs` against the local game server.
Use `node tests/radio-exit-browser.mjs` to check rapid taps when leaving
Mayday. Return to manual flight at normal speed. Open the map or log,
engage autopilot or change speed only with a deliberate press. After
**Take Fuel**, reload offline and verify the single transfer.

## Orbital flight

In [v28](docs/verification.md#sites-v28), after the first delivery, open **Frontier → Survey Sites → Lander → Orbital Paths**.
Choose **Next Target** to visit Nacre, Vesper or the uncrewed rock Thorn.
**Swap Route** compares a coast with a powered flight. Check the arrival
time and fuel. Missing an early window can make the cheaper route quicker.
On the outbound plan, **Return Reserve** is the extra fuel you need to
keep for a coasting return. On the inbound plan, **Return Total** is the
selected burn plus capture. For example, a Cutter coasting back from
Nacre needs 31 + 32 = 63 units. Planning or cancelling spends none.

![Cutter plotting a transfer to Nacre](docs/orbit.png)

1. Select **Plot** and **Fast Time**. At the window, **Burn** or
   **Pass Window**. A missed window uses no fuel. Choose **Replot**.
2. Speed up again. During transfer, use **Set 2x** to step through
   2×, 4×, 32× and 128×, or choose **Fast Time** for 256× from 1×.
   **Real Time** returns directly to 1×. At the edge of shadow, choose **Proceed**.
   At arrival, **Match** spends the second burn to match the target.
3. Listen to the tug traffic. **Reply Only** acknowledges a call.
   **Request** asks for a berth. After clearance choose **Dock**.
   **No Permit** previews the consequence. Confirming **Force Dock**
   records a violation and costs one available credit. A protected
   mission reserve stays intact. Armed platforms also fire. Cancelling
   incurs no penalty.
4. Choose **Plan Return**. You can leave a platform without docking.
   The rock needs no permit. Fly the inbound leg. Request clearance at
   **Return Orbit**, dock and choose **Close**. This is the existing
   planner's return point. It does not set a home or select a station.
   Survey dates and violations survive reload.

In this local trial, **Match** at Thorn unlocks **Scan Mouth**. Select
**Tether EVA**, trim right twice and feed at 1 m/s. If you miss the rim
or approach too fast, correct the line or speed and try again. Choose
**Reel Back** before you plan the return. The ship stays on its orbit.
Inside, [build a wall locker](docs/thorn-locker.md) for two ore. It
holds one more ore for a later visit. Export your career before building.
Older builds cannot open a locker save. See the [tether limits](docs/thorn-entry.md).

At the home port, use Preview Cape or Preview Coast to see the
[air left at touchdown](docs/air-departure.md) with a leaky hull. The estimate
covers the selected automatic descent only. See the [combined trial](docs/crew-sortie.md).

In the local expedition build, choose Nacre or Vesper in Orbital Paths.
Check **Ore After** or **Ore Short** before plotting. Dock with permission
to [install a cargo crane](docs/orbit-crane.md) for three ore. Send a
two-ore pallet and collect it on a later visit. At home with a full
tank, **Find Ore** selects a stocked bay or Thorn locker when the current
target has no cargo. Compare the cost with Next Target before Plot.
With a leaking hull and a pallet retrieved this visit, choose **Patch
Hull?** at the return burn window. The [staffed service](docs/orbit-crane.md#repair-with-the-retrieved-pallet)
uses two ore to seal the hull and refill cabin air. A normal burn keeps the cargo.
**Keep a separate export
before installing.** Older versions reject saves with a crane.

On Mayday, [compare Finch's patch time with your air](docs/rescue-margin.md)
before calling. A call alone costs nothing. At a free pin or surveyed pad,
[compare contact weather](docs/pin-weather.md) with Delay or T. The ten-minute
steps apply only when you launch from port.

A hull leak spends [cabin air](docs/sortie-air.md) during the descent,
climb, transfer and tether motion. Watch the seconds remaining. **Cabin
Empty / Suit Air** means the crew is on suits. You can still return home.
Shore air restores the reserve. Repair the hull separately before departing.
A completed fuel delivery can leave a [rescue stock record](docs/cabin-stock.md)
in your save after the radio closes. A later descent must preserve both
that record and the cabin reading.

If you resume a [Veil ferry or Lyra crossing](docs/passage-restore.md),
the trip continues immediately. The phone display shows the arrival
year on the ferry. On the Lyra crossing it shows world years and ship
seconds side by side. Flight controls return on arrival.

Before committing to a burn, select **Back** or press **B**. On a
return plan this leaves you at the body you visited. After ignition,
choose **Flight View** to look along your orbit and **Navigation** to
return to the chart. **V** switches views. Both use the same flight
clock. The countdown shows simulated time until burn or arrival.

On a keyboard, use arrows and Enter. After a new radio message, the
first Enter focuses the choices. Esc pauses. Returning from a save
starts at normal speed. The orbital chart uses a single central body.
Player-built orbital stations and full multi-body flight are in development.

## Play by touch

Choose **New Flight**, pick a pilot and tap **Accept delivery** on the left.
Your ship stays docked at Haven with five cells aboard. Tap **Undock** on
the right when ready. The ship stays at rest until you give it thrust
or engage guidance.
Drag the stick or the sky while holding **Thrust** or **Brake** with your
other thumb. Tap **Autopilot** to let the ship fly and dock. Steer to take
over. Rotate to landscape for the eclipse, or use **Wide** in portrait.
Tap **Repeating pulse** to investigate. At Kestrel tap **Transfer cargo**.
The flight journal and Frontier open after the mill restarts.

**More room on a phone.** Tap **View** in flight,
on approach, in the rover, in Base Ops or in Icefall. You can still steer
by dragging the scene. In the rover, drag up or down to drive or reverse.
**Controls** restores the full panel, including reports and the cave map.
Use **Look** in the expanded view to pause and swipe across the scene.
**Resume** returns to the controls. On tall screens the enlarged Base Ops
model also scrolls sideways. In the [latest local build](docs/verification.md#development-build-05645fe9e7124300),
tap **Show grid** or swipe right to see all 64 plots and the western gate.
**Centre** brings the buildings back into view. The grid disappears when
a crop would cut through it.

Choose **Fullscreen** on the title screen, in Settings or Pause, or use
the expand icon during touch flight, landing or rover travel when
supported. Release the stick and steering keys before tapping. Tap again
to exit or press Escape. Camera controls also work in a window.

**Moving a save.** The [original Sites address](https://sunwake.jheusala.chatgpt.site/)
and [sunwake.quest](https://sunwake.quest/) have separate browser storage.
Open the original in the browser you used, choose **Export save** at a berth
or in pause, then **Settings → Import save** at the new address. Export any
existing destination save first if you want to keep it.

**Share game** shares the public link only. The title, pause and settings
screens include the publisher and contact. See [gamepad and flight stick controls](docs/controllers.md) and
[seated WebXR](docs/vr.md) for setup, neutral input and recovery. Hardware
support depends on the device and browser. The headset’s stationary
stereo check and the seated virtual screen are separate modes.

## First flight with a keyboard

Choose **New Flight**, then select **Mara** or **Iris**. Press **Enter** to
accept the contract, then **Enter** to undock.
Press **F** for guided flight and docking. Watch the light across the rings.
At Kestrel press **Enter** to transfer the cells. Stay for the furnace restart.
Press **Enter** to open the flight journal. Take freight home for the
independent courier ending or follow the signal to Echo.

**Freight to Haven** opens the offer while you remain docked at Kestrel.
Choose **Undock to Haven** to take the load. With a keyboard, move down
from **Cancel** and press **Enter**. You are still at the amber lights
of Kestrel, facing its hatch. Haven is 5,600 m behind you. Turn to 180°,
thrust, coast and brake for the blue lights at Haven, or deliberately
choose **Autopilot** (**F**). This scheduled run includes clearance.
Dock at Haven to receive 3 credits.

Routes to Echo, back to Kestrel and onward from Lyra Gate to Meridian
also show the current berth and distance before you leave. You can
cancel without changing your flight. After undocking, steer and use
thrust or select **Autopilot** to begin the trip.

On a phone paired with a keyboard, press **Tab** to focus the first
visible decision. At Kestrel this is **Cancel**. Press **Tab** again
to select **Undock to Haven**, then **Enter** or **Space** to leave.
After a scan the first choice keeps the report private. Check the
white outline before sharing a report with Kestrel.

On the berth and landing radios, the first **Tab** highlights **Back**.
The radio keeps the flight paused while you choose. Read the outlined
button before pressing **Enter** or **Space**, especially after
**No Permit** or **Release Permit**.

At the shipyard, check the outline and price before pressing Enter.
Tab starts on **Escort** in Contracts and on **Cancel** when you offer
a ship for sale. In Ship Design you can press Enter again on the same
part to cycle its options. **Build** is a separate choice.

| Control | Action |
| --- | --- |
| W / S | Thrust / brake |
| A / D, ↑ / ↓, Q / R | Yaw, pitch, roll |
| F, M, C | Toggle autopilot or follow, match velocity, coast |
| K | Open home traffic from the cockpit or map after the first delivery |
| L | Berth radio on a home approach after the first delivery |
| U | Free flight at a home berth after the first delivery |
| Tab | Cycle home targets in flight, open the map on fixed routes or advance menu focus |
| N, T | Toggle the cockpit map, cycle time between 1× and 2× with 4× available on guided station cruises until braking |
| B | Charter at a berth after the first delivery |
| E | Inspect a pulse, expose the camera or tune the tidal sensor |
| J | Open or close your dated ship record |
| Enter | Accept, launch, dock or transfer |
| V | Hold ship time and take a photo |
| H, Esc | Flight guide, pause or back |

Press anywhere on the canopy and drag away from the point of contact.
Small movements give fine steering. Release to damp the turn. You can also
use the on-screen controls. Landscape works best.
Manual docking needs range ≤12 m and relative speed ≤2 m/s. Level the ship
within 10° and align to 0° outbound or 180° inbound. Use **F** to recover
a bad approach. The pause menu offers a rescue tug if you run out of fuel.
The tug returns you to the start of the leg and recalls an active survey.
Avoid passing ships and station structures. Each route uses a local co-orbiting frame.

## Approaching Meridian

![A blue-white star and the comet above Meridian in Lyra](docs/meridian.png)

The shadow crosses the Haven–Kestrel route. Echo sees the same sun from
another direction. At Lyra Gate, look left of Meridian for the comet.
Its blue ion tail points away from the star. The dust bends back toward
the rings. As you approach, watch the comet shift against the distant sun.
On a phone, use **Wide** or turn to landscape.

## Photo mode

![A player's photo from Lume](docs/lume-photo.png)

Press **V** at a berth or in flight, or choose **Photo Mode** from pause.
Drag to frame the shot, use the arrows for small changes and **Q/R** to
roll. **Enter** or **Save PNG** downloads the view without instruments.
**Esc** returns to the previous screen. The ship, cargo and mission clocks
stay put. Default photos are 1280 × 472. The classic display saves 640 × 236.

## The Silent Orbit

![Choose a pilot](docs/pilots.png)

Mara reads radio frequency. Iris sees the phase difference between waves
and a speed pattern in the canopy. Both can finish all three endings.
Use **←** and **→** or drag the orange dial to tune a receiver. Lock with
**Enter**. Evidence, repairs and permission to send a report are separate.

You can configure the recovered [Lark controller](src/controller.watt) to
expose a satellite camera in one of two bands or trigger it yourself with
**E**. The mission clock for the camera is 90 seconds. A missed window
leaves the pilot free to retry or take another job. The research crew can
fit a standard sensor for four credits or build a lab with a wider lock
for eight. Keep two for a round trip to Lyra.

![Crossing to Lyra](docs/passage.png)

The crossing takes seven ship seconds and twelve years at home. Try taking
a measurement while flying past the distant ocean. The shore array offers
another chance. Return to Kestrel to see what happened while you were away.
The independent freight route stays open after the story.

**Observatory** lets you drag the moon through totality or use the arrows.
Settings include a plain delivery without the signal, volume and ambient motion.
Volume and Ambient Motion choices stay in the current browser across offline
reopens. They are separate from career saves and are not shared across addresses
or devices. If storage is unavailable, the choices apply to the current session.
Progress saves in this browser. Export from Pause before clearing storage or
switching devices. If **Local save failed** appears, keep the tab open and
choose **Pause → Export Save**. The download contains the current flight.
The browser can still hold an older flight. The warning clears when a local
write succeeds. If the warning appears at the main menu, choose **Continue**
before opening Pause to export. A valid import replaces the active flight.
Stay in Settings or Pause until the file opens. Leaving the menu or
opening another file picker cancels the previous read.

Play in one tab at a time. Two tabs at the same address share one local
save. An idle title can pick up a newer flight before **Continue**.
If you see **Save changed** in a running or paused game, export your flight
before reloading. The other tab's checkpoint stays in the browser. Use
**Continue** after reloading to pick up that checkpoint.

On localhost or HTTPS, allow a full first load for offline caching.
A host or embedded browser
may restrict workers, storage, downloads or offline access. Look for **Offline
ready** on the title screen. Original v2 saves continue as Mara. Exported v3
saves include your pilot, steering, observations, passage and satellite state.

## Build and play locally

Use Node 22+ and the native WATT CLI. The public campaign was reproduced with
WATT 0.1.0 at revision
`4fc5124a4a65cf61aa442a327a5b776710314864a0a9c3a0ed641eb210ae98bc`.
This checkout uses WATT revision
`c710564fdb2ca4af1f598f79a3cc5d83f8eaa2e1132dafed2114f3ee3c9c9753`
for the [Coast save assertion](docs/coast-integration.md#coast-save-assertion).
Set `WATT` to the verified native executable before running the build or tests.
Use `SOURCE_WATT` for the batch source checker. Without an explicit selection
the scripts may pick up a different binary from the adjacent checkout or PATH.
The local pin does not change the compiler repository or the public game.

```sh
npm test
npm start
```

Open [the local game](http://127.0.0.1:4173/). No npm dependencies are needed
for the build or default tests. For static hosting, serve the contents of
`dist/` after `npm run build` for a new site. For an update, save the
previous public package outside `dist/` first. Run `npm test`, then
`npm run release -- /path/to/previous/dist` **last**. Deploy the resulting
`dist/` together. This keeps one previous page's dependencies available
during the switch. A plain build produces just the current set. The
worker checks each static file and the page's build marker before
installing an offline copy. If a deployment was incomplete, reload online
after the release settles and close older game tabs to finish activation.
Keep the packaged directory intact when running `node tests/public.mjs`.
It checks every file, including dependencies of the previous release,
before testing a fresh Chrome profile. Repeat with
`GAME_URL=https://sunwake.jheusala.chatgpt.site/` for the original address.

Six runtime filenames contain the first 16 hex digits of their own
SHA-256 digest. The linker produces `build/game.wasm` for local tests.
The packager names it before rewriting the imports in the host module.
The home page, service worker, license, sitemap and social preview URLs
stay stable.

When WATT reports a byte in a compact build unit, the build prints the
compiler message and looks up the original token. `Original WATT` gives the
file, one-based line and Unicode character column, and a zero-based UTF-8
byte range with an exclusive end. The lookup replays compaction on error.
If the location is ambiguous or generated, only the compiler location is
shown. Run `node tests/compact.mjs` to check a valid and a mistyped window
calculation, including the original and generated byte offsets.

### Local WATT cache

With a native executable path in `WATT`, a worktree keeps compiled game and
ledger units, emitted suites and silent strict lint successes in
`.cache/sunwake/`. The build always assembles the current sources, links the
units and packages the game. Both unit and linked tests execute on every
`--test` run, even on a warm cache. Replaying a previous PASS transcript
was faster but gave no new execution evidence. The summary on stderr counts
hits and fresh commands for these steps only.

On the verified c710564 executable, the ordinary unit check can run
`watt test build/suite-5.wasm --target build/game-5.wasm` instead of compiling
`build/game-5.watt` a third time. Each newly emitted suite needs a WATT report
matching both Wasm digests and the ordered test exports. Reuse requires the
same source and imports, compiler, settings and target bytes. Coverage
minimums, traps, generated cases, contracts and other executables keep the
source runner. A failing pair reruns the source for diagnostics and still
fails if the results disagree. Each suite also runs against the linked game.

The standalone tests using `tests/orbital-module.mjs` also reuse silent
strict style checks and compiled Wasm. They run `watt test --coverage` and
the JS checks every time. For example, run `node tests/ephemeris.mjs` twice.
The second run reports two hits and still checks all 45 coverage lines.
Transfer reads its ephemeris dependency from `src/`. An external Wasm input
skips local compilation as before. Fixture generation, browser checks and
`lint:source` run independently of this cache.

Keys include the executable bytes, build tools, compact source, copied library
set, command arguments, WATT settings and platform. Unknown source imports,
instrumented builds, PATH-only commands and script wrappers bypass the cache.
Use a trusted local cache per worktree.

For a fresh QA run use `SUNWAKE_CACHE=0 npm test` or
`node scripts/build.mjs --test --no-cache` for the WATT stage alone.
By default both bypass the unit cache and retain the original source test
for each compact unit. The unit runner disables the native test result
cache too. See [gate timing](docs/gate-timing.md) for per-child measurements,
the optional same-run pairing check and the native coverage worker controls.
For the orbital modules, `SUNWAKE_CACHE=0 node tests/orbital-suite.mjs` checks
all eight sources with one strict WATT style lint command. Each module runs
coverage, builds its own Wasm and executes its JS checks in order. The
batch must return a clean report for every file. An external Wasm override
keeps the individual paths. Run `node tests/ephemeris.mjs` for one module.

Run `node tests/unit-cache.mjs` to trace real commands and check restored
artifacts, changed imports, incorrect expectations, suite substitution and
source diagnostics on small programs. An optional second native WATT
executable as the first argument also tests compiler replacement at one path.

## Verification

The [calendar check](tests/calendar-order.mjs) follows the landing fixtures.
It compares each completed charter year in a jump with ordinary annual
waits, including cold recovery, and checks the cap at year 999. Node's
local inspector observes the linked year store without a debug export.
If the compiler changes that instruction, review the probe before relying
on the result. Comparing only the final balance missed a reversed payment.

After the native checks, serve the local package with `node scripts/serve.mjs`.
See the [local v54 candidate](docs/verification.md#local-v54-candidate)
for the frozen inputs and limits and the
[surface, flight and input checks](docs/freeze-results.md#surface-flight-and-input-checks-on-31-december)
for the five fixes and their controls.
With the browser setup below, run `node tests/score-fault-browser.mjs` and
`node tests/title-crop-browser.mjs`. The first uses `build/mayday-clear.sav`
and checks flight, radio and a fresh block after an audio failure. The
second checks both new and saved careers offline at 320 × 568 and
390 × 844 in both orientations. Set `TITLE_EVIDENCE` to an existing empty
directory to retain all eight screenshots.

Run `node tests/clearance-browser.mjs` with that same server and the
landing fixtures. It uses a fresh offline pilot at a basalt ridge, compares
the phone instruments to the active flight at four sizes, reloads and
checks the step where the gear clears the rock. Set `RIDGE_EVIDENCE` to
an empty directory to retain the five screenshots and reading positions.

`npm test` includes 30 WATT coverage minimums and checks that adding an
unexecuted statement fails each one. Run `npm run coverage:full` to check
the wider campaign for new gaps. The [coverage ledger](docs/verification.md#critical-rules-and-measurement-boundaries)
describes the ledger-only tests that now exercise all four former exceptions.

Check the original modules with `npm run lint:source`. Set `SOURCE_WATT`
(default `../watt/target/debug/watt`) to a native CLI supporting
`lint --batch --style --source-only --strict --json --` (tested at
`0b7de6f`). A two-file probe checks compatibility before the source batch.
Each module must return a complete report, including clean modules.
Keep `WATT` pinned for game builds and release tests.
The [baseline](scripts/source-lint.txt) permits
only existing function and rule pairs. After resolving findings run
`npm run lint:source -- --prune` and review the deletions.
Clean batch reports omit the filename. Before removing the last exception
for an existing module, `--prune` checks that file individually. The list
is replaced only after the new file has been written and flushed.
`npm run test:source` checks the gate against the actual style checker.

### Disposable test files

The compiler probes, coverage mutations, cache and lint fixtures, synthetic
Gate D transcripts, rejected sound inputs and Firefox replay profiles use
[private run directories](scripts/test-scratch.mjs). Each run closes its
own directory on completion, failure or a handled interruption. WATT probes
stay inside the workspace under `build/`. Other fixtures use the system
temporary directory. Both use a private Sunwake subdirectory per user.
Keep release files, reports, screenshots, shared fixtures, the unit cache
and explicit operator output outside these disposable directories.

On Linux with `flock`, the next run in the same root can recover a killed
run only after acquiring its lock and verifying the owner marker and
directory identities. Compiler children inherit the lease. Without the
lock tool, cleanup is local to the creating process. After a hard kill
those directories require manual review. Unmarked files and older build
directories are never candidates for automatic removal.

Run `npm run test:cleanup` to exercise normal exits, errors, signals, an
active sibling and inherited child lock, orphan recovery, directory
substitution and the fallback without a lock tool. The test reports if
orphan recovery could not be exercised.

Run `node tests/startup-browser.mjs` on the local server. On a normal
and delayed first frame, check that the title can take input when the
loading notice disappears. Check the first key on HD and Classic and
the first touch in both orientations after an offline restart.

Run `node tests/initial-berth.mjs` for both pilots at Haven. On the local
server, run `node tests/initial-berth-browser.mjs` for mouse and touch
repeats and `node tests/cargo-repeat-browser.mjs` for the edges of
Accept and Undock, transfer, cold resume and the furnace restart.
Use `--gap` to isolate the 568 × 320 Chrome tap adjustment.
Run `node tests/first-contract-browser.mjs` for Guide and controls.

Run `node tests/pilot-continuity.mjs` for both pilots and a complete
manual return. `node tests/freight-parallax.mjs` compares the same belt
fragment and planet at a fixed tick. On the local server, run
`node tests/freight-browser.mjs` for repeated touches across the offer
and departure, then a deliberate autopilot command.
Generate actual story berths with `node tests/corridor-preview.mjs --fixtures`
and exercise the five other departures with
`node tests/freight-browser.mjs --routes`. Repeat both browser checks with
`--hold` to move focus to Cancel before releasing a held Undock button.

Run `node tests/charter-exit-browser.mjs` after the landing fixtures.
Run `node tests/charter-focus-browser.mjs` against the same server to
compare the focused phone button, WATT cursor and saved decision. This
walks the ordinary Charter lists, including their pinned returns. Use
`node tests/globes-browser.mjs` for the separate globe controls.
With `FIELD_ROVER_CONTROL` set to the last public Wasm that supports
the old grid, run `node tests/invalid-title-browser.mjs`. Check the
unreadable-save warning, blocked backup and offline restart.

Generate the save warning controls with `node tests/haven-wings.mjs --fixtures`,
`node tests/landing.mjs --fixtures` and `node tests/orbit-crane.mjs --fixtures`.
Run `node tests/save-warning-browser.mjs` against the local server. It denies
flight writes in isolated offline profiles, checks the previous slot and
exported bytes, then restores writes and reloads the updated flight.
Use the same fixtures with `node tests/tab-recovery-browser.mjs` to test two
offline tabs at the same address. Check the idle title, an active site and
Pause before and after the other tab saves a sample or a crane order.
Repeat with `--missed` to withhold storage and focus notifications.
After generating the landing, shipyard and fitter fixtures, run
`node tests/import-order-browser.mjs`. It delays one real file read
and also checks ordinary menu returns with no import pending.
Verify that returning to the same menu, continuing the flight, choosing
another file or saving in a second tab cannot revive a stale import.
Check the in-memory flight, the export and a cold offline reload.
When another tab saves during Guide or Settings, check Continue and
the warning immediately on return, before any new key or tap.
Run `node tests/flight-tabs-browser.mjs` to pause one approach while another
tab delivers the same freight. Check the paid receipt after a cold start
and replay the exported approach separately. For a short landscape phone,
run `node tests/mayday.mjs --fixtures` followed by
`node tests/save-helm-browser.mjs`. Tap the upper edges of Roll and Thrust
with a live signal. Compare an ordinary save with a refused write.

Run `node tests/pulse-repeat-browser.mjs` to exercise the signal controls
on a guided first delivery. Repeat a press where the choice just vanished,
check the flight against a single decision and resume the save through
docking. A fresh press on the flight controls must still take over.

Run `node tests/choice-focus-browser.mjs` to check a keyboard on the
touch deck. Compare the journal and the active button, then check the
saved survey decision after a rotation and a cold start.
Use `--journal` for the Kestrel list and the Lark trigger sheet alone.
At Kestrel, Tab once to preview Echo or three times to return to the
berth. Shift+Tab from the unfocused list highlights Free Flight.
Press Enter or Space separately to confirm the visible choice.

Run `node tests/menu-focus-browser.mjs` and `node tests/restart-browser.mjs`
for the title, pause, guide, settings, rescue and pilot controls.
Check that Tab highlights the button that Enter will use. Confirm a
rescue only when you want to return to the departure point. To keep
your current career before starting a new one, choose **Export Save**.

For Site Works, generate the unfinished camp with
`node tests/camp.mjs --fixtures`, then run
`node tests/refund-focus-browser.mjs`. Compare Keep Building, a full
refund and removal of the last unpaid plot.

For the district clock and Return Log use the berth from
`node tests/landing.mjs --fixtures`. Run `node tests/calendar-input-browser.mjs`
and `node tests/harbor-input-browser.mjs`. Compare cancelling a wait with
confirming it. Pinning a skyline is free. Check the balance after each
separate payment and again after an offline restart.

Run `node tests/course.mjs --fixtures` and `node tests/landing.mjs --fixtures`
before `node tests/course-browser.mjs` to check keyboard and touch diversion,
fuel refusal and offline return on the local server. Add `--timing` to
sample browser callback intervals on departure, after targeting Haven
and while waiting at the docking tunnel.

Generate the extra approach saves with `node tests/lock.mjs --fixtures`,
`node tests/collision.mjs --fixtures` and `node tests/movinghit.mjs --fixtures`.
Run `node tests/contact-browser.mjs`, `node tests/contact-desktop.mjs` and
`node tests/collision-browser.mjs` against the local server. The desktop
flight uses real elapsed time and can take several minutes.

After `npm test`, run `node tests/timeline-browser.mjs`, `node tests/brief-browser.mjs`
and `node tests/system-browser.mjs` against the local server. Check the original
download, rejected write, launch warning, interrupted controls and moving
approach. [Tracked flight evidence](docs/system-flight.md#tracked-career-in-the-local-game)
includes the dated and undated controls.

After `npm test`, run `node tests/rate-release-browser.mjs` offline against the
local server. Hold Time across a permit, braking and ignition, and three orbit controls
across suit isolation. Release must leave the following tick at 1×. A new
press must move to the next rate exactly once. Start at both 1× and an accelerated rate.

Run `node tests/alarm-frame-browser.mjs` to check the first phone frame
after a rebound. It uses two old Kestrel approaches, a 17 or 32 ms interval
and an ordinary offline reload of each impact checkpoint. See the
[local results and scope](docs/verification.md#phone-contact-follow-up).

The [orbital prediction library](src/ephemeris.watt) runs separately
with `node tests/ephemeris.mjs`. It checks positions, velocities and
shadows across three circular orbits. Run `node tests/transfer.mjs` to
compare two launch windows per orbit. Run `node tests/orbits.mjs` for
twelve game flights. After `node tests/landing.mjs --fixtures`, run
`node tests/orbits-browser.mjs` against the local server. The separate
`node tests/gravity.mjs` experiment measures six moving-moon passes. The [Mayday radio
library](src/radiopath.watt) tests direct links, blocked paths and a
moving relay with `node tests/radiopath.mjs`. Run `node tests/mayday.mjs --fixtures`
and `node tests/mayday-browser.mjs` to test the playable service.
With the same Mayday fixtures and the local package, run
`node tests/audio-fault-browser.mjs` for rejected Web Audio starts and
stops. Keep the compact build units and set `WATT` to the pinned compiler.
Run `node tests/receiver-fault.mjs --fixtures` to produce the two response
checkpoints and `node tests/receiver-report-browser.mjs` to compare a lost
response, a muted cockpit and a hidden display. The [receiver check](docs/freeze-results.md#mayday-reception-and-playback)
uses a temporary test unit and leaves the playable package unchanged.

For emergency air, run `node tests/course.mjs --fixtures` and
`node tests/life.mjs --fixtures` first. Then use
`node tests/life-browser.mjs` and `node tests/mayday-browser.mjs --repair`
to exercise the phone HUD, blower restart under held controls, offline
workshop rendezvous and return of thrust. For a touch-only round trip
from a clean profile, run `node tests/crew-flight-browser.mjs`. It starts
offline, delivers the first cargo, signs Nia and Tavi at Kestrel and
requests a berth after resuming the return flight.
`node tests/impact.mjs` checks station and moving-ship contacts separately.

The isolated [home traffic rules](src/traffic.watt) exercise addressed
berth requests, expiration and manual override with `node tests/traffic.mjs`.
Run `node tests/berth.mjs` to check the same rules in the cockpit, then
`node tests/braking.mjs` for repeated approaches at low power.

Run `node tests/jurisdiction.mjs` for the landing rules, then
`node tests/tower.mjs` and `node tests/tower-save.mjs` for the radio,
diversions, cold starts and rejection of forged clearance records.
`node tests/freeflight.mjs` also flies six manual approaches on the far
hemisphere and checks the real runway lights on both local finals.

For the external study procedures and local scoring, see [Study protocols](docs/studies.md).
With stock Firefox installed, use `node tests/replay.mjs --browser --firefox`
to compare the original trace in Node, Chrome and Firefox. Set `FIREFOX_PATH`
if needed. The test uses a temporary Firefox profile and a loopback server.

For the independent delivery replay, install `wasmtime==51.0.0` in a disposable
Python 3 environment and put its `python3` on PATH. With Playwright and
Chromium available, run `node tests/replay.mjs --browser --wasmtime` from
the directory containing `build/game.wasm`. The driver checks the same
binary digest, restores into a new instance and validates the complete
report against the fixture before comparing runtimes. Omitting `--browser`
checks only Node and Wasmtime. The game has no Python dependency.

Run the optional browser checks from a second shell while the server is running.
Set `CHROME_PATH` to an installed executable or install Chromium with Playwright.
Run the two expedition commands in order. The first exports the ship at Echo
to `build/echo.sav`. The second imports it in a fresh browser. The public test
requires internet access and compares the deployed Wasm with your local build.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/replay.mjs --browser
node tests/campaign.mjs --browser
node tests/browser.mjs
node tests/standard-pad-browser.mjs
node tests/headset-browser.mjs
node tests/helm-browser.mjs
node tests/helm-browser.mjs --pole
node tests/lock.mjs --fixtures
node tests/helm-browser.mjs --piper
node tests/compass-browser.mjs
node tests/manual.mjs
node tests/expedition.mjs --outbound
node tests/expedition.mjs --resume
node tests/upgrade.mjs
node tests/update.mjs
# Optional release checks. Use the same previous directory as npm run release.
# PRIOR_DIST=/path/to/previous/dist node tests/update.mjs
# node tests/rollout.mjs /path/to/previous/dist
# For pre-v26 game.wasm, host.js and index.html, use LEGACY_DIST instead.
# LEGACY_DIST=/path/to/v24 node tests/update.mjs
node tests/timing.mjs
node tests/mobile.mjs
node tests/sharing.mjs
node tests/landing.mjs --fixtures
node tests/return-fuel.mjs --fixtures
node tests/return-fuel-browser.mjs
node tests/weather.mjs --fixtures
node tests/weather-browser.mjs
node tests/weather-browser.mjs --fly
node tests/landing-edge.mjs
node tests/base.mjs --fixtures
node tests/weather-browser.mjs --bases
node tests/weather-profile.mjs --bench
node tests/freeflight.mjs --fixtures
node tests/landing-browser.mjs
node tests/tower.mjs --fixtures
node tests/tower-browser.mjs
node tests/radio-choice-browser.mjs
node tests/defence.mjs --fixtures
node tests/tower-browser.mjs --defence
node tests/beacons.mjs --browser
node tests/freeflight-browser.mjs
node tests/base-browser.mjs
node tests/underground.mjs --fixtures
node tests/traces.mjs
node tests/underground-browser.mjs
node tests/icewalk.mjs --fixtures
node tests/icewalk-browser.mjs --round-trip
node tests/view-browser.mjs
node tests/view-browser.mjs --repeat-escape
node tests/view-browser.mjs --timing
node tests/shipyard.mjs --fixtures
node tests/shipyard-keys.mjs
node tests/shipyard-browser.mjs --offers
node tests/intercept.mjs --fixtures
node tests/dispatch-browser.mjs --mobile
node tests/dispatch-browser.mjs --desktop
node tests/dispatch-browser.mjs --evade
node tests/customs.mjs --fixtures
node tests/customs-browser.mjs
node tests/register.mjs --fixtures
node tests/fitters.mjs --fixtures
node tests/fitter-browser.mjs
node tests/register-browser.mjs --mouse --edges
node tests/register-keys.mjs
node tests/yard-focus-browser.mjs
node tests/yard-focus-browser.mjs --opening
node tests/yard-focus-browser.mjs --research
node tests/yard-focus-browser.mjs --lumen
node tests/yard-focus-browser.mjs --grant
node tests/offer-input.mjs
node tests/offer-browser.mjs
node tests/offer-browser.mjs --controls
node tests/offer-browser.mjs --burst
node tests/offer-browser.mjs --follow-ups
node tests/offer-browser.mjs --follow-ups --controls
node tests/offer-browser.mjs --teams
node tests/offer-browser.mjs --teams --controls
node tests/inspection.mjs
node tests/regions.mjs --capture --bench
node tests/trail-browser.mjs
node tests/public.mjs
GAME_URL=https://sunwake.quest/ node tests/sharing.mjs
GAME_URL=https://sunwake.quest/ node tests/mobile.mjs
```

To refresh the two social cards, run `node scripts/share-cards.mjs` with
the local server running. Check both images in `web/`, then rebuild. These
are screenshots of the game's still camera at totality with the title.
Keep them out of the offline preload to minimize mobile downloads.

To repeat the build inside WATTLE, run the following from the project root
after `npm test`. Use a fresh disk name per worker.

```sh
: "${WATT:?Set WATT to the verified executable}"
disk="$PWD/build/flight-disk"
: "${WATT_FROZEN:?Set WATT_FROZEN to the verified toolset root}"
"$WATT" disk create --dir "$disk" "$WATT_FROZEN/compiler.wasm" "$WATT_FROZEN"/toolset/*.wasm
"$WATT" disk put "$disk" flight.watt src/flight.watt
"$WATT" disk put "$disk" controller.watt src/controller.watt
"$WATT" disk put "$disk" samples.watt src/samples.watt
"$WATT" disk put "$disk" ephemeris.watt src/ephemeris.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build ephemeris.watt ephemeris.wasm
EPHEMERIS_WASM="$disk/files/ephemeris.wasm" node tests/ephemeris.mjs
"$WATT" disk put "$disk" transfer.watt src/transfer.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build transfer.watt transfer.wasm
TRANSFER_WASM="$disk/files/transfer.wasm" node tests/transfer.mjs
"$WATT" disk put "$disk" traffic.watt src/traffic.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build traffic.watt traffic.wasm
TRAFFIC_WASM="$disk/files/traffic.wasm" node tests/traffic.mjs
"$WATT" disk put "$disk" jurisdiction.watt src/jurisdiction.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build jurisdiction.watt jurisdiction.wasm
"$WATT" disk put "$disk" radiopath.watt src/radiopath.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build radiopath.watt radiopath.wasm
RADIOPATH_WASM="$disk/files/radiopath.wasm" node tests/radiopath.mjs
"$WATT" disk put "$disk" impact.watt src/impact.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build impact.watt impact.wasm
IMPACT_WASM="$disk/files/impact.wasm" node tests/impact.mjs
"$WATT" disk put "$disk" salvo.watt src/salvo.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm test salvo.watt --coverage
"$WATT" disk put "$disk" lifesupport.watt src/lifesupport.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm test lifesupport.watt --coverage
"$WATT" disk put "$disk" weather.watt src/weather.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build weather.watt weather.wasm
WEATHER_WASM="$disk/files/weather.wasm" node tests/climate.mjs
"$WATT" disk put "$disk" flyby.watt src/flyby.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build flyby.watt flyby.wasm
FLYBY_WASM="$disk/files/flyby.wasm" node tests/flyby.mjs
"$WATT" disk put "$disk" siteframe.watt src/siteframe.watt
"$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build siteframe.watt siteframe.wasm
node tests/landing.mjs --fixtures
node tests/waypoint.mjs --fixtures
node tests/camp.mjs --fixtures
SITEFRAME_WASM="$disk/files/siteframe.wasm" node tests/siteframe.mjs --landings
set --
for unit in $(node -p "Object.keys(require('./build/game.link.json')).join(' ')"); do
  part=${unit%.wasm}
  set -- "$@" "$disk/files/$unit"
  "$WATT" disk put "$disk" "$part.watt" "build/$part.watt"
  "$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm build "$part.watt" "$part.wasm"
  "$WATT" run --shell --disk "$disk" watt.wasm -- --compiler compiler.wasm test "$part.watt"
done
node scripts/link.mjs build/guest.wasm build/game.link.json "$@"
cmp build/game.wasm build/guest.wasm
node tests/coverage-thresholds.mjs --wattle "$disk"
JURISDICTION_WASM="$disk/files/jurisdiction.wasm" GAME_WASM=build/guest.wasm node tests/jurisdiction.mjs
GAME_WASM=build/guest.wasm node tests/life.mjs
GAME_WASM=build/guest.wasm node tests/berth.mjs
GAME_WASM=build/guest.wasm node tests/tower.mjs
GAME_WASM=build/guest.wasm node tests/tower-save.mjs
GAME_WASM=build/guest.wasm node tests/freeflight.mjs
GAME_WASM=build/guest.wasm node tests/braking.mjs
GAME_WASM=build/guest.wasm node tests/course.mjs
GAME_WASM=build/guest.wasm node tests/lock.mjs
GAME_WASM=build/guest.wasm node tests/follow.mjs
GAME_WASM=build/guest.wasm node tests/movinghit.mjs
GAME_WASM=build/guest.wasm node tests/orbits.mjs
GAME_WASM=build/guest.wasm node tests/underground.mjs
GAME_WASM=build/guest.wasm node tests/traces.mjs
GAME_WASM=build/guest.wasm node tests/icewalk.mjs
STRATA_WASM=build/guest.wasm node tests/strata.mjs
```

The build splits the generated WATT into six units with matching signatures
and memory layout. Each has the dependencies needed by its embedded tests.
Keep the matching `build/game.link.json` generated by the host. It records
which unit defines each function, including any intentional traps.
`scripts/link.mjs` combines the compiled bodies, rejects missing or conflicting
definitions, and validates the final module. Use the linked file for play.
The native test run also emits the embedded test suites and replays them
against the linked game using WATT's `--target`.

## Inside the game

This public demo explores AI-assisted game development in WATT. The opening
illustration and portrait atlas were made with generative AI. The
[artwork record](docs/artwork.md) identifies the shipped images and how
the sharing cards were captured. During flight, Wasm computes the
three-dimensional view, instruments, eclipse and score from game state.
There is no runtime AI or external asset service.

- [Dynamics](src/flight.watt) and [simulation](src/sim.watt) implement the
  fixed 60 Hz trajectory, resources, docking, settlement and save format.
- [Camera](src/camera.watt), [planet](src/planet.watt), [galaxy](src/galaxy.watt),
  [solar transit](src/sky.watt), [local stars and comet](src/starlight.watt)
  and [meshes](src/models.watt) share a perspective. A pure
  [sampling module](src/samples.watt) supplies the same lattice noise
  to the galaxy, atmosphere, ground and ice.
- [Excavation](src/strata.watt), [charts](src/echo.watt) and the
  [cutaway](src/cavern.watt) share the same two-level site records with the
  [underground editor](src/underground.watt).
- [Game](src/game.watt), [cockpit](src/cockpit.watt), [instruments](src/instruments.watt),
  [pixels](src/pixels.watt) and [music](src/music.watt) run in that same module.
- The [host](web/host.js) connects canvas, input, storage, audio and timing.
  The [worker](web/sw.js) caches a complete release.
- [Voyage](src/voyage.watt), [journal](src/journal.watt), [receiver](src/receiver.watt)
  and [records](src/records.watt) connect the campaign to the flight simulation.
  The [jump](src/jump.watt) is a real-time procedural effect.
- See [the changelog](CHANGELOG.md) for verified work, [the roadmap](PLAN.md) for started work,
  [the backlog](BACKLOG.md) for unstarted requirements,
  [the 200-round index](docs/round-map.md) for decisions and task IDs,
  [the original checks](docs/round-checks.md) for rounds 001–100 and [AGENTS.md](AGENTS.md)
  for design sources, playtest goals, engineering
  lessons and WATT development feedback.

## The Kestrel Charter

After your first delivery, press **B** at Kestrel or Haven to open Frontier.
The original adventure remains available with Enter. The charter reserves
enough of your first payment for the story laboratory and passage.

![Surveying a coastal deposit](docs/sites.png)

- **Survey sites** to claim a seam, recover ore and earn credits.
- **Research** an echo compass. Hire a team, choose a prediction and fly
  freight along the two buoys. A confirmed model needs eight reserved plates
  and time in flight to build. Fit the instrument at your next berth.
- **Trade** water with Auriga. The first window opens in local year two.
  A radio notice, delivery and payment happen at different times.
- **District** advances local time with confirmation. Fund a replacement
  supply before year 40 to keep the trams running past year 50.

Take freight back to Haven, then return to Kestrel to check the mill report.
Keep a save before major choices. Opening the charter upgrades your flight
to v4. Before that, the game still writes v3. To use the original bitmap
display append `?display=classic` to the URL.

Run `node tests/charter.mjs --fixture` before `node tests/frontier-browser.mjs`.
This generates a pre-charter save and imports it through Chrome while offline.

## Choose your weather

In the development build, open **Frontier → Survey sites → Lander**
after your first delivery. Select **Preview Cape**, then tap **Depart Now**
twice or press **T** twice. This previews a departure 20 minutes later.
Look for **At pad** and compare the arrival weather with **Preview Coast**.
Try another window if you want to avoid the front. Back cancels the wait.
Choosing a launch commits the delay to the local weather clock.

The forecast uses a guided approach. A hand-flown route can arrive earlier
or later. On the way down, the readout follows the ground below you. A gust
can change the heat and propellant you need. Lightning below 1,200 m
returns time to 1×. Switch sites or abort if conditions deteriorate.
In the rover you see local conditions even if you leave the ship behind.
To suppress flashes, switch **Ambient Motion** off in Settings.

![A storm over Cape from the rover](docs/cape-storm.png)

## Wisp polar flight

Take the ferry to Wisp and dock. Open the orbital
log and select **Land South Ice** or **Land North Ice**. To fly elsewhere,
choose **Free Pin**, rotate the globe, mark a point and select **Auto
Land** or **Manual**. After landing by either route, choose **Drive Rover**, stay within 40 m, then use **Guide** and **Board**. No Wisp landing needs a permit. Take over with **Manual** or the flight controls. Use
**Lift Off** and **End Sortie** to return to the log, then take the
ferry home. [Wisp flight checks](docs/wisp.md) cover the landing,
rescue and older saves. Keep a preflight export for older readers.

## Free pin

In the [local preview](docs/verification.md#home-surface-preview-ec23cfefc8d545fa),
open **Frontier → Survey sites → Lander → Free pin**. After a flight back
to orbit, open **Survey sites** from the lander to plan another descent
with the remaining fuel. Drag to turn the globe and tap to mark the ground.
On a keyboard, use the arrows to turn, **M** to mark the centre, then
**Tab** and **Enter** to choose an action. **Beacons** or **Esc** returns
to the named sites.

![Free pin on the far hemisphere with wait, weather and clearance in the mobile chart](docs/free-pin.png)

The green pin stays on the surface as the globe turns. The amber mark
shows where guidance begins. Check the wait, descent time, weather and
delta-v cost. **Auto Lift** checks fuel for an
immediate guided departure from the predicted touchdown on either world.
**Lift Peak** estimates the maximum heat during that departure in the game's
existing heat units, not the current cockpit reading. **Peak High** marks
1800 or more; **Peak >2000** marks a forecast above the existing thrust
threshold. An incomplete return reports **Peak Unknown**. It rechecks the
actual position and weather while parked. A delay, manual input or diversion
can change the outcome. The estimate never blocks
manual flight. **Auto land** and **Manual** request clearance from the
listed authority. **Silent** leaves the call to you. Water or a failed
trial rules out automatic descent. **Border / Move the pin** means the
predicted touchdown falls under a different authority. Move the pin
and recheck the route, or fly manually. A landing without the local
permit can draw fire. The actual touchdown point determines any fine.

The compass holds its approach direction across either pole, then turns
gradually back to geographic east. It also works after a mid-flight reload.

Use **Time** or **T** to cycle through 1×, 2×, 4×, 32× and 128× in
a stable, unpowered lunar orbit. The next press returns to 1×. A guided
descent offers up to 4×. Taking control cancels a planned burn. A tower
reply or loss of cabin air returns the clock to 1× immediately. You can
choose to speed up again on a stable coast. Damage, air use and the suit
lock persist. Time advances in the same 1/60 s steps at every rate.

To revisit a remote landing, park and choose **Log site A**. The log
keeps the spot where you touched down, even if you steered away from
the pin. Lift off, open **Survey sites → Free pin** and choose **Survey A**.
The chart shows **Survey A** until you move the pin. Check the new
approach and request clearance when you fly. After touchdown, **Pin m**
shows the distance to your intended target, even after a manual diversion.

![Survey B selected on the free pin chart](docs/survey-return.png)

You can keep two locations per career. **Log site B** appears when you
park more than 16 m from A. Both entries are permanent. If the two 16 m circles
overlap, the closer site wins. An exact tie goes to A. **At site A**
or **At site B** confirms a return. **Log full** keeps both records intact.

In the local development build, open **Site Works** after logging a
remote landing. Bring at least two ore. Select **Pad** at **D4**, the
recorded touchdown, then **Add to plan → Build draft**. Stay in the editor
or at the site for two seconds of play. A prepaid pad still shows as
**Survey A** or **Survey B** until construction finishes.

On return, **Built 1 of 2** means one of the two paid parts is ready.
During descent the name identifies your target. Once **Landed** appears,
check the actual site before opening **Site Works**. If you land at a
neighbouring pad, **Pin M** still measures distance to your original pin.

Lift off with enough fuel for the return. In orbit, select **Survey sites →
Free pin → Pad A** or **Pad B**. Check the approach before starting the
flight. Your own pad still needs local clearance. The two outposts keep
separate layouts and share your ore. Each recorded landing reserves the
central plot. **Nearby site reserved** means the proposed room or corridor
would overlap the other landing or its construction plan. Undo the
conflicting piece and choose another plot. **Site blocked** keeps the
second survey slot free when an existing plan occupies the landing.
New surveys take their slopes and outcrops from the planet. A rock
near the edge of two surveys can occupy different squares in each
editor. Both views keep the landing gear clearance around either pad free
of rocks. A reserved plot stays unavailable for construction even if
the rock is gone. Older workshops keep their original terrain. The landing computer
checks completed rooms and new survey outcrops on approach. A collision
calls the rescue tug. The impact warning identifies the obstacle. After
a reload, the rescue notice confirms the tug is available. The saved
flight does not record the obstacle. Opening a remote workshop starts a v9 save. Keep an
export for older builds before you open it.

![Pad B after an offline restart at the surveyed location](docs/survey-pad.png)

Free pins are available on the home planet. For cross-country trips or **Base Ops**,
use the **Coast** or **Cape** beacon. On a completed remote pad, land
within 20 cm of its centre and choose **Drive Rover** for a
[deck inspection](docs/pad-rover.md). Stop at its edge and choose
[Explore](docs/survey-drive.md) to drive up to 40 m from your lander.
Keep a direct route back. **Guide to Ship** stops near the hatch.
Select **Board** separately. Finish the drive before exporting to older builds.

## Land and build an outpost

After delivering the catalyst cells, open **Frontier (B) → Survey sites**.
For materials choose **Coast → Open track → Extract**. That gives you
12 ore. You can fly without ore and return later with supplies.

Drag the survey, Veil or lander globe to see the other hemisphere.
On a keyboard use the arrow keys to rotate and **R** to recentre.
Tap a visible marker to change the preview. Dragging from a marker
leaves the selection alone. Enter confirms the highlighted site. To buy
a lift, select **Build lift** separately.

![Coast selected on the rotating landing globe in landscape mode](docs/landing-globe.png)

In the local build, new careers have a shared timeline. To keep an older
career, continue it normally. To start a dated copy, dock with permission
at Haven or Kestrel Mill, then open **Pause → Create Timeline Copy** before
leaving or reloading. Export first. Confirm **Start Timeline** or cancel.
Use **Download Original** in that session to keep the previous save outside
the browser. A restored berth by itself cannot authorize the copy.

1. Open **Lander** and pick either globe marker or a preview button.
   Check the terrain, descent budget, heat and return reserve. Use the
   corresponding **Auto** button or **Manual** for the selected beacon.
   In a dated career the ship must first leave the station. A single
   800 m/s allowance covers both transfers, descent, ascent and docking.
   If no safe arc is available, change the departure time and retry.
   Automatic guidance checks descent in lunar orbit. On manual transfer,
   request clearance before landing. **Silent / Manual** leaves that call
   to you. See [surface radio](#surface-radio) for permission to land elsewhere.
2. Take control with WASD or the touch stick. Use R to lift and Q to
   descend, or hold the matching touch controls. Press F for guidance.
   Press **T** or tap **Time** for 2× or 4× on a guided descent.
   Stable orbital coasts also offer 32× and 128×. The game returns to 1× at important
   radio events, on takeover and by 250 m altitude on final approach.
   Switch sites during approach or abort to orbit. Aim for a speed of
   2 m/s or less within 16 m of the beacon. Pause to export a save.
3. At touchdown open **Site Works**. Tap a plot or use the arrow keys,
   select a tool and choose **Add to plan**. The preview shows the
   height difference across the plot and the tool limit in centimetres. Tab and Enter operate the
   buttons. Switch between **Floor plan** and **3D terrain** at any time.
4. Start with a pad at D4. Add a corridor at E4, power at E5, a store at
   F4 and a lab at E3. Use **Undo last** to revise an unpaid draft.
   **Build draft** spends 10 ore for this layout. Give the crew ten
   seconds on site to finish all five pieces.
   In the [local build](docs/verification.md#development-build-e174af698bc2b5a9)
   **Added to draft** records an unpaid piece. **Draft paid** starts work.
   **In use** describes the selected plot. If you change the draft while
   holding Build, release and review the new price before pressing again.
   For [surface and underground work](docs/verification.md#development-build-5bf8a50c26a8948f),
   wait until the updated ore cost appears before clicking Build or pressing
   F underground. You can move through plots without waiting.
5. From the ship, open **Base Ops → Inspect 3D**. Drag to orbit a building,
   spread two fingers to zoom in or use WASD. Step between completed plots. You can
   also inspect the same base remotely from **Coast Link** or **Cape Link**.
6. Choose **Lift off** for guidance or **Manual lift** to release the gear
   with R or Lift. See [the launch sequence](docs/surface.md#fly-back-by-hand).
   Choose **Manual re-entry** to keep your current orbit, clock and reserve.
   Coast until the beacon comes within reach, then choose **Autopilot** or
   **Switch site**. If guidance refuses the route, keep coasting and retry.
   Press **Time** again after a rejected route to resume a safe coast.
7. For a guided return, open **Survey sites → Plan passes** in orbit.
   The cyan track shows where you will fly. Gold marks the planned burn.
   Check the wait for each beacon and choose **Coast / Auto** or **Cape / Auto**.
   The lander files for clearance and coasts to the chosen approach.
   Press **T** or tap **Time** up to 128× while waiting. The clock slows
   to 1× for the radio reply and again when the engines start.
   **Abort** during the planned re-entry coast holds the current orbit.
8. To return in a dated career, choose **Choose Station** after lift-off.
   Select **Haven** or **Kestrel Mill**. Check the recipient on your contract.
   **Target** changes the destination. **Cut Plan** releases guidance.
   Press **F** to request guidance again. **Time** shows the current rate.
   Tap it or press **T** to cycle 1×, 2×, 4×, 32× and 128× on a clear coast.
   Keep 1× throughout if you prefer. A burn, new hazard, manual takeover
   or station approach brings the clock back to 1×.
9. On approach choose **Request Dock**. Renew an expired call. Wait for
   the ship to match the moving socket, then confirm **Latch**. Shore air
   resumes, but a leaking hull still needs repair. Collect any eligible
   delivery separately. Older undated careers retain **End Sortie** for
   local recovery. It cannot grant a new timeline.

![Return from orbit with both approach windows on a phone](docs/return-pass.png)

On desktop below 60 m, the distance readout moves to the side so the
landing spot stays visible between the brackets.
On touch screens the distance to the pad stays between the view and time
controls. An arrow indicates which side of the crop cuts off the marker.
Use **Wide** to see both brackets. During landing, **View** and **Controls**
preserve Wide. In portrait, Wide shows more ground above and below the
pad while keeping both edges in sight. Select **Controls** then **Close up** to zoom back in. See [return passes](docs/surface.md#plan-a-return-pass)
for the prediction limits and save behaviour.

![A working Coast lab, its store and illuminated walkways](docs/inspection.png)

![The lander approaching Coast from orbit](docs/coast.png)

**Review work** pauses construction. Choose **Resume work** to keep building
or **Refund ore** to put unfinished pieces back in the draft and recover
their full price. The warning triangle marks the loss of partial progress
on the current piece. Finished pieces stay built. Each site keeps its own
plan. Starting a landing uses the v6 save extension. Keep a backup for
older builds.

Compare the [same five modules in two regions](docs/regions.png).
Coast has copper soil over ice. Look for its blue pressure gate between
the landing beacon and the construction grid. Cape has dark basalt
columns with light mineral caps. Check the survey in **Base Ops** to
find the same outcrops on the ground.

## Surface radio

In [v32](docs/verification.md#sites-v32), press **L** during descent or tap **Radio**. The flight pauses while you
listen. The first lines are other traffic. **Direct** identifies the
tower and your ship. **Reply Only** acknowledges the call. To get
clearance, choose **Request Coast** or **Request Cape** if a request
isn't already on file. Return to flight for the reply. Usually it takes
1.5 seconds of flight time. Short final approaches can clear sooner.

![Coast Tower calls Peregrine over a skiff's weather report](docs/surface-radio.png)

**Target** is your flight plan. **Below** identifies the authority for
the ground directly under you. Each field controls a 256 m radius on the
near side. Planetary control covers the rest of the inhabited world.
For a manual diversion, fly over your destination and use **Ask Below /
Manual**. Switching beacons or engaging guidance files for the selected
field again if needed.

**Release Permit** asks for confirmation before handing you manual
control without clearance. Check the warning in the last 150 m. Landing
without permission for that spot earns one citation and costs one credit
if available. You can still turn away. A rescue, an unanswered call or
a trip back from your rover incurs no charge.

## Local defenses

In [v33](docs/verification.md#sites-v33), read the weapon warning before
choosing **Force Dock**. If you have
clearance, dock normally. If you prefer to wait, the autopilot can hold
outside an unassigned berth.

| Location | Response to an unauthorized entry |
| --- | --- |
| Haven in the home corridor | Cannon fire damages the hull and drains 30% of full charge |
| Kestrel Mill, Nacre and the orbital planner’s return point | Ion fire drains 60% of full charge |
| Vesper | An unarmed port reports the violation |
| Coast and remote districts on the inhabited world | One interceptor damages the hull and drains 30% |
| Cape | Two interceptors damage the hull and drain 60% |

On a manual approach inside the last **150 m**, the warning shows how
many jets are closing. They fire once after **three seconds** or at an
unauthorized touchdown, whichever comes first. Climb out, abort or press
**L** and request the district beneath you. Opening the radio pauses the
countdown. A matching request calls off the patrol. Wait for **Clear**
before landing. A pending request can still leave you with a citation.

![Cape interceptors firing above the landing pad on a phone](docs/interceptors.png)

In [v34](docs/verification.md#sites-v34), Haven’s warning reflects your
installed **Field Shield**. It prevents hull damage and halves the drain. An
unshielded hull hit reduces thrust by 20% until repair or the next docking
service. Battery charge recovers over time in the home corridor. A
volley never spends return fuel.

## Build beneath the ice

Extract twice before landing. Build just the D4 pad and wait for it to
finish. Open **Base Ops → Underground**. The cutaway and floor plan
share your cursor, tools and ore. Tap a tile, or use the arrow keys to
select one. Use Tab and Enter to choose a tool. **F** builds and **M**
changes the view. Excavation is permanent. Check the cost before building.

1. Choose **Shaft** and build under the pad at tile 27. Extend a
   **Corridor** one tile right to 28.
2. Place the **Generator** at 29, **Store** at 20 and **Lab** at 36.
   All three touch the corridor. This layout uses 10 ore under the Coast
   pad and 13 in Cape basalt. Return to **Base Ops** to hire a specialist.
3. For more room, switch to **−32 m** and sink a shaft under the first
   shaft or a corridor above. The two levels share a 32-piece limit.
   Each needs its own generator, store and lab for research.
4. **Send survey** reveals the current level to Lark. One generator can
   transmit from −16 m. It takes two at −32 m. Open **Lark map → Update
   map** to receive the survey. Add a room, send a second survey and
   compare **Older map** with **Latest map**. New rooms stay off Lark's
   chart until you transmit and Lark receives the update.

![Coast lab, generator, store and illuminated shaft in the ice](docs/ice-lab.png)

[See the touch controls](docs/ice-phone.png). A save inside the editor
returns to Base Ops. Reopen Underground to continue construction.

In the [local build](docs/verification.md#development-build-f73d374d4f4ac2c1),
**Build** lights up when the selected tool can place a module and you
have enough ore. Tap an unlit Build to see why it cannot be placed.
Changing tiles, tools or levels while holding Build cancels that press.

## Icefall expedition

Leave a seismometer under the Coast launch pad to record your own liftoff.
You need a D4 pad and an upper **Shaft** at 27, **Corridor** at 28 and
**Store** at 20. The generator and lab are optional for this trip.

1. Leave Base Ops. Choose **Drive Rover → Map → Find Ice Cave → Drive Here**.
   Stop at the blue door and choose **Enter Cave**. The rover waits outside.
2. Start at tile 24 facing east. Advance four times, turn right and advance
   once into the store. Alternatively, turn right at the shaft after three
   steps. Drill through tile 19 for one ore, step through, turn left and
   advance. You can reinforce that cut later in Underground for one more ore.
3. Choose **Install**. Walk north to 28 and west four steps to the white
   exit at 24. Choose **Surface → Map → Find Ship → Drive Here → Board**.
4. Fly to orbit and land at Coast again. Return to the same store and
   **Retrieve** the instrument. The [amber suspension](docs/icefall-sensor.png)
   turns mint green and lights a second band when the reading is ready.
   Carry it out through tile 24 to earn six
   credits once. Retrieving it before launch cancels the reading.

**Drill** always cuts the wall ahead. If Reverse hits a wall behind
you, turn twice to face it. A cut costs one ore. The drill stays hidden
at the survey boundary and when you have no ore left. If you turn while
holding a control, release it and tap again to act in the new direction.

On the map, orange marks you and the white pip shows your heading.
Mint marks a store. Each step covers one 16 m cell. On a keyboard use
**C** on the rover map, **Enter** to confirm, **WASD** or the arrow keys
to move and turn, **F** to drill, **Enter** to install or retrieve and
**E** to surface. **Esc** pauses. A save inside resumes at the same cell.

![Icefall entrance looking toward the shaft](docs/icefall.png)

[Portrait view with map and touch controls](docs/icefall-phone.png)

## Flare Watch

Land and open **Base Ops → Flare Watch**. Choose a level with a working
lab and **Open Detector**. You can close it before takeoff. Reach orbit,
return to the same pad and read the detector for 5 credits. Each level
pays once. You can expose detectors on several levels during one ascent.

| Lab | Repair ore | What Rook Survey can pick up |
| --- | ---: | --- |
| Surface | 3 | Residual warmth at the pad could just be exhaust. |
| 16 m | 1 | One generator gives away a powered facility. |
| 32 m | 0 | A shaft leaves a vent trace. A second generator enables radio and reveals the grid. |

Carry repair ore in the ship. A damaged detector keeps the reading until
you return with enough ore. Other research stays available. A deeper lab
can run on one generator if you want to keep its radio quiet. An active
upper generator will still be detectable.

Rook samples the site on your return to orbit without receiving a map.
**Now** and **Prior** show the latest and previous distinct observations.
Lark's floor plans change only when you send a new survey and update the
map. [Desktop view](docs/flare-watch.png) · [Touch controls](docs/flare-touch.png)

## Run the observatory

Open **Base Ops** at the completed outpost. Sign the public research
agreement for one credit. Deliver both remaining ore and book the
recorder. Lift off, return to a berth and fly freight for at least 12
seconds. Open **Frontier → Survey sites → Lander → Coast Link** or
**Cape Link** to read the trace and order a prediction test. Fly again
to test it, then use the link to start the workshop. Return to the base
after five more seconds of flight to fit the Pulse Vane. On the next
Haven–Kestrel flight, cross the midpoint to earn three credits.

![Coast operations with a confirmed prediction and ore ready for the workshop](docs/base-ops.png)

The [radio lab guide](docs/surface.md#run-a-radio-lab) compares the
alternatives and explains how to release a booking or resupply a workshop.

## Take the rover out

In **Survey Sites**, choose **Land / Drive Rover** and fly the actual descent. Choose **Drive Rover** only after touchdown. A blue crystal glows beyond the plots.

The [old grid journey](docs/fieldwork-continuity.md) has been retired.
Careers containing its records cannot continue in this version. Keep an
export of that career. When you start a new flight, the game first
backs up the unreadable local save in this browser.

- Steer with A and D, drive with W and reverse with S. On a phone use
  the stick and **Drive** or **Reverse**. Turn toward the triangle above
  the steering scale until it lines up with the long centre mark. It
  points toward the crystal in blue and the lander in gold on the return.
  Stop within 7 m and select
  **Sample**. Return to the white lander, **Unload**, then **Board**.
- Press F or choose **Guide** for one leg. **Map (M)** lets you choose
  any accessible point. Tap the map or use arrows, then **Drive here**.
  If you change the destination while holding the button, tap again to
  confirm the new point. The route bends around the landing feet and
  the outcrop. After a wheel stop, turn away, reverse or select **Guide**.
  Holding **Brake** through arrival cannot pick up a sample, sell it
  or board the ship. Wait for the new label and press it separately.
- **Crew run** collects and returns the sample for you. Steer at any
  time to take over. Pause to export a save in the middle of a drive.

The field kit earns 1 credit. Complete the local power unit, store and
lab before unloading to earn 3 credits instead. Each site pays once.
See the [layout and tests](docs/surface.md).

![Rover at the crystal outcrop on a landscape phone](docs/rover-shards.png)

The white lander's cargo hatch has a cyan indicator and an amber threshold.
The speed shown after touchdown is the contact speed. The ship is stationary.

## Research and the shipyard

The old stepped survey activity has been removed. Coast and Cape crystal
expeditions take place in the actual 3D terrain. The vent ecology, under-ice
community and Ridge archaeology expeditions remain planned until they have
a real physical location and interactions. The Ridge Hall can still be
observed remotely; a permit does not prove a ground sample.

A save containing the former stepped-fieldwork record cannot be continued
in this version. Starting a new flight leaves a backup of the unreadable
local save in browser storage.

You can also commission a lab
in **Research**, convert bays at **Port Calls → Lumen Dock** or book a
staffed observatory in **The Reach → Long Baseline**. Underground rooms are available through **Base Ops** at the two surveyed sites.
Orbital construction remains on the [roadmap](PLAN.md).

On a phone with a keyboard, Tab highlights the first Lumen project.
Use the arrows to change the selection and Enter or Space to agree.
You can repeat a build step or a work day. If the water runs out,
check the tanker fee and tap again after reading the new offer.

In **Shipyard** you can change the Peregrine's drive and fairings.
On a phone, check the [Build button](docs/workshop-quote.png) for
both the credit and ore costs of your current design. The Rook
has service at both stations. The lighter Kite needs an inspection after
arriving at Haven. Pay for it or accept a slower return flight. Selling a kit
keeps your ship's identity and history.

### Ship registry and Kite workshop

After the catalyst delivery, extract ore twice at **Frontier → Survey sites →
Coast → Open track**. With 4 CR and six ore, open **Frontier → Shipyard →
Build Ship / Contracts → Registry** at either home port. Commission **Petrel**,
an unarmed Manta. You stay aboard **Peregrine** until you select **Board**.

In the [local build](docs/verification.md#development-build-5ace6d7aaf24a406),
**Sell** opens a [transfer review](docs/registry-confirm.png).
Choose **Transfer** to sell the ship with its installed equipment, or
**Cancel** to keep it. Each ship has its own boarding button position.

The other vessel stays at its berth. Return there to board it or confirm
a sale to the guild for 3 CR. Pay 4 CR to buy it back. Check its equipment
and log before you fly. The guild stores it with any damage or inspection
still due. Each ship records its own repairs, first escort and most recent
port. Older saves start recording new events when you resume play. Switching
ships keeps your pilot's warrant and the limit of one paid job per leg.

![Peregrine in guild storage](docs/registry.png)

For local Kite service, copy the free manual at **Frontier → Shipyard →
Kite Workshop** on Kestrel. Take it to Haven, train a fitter for 1 CR,
build a jig for three ore and make two patches for two ore. Select **Service
Kite** if an inspection is due. Further Kite arrivals automatically use one
patch each. With no patches, pay 1 CR or return at 70% thrust. A Rook can
always get free service.

Each workshop order has its own price. On the touch layout, the first
key selects a visible control. Check the outline before you press Enter.
At the shipyard **Inspect Kite** restores full thrust for 1 CR.
**Sell Kite Fairing** removes the equipment and refunds 2 CR.

### Flight contracts

After delivering the catalyst, open **Frontier (B) → Shipyard → Build Ship / Contracts**.
Drag the ship to turn it. Cycle a part to preview the new mass, thrust, power
draw and price. Mine ore at **Survey sites → Coast → Open track → Extract**.
A KV-17 Cutter can run a standard drive, shield and pulse on seven units.
For boost with a shield and tether, fit a Manta. Tap **Build** to pay.
If you change a part during a press, wait for the new quote and tap
again. You can still spin the preview without changing the order.
**Contracts** uses the installed parts and discards any unbuilt changes.
Open the list first, then choose a mission or service with a separate tap.

![Manta in the shipyard](docs/shipyard.png)

- **Escort** earns 3 CR. Tap **Guide** and keep the radio running for ten
  seconds. You can fly unarmed. Alternatively, disable the attacking drone.
  The same rescue pays 4 CR in the police and 5 CR in the Navy.
- **Navy escort** crosses a drifting mine. Watch the orange warning and
  thrust early. A hit empties the capacitor and cuts the radio. Wait two
  seconds and select **Guide** again. The encounter lasts up to 30 seconds.
- **Raid** requires a weapon and independent status. Disable the escort
  to sell the cargo for 6 CR. Pay the fine or risk interception on your
  next home flight. Raid again while wanted and the Navy takes over.
  Surrender clears the warrant for up to 4 or 8 CR. Disabling the patrol
  or escaping beyond 600 m (police) or 800 m (Navy) leaves you wanted.
- Fly another leg for the next paid job. Damage halves acceleration
  in an encounter at half hull or below. Afterwards the drive runs at
  80% until a 1 CR repair or the next free docking service.

Steer with the stick or **A/D** and **R/Q**. Use **W/S** to thrust or brake.
**F** switches aim assistance. Hold **Fire** or **Space** in range.
The pulse reaches 320 m and can overheat. The tether has a wider aim cone
and reaches 390 m, but consumes more energy. To flee, switch off aim
assistance, turn away from the pursuing ship and accelerate.

![Freighter escort with the tether mounted](docs/escort.png)

### Patrols and ground warrants

Land at **Coast** or **Cape**. Independent pilots can inspect **Sealed ore**.
Choose **Leave sealed** to walk away. Theft sells the lot for 3 CR, uses one
job and leaves a permanent gap in that site's supplies. Your first warrant
costs 4 CR to settle. A second offense while wanted brings the Navy and an
8 CR fine. Changing ships leaves the warrant with you.

On a home transit the police launch at 3,200 m from your destination.
The Navy launches at 3,800 m. Time compression drops to normal. Watch the
orange brackets and **Patrol m** on the phone. Keep more than 160 m from
police or 240 m from the Navy. Turn across the lane, hold thrust and then
return to autopilot. A vertical burn can clear the Navy where a sideways
one fails. The patrol stands down after 30 seconds. Evasion keeps the
warrant active for your next flight.

![Navy patrol approaching on the Kestrel leg](docs/navy.png)

If caught, you can surrender without a weapon. The patrol collects up to
the fine from available funds. Select **Resume flight** to continue from
the point of interception. You can also pay at the contracts board before
departure. Ordinary delivery and survey work never require a fight.

<details>
<summary>After a radio rescue · the hidden beacon</summary>

On the contracts board choose **Hush / Follow Beacon**. The spinning ring
houses a hidden repair service. Its guard challenges approaching ships.

Tap **Hail** to send the rescued crew's code. With aim assistance on, the
ship turns toward the receiver. Hold **Thrust** until **Hush M** drops
below 410, then hold **Brake**. Keep the radio on and stay in range for
ten seconds. The green receiver means Hush recognizes the code. Finish
the call to unlock free repairs on the contracts board.

You can disengage and try again. Hitting the guard ends negotiations for
that attempt. Disabling it pays 3 CR for salvage and **permanently seals
Hush** for this pilot. Neither outcome consumes another escort contract.

![Hailing Hush from inside its radio range](docs/hush.png)

</details>

## Crossing the Veil

After the first delivery, open **B → The Veil** at Kestrel. This adds a v5
extension to the save. You can still import v2, v3 and v4 saves.

- **Scan** the direct path before boarding. Gate fuel is separate from the
  fuel in your ship. Leave 25 units for the return. The detour takes an extra
  year and misses both survey buoys. Carry a parcel for a larger payment.
- In **Observations**, predict the next pulse. Fly direct to Pell. Hold the
  approach line or engage **F**. The guild pays for a usable result even
  when it rules out your prediction.
- Press **Enter** at the orbital station. Try **Pell Radio** and listen
  again on a later trip. Check which readings the local operators agree
  to share. How will the instruments work when you leave?
- Open **Crew** before going to Wisp. Bring specialists or go alone and
  switch instruments between trips. You can also give Kio a spending limit
  and let her chart a route while you fly elsewhere.
- **New Sky** steps through seeded system coordinates. **Last World**
  recalls the most recent round trip. The worlds share three kinds of
  surface and a local flight corridor. Named systems have their own stories.

Run `node tests/veil.mjs` for the connected career. The offline Chrome check
is `node tests/veil-browser.mjs` with the same berth fixture as above.


## Port Calls

Select **B → The Veil → Port Calls** while docked. You can get to these
jobs at home, or from the orbital log on the other side of a crossing.

- Build a tide lab for **Lumen Dock**. Reuse old bays or build a new spine.
  Budget eight days of water. Test radiator settings and connect the heat
  loop before running the tide model.
- **Rescue Linnet** starts at home. Pack coolant for Wisp or relay the call
  without it. Check the tug's progress at the far berth. The two owners
  share the insurance pool. Take the manifest or loss report home for pay.
- **Tern Archive** opens after flying past the wreck. Test how its optical
  control signals work. Your choice of hardware limits what it can do.
- **The Lantern** buys readings from Wisp. A published report reaches other
  ports only after a signal or courier gets through. Return to measure the
  far side. A correction can catch up with the original story.

To check the port UI offline, run `node tests/veil.mjs --fixture` followed
by `node tests/ports-browser.mjs`. For HD screenshots of the first leg,
run `node tests/vistas.mjs`. This compares desktop and landscape phone
viewports and turns down motion and sound in the phone run.

In the development build, each passage has its own nearby ring fragments.
Look back on a return flight to recognise them from the other side. The
distant stars change direction with the camera. Their distance makes a
station-to-station flight too short for visible parallax.

To compare the skies on the same journey, run `node tests/campaign.mjs --vistas`
then `node tests/vistas.mjs --systems`. The latter imports the resulting
saves into Chrome through Settings and Pause. It checks that Lyra's star
is visible and clear of touch controls. Screenshots go to `build/view-*.png`.

## Return journeys

After the first delivery, press **B** for the charter. On the district clock,
open **Return Log** to pin the skyline and the night tram. Check the same view
after stasis. The line can restart once with four ore. Co-funding the Harbor
Light adds one credit to Haven freight while it has a maintenance crew.

Open **The Veil → Port Calls** for three more jobs.

- **Two Maps** lets you arm both observatories. Cross the middle of the
  home freight lane, check each port's map and release both reports.
  Allow two district years for review. Try an old fix or a joint forecast.
- **Echo Relay** continues either research ending after the return from
  Lyra. Repair and funding are separate choices. Commission tide readings
  and check after two years. Carry freight through the silent repeater's
  coverage to diagnose the fault, or wait for the school's repair crew.
- **Wisp / Intercept** books a mail drone. Select Wisp, scan and cross.
  Press **F** to fly the lane. Press **E** or tap **Send** during a window
  when the required burn fits the motor. The first opens at 12 seconds and
  the second at 30 seconds from ferry release. Time acceleration stops on
  alerts. Sending a packet leaves your ship on course.

Existing flight files remain compatible. Run `node tests/charter.mjs --fixture`
and `node tests/return-browser.mjs` to check a century and an intercept offline.

## Far Side

![Lume from the cockpit](docs/lume.png)

At a berth, open **B → The Veil → Far Side**. The first visit upgrades that
career to save format 6. Keep an export if you want to return to an older
game build. Version 6 reads all prior flight formats.

- **The Inheritance** gives you a channel to a library that is closing.
  Choose the ending of a song or a second key. After receipt, return to
  Far Side and choose **Plot Lume**. Depart Kestrel by ferry to see the
  accretion disc from the cockpit.
- **The Seam** compares two explanations for the light from the far shore.
  Budget a probe, collect the reply, then fly through the middle of a lane.
  Use your readings with the library to build a dust sensor.
- **Distant Voices** records a home flight. The crew members hear the same
  transmission on different schedules. Wait for permission or file privately.
- **Glass Garden** opens at Pell's far dock after you secure a research berth
  on the radio. Help return the eggs to the nursery. The dry path and flooded
  well have different requirements. Check the seal before crossing.

Run `node tests/far-browser.mjs` after preparing the berth fixture. It checks
an offline library transfer, probe, reload, and departure for Lume.

## The Reach

![The Reach with two paths around Tern](docs/reach.png)

After the mill restarts, press **B → The Veil → The Reach**. At a remote
berth press **B → The Reach**. Old saves work. Opening this chart enables
v6 records. Keep an export before changing builds.

Try this first trip. At Kestrel, reserve the ship recorder in **Long Baseline**,
arm the sampler in **Tidal Market** and sign the first dispatch in **Free Traders**.
Launch there and fly through the middle of the lane with **F**. At Haven, go
back to Free Traders to get paid. Check the market report before choosing
what to carry next. The traders' account starts at 100 credits. The money
held for your passage stays separate.

- **Free Traders** lets you change jobs while carrying a sealed dispatch.
  After two paid jobs, switch to surveyor and fly the lane again. Fit a
  permanent launch rail or pay for a single boost. An unsigned job can
  go to another pilot after two years.
- **The Caravan** follows 48 travelers. Decide whether to pay for radio
  contact. Fly to Tern before the last light, then visit Pell. Compare
  their clocks, old debts and the rules they kept.
- **Tidal Market** offers a stopgap steel shipment. If you find the cause,
  press filters at Kestrel while the field allows and take them to Haven.
  The press has two shifts a year. Leave the protected reeds intact.
- **Pilot Guild** lets you seat a deputy. A compatible hull can pass Bell
  quietly or hail it. Ask who will work under each proposed deed before
  choosing a buyer for the coolant.
- **Long Baseline** compares ship, satellite and observatory measurements.
  Let the reports travel before fitting a clock. Test it on another flight.

Run `node tests/charter.mjs --fixture` and `node tests/reach-browser.mjs`
with the local server running for the offline profile transfer and flight.

The [Gate D operator kit](tests/gate-d/README.md) prepares paired offline observations from the verified Sprint 2 captures. Keep rehearsal data separate from player results.

For the [Gate C handoff](docs/sprint-2-baseline.md#gate-c-automated-evidence--26-december),
serve the local candidate and run `node tests/pad-handoff-browser.mjs CAPTURES`.
Use the round 191 comparison directory, including both 7 m returns.
On the current game append `--charging` for electrical generation during
descent. Add `--gray` to check the [parked controls](docs/freeze-results.md#site-works-after-touchdown)
with simulated achromatopsia and reduced motion in Chrome.

[Offline feedback checks](docs/feedback-check.md) cover receiver tuning,
relay failures, import recovery and the keyboard handoff at touchdown.

### Crew power on surface flights

Open Surface Radio during descent to read ship power in whole percent and crew size.
The bus uses the same net production as corridor flight, +2 units per tick alone
or +1 with the Wisp crew, up to 10000. Descent and climb use their own propellant.
No charging occurs in a paused report, on the survey map, parked or in orbit hold.

The last guided ascent tick coasts under gravity before the orbit hold
begins. It consumes no additional propellant. Restoring an existing hold
keeps the original position and velocity. A new ascent can consequently
reach a later landing one tick earlier than a trip resumed from an older
hold. See the [ascent checks](docs/orbit-entry.md).

Coast and Cape share one solid moon of the ringed giant. Haven and
Kestrel Mill have distinct orbits in the same system. The [system
frame design](docs/system-frames-v1.md) records which parts are
implemented. The existing planner's return point does not designate a
home or identify a station. A continuous flight from surface orbit to
a lane berth remains open.

The [moving-frame check](docs/system-frames-v2.md) compares position
and velocity through a hierarchy of rotating and translating frames at
one observation tick. It rejects a missing path between the moon and
a station. The [known-time model](docs/system-flight.md) now checks the
shared clock arithmetic and two conditional approaches. The isolated test
sweeps both moving station profiles and compares 1×, 2×, 4×, 32× and 128×
coasting against one-tick flight, including stops before a possible impact.
For both approaches it checks the last interval, rotating velocity,
supplied attitude, active hull and addressed permission at the same tick.
Run `node tests/system-model.mjs` to reproduce these checks. These tests run
outside the playable career. Older weather records alone cannot identify
the corresponding station positions.

On the Haven and Kestrel Mill lane, manual docking records the charter
report at the same instant as assisted docking. Parcel delivery remains
a separate choice. See the [arrival checks](docs/charter-arrival.md).

Close the orbital planner before using the station workshops. A saved
departure berth does not allow refits, courier payments or other station
orders while the ship is descending or transferring. See the
[service checks and remaining return gap](docs/berth-authority-probe.md).

Run `node tests/lander-bus.mjs --fixtures`, serve the game and run
`node tests/lander-bus-browser.mjs` with the browser environment above.
From a fresh delivery, return to Haven and launch for Coast. The previous
solo charge stayed at 462 for 60 ticks. Now it reaches 582. The three-person
case rises from 126 to 186. Landing and orbit hold remain at flight ticks
3368 and 6348. The meter and crew were readable in eight offline Chrome 159
phone layouts. This covers electrical continuity only. Emergency air
consumption and hull isolation remain corridor-specific.

### Thorn survey

In Orbital Flight select Thorn, plot a route, burn and match velocity.
**Scan Mouth** shows the arrival light and seconds to the next change
of planetary shadow. It compares available ore with the number of bores
it would pay for at Icefall. This is a remote survey. No ore moves, no
permit is issued and there is no interior entry yet. End Scan returns
to the contact report. Plan Return remains available.

Run `node tests/orbits.mjs --thorn` to fly both routes and prepare the two
pre-match saves. With the local build served, `node tests/thorn-browser.mjs`
checks offline Continue, Match, Scan Mouth, rotation and a new return plan.
