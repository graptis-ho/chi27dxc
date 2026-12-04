// Checks colour contrast against WCAG 2.2 AA: node scripts/check_contrast.js
//
// - Theme tokens: the pairs listed in PAIRS, read from the :root blocks of styles.css
//   (light, and dark inside @media (prefers-color-scheme: dark) once it exists).
// - Category colours: every [..., '#background', '#text'] array in app.js (herds, ribbons) and every
//   `.t-…` session-type rule in styles.css.
// Text needs 4.5:1, borders of controls and focus rings 3:1. Exits with 1 if anything fails.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const TEXT = 4.5, UI = 3;
// [foreground token, background token, minimum, what it is]
const PAIRS = [
  ['ink', 'bg', TEXT, 'body text on the page'],
  ['ink', 'surface', TEXT, 'body text on cards'],
  ['ink', 'surface-2', TEXT, 'secondary buttons'],
  ['muted', 'bg', TEXT, 'secondary text on the page'],
  ['muted', 'surface', TEXT, 'secondary text on cards'],
  ['muted', 'surface-2', TEXT, 'secondary text on tonal panels'],
  ['no', 'surface', TEXT, '"Not for me" and "Remove"'],
  ['river', 'surface', TEXT, 'river-blue text'],
  ['gold-ink', 'gold', TEXT, 'primary buttons, active tab'],
  ['on-yes', 'yes', TEXT, '"Interested" button'],
  ['selected-ink', 'selected-bg', TEXT, 'selected chips'],
  ['on-banner', 'banner-bg', TEXT, 'break banner'],
  ['tag-ink', 'tag-bg', TEXT, 'default tags and doors'],
  ['warn', 'surface', TEXT, 'walking time, missing talks'],
  ['warn', 'demo-bg', TEXT, 'missing talks on a break stop'],
  ['warn', 'bg', TEXT, '"move" legs on the plan timeline (on the page, not a card)'],
  ['up', 'surface', TEXT, 'rising trends'],
  ['up', 'lucky-bg', TEXT, '"rising at CHI" on the surprise card'],
  ['unplanned', 'surface', TEXT, '"unplanned" label'],
  ['unplanned', 'rejoin-bg', TEXT, '"unplanned" label on the rejoin card'],
  ['ink', 'lucky-bg', TEXT, 'surprise card text'],
  ['muted', 'lucky-bg', TEXT, 'surprise card secondary text'],
  ['ink', 'rejoin-bg', TEXT, 'rejoin card text'],
  ['muted', 'rejoin-bg', TEXT, 'rejoin card secondary text'],
  ['ink', 'notice-bg', TEXT, 'notice card text'],
  ['ink', 'demo-bg', TEXT, 'demo strip text'],
  ['muted', 'demo-bg', TEXT, 'demo strip secondary text'],
  ['line-strong', 'surface', UI, 'chip, field and button borders on cards'],
  ['line-strong', 'bg', UI, 'chip, field and button borders on the page'],
  ['line-strong', 'surface-2', UI, 'field and button borders on tonal panels'],
  ['line-strong', 'rejoin-bg', UI, 'button borders on the rejoin card'],
  ['line-strong', 'notice-bg', UI, 'chip and button borders on notice cards'],
  ['line-strong', 'demo-bg', UI, 'demo time fields and buttons'],
  ['selected-bg', 'surface', UI, 'selected chip against the card'],
  ['no', 'surface', UI, '"Not for me" button border'],
  ['focus', 'surface', UI, 'focus ring on cards'],
  ['focus', 'bg', UI, 'focus ring on the page'],
  ['focus', 'surface-2', UI, 'focus ring on tonal panels'],
  ['focus', 'lucky-bg', UI, 'focus ring on the surprise card'],
  ['focus', 'rejoin-bg', UI, 'focus ring on the rejoin card'],
  ['focus', 'notice-bg', UI, 'focus ring on notice cards'],
  ['focus', 'demo-bg', UI, 'focus ring on the demo strip'],
  ['focus-on-navy', 'banner-bg', UI, 'focus ring on the break banner'],
  ['chart', 'surface', UI, 'trend bars'],
  ['chart-now', 'surface', UI, 'this year\'s trend bar'],
  ['green', 'surface', UI, 'switch "on", journey ticks'],
  ['green', 'notice-bg', UI, 'switch "on" on the gentle-route card'],
  ['#ffffff', 'green', UI, 'switch knob and tick on green'],
  ['#ffffff', 'navy', TEXT, 'skip link, demo tag, map pin label (white on navy)'],
  ['muted', 'notice-bg', TEXT, 'secondary text on notice cards'],
  ['no', 'bg', TEXT, '"Remove" and errors on the page'],
  ['no', 'demo-bg', TEXT, 'demo time error'],
  ['bg', 'ink', TEXT, 'name tip next to the collapsed sidebar'],
  ['ink', 'surface', UI, 'ring around the "New" dot on the tab bar'],
  ['#2167a7', '#ffffff', TEXT, 'city on the paper badge (always light)'],
];

