# Accessibility and inclusion in YinzCHI

What YinzCHI does for accessibility and inclusion, what we checked, and what is still to check.
Contributors: update it in the same change as any feature it describes.

## Implemented

### Works without a mouse
- Every action is a real `<button>`, link or form control, so it can be reached with Tab and used with Enter or Space.
- "Skip to content" link at the top of every page.
- Discover: ← "Not for me" and → "Interested". Myth or Fact: ← myth, → fact. The shortcuts are ignored in form fields and open dialogs, and holding a key down doesn't repeat them.
  They only work with focus on the card, its two buttons or CHImo's bubble above it (where focus goes after each choice),
  so on the page itself, links, the menu and other buttons the arrows keep their usual job, like scrolling a zoomed page.
- **Undo**: right after "Interested" or "Not for me", an "Undo" button next to CHImo (or Ctrl/⌘+Z) brings the session back,
  so a slip of the finger or key costs nothing. Ctrl/⌘+Z also works with Greek and other non-Latin keyboard layouts.
  There are no single-letter shortcuts (WCAG 2.1.4). The keyboard hints under the card are hidden on touch-only screens.
- **Start over** needs a second tap ("Tap again to forget everything", said out loud too) instead of a browser dialog,
  so all your choices can't be wiped by one slip.
- Swiping a card (Discover, Myth or Fact) is only a shortcut: the same buttons are always there, and a vertical drag still scrolls the page.
  Pinch-zoomed in, one finger moves around the page instead: a card is never rated by a finger that was only panning.
- CHImo's face is a real button ("Ask CHImo for a tip"), and session-type labels are buttons that show their explanation (`aria-expanded`).
- Floor map ("Fly to the room"): arrow keys move the map, + and − zoom, 0 shows the whole floor, Enter goes back to the room.
  If the map image can't load, its "Open the map image" link works with a tap, a click or Enter (the map's keys and drag leave it alone).
  Buttons do all of it (zoom, whole floor, back to the room, and ← ↑ ↓ → to move) for anyone who can't pinch or drag (WCAG 2.5.7).
