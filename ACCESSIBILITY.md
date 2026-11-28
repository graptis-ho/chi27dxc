# Accessibility and inclusion in CHImo

A running list for the team and for the submission form's "Accessibility features (implemented and planned)" field.
Update it in the same commit as any change that adds, changes or removes one of these features.

## Implemented

### Works without a mouse
- Every action is a real `<button>`, link or form control, so it can be reached with Tab and used with Enter or Space.
- "Skip to content" link at the top of every page.
- Discover: ← "Not for me" and → "Interested". The shortcut is ignored in form fields and open dialogs, and holding a key down doesn't repeat it.
- Floor map ("Fly to the room"): arrow keys move the map, + and − zoom, 0 shows the whole floor, Enter goes back to the room. Buttons do the same for anyone who can't pinch or drag.
- A visible 3px focus ring on everything (`:focus-visible`).
- Navigation comes before the content in the page, as a single `<nav>`: a tab bar on phones, a sidebar from 900px.
  The sidebar's collapse button says whether the labels are shown (`aria-expanded`), and the choice is remembered.

### Screen readers
- When the view changes, focus moves to the new heading, so screen-reader users hear where they are.
- When a timer refreshes the page (live clock, break banner), focus stays on the control you were using.
- Short updates (link copied, break started, ribbon earned) are read out through a polite live region.
- Handshakes are a real list under a visible heading ("Your handshakes (2)"), and each one is read as "Someone from the … herd".
- Tab counters are read with their meaning ("My plan 6 saved", "Badge 3 ribbons"), not as a bare number.
- With the sidebar collapsed to icons, every item keeps its name for screen readers and shows it as a tooltip.
- In Discover, the "match" bar is decorative; the same number is written next to it ("Closer to your interests than 92% of sessions").
- Tabs mark the current page with `aria-current`. Toggles (topics, "I'll be there", herd) use `aria-pressed`, and expandable parts use `aria-expanded`.
- The story illustrations are decorative and hidden. The story is told in the text next to them.
- The floor map's alt text names the floor and says where the room is in words ("Look for Room 114…"), so the map isn't needed to find it.
- The page language is set (`lang="en"`), and headings and sections are labelled.

### Motion
- Every animation (story, CHImo, confetti, map flights) runs only under `prefers-reduced-motion: no-preference`. With reduced motion the app still works and shows the same information.

### Touch and vision
- Touch targets are at least 44px, and main buttons 48px.
- Colour is never the only signal: herds have a symbol as well as a colour, and saved/done states also show text or a tick.
- Contrast meets WCAG AA and is checked by `node scripts/check_contrast.js`: text ≥ 4.5:1, control borders and focus rings ≥ 3:1. That covers the theme colours, all 17 herd colours, every ribbon and every session-type tag. The focus ring is blue on light surfaces, gold on navy ones, and takes the text colour on a herd sign.
- Unselected chips have a visible border (≥ 3:1), so you can see they are buttons.
- The page background is plain, so no text sits on a pattern.
- Dark mode follows the system setting (`prefers-color-scheme`), and every theme pair is checked in light and in dark.
  The QR code, floor maps and paper badge stay light so they read and scan the same.
- Text is set in Atkinson Hyperlegible Next, designed by the Braille Institute so similar characters (I l 1, O 0) are easy to tell apart.
  It is self-hosted (no request to a font service) and falls back to the system font.
- Phone tab labels are always visible under the icons, not hidden behind a menu.

### Inclusive by design
- **No account, no personal data.** Everything stays in the visitor's `localStorage`. The handshake code holds topics, herd and saved sessions, never a name or contact details.
- **Herds** give people who come alone a fixed place and time to find others with the same interests, without having to sign up.
- **Missions** (shown as ribbons on the Badge page) break networking into small, optional steps ("Nobody has to be brave alone").
- **Find my way back** makes taking a break normal: pick how long you need, and CHImo tells you where to rejoin and saves the talks you'll miss for later.
- **Surprise me** shows sessions few people saved, so smaller communities get seen too.
- **Transparent suggestions**: "Why this?" names the matching words, and Trends explains how its numbers are made, so nothing feels like a black box.

## Planned (from the UI plan, before 4 December)
- "Open to chat / Prefer to listen / Recharging, just say hi" status on the herd sign, for people who find small talk tiring.
- 🌱 First CHI marker on the sign and badge, so first-timers can find each other, if they choose to show it.
- CHI 101 "Myth or Fact" for first-timers, playable with buttons or ←/→. The card flip is skipped under reduced motion.
- Plain-language explanations of session types (Paper, Panel, SRC…) and of "P1 · Room 114".

## Still to check
- Full pass with VoiceOver (iOS) and TalkBack (Android) on real phones, and at 200% text zoom.
