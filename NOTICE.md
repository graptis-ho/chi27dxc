# What each licence covers

The [MIT licence](LICENSE) covers the **code** written for YinzCHI: `index.html`, `app.js`, `styles.css`, `sw.js`,
`manifest.webmanifest`, `scripts/` and `tools/`.
Everything else keeps its own licence:

| Files | Licence | Source |
|---|---|---|
| `data/programme.json`, `data/trends.json`, `data/llm.json`, `data/maps/`, `data/room-positions.json` | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | Programme data and floor maps © ACM CHI (CHI 2023–2026 programme feeds). The room positions are derived from the maps. |
| `data/topics.json` | MIT, like the code | Our own topic list and seed words. |
| `assets/fonts/` | [SIL Open Font License 1.1](assets/fonts/OFL.txt) | Atkinson Hyperlegible Next, Braille Institute |
| `vendor/qrcode.js` | [MIT](vendor/LICENSE-qrcode.txt) | qrcode-generator, © 2009 Kazuhiko Arase |
| `icons.js` and the sidebar icons in `index.html` (the icon shapes) | [MIT](vendor/LICENSE-phosphor.txt) | [Phosphor Icons](https://phosphoricons.com) v2.1.1, © 2023 Phosphor Icons |
| `assets/chi26-logo.webp`, `assets/chi27-logo.png`, the CHImo mascot (also drawn in the app icons: `assets/icon.svg`, `assets/icon-*.png`, `assets/apple-touch-icon.png`) | Not covered by our licences | The CHI logos and the CHImo mascot belong to their owners (ACM and the CHI conference). They are used here only as part of an entry to the CHI 2027 Digital Experience Competition. |

Because the programme data is NonCommercial and ShareAlike, a copy of this repository that includes `data/` can't be
used commercially, and changes to that data must be shared under the same licence.

## Changes we made to the CC BY-NC-SA material

- `data/programme.json`: built from the CHI 2026 programme feed by `scripts/build_data.py`. It keeps only what the app
  uses (sessions, rooms, floors, times, titles, authors, DOIs), leaves out sessions with more than 15 items and talks
  without an abstract, shortens abstracts to 420 characters, and adds word vectors computed from titles and abstracts.
- `data/trends.json`: counts, per year, of the contributions in the CHI 2023–2026 feeds whose title or abstract mentions
  each topic and word (`scripts/build_trends.py`). No titles or abstracts are copied into it.
- `data/llm.json`: short plain-language summaries, questions and openers per session, and a glossary of title words,
  written by Claude Haiku 5.5 (Anthropic) from the programme's titles and abstracts (`scripts/build_llm.mjs`). The app
  labels them as AI-written. They are derived from the programme data, so they keep its licence.
- `data/maps/`: the CHI 2026 floor maps, converted to WebP (quality 82), otherwise unchanged.
- `data/room-positions.json`: where each room's label sits on those maps, read from the images with OCR
  (`scripts/build_room_positions.py`) and corrected by hand where needed.