const hex = (h) => {
  h = h.trim().toLowerCase().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/.test(h) ? `#${h}` : null;
};
const lum = (h) => [1, 3, 5].map((i) => {
  const c = parseInt(h.slice(i, i + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

function tokens(block) {
  const out = {};
  for (const m of block.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g)) out[m[1]] = hex(m[2]);
  return out;
}
const firstRoot = /:root\s*{([^}]*)}/.exec(css);
const light = tokens(firstRoot ? firstRoot[1] : '');
const darkMedia = /@media\s*\(prefers-color-scheme:\s*dark\)\s*{\s*:root[^{]*{([^}]*)}/.exec(css);
const themes = [['light', light]];
if (darkMedia) themes.push(['dark', { ...light, ...tokens(darkMedia[1]) }]);

const rows = [];
let missing = 0;
for (const [name, t] of themes) {
  for (const [fg, bg, min, what] of PAIRS) {
    const a = fg.startsWith('#') ? fg : t[fg], b = bg.startsWith('#') ? bg : t[bg];
    if (!a || !b) { console.log(`MISSING  ${name}: --${fg} or --${bg} is not a hex token`); missing++; continue; }
    rows.push([name, `${fg} on ${bg}`, what, ratio(a, b), min]);
  }
}
// The phone tab bar is 88% surface over whatever scrolls under it (styles.css, "frosted"): check its labels over
// the two extremes, white and black content. Blur only makes the mix more even, so this is the worst case.
const mix = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k))
  .toString(16).padStart(2, '0')).join('')}`;
for (const [name, t] of themes) {
  for (const under of ['#ffffff', '#000000']) {
    const bar = mix(t.surface, under, 0.88);
    for (const fg of ['muted', 'ink']) rows.push([name, `${fg} on frosted bar`, `tab bar over ${under === '#ffffff' ? 'white' : 'black'}`, ratio(t[fg], bar), TEXT]);
  }
}

// A colour pair is the last two items of an array literal: [..., 'label', '#bg', '#fg'].
// Lists of three or more colours in a row (confetti, illustrations) are not text on a background.
let jsPairs = 0, typePairs = 0;
for (const m of js.matchAll(/(?<!'#[0-9a-fA-F]{3,6}',\s*)'(#[0-9a-fA-F]{3,6})',\s*'(#[0-9a-fA-F]{3,6})'\s*\]/g)) {
  const line = js.slice(0, m.index).split('\n').length;
  rows.push(['any', `${m[2]} on ${m[1]}`, `app.js:${line}`, ratio(hex(m[2]), hex(m[1])), TEXT]);
  jsPairs++;
}
for (const m of css.matchAll(/\.(t-[\w-]+)\s*{\s*background:\s*(#[0-9a-fA-F]{3,6});\s*color:\s*(#[0-9a-fA-F]{3,6})/g)) {
  rows.push(['any', `${m[3]} on ${m[2]}`, `.${m[1]}`, ratio(hex(m[3]), hex(m[2])), TEXT]);
  typePairs++;
}
// If the code changes shape (quotes, property order), the patterns above find fewer pairs and would pass quietly:
// make that a failure instead. 17 herds at least (ribbons add more); every session-type rule in the CSS.
const typeRules = [...css.matchAll(/\.t-[\w-]+\s*{[^}]*background/g)].length;
if (jsPairs < 17) { console.log(`MISSING  only ${jsPairs} herd/ribbon colour pairs found in app.js (expected 17 or more)`); missing++; }
if (typePairs < typeRules) { console.log(`MISSING  ${typePairs} of ${typeRules} session-type colour rules could be read`); missing++; }

let failed = 0;
for (const [theme, pair, what, r, min] of rows) {
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${r.toFixed(2).padStart(5)} ≥ ${min}  ${theme.padEnd(5)}  ${pair.padEnd(26)}  ${what}`);
}
console.log(`\n${rows.length} pairs checked, ${failed} failed${missing ? `, ${missing} missing tokens` : ''}.`);
process.exit(failed || missing ? 1 : 0);
