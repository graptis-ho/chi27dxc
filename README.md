# CHImo – your lost-and-found guide to CHI

Prototype for the [CHI 2027 Digital Experience Competition](https://chidigitalexperience.org/).

CHImo, the plush donkey who never made it to CHI 2026 in Barcelona, helps newcomers find
their sessions (and, soon, their people) at CHI 2027 in Pittsburgh.

## What works today

- **Animated story** of how CHImo ended up in Pittsburgh.
- **Interests**: pick a few topics to start.
- **Discover**: one session at a time, "Interested" / "Not for me". Rejected sessions never come back and every choice shapes the next suggestion.
- **Surprise me**: a session outside your usual trail that few people saved (crowd numbers are simulated for now).
- **My plan**: saved sessions by day, with a session-hopping suggestion when two overlap.
- **Find my way back**: "I need a break" in My plan. Pick 15 min, 30 min, 1 hour or the rest of the morning/afternoon.
  CHImo then gives one place to rejoin (time, room, floor), always between talks, and lists the talks you'll miss.
  "Catch up later" saves them to **Catch-up reading**. Your choices are remembered:
  - "Keep me on the same floor" (if nothing saved is left on your floor, CHImo suggests a good unplanned session there);
  - "Extra time on top of walking": 0, 5 or 10 min, added to estimated walks of 4 min on the same floor and 8 min to change floor.

  An active break shows a banner ("I'm back early" / "Cancel break") and ends by itself.
  The half-day presets end at the programme's own gaps: lunch, then the evening sessions.
- **Demo clock**: during the conference dates CHImo uses the real time. Otherwise it uses a frozen, clearly
  labelled demo time inside the programme (default: day 2, 11:20). You can change it in My plan, move it with
  "+15 min", or set it with a link such as `?demo=2026-04-14T11:20` (conference local time; invalid values
  are ignored).
- **Trends (topic time machine)**: how your topics and words grew or faded across CHI 2023–2026
  (Hamburg, Honolulu, Yokohama, Barcelona), the fastest-rising words at CHI, and a session to match.
  Shares are the fraction of contributions whose title or abstract mentions a word: a rough signal, not a census.

Everything runs in the browser. No account, no server; choices stay in the visitor's `localStorage`.
The prototype uses the CHI 2026 programme as a stand-in until the CHI 2027 feed is published.

## Run it locally

```
node scripts/serve.js
```

Then open http://localhost:8765. Refresh the page to see your changes.

## Files

| File | What it is |
|---|---|
| `index.html` | Page skeleton |
| `styles.css` | Theme and all animations |
| `app.js` | Story, CHImo drawing, recommendations, plan |
| `data/programme.json` | Compact programme built from the official feed |
| `data/topics.json` | The starter topics and their seed words (shared by the app and `build_trends.py`; order matters for herds and handshake codes) |
| `data/trends.json` | Mentions per year of each topic and word, CHI 2023–2026 |
| `scripts/build_data.py` | Rebuilds `data/programme.json` from a programme feed |
| `scripts/build_trends.py` | Rebuilds `data/trends.json` from the CHI 2023–2026 feeds (reuses `build_data.py`'s tokenizer) |
| `scripts/serve.js` | Tiny local web server |

To rebuild the data from the official feed:

```
python scripts/build_data.py https://chidigitalexperience.org/data/chi2026/latest.json
```

To rebuild the trends (run it after `build_data.py`, because it only keeps words in the programme's vocabulary).
With no arguments it downloads the four official feeds; you can also pass local copies:

```
python scripts/build_trends.py
```

It prints a sanity summary: contributions per year, each topic's share per year, and the top rising and falling words.
Ratios add 5 to every count, so a word that was rare in 2023 can't look 40× bigger. A short, hand-picked list of
academic-writing words ("reshape", "underscore", …) that rise for stylistic reasons is left out (`STYLE` in the script).

## Working together

The repository is private until submission; `main` is the shared base everyone works from.

First time only (you need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/)):

```
git clone https://github.com/graptis-ho/chi27dxc.git
cd chi27dxc
node scripts/serve.js
```

After that:

1. Get the latest version before you start: `git pull`
2. Make your change and check it locally.
3. Save and publish it: `git add -A`, `git commit -m "what changed"`, `git push`

For bigger or riskier changes, work on a branch and open a pull request so someone else can look before it goes live.
Small text fixes can also be made directly on github.com with the pencil icon on any file.

## Credits and licences

- Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0.
- QR codes are drawn with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), vendored in `vendor/qrcode.js`.
- CHImo is the CHI 2026 mascot; it is used here as part of a competition entry.
- Code © 2026 HXI group, UoP, released under the [MIT licence](LICENSE). The programme data in `data/` keeps its own licence (CC BY-NC-SA 4.0).
