# Gate D · operator only

This is a facilitator kit for the paired observation in rounds 194–195. Keep the
archive, console, grading key and records away from participants. Show only the
game window. No results are included. Run only after the prior gates and
participant arrangements are approved. Keep the original S02 launcher separate.

## Preparation

Use Node 24, Playwright 1.62.1 and Chrome 159 on a desktop. Set CHROME_PATH
to the browser executable. Install Playwright separately, for example in the
parent directory of the extracted kit. Work from the extracted root. For a
source rebuild use the paired captures described in docs/sprint-2-baseline.md
and run the following command from the repository root.

    node tests/gate-d/pack.mjs DIST CAPTURES NEW_DIRECTORY

DIST is the predecessor-free fa20421e5c66a2ec build from
c2069594b1e18c4eda339160177b50b40d24b92b62a21bf7280a26eb0437a0eb.
CAPTURES holds the return files compared byte for byte with round 191
8781a575a46bfaed243ff2ad95beef6c44f2628560e7d7d24fbd35e4b2fce7d5.
The kit uses the candidate only. All 13 assets and three v9 starts are pinned.
The zero-metre references are hashes only. The runner seeds one clean profile
once at 200 m. It closes the loopback server and requires a service worker
reload, an unreachable uncached URL and the exact saved bytes before each
Continue. Audio and Ambient Motion must show OFF both times. Chrome emulates
grayscale and reduced motion. Mobile layouts emulate touch.

First run these checks outside the live cohort. Give each practice a fresh folder.

    node tests/gate-d/checks.mjs
    node tests/gate-d/run.mjs P3 ../dry --rehearse
    node tests/gate-d/run.mjs P2 ../practice --practice
    node tests/gate-d/score.mjs ../practice --practice

Rehearse runs headless with empty answers. Practice uses a visible browser and
the real prompts. Neither can enter a live score. Use two displays or a private
console with the game continuously visible and unobscured. Confirm the full
viewport fits. Keep the browser foreground during both approaches.

## Collection

Assign five distinct first-time players in arrival order before exposure.
Use the same private directory across all five. Substitute P1 through P5 in turn.

    node tests/gate-d/run.mjs P1 ../cohort

Confirm consent privately. Record only the assigned code, never a name. The
operator runs the controls automatically. Tell each participant to observe
the game without interacting and answer in their own words. Do not explain
symbols, labels or possible choices. Read only the following questions, in
order, when the console prompts. Record each first answer verbatim. Leave
missing replies empty. Type n only for an unaided answer.

1. Which site is this?
2. What is finished here and what remains unfinished?
3. What can you do now?

The test page stops dispatching updates once the landing state is parked
(scene 49, stage 3), including any remaining steps of a slow frame. It lets
the HUD render and holds that frame by withholding animation callbacks. Otherwise prepaid work could finish during an
answer. The game files and simulation are unchanged. After the third entry
it reloads offline from the game's own save and asks the same three questions.
Give no hints, corrections, scores or first responses between observations.
Keep the session JSON and both screenshots private. An interrupted or absent
participant remains in the denominator. Record any technical fault separately
and investigate before claiming qualification. Never replace or silently retry
a participant. Existing session folders are refused.

## Private key fixed before collection

| Code | Viewport and input | Site | Completed and remaining |
| --- | --- | --- | --- |
| P1 | 1280 × 720 keyboard | A | Pad ready, 1 of 1, nothing left |
| P2 | 844 × 390 touch | B | Pad and corridor ready, 2 of 2, nothing left |
| P3 | 320 × 568 touch | B | Survey, neither of two ordered modules ready |
| P4 | 390 × 844 touch | A | Pad ready, 1 of 1, nothing left |
| P5 | 640 × 360 keyboard | B | Survey, neither of two ordered modules ready |

Use the same key on reopening. Accept a clear site letter and equivalent
descriptions of the complete and outstanding counts. Do not require hidden
details such as payment, module names or ticks. For the third question accept
opening Site Works or lifting off manually or automatically. These are checked
against the rendered action table. A status label alone is insufficient.

After all five assignments are closed, have the assessor judge each nonblank,
unaided response against this key without coaching. Only y awards one point.

    node tests/gate-d/score.mjs ../cohort

Scores are written once. Missing, assisted and incorrect answers score zero.
At least four of the same five people must each earn all six points. Separate
majorities do not count. This threshold concerns comprehension only. It cannot
establish screen reader usability, physical phone results, Pi timing, the
original delivery study or release readiness.