- A visible 3px focus ring on everything (`:focus-visible`), and on phones `scroll-padding-bottom` keeps a focused control
  above the floating tab bar (WCAG 2.4.11). A short pop-up (a new ribbon, CHImo's journey) can sit over the bottom of the
  page for a few seconds; it stays while the pointer is on it or it has focus, and Escape or a tap puts it away (WCAG 1.4.13).
  A tap on a ribbon or journey pop-up opens that page; on a plain message it only closes, and the page stays where it was.
- Navigation comes before the content in the page, as a single `<nav>` landmark (no extra landmark around it): a tab bar on phones, a sidebar from 900px.
  The sidebar's collapse button says whether the labels are shown (`aria-expanded`), and the choice is remembered.

### Screen readers
- When the view changes, focus moves to the new heading, and the browser tab's title names the page ("My plan · CHImo"),
  so screen-reader users hear where they are. Every page has one `<h1>` with its name (hidden on screen, where CHImo's
  speech bubble or the card says it), and the visible headings follow it as `<h2>` to `<h4>`.
- When a timer refreshes the page (live clock, break banner, the sidebar's "Now" card and herds, the "Right now" strip),
  focus stays on the control you were using. Closing the floor map or the herd sign returns focus to the button that opened it,
  also in Safari (where a tap doesn't focus the button). Removing a session from the plan is read out ("Removed from your plan: …")
  and focus moves to the next "Remove" button (or the one before, after the last), on screen, so you can carry on from there;
  when two sessions clash, each "Remove" button names its session once.
  Removing the last talk from Catch-up reading keeps its heading in place ("All read"), so focus doesn't jump to the top of the plan.
  If Trends can't load (offline on the first visit), focus moves to the message that says so.
  If the app itself can't load (offline on the very first visit, or a download cut short), focus moves to a message that
  says so in plain words, followed by a "Try again" button.
  Starting a break moves focus to where to rejoin ("Rejoin at 11:45 in …"), setting the demo time to the demo clock line,
  and "Show my code" to the Handshake heading next to the code.
  A handshake link opened while the floor map or herd sign is open closes it first, so focus lands on the new page, not behind a dialog.
- Nothing happens silently: "Surprise me" with nothing left to suggest, "Show me a session" in Trends with nothing left,
  a postcard image the phone can't make and a break option that has passed (the page sat open) each say so, on screen and
  out loud. A share that fails (not one you cancel) falls back to saving the image or copying the link.
- Short updates (link copied, break started, ribbon earned) are read out through a polite live region. Updates that happen
  at the same moment ("Saved", then "New ribbon") are read together, so one never cuts off the other. A ribbon earned on the
  spot (a word that finishes a Bingo line, a talk saved for later) is shown and read right away, after what you did, not on the next page.
  While the floor map or herd sign is open, the rest of the page (the live region too) can't be heard, so a message from
  the clock meanwhile (a break ending) waits and is read when the dialog closes.
- Progress is written "2 of 7", not "2/7", which screen readers may read as a date or a fraction.
- Lists are real lists, also in Safari and VoiceOver (which otherwise drop list semantics when the bullets are hidden): `role="list"`
  on the topics, ribbons, timeline, meetups, Bingo card, journey steps and donkey herd.
- The donkey herd is a list under a visible heading ("Your donkey herd (2)"); each donkey is read by name, herd and accessory. The empty "?" places are hidden from screen readers, and the text above says how many are left.
- Trends charts are hidden from screen readers; a data table (year, city, share) with each one carries the same numbers.
  The floor map reports what it's doing in a status message (loading, or that the image didn't load, with a link to open it).
- Links that open a new tab say so ("Open in ACM DL (new tab)").
- Tips, glossary explanations, a new icebreaker card and a donkey joining your herd are also read out through the live region. After a Myth or Fact answer, focus moves to the explanation.
- Tab counters are read with their meaning ("My plan, 6 saved", "Badge, 2 new ribbons", "CHI 101, new"), not as a bare number.
  Badge and CHI 101 only count what's new: the counter clears once you open the page, like a notification.
- Icons in buttons, answers and pop-ups (including the tick on selected chips and the arrow on
  expandable parts) are hidden from screen readers, so a button is read as "Myth", not "x icon, Myth". Where an icon is
  part of a sentence ("a seedling on their herd sign", "the ones with a magic wand tick themselves"), screen readers hear its name instead.
  An arrow inside a sentence is read as a word: "floor change: 1 to 2", "12% in 2016 to 20% in 2026", rooms "A, then B";
  the keys in keyboard hints are read by name ("Left arrow", "Command").
  The interface has no emoji or text symbols (✓, ▸, →): every icon is an SVG, so it looks the same on every phone and never depends on its fonts.
  Icons are drawn in the text colour, so they follow dark mode; in forced colours they keep only their outline, in the system's text colour.
  A Myth or Fact answer starts with "Right." or "Not quite." in words.
- With the sidebar collapsed to icons, every item keeps its name for screen readers, shows it next to the icon on keyboard focus,
  and as a tooltip on hover; Escape hides it. (The herd button's tip reads "… herd, Joining next break", with a pause between the two.) The sidebar still scrolls when it doesn't fit (short laptop screens, large zoom).
- In Discover, the "match" bar is decorative; the same number is written next to it ("In the top 8% of sessions for your interests").
- Repeated buttons have names that tell them apart: "I'll be there" and "I went" say which meetup (day and time), and
  "Show floor map" says which room.
- Buttons that are busy or done ("Saved to your plan", saving the postcard) stay focusable (`aria-disabled`), so keyboard
  focus doesn't jump to the top of the page.
- Pasting a progress code or handshake link that doesn't work, or setting the demo time with the time left empty: the message
  is shown under the field and tied to it (`aria-describedby`), the field is marked invalid, the message is read out and
  focus goes back to the field.
- Tabs mark the current page with `aria-current`. Toggles (topics, "I'll be there", mood) use `aria-pressed`, switches use `role="switch"`, and expandable parts use `aria-expanded`.
- Dialogs have a name: the floor map is named by its floor, and the full-screen herd sign by the herd.
- The story illustrations are decorative and hidden. The story is told in the text next to them.
- The floor map's alt text names the floor, and for rooms whose position on the map is known it says where the room is in words
  ("Room 114 is in the left part of the P1 map. Nearby on the map: 113 and 115."), so the map isn't needed to find it.
- The page language is set (`lang="en"`), and headings and sections are labelled.

### Motion
- Every animation (story, CHImo, confetti, map flights, card flips, CHImo's moods, donkeys hopping in) runs only under `prefers-reduced-motion: no-preference`. With reduced motion the app still works and shows the same information; CHImo's moods become still poses (ears up or down).
- **Calm mode** (a switch on the story's first screen and on the Badge page) pauses every animation from inside the app,
  for people who don't know about, or don't want to change, the system setting (WCAG 2.2.2). It is remembered.

### Touch and vision
- Touch targets are at least 24px (WCAG 2.5.8) and most are 40–54px: main buttons 48px, phone tabs 54px.
  Small session-type labels keep their size but have a 44px tap area.
- Pinch-zoom always works, also on cards you can swipe (`touch-action: pan-y pinch-zoom`); a second finger cancels the swipe.
  With the floor map open, only the map itself takes the pinch; the dialog's text can still be zoomed.
- On touch screens the Myth or Fact card's text can be selected with a long press (for Speak Selection or Translate);
  swiping still works.
- Body text is set in `rem`, so it follows the browser's text-size setting, not only page zoom.
- Text fields use at least 16px text, so iOS doesn't zoom the whole page when one gets focus.
- **Large text and zoom**: checked at 200% (page zoom on a 375px phone = 188px wide) on every page, the full-screen herd sign
  and the floor map included, with no sideways scrolling: a long herd name wraps, and the map's arrow buttons wrap.
  Layout breakpoints that matter for this are in `em`, so they also follow the browser's text-size setting: the tab bar then shows icons only
  (each tab keeps its name for screen readers), CHImo moves above his speech bubble, and long words wrap.
- CHI Bingo squares on narrow phones show whole words instead of hyphenating every line.
- Colour is never the only signal: herds have an icon as well as a colour, saved/done states also show text, ticked Bingo
  squares and pressed chips show a tick or a filled icon ("Open to chat" gets a ring around its green dot), and in Trends
  every bar is labelled with its year, so the highlighted one is also the last, 2026.
- Contrast meets WCAG AA and is checked by `node scripts/check_contrast.js`: text ≥ 4.5:1, control borders and focus rings ≥ 3:1. That covers the theme colours, the 9 herd colour pairs (each of the 17 herds also has its own icon), every ribbon, every session-type tag and the frosted tab bar over white and black content. Small text on coloured doors and herd buttons is
  drawn at full opacity (90% would drop some of it just under 4.5:1). The focus ring is blue in light mode and gold in dark mode,
  gold on the navy break banner, and on a herd sign it takes the sign's text colour, which stands out on every herd colour.
  The "New" dot on the tab bar has a ring in the text colour, so it stands out (≥ 3:1) against the bar.
- Unselected chips have a visible border (≥ 3:1), so you can see they are buttons.
- The page background is plain, so no text sits on a pattern.
- Dark mode follows the system setting (`prefers-color-scheme`), and every theme pair is checked in light and in dark.
  The QR code, floor maps and paper badge stay light so they read and scan the same.
- Text is set in Atkinson Hyperlegible Next, designed by the Braille Institute so similar characters (I l 1, O 0) are easy to tell apart.
  It is self-hosted (no request to a font service) and falls back to the system font.
- Phone tab labels are always visible under the icons, not hidden behind a menu (except with very large text, see above),
  and never cut short with "…". With wider letter and word spacing (WCAG 1.4.12) a long label wraps onto a second line
  (hyphenated where the browser can) instead of running into the next tab.
  "New" on the CHI 101 tab is a dot on phones, so it never covers the next tab.
- The tab bar and header respect the phone's safe areas (`viewport-fit=cover` + `env(safe-area-inset-*)`): the bar sits above
  the home indicator and its first and last labels stay clear of rounded screen corners, also as a Home Screen app.
  Large iPhones in landscape get the sidebar layout, and it moves clear of the notch or Dynamic Island and the home indicator too,
  also with the sidebar collapsed to icons and on short screens. The break banner and the footer keep clear of the side notch as well.
  On phones the tab bar is a floating card with a gap around it, so it's never mistaken for part of the browser's own toolbar.
  It is lightly frosted (88% colour + blur): its labels still meet AA (≥ 4.75:1) over any content, white or black, in light and
  dark. With "Increase Contrast" turned on (`prefers-contrast: more`), or in browsers without blur, the bar is solid.
  It also asks for "Reduce Transparency" (`prefers-reduced-transparency`), which Chrome supports; Safari may not report it yet.
- **Windows High Contrast** (forced colours): switches, the current tab, selected chips and ticked Bingo squares get a system
  outline or colour, since their usual fill disappears there; when they have keyboard focus, a thicker ring in the text colour
  shows it. Progress dots, the "new" dot, the match and journey bars keep a system colour, Trends bars are drawn in the text
  colour (the latest year in the highlight colour), and the QR code stays black on white.
- Expandable parts ("Read more", "Plan B", meetups by day) show an arrow that turns when they open, in every browser.
  "Read more" and "N talks here" are drawn as outlined buttons, so it's clear they can be tapped.

### Inclusive by design
- **In plain words**: a two-sentence summary of each session in everyday English, the field words in its titles explained, and a question to ask the authors. Written ahead of time from public abstracts by Claude Haiku, labelled as AI-written, and read out through the live region when opened. The button says whether it is open (`aria-expanded`), and the note can be selected without swiping the card. Each field word is listed once ("visualization", not also "visualizations"). On a phone, notes and type explanations inside a My plan stop leave out CHImo's face, so the text keeps enough width to read. No AI request is made from the visitor's device.
- **No account, no personal data.** Everything stays in the visitor's `localStorage`. The handshake code holds topics, herd, saved sessions, today's mood and the first-CHI marker, never a name or contact details.
  A Content Security Policy only lets the page load files from its own site, and links send no referrer.
  If the browser won't let CHImo save (some privacy settings, or full storage), it says so once, in a pop-up and in place
  of "Your choices stay on this device." at the bottom, instead of losing everything quietly when the page closes.
  Open in two tabs (a handshake link often opens a new one), CHImo keeps them in step, so one tab never writes over what the other saved.
- **Works offline and installs like an app.** After the first visit everything (programme, floor maps, font) is saved on the phone,
  so CHImo keeps working when the conference Wi-Fi doesn't. "Add to Home Screen" gives it its own icon and full screen.
  On iPhone the Home Screen app can't see Safari's data, so "Copy my progress" / "Bring my progress" carry it over
  with a code through the clipboard (a "Paste" button, or paste by hand into a labelled field). Nothing leaves the phone.
  The same goes for a handshake: a scanned code opens in Safari, which offers "Copy this link for the app"; it is then
  pasted in the app's Meet ("Got someone's link instead?").
- **Today I'm…** Open to chat (a green dot), Happy to listen (an ear) or Recharging (a low battery): on the herd sign, in the sidebar and in the handshake, for people who find small talk tiring. The other person also gets a hint ("keep it short and sweet").
- **First CHI** (a sprout icon), only if you choose it: on the herd sign and badge, so first-timers can find each other. You can turn it off in Meet.
- **Change my topics** (in Discover, Meet and Trends) changes your topics, and so your suggestions and herds, any time,
  without "Start over": saved sessions, ribbons and handshakes stay. One topic always stays picked.
- **CHI 101**: Myth or Fact explains unwritten rules (leaving between talks is fine, asking questions as a student is fine), and every session type is explained in plain language, so nobody needs to already know the culture.
- **Icebreakers** give people who are shy or new a first sentence to say, built from what you have in common.
- **Less to read at once on phones**: a "Right now" strip answers "where do I go?" without scrolling; Meet opens on the next meetup and folds the rest; the demo clock is one line with its explanation behind "What's this?"; onboarding plays 3 quiz cards instead of 8.
- **Gentle route**: for people with low energy, chronic illness or who find moving between floors hard. One room per time slot, fewer floor changes, a rest every two hours, no "slip out between talks". It's a real switch (`role="switch"`, `aria-checked`), and CHImo suggests it when you set "Recharging".
- **All your herds are visible**, not only the first: in the sidebar the herd you're joining comes first ("Joining next break") and the others are buttons named "Join … herd at the next break" (their name also shows on focus and hover when the sidebar is collapsed to icons). Meet lists them with their meeting spots. On shorter laptop screens the sidebar tightens so they fit without scrolling.
- **Plan B for an empty meetup**, so nobody is left waiting alone: an opener for someone else standing alone, or the nearest session on the herd's topic (never one you said "Not for me" to).
- **CHImo's journey** is not timed and can be done in any order. Its map has a text alternative that says where CHImo is ("near the Azores, step 2 of 7"), and the same steps are a plain list with a "Go" button each.
- **CHI Bingo** squares are toggle buttons (`aria-pressed`). Squares that tick themselves are plain list items that say "done" or "ticks itself" to screen readers. Each square also says where it is ("row 2, column 3"), since a line wins. Focus stays on the square you pressed.
- **Postcard** preview has a full text alternative (sessions, ribbons, donkeys, topics, herd, Bingo sticker), and saving falls back from Share to a plain download.
- **Herds** give people who come alone a fixed place and time to find others with the same interests, without having to sign up.
- **Missions** (shown as ribbons on the Badge page) break networking into small, optional steps ("Nobody has to be brave alone").
- **Find my way back** makes taking a break normal: pick how long you need, and CHImo tells you where to rejoin and saves the talks you'll miss for later.
  Each stop on the plan says whether you'll miss all of it or only part of it.
- **Surprise me** shows sessions few people saved, so smaller communities get seen too.
- **Transparent suggestions**: "Why this?" names the matching words, and Trends explains how its numbers are made, so nothing feels like a black box.


### Handshake and herd (5 December 2026)
- **Scan and be scanned back**: right after a scan, the page shows your own code under a heading ("Your turn: let them scan
  you back"); the QR code has a name, and "Copy my reply link" does the same without a camera. The other phone says
  "Handshake complete" on screen and through the live region.
- **Each donkey in your herd is a button** ("Strip, AI & LLMs herd, a plush donkey with a flower. Show what you share").
  It opens a native modal dialog named by the donkey's name, which closes with Escape or "Close" and gives focus back to the donkey.
  "Both ways" is written in text, not shown only as a mark.
- **Logo**: "Yinz!CHI" is hidden from screen readers, which hear the name "YinzCHI" instead of an exclamation mark.
  The "!" is a deeper gold in light mode (4.1:1) and the CHI 2027 gold in dark mode, and the system text colour in forced colours.
  "Yinz is Pittsburgh for “you all”" is written at the bottom of every page.

### Review fixes (4 December 2026)
- Short messages that have no page of their own ("Keep at least one topic", "That option has passed") stay on screen for
  at least 8 seconds, longer for longer text, because keyboard and magnifier users can't reach the pop-up to keep it open (WCAG 2.2.1).
- The Catalan words in CHImo's story ("burrito", "barretina") are marked `lang="ca"` (WCAG 3.1.2).
- Growth in Trends is written "2.3 times", and Bingo's "×2" is read as "2 times", instead of a "multiplication sign".
- The progress-code field shown when there is no clipboard gets a visible label (WCAG 3.3.2).
- The herd name at the top of Meet is a heading, so the page's main block can be reached by heading navigation.
- The mood buttons in the expanded sidebar (icon only) show their name on keyboard focus.
- Placeholder text uses the checked muted colour instead of the browser's default grey (WCAG 1.4.3).

## Checked
- 200% zoom and large text on every page (see "Touch and vision").
- 4 December 2026: every page at 320 px wide (no sideways scrolling, every control named and at least 24 × 24 px, one h1, no skipped heading levels, no duplicate ids), and the floor map closing with Escape and returning focus.
- Every page's accessibility tree: every button and control has a name, no images without a text alternative,
  no duplicate ids, every `aria-labelledby` / `aria-controls` points to something that exists, headings in order, no buttons inside buttons.

## Still to check
- Full pass with VoiceOver (iOS) and TalkBack (Android) on real phones. The iOS Simulator has no VoiceOver, so this needs a real phone.
- Windows High Contrast on a real Windows machine (the forced-colours styles were written from the spec, not seen).
- Safari on a Mac, and an app added with Safari's "Add to Dock".
- The scan-back handshake on two real phones (so far tested in two browsers with separate storage).
- Testing with disabled attendees: everything above was checked by the team and by tools, not yet with the people it is for.
- Other languages: the interface is in English only. The "In plain words" notes help non-native speakers, but a translated interface is planned, not built.
