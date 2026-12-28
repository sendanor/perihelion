# Work retained at the start of the completion freeze

[Active checklist](../PLAN.md#round-by-round-checklist) · [Round index](round-map.md) · [Public baseline](verification.md#sites-v47)

The comparison uses source `a3933cb8` and the released game `818114dc`. Each row identifies the retained local tip at review. The 44 histories contain 97 divergent entries, including shared changes, and 57 distinct commits. Classifying by use gives 8 started implementations, 9 regression sources, 12 comparisons, 13 historical records and 2 tooling experiments. The earlier preservation inventory grouped the same heads by origin (18 prototypes, 14 evidence branches, 12 unique changes).

Reapply behavior and useful acceptance tests to the current game. Preserve the earlier artifacts for comparison. An old binary or a simulated controller cannot qualify a new release. The current [open requirements](../PLAN.md) and [verified tests](../CHANGELOG.md) take precedence over earlier assumptions about time, coordinates and equipment.

| Source at review | Use | Boundary |
| --- | --- | --- |
| `codex/action-hit-layout-0037` · `628bed9d8aa3` | Comparison [M01](../PLAN.md#task-m01) [R09](../PLAN.md#task-r09) | Preserve input semantics and release checks. No independent layout rewrite. |
| `codex/action-hit-layout-0406` · `68e7c08c739a` | Comparison [M01](../PLAN.md#task-m01) [R09](../PLAN.md#task-r09) | Preserve input semantics and release checks. No independent layout rewrite. |
| `codex/input-authority-proof-0034` · `cae39bec822e` | Comparison [M01](../PLAN.md#task-m01) [R09](../PLAN.md#task-r09) | Preserve input semantics and release checks. No independent layout rewrite. |
| `codex/p0-exit-oracle-1532` · `7f2cd25dc8cc` | Comparison [F01d](../PLAN.md#task-f01d) [F01d.1](../CHANGELOG.md#task-f01d-1) [F01e](../CHANGELOG.md#task-f01e) | Use air and motion comparisons only where the current model shares their assumptions. No permanent loss or new atmosphere law. |
| `codex/p0-motion-linked-1620` · `80d7ae62fe92` | Comparison [F01d](../PLAN.md#task-f01d) [F01d.1](../CHANGELOG.md#task-f01d-1) [F01e](../CHANGELOG.md#task-f01e) | Use air and motion comparisons only where the current model shares their assumptions. No permanent loss or new atmosphere law. |
| `codex/p0-motion-prototype-1607` · `caddcd75ce7d` | Comparison [F01d](../PLAN.md#task-f01d) [F01d.1](../CHANGELOG.md#task-f01d-1) [F01e](../CHANGELOG.md#task-f01e) | Use air and motion comparisons only where the current model shares their assumptions. No permanent loss or new atmosphere law. |
| `codex/p0-thermal` · `1e4f71ddf4e5` | Comparison [F01d](../PLAN.md#task-f01d) [F01d.1](../CHANGELOG.md#task-f01d-1) [F01e](../CHANGELOG.md#task-f01e) | Use air and motion comparisons only where the current model shares their assumptions. No permanent loss or new atmosphere law. |
| `codex/xr-gpu-benchmark-2319` · `e62509a87f4b` | Comparison [H04](../PLAN.md#task-h04) | Prior eye, viewport or GPU evidence only. Compare against the chosen display path. No approval of a second renderer. |
| `codex/xr-planet-gpu-fidelity-2033` · `d2c5e983325a` | Comparison [H04](../PLAN.md#task-h04) | Prior eye, viewport or GPU evidence only. Compare against the chosen display path. No approval of a second renderer. |
| `codex/xr-planet-gpu-proof-2019` · `d7fbbc3edad9` | Comparison [H04](../PLAN.md#task-h04) | Prior eye, viewport or GPU evidence only. Compare against the chosen display path. No approval of a second renderer. |
| `codex/xr-sky-span-2002` · `8b23c0699908` | Comparison [H04](../PLAN.md#task-h04) | Prior eye, viewport or GPU evidence only. Compare against the chosen display path. No approval of a second renderer. |
| `codex/xr-viewport-2015` · `4684983fc589` | Comparison [H04](../PLAN.md#task-h04) | Prior eye, viewport or GPU evidence only. Compare against the chosen display path. No approval of a second renderer. |
| `codex/cape-air-boundary-probe-0523` · `a1488e99be8c` | Evidence [FL06P](../CHANGELOG.md#task-fl06p) | Distinguish old return counterexamples from v47 physical capture and the voluntary timeline transition. |
| `codex/coast-replay-0713` · `8b3996a14b0f` | Evidence [FL06M](../CHANGELOG.md#task-fl06m) [FL06N](../CHANGELOG.md#task-fl06n) | Check the approved system independently of the legacy return point. Historical coordinate evidence stays available. |
| `codex/corridor-frame-proof-0015` · `1bfc7fc8be34` | Evidence [FL06M](../CHANGELOG.md#task-fl06m) [FL06N](../CHANGELOG.md#task-fl06n) | Check the approved system independently of the legacy return point. Historical coordinate evidence stays available. |
| `codex/journal-keys` · `47ae0b9e713c` | Evidence [M01](../PLAN.md#task-m01) | Keep release and navigation notes. No reimplementation. |
| `codex/moving-orbit-response-0623` · `b892be7cb4b3` | Evidence [FL06M](../CHANGELOG.md#task-fl06m) [FL06N](../CHANGELOG.md#task-fl06n) | Check the approved system independently of the legacy return point. Historical coordinate evidence stays available. |
| `codex/orbit-frame-proof-2322` · `7efeacafaa16` | Evidence [FL06M](../CHANGELOG.md#task-fl06m) [FL06N](../CHANGELOG.md#task-fl06n) | Check the approved system independently of the legacy return point. Historical coordinate evidence stays available. |
| `codex/pilot-continuity-1656` · `37bd881de2be` | Evidence [FL06M](../CHANGELOG.md#task-fl06m) [FL06N](../CHANGELOG.md#task-fl06n) | Check the approved system independently of the legacy return point. Historical coordinate evidence stays available. |
| `codex/sector-debris-1859` · `2f26e8802377` | Evidence [M02](../CHANGELOG.md#task-m02) | Retain historical comparison. No repeat of sector integration. |
| `codex/sortie-boundary-probe-0418` · `f7abb4310376` | Evidence [FL06P](../CHANGELOG.md#task-fl06p) | Distinguish old return counterexamples from v47 physical capture and the voluntary timeline transition. |
| `codex/sortie-clock-decision-0558` · `8d6c8beac8ec` | Evidence [FL06L](../CHANGELOG.md#task-fl06l) | Keep the signed limit and cold controls. Only the approved signed clock is eligible. |
| `codex/sortie-clock-review-0546` · `4b13dfd1fe2b` | Evidence [FL06L](../CHANGELOG.md#task-fl06l) | Keep the signed limit and cold controls. Only the approved signed clock is eligible. |
| `codex/sortie-observer-0521` · `f967bd1c9a3b` | Evidence [FL06P](../CHANGELOG.md#task-fl06p) | Distinguish old return counterexamples from v47 physical capture and the voluntary timeline transition. |
| `codex/sunwake-field-audit-1700` · `923ffa3f42c1` | Evidence [FL06P](../CHANGELOG.md#task-fl06p) | Distinguish old return counterexamples from v47 physical capture and the voluntary timeline transition. |
| `codex/lume-sensor-range-1902` · `9e92dc331b75` | Regression [022](../CHANGELOG.md#task-022) [087](../CHANGELOG.md#task-087) | Inspect both directions of the narrow measuring window and price. |
| `codex/pell-receipt-dates-1848` · `6cfad78f83cc` | Regression [025](../CHANGELOG.md#task-025) [024](../PLAN.md#task-024) [091](../CHANGELOG.md#task-091) | Inspect dated evidence before seal, after payment, and at cutoff and closure. Compare eb2c3db separately. |
| `codex/quarry-permits-1857` · `dd122e6c33a9` | Regression [007](../PLAN.md#task-007) [098](../CHANGELOG.md#task-098) | Exercise invalid permit chains and resource exhaustion during a cold load. |
| `codex/sunwake-lab-completion-1756` · `15c216ffc24b` | Regression [FIELD05](../PLAN.md#task-field05) [087](../CHANGELOG.md#task-087) | Test exact range, next representable distance and one-tick-short readiness. No duplicate payment. |
| `codex/sunwake-lark-power-1806` · `6b9881c2b484` | Regression [016](../PLAN.md#task-016) [F04](../PLAN.md#task-f04) | Reject missing power and inaccessible chart state. |
| `codex/sunwake-sample-radius-1728` · `560b49b0a921` | Regression [FIELD05](../PLAN.md#task-field05) [087](../CHANGELOG.md#task-087) | Test exact range, next representable distance and one-tick-short readiness. No duplicate payment. |
| `codex/sunwake-tern-ash` · `f69f1c4c586c` | Regression [025](../CHANGELOG.md#task-025) [024](../PLAN.md#task-024) [091](../CHANGELOG.md#task-091) | Inspect dated evidence before seal, after payment, and at cutoff and closure. Compare eb2c3db separately. |
| `codex/sunwake-title-save-1721` · `357b158a5c2c` | Regression [M01](../PLAN.md#task-m01) | Compare return from Observatory with an empty, unreadable and valid career. |
| `codex/tow-quote-direct-1950` · `8c1a81d67c8c` | Regression [AT04b](../PLAN.md#task-at04b) | Compare actual tow times and quotes at offsets of 239, 241 and 481 metres. Reject early changes. |
| `codex/current-xr-0639` · `a6f743ab3bfd` | Started [H03](../PLAN.md#task-h03) [H04](../PLAN.md#task-h04) | Reuse the seated single-instance and clock invariants. Require a second eye without a second update, safe loss and restoration. |
| `codex/kite-window-1803` · `d875c7213fee` | Started [AT04a](../PLAN.md#task-at04a) [AT04b](../PLAN.md#task-at04b) | Compare quoted retry, actual reception, approach and refusal. No service on contact alone. |
| `codex/ps4-diagnostics1316` · `b0b9f9af4b0c` | Started [H01](../PLAN.md#task-h01) [H02](../PLAN.md#task-h02) | Use real browser sampling and release tests on the current instance. No native console claim. |
| `codex/standard-pad-prototype-1611` · `f956247c9d42` | Started [H01](../PLAN.md#task-h01) [H02](../PLAN.md#task-h02) | Use real browser sampling and release tests on the current instance. No native console claim. |
| `codex/webxr-gamepad-input-2332` · `cd7a65560ca1` | Started [H03](../PLAN.md#task-h03) [H04](../PLAN.md#task-h04) [H05](../PLAN.md#task-h05) | Test existing tracked controller samples, pause and neutral recovery. No hand gesture or device claim. |
| `codex/webxr-host-2014` · `d30092a0c480` | Started [H03](../PLAN.md#task-h03) [H04](../PLAN.md#task-h04) | Reuse the seated single-instance and clock invariants. Require a second eye without a second update, safe loss and restoration. |
| `codex/webxr-stereo-2000` · `9ab430faed03` | Started [H03](../PLAN.md#task-h03) [H04](../PLAN.md#task-h04) | Reuse the seated single-instance and clock invariants. Require a second eye without a second update, safe loss and restoration. |
| `codex/xr-motion-mapping-proof-0015` · `0d320281c952` | Started [H03](../PLAN.md#task-h03) [H04](../PLAN.md#task-h04) [H05](../PLAN.md#task-h05) | Test existing tracked controller samples, pause and neutral recovery. No hand gesture or device claim. |
| `codex/cloud-qa-bundle-0056` · `07f9c3413e91` | Tool [R09](../PLAN.md#task-r09) | Separate test infrastructure. No additional product scope or upload. |
| `codex/coverage-workers-2344` · `3d983dbd9a91` | Tool [R09](../PLAN.md#task-r09) | Separate test infrastructure. No additional product scope or upload. |
