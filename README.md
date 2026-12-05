# YinzCHI – find your people at CHI, with CHImo

(The logo writes it **Yinz!CHI**. *Yinz* is Pittsburgh for “you all”.)

Prototype for the [CHI 2027 Digital Experience Competition](https://chidigitalexperience.org/).

CHImo, the plush donkey who never made it to CHI 2026 in Barcelona, helps newcomers find
their sessions and their people at CHI 2027 in Pittsburgh.

**Live demo:** https://graptis-ho.github.io/chi27dxc/ (made for phones; on a computer it gets a sidebar).

**Browser support:** current Safari (iOS 15.4 and later, macOS), Chrome and Edge (desktop and Android) and Firefox.
It can be added to the home screen or installed as an app, and works offline after the first visit.

## Try it in 2 minutes

1. Watch the short story (or "Skip the story") and say whether it's your first CHI (first-timers then play 3 cards of **Myth or Fact**).
2. Pick two or three topics. **Discover** shows one session at a time: "Interested", "Not for me" (or swipe, or ← / →).
   Tap "Why this?" to see why it was picked. Changed your mind? "Undo" (or Ctrl/⌘+Z).
3. **My plan**: tap "Show floor map" on a session to fly to its room. Try "I need a break" and see where to rejoin.
4. **Meet**: hold up your herd sign, and look at the QR handshake code. On a second phone, scan it to see what you
   have in common (or copy the link and paste it in "Got someone's link instead?").
5. **Badge** and **CHI 101**: your ribbons, the postcard, CHI Bingo and the programme words explained.

The prototype runs on a frozen demo clock inside CHI 2026 (labelled at the top); `?demo=2026-04-14T11:20` sets another time.

## Privacy

No account and no server: the app is a set of static files. Everything you choose stays in your browser's `localStorage`
on your device. The page only talks to its own site (enforced by a Content Security Policy), so no analytics,
fonts or images come from anywhere else. A handshake code (QR or link) holds only what it says on screen: a random id,
your herd and topics, the sessions you saved, today's mood and whether it's your first CHI. No name or contact details.
It goes straight to the person who scans it, inside the link, never through a server; their phone keeps it so that
tapping your donkey later shows what you share. Everything stays until "Start over" or until the site's data is cleared
in the browser. The site is hosted on GitHub Pages, so GitHub keeps ordinary web-server logs (such as IP addresses)
under its own privacy statement; the team has no access to them.

## What's simulated

- The programme is CHI 2026's (CHI 2027's isn't out yet), and the clock is frozen inside it outside the conference dates.
  It leaves out sessions with more than 15 items (poster halls, video loops) and talks without an abstract.
- Talk times inside a session are estimated: the feed only has session times, so each session is split evenly in programme order.
- Rooms and floor maps are the CHI 2026 venue's. The room pins were read from the map images with OCR; a room without one
  opens on its whole floor. Walking times are estimates: 4 min on the same floor, 8 min to change floor.
- "Few people have saved this one" on Surprise me uses made-up crowd numbers.
- Herd meetup spots are invented (a few spots around the venue, some shared by several herds); at a real CHI they would
  come from the organisers.
- Handshakes are real, but there are no other users yet: try it with two phones or two browsers.
- The "In plain words" notes are AI-written from the abstracts (see [AI tools used](#ai-tools-used)), so they may miss nuance.

## What works today

- **Animated story** of how CHImo ended up in Pittsburgh.
- **First CHI?** After the story, CHImo asks. First-timers play a quick round of **Myth or Fact** (3 cards about how CHI
  works: session hopping, the hallway track, saying hi), earn the Culture-savvy ribbon and get a sprout icon on their herd sign and badge.
  All 8 cards are in CHI 101.
- **Right now**: at the top of Discover and My plan on phones (in the sidebar on wide screens): the clock, where you are
  or go next ("Next: Room 114 · P1, in 12 min"), or your break, and when and where your herd meets next.
- **CHImo's journey to Pittsburgh** (before CHI): 7 small steps (pick topics, play Myth or Fact, save 3 sessions,
  skim an abstract, learn 3 programme words, practise an opener, hold up your herd sign). Each one sails CHImo one stop
  further across the same Atlantic map as the story, with a countdown to CHI 2027. Nothing is timed; the Voyager ribbon
  waits in Pittsburgh. A slim progress line sits at the top of Discover until he arrives.
- **CHI Bingo** (CHI 101): a 4×4 card of moments every CHI regular knows ("more of a comment than a question", a live
  demo that doesn't work…). Squares with a magic-wand icon tick themselves from what you do in the app. A full line earns the Bingo! ribbon
  and a sticker on your postcard.
- **In plain words** (on Discover cards and My plan stops): two short sentences on what a session is about, a question you
  could ask the authors, and the field words in its titles explained. Written once, before the conference, by Claude Haiku
  from the public titles and abstracts (`scripts/build_llm.mjs` → `data/llm.json`) and labelled as AI-written. The app makes
  no AI requests: without the file there's simply no button. The same file gives handshake icebreakers about the sessions
  two people both saved.
- **CHI 101**: Myth or Fact again, plain-language explanations of every session type and of "P1 · Room 114", and survival tips.
  Tapping the coloured type label on any session explains it in place.
- **CHImo reacts**: ears up when you save a session, down when you skip one, a hop when you earn a ribbon or meet someone.
  Tap his face anywhere for a tip.
- **Interests**: pick a few topics to start. "Change my topics" (in Discover, Meet and Trends) changes them any time;
  your saved sessions, ribbons and handshakes stay.
- **Discover**: one session at a time, "Interested" / "Not for me" (buttons, ← / →, or swipe the card). Rejected sessions never come back and every choice shapes the next suggestion.
  "Undo" next to CHImo (or Ctrl/⌘+Z) right after a choice brings the session back.
  "Why this?" shows the words that matched and how the session ranks against all sessions for your interests.
- **Surprise me**: a session outside your usual trail that few people saved (crowd numbers are simulated for now).
- **My plan**: saved sessions by day, with a session-hopping suggestion when two overlap.
- **Gentle route** (switch in My plan, suggested when you're "Recharging"): one room per time slot (no hopping),
  the session on your current floor when two are close, a rest suggestion after two hours of talks without a 30-minute
  gap, and walking hints without rushing ("coming in after the first talk is fine").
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
- **Fly to the room**: "Show floor map" opens a zoomable map (drag, pinch, scroll wheel, buttons or keyboard).
  It flies to the room you tapped and marks it with a pin, and a sentence says where the room is
  ("Room 114 is in the left part of the P1 map. Nearby on the map: 113 and 115.").
  Rooms without a known position open on the whole floor. With "reduce motion" on, the map jumps
  instead of flying and the pin doesn't pulse.
- **Several herds**: you're in one herd for every topic you picked. They all meet at every break, at a few spots around the venue (some side by side),
  so Meet shows the herd you're joining next and "Your other herds meet at the same time" (with their spots and a
  "Join this one" button). The sidebar lists them all: the one you're joining in its colour, the others as chips.
  The herd sign, your handshake code and Plan B follow the herd you're joining.
- **Meet**: your herd (people into the same topic, meeting at the same spot every break), the herd sign,
  herd meetups in every break of the paper programme, and the QR handshake. The page opens on what matters at a break:
  your herd's next meetup ("in 25 min · the Entrance Hall"), the sign, "Show my code" and today's mood. All meetups and
  how herds work are folded away below.
  - **Nobody there? Plan B**: what if nobody else from your herd uses the app? Keep the sign up for 5 minutes, then say hi
    to someone else standing alone (with an opener ready), or go early to the session closest to your herd's topic right
    after the break, because that's where your herd's people will be. A herd of one still has somewhere to go.
  - **Today I'm…** Open to chat (a green dot), Happy to listen (an ear) or Recharging (a low battery): shown on your herd sign and in the sidebar,
    and carried in your handshake code so the other person knows how to approach you.
  - **Donkey herd**: every handshake brings a plush donkey (fur, accessory and name come from the other person's
    random code; the shirt is their herd colour).
    Tap a donkey to see what you share with that person (topics, sessions you both saved, both at your first CHI)
    and one session from their trail. It comes from the code they showed you, kept on your phone only; handshakes
    from before this change don't have it, and scanning them again fills it in.
  - **Icebreakers**: after a handshake, a deck of questions built from what you share (same sessions, same topics,
    both first-timers), then general openers. "Standing alone?" deals openers before you've met anyone.
  - Handshake codes are `v2~uid~herd~topics~likes~flags` (flags: `f` first CHI, `l` listen, `r` recharging).
  - **Scan and be scanned back**: right after you scan someone, CHImo shows your own code with "Your turn: let them scan
    you back". That code ends with their id (`v2~…~flags~<their uid>`), so when they scan it their phone says
    "Handshake complete" and marks you "Both ways" in their donkey herd. Two scans, no server: each phone only ever reads
    the other's code. The first phone can't know the second scan happened; the two people see it happen.
    `v1` links still work. On iPhone a scanned code opens in Safari, which offers "Copy this link for the app"; paste it in the app's Meet → "Got someone's link instead?".
- **Badge**: a CHI-style badge with a ribbon for every mission you complete.
- **Calm mode** (first story screen and Badge): pauses all of CHImo's animations, for anyone who finds movement distracting,
  without changing the system's "reduce motion" setting.
- **Your CHI postcard** (on the Badge page): a keepsake for after the conference, with the sessions you picked, your ribbons,
  topics, herd and donkey herd. Drawn as SVG on the device and saved or shared as a 1080×1350 PNG; nothing is uploaded.
- **Trends (topic time machine)**: how your topics and words grew or faded across CHI 2023–2026
  (Hamburg, Honolulu, Yokohama, Barcelona), the fastest-rising words at CHI, and a session to match.
  Shares are the fraction of contributions whose title or abstract mentions a word: a rough signal, not a census.
- **Layout**: a tab bar on phones (Discover, My plan, Meet, CHI 101, Badge, Trends); from 900px a sidebar with a "Now" card
  (current or next stop, or your break) and your "Today I'm…" status, collapsible to icons. Light and dark mode follow the system setting.
  The Badge and CHI 101 tabs show only what's new, and clear once you open them.
- **Works offline, installs like an app**: after the first visit, `sw.js` keeps a copy of everything (programme, floor maps,
  font, logos) on the device. It asks the network first, so a new version shows up on the next visit, and falls back to the saved copy
  when the network fails or takes more than 3 seconds. `manifest.webmanifest` lets people add CHImo to their home screen.
- **Move your progress**: on iPhone a Home Screen app keeps its own storage, apart from Safari, so it would start empty.
  In Safari, Badge shows "Use CHImo as an app" with a **Copy my progress** button; in the Home Screen app, the story and
  Badge offer **Bring my progress** (paste). The code (`CHIMO-MOVE-1:…`) is the saved state, checked field by field
  when it's read back. It only goes through the clipboard: no server. Android shares storage with Chrome, so it isn't needed there.
- **Several tabs**: open in two tabs (a handshake link often opens a new one), CHImo keeps them in step. What one tab saves,
  the other picks up, instead of writing over it later.

Accessibility and inclusion features, done and planned, are listed in [ACCESSIBILITY.md](ACCESSIBILITY.md).

Everything runs in the browser. No account, no server; choices stay in the visitor's `localStorage`.
The prototype uses the CHI 2026 programme as a stand-in until the CHI 2027 feed is published.

## Run it locally

```
node scripts/serve.js
```

Then open http://localhost:8765. Refresh the page to see your changes. The local server serves the app from `/`;
the live site is in a subfolder (`/chi27dxc/`), so check the GitHub Pages link once after publishing.
The server only answers to `localhost` and `127.0.0.1`. The iOS Simulator works as is; for the Android emulator, run
`adb reverse tcp:8765 tcp:8765` and open http://localhost:8765 in it (its own `10.0.2.2` address is refused on purpose).

To try the QR handshake on two real phones before the site is public, run `node scripts/serve.js --lan` and open the
address it prints (`http://<this computer's Wi-Fi address>:8765`) on the computer and on both phones, all on the same Wi-Fi.
It serves the app to any device on that private network (not the internet), so use it on a home or office Wi-Fi you trust,
not conference or hotel Wi-Fi, and stop it with Ctrl+C afterwards. Over plain `http` from a network address, browsers hide
copy/paste and installing the app; scanning the code with the phone's camera works. `--lan` can't be combined with `--dev`.

## Files

| File | What it is |
|---|---|
| `index.html` | Page skeleton |
| `styles.css` | Design tokens (light and dark), layout and all animations |
| `app.js` | Story, CHImo drawing, recommendations, plan |
| `data/programme.json` | Compact programme built from the official feed |
| `data/topics.json` | The starter topics and their seed words (shared by the app and `build_trends.py`; order matters for herds and handshake codes) |
| `data/trends.json` | Mentions per year of each topic and word, CHI 2023–2026 |
| `data/llm.json` | AI-written plain-language notes per session and a small glossary (`scripts/build_llm.mjs`); optional |
| `scripts/build_llm.mjs` | Writes `data/llm.json` with Claude Haiku 5.5; needs `npm install` and a key in the environment |
| `scripts/build_data.py` | Rebuilds `data/programme.json` from a programme feed |
| `scripts/build_trends.py` | Rebuilds `data/trends.json` from the CHI 2023–2026 feeds (reuses `build_data.py`'s tokenizer) |
| `data/room-positions.json` | Where each room's label is on its floor map (percent of width/height), keyed by map image id; `manual` entries win over `ocr` |
| `data/maps/` | Self-hosted copies of the floor maps (WebP); the app only loads these (the CSP blocks other sites) |
| `scripts/build_room_positions.py` | Reads room labels on the floor maps with OCR and writes the `ocr` part of `data/room-positions.json` |
| `tools/mark-rooms.html` | Developer tool to fix or add room positions by hand (not linked from the app) |
| `scripts/serve.js` | Tiny local web server (`--dev` lets the marking tool save) |
| `scripts/check_contrast.js` | Checks WCAG AA contrast of the theme tokens (light and dark), herd, ribbon and session-type colours |
| `assets/fonts/` | Atkinson Hyperlegible Next (variable WOFF2) and its OFL licence |
| `sw.js` | Service worker: offline copy of the app, network first |
| `manifest.webmanifest` | Name, colours and icons for "Add to Home Screen" |
| `assets/icon.svg` | App icon (CHImo); `icon-512.png`, `icon-192.png`, `icon-512-maskable.png` (Android) and `apple-touch-icon.png` are made from it |
| `scripts/build_icons.js` | Rebuilds the PNG icons from `assets/icon.svg` with headless Chrome (set `CHROME=/path/to/chrome` if it's somewhere else) |
| `assets/chi27-logo.png`, `assets/chi26-logo.webp` | CHI 2027 and CHI 2026 logos (CHImo's shirt, the story's parcel) |
| `vendor/qrcode.js` | QR code drawing, vendored (licence in `vendor/LICENSE-qrcode.txt`) |
| `icons.js` | The icons the app uses (herds, buttons, route, ticks and arrows), Phosphor duotone, copied from Phosphor Icons; drawn by `icon()` in `app.js`, coloured in `styles.css`. The sidebar icons are the same set, inline in `index.html` (licence in `vendor/LICENSE-phosphor.txt`) |
| `ACCESSIBILITY.md` | Accessibility and inclusion features, implemented and planned |
| `LICENSE` | MIT licence for the code |
| `NOTICE.md` | Which licence covers which files (code, programme data, font, QR library, logos) |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |

After changing any colour, run `node scripts/check_contrast.js`; it exits with an error if a pair fails WCAG AA.

**Every deploy:** bump the number in `CACHE` in `sw.js` (e.g. `chimo-v12` → `chimo-v13`), so phones swap the whole saved copy at once
instead of mixing old and new files. When you add a file the app needs offline (a new data file, image or font),
also add it to `CORE`. Floor maps listed in the programme are picked up on their own. Only caches named `chimo-…` are
ever deleted, so other apps on the same GitHub Pages domain keep theirs.

`index.html` has a Content Security Policy: the page may only load scripts, styles, images and data from its own site.
Keep all code in `.js` files (no inline `<script>` or `onclick=`); anything from another site has to be copied into the repo.

The Python scripts need Python 3.9 or newer and nothing else (the OCR step below also needs Pillow).
To rebuild the data from the official feed:

```
python3 scripts/build_data.py https://chidigitalexperience.org/data/chi2026/latest.json
```

On Windows, run `pip install tzdata` once first: Python there has no time-zone database, and the script would stop with "unknown time zone in the feed".

To rebuild the trends (run it after `build_data.py`, because it only keeps words in the programme's vocabulary).
With no arguments it downloads the four official feeds; you can also pass local copies:

```
python3 scripts/build_trends.py
```

It prints a sanity summary: contributions per year, each topic's share per year, and the top rising and falling words.
Ratios add 5 to every count, so a word that was rare in 2023 can't look 40× bigger. A short, hand-picked list of
academic-writing words ("reshape", "underscore", …) that rise for stylistic reasons is left out (`STYLE` in the script).

### Plain words with Claude Haiku (`data/llm.json`)

`scripts/build_llm.mjs` asks Claude Haiku 5.5 (low effort, one request per session) for a plain-language summary, a
question for the authors and a conversation opener, plus one request for a glossary of field words in the titles.
Only public titles and abstracts are sent. It runs on a team member's computer, never in the app, and costs a few cents
for the whole programme. It resumes where it stopped, so run it again after an error or a new programme.

Once: `npm install --save-dev @anthropic-ai/sdk zod` (only for this script; the app needs no packages).
The key goes in the terminal, never in a file or in git (some keys go in `ANTHROPIC_AUTH_TOKEN`):

```
$env:ANTHROPIC_API_KEY = "…"           # Windows PowerShell
export ANTHROPIC_API_KEY="…"           # macOS / Linux
node scripts/build_llm.mjs --dry       # what would be sent and what it costs, no API call
node scripts/build_llm.mjs --limit 5   # try 5 sessions, read them in data/llm.json
node scripts/build_llm.mjs             # everything (and the glossary)
```

After a new `data/llm.json`, bump `CACHE` in `sw.js` like after any other change.

### Room positions on the floor maps

The programme feed only says which floor a room is on, so positions are read from the map images.
This is a one-off job per set of maps (new maps get new ids and simply start without pins). When the maps change,
run it with `--save-maps`: the app only shows the copies in `data/maps/`.

One-time setup (macOS; on Windows/Linux install Tesseract from https://tesseract-ocr.github.io/tessdoc/Installation.html):

```
brew install tesseract
python3 -m venv ~/.venvs/chimo-ocr          # a throwaway virtualenv, outside the repo
~/.venvs/chimo-ocr/bin/pip install pillow
```

Then:

```
~/.venvs/chimo-ocr/bin/python scripts/build_room_positions.py --dry-run     # report only
~/.venvs/chimo-ocr/bin/python scripts/build_room_positions.py --save-maps   # write positions + self-hosted maps
```

On Windows the virtualenv's programs are in `Scripts\` instead of `bin/` (e.g. `%USERPROFILE%\.venvs\chimo-ocr\Scripts\python`).
`--dry-run` changes nothing in the repo; the maps it downloads are kept in the gitignored `data/raw/maps/`.

The report lists, per floor, the rooms found by OCR, the rooms placed in total (including manual ones), the rooms
still missing, and other labels it saw. It only ever rewrites the `ocr` sections. If a map image changes while it
has manual positions, the script leaves that map as it was, still updates the others, and exits with code 2 until
you check them and rerun with `--force`.

To fix or add positions by hand, run `node scripts/serve.js --dev` and open
http://localhost:8765/tools/mark-rooms.html. Pick a floor and a room, then click the room's label on the map.
You can drag the pin, or nudge it with the arrow keys (Shift for bigger steps). Then press "Save".
"Download JSON" works without `--dev`; replace `data/room-positions.json` with the downloaded file.

**Security of `--dev`.** The save endpoint (`PUT /dev/room-positions`) only exists when the server is started with
`--dev`. The server only listens on 127.0.0.1. The endpoint:
- only writes `data/room-positions.json`, a fixed path that is never taken from the request;
- refuses other hosts and origins, which blocks DNS rebinding and other websites;
- refuses non-JSON content types and bodies over 200 KB;
- validates every field (map ids, room names, 0–100 % positions, no unknown keys);
- writes a rebuilt, validated copy atomically, never the raw request.

Never run `--dev` on a shared or public server.

## Contributing

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 18 or newer (no install step, no dependencies):

```
git clone https://github.com/graptis-ho/chi27dxc.git
cd chi27dxc
node scripts/serve.js
```

Make changes on a branch (or a fork) and open a pull request, so someone else can look before it goes live.
Before you open it, check the page at 320px wide and with a keyboard, and run `node scripts/check_contrast.js`.
Small text fixes can also be made directly on github.com with the pencil icon on any file.

## AI tools used

- **Claude Haiku 5.5** (Anthropic) wrote the "In plain words" notes, the questions, the openers and the glossary in
  `data/llm.json`, once and outside the app, from the programme's public titles and abstracts (`scripts/build_llm.mjs`).
  The app labels them as AI-written.
- **Claude Code** (Anthropic) helped the team write and review the code.
- The app itself makes no AI requests: nothing a visitor does is sent to an AI service.

## Credits and licences

- Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0.
- Floor maps © ACM CHI, from the CHI 2026 programme feed (files.sigchi.org), licensed under CC BY-NC-SA 4.0.
  The copies in `data/maps/` are converted to WebP (quality 82), unchanged otherwise. Room positions in `data/room-positions.json`
  are derived from them under the same licence.
- [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) by the Braille Institute,
  licensed under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`). Self-hosted, so no visitor data goes to a font service.
- QR codes are drawn with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), vendored in `vendor/qrcode.js` (licence in `vendor/LICENSE-qrcode.txt`).
- Icons from [Phosphor Icons](https://phosphoricons.com) v2.1.1 (MIT licence), vendored in `icons.js` and `index.html` (licence in `vendor/LICENSE-phosphor.txt`). Self-hosted, no icon CDN.
- Build-time tools, never used by visitors: [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) and
  [Pillow](https://python-pillow.org) (room positions on the floor maps), headless Chrome (rendering the app icons from SVG),
  and the [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) with [zod](https://zod.dev) (`scripts/build_llm.mjs`).
- CHImo is the CHI 2026 mascot; it is used here as part of a competition entry.
- Code © 2026 HXI group, UoP, released under the [MIT licence](LICENSE). The programme data in `data/` keeps its own licence (CC BY-NC-SA 4.0); `data/topics.json` is ours, under MIT.
  [NOTICE.md](NOTICE.md) lists which licence covers which files.
