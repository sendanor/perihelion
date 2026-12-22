# Sunwake Quest artwork

© 2026 Sendanor · [info@sendanor.fi](mailto:info@sendanor.fi) · [Project license](../LICENSE)

| File in web/ | Pixels | First commit | SHA-256 of shipped PNG |
| --- | --- | --- | --- |
| [title.png](../web/title.png) | 640 × 360 | c8128c9 | `c6503b511bff6ee881b376e94e475ae6b31e01f7e65f5e27dcb865718f76a0b2` |
| [portraits.png](../web/portraits.png) | 432 × 432 | c8f7a2a | `8a4341f8581a12aa1151b131f88fd78724c4e6f1e9e5245d9776e8eb03f4f2e0` |
| [sunwake-eclipse.png](../web/sunwake-eclipse.png) | 1200 × 630 | 79e203d | `972a7699bc09db08cf1967785178a89d0c67619a11a03f5dc25cd9f1ef641f67` |
| [sunwake-square.png](../web/sunwake-square.png) | 800 × 800 | 79e203d | `69cc537baeaf1bb64f0c5e0df3aac35bcf7cdd07d6e85279b55cc89f58a3b995` |

## Title and portraits

The opening illustration and portrait atlas were generated with AI.
Both files match the bytes first checked in. The release step copies
them unchanged. The browser decodes them into game memory, and the touch
layout crops and positions the same assets. The public record does not
identify a generator version, pre-import edits or reference images and
their reuse terms. There is no separate grant for third-party inputs
in this record.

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
