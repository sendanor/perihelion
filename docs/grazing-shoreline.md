# Grazing shoreline highlight

The far-side Coast rescue view and the distant water at the right edge of
the dry Cape control showed bright, stepped strips in v41 (`9881035`).
The thin foam sample at relief 146 projects into a much larger footprint
when viewed at a grazing angle. Filter that highlight in the ground ray
pass: estimate the two-pixel footprint from the spherical ray's radial
cosine and focal pitch, widen the triangular highlight and reduce its
peak to retain its integral. Very shallow wet samples may approach the
adjacent dry albedo over the last two relief units. The separate reflected
light remains unchanged. Fade the correction out smoothly with altitude,
ray distance and angular distance from the limb. Nothing changes in the
wet test at relief 150, the shore height field, ray geometry, depth,
landing gear, nearby material, Wisp or orbital globe shading. The globe
explicitly passes the original highlight width.

This reduces bright steps; it does not completely remove the distant
terrain sampling staircase. M03 remains partial. No blind observer study
or physical-device performance measurement is claimed.

## Reproduction against the previous build

Use the verified v41 Wasm as `COMPARE_WASM` and compile the candidate with
the pinned compiler. Generate the real `landing.mjs --fixtures`,
`freeflight.mjs --fixtures` and `weather.mjs --fixtures` saves. Keep the
same files on both sides. For raw rendering and the longer optical motion
comparison:

```sh
COMPARE_WASM=/path/to/verified-v41.wasm node tests/shoreline.mjs
COMPARE_WASM=/path/to/verified-v41.wasm node tests/horizon.mjs
node tests/freeflight.mjs
```

Serve the baseline and candidate packages separately. Use the same
fixtures in each run, test the real offline title Continue, and capture
actual browser output with visible instruments at 1280 × 720 and 320 × 568.

```sh
GAME_URL=http://127.0.0.1:4173/ CAPTURE_LABEL=shore-before node tests/shoreline-browser.mjs
GAME_URL=http://127.0.0.1:4174/ CAPTURE_LABEL=shore-after node tests/shoreline-browser.mjs
```

### Measured result on the development host

| Real saved view | Before → after central row mean | Before → after adjacent luminance variation | Changed pixels |
| --- | ---: | ---: | ---: |
| Coast far-side −512 wet contact | 160.30 → 160.71 | 3.05 → 2.16 | 1,145 |
| Cape far-side 0 wet contact | 155.92 → 152.11 | 3.04 → 1.59 | 2,417 |
| Cape far-side −512 dry control | 130.12 → 130.12 | unchanged | 885, distant water only |
| Near Coast parked | unchanged | unchanged within the pressure door | 117, distant skyline only |

Measure the luminance at x = 230…409, row 164 in the raw 640 × 360
raster. The oblique wet edge at x = 503…639, rows 167…181 in the dry Cape
control has adjacent-channel variation 3.11 → 2.82 horizontally, and
14.83 → 14.41 vertically. The central dry band, water reflection body,
near door, other sampled rover views, upper atmosphere, orbit and actual
chart frames are pixel-identical. The new A/B test rejects the unchanged
v41 renderer because the rough highlight did not improve.

The existing motion comparison passed all 393 paired frames with identical
depth and save bytes, including both 360° turns and altitude cutoff
crossings. Alternating turn median/p95 frame time was 18.40/22.78 ms before
and 18.68/22.68 ms after. This is native host rendering, not the Raspberry Pi
benchmark. The six actual far-side flights and both manual departure routes
retained exactly the baseline contact ticks and outcomes. Actual offline
Chrome checkpoints passed in both sizes. Strict source lint added no new
missing documentation or inline-test debt.
