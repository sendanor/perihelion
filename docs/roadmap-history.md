# Roadmap history · 27 December 2026

[Started work](../PLAN.md) · [Unstarted work](../BACKLOG.md) · [Verified records](../CHANGELOG.md) · [Round index](round-map.md) · [Evidence and limits](roadmap-evidence.md)

## Read the original record

The original lists, dated reports, proposed alternatives, first-person experiments and release checks remain in Git. Use `git show <revision>:PLAN.md` to read each snapshot. Use `git show <revision>:<path>` for evidence belonging to a different source line. A file name with a revision prefix in the roadmap always uses this convention.

| Revision | Meaning | Scope retained |
| --- | --- | --- |
| `5535df79246803ca128b108859edef6fe6b2a47f9ce0bac5694eacb6767e95b0` | After v52, before the split | 170 verified records and 143 open IDs in ten areas. The 16 Finish, 72 Verify and 55 Hold labels precede the [source review](freeze-inventory.md). |
| `c89936012ed14e44f999a8f928ccd0eaa7c1e25ea214c60ea8139f0d44d8ae29` | Last combined list after v49 | 313 IDs. The 151 checked records moved to CHANGELOG.md with their tests. Separate local reviews closed FL06M and BUD01. The split left 105 actionable rows and 55 on hold. |
| `9563f76` | Common baseline | Public v46 and the two independent save origins |
| `a443aa5538d3e8cde6dab076dc1fe8ced278bcd7e3f451b08919f59130a8a3b5` | Local develop before the roadmap | All 243 IDs, including the separate Mayday comparisons |
| `42631ba` | Local stable candidate | 137 checked and 109 unchecked entries. The old summary excluded planned fieldwork. |
| `731e0168afe101a4ca99555649abbb75a9def36d609667a77edbf5a4c19b54e8` | Local flight research before the roadmap | All 254 IDs, 145 checked and 109 unchecked. Includes the 243 IDs on develop. |

The initial roadmap reopened two tasks checked in the earlier develop snapshot. Round 052 needs a physical stratigraphy investigation after the grid prototype was retired on the flight branch. R06 needs fresh evidence for each new candidate even after an earlier release succeeds. Earlier passes remain in their original records.

The old numbered list actually contained 44 completed examples, 45 partial rounds, four planned field studies on real terrain (053–056), five decisions and two studies. Its heading said 45 done, 48 partial, five decisions and two studies. The individual records take precedence. Keep the 100 [original cases](round-checks.md) and their proposed negative controls even where the scene or fixture has retired.

The first review covered playable coastal bases, interiors and orbital building, routes and competing carriers, work with other crews and lasting changes after long trips. The new order gives release safety and uninterrupted flight precedence. Cross-reference the [Sprint 2 baseline](sprint-2-baseline.md) for frozen comparisons, Gate A–F procedures and scope decisions. Round 192 records an earlier comparison. Round 197 categorizes design proposals. Round 200 specifies delivery checks. None establishes that an implementation passed.

## Release boundary

| Source | Evidence | Still required |
| --- | --- | --- |
| `9563f76` | [v46](verification.md#sites-v46), build `11000a7556c80f41`, verified 26 December | This was the upgrade control for v47 on both origins. |
| `d6cd26f`, `7c720a9` | Local Mayday forecast, separate drift and pre-cancellation coast estimates | Retest AT04a and AT04b together with the flight branch before integration. Keep the separate release record. |
| `7e0d077` | Uncached run with 136 commands, 56 products and 156 saves. Independent Chrome checked 23 of 24 cases on the first attempt, eight of nine groups passed. | At tick 12942 mobile telemetry showed 0.1 s for one frame when the engine said 4.4 s. Preserve the failed comparison. |
| `42631ba` | Local `da2b9725a5294c9f`, 17 archive members, SHA-256 `3bb6b0a84b8b0599b431d4bb27781e1c2486cff8cedc1fe1803d4e0f1dfb341f`. Changed Kestrel group 4/4 from the ZIP, including immediate 4.4 s and exact cold restores. | This rerun covers one group. R06 requires full qualification of the exact final source and archive plus a supported Sites action and live checks. |
| `731e016` | Separate local branch with navigation, arrival and frame work | Combined gameplay qualification and delivery were open at this checkpoint. |
| `818114dc` | [v47](verification.md#sites-v47), build `86f13a0440a2ffed`, published 27 December. Both public origins passed fresh launch and the independent v46 upgrade with offline resume. | Use this distribution as the next update control. Repeat R06 on the next exact candidate. |

An earlier denial held publication. Each of [v47](verification.md#sites-v47), [v48](verification.md#sites-v48) and [v49](verification.md#sites-v49) had separate authorization for the official Sites helper. The existing public Site served the verified package at both addresses. This grants no general exception for retries or transfers. Keep both origins without redirection. Documentation and TODO changes alone do not trigger a release.

## Source boundaries

The same checklist describes two local lines. A documentation merge carries their shared plan and comments only. It leaves all gameplay, compiler pins, tests, static assets and release archives on their original lines. Verify each claim on the indicated revision before relying on it on another line.

* The physical surface and exit work on the flight branch followed the older grid prototype. Treat its grid trips as historical controls. Exercise actual 3D terrain, settlement access and visible return paths separately. Preserve current valid saves, atomic rejection and raw backup for unreadable files.
* The original transfer planner retains return orbit 0, including its position, price, radio and legal history. The old “Home orbital platform” wording in the 42631ba README refers to that planner entry. Two different starting berths can have identical planner state. No station alias, third station or player home follows from the label.
* `a6f743a` is a separate optional stationary stereo experiment against `01c3ef5`. Simulated eye, suspension and clock checks do not qualify Quest hardware, comfort, controllers or a regular game build.
* Keep the original musical and warning assets and verify rights, mute, visual alternatives, offline recovery and decoder failure. Browser playback and emulation do not settle the listener or hardware studies.
