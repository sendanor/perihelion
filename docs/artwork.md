# Sunwake Quest artwork

© 2026 Sendanor · [info@sendanor.fi](mailto:info@sendanor.fi) · [Project license](../LICENSE)

| File in web/ | Pixels | First commit | SHA-256 of current PNG |
| --- | --- | --- | --- |
| [title.png](../web/title.png) | 640 × 360 | c8128c9 | `9694d2bebb991ada691563aa9f6a09f3ee713ac39d657fe400a8cdc7b426e01f` |
| [portraits.png](../web/portraits.png) | 432 × 432 | c8f7a2a | `8a4341f8581a12aa1151b131f88fd78724c4e6f1e9e5245d9776e8eb03f4f2e0` |
| [sunwake-eclipse.png](../web/sunwake-eclipse.png) | 1200 × 630 | 79e203d | `972a7699bc09db08cf1967785178a89d0c67619a11a03f5dc25cd9f1ef641f67` |
| [sunwake-square.png](../web/sunwake-square.png) | 800 × 800 | 79e203d | `69cc537baeaf1bb64f0c5e0df3aac35bcf7cdd07d6e85279b55cc89f58a3b995` |

## Title and portraits

The current title uses the installed teal KV-17 Cutter. A local renderer
read the standard, unarmed [shipyard configuration](../src/slipmodel.watt)
at `7243c16e` with kit and fit both zero. It projected the [flight hull](../src/models.watt)
and [shipyard trim](../src/refit.watt) in an aft three-quarter view. The
blunt bow, twelve deck ribs, cyan bands and twin drives come from that model.
These sources use the [project license](../LICENSE).

The background comes from the original 640 × 360 title at `c8128c9`
(SHA-256 `c6503b511bff6ee881b376e94e475ae6b31e01f7e65f5e27dcb865718f76a0b2`).
Neighbouring sky and planet pixels filled the old ship's footprint. The new
lighting and exhaust follow the model. Desktop and touch use the same PNG.

The original illustration and the unchanged portrait atlas were generated
with AI. The public record does not identify a generator version, pre-import
edits or reference images and their reuse terms. There is no separate grant
for third-party inputs in this record.

## Sharing cards

[The capture script](../scripts/share-cards.mjs) advances a local flight,
freezes the eclipse in Photo mode and composes the title over the rendered
game. The two exports have stable URLs for link previews.

## Updating the record

When replacing a file, record its new digest and generation or capture
method. Describe changes and cite any source assets with their reuse
terms. Keep private prompts and intermediate drafts out of the repository.
[The package test](../tests/assets.mjs) checks each shipping PNG against
this record.
