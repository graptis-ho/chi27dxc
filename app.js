/* CHImo – prototype for the CHI 2027 Digital Experience Competition.
   Everything runs in the browser: no account, no server, choices live in localStorage. */
(() => {
  'use strict';

  // ---------- Content ----------

  const STORY = [
    ['Hey, yinz. I\'m CHImo.',
     'I\'m a <em lang="ca">burrito</em>. The small-donkey kind, not the lunch kind. I was made for CHI 2026 in Barcelona, red <span lang="ca">barretina</span> and all.'],
    ['Then the paperwork happened.',
     'My whole herd got stopped at the border. Not cleared to enter. Somebody suggested walking us across like pack mules. They called the whole thing <em>Plushiegate</em>.'],
    ['So I went west instead.',
     'Barcelona happened without me. I sailed west across the Atlantic and landed in a city with 446 bridges and zero tapas. But that\'s CHI: you never end up where you planned.'],
    ['I got lost so you don\'t have to.',
     'I swapped my <span lang="ca">barretina</span> for a ball cap and learned my way around. I\'ve been waiting in Pittsburgh for you. Tell me what you\'re into.'],
  ];

  // CHI culture for first-timers: Myth or Fact. Kept general on purpose: true at most CHIs, nothing invented about 2027.
  const CULTURE = [
    { q: 'You have to sit through a whole session once you are in.', fact: false,
      a: 'Myth. A paper session is a row of short talks. Slipping in or out between two talks is normal, and nobody will look twice. Just don\'t leave in the middle of one.' },
    { q: 'Coffee breaks are half the conference.', fact: true,
      a: 'Fact. People call it the "hallway track". Many collaborations start at the coffee table, not in the talks.' },
    { q: 'Only senior researchers ask questions after a talk.', fact: false,
      a: 'Myth. Students ask great questions too. Say your name, keep it short, and it\'s fine to start with "I\'m new to this area, but…".' },
    { q: 'It\'s rude to walk up to someone you don\'t know.', fact: false,
      a: 'Myth. Everyone came to meet people. "What are you working on?" is the most normal opener at CHI.' },
    { q: 'The ribbons under people\'s badges mean something.', fact: true,
      a: 'Fact. Ribbons say who people are or what they do, like a first-timer, a volunteer or a speaker. A great excuse to start talking.' },
    { q: 'You need to see as many talks as you can to get your money\'s worth.', fact: false,
      a: 'Myth. Plan breaks. A rested you remembers more and talks to more people. Most talks have a paper you can read later.' },
    { q: 'At demos and posters you can talk to the people who built the work.', fact: true,
      a: 'Fact. It\'s the easiest place to have a real conversation: ask them what surprised them.' },
    { q: 'Student volunteers are there to help you find your way.', fact: true,
      a: 'Fact. They keep the conference running and know where things are. Ask them, they\'re usually glad to help.' },
  ];

  // What a session type means, for people who have never read a conference programme.
  const GLOSSARY = {
    Paper: 'Peer-reviewed research. A paper session bundles a few short talks on one theme, with questions after each. Coming in or leaving between talks is normal.',
    Workshop: 'A small, hands-on meeting on one theme, often a half or full day. Many need you to register or apply beforehand, so check before you go.',
    Panels: 'A few experts discuss one question on stage and the audience joins in. A quick way to hear several views at once.',
    'Meet-Ups': 'An informal get-together for a community or topic. No slides, no paper: you come to talk.',
    Journals: 'Talks about papers already published in a journal (such as ACM TOCHI), presented at CHI.',
    'Plenary and Keynote': 'A talk for the whole conference, in the biggest room. Usually nothing else runs at the same time.',
    'SIGCHI Awards': 'Talks by people who won this year\'s SIGCHI awards for their work and impact.',
    'Interactive Demos': 'Working prototypes you can try yourself, with the people who built them right there.',
    'Student Research Competition': 'Students present their research, and a jury picks the best. A good place to see new ideas early.',
  };
  const ROOM_HINT = 'Codes like P1 or M2 are floors; the room comes after. In My plan, "Show floor map" points to it.';

  // Little things CHImo says when you tap him.
  const TIPS = [
    'Bring a water bottle. Conference centres are dry and talks are long.',
    'It\'s fine to skip a session. Nobody is checking.',
    'Stuck alone? Look for someone else standing alone. They\'re hoping you\'ll say hi.',
    'Can\'t decide between two talks? Go to one, read the other paper later.',
    'Write one sentence after each talk you liked. Future you will thank you.',
    'Lunch queues are a great place to meet people. Everyone is waiting anyway.',
    'Questions after a talk: name, one sentence of context, one question. Done.',
    'Feeling drained? Set your status to "Recharging" in Meet. I\'ll tell people to keep it short.',
    'Swap handshake codes instead of business cards. Nothing goes to a server.',
    'The person next to you in a talk picked the same session. That\'s already something in common.',
  ];

  // How social you feel today: shown on your herd sign and carried in your handshake code.
  const SOCIAL = {
    open: { icon: '', label: 'Open to chat', sign: 'Open to chat. Come say hi!', code: '' },
    listen: { icon: 'ear', label: 'Happy to listen', sign: 'Happy to listen. Ask me something easy!', code: 'l' },
    recharge: { icon: 'battery-low', label: 'Recharging', sign: 'Recharging. A wave is perfect.', code: 'r' },
  };

  // CHImo's journey: before CHI, every small step you take sails him one stop closer to Pittsburgh.
  // Each step checks something you actually did; "go" says where in the app to do it.
  const CHI_START = Date.UTC(2027, 4, 10, 12); // ACM CHI 2027, 10–14 May 2027, Pittsburgh
  const JOURNEY = [
    { place: 'Gibraltar', task: 'Tell me what you\'re into', go: 'topics', done: () => state.topics.length > 0 },
    { place: 'the Azores', task: 'Play a round of Myth or Fact', go: 'quiz', done: () => state.quizDone },
    { place: 'the Mid-Atlantic', task: 'Save 3 sessions you\'re curious about', go: 'feed', done: () => state.liked.length >= 3 },
    { place: 'the Grand Banks', task: 'Open "Read more" on a session and skim an abstract', go: 'feed', done: () => state.seen.abstract },
    { place: 'Nova Scotia', task: 'Learn 3 programme words: tap the coloured label on a session', go: 'feed', done: () => state.seen.words >= 3 },
    { place: 'Lake Erie', task: 'Practise an opener: deal an icebreaker in Meet', go: 'meet', done: () => state.seen.ice },
    { place: 'Pittsburgh', task: 'Hold up your herd sign once, to see what it looks like', go: 'meet', done: () => state.seen.sign },
  ];
  const journeyDone = () => JOURNEY.filter((j) => j.done()).length;

  // CHI Bingo: 16 moments every CHI regular knows. "auto" squares tick themselves from what you did in the app.
  const BINGO = [
    { id: 'comment', text: '“More of a comment than a question”' },
    { id: 'demo', text: 'A live demo doesn\'t work' },
    { id: 'llm', text: 'LLMs in 3 talks in a row' },
    { id: 'saved5', text: 'Saved 5 sessions', auto: () => state.liked.length >= 5 },
    { id: 'wild', text: 'Someone says “in the wild”' },
    { id: 'shake', text: 'Swapped codes', auto: () => state.met.length >= 1 },
    { id: 'floor', text: 'Sat on the floor of a packed room' },
    { id: 'continent', text: 'Talked to someone from another continent' },
    { id: 'herd', text: 'Went to a herd meetup', auto: () => state.went.length >= 1 },
    { id: 'time', text: 'A speaker runs out of time' },
    { id: 'question', text: 'Asked a question in Q&A' },
    { id: 'later', text: 'Saved a talk for later', auto: () => state.catchUp.length >= 1 },
    { id: 'coffee', text: 'Coffee with someone you just met' },
    { id: 'newbie', text: 'Met a first-timer', auto: () => state.met.some((m) => m.f) },
    { id: 'poster', text: 'Asked a poster author “why?”' },
    { id: 'word', text: 'Learned a CHI word', auto: () => state.seen.words >= 1 },
  ];
  const bingoOn = (b) => (b.auto ? b.auto() : state.bingo.includes(b.id));
  // Rows, columns and both diagonals of the 4×4 card that are complete.
  function bingoLines() {
    const on = BINGO.map(bingoOn), lines = [];
    for (let i = 0; i < 4; i++) {
      lines.push([0, 1, 2, 3].map((j) => i * 4 + j), [0, 1, 2, 3].map((j) => j * 4 + i));
    }
    lines.push([0, 5, 10, 15], [3, 6, 9, 12]);
    return lines.filter((l) => l.every((k) => on[k]));
  }

  // Topics (name + seed words) live in data/topics.json, shared with scripts/build_trends.py.
  // Seed words must exist in the programme vocabulary. Order matters: herds and handshake codes use the index.
  let TOPICS = [];

  // ---------- State ----------

  const KEY = 'chimo.v1';
  const blank = () => ({
    onboarded: false, topics: [], liked: [], disliked: [], uid: '', herd: '', going: [], went: [], met: [], luckyLiked: 0, ribbons: [],
    navCollapsed: false, // sidebar on wide screens: icons only
    // Tab badges count what's new: ribbons not yet seen on the Badge page, CHI 101 until you first open it.
    ribbonsSeen: [], learnSeen: false,
    // Newcomers and meeting people: first CHI or not (null = not asked), Myth or Fact, how social you feel today.
    // quizFull: a full round finished (the 3-card warm-up of the first visit earns the ribbon, not a best score).
    firstTimer: null, quizDone: false, quizFull: false, quizBest: 0, social: 'open',
    // Small things you did once (for CHImo's journey), and the Bingo squares you ticked yourself.
    seen: { abstract: false, words: 0, types: [], sign: false, ice: false }, bingo: [], journeyAt: 0,
    // Find my way back: remembered break preferences, the active break, saved talks, demo clock anchor.
    prefs: { sameFloor: false, extraMin: 0, gentle: false, calm: false }, brk: null, catchUp: [], demo: null,
  });
  let state = blank();
  // stored: the saved text as this tab last read or wrote it. When another tab saves, it differs (see syncFromStorage).
  let stored = null;
  try { stored = localStorage.getItem(KEY); state = Object.assign(blank(), JSON.parse(stored || '{}')); } catch (e) { /* private mode */ }
  let saveFailed = false;
  const save = () => {
    try { const s = JSON.stringify(state); localStorage.setItem(KEY, s); stored = s; } catch (e) {
      if (!saveFailed) { saveFailed = true; cantSave(); } // storage blocked or full: say so once
    }
  };
  // Calm mode: CHImo's animations stop, as with the system's "reduce motion" (set before anything is drawn).
  const applyCalm = () => document.documentElement.classList.toggle('calm', !!(state.prefs && state.prefs.calm === true));
  applyCalm();
  const lessMotion = () => (state.prefs && state.prefs.calm === true) || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Handshakes you've received, as saved: a known code shape and a herd that exists (topics.json may have shrunk).
  const cleanMet = (list) => (Array.isArray(list) ? list : [])
    .filter((x, i, a) => x && typeof x.id === 'string' && /^[a-z0-9]{4,10}$/.test(x.id) && Number.isInteger(x.herd)
      && x.herd >= 0 && x.herd < TOPICS.length && a.findIndex((y) => y && y.id === x.id) === i)
    .map((x) => ({ id: x.id, herd: x.herd, at: Number.isFinite(x.at) ? x.at : Date.now(), ...(x.f === true ? { f: true } : {}), ...(x.both === true ? { both: true } : {}),
      // What their code said, so tapping their donkey later shows what you share. Older handshakes don't have it.
      ...(Array.isArray(x.t) ? { t: x.t.filter((i, j, a) => Number.isInteger(i) && i >= 0 && i < TOPICS.length && a.indexOf(i) === j).slice(0, TOPICS.length) } : {}),
      ...(Array.isArray(x.l) ? { l: x.l.filter((i, j, a) => Number.isInteger(i) && byId.has(i) && a.indexOf(i) === j).slice(0, 30) } : {}) }));

  // Saved data from older versions (or hand-edited) may lack or mangle the newer fields.
  function migrate() {
    const list = (v) => (Array.isArray(v) ? v : []), once = (x, i, a) => a.indexOf(x) === i;
    const prim = (x) => (typeof x === 'string' ? x.length <= 200 : Number.isFinite(x));
    state.onboarded = state.onboarded === true;
    state.topics = list(state.topics).filter((n, i, a) => TOPICS.some((t) => t[0] === n) && once(n, i, a));
    // Saved sessions: ids that exist in this programme (they also go into the handshake code as base-36 numbers).
    for (const k of ['liked', 'disliked']) state[k] = list(state[k]).filter((x, i, a) => Number.isInteger(x) && byId.has(x) && once(x, i, a));
    for (const k of ['going', 'went', 'ribbons']) state[k] = list(state[k]).filter((x, i, a) => prim(x) && once(x, i, a));
    state.met = cleanMet(state.met);
    if (typeof state.uid !== 'string' || !/^[a-z0-9]{4,10}$/.test(state.uid)) state.uid = '';
    if (typeof state.herd !== 'string' || !TOPICS.some((t) => t[0] === state.herd)) state.herd = '';
    state.luckyLiked = Number.isInteger(state.luckyLiked) && state.luckyLiked >= 0 ? state.luckyLiked : 0;
    const p = state.prefs && typeof state.prefs === 'object' ? state.prefs : {};
    state.prefs = { sameFloor: p.sameFloor === true, extraMin: [0, 5, 10].includes(p.extraMin) ? p.extraMin : 0, gentle: p.gentle === true, calm: p.calm === true };
    const s = state.seen && typeof state.seen === 'object' ? state.seen : {};
    // words: how many different session types were explained (types lists them, so the same one twice counts once).
    const types = (Array.isArray(s.types) ? s.types : []).filter((x, i, a) => typeof x === 'string' && x.length <= 80 && a.indexOf(x) === i).slice(0, 50);
    state.seen = { abstract: s.abstract === true, words: Number.isInteger(s.words) && s.words > 0 ? Math.min(s.words, 99) : 0, types, sign: s.sign === true, ice: s.ice === true };
    state.bingo = (Array.isArray(state.bingo) ? state.bingo : []).filter((k, i, a) => BINGO.some((b) => b.id === k && !b.auto) && a.indexOf(k) === i);
    state.catchUp = (Array.isArray(state.catchUp) ? state.catchUp : []).filter((id, i, a) => Number.isInteger(id) && data.contents[id] && a.indexOf(id) === i);
    // Times must be real dates (|t| ≤ 8.64e15 ms): a garbled or hostile progress code with 1e300 would make every time() throw.
    const okTime = (x) => Number.isFinite(x) && Math.abs(x) <= 8.64e15;
    const b = state.brk;
    if (!b || b.v !== 1 || !okTime(b.from) || !okTime(b.until) || b.until <= b.from) state.brk = null;
    state.navCollapsed = state.navCollapsed === true;
    if (state.firstTimer !== true && state.firstTimer !== false) state.firstTimer = null;
    state.quizDone = state.quizDone === true;
    state.ribbonsSeen = (Array.isArray(state.ribbonsSeen) ? state.ribbonsSeen : []).filter((n, i, a) => typeof n === 'string' && a.indexOf(n) === i);
    state.learnSeen = state.learnSeen === true; // set by opening CHI 101 only: the onboarding quiz doesn't count
    state.quizBest = Number.isInteger(state.quizBest) && state.quizBest >= 0 && state.quizBest <= CULTURE.length ? state.quizBest : 0;
    state.quizFull = state.quizFull === true || state.quizBest > 0; // saved before quizFull existed: a best score means a full round
    state.journeyAt = Number.isInteger(state.journeyAt) && state.journeyAt >= 0 && state.journeyAt <= JOURNEY.length ? state.journeyAt : 0;
    if (!Object.prototype.hasOwnProperty.call(SOCIAL, state.social)) state.social = 'open'; // not Object.hasOwn: iOS 15.0–15.3
    const d = state.demo;
    if (!d || !okTime(d.at) || !okTime(d.setAt)) state.demo = null;
  }

  let data, groups, byId, vocabIndex, profile;
  let trends = null, trendsLoading = null; // data/trends.json, loaded the first time Trends opens
  let view = 'intro', step = 0, current = null, said = '', pendingHi = null;
  let topicsBack = null; // the page "Change my topics" was opened from: "Done" goes back there
  let groupOf; // content id -> group, for catch-up reading
  let breakOpen = false, demoOpen = false, notice = null, bannerHtml = '';
  const IN_APP = ['feed', 'plan', 'meet', 'hi', 'trends', 'badge', 'learn', 'quiz', 'journey', 'move', 'topics'];
  const BASE_TITLE = document.title;
  const VIEW_TITLE = { feed: 'Discover', plan: 'My plan', meet: 'Meet', hi: 'Handshake', trends: 'Trends', badge: 'Badge', learn: 'CHI 101',
    quiz: 'Myth or Fact', journey: 'CHImo\'s journey', move: 'Bring your progress', first: 'First CHI?', topics: 'Your topics' };
  const TAB_OF = { hi: 'meet', quiz: 'learn', journey: 'learn', move: 'badge' }; // views without a tab of their own light up their parent tab
  let saidMood = '';   // CHImo's mood for the next Discover card
  let quiz = null;     // Myth or Fact in progress: { i, score, answer, from }
  let iceDeck = [], iceAt = 0; // the icebreaker cards on screen

  const $ = (sel) => document.querySelector(sel);
  const main = $('#main');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => (n === 1 ? one : many);
  // An icon from icons.js (Phosphor duotone), 1em, in the text colour, decorative (hidden from screen readers).
  // Its light layer (.t) takes a CHImo colour from styles.css; tint overrides that colour, alpha its strength (solid: full).
  // states: also carry the filled shape, which styles.css shows instead while the chip around it is pressed.
  // An unknown name draws nothing, so a typo never breaks a page.
  const ICONS = window.CHIMO_ICONS || { d: {}, f: {} };
  const icon = (name, o = {}) => {
    const d = ICONS.d[name];
    if (!d) return '';
    const f = o.states && ICONS.f[name];
    const alpha = o.solid ? 1 : o.alpha;
    const style = o.tint ? ` style="--tint:${o.tint}${alpha ? `;--t-alpha:${alpha}` : ''}"` : '';
    return `<svg class="i i-${name}" viewBox="0 0 256 256" aria-hidden="true" focusable="false"${style}>${f ? `<g class="w-d">${d}</g><g class="w-f">${f}</g>` : d}</svg>`;
  };
  // The same icon inside a stand-alone SVG (the postcard image), where the page's CSS doesn't reach.
  const iconAt = (name, x, y, size, color, tint) => (ICONS.d[name]
    ? `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 256 256" fill="${color}">${ICONS.d[name].replace(/class="t"/g, `fill="${tint || color}" opacity="${tint ? 0.45 : 0.2}"`)}</svg>`
    : '');
  // "Today I'm…": a plain green dot for "Open to chat", an icon for the others (filled while pressed).
  const moodIcon = (m) => (m.icon ? icon(m.icon, { states: true }) : '<span class="dot-open"></span>');
  // Icons in place of text symbols (✓ ▸ → ← ⌘), so none of them depends on the phone's fonts or turns into an emoji.
  // tickMark: on pressed chips and ticked Bingo squares (styles.css shows it only then); silent, the button says "pressed".
  // caret: the open/closed arrow of a <summary> (styles.css turns it when open); silent, the summary says "expanded".
  // arrowSaid: an arrow inside a sentence ("A → B"), which screen readers hear as a word ("to", ", then").
  // keyIcon: a key in a keyboard hint, with its name for screen readers.
  const tickMark = () => `<span class="tick" aria-hidden="true">${icon('check-bold')}</span>`;
  const caret = () => `<span class="caret" aria-hidden="true">${icon('caret-right')}</span>`;
  const arrowSaid = (said) => `<span class="arrow">${icon('arrow-right')}<span class="sr-only">${said}</span></span>`;
  const keyIcon = (name, said) => `<span class="key">${icon(name)}<span class="sr-only">${said}</span></span>`;
  // Herd icons inside their coloured circle: the light layer in a lighter shade of the circle's colour, as light as it
  // can be while the white or navy outline keeps 3:1 against it (WCAG 1.4.11).
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.length === 4 ? h[(i + 1) / 2].repeat(2) : h.slice(i, i + 2), 16));
  const relLum = (h) => { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [relLum(a), relLum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const lighter = (h, k) => `#${hexRgb(h).map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('')}`;
  const herdShade = (bg, fg) => [0.5, 0.4, 0.3, 0.2, 0.12].map((k) => lighter(bg, k)).find((t) => contrast(fg, t) >= 3) || bg;

  // ---------- Vectors ----------

  const normTerm = (t) => {
    if (t.length > 4 && t.endsWith('ies')) return t.slice(0, -3) + 'y';
    return t.length > 4 && t.endsWith('s') && !/(ss|us|is)$/.test(t) ? t.slice(0, -1) : t;
  };
  // Spellings normTerm keeps apart (it only strips plurals from words longer than 4 letters), so a seed or trend word
  // also reaches its other form. Same idea as ALIASES in scripts/build_trends.py, read the other way round.
  const ALIASES = { llm: ['llms'] };
  // Vocabulary positions for a word: its own, plus its aliases'.
  const termIdx = (t) => [t, ...(ALIASES[t] || [])].map((x) => vocabIndex.get(x)).filter((i) => i !== undefined);
  // A topic's seed words as a 0/1 word vector (not yet normalised).
  function seedVec(words) {
    const v = {};
    for (const w of words.split(' ')) for (const i of termIdx(normTerm(w))) v[i] = 1;
    return v;
  }

  function normalise(v) {
    let len = 0;
    for (const k in v) len += v[k] * v[k];
    len = Math.sqrt(len) || 1;
    for (const k in v) v[k] /= len;
    return v;
  }
  function addTo(target, v, w) { for (const k in v) target[k] = (target[k] || 0) + v[k] * w; }
  function dot(a, b) { let s = 0; for (const k in b) if (a[k]) s += a[k] * b[k]; return s; }

  function buildProfile() {
    const p = {};
    for (const name of state.topics) {
      const topic = TOPICS.find((t) => t[0] === name);
      if (topic) addTo(p, normalise(seedVec(topic[1])), 1);
    }
    for (const id of state.liked) if (byId.has(id)) addTo(p, byId.get(id).vec, 0.4);
    for (const id of state.disliked) if (byId.has(id)) addTo(p, byId.get(id).vec, -0.4);
    profile = normalise(p);
  }

  const score = (vec) => dot(profile, vec);

  function reasons(vec) {
    return Object.keys(vec)
      .map((k) => [k, (profile[k] || 0) * vec[k]])
      .filter((x) => x[1] > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((x) => data.vocab[x[0]]);
  }

  // Stand-in for "how many attendees saved this" until there is a shared, anonymous counter.
  function crowd(id) {
    let h = id | 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ---------- Data ----------

  // data/llm.json (scripts/build_llm.mjs): plain-language notes per session and a small glossary, written once by
  // Claude Haiku before the conference. Optional: without the file the app simply shows no "In plain words" button.
  let llm = null;
  function readLlm(j) {
    if (!j || typeof j !== 'object' || !j.sessions || typeof j.sessions !== 'object') return null;
    const str = (v) => typeof v === 'string' && v.trim().length > 0 && v.length < 600;
    const sessions = {};
    for (const [id, n] of Object.entries(j.sessions)) if (n && str(n.plain)) sessions[id] = { plain: n.plain, ask: str(n.ask) ? n.ask : '', ice: str(n.ice) ? n.ice : '' };
    const terms = {};
    if (j.terms && typeof j.terms === 'object') for (const [k, v] of Object.entries(j.terms)) if (/^[a-z][a-z-]{2,40}$/.test(k) && str(v)) terms[k] = v;
    return { sessions, terms, note: str(j.note) ? j.note : 'Written by an AI model from the abstracts. It may miss nuance.' };
  }
  const noteFor = (id) => (llm && llm.sessions[id]) || null;

  async function load() {
    const llmLoad = fetch('data/llm.json').then((r) => (r.ok ? r.json() : null)).then(readLlm).catch(() => null);
    let res, tres;
    try { [res, tres] = await Promise.all([fetch('data/programme.json'), fetch('data/topics.json')]); } catch (e) {
      throw new Error('I couldn\'t download the programme. Check your connection and try again.'); // offline on the first visit
    }
    if (!res.ok) throw new Error('Programme data not found. Run scripts/build_data.py first.');
    if (!tres.ok) throw new Error('Topic list (data/topics.json) not found.');
    try { [data, TOPICS] = await Promise.all([res.json(), tres.json()]); } catch (e) {
      throw new Error('The programme didn\'t download completely. Try again.'); // the connection dropped halfway
    }
    if (!Array.isArray(TOPICS) || !TOPICS.length) throw new Error('The topic list (data/topics.json) is empty.');
    vocabIndex = new Map(data.vocab.map((t, i) => [t, i]));

    for (const id in data.contents) {
      const c = data.contents[id], v = {};
      for (let i = 0; i < (c.v || []).length; i += 2) v[c.v[i]] = c.v[i + 1] / 1000; // no word vector: matches nothing
      c.vec = v;
    }

    // Multi-part workshops appear once per time slot; show them as one card.
    const map = new Map();
    for (const s of data.sessions) {
      const key = s.items.join(',');
      if (!map.has(key)) {
        const vec = {};
        for (const i of s.items) addTo(vec, data.contents[i].vec, 1);
        map.set(key, { id: s.id, name: s.name, type: s.type, items: s.items, sessions: [], vec: normalise(vec) });
      }
      map.get(key).sessions.push(s);
    }
    groups = [...map.values()];
    byId = new Map(groups.map((g) => [g.id, g]));
    groupOf = new Map();
    for (const g of groups) for (const i of g.items) if (!groupOf.has(i)) groupOf.set(i, g);
    $('#attribution').innerHTML = `${esc(data.conference.name)} programme, shown as a stand-in for CHI 2027. ${esc(data.attribution)}
      <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">About the licence<span class="sr-only"> (CC BY-NC-SA 4.0, new tab)</span></a>`;
    llm = await llmLoad;
  }

  // "In plain words": a button that opens the session's AI-written note under it (toggle).
  const plainBtn = (id) => (noteFor(id)
    ? `<button type="button" class="btn small-btn plain-btn" data-act="plain" data-id="${esc(String(id))}" aria-expanded="false">`
      + `<span aria-hidden="true">${icon('lightbulb')}</span> In plain words</button>` : '');

  // Glossary words that appear in the session's titles, at most four. One word per root, so "visualization" and
  // "visualizations" (or "co-design" and "co-designing") aren't both listed; the glossary's first form wins.
  function wordsToKnow(g) {
    if (!llm || !g) return [];
    const text = [g.name, ...g.items.map((i) => (data.contents[i] || {}).t || '')].join(' ').toLowerCase();
    const roots = new Set();
    return Object.keys(llm.terms).filter((k) => {
      if (!new RegExp(`(^|[^a-z])${k}([^a-z]|$)`).test(text)) return false;
      const root = k.replace(/-/g, '').replace(/(s|ing)$/, '');
      if (roots.has(root)) return false;
      roots.add(root);
      return true;
    }).slice(0, 4);
  }

  function togglePlain(btn) {
    const host = btn.closest('.plain-row, .stop-actions') || btn.parentElement;
    const open = host.nextElementSibling;
    if (open && open.classList.contains('plain')) { open.remove(); btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-controls'); return; }
    const id = btn.dataset.id, n = noteFor(id), g = byId.get(Number(id));
    if (!n) return;
    const terms = wordsToKnow(g);
    const box = document.createElement('div');
    box.className = 'explain plain';
    box.id = `plain-${id}`;
    box.innerHTML = `<span class="explain-face" aria-hidden="true">${CHIMO_PLAIN}</span>
      <div>
        <p><strong>In plain words:</strong> ${esc(n.plain)}</p>
        ${n.ask ? `<p class="small"><strong>Ask the authors:</strong> “${esc(n.ask)}”</p>` : ''}
        ${terms.length ? `<p class="small"><strong>Words to know:</strong> ${terms.map((k) => `<em>${esc(k)}</em>: ${esc(llm.terms[k])}`).join(' · ')}</p>` : ''}
        <p class="small ai-note"><span aria-hidden="true">${icon('sparkles')}</span> ${esc(llm.note)}</p>
      </div>`;
    host.after(box);
    btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', box.id);
    announce(`In plain words: ${n.plain}`);
  }

  // ---------- Formatting ----------

  // Formatters are slow to build and time() runs hundreds of times per render (plan, breaks), so each is made once.
  const fmtCache = new Map();
  const fmt = (opts) => {
    const k = JSON.stringify(opts);
    if (!fmtCache.has(k)) fmtCache.set(k, new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: data.conference.timeZone }, opts)));
    return fmtCache.get(k);
  };
  const day = (ms) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(ms);
  const time = (ms) => fmt({ hour: '2-digit', minute: '2-digit' }).format(ms);
  const range = (s) => `${time(s.start)}–${time(s.end)}`;

  // ---------- Clock ----------
  // Real time during the conference; otherwise a clearly labelled demo time inside the programme's days.
  // The demo time is frozen (predictable for videos and judges) and only moves with "+15 min" or "Change".
  // All maths is in epoch ms; wall-clock times are always read and written in the conference time zone.

  let wallFmt, confDays = [], win = null;
  function wall(ms) {
    if (!wallFmt) wallFmt = fmt({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const p = {};
    for (const x of wallFmt.formatToParts(ms)) p[x.type] = x.value;
    return p;
  }
  const ymdOf = (ms) => { const p = wall(ms); return `${p.year}-${p.month}-${p.day}`; };
  const minutesOf = (ms) => { const p = wall(ms); return Number(p.hour) * 60 + Number(p.minute); };
  const zoneOffset = (ms) => {
    const p = wall(ms);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - (ms - (ms % 1000));
  };
  // Epoch ms of a wall-clock time ("2026-04-14", 11, 20) in the conference time zone. Corrected twice for DST edges.
  function zonedMs(ymd, h, m) {
    const [y, mo, d] = String(ymd).split('-').map(Number);
    const guess = Date.UTC(y, mo - 1, d, h, m);
    const t = guess - zoneOffset(guess);
    return guess - zoneOffset(t);
  }
  const dayEnd = (t) => zonedMs(ymdOf(t), 23, 59) + 60000;

  function initClock() {
    confDays = [...new Set(data.sessions.map((s) => ymdOf(s.start)))].sort();
    win = { start: zonedMs(confDays[0], 0, 0), end: dayEnd(zonedMs(confDays[confDays.length - 1], 12, 0)) - 1 };
  }
  const isLive = () => Date.now() >= win.start && Date.now() <= win.end;
  // Day 2, 11:20: in the middle of a morning session, so a break has something to work with.
  const defaultDemo = () => zonedMs(confDays[1] || confDays[0], 11, 20);
  const setDemo = (ms) => { state.demo = { at: ms, setAt: Date.now() }; save(); };

  function now() {
    const real = Date.now();
    if (real >= win.start && real <= win.end) return real;
    let t = state.demo ? state.demo.at : NaN;
    if (!(t >= win.start && t <= win.end)) { t = defaultDemo(); setDemo(t); }
    return t;
  }

  // Programme blocks per day (all sessions merged): "rest of the morning" ends where the lunch gap starts,
  // "rest of the afternoon" where the evening block starts. Fallbacks only if the programme has no such gap.
  const dayParts = new Map();
  function partsOf(t) {
    const ymd = ymdOf(t);
    if (dayParts.has(ymd)) return dayParts.get(ymd);
    const blocks = [];
    for (const s of data.sessions.filter((x) => ymdOf(x.start) === ymd).sort((a, b) => a.start - b.start)) {
      const last = blocks[blocks.length - 1];
      if (last && s.start <= last[1]) last[1] = Math.max(last[1], s.end); else blocks.push([s.start, s.end]);
    }
    let morning = null, afternoon = null;
    for (let i = 0; i + 1 < blocks.length; i++) {
      const gapStart = blocks[i][1], m = minutesOf(gapStart);
      if (!morning && m >= 11 * 60 + 30 && m <= 14 * 60 + 30 && blocks[i + 1][0] - gapStart >= 20 * 60000) morning = gapStart;
    }
    for (const b of blocks) if (!afternoon && minutesOf(b[0]) >= 17 * 60 + 30) afternoon = b[0];
    const p = { morning: morning || zonedMs(ymd, 12, 30), afternoon: afternoon || zonedMs(ymd, 18, 30) };
    dayParts.set(ymd, p);
    return p;
  }
  const nowLabel = () => { const t = now(); return `${day(t)}, ${time(t)}`; };

  // ?demo=2026-04-14T11:20 sets the demo clock (handy for judges and testing), then leaves the address bar.
  function demoFromUrl() {
    const q = new URLSearchParams(location.search), v = q.get('demo');
    if (v === null) return;
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{1,2}):(\d{2})$/.exec(v);
    if (m && !isLive() && confDays.includes(m[1]) && +m[2] < 24 && +m[3] < 60) {
      const ms = zonedMs(m[1], +m[2], +m[3]);
      if (ms >= win.start && ms <= win.end) { state.brk = null; setDemo(ms); }
    }
    q.delete('demo');
    try { history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash); } catch (e) { /* ignore */ }
  }

  function whenWhere(g) {
    const s = g.sessions[0];
    const more = g.sessions.length > 1 ? ` (+${g.sessions.length - 1} more part${g.sessions.length > 2 ? 's' : ''})` : '';
    return `${fmt({ weekday: 'short' }).format(s.start)} ${range(s)}${more} · ${esc(s.room || 'Room to be announced')}`;
  }

  // ---------- CHImo ----------

  // CHImo is drawn in parts so the story can dress and animate him.
  const PART = {
    ears: `<g class="ear ear-l"><ellipse cx="26" cy="38" rx="11" ry="27" transform="rotate(-38 26 38)" fill="#a3a5a8"/>
      <ellipse cx="27" cy="40" rx="6" ry="19" transform="rotate(-38 27 40)" fill="#f0dcb4"/></g>
      <g class="ear ear-r"><ellipse cx="94" cy="38" rx="11" ry="27" transform="rotate(38 94 38)" fill="#a3a5a8"/>
      <ellipse cx="93" cy="40" rx="6" ry="19" transform="rotate(38 93 40)" fill="#f0dcb4"/></g>`,
    jacket: `<g class="jacket"><path d="M20 132c0-21 17-31 40-31s40 10 40 31z" fill="#fff" stroke="#263f6e" stroke-width="2"/>
      <image href="assets/chi27-logo.png" x="33" y="110.5" width="54" height="18.3"/></g>`,
    barretina: `<g class="barretina"><path d="M43 46c-1-15 9-24 21-23 9 1 14 8 23 1 4 10-3 19-13 17-11-2-20 0-31 5z" fill="#e0252d"/></g>`,
    head: `<ellipse cx="60" cy="72" rx="31" ry="35" fill="#b3b5b8"/>
      <ellipse cx="60" cy="94" rx="23" ry="16" fill="#f5e6c8"/>
      <ellipse cx="52" cy="94" rx="2.6" ry="3.6" fill="#1d1b16"/>
      <ellipse cx="68" cy="94" rx="2.6" ry="3.6" fill="#1d1b16"/>
      <path d="M52 102q8 5 16 0" fill="none" stroke="#1d1b16" stroke-width="2" stroke-linecap="round"/>
      <g class="eyes"><circle cx="47" cy="70" r="5" fill="#1d1b16"/><circle cx="73" cy="70" r="5" fill="#1d1b16"/>
      <circle cx="48.6" cy="68.4" r="1.6" fill="#fff"/><circle cx="74.6" cy="68.4" r="1.6" fill="#fff"/></g>`,
    cap: `<g class="cap"><path d="M30 58c0-20 13-30 30-30s30 10 30 30c-18-6-42-6-60 0z" fill="#f4b223" stroke="#263f6e" stroke-width="2"/>
      <path d="M28 58c20-7 44-7 64 0 6 2 12 6 14 10-24-8-62-9-80-4z" fill="#263f6e"/>
      <circle cx="60" cy="29" r="3" fill="#263f6e"/></g>`,
  };

  const CHIMO = `<svg class="chimo-svg" viewBox="0 0 120 132" role="img" aria-label="CHImo, a small grey plush donkey in a gold baseball cap and a white CHI 2027 shirt">
    ${PART.ears}${PART.jacket}${PART.head}${PART.cap}</svg>`;
  // The same CHImo, hidden from screen readers, for places where a button or heading already names him.
  const CHIMO_PLAIN = CHIMO.replace('role="img"', 'aria-hidden="true"').replace(/aria-label="[^"]*"/, '');

  // ---------- Donkey herd: every handshake brings a new plush donkey ----------
  // Fur, accessory and name come from the other person's random code, so the same person is always the same donkey.
  // Their shirt has the colour of their herd. Nothing about the person is stored apart from that random code.
  // Illustration colours only (no text on them), so objects rather than [background, text] pairs for check_contrast.js.
  const FURS = [{ head: '#b3b5b8', ear: '#a3a5a8' }, { head: '#8a6e57', ear: '#7a5f4a' }, { head: '#d7c7b0', ear: '#c4b39b' },
    { head: '#6c6c74', ear: '#5b5b63' }, { head: '#c08a5b', ear: '#a9774c' }];
  const DONKEY_NAMES = ['Pierogi', 'Primanti', 'Incline', 'Bridget', 'Allegheny', 'Mona', 'Duquesne', 'Heinz', 'Yinzer',
    'Kennywood', 'Fern', 'Polka', 'Rivers', 'Strip', 'Oakland', 'Sprinkles', 'Pickle', 'Waffles'];
  const ACCESSORY = {
    glasses: () => '<g fill="none" stroke="#1d1b16" stroke-width="2.5"><circle cx="47" cy="70" r="8.5"/><circle cx="73" cy="70" r="8.5"/><path d="M55.5 70h9"/></g>',
    bow: (c) => `<path d="M60 36l-13-8v16zM60 36l13-8v16z" fill="${c}" stroke="#1d1b16" stroke-width="1.5" stroke-linejoin="round"/><circle cx="60" cy="36" r="4" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/>`,
    scarf: (c) => `<path d="M33 104q27 13 54 0v10q-27 13-54 0z" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/><path d="M72 112l7 18-10-2z" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/>`,
    headphones: (c) => `<path d="M28 72q0-40 32-40t32 40" fill="none" stroke="#1d1b16" stroke-width="4"/><rect x="22" y="64" width="11" height="18" rx="5" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/><rect x="87" y="64" width="11" height="18" rx="5" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/>`,
    beanie: (c) => `<path d="M31 56c0-23 13-33 29-33s29 10 29 33z" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/><rect x="29" y="51" width="62" height="9" rx="4.5" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/><circle cx="60" cy="22" r="5.5" fill="#fff" stroke="#1d1b16" stroke-width="1.5"/>`,
    flower: (c) => `<g transform="translate(86 44)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(6 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(6 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="4.5" fill="${c}" stroke="#1d1b16" stroke-width="1"/>`).join('')}<circle r="3.5" fill="#f4b223" stroke="#1d1b16" stroke-width="1"/></g>`,
  };
  const ACC_NAMES = { glasses: 'round glasses', bow: 'a bow', scarf: 'a scarf', headphones: 'headphones', beanie: 'a beanie', flower: 'a flower' };

  const hashOf = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  function donkeyFor(uid, herdIndex) {
    const h = hashOf(uid), acc = Object.keys(ACCESSORY);
    return {
      fur: FURS[h % FURS.length], accessory: acc[(h >>> 4) % acc.length],
      name: DONKEY_NAMES[(h >>> 9) % DONKEY_NAMES.length], herd: herd(herdIndex),
    };
  }

  function donkeySvg(v) {
    const c = v.herd.bg;
    const ears = PART.ears.replace(/#a3a5a8/g, v.fur.ear);
    const head = PART.head.replace('#b3b5b8', v.fur.head);
    const shirt = `<path d="M20 132c0-21 17-31 40-31s40 10 40 31z" fill="${c}" stroke="#1d1b16" stroke-width="1.5"/>`;
    return `<svg class="chimo-svg donkey" viewBox="0 0 120 132" aria-hidden="true">${ears}${shirt}${head}${ACCESSORY[v.accessory](c)}</svg>`;
  }

  // CHImo placed inside a scene: x, y, width and which parts he wears.
  const chimoAt = (x, y, w, parts) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.1}" viewBox="0 0 120 132">${parts.map((p) => PART[p]).join('')}</svg>`;

  // A shipping crate with CHImo's ears and eyes poking out.
  const crate = (x, y) => `
    <rect x="${x + 4}" y="${y - 6}" width="52" height="10" fill="#a9763f"/>
    ${chimoAt(x + 7, y - 34, 46, ['ears', 'head', 'barretina'])}
    <rect x="${x}" y="${y}" width="60" height="38" rx="2" fill="#d9a45f" stroke="#1d1b16" stroke-width="2"/>
    <rect x="${x + 7}" y="${y + 8}" width="46" height="22" fill="#fff"/>
    <image href="assets/chi26-logo.webp" x="${x + 10}" y="${y + 10}" width="40" height="18"/>`;

  const confetti = Array.from({ length: 22 }, (_, i) => {
    const x = 10 + ((i * 53) % 300), y = 12 + ((i * 37) % 150);
    const fill = ['#f4b223', '#263f6e', '#e37bb0', '#f0605f'][i % 4];
    return `<rect class="conf" style="animation-delay:${(-(i * 0.31)).toFixed(2)}s" x="${x}" y="${y}" width="7" height="4" rx="1" fill="${fill}" transform="rotate(${i * 40} ${x} ${y})"/>`;
  }).join('');

  const SCENES = [
    // 1. Barcelona: waiting in the box
    `<svg class="scene" viewBox="0 0 320 220" aria-hidden="true">
      <defs><linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd58f"/><stop offset="1" stop-color="#ff8b6a"/></linearGradient></defs>
      <rect width="320" height="220" fill="url(#sky1)"/>
      <circle class="sun-glow" cx="252" cy="62" r="44" fill="#fff3c4" opacity=".45"/>
      <circle cx="252" cy="62" r="28" fill="#fff3c4"/>
      <g class="cloud"><ellipse cx="60" cy="40" rx="26" ry="9" fill="#fff" opacity=".7"/><ellipse cx="80" cy="34" rx="18" ry="8" fill="#fff" opacity=".7"/></g>
      <!-- Far away: Tibidabo hill with its church -->
      <g fill="#b5697d" opacity=".55">
        <path d="M96 172V150Q150 140 196 122Q214 114 232 124Q280 150 320 146V172z"/>
        <path d="M203 122v-8l2-7 2 7v3h3v-10l3-10 3 10v10h3v-3l2-7 2 7v8z"/>
      </g>
      <g fill="#7a3b5d">
        <!-- Sagrada Familia: seven spires, the central one tallest, and the gabled facade -->
        <path d="M13 172V130Q13 104 18 96Q23 104 23 130V172zM25 172V116Q25 90 30 82Q35 90 35 116V172zM36 172V106Q36 80 41 72Q46 80 46 106V172zM45 172V86Q45 58 52 48Q59 58 59 86V172zM58 172V106Q58 80 63 72Q68 80 68 106V172zM69 172V116Q69 90 74 82Q79 90 79 116V172zM81 172V130Q81 104 86 96Q91 104 91 130V172z"/>
        <path d="M10 172v-28h18l8-15 8 15h16l8-15 8 15h18v28z"/>
        <circle cx="18" cy="94" r="2.2"/><circle cx="30" cy="80" r="2.2"/><circle cx="41" cy="70" r="2.2"/>
        <circle cx="63" cy="70" r="2.2"/><circle cx="74" cy="80" r="2.2"/><circle cx="86" cy="94" r="2.2"/>
        <path d="M52 39v10M48 43h8" fill="none" stroke="#7a3b5d" stroke-width="2.4" stroke-linecap="round"/>
        <!-- Torre Glories -->
        <path d="M236 172V120Q236 94 246 94Q256 94 256 120V172z"/>
        <!-- Columbus Monument -->
        <path d="M264 172v-8h5v-43h-1v-4h8v4h-1v43h5v8z"/>
        <circle cx="272" cy="111" r="2.6"/><path d="M270.5 117v-4h3v4z"/>
        <path d="M273 113l7-3" fill="none" stroke="#7a3b5d" stroke-width="2" stroke-linecap="round"/>
        <!-- W Barcelona (the sail) -->
        <path d="M290 172V122Q300 98 318 102V172z"/>
        <rect x="96" y="152" width="14" height="20"/><rect x="224" y="154" width="12" height="18"/>
        <rect x="256" y="156" width="8" height="16"/><rect x="280" y="158" width="10" height="14"/>
      </g>
      <g fill="none" stroke="#fbd9a8" stroke-opacity=".35" stroke-width="1">
        <path d="M238 112h16M237 124h18M237 136h18M237 148h18M237 160h18M295 122h22M293 136h24M292 150h25"/>
      </g>
      <rect y="170" width="320" height="50" fill="#5b2a45"/>
      <rect x="116" y="122" width="88" height="18" fill="#a9763f"/>
      <g class="peek">${chimoAt(122, 74, 76, ['ears', 'head', 'barretina'])}</g>
      <path d="M110 136l-24-10 7-9 23 12zM210 136l24-10-7-9-23 12z" fill="#c48f4c" stroke="#1d1b16" stroke-width="2" stroke-linejoin="round"/>
      <rect x="110" y="136" width="100" height="62" rx="2" fill="#d9a45f" stroke="#1d1b16" stroke-width="2"/>
      <rect x="124" y="147" width="72" height="44" fill="#fff"/>
      <text x="160" y="158" text-anchor="middle" font-size="8" fill="#5d584c">TO: BARCELONA</text>
      <image href="assets/chi26-logo.webp" x="131" y="162" width="58" height="26"/>
      <text class="float" x="222" y="104" font-size="28" font-weight="800" fill="#1d1b16">?</text>
      <text class="float late" x="84" y="112" font-size="20" font-weight="800" fill="#1d1b16">?</text>
    </svg>`,

    // 2. The wrong carts
    `<svg class="scene" viewBox="0 0 320 220" aria-hidden="true">
      <rect width="320" height="220" fill="#2b3a55"/>
      <g class="lamps" fill="#ffe9a8"><path d="M40 0h40l14 60H26zM140 0h40l14 60h-68zM240 0h40l14 60h-68z" opacity=".16"/></g>
      <rect y="184" width="320" height="36" fill="#1b2538"/>
      <g class="floor-lines" stroke="#3d4f72" stroke-width="3"><path d="M0 200h40M70 200h40M140 200h40M210 200h40M280 200h40M350 200h40"/></g>
      ${[20, 120, 220].map((x, i) => `
        <text x="${x + 40}" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#f4b223">${['FACTORY', 'EXPORTER', 'EU BORDER'][i]}</text>
        <rect x="${x}" y="160" width="80" height="10" rx="3" fill="#8fa3c8"/>
        <path d="M${x + 80} 165v-34" stroke="#8fa3c8" stroke-width="4" stroke-linecap="round"/>
        <g class="wheel"><circle cx="${x + 16}" cy="178" r="7" fill="#0f1624"/><path d="M${x + 9} 178h14" stroke="#8fa3c8" stroke-width="2"/></g>
        <g class="wheel"><circle cx="${x + 62}" cy="178" r="7" fill="#0f1624"/><path d="M${x + 55} 178h14" stroke="#8fa3c8" stroke-width="2"/></g>`).join('')}
      <g class="hop-x"><g class="hop-y">${crate(28, 122)}</g></g>
      <g class="stamp"><rect x="186" y="22" width="122" height="32" rx="4" fill="#2b3a55" stroke="#f0605f" stroke-width="3"/>
      <text x="247" y="44" text-anchor="middle" font-size="14" font-weight="900" fill="#f0605f">NOT CLEARED</text></g>
    </svg>`,

    // 3. Across the Atlantic: Barcelona (right) to Pittsburgh (left)
    `<svg class="scene" viewBox="0 0 320 220" aria-hidden="true">
      <defs><linearGradient id="sea3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4f8f"/><stop offset="1" stop-color="#2a78bd"/></linearGradient></defs>
      <rect width="320" height="220" fill="url(#sea3)"/>
      <g class="swell" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round">
        <path d="M120 70q6-5 12 0t12 0M170 120q6-5 12 0t12 0M110 160q6-5 12 0t12 0M190 185q6-5 12 0t12 0M150 40q6-5 12 0t12 0"/></g>
      <text x="160" y="150" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="5" fill="#fff" fill-opacity=".35">ATLANTIC</text>
      <g fill="#f5e6c8" stroke="#263f6e" stroke-width="1.5" stroke-linejoin="round">
        <path d="M-4 -4H100L96 20l21 36-13 31-24 5v9l-11 6-4 25-14 18 2 27-6-13-20-9-19 13-12 10z"/>
        <path d="M128 -4l22 26 17-26z"/>
        <ellipse cx="245" cy="51" rx="5" ry="7"/><ellipse cx="259" cy="46" rx="6" ry="13" transform="rotate(-8 259 46)"/>
        <path d="M324 -4H288v46l-11 14-22 16 8 22-20 2-2 27 11 5 13-9 8-15 6-8 11 2 16 24 6-4-12-26 24-4z"/>
        <path d="M252 133l-12 22-16 35-4 34h104v-96l-31-4-23 6z"/>
      </g>
      <g fill="#2a78bd" stroke="#263f6e" stroke-width="1"><ellipse cx="40" cy="84" rx="9" ry="4"/><ellipse cx="56" cy="92" rx="7" ry="3" transform="rotate(-20 56 92)"/></g>
      <path d="M273 104Q163 8 53 108" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
      <path class="route" pathLength="100" d="M273 104Q163 8 53 108" fill="none" stroke="#f4b223" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="273" cy="104" r="6" fill="#f0605f" stroke="#fff" stroke-width="2"/>
      <text x="315" y="90" text-anchor="end" font-size="10" font-weight="800" fill="#263f6e">Barcelona</text>
      <circle class="ping" cx="53" cy="108" r="6" fill="#f4b223" stroke="#fff" stroke-width="2"/>
      <text x="27" y="150" text-anchor="middle" font-size="10" font-weight="800" fill="#263f6e">Pittsburgh</text>
      <g class="voy-x"><g class="voy-y"><g class="bob"><g transform="translate(255 100) scale(.6)">
        ${crate(0, 0)}
        <path d="M-10 38h80l-12 16H2z" fill="#f0605f" stroke="#1d1b16" stroke-width="2" stroke-linejoin="round"/>
      </g></g></g></g>
    </svg>`,

    // 4. Pittsburgh: cap, jacket, bridges
    `<svg class="scene" viewBox="0 0 320 220" aria-hidden="true">
      <defs><linearGradient id="sky4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f5"/><stop offset="1" stop-color="#e9f7ff"/></linearGradient></defs>
      <rect width="320" height="220" fill="url(#sky4)"/>
      <g class="rays" stroke="#fff" stroke-width="10" stroke-opacity=".5" stroke-linecap="round">
        <path d="M160 110V-20M160 110L40 -10M160 110L280 -10M160 110L-20 60M160 110L340 60"/></g>
      <defs><pattern id="dots4" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.3" fill="#f3b6d6"/></pattern></defs>
      <!-- Mount Washington with the incline -->
      <path d="M206 178Q250 104 326 88V178z" fill="#c9bdf0"/><path d="M206 178Q250 104 326 88V178z" fill="url(#dots4)"/>
      <path d="M238 170L306 102" stroke="#263f6e" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M238 170L306 102" stroke="#263f6e" stroke-width="7" stroke-dasharray="1.5 6" opacity=".45"/>
      <rect x="298" y="92" width="16" height="10" fill="#263f6e"/><rect x="230" y="168" width="14" height="8" fill="#263f6e"/>
      <g class="inc-up"><rect x="236" y="158" width="13" height="9" rx="2" fill="#f0605f" stroke="#263f6e" stroke-width="1.5" transform="rotate(-45 242 162)"/></g>
      <g class="inc-down"><rect x="292" y="102" width="13" height="9" rx="2" fill="#f4b223" stroke="#263f6e" stroke-width="1.5" transform="rotate(-45 298 106)"/></g>
      <!-- Downtown: US Steel Tower, PPG Place, Cathedral of Learning, Fifth Avenue Place -->
      <rect x="8" y="56" width="26" height="122" fill="#263f6e"/>
      <path d="M13 62v112M19 62v112M25 62v112M31 62v112" stroke="#8fa3c8" stroke-width="1" opacity=".6"/>
      <path d="M42 178V86l3.5-14 3.5 14 3.5-14 3.5 14 3.5-14 3.5 14 3.5-14 3.5 14v92z" fill="#2f4fa3"/>
      <path d="M70 178v-58l3-10 3 10 3-10 3 10v58z" fill="#2f4fa3"/>
      <path d="M46 96h20M46 108h20M46 120h20M46 132h20M46 144h20M46 156h20M46 168h20" stroke="#bcd0ff" stroke-width="1" opacity=".5"/>
      <path d="M84 178v-62h3V96h3V80h3V66l3-8 3 8v14h3v16h3v20h3v62z" fill="#e37bb0"/>
      <path d="M224 178v-70l11-16 11 16v70z" fill="#f07a22"/><path d="M235 92V72" stroke="#f07a22" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="34" y="132" width="8" height="46" fill="#f07a22"/><rect x="246" y="140" width="10" height="38" fill="#2f4fa3"/>
      <!-- The rivers, the Point and its fountain -->
      <rect y="176" width="320" height="44" fill="#2167a7"/>
      <g class="swell" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round">
        <path d="M250 200q6-4 12 0t12 0M214 212q6-4 12 0t12 0M286 208q6-4 12 0t12 0"/></g>
      <path d="M-4 224V194l62 6q14 4 2 10l-34 14z" fill="#e9dcb8" stroke="#263f6e" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="44" cy="205" rx="11" ry="3.5" fill="#bfe3ff" stroke="#263f6e" stroke-width="1.5"/>
      <g class="jet" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round">
        <path d="M44 204V184M44 186q-7 3-8 15M44 186q7 3 8 15"/></g>
      <!-- A yellow "Three Sisters" bridge: towers, sagging cable, hangers, deck -->
      <g fill="none" stroke="#f4b223" stroke-linecap="round">
        <path d="M-6 172Q34 170 70 142Q160 196 250 142Q286 170 326 172" stroke-width="4"/>
        <path d="M-6 180h332" stroke-width="5"/>
        <path d="M70 138v46M250 138v46" stroke-width="6"/>
        <path d="M20 170v10M45 160v20M90 153v27M110 161v19M130 166v14M150 169v11M170 169v11M190 166v14M210 161v19M230 153v27M275 160v20M300 170v10" stroke-width="2"/>
      </g>
      <rect x="65" y="182" width="10" height="12" fill="#c98d10"/><rect x="245" y="182" width="10" height="12" fill="#c98d10"/>
      <g class="pop"><svg x="98" y="56" width="124" height="137" viewBox="0 0 120 132">
        ${PART.ears}${PART.jacket.replace('class="jacket"', 'class="jacket zip"')}${PART.head}${PART.barretina.replace('class="barretina"', 'class="barretina hat-off"')}${PART.cap.replace('class="cap"', 'class="cap cap-drop"')}
      </svg></g>
      <g class="sparkles" fill="#f0605f" stroke="#263f6e" stroke-width="1">
        <path class="spark" d="M82 70l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
        <path class="spark late" d="M240 86l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z"/>
      </g>
      ${confetti}
    </svg>`,
  ];

  // CHImo with a speech bubble. mood: happy | sad | wow | party (ears, eyes and a hop; a still pose with reduced motion).
  // His face is a button: tap it for a tip.
  const chimoSays = (html, big, mood) =>
    `<div class="chimo${big ? ' big' : ''}${mood ? ` mood-${mood}` : ''}">
      <button type="button" class="face" data-act="chimo-tip" aria-label="Ask CHImo for a tip">${CHIMO_PLAIN}</button>
      <div class="bubble">${html}</div></div>`;

  let tipAt = Math.floor(Math.random() * TIPS.length); // the first tip can be any of them, the next never repeats it
  function chimoTip(btn) {
    tipAt = (tipAt + 1 + Math.floor(Math.random() * (TIPS.length - 1))) % TIPS.length;
    const box = btn.closest('.chimo'), bubble = box.querySelector('.bubble');
    let p = bubble.querySelector('.chimo-tip');
    if (!p) { p = document.createElement('p'); p.className = 'chimo-tip'; bubble.appendChild(p); }
    p.innerHTML = `<span aria-hidden="true">${icon('lightbulb')}</span> ${esc(TIPS[tipAt])}`;
    setMood(box, 'wow');
    announce(`CHImo's tip: ${TIPS[tipAt]}`);
  }
  // Restart a mood on an existing CHImo (so the same mood twice still moves).
  function setMood(box, mood) {
    if (!box) return;
    box.classList.remove('mood-happy', 'mood-sad', 'mood-wow', 'mood-party');
    void box.offsetWidth;
    box.classList.add(`mood-${mood}`);
  }

  // ---------- Views ----------

  // Messages said in the same moment (e.g. "Saved" and a new ribbon) are joined, so the second doesn't cut off the first.
  let liveQueue = [], liveTimer = 0;
  const sayLive = () => { clearTimeout(liveTimer); liveTimer = setTimeout(() => { $('#live').textContent = liveQueue.join(' '); liveQueue = []; }, 120); };
  function announce(msg) {
    if (!msg) return;
    if (!liveQueue.includes(msg)) liveQueue.push(msg);
    $('#live').textContent = '';
    // An open dialog (sign, floor map) makes the rest of the page inert, #live included, so nothing there is heard:
    // a message from a timer meanwhile waits until the dialog closes. (The same listener is only added once.)
    const dlg = document.querySelector('dialog[open]');
    if (dlg) { clearTimeout(liveTimer); dlg.addEventListener('close', sayLive, { once: true }); return; }
    sayLive();
  }

  // A selector that finds "the same" control after a re-render, so a timer-driven render can keep focus:
  // its id, or the data-* attributes that say what it does and to what.
  const KEY_DATA = ['act', 'cid', 'cids', 'id', 'preset', 'view', 'herd', 'social', 'map', 'room', 'remove', 'going', 'went', 'bingo', 'journey', 'topic', 'term', 'type', 'z'];
  // Two controls can share a key (two "Show floor map" for the same room), so it also says which one: the n-th match.
  function keyOf(a, root = document) {
    let sel = null;
    if (a.id) sel = `#${CSS.escape(a.id)}`;
    else {
      const parts = KEY_DATA.filter((k) => a.dataset[k] !== undefined).map((k) => `[data-${k}="${CSS.escape(a.dataset[k])}"]`);
      if (parts.length) sel = a.tagName.toLowerCase() + parts.join('');
    }
    return sel ? { sel, n: Math.max(0, [...root.querySelectorAll(sel)].indexOf(a)) } : null;
  }
  const findKey = (key, root = document) => {
    if (!key) return null;
    const all = root.querySelectorAll(key.sel);
    return all[Math.min(key.n, all.length - 1)] || null;
  };
  function focusKey(a) {
    if (!a || a === main || !main.contains(a)) return null;
    return keyOf(a, main);
  }
  // Replace a container's HTML without dropping keyboard focus (the sidebar and "Right now" strip update every minute).
  function swapHtml(el, html) {
    const a = document.activeElement, key = a && a !== el && el.contains(a) ? keyOf(a, el) : null;
    el.innerHTML = html;
    const again = findKey(key, el);
    if (again) again.focus({ preventScroll: true });
  }

  // opts.keepFocus: re-render in place (timer updates); opts.focus: selector to focus instead of the first heading.
  function show(name, opts = {}) {
    const keep = opts.keepFocus ? focusKey(document.activeElement) : null;
    if (name === 'missions') name = 'meet'; // old name of the Meet page
    if (name !== 'feed') lastRate = null; // Undo (button or Z) is only for the choice you just made
    if (name === 'topics' && view !== 'topics') topicsBack = view === 'hi' ? 'meet' : view; // 'hi' without a handshake is the Meet page
    view = name;
    const inApp = IN_APP.includes(name) && state.onboarded; // the quiz is also part of onboarding, without the menu
    $('#sidebar').hidden = !inApp;
    document.body.classList.toggle('with-nav', inApp);
    $('#reset').hidden = !state.onboarded;
    // Changing your topics lights up the tab you came from.
    const tab = TAB_OF[name] || (name === 'topics' && topicsBack ? TAB_OF[topicsBack] || topicsBack : name);
    document.title = VIEW_TITLE[name] ? `${VIEW_TITLE[name]} · YinzCHI` : BASE_TITLE; // the browser tab and screen readers say where you are
    document.querySelectorAll('#tabs button').forEach((b) => {
      if (b.dataset.view === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#plan-count').innerHTML = state.liked.length ? `<span class="sr-only">, </span>${state.liked.length}<span class="sr-only"> saved</span>` : '';
    if (name === 'learn' && !state.learnSeen) { state.learnSeen = true; save(); } // the onboarding quiz doesn't count: Bingo and the glossary are still new
    // A word in the sidebar, a dot on the phone tab bar; screen readers hear the same either way.
    $('#learn-new').innerHTML = state.learnSeen ? '' : '<span class="new-word" aria-hidden="true">New</span><span class="sr-only">, new</span>';
    checkJourney();
    checkRibbons(); // a ribbon, if any, wins the toast
    ({ intro: renderIntro, first: renderFirst, topics: renderTopics, feed: renderFeed, plan: renderPlan, meet: renderMeet, badge: renderBadge,
      hi: renderHi, trends: renderTrends, learn: renderLearn, quiz: renderQuiz, journey: renderJourney, move: renderMove })[name]();
    // Every page has one h1 naming it (the story already shows its own). Visual headings start at h2 under it.
    if (name !== 'intro' && VIEW_TITLE[name]) main.insertAdjacentHTML('afterbegin', `<h1 class="sr-only">${esc(VIEW_TITLE[name])}</h1>`);
    if (name === 'feed' || name === 'quiz') attachSwipe();
    renderBanner();
    renderDemoBadge();
    if (inApp) renderSidebar();
    if (opts.keepFocus) {
      const el = findKey(keep, main);
      if (el) el.focus({ preventScroll: true });
      else if (keep) { // the focused control is gone (e.g. "Add to my plan" became part of the plan): don't drop to the page
        // focusFallback: a selector, or a key (keyOf) for a control that is still there after the render.
        const fb = opts.focusFallback;
        const h = (fb && (typeof fb === 'string' ? main.querySelector(fb) : findKey(fb, main))) || main.querySelector('h2');
        if (h) {
          if (!h.matches('a, button, input, select, textarea')) h.tabIndex = -1;
          h.focus({ preventScroll: true });
          h.scrollIntoView({ block: 'nearest' }); // where focus went is on screen
        }
      }
      return;
    }
    // Focus goes to the first visible heading (what the page is saying now); the hidden h1 only if there is none.
    const h = (opts.focus && main.querySelector(opts.focus)) || main.querySelector('h1:not(.sr-only), h2') || main.querySelector('h1');
    window.scrollTo(0, 0);
    if (h) {
      if (!h.matches('a, button, input, select, textarea')) h.tabIndex = -1;
      h.focus({ preventScroll: true });
      if (opts.focus) h.scrollIntoView({ block: 'nearest' });
    }
  }

  // The break banner sits outside <main> so it shows on every tab. Only touched when its content changes,
  // so a timer never destroys a button someone is about to press.
  function renderBanner() {
    const el = $('#break-banner');
    let html = '';
    if (state.brk && data && win && IN_APP.includes(view)) {
      const r = breakRejoin(state.brk, planStops().stops);
      html = view === 'plan'
        ? `<div class="banner-inner">
          <p><span aria-hidden="true">${icon('coffee')}</span> <strong>On a break until ${time(state.brk.until)}.</strong>
            ${r.slot ? `Then ${esc(r.slot.stop.s.room || 'your next room')} at ${time(r.at)}.` : 'Nothing else on your plan today.'}</p>
          <div class="banner-actions">
            <button type="button" class="btn small-btn primary" data-act="break-back">I'm back early</button>
            <button type="button" class="btn small-btn on-dark" data-act="break-cancel">Cancel break</button>
          </div></div>`
        : `<div class="banner-inner compact">
          <p><span aria-hidden="true">${icon('coffee')}</span> On a break until <strong>${time(state.brk.until)}</strong>${r.slot ? `, then ${esc(roomShort(r.slot.stop.s.room))} at ${time(r.at)}` : ''}.</p>
          <button type="button" class="link" data-view="plan">Go to my plan</button></div>`;
    }
    if (html === bannerHtml) return;
    const hadFocus = el.contains(document.activeElement);
    bannerHtml = html;
    el.innerHTML = html;
    el.hidden = !html;
    if (hadFocus && !html) { const h = main.querySelector('h1:not(.sr-only), h2') || main.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }

  // ---------- Sidebar (wide screens) ----------
  // The tab bar and the sidebar are the same <nav>; CSS decides which one you see. Only the wide layout
  // shows the "Now" card and the herd chip, and only it can be collapsed to icons.

  function applyNavCollapsed() {
    const c = state.navCollapsed;
    document.body.classList.toggle('nav-collapsed', c);
    $('#nav-collapse').setAttribute('aria-expanded', String(!c));
    // A tooltip only when the label is hidden; otherwise it would just repeat the visible text.
    document.querySelectorAll('#tabs button').forEach((b) => {
      if (c) b.title = b.querySelector('.tab-label').textContent; else b.removeAttribute('title');
    });
  }

  // Collapsed sidebar, keyboard: show the focused icon's name next to it. Hover already gets the title tooltip.
  // Screen readers have the name already (sr-only label), so this copy is hidden from them.
  const navTip = document.createElement('div');
  navTip.id = 'nav-tip'; navTip.setAttribute('aria-hidden', 'true'); navTip.hidden = true;
  document.body.appendChild(navTip);
  const hideNavTip = () => { navTip.hidden = true; };
  $('#sidebar').addEventListener('focusin', (e) => {
    const b = e.target.closest('button');
    let keyboard = true; // :focus-visible throws in Safari before 15.4: show the tip there
    try { keyboard = b ? b.matches(':focus-visible') : false; } catch (err) { /* keep true */ }
    const iconOnly = b && (document.body.classList.contains('nav-collapsed') || b.classList.contains('social-chip'));
    if (!b || !iconOnly || !matchMedia('(min-width: 900px)').matches || !keyboard) return hideNavTip();
    const label = b.querySelector('.tab-label, .sb-text');
    const text = ((label && label.textContent) || b.title || b.textContent).replace(/\s+/g, ' ').trim();
    if (!text) return hideNavTip();
    const r = b.getBoundingClientRect();
    navTip.textContent = text;
    navTip.style.left = `${Math.round(r.right + 10)}px`;
    navTip.style.top = `${Math.round(r.top + r.height / 2)}px`;
    navTip.hidden = false;
  });
  $('#sidebar').addEventListener('focusout', hideNavTip);
  // Escape puts away what pops up over the page without being asked for: the name tip and the toast (WCAG 1.4.13).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    hideNavTip();
    const toast = $('#toast');
    if (toast && !toast.hidden) { if (document.activeElement === toast) main.focus(); clearTimeout(showToast.timer); toast.hidden = true; }
  });
  $('#sidebar').addEventListener('scroll', hideNavTip, { passive: true });

  // "in 12 min" for soon, a clock time later today, a weekday and time on another day.
  function relTime(ms, t) {
    const mins = Math.round((ms - t) / 60000), sameDay = ymdOf(ms) === ymdOf(t);
    if (sameDay && mins >= 0 && mins < 90) return mins <= 1 ? `now (${time(ms)})` : `in ${mins} min (${time(ms)})`;
    return sameDay ? `at ${time(ms)}` : `${fmt({ weekday: 'short' }).format(ms)} ${time(ms)}`;
  }
  // A topic as a word vector (its seed words), the same way buildProfile reads your interests.
  function topicVec(name) {
    const topic = TOPICS.find((x) => x[0] === name);
    return normalise(topic ? seedVec(topic[1]) : {});
  }

  // Plan B for a meetup where nobody from your herd turns up: the session closest to your herd's topic that
  // starts soon after the break. People who care about that topic will be in the room, so go early.
  function planB(m, h) {
    const tv = topicVec(TOPICS[h.i][0]);
    let best = null, bestV = 0;
    for (const g of groups) for (const s of g.sessions) {
      if (s.start < m.until - 10 * 60000 || s.start > m.until + 90 * 60000 || ymdOf(s.start) !== ymdOf(m.at)) continue;
      if (state.disliked.includes(g.id)) continue; // you said "Not for me": CHImo keeps his word
      const v = dot(tv, g.vec);
      if (v > bestV) { best = { g, s }; bestV = v; }
    }
    return best;
  }

  // The meetup that is on now, or the next one.
  const nextMeetup = (t) => meetups().find((m) => m.until > t) || null;

  // What to know right now: the clock, where you are or go next (or your break), and your herd's next meetup.
  // Shared by the sidebar (wide screens) and the strip at the top of Discover and My plan (phones).
  function nowParts() {
    const t = now();
    const p = { kicker: isLive() ? 'Now' : 'Demo time', clock: `${fmt({ weekday: 'short' }).format(t)} ${time(t)}`, stop: '', what: '', herd: '' };
    if (state.brk) {
      const r = breakRejoin(state.brk, planStops().stops);
      p.stop = `<span aria-hidden="true">${icon('coffee')}</span> Break until <strong>${time(state.brk.until)}</strong>`;
      if (r.slot) p.what = `Then ${esc(roomShort(r.slot.stop.s.room))} at ${time(r.at)}`;
    } else {
      const stops = planStops().stops;
      const cur = stops.find((x) => x.start <= t && t < x.end), next = stops.find((x) => x.start > t);
      const st = cur || next;
      if (st) {
        const room = /Room\s/.test(st.s.room || '') ? `Room ${roomShort(st.s.room)}` : roomShort(st.s.room);
        const floor = floorShort(st.s.floor);
        p.stop = `<strong>${cur ? 'In' : 'Next'}: ${esc(room)}</strong>${floor ? ` <span class="small">· ${esc(floor)}</span>` : ''}
          <span class="small">${cur ? `until ${time(st.end)}` : esc(relTime(st.start, t))}</span>`;
        p.what = esc(st.s.name);
      } else {
        p.what = state.liked.length ? 'Nothing else on your plan.' : 'Save a few sessions and I\'ll show your next stop here.';
      }
    }
    const m = state.onboarded ? nextMeetup(t) : null;
    if (m) {
      const h = myHerd();
      p.herd = `<span aria-hidden="true">${h.symbol}</span> Your herd ${m.at <= t ? `is meeting now, until ${time(m.until)}` : `meets ${esc(relTime(m.at, t))}`} · ${esc(h.point)}`;
    }
    return p;
  }

  // The phone strip. Hidden from 900px, where the sidebar shows the same.
  const nowStripInner = () => {
    const p = nowParts();
    // "Right now", not "Demo time": on phones the header already says when the demo clock is in use.
    return `<p class="now-top"><span class="kicker">Right now</span> <span class="now-clock">${p.clock}</span></p>
      ${p.stop ? `<p class="now-stop">${p.stop}</p>` : ''}
      ${p.what ? `<p class="small now-what">${p.what}</p>` : ''}
      ${p.herd ? `<p class="now-herd"><button type="button" class="link" data-view="meet">${p.herd}</button></p>` : ''}`;
  };
  const nowStripHtml = () => `<section class="now-strip mob" id="now-strip" aria-label="Right now">${nowStripInner()}</section>`;

  let nowHtml = '', footHtml = '';
  function renderSidebar() {
    if (!data || !win) return;
    const strip = main.querySelector('#now-strip');
    if (strip) { const inner = nowStripInner(); if (strip.dataset.html !== inner) { strip.dataset.html = inner; swapHtml(strip, inner); } }
    const p = nowParts();
    let html = `<p class="sb-kicker">${p.kicker}</p><p class="sb-clock">${p.clock}</p>`
      + (p.stop ? `<p>${p.stop}</p>` : '') + (p.what ? `<p class="small sb-what">${p.what}</p>` : '')
      + (p.herd ? `<p class="small sb-herd-next">${p.herd}</p>` : '');
    html += '<button type="button" class="link sb-link" data-view="plan">Open my plan</button>';
    if (html !== nowHtml) { nowHtml = html; swapHtml($('#now-card'), html); }
    const h = myHerd();
    const foot = `<div class="sb-social" role="group" aria-labelledby="sb-social-h">
        <p class="sb-kicker" id="sb-social-h">Today I'm…</p>
        <div class="sb-social-row">${socialChips('sb')}</div></div>
      ${sidebarHerds(h)}`;
    if (foot !== footHtml) { footHtml = foot; swapHtml($('#sb-foot'), foot); }
  }

  // Every herd you're in. The one you're joining at the next break is in its colour; tap another to join that one.
  function sidebarHerds(h) {
    const hs = myHerds(), many = hs.length > 1;
    return `<div class="sb-herds" role="group" aria-labelledby="sb-herds-h">
      <p class="sb-kicker" id="sb-herds-h">${many ? `My herds (${hs.length})` : 'My herd'}${state.firstTimer ? ` · <span aria-hidden="true">${icon('sprout')}</span> First CHI` : ''}</p>
      <button type="button" class="sb-herd" data-herd="${esc(topicOf(h))}"
        style="background:${h.bg};color:${h.fg}" title="${esc(h.name)}${many ? ', Joining next break' : ''}">
        <span class="sb-herd-symbol" aria-hidden="true">${h.symbolOn}</span><span class="sb-text">${esc(h.name)}${many ? '<span class="sr-only">, </span><span class="sb-going">Joining next break</span>' : ''}</span></button>
      ${many ? `<div class="sb-herd-row">${hs.slice(1).map((x) => `<button type="button" class="sb-herd-chip" data-herd="${esc(topicOf(x))}"
          style="--herd:${x.bg}" title="Join ${esc(x.name)} at the next break">
          <span aria-hidden="true">${x.symbol}</span><span class="sb-text"><span class="sr-only">Join </span> ${esc(topicOf(x))}<span class="sr-only"> herd at the next break</span></span></button>`).join('')}</div>` : ''}
    </div>`;
  }

  // "Open to chat / Happy to listen / Recharging": one choice, shown as pressed buttons.
  // where = 'sb' (sidebar: icon only, the name in a tooltip and for screen readers) or 'meet' (icon and name).
  const socialChips = (where) => Object.entries(SOCIAL).map(([k, s]) =>
    `<button type="button" class="chip social-chip" data-social="${k}" aria-pressed="${state.social === k}"${where === 'sb' ? ` title="${s.label}"` : ''}>
      <span aria-hidden="true">${moodIcon(s)}</span><span class="${where === 'sb' ? 'sr-only' : ''}"> ${s.label}</span></button>`).join('');

  // "Demo time" stays visible in the header on every screen whenever the demo clock is in use.
  function renderDemoBadge() {
    const el = $('#demo-badge');
    const on = !!(data && win && state.onboarded && !isLive());
    el.hidden = !on;
    if (on) el.textContent = `Demo time: ${fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(now())}, ${time(now())}`;
  }

  function renderIntro() {
    const [title, text] = STORY[step];
    const last = step === STORY.length - 1;
    main.innerHTML = `
      <div class="stage">${SCENES[step]}</div>
      <div class="bubble story"><h1>${title}</h1><p>${text}</p></div>
      <div class="steps" aria-hidden="true">${STORY.map((_, i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('')}</div>
      <p class="sr-only">Part ${step + 1} of ${STORY.length}</p>
      <div class="row">
        ${last ? '' : '<button class="btn" data-act="skip-story">Skip the story</button>'}
        <button class="btn primary" data-act="next-story">${last ? 'Let\'s go' : 'Then what?'}</button>
      </div>
      ${IN_HOME_APP ? '<p class="hint"><button class="link" data-view="move">Started in Safari? Bring your progress</button></p>' : ''}
      ${step === 0 ? `<div class="calm-intro">${calmHtml()}</div>` : ''}`;
  }

  // The first pick (onboarding), or a change later ("Change my topics" in Discover, Meet and Trends) that keeps everything else.
  function renderTopics() {
    const again = state.onboarded;
    main.innerHTML = `
      ${chimoSays(again ? '<h2>Your topics</h2><p>Your suggestions and herds follow them. Saved sessions, ribbons and handshakes stay.</p>'
        : '<h2>What are you into?</h2><p>Pick a few. I\'ll learn the rest as we go.</p>')}
      <ul role="list" class="topics">${TOPICS.map(([name]) =>
        `<li><button type="button" class="chip" data-topic="${esc(name)}" aria-pressed="${state.topics.includes(name)}">${tickMark()}${esc(name)}</button></li>`).join('')}</ul>
      <button class="btn primary" data-act="topics-done" ${state.topics.length ? '' : 'disabled'} style="width:100%">${again ? 'Done' : 'Show me sessions'}</button>
      <p class="hint">${again ? 'Keep at least one.' : 'Pick at least one. You can change them any time.'}</p>`;
  }
  const changeTopicsBtn = '<button type="button" class="link" data-act="topics-edit">Change my topics</button>';

  // ---------- First CHI? ----------

  function renderFirst() {
    main.innerHTML = `
      ${chimoSays(`<h2>Is this your first CHI?</h2><p>No wrong answer. First-timers get a quick game about how CHI works, and a <span aria-hidden="true">${icon('sprout')}</span><span class="sr-only">seedling</span> on their herd sign so other first-timers can find them.</p>`, true)}
      <div class="first-pick">
        <button class="btn primary" data-act="first-yes"><span aria-hidden="true">${icon('sprout')}</span> Yes, my first CHI</button>
        <button class="btn" data-act="first-no">I've been before</button>
      </div>
      <p class="hint">You can change this later in Meet.</p>`;
  }

  // ---------- CHI 101: Myth or Fact, and what the programme words mean ----------

  // ---------- CHImo's journey to Pittsburgh ----------
  // The same Atlantic as in the story. CHImo sails along the dashed route from Barcelona (right) to
  // Pittsburgh (left): one stop for every step you've done.
  const ROUTE = [[273, 104], [163, 8], [53, 108]]; // quadratic Bézier: start, control, end
  function routePoint(t) {
    const [a, c, b] = ROUTE, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  }
  function journeyMap(n) {
    const stops = Array.from({ length: JOURNEY.length + 1 }, (_, i) => routePoint(i / JOURNEY.length));
    const [cx, cy] = stops[n];
    const here = n === 0 ? 'still in Barcelona' : n === JOURNEY.length ? 'in Pittsburgh' : `near ${JOURNEY[n - 1].place}`;
    return `<svg class="journey-map" viewBox="0 0 320 220" role="img" aria-label="Map of the Atlantic: CHImo is ${here}, step ${n} of ${JOURNEY.length}.">
      <defs><linearGradient id="jsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4f8f"/><stop offset="1" stop-color="#2a78bd"/></linearGradient></defs>
      <rect width="320" height="220" fill="url(#jsea)"/>
      <text x="160" y="160" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="5" fill="#fff" fill-opacity=".35">ATLANTIC</text>
      <g fill="#f5e6c8" stroke="#263f6e" stroke-width="1.5" stroke-linejoin="round">
        <path d="M-4 -4H100L96 20l21 36-13 31-24 5v9l-11 6-4 25-14 18 2 27-6-13-20-9-19 13-12 10z"/>
        <path d="M128 -4l22 26 17-26z"/>
        <ellipse cx="245" cy="51" rx="5" ry="7"/><ellipse cx="259" cy="46" rx="6" ry="13" transform="rotate(-8 259 46)"/>
        <path d="M324 -4H288v46l-11 14-22 16 8 22-20 2-2 27 11 5 13-9 8-15 6-8 11 2 16 24 6-4-12-26 24-4z"/>
        <path d="M252 133l-12 22-16 35-4 34h104v-96l-31-4-23 6z"/>
      </g>
      <path d="M273 104Q163 8 53 108" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
      ${stops.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === 0 || i === JOURNEY.length ? 6 : 4.5}"
        fill="${i <= n ? '#f4b223' : '#fff'}" stroke="#263f6e" stroke-width="1.5"/>`).join('')}
      <text x="315" y="90" text-anchor="end" font-size="10" font-weight="800" fill="#263f6e">Barcelona</text>
      <text x="27" y="150" text-anchor="middle" font-size="10" font-weight="800" fill="#263f6e">Pittsburgh</text>
      <g class="sailing" transform="translate(${(cx - 17).toFixed(1)} ${(cy - 30).toFixed(1)}) scale(.55)"><g class="bob">${crate(0, 0)}
        <path d="M-10 38h80l-12 16H2z" fill="#f0605f" stroke="#1d1b16" stroke-width="2" stroke-linejoin="round"/></g></g>
    </svg>`;
  }

  // Calendar days in Pittsburgh, not 24-hour blocks: on 9 May it's "tomorrow" all day, whatever the hour.
  const pghDay = (t) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(t).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day) / 86400000;
  };
  const daysToChi = () => pghDay(CHI_START) - pghDay(Date.now());
  const countdown = () => { const d = daysToChi(); return d > 1 ? `CHI 2027 starts in ${d} days.` : d === 1 ? 'CHI 2027 starts tomorrow!' : ''; };

  function renderJourney() {
    const n = journeyDone(), all = JOURNEY.length, done = n === all;
    const next = JOURNEY.findIndex((j) => !j.done());
    main.innerHTML = `
      ${chimoSays(done
        ? `<h2>I made it!</h2><p>Pittsburgh, at last. Thanks for getting me here. ${esc(countdown())} See you at CHI.</p>`
        : `<h2>Help me get to Pittsburgh</h2><p>Every small step you take before CHI sails me one stop closer. ${esc(countdown())}</p>`, false, done ? 'party' : '')}
      <div class="journey-box">${journeyMap(n)}</div>
      <p class="journey-count"><strong>${n} of ${all}</strong> stops${done ? '. Voyager ribbon earned!' : ''}</p>
      <ol role="list" class="journey-steps">${JOURNEY.map((j, i) => {
        const ok = j.done(), cur = i === next;
        return `<li class="${ok ? 'ok' : cur ? 'cur' : ''}">
          <span class="j-icon" aria-hidden="true">${ok ? icon('check') : cur ? icon('sailboat') : '·'}</span>
          <span class="j-body"><strong>${esc(j.task)}</strong><span class="small"> ${arrowSaid(', sails me to')} ${esc(j.place)}${ok ? ' · done' : ''}</span></span>
          ${!ok ? `<button class="btn small-btn${cur ? ' primary' : ''}" data-journey="${i}">Go<span class="sr-only">: ${esc(j.task)}</span></button>` : ''}
        </li>`;
      }).join('')}</ol>
      <p class="small">Nothing here is timed: do one a day, or all of them now.</p>`;
  }

  // The slim line at the top of Discover while CHImo is still at sea.
  function journeyLineHtml() {
    const n = journeyDone();
    if (n >= JOURNEY.length) return '';
    const next = JOURNEY.find((j) => !j.done());
    return `<button type="button" class="journey-line" data-view="journey">
      <span aria-hidden="true">${icon('sailboat')}</span> <span><strong>CHImo's journey: ${n} of ${JOURNEY.length}</strong> · Next: ${esc(next.task)}</span>
      <span class="journey-bar" aria-hidden="true"><span style="width:${Math.round((100 * n) / JOURNEY.length)}%"></span></span></button>`;
  }

  // ---------- CHI Bingo ----------
  function bingoHtml() {
    const lines = bingoLines().length;
    return `<section class="card bingo-card" id="bingo" aria-labelledby="bingo-h">
      <h3 id="bingo-h">CHI Bingo${lines ? ` <span class="bingo-hit">Bingo${lines > 1 ? `<span aria-hidden="true"> ×${lines}</span><span class="sr-only">, ${lines} times</span>` : ''}!</span>` : ''}</h3>
      <p class="small">Tick the moments as they happen at CHI. The ones with a <span aria-hidden="true">${icon('wand-sparkles')}</span><span class="sr-only">magic wand</span> tick themselves when you do them in the app. A full row, column or diagonal earns a ribbon.</p>
      <ul role="list" class="bingo-grid" aria-label="Bingo card, 4 by 4">${BINGO.map((b, i) => {
        const on = bingoOn(b), where = `<span class="sr-only">, row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}</span>`; // a list reads as one line
        return b.auto
          ? `<li class="bingo-sq auto${on ? ' on' : ''}">${tickMark()}<span aria-hidden="true">${icon('wand-sparkles')}</span> ${esc(b.text)}${where}<span class="sr-only">${on ? ': done' : ': not yet, ticks itself'}</span></li>`
          : `<li><button type="button" class="bingo-sq${on ? ' on' : ''}" data-bingo="${b.id}" aria-pressed="${on}">${tickMark()}${esc(b.text)}${where}</button></li>`;
      }).join('')}</ul>
    </section>`;
  }

  function toggleBingo(btn) {
    const id = btn.dataset.bingo, before = bingoLines().length;
    state.bingo = state.bingo.includes(id) ? state.bingo.filter((x) => x !== id) : [...state.bingo, id];
    save();
    const box = main.querySelector('#bingo');
    box.outerHTML = bingoHtml();
    const again = main.querySelector(`[data-bingo="${id}"]`);
    if (again) again.focus();
    const after = bingoLines().length;
    if (after > before) { setMood(main.querySelector('.chimo'), 'party'); announce('Bingo!'); }
    checkRibbons();
  }

  function renderLearn() {
    const played = state.quizFull, warmUp = state.quizDone && !played, n = journeyDone();
    main.innerHTML = `
      ${chimoSays('<h2>CHI 101</h2><p>Everything I wish someone had told me before my first CHI. Well, before my first <em>attempt</em>.</p>')}
      <section class="card journey-card" aria-labelledby="jr-h">
        <h3 id="jr-h">Before CHI: bring me to Pittsburgh</h3>
        <p>${n >= JOURNEY.length ? 'You got me here. Thank you!' : `${n} of ${JOURNEY.length} stops. Next: ${esc(JOURNEY.find((j) => !j.done()).task)}.`} ${esc(countdown())}</p>
        <span class="journey-bar big" aria-hidden="true"><span style="width:${Math.round((100 * n) / JOURNEY.length)}%"></span></span>
        <button class="btn primary block" data-view="journey">${n >= JOURNEY.length ? 'See the map' : 'Open the map'}</button>
      </section>
      ${bingoHtml()}
      <section class="card quiz-intro" aria-labelledby="mof-h">
        <h3 id="mof-h">Myth or Fact?</h3>
        <p>${CULTURE.length} things people believe about CHI. Guess, then I'll tell you how it really works. About two minutes.</p>
        ${played ? `<p class="small">Your best: ${state.quizBest} of ${CULTURE.length}.</p>`
          : warmUp ? `<p class="small">You played the 3-card warm-up. The full game has ${CULTURE.length}.</p>` : ''}
        <button class="btn primary block" data-act="quiz-start">${played ? 'Play again' : warmUp ? `Play all ${CULTURE.length}` : 'Play Myth or Fact'}</button>
      </section>
      <section class="card" aria-labelledby="gl-h">
        <h3 id="gl-h">Words in the programme</h3>
        <p class="small">Tap the coloured label on any session to see these again.</p>
        <dl class="glossary">${Object.entries(GLOSSARY).map(([k, v]) => `<div><dt>${tag(k, true)}</dt><dd>${esc(v)}</dd></div>`).join('')}
          <div><dt><span class="tag">P1 · Room 114</span></dt><dd>${esc(ROOM_HINT)}</dd></div></dl>
      </section>
      <section class="card" aria-labelledby="tips-h">
        <h3 id="tips-h">Little survival tips</h3>
        <ul class="items">${TIPS.slice(0, 6).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="small">Tap me anywhere in the app for more.</p>
      </section>`;
  }

  // Onboarding plays a short round (3 cards) so the first session shows up quickly; CHI 101 plays all of them.
  const QUICK_ROUND = [0, 1, 3];
  function startQuiz(from) {
    const cards = from === 'onboarding' ? QUICK_ROUND : CULTURE.map((_, i) => i);
    quiz = { i: 0, score: 0, answer: null, from, cards };
    show('quiz');
  }

  function answerQuiz(saysFact) {
    if (!quiz || quiz.answer !== null || quiz.i >= quiz.cards.length) return;
    quiz.answer = saysFact;
    if (saysFact === CULTURE[quiz.cards[quiz.i]].fact) quiz.score++;
    show('quiz', { focus: '#quiz-verdict' });
  }

  function renderQuiz() {
    if (!quiz) quiz = { i: 0, score: 0, answer: null, from: 'learn', cards: CULTURE.map((_, i) => i) };
    const n = quiz.cards.length, short = n < CULTURE.length;
    const dots = `<div class="steps quiz-steps" aria-hidden="true">${quiz.cards.map((_, i) => `<span class="${i < quiz.i ? 'done' : i === quiz.i ? 'on' : ''}"></span>`).join('')}</div>`;

    if (quiz.i >= n) { // the end
      const s = quiz.score, great = s >= n - 1;
      const line = great ? 'You know CHI better than I did after three of them.' : s >= n / 2 ? 'Not bad at all. You\'ll fit right in.' : 'That\'s why we play. Now you know more than most first-timers.';
      main.innerHTML = `
        ${chimoSays(`<h2>${s} of ${n}!</h2><p>${line}</p>`, true, 'party')}
        <section class="card">${quiz.newRibbon ? '<p><strong>Culture-savvy</strong> ribbon earned. It\'s on your badge.</p>' : ''}
          <p class="small">${short ? `There are ${CULTURE.length - n} more cards in CHI 101 (in the menu), with what the programme words mean.`
            : 'CHI 101 in the menu has all the answers, and what the programme words mean.'}</p></section>
        <div class="row">
          ${quiz.from === 'onboarding' ? '<button class="btn primary" data-act="quiz-finish">Now pick my topics</button>'
            : '<button class="btn" data-act="quiz-start">Play again</button><button class="btn primary" data-view="feed">Find sessions</button>'}
        </div>`;
      return;
    }

    const c = CULTURE[quiz.cards[quiz.i]], answered = quiz.answer !== null, right = answered && quiz.answer === c.fact;
    const mood = !answered ? '' : right ? 'happy' : 'wow';
    const bubble = !answered
      ? `<h2>Myth or fact?</h2><p>Card ${quiz.i + 1} of ${n}${short ? ', a quick round' : ''}. What do you think?</p>`
      : `<h2>${right ? 'Yes!' : 'Ooh, not quite.'}</h2><p>Card ${quiz.i + 1} of ${n}. Score: ${quiz.score}.</p>`;
    main.innerHTML = `
      ${chimoSays(bubble, false, mood)}
      ${dots}
      <article class="card quiz-card${answered ? ' flipped' : ''}" aria-labelledby="quiz-q" tabindex="-1">
        <p class="quiz-kicker">${answered ? (c.fact ? 'Fact' : 'Myth') : 'True or not?'}</p>
        <p class="quiz-q" id="quiz-q">“${esc(c.q)}”</p>
        ${answered ? `<p class="quiz-a" id="quiz-verdict"><span aria-hidden="true">${icon(right ? 'circle-check' : 'lightbulb')}</span> ${right ? '<span class="sr-only">Right. </span>' : '<span class="sr-only">Not quite. </span>'}${esc(c.a)}</p>` : ''}
      </article>
      ${answered
        ? `<button class="btn primary block" data-act="quiz-next">${quiz.i === n - 1 ? 'See my score' : 'Next card'}</button>`
        : `<div class="row"><button class="btn no" data-act="quiz-myth"><span aria-hidden="true">${icon('x')}</span> Myth</button><button class="btn yes" data-act="quiz-fact"><span aria-hidden="true">${icon('check')}</span> Fact</button></div>
          <p class="hint kbd-hint">Swipe the card, or keyboard: ${keyIcon('arrow-left', 'Left arrow:')} myth · ${keyIcon('arrow-right', 'Right arrow:')} fact</p>`}
      ${quiz.from === 'onboarding' && !answered ? '<p class="hint"><button class="link" data-act="quiz-skip">Skip the game</button></p>' : ''}`;
  }

  // Drag a card sideways: left = "not for me" / myth, right = "interested" / fact. The buttons do the same.
  // Pinch-zoomed in (the page is bigger than the screen): one finger has to move around the page, so the cards
  // don't take sideways drags then (html.zoomed lets the browser pan them, see styles.css).
  const zoomedIn = () => !!window.visualViewport && visualViewport.scale > 1.01;
  if (window.visualViewport) {
    const markZoom = () => document.documentElement.classList.toggle('zoomed', zoomedIn());
    visualViewport.addEventListener('resize', markZoom);
    markZoom();
  }

  function attachSwipe() {
    const card = main.querySelector(view === 'quiz' ? '.quiz-card:not(.flipped)' : 'article.card');
    if (!card) return;
    let x0 = null, y0 = 0, dx = 0, id = null;
    const reset = () => { card.style.transform = ''; card.classList.remove('dragging', 'lean-l', 'lean-r'); x0 = null; };
    card.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) { reset(); return; } // a second finger means pinch-zoom, not a swipe
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType !== 'mouse' && zoomedIn()) return; // zoomed in: one finger moves around the page, it doesn't rate
      if (e.target.closest('a, button, summary, details[open], .plain')) return; // the plain-words note can be selected and read
      x0 = e.clientX; y0 = e.clientY; dx = 0; id = e.pointerId;
    });
    card.addEventListener('pointermove', (e) => {
      if (x0 === null || e.pointerId !== id) return;
      if (e.pointerType === 'mouse' && e.buttons === 0) { reset(); return; } // the button was let go outside the card
      dx = e.clientX - x0;
      if (Math.abs(e.clientY - y0) > Math.abs(dx) && !card.classList.contains('dragging')) { reset(); return; } // scrolling
      if (Math.abs(dx) > 8) { card.classList.add('dragging'); try { card.setPointerCapture(id); } catch (err) { /* ignore */ } }
      card.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`;
      card.classList.toggle('lean-r', dx > 40); card.classList.toggle('lean-l', dx < -40);
    });
    const end = () => {
      if (x0 === null) return;
      const d = dx; reset();
      if (Math.abs(d) < 90) return;
      if (view === 'quiz') answerQuiz(d > 0); else rate(d > 0);
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', reset);
  }

  function pickNext() {
    const seen = new Set([...state.liked, ...state.disliked]);
    // Don't keep serving the same topic: penalise sessions close to the last few you rated.
    const recent = [...state.liked.slice(-3), ...state.disliked.slice(-1)].map((id) => byId.get(id)).filter(Boolean);
    let best = null, bestScore = -Infinity;
    for (const g of groups) {
      if (seen.has(g.id)) continue;
      const s = score(g.vec) - 0.6 * Math.max(0, ...recent.map((r) => dot(r.vec, g.vec)));
      if (s > bestScore) { best = g; bestScore = s; }
    }
    return best ? { id: best.id, lucky: false } : null;
  }

  function pickLucky() {
    const seen = new Set([...state.liked, ...state.disliked]);
    if (current) seen.add(current.id);
    const ranked = groups.filter((g) => !seen.has(g.id)).sort((a, b) => score(b.vec) - score(a.vec));
    if (!ranked.length) return null;
    // Not the obvious picks, not noise either: a middle band, then the least crowded ones.
    const band = ranked.slice(Math.floor(ranked.length * 0.08), Math.max(1, Math.floor(ranked.length * 0.45)));
    const quiet = (band.length ? band : ranked).sort((a, b) => crowd(a.id) - crowd(b.id)).slice(0, 6);
    return { id: quiet[Math.floor(Math.random() * quiet.length)].id, lucky: true };
  }

  function itemList(g, limit) {
    const items = g.items.map((i) => data.contents[i]).sort((a, b) => score(b.vec) - score(a.vec));
    const li = (c) => `<li>${esc(c.t)}${c.au ? `<span class="au">${esc(c.au)}</span>` : ''}</li>`;
    const full = (c) => `<li><strong>${esc(c.t)}</strong>${c.au ? `<span class="au">${esc(c.au)}</span>` : ''}
      <span class="abs">${esc(c.a)}</span>${safeLink(c.doi) ? ` <a href="${esc(c.doi)}" target="_blank" rel="noopener">Open in ACM DL<span class="sr-only"> (new tab)</span></a>` : ''}</li>`;
    return `<ul class="items">${items.slice(0, limit).map(li).join('')}</ul>
      <details><summary class="more">${caret()}Read more (${items.length} ${items.length === 1 ? 'item' : 'items'})</summary><ul class="items">${items.map(full).join('')}</ul></details>`;
  }

  function renderFeed() {
    if (!current || !byId.has(current.id) || state.liked.includes(current.id) || state.disliked.includes(current.id)) current = pickNext();
    // Undo lasts while the card that came after the choice is shown (or the "that's everything" page after the last one).
    if (lastRate && lastRate.fresh) { lastRate.fresh = false; lastRate.next = current ? current.id : null; }
    const undo = canUndo() ? ` <button type="button" class="link undo" data-act="undo-rate">Undo<span class="sr-only">: bring back ${esc(byId.get(lastRate.id).name)}</span></button>` : '';
    if (!current) {
      said = ''; saidMood = ''; // or the last remark would turn up on a card that comes back later
      main.innerHTML = chimoSays(`<h2>That's everything.</h2><p>You went through the whole programme. Even I never managed that.${undo}</p>`);
      return;
    }
    const g = byId.get(current.id);
    const why = reasons(g.vec), rank = matchRank(g);
    const intro = said || (current.lucky
      ? 'I got lost and wandered into this one. Not your usual trail, but hear me out.'
      : 'Here\'s one I think you\'d like.');
    const mood = saidMood || (current.lucky ? 'wow' : '');
    said = ''; saidMood = '';
    main.innerHTML = `
      ${nowStripHtml()}
      ${journeyLineHtml()}
      ${chimoSays(`<p>${intro}${undo}</p>`, false, mood)}
      <article class="card${current.lucky ? ' lucky' : ''}" aria-labelledby="card-title" tabindex="-1">
        <div class="meta">${tag(g.type)}${factsHtml(g)}</div>
        <h2 id="card-title">${esc(g.name)}</h2>
        ${noteFor(g.id) ? `<p class="plain-row">${plainBtn(g.id)}</p>` : ''}
        <div class="why">
          <p class="why-h">Why this?</p>
          ${current.lucky ? '<p>Few people have saved this one. <span class="small">(Crowd numbers are simulated in this prototype.)</span></p>' : ''}
          <p>${why.length ? `Words you seem into: <strong>${why.map(esc).join(', ')}</strong>${risingBadge(why[0])}` : 'A bit outside what you picked so far.'}</p>
          <div class="match"><span class="match-bar" aria-hidden="true"><span style="width:${rank}%"></span></span>
            <span class="small">In the top ${Math.max(1, 100 - rank)}% of sessions for your interests</span></div>
        </div>
        ${itemList(g, 3)}
      </article>
      <div class="row">
        <button class="btn no" data-act="dislike"><span aria-hidden="true">${icon('x')}</span> Not for me</button>
        <button class="btn yes" data-act="like"><span aria-hidden="true">${icon('heart')}</span> Interested</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn primary" data-act="lucky"><span aria-hidden="true">${icon('clover')}</span> Surprise me, CHImo</button>
      </div>
      <p class="hint kbd-hint">Swipe the card, or keyboard on the card: ${keyIcon('arrow-left', 'Left arrow:')} not for me · ${keyIcon('arrow-right', 'Right arrow:')} interested · Ctrl/${keyIcon('command', 'Command')}+Z undo</p>
      <p class="small source">Source: ${esc(data.conference.name)} programme, ${groups.length} sessions. Suggestions come from the words in titles and abstracts, matched to your topics and to what you rate. ${changeTopicsBtn}</p>`;
  }

  // The facts of a session as a short list: when, how long, where, how many talks.
  function factsHtml(g) {
    const s = g.sessions[0], mins = Math.round((s.end - s.start) / 60000);
    const facts = [
      `${fmt({ weekday: 'short' }).format(s.start)} ${range(s)}${g.sessions.length > 1 ? ` (+${g.sessions.length - 1} more)` : ''}`,
      `${mins} min`,
      s.room || 'Room to be announced',
      `${g.items.length} ${g.items.length === 1 ? 'talk' : 'talks'}`,
    ];
    return `<ul role="list" class="facts">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`;
  }

  // How close a session is to your profile, as a rank among all sessions: easier to read than a cosine.
  function matchRank(g) {
    const mine = score(g.vec);
    let below = 0;
    for (const x of groups) if (x !== g && score(x.vec) < mine) below++;
    return Math.round((100 * below) / Math.max(1, groups.length - 1));
  }

  // Session type -> coloured tag (colours live in styles.css as .t-*). Tapping it explains the word (GLOSSARY);
  // plain = just the label (for the glossary itself).
  const tag = (type, plain) => {
    const cls = `tag t-${typeCls(type)}`, label = esc(type || 'Session');
    return plain ? `<span class="${cls}">${label}</span>`
      : `<button type="button" class="${cls} tag-btn" data-act="explain" data-type="${label}" aria-expanded="false" title="${label}: what does this mean?">${label}<span class="sr-only">: what does this mean?</span></button>`;
  };

  // Show what a session type means right under the line with the tag; tap again to hide it.
  function explain(btn) {
    const host = btn.closest('.meta, p, div, li') || btn.parentElement;
    const next = host.nextElementSibling;
    if (next && next.classList.contains('explain')) {
      next.remove(); btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-controls'); return; // nothing left to point at
    }
    const type = btn.dataset.type;
    const text = GLOSSARY[type] || 'A session in the CHI programme.';
    const box = document.createElement('div');
    box.className = 'explain';
    box.id = `explain-${Math.random().toString(36).slice(2, 8)}`;
    box.innerHTML = `<span class="explain-face" aria-hidden="true">${CHIMO_PLAIN}</span>
      <p><strong>${esc(type)}:</strong> ${esc(text)}<br><span class="small">${esc(ROOM_HINT)}</span></p>`;
    host.after(box);
    const learned = !state.seen.types.includes(type);
    if (learned) { state.seen.types.push(type); state.seen.words++; save(); }
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-controls', box.id);
    announce(`${type}: ${text}`);
    // Journey "learn 3 programme words" and Bingo "Learned a CHI word": the step and any ribbon show now, after the word.
    if (learned) { checkJourney(); checkRibbons(); }
  }

  const roomShort = (name) => { const m = /Room\s+(.+)$/.exec(name || ''); return m ? m[1] : (name || '?'); };
  const floorName = (i) => (data.floors && data.floors[i] ? data.floors[i].name : '');
  const floorShort = (i) => floorName(i).split(' - ').pop();

  // Estimated talk times: the session split evenly in programme order (the feed has no per-talk times).
  function estimateTalks(s) {
    const items = Array.isArray(s.items) ? s.items : []; // a session without listed talks has none to estimate
    const len = (s.end - s.start) / (items.length || 1);
    return items.map((id, i) => ({ start: s.start + i * len, end: s.start + (i + 1) * len, s, c: data.contents[id], cid: id }));
  }

  function hopPlan(sessions) {
    const cand = [];
    for (const s of sessions) for (const x of estimateTalks(s)) cand.push(Object.assign(x, { score: score(x.c.vec) }));
    // At most one room change per slot: either stay put, or leave session A for session B once.
    const HOP_COST = 0.05;
    const bySession = sessions.map((s) => cand.filter((x) => x.s === s));
    let best = null;
    // lost: the part of the first talk after a hop that you miss while walking over.
    const consider = (list, hops, lost = 0) => {
      // Weighted by time (in 15-minute talk units), so a session with more, shorter talks doesn't win just for that.
      const total = list.reduce((sum, x) => sum + x.score * (x.end - x.start) / 900000, 0) - hops * HOP_COST - lost;
      if (!best || total > best.total) best = { total, list };
    };
    bySession.forEach((a) => consider(a, 0));
    for (const a of bySession) for (const b of bySession) {
      if (a === b) continue;
      for (const x of b.slice(1)) {
        const head = a.filter((p) => p.end <= x.start + 1000);
        const tail = b.filter((p) => p.start >= x.start - 1000);
        if (!head.length || !tail.length) continue;
        // The walk (same estimate as everywhere: 4 min, 8 to change floor) eats into B's first talk, unless the gap covers it.
        const gap = tail[0].start - head[head.length - 1].end;
        const late = Math.min(tail[0].end - tail[0].start, Math.max(0, travelMin({ s: a[0].s }, { s: b[0].s }) * 60000 - gap));
        consider(head.concat(tail), 1, tail[0].score * late / 900000);
      }
    }
    return best.list;
  }

  // Turn saved sessions into "stops": where to be, from when to when.
  function buildStops(liked) {
    const slots = new Map();
    for (const g of liked) for (const s of g.sessions) {
      if (!slots.has(s.start)) slots.set(s.start, []);
      slots.get(s.start).push(Object.assign({ gid: g.id }, s));
    }
    const stops = [];
    let clashes = 0;
    for (const start of [...slots.keys()].sort((a, b) => a - b)) {
      const list = slots.get(start);
      if (list.length === 1) {
        const s = list[0];
        stops.push({ start: s.start, end: s.end, s, talks: null, others: [] });
        continue;
      }
      clashes++;
      if (state.prefs.gentle) {
        // Gentle route: one room per time slot (no hopping between talks), and when two sessions are close,
        // the one on the floor you're already on.
        const prev = stops[stops.length - 1];
        const value = (s) => score(byId.get(s.gid).vec) - (prev && prev.s.floor !== s.floor ? GENTLE_FLOOR_COST : 0);
        const pick = list.slice().sort((a, b) => value(b) - value(a))[0];
        stops.push({ start: pick.start, end: pick.end, s: pick, talks: null, others: list.filter((s) => s !== pick) });
        continue;
      }
      const picked = hopPlan(list);
      const kept = new Set(picked.map((x) => x.s));
      const skipped = list.filter((s) => !kept.has(s));
      let first = true; // the skipped sessions (clash note + Remove buttons) go on the slot's first stop only
      for (const x of picked) {
        const last = stops[stops.length - 1];
        if (!first && last && last.talks && last.s === x.s) { last.end = x.end; last.talks.push(x); }
        else { stops.push({ start: x.start, end: x.end, s: x.s, talks: [x], others: first ? skipped : [] }); first = false; }
      }
    }
    return { stops, clashes };
  }

  function legBetween(prev, stop) {
    const gap = Math.round((stop.start - prev.end) / 60000);
    const wait = gap >= 5 ? ` · ${gap} min break` : '';
    if (prev.s.room === stop.s.room) return { move: false, html: `Stay in ${esc(roomShort(stop.s.room))}${wait}` };
    const gentle = state.prefs.gentle;
    const floors = prev.s.floor === stop.s.floor
      ? 'same floor'
      : `change floor: ${esc(floorShort(prev.s.floor) || '?')} ${arrowSaid('to')} ${esc(floorShort(stop.s.floor) || '?')}${gentle ? ' (lift or stairs, take your time)' : ''}`;
    const hurry = gap < 5 ? (gentle ? ' · no rush: coming in after the first talk is fine' : ' · slip out between talks') : '';
    return { move: true, html: `Walk to ${esc(roomShort(stop.s.room))} · ${floors}${wait}${hurry}` };
  }

  // Gentle route: how much a floor change costs when choosing between two sessions in the same slot
  // (scores are cosine similarities, so 0.05 only tips close calls), and when to suggest a rest.
  const GENTLE_FLOOR_COST = 0.05;
  const GENTLE_REST_AFTER = 120 * 60000; // two hours of talks without a real break
  const GENTLE_REAL_BREAK = 30 * 60000;  // a gap this long counts as a rest already

  // After which stops of one day to suggest a rest: every time you've been in talks for two hours
  // without a gap of at least 30 minutes.
  function restAfter(list) {
    const out = new Set();
    let since = list.length ? list[0].start : 0;
    list.forEach((st, i) => {
      const next = list[i + 1];
      if (next && next.start - st.end >= GENTLE_REAL_BREAK) { since = next.start; return; }
      if (st.end - since >= GENTLE_REST_AFTER && next) { out.add(i); since = next.start; }
    });
    return out;
  }

  // ---------- Find my way back ----------
  // Pure helpers (no DOM, no state writes): stops come from buildStops, times are epoch ms.

  const planStops = () => buildStops(state.liked.map((id) => byId.get(id)).filter(Boolean));

  // Every talk on the route, in time order. Clash slots use hopPlan's chosen talks; the rest are estimated.
  function talkSlots(stops) {
    const out = [];
    for (const stop of stops) for (const x of (stop.talks || estimateTalks(stop.s))) out.push({ start: x.start, end: x.end, c: x.c, cid: x.cid, stop });
    return out.sort((a, b) => a.start - b.start);
  }

  // Where you are at time t: the stop in progress, else the last stop earlier the same day, else null.
  function whereAt(stops, t) {
    let at = null;
    for (const st of stops) {
      if (st.start <= t && t < st.end) return st;
      if (st.end <= t && day(st.end) === day(t)) at = st;
    }
    return at;
  }

  // Minutes to get from one stop to another. Placeholders until the CHI 2027 venue is known; shown as estimates.
  // The "extra time on top of walking" preference is added to these, never instead of them.
  const WALK_SAME_FLOOR = 4, WALK_NEW_FLOOR = 8;
  function travelMin(from, to, extra) {
    const newFloor = from && from.s.floor >= 0 && to.s.floor >= 0 && from.s.floor !== to.s.floor;
    return (newFloor ? WALK_NEW_FLOOR : WALK_SAME_FLOOR) + (extra || 0); // unknown floor: an ordinary walk
  }

  // Half-day presets end at the programme's own gaps (see partsOf): lunch, then the evening block.
  const halfOf = (t) => { const p = partsOf(t); return t < p.morning ? 'morning' : t < p.afternoon ? 'afternoon' : null; };
  // half-morning / half-afternoon: the half it was offered for. Pressed later (the page sat open over lunch), it has passed.
  function presetEnd(preset, t) {
    if (preset === 'half-morning' || preset === 'half-afternoon') { const h = halfOf(t); return h && preset === `half-${h}` ? partsOf(t)[h] : null; }
    const n = Number(preset);
    return [15, 30, 60].includes(n) ? t + n * 60000 : null;
  }

  // A good session you haven't saved, on a given floor, that you can walk into between talks after the break.
  const GOOD_MATCH = 0.12; // minimum profile match to call it "good"
  function unplannedOnFloor(floor, from, t, until, prefs) {
    const seen = new Set([...state.liked, ...state.disliked]), today = day(t);
    let best = null;
    for (const s of data.sessions) {
      if (s.floor !== floor || s.end <= until || day(s.start) !== today) continue;
      const g = groupOf.get(s.items[0]);
      if (!g || seen.has(g.id)) continue;
      const stop = { start: s.start, end: s.end, s: Object.assign({ gid: g.id }, s), talks: null, others: [] };
      const travel = travelMin(from, stop, prefs.extraMin);
      const x = estimateTalks(stop.s).find((y) => y.start >= until + travel * 60000);
      if (!x) continue;
      const sc = score(g.vec);
      if (sc >= GOOD_MATCH && (!best || sc > best.sc)) best = { sc, slot: { start: x.start, end: x.end, c: x.c, cid: x.cid, stop }, at: x.start, travel, from };
    }
    return best;
  }

  // One rejoin point: the earliest talk start the same day that you can reach after the break.
  // Talk starts are the boundaries between talks, so you never walk in mid-talk.
  // Same floor: saved talks on your floor first; then a good unplanned session on that floor;
  // then, honestly flagged, the next saved stop on another floor.
  function findRejoin({ stops, t, until, prefs }) {
    const from = whereAt(stops, t), today = day(t);
    const fromFloor = from && from.s.floor >= 0 ? from.s.floor : -1;
    let fallback = null;
    for (const x of talkSlots(stops)) {
      if (x.start < t || day(x.start) !== today) continue;
      const travel = travelMin(from, x.stop, prefs.extraMin);
      if (x.start < until + travel * 60000) continue;
      const cand = { slot: x, at: x.start, travel, from };
      if (!prefs.sameFloor) return cand;
      if (fromFloor < 0) return Object.assign(cand, { floorUnknown: true });
      if (x.stop.s.floor === fromFloor) return Object.assign(cand, { sameFloor: true });
      if (!fallback) fallback = Object.assign(cand, { floorChange: true });
    }
    if (prefs.sameFloor && fromFloor >= 0) {
      const alt = unplannedOnFloor(fromFloor, from, t, until, prefs);
      if (alt) return Object.assign(alt, { unplanned: true, sameFloor: true });
    }
    if (fallback) return fallback;
    return { slot: null, from, tomorrow: stops.find((st) => st.start > t && day(st.start) !== today) || null };
  }
  const breakRejoin = (b, stops) => findRejoin({ stops, t: b.from, until: b.until, prefs: state.prefs });

  // Talks on the route that overlap [from, to), including the one in progress. Multi-part workshops once.
  function missedTalks(stops, from, to) {
    const seen = new Set();
    return talkSlots(stops).filter((x) => x.end > from && x.start < to && !seen.has(x.cid) && seen.add(x.cid));
  }
  const missEnd = (b, r) => (r.slot ? r.at : dayEnd(b.from));

  // ---------- Find my way back: views ----------

  const typeCls = (type) => (type || 'session').toLowerCase().replace(/[^a-z]+/g, '-');
  const roomText = (s) => esc(s.room || 'Room to be announced');
  const safeLink = (u) => typeof u === 'string' && /^https:\/\//i.test(u); // DOIs and other links from the data: https only
  const floorText = (f) => esc(floorName(f) || 'floor not announced yet');
  const mapBtn = (s) => (s.floor >= 0 && data.floors && data.floors[s.floor] && data.floors[s.floor].map
    ? `<button type="button" class="btn small-btn" data-map="${s.floor}" data-room="${esc(s.room)}">Show floor map<span class="sr-only"> for ${roomText(s)}</span></button>` : '');
  // A hop stop starts mid-session (stop.start after s.start): walking in then is between talks, not at the start.
  const entryLine = (r) => (r.at === r.slot.stop.s.start
    ? 'The session starts then.'
    : `You slip in between talks, just before “${esc(r.slot.c.t)}”.`);
  const travelLine = (r) => `About ${r.travel} min to get there${state.prefs.extraMin ? `, including your ${state.prefs.extraMin} extra minutes` : ''}. Walking times are estimates.`;

  function rejoinBlock(r) {
    const s = r.slot.stop.s;
    return `<div class="rejoin-row">
        <div class="door t-${typeCls(s.type)}" aria-hidden="true"><span class="door-room${roomShort(s.room).length > 6 ? ' long' : ''}">${esc(roomShort(s.room))}</span><span class="door-floor">${esc(floorShort(s.floor))}</span></div>
        <div class="stop-body">
          <p class="time">${time(r.at)}</p>
          <p class="where"><span class="sr-only">Room: </span>${roomText(s)}<span class="small"> · ${floorText(s.floor)}</span></p>
          <p class="what">${tag(s.type)} ${esc(s.name)}</p>
          ${r.unplanned ? '<p class="unplanned">Not in your plan, but I think you\'d like it</p>' : ''}
          <p class="small">${entryLine(r)}</p>
          ${r.unplanned ? `<button type="button" class="btn small-btn yes" data-act="take" data-id="${s.gid}"><span aria-hidden="true">${icon('heart')}</span> Add to my plan<span class="sr-only">: ${esc(s.name)}</span></button>` : ''}
        </div>
      </div>`;
  }

  function floorNote(r) {
    if (r.floorChange) {
      const a = floorShort(r.from.s.floor), b = floorShort(r.slot.stop.s.floor) || '?';
      return `<p class="why">Honest answer: nothing you saved, and no good unplanned session, is left today on your floor (${esc(a)}). Your next saved stop is on <strong>${esc(floorName(r.slot.stop.s.floor) || 'another floor')}</strong>, so this means a floor change: ${esc(a)} ${arrowSaid('to')} ${esc(b)}.</p>`;
    }
    if (r.floorUnknown) return '<p class="why">I don\'t know which floor you\'re on yet (no earlier stop today, or its floor isn\'t announced), so I picked your next stop.</p>';
    if (r.sameFloor) return `<p class="small">Same floor as your last stop (${esc(floorShort(r.from.s.floor))}).</p>`;
    return '';
  }

  function rejoinCardHtml(stops) {
    const b = state.brk, r = breakRejoin(b, stops);
    const missed = missedTalks(stops, b.from, missEnd(b, r));
    const nextDay = r.tomorrow
      ? ` Your next stop is ${esc(day(r.tomorrow.start))} at ${time(r.tomorrow.start)} in ${roomText(r.tomorrow.s)}.` : '';
    const top = r.slot
      ? `<h3 id="break-h">Rejoin at ${time(r.at)} in ${roomText(r.slot.stop.s)}</h3>
        ${rejoinBlock(r)}
        <p class="small">Your break ends at ${time(b.until)}. ${travelLine(r)}</p>
        ${floorNote(r)}
        <div class="stop-actions">${mapBtn(r.slot.stop.s)}</div>`
      : `<h3 id="break-h">No need to rush back today</h3>
        <p>Your break ends at ${time(b.until)}, and nothing else on your plan today starts after that.${nextDay}</p>`;
    const list = missed.length
      ? `<ul role="list" class="missed-list">${missed.map((x) => `
          <li><p><span class="when">${time(x.start)}</span> ${esc(x.c.t)}</p>
            <p class="small">${esc(x.stop.s.name)}</p>
            <button type="button" class="chip" data-act="catch-toggle" data-cid="${x.cid}" aria-pressed="${state.catchUp.includes(x.cid)}">${tickMark()}Catch up later<span class="sr-only">: ${esc(x.c.t)}</span></button></li>`).join('')}</ul>
        ${missed.length > 1 ? `<button type="button" class="btn small-btn" data-act="catch-all" data-cids="${missed.map((x) => x.cid).join(',')}">Save all for later<span class="sr-only"> (${missed.length} talks)</span></button>` : ''}
        <p class="small">Talk times are estimated from the order within each session.</p>`
      : '<p>Nothing. Your break fits between talks.</p>';
    return `<section class="card rejoin-card" aria-labelledby="break-h">
      ${top}
      <h4 id="miss-h">You'll miss</h4>
      ${list}
    </section>`;
  }

  function noticeHtml(n) {
    const r = n.r;
    return `<section class="card notice" aria-labelledby="back-h">
      <h3 id="back-h">${esc(n.title)}</h3>
      ${r.slot
        ? `<p>${n.ended ? 'Head' : 'Next good moment to walk in'}: <strong>${time(r.at)}</strong>, ${roomText(r.slot.stop.s)} · ${floorText(r.slot.stop.s.floor)}. ${entryLine(r)}</p>
          <p class="small">${travelLine(r)}</p>${floorNote(r)}<div class="stop-actions">${mapBtn(r.slot.stop.s)}</div>`
        : '<p>Nothing else on your plan today.</p>'}
    </section>`;
  }

  function breakSectionHtml(stops, t) {
    if (state.brk) return rejoinCardHtml(stops);
    let html = '';
    // Only a fresh notice (a break that just ended): not hours later, and not one whose rejoin time has passed.
    if (notice && t - notice.at < 2 * 60000 && (!notice.r.slot || notice.r.at >= t)) html = noticeHtml(notice);
    notice = null;
    const today = day(t);
    const left = talkSlots(stops).filter((x) => day(x.start) === today && x.end > t);
    if (!left.length) {
      const next = stops.find((st) => st.start > t);
      return `${html}<section class="card break-panel" aria-labelledby="fmwb-h">
        <h3 id="fmwb-h">Find my way back</h3>
        <p>Nothing left on your plan today, so take all the break you need.${next ? ` Your next stop is ${esc(day(next.start))} at ${time(next.start)} in ${roomText(next.s)}.` : ''}</p>
      </section>`;
    }
    const half = halfOf(t);
    const halfEnd = half && partsOf(t)[half];
    const presets = [['15', '15 minutes'], ['30', '30 minutes'], ['60', '1 hour']];
    if (half && left.some((x) => x.start < halfEnd)) presets.push([`half-${half}`, half === 'morning' ? 'Rest of this morning' : 'Rest of the afternoon']);
    const p = state.prefs;
    return `${html}<section class="card break-panel" aria-labelledby="fmwb-h">
      <h3 id="fmwb-h">Find my way back</h3>
      <p>Step out whenever you need to. I'll find one good moment to rejoin, between talks, and tell you what you'll miss.</p>
      <button type="button" class="btn primary block" data-act="break-open" aria-expanded="${breakOpen}" aria-controls="break-opts">I need a break</button>
      <div id="break-opts"${breakOpen ? '' : ' hidden'}>
        <fieldset class="prefs"><legend>Remembered for next time</legend>
          <label class="check"><input type="checkbox" id="pref-floor"${p.sameFloor ? ' checked' : ''}> Keep me on the same floor</label>
          <fieldset class="radios"><legend>Extra time on top of walking</legend>
            ${[0, 5, 10].map((n) => `<label><input type="radio" name="pref-extra" value="${n}"${p.extraMin === n ? ' checked' : ''}> ${n ? `${n} min` : 'None'}</label>`).join('')}
          </fieldset>
          <p class="small">Walking time is already counted (about ${WALK_SAME_FLOOR} min on the same floor, ${WALK_NEW_FLOOR} min to change floor, estimates).</p>
        </fieldset>
        <h4 id="preset-h">How long?</h4>
        <div class="preset-grid" role="group" aria-labelledby="preset-h">
          ${presets.map(([v, l]) => `<button type="button" class="btn${v.startsWith('half') ? ' wide' : ''}" data-act="break-start" data-preset="${v}">${l}</button>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function demoStripHtml() {
    if (isLive()) return '';
    const t = now(), w = wall(t), today = ymdOf(t);
    // One line: the demo time and its two controls. The explanation is one tap away.
    return `<section class="demo-strip compact" aria-labelledby="demo-h">
      <div class="demo-line">
        <p id="demo-h"><span class="demo-tag">Demo time</span> <strong id="demo-now">${nowLabel()}</strong></p>
        <div class="demo-actions">
          <button type="button" class="btn small-btn" data-act="demo-plus">+15 min<span class="sr-only"> (move demo time forward)</span></button>
          <button type="button" class="btn small-btn" data-act="demo-open" aria-expanded="${demoOpen}" aria-controls="demo-form">Change<span class="sr-only"> demo time</span></button>
          <button type="button" class="link demo-why-btn" data-act="demo-why" aria-expanded="false" aria-controls="demo-why">What's this?</button>
        </div>
      </div>
      <p class="small" id="demo-why" hidden>CHI 2027 hasn't started yet, so I'm pretending it's this moment in the ${esc(data.conference.name)} programme (conference local time). The demo clock stands still until you move it. During the conference I use the real clock.</p>
      <fieldset id="demo-form" class="prefs"${demoOpen ? '' : ' hidden'}><legend>Set the demo time</legend>
        <label class="field">Day <select id="demo-day">${confDays.map((d) => `<option value="${d}"${d === today ? ' selected' : ''}>${esc(day(zonedMs(d, 12, 0)))}</option>`).join('')}</select></label>
        <label class="field">Time (conference local time) <input id="demo-time" type="time" value="${w.hour}:${w.minute}" required aria-describedby="demo-msg"></label>
        <p class="small" id="demo-msg" role="status"></p>
        <div class="stop-actions">
          <button type="button" class="btn small-btn primary" data-act="demo-set">Set demo time</button>
          <button type="button" class="btn small-btn" data-act="demo-reset">Back to the default</button>
        </div>
        <p class="small">Changing the time cancels a break in progress.</p>
      </fieldset>
    </section>`;
  }

  // emptied: the last talk was just removed. Keep the heading for one render, so focus stays here (not at the top).
  function catchUpHtml(emptied) {
    const items = state.catchUp.map((cid) => [cid, data.contents[cid]]).filter(([, c]) => c);
    if (!items.length) {
      return emptied ? `<section id="catchup" aria-labelledby="catchup-h">
        <h3 id="catchup-h" class="day">Catch-up reading</h3>
        <p class="small">All read. Talks you step out of on a break land here.</p></section>` : '<div id="catchup"></div>';
    }
    return `<section id="catchup" aria-labelledby="catchup-h">
      <h3 id="catchup-h" class="day">Catch-up reading</h3>
      <p class="small">Talks you stepped out of. Read them when you have a quiet moment.</p>
      <ul role="list" class="catchup-list">${items.map(([cid, c]) => {
        const g = groupOf.get(cid);
        return `<li><strong>${esc(c.t)}</strong>${c.au ? `<span class="au">${esc(c.au)}</span>` : ''}${g ? `<span class="small">From: ${esc(g.name)}</span>` : ''}
          <div class="stop-actions">
            ${safeLink(c.doi) ? `<a href="${esc(c.doi)}" target="_blank" rel="noopener">Open in ACM DL<span class="sr-only"> (new tab)</span></a>` : ''}
            <button type="button" class="remove" data-act="catch-remove" data-cid="${cid}">Remove<span class="sr-only"> “${esc(c.t)}” from catch-up reading</span></button>
          </div></li>`;
      }).join('')}</ul>
    </section>`;
  }

  // miss: 'all' (the whole stop falls in your break), 'part' (you leave or rejoin during it) or '' (not on your break).
  function stopHtml(stop, miss) {
    const s = stop.s;
    const cls = typeCls(s.type);
    const talks = stop.talks
      ? `<details><summary class="more">${caret()}${stop.talks.length} ${stop.talks.length === 1 ? 'talk' : 'talks'} here</summary>
          <ul role="list" class="talks">${stop.talks.map((x) => `<li><span class="when">${time(x.start)}</span> ${esc(x.c.t)}</li>`).join('')}</ul>
          <p class="small">Talk times are estimated from the order within the session.</p></details>`
      : '';
    const others = stop.others.length
      ? `<p class="small">Clashes with: ${stop.others.map((o) => esc(o.name)).join('; ')}. I picked the better match.</p>`
      : '';
    const remove = [s, ...stop.others].map((o) =>
      `<button class="remove" data-remove="${o.gid}">Remove${stop.others.length ? ` “${esc(o.name)}”` : `<span class="sr-only"> ${esc(o.name)}</span>`}</button>`).join(' ');
    return `<li class="stop${miss ? ' on-break' : ''}">
      <div class="door t-${cls}" aria-hidden="true"><span class="door-room${roomShort(s.room).length > 6 ? ' long' : ''}">${esc(roomShort(s.room))}</span><span class="door-floor">${esc(floorShort(s.floor))}</span></div>
      <div class="stop-body">
        <p class="time">${time(stop.start)}–${time(stop.end)}</p>
        ${miss ? `<p class="missing"><span aria-hidden="true">${icon('pause')}</span> You'll miss ${miss === 'part' ? 'part of this' : 'this'} on your break</p>` : ''}
        <p class="where"><span class="sr-only">Room: </span>${roomText(s)}${floorName(s.floor) ? `<span class="small"> · ${esc(floorName(s.floor))}</span>` : ''}</p>
        <p class="what">${tag(s.type)} ${esc(s.name)}</p>
        ${talks}${others}
        <div class="stop-actions">
          ${mapBtn(s)}
          ${plainBtn(s.gid)}
          ${remove}
        </div>
      </div>
    </li>`;
  }

  // Calm mode switch: on the story's first screen and on the Badge page.
  function calmHtml() {
    const on = state.prefs.calm === true;
    return `<div class="calm-row">
        <p id="calm-h"><strong>Calm mode</strong><br><span class="small">Pause CHImo's animations</span></p>
        <button type="button" class="switch" data-act="calm" role="switch" aria-checked="${on}" aria-labelledby="calm-h"><span aria-hidden="true"></span></button>
      </div>`;
  }

  // The gentle-route switch. Suggested when you've told CHImo you're recharging.
  function gentleHtml() {
    const on = state.prefs.gentle;
    return `<section class="card gentle-card${on ? ' on' : ''}" aria-labelledby="gentle-h">
      <div class="gentle-row">
        <p id="gentle-h"><span aria-hidden="true">${icon('leaf')}</span> <strong>Gentle route</strong><br>
          <span class="small">${on ? 'On: one room per time slot, fewer floor changes, a rest every two hours, no rushing.'
            : 'Low on energy, or moving between floors is hard? One room per time slot, fewer floor changes, a rest every two hours.'}</span></p>
        <button type="button" class="switch" data-act="gentle" role="switch" aria-checked="${on}" aria-label="Gentle route"><span aria-hidden="true"></span></button>
      </div>
      ${!on && state.social === 'recharge' ? '<p class="small gentle-tip">You said you\'re recharging today. This might help.</p>' : ''}
    </section>`;
  }

  function renderPlan() {
    const liked = state.liked.map((id) => byId.get(id)).filter(Boolean);
    const t = now();
    if (!liked.length) {
      main.innerHTML = chimoSays('<h2>Nothing saved yet.</h2><p>Tap “Interested” on a few sessions and I\'ll turn them into a route.</p>')
        + nowStripHtml() + demoStripHtml() + (state.brk ? rejoinCardHtml([]) : '') + catchUpHtml();
      return;
    }
    const { stops, clashes } = buildStops(liked);
    // The heading stays first (focus lands there on a screen reader), then "right now", then the route.
    let html = chimoSays(`<h2>Your route</h2><p>${liked.length} saved. ${clashes
      ? `${clashes} time ${clashes === 1 ? 'slot has' : 'slots have'} a clash, so I planned where to be.`
      : 'No clashes so far. Enjoy sitting still.'}</p>`);
    html += nowStripHtml() + demoStripHtml() + gentleHtml() + breakSectionHtml(stops, t);
    let brkFrom = 0, brkTo = 0;
    if (state.brk) { brkFrom = state.brk.from; brkTo = missEnd(state.brk, breakRejoin(state.brk, stops)); }

    const days = new Map();
    for (const st of stops) {
      const d = day(st.start);
      if (!days.has(d)) days.set(d, []);
      days.get(d).push(st);
    }
    for (const [d, list] of days) {
      const rooms = list.map((st) => roomShort(st.s.room)).filter((r, i, a) => i === 0 || r !== a[i - 1]);
      html += `<h3 class="day">${d}</h3>
        <p class="route-strip"><span class="sr-only">Rooms in order: </span>${rooms.map((r) => `<span class="room-chip">${esc(r)}</span>`).join(arrowSaid(', then '))}</p>
        <ol role="list" class="timeline">`;
      const rests = state.prefs.gentle ? restAfter(list) : new Set();
      list.forEach((st, i) => {
        if (i > 0) {
          const leg = legBetween(list[i - 1], st);
          html += `<li class="leg${leg.move ? ' move' : ''}"><span aria-hidden="true">${icon(leg.move ? 'footprints' : 'pause')}</span> ${leg.html}</li>`;
        }
        const onBreak = state.brk && st.end > brkFrom && st.start < brkTo;
        html += stopHtml(st, !onBreak ? '' : st.start >= brkFrom && st.end <= brkTo ? 'all' : 'part');
        if (rests.has(i)) {
          html += `<li class="leg rest"><span aria-hidden="true">${icon('leaf')}</span> <strong>Time for a rest.</strong> Two hours of talks in a row.
            Skip the next one if you need to: “I need a break” saves its talks for later.</li>`;
        }
      });
      html += '</ol>';
    }
    main.innerHTML = html + catchUpHtml();
  }

  // ---------- Floor map: fly to the room ----------
  // Room positions come from data/room-positions.json (scripts/build_room_positions.py + tools/mark-rooms.html),
  // keyed by the map image's id; manual positions win over OCR. Maps are self-hosted in data/maps/ (the CSP only allows
  // images from this site, so nothing is fetched from the feed's host). A room without a position gets the same viewer
  // at whole-floor view.

  const roomKey = (name) => String(name || '').trim().replace(/^[A-Z]\d\s*-\s*/, ''); // same rule as the OCR script
  const mapIdOf = (url) => String(url || '').replace(/\/+$/, '').split('/').pop().replace(/\.[^.]+$/, '');
  const localMap = (f) => `data/maps/${mapIdOf(f.map)}.webp`;
  const inPct = (v) => typeof v === 'number' && v >= 0 && v <= 100;
  let positions = null, positionsLoading = null;

  function loadPositions() {
    if (positions) return Promise.resolve(positions);
    if (!positionsLoading) {
      positionsLoading = fetch('data/room-positions.json')
        .then((r) => (r.ok ? r.json() : null)).catch(() => null)
        .then((p) => {
          if (p && typeof p.maps === 'object' && p.maps) return (positions = p);
          positionsLoading = null; // a failed load (offline, bad file) is tried again next time a map opens
          return { maps: {} };
        });
    }
    return positionsLoading;
  }

  // All known positions on a floor's map: OCR first, manual on top.
  function mapPositions(floor) {
    const f = data.floors[floor], e = f && positions && positions.maps[mapIdOf(f.map)];
    const out = {};
    if (!e) return out;
    for (const src of [e.ocr || {}, e.manual || {}]) for (const k in src) if (inPct(src[k].x) && inPct(src[k].y)) out[k] = src[k];
    return out;
  }
  const posFor = (floor, room) => mapPositions(floor)[roomKey(room)] || null;
  const shortRoom = (k) => k.replace(/^Room\s+/, '');

  // "Room 114 is in the left part of the P1 map, a little above the middle. Nearby on the map: 113 and 115."
  function whereOnMap(floor, room, p) {
    const all = mapPositions(floor), key = roomKey(room);
    const col = p.x < 100 / 3 ? 'left' : p.x > 200 / 3 ? 'right' : 'centre';
    const row = p.y < 100 / 3 ? 'upper' : p.y > 200 / 3 ? 'lower' : 'middle';
    const part = row === 'middle' ? (col === 'centre' ? 'the middle' : `the ${col} part`)
      : col === 'centre' ? `the ${row} middle part` : `the ${row}-${col} part`;
    const same = (q) => Math.abs(q.x - p.x) < 0.2 && Math.abs(q.y - p.y) < 0.2;
    const sharing = Object.keys(all).filter((k) => k !== key && same(all[k]));
    const near = Object.keys(all).filter((k) => k !== key && !same(all[k]))
      .map((k) => [k, Math.hypot((all[k].x - p.x) * 1.7, all[k].y - p.y)]) // maps are about 1.7 times wider than tall
      .sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k]) => shortRoom(k));
    let t = `${key} is in ${part} of the ${floorShort(floor) || data.floors[floor].name} map.`;
    if (sharing.length) t += ` ${/^Room\s/.test(key) ? `Rooms ${shortRoom(key)}` : key} and ${sharing.map(shortRoom).join(' and ')} share one label on the map.`;
    if (near.length) t += ` Nearby on the map: ${near.join(' and ')}.`;
    return t;
  }

  // Start downloading a map (and the positions) as soon as someone presses "Show floor map".
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('[data-map]');
    if (!b || !data) return;
    const f = data.floors[Number(b.dataset.map)];
    if (f && f.map) { const i = new Image(); i.src = localMap(f); }
    loadPositions();
  });

  // from: the button that was pressed (Safari doesn't focus a button on click or tap, so activeElement may be <body>).
  function showMap(floor, room, from) {
    const opener = from || document.activeElement, openerKey = opener && opener !== document.body ? keyOf(opener) : null;
    loadPositions().then(() => openMap(floor, room, opener, openerKey));
  }

  function openMap(floor, room, opener, openerKey) {
    const f = data.floors[floor];
    let dlg = document.querySelector('#map-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'map-dialog';
      dlg.setAttribute('aria-labelledby', 'map-h');
      document.body.appendChild(dlg);
    }
    if (!dlg.showModal) { window.open(localMap(f), '_blank', 'noopener'); return; }
    if (dlg.open) return; // a second tap while the first one was still loading
    if (dlg.ctl) dlg.ctl.abort();
    const ctl = new AbortController(), on = { signal: ctl.signal };
    dlg.ctl = ctl;

    const pos = posFor(floor, room), short = roomShort(room);
    const where = pos ? whereOnMap(floor, room, pos) : '';
    const entry = positions && positions.maps[mapIdOf(f.map)]; // null when room-positions.json didn't load this time
    dlg.innerHTML = `<h2 id="map-h" tabindex="-1">${esc(f.name)}</h2>
      <p id="map-where">Look for <strong>${esc(short)}</strong> on the map.${where ? ` ${esc(where)}` : ''}</p>
      <div class="map-view" tabindex="0" role="group" aria-label="Floor map, zoomable" aria-describedby="map-keys">
        <div class="map-stage">
          <img alt="Floor map of ${esc(f.name)}.${where ? ` ${esc(where)}` : ''}" draggable="false">
          ${pos ? `<div class="map-pin" style="left:${pos.x}%;top:${pos.y}%" aria-hidden="true"><span class="pin-ring"></span><span class="pin-dot"></span><span class="pin-label">${esc(short)}</span></div>` : ''}
        </div>
        <p class="map-status" role="status">Loading the map…</p>
      </div>
      <div class="map-controls">
        <button type="button" class="btn small-btn" data-z="in">Zoom in</button>
        <button type="button" class="btn small-btn" data-z="out">Zoom out</button>
        <button type="button" class="btn small-btn" data-z="fit">Whole floor</button>
        ${pos ? `<button type="button" class="btn small-btn" data-z="room">Back to ${esc(short)}</button>` : ''}
        <span class="map-pan" role="group" aria-label="Move the map">
          <button type="button" class="btn small-btn" data-z="left" aria-label="Move left"><span aria-hidden="true">${icon('arrow-left')}</span></button>
          <button type="button" class="btn small-btn" data-z="up" aria-label="Move up"><span aria-hidden="true">${icon('arrow-up')}</span></button>
          <button type="button" class="btn small-btn" data-z="down" aria-label="Move down"><span aria-hidden="true">${icon('arrow-down')}</span></button>
          <button type="button" class="btn small-btn" data-z="right" aria-label="Move right"><span aria-hidden="true">${icon('arrow-right')}</span></button>
        </span>
      </div>
      <p id="map-keys" class="small">Drag or use the arrow buttons to move. Pinch, scroll or use the buttons to zoom. Keyboard: arrows move, + and − zoom, 0 shows the whole floor${pos ? `, Enter goes back to ${esc(short)}` : ''}.</p>
      <p class="small">Floor map © ACM CHI, from the ${esc(data.conference.name)} programme (CC BY-NC-SA 4.0).${pos ? ' Pin positions are read from the map and may be a little off.' : ''}</p>
      <form method="dialog"><button class="btn primary" style="width:100%">Close map</button></form>`;

    const view = dlg.querySelector('.map-view'), stage = dlg.querySelector('.map-stage');
    const img = stage.querySelector('img'), pin = stage.querySelector('.map-pin'), stat = dlg.querySelector('.map-status');
    const reduce = lessMotion();
    let iw = (entry && entry.size && entry.size[0]) || 1000, ih = (entry && entry.size && entry.size[1]) || 583;
    let W = 1, H = 1, fit = 1, s = 1, tx = 0, ty = 0, anim = 0, ready = false;
    const MAX = 2; // at most 2 screen pixels per map pixel: beyond that the map gets blurry

    const clampS = (v) => Math.min(Math.max(v, fit), Math.max(MAX, fit));
    function clampT() {
      const w = iw * s, h = ih * s;
      tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx));
      ty = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, ty));
    }
    function apply() {
      clampT();
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      if (pin) pin.style.transform = `translate(-50%, -50%) scale(${1 / s})`;
    }
    function measure() {
      const c = ready ? [(W / 2 - tx) / s, (H / 2 - ty) / s] : null;
      W = view.clientWidth || 1; H = view.clientHeight || 1;
      fit = Math.min(W / iw, H / ih);
      stage.style.width = `${iw}px`; stage.style.height = `${ih}px`;
      s = clampS(ready ? s : fit);
      if (c) { tx = W / 2 - c[0] * s; ty = H / 2 - c[1] * s; }
      apply();
    }
    const stop = () => { cancelAnimationFrame(anim); anim = 0; };
    function zoomAt(ns, cx, cy) {
      stop();
      ns = clampS(ns);
      const ix = (cx - tx) / s, iy = (cy - ty) / s;
      s = ns; tx = cx - ix * s; ty = cy - iy * s;
      apply();
    }
    // Fly: zoom on a log scale while the centre glides to the target, ease-in-out.
    function flyTo(px, py, ns, instant) {
      stop();
      ns = clampS(ns);
      const c0 = [(W / 2 - tx) / s, (H / 2 - ty) / s], s0 = s;
      const set = (k) => {
        s = Math.exp(Math.log(s0) + (Math.log(ns) - Math.log(s0)) * k);
        tx = W / 2 - (c0[0] + (px - c0[0]) * k) * s;
        ty = H / 2 - (c0[1] + (py - c0[1]) * k) * s;
        apply();
      };
      if (instant || reduce) { set(1); return; }
      const t0 = performance.now(), D = 750;
      const step = (now) => {
        const u = Math.min(1, (now - t0) / D), k = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        set(k);
        anim = u < 1 ? requestAnimationFrame(step) : 0;
      };
      anim = requestAnimationFrame(step);
    }
    const toRoom = (instant) => pos && flyTo(pos.x / 100 * iw, pos.y / 100 * ih, Math.max(fit * 3, Math.min(1.2, MAX)), instant);
    const toFit = (instant) => flyTo(iw / 2, ih / 2, fit, instant);

    // Image: the self-hosted copy, or an honest error with a link to the original (opened only if the user taps it).
    const fail = () => {
      stat.hidden = false;
      stat.innerHTML = `The map didn't load. ${where ? esc(where) + ' ' : ''}${safeLink(f.map) ? `<a href="${esc(f.map)}" target="_blank" rel="noopener">Open the map image<span class="sr-only"> (new tab)</span></a>` : ''}`;
      view.classList.add('failed');
    };
    const timer = setTimeout(() => { if (!ready) fail(); }, 15000);
    ctl.signal.addEventListener('abort', () => clearTimeout(timer));
    img.addEventListener('error', () => { clearTimeout(timer); fail(); }, on);
    img.addEventListener('load', () => {
      clearTimeout(timer);
      iw = img.naturalWidth || iw; ih = img.naturalHeight || ih;
      stat.hidden = true; view.classList.remove('failed');
      measure();
      ready = true;
      if (pos) setTimeout(() => toRoom(false), reduce ? 0 : 250); // a moment at whole-floor view, then fly
    }, on);
    img.src = localMap(f);

    // Pointer: one finger or mouse drags, two fingers pinch around their midpoint, a double tap zooms in.
    const pts = new Map();
    let pinch = null, lastTap = 0, lastTapAt = [0, 0], moved = 0;
    const local = (e) => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    view.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('a')) return; // the "Open the map image" link of a failed map stays a link
      stop();
      view.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, local(e));
      moved = 0;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: s, ip: [(mid[0] - tx) / s, (mid[1] - ty) / s] };
      }
    }, on);
    view.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId), cur = local(e);
      pts.set(e.pointerId, cur);
      if (pts.size === 1) {
        moved += Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]);
        tx += cur[0] - prev[0]; ty += cur[1] - prev[1]; apply();
      } else if (pts.size === 2 && pinch) {
        moved += 99;
        const [a, b] = [...pts.values()], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        s = clampS(pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d);
        tx = mid[0] - pinch.ip[0] * s; ty = mid[1] - pinch.ip[1] * s; apply();
      }
    }, on);
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (e.type === 'pointerup' && pts.size === 0 && moved < 8) {
        const now = performance.now();
        if (now - lastTap < 320 && Math.hypot(p[0] - lastTapAt[0], p[1] - lastTapAt[1]) < 30) { zoomAt(s * 2, p[0], p[1]); lastTap = 0; }
        else { lastTap = now; lastTapAt = p; }
      }
    };
    view.addEventListener('pointerup', up, on);
    view.addEventListener('pointercancel', up, on);
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      const [cx, cy] = local(e);
      zoomAt(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), cx, cy);
    }, { signal: ctl.signal, passive: false });
    // On the map, Safari's own pinch would zoom the whole page instead; the dialog's text can still be pinch-zoomed.
    view.addEventListener('gesturestart', (e) => e.preventDefault(), on);

    view.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target !== view) return; // keys on the link inside are the link's
      const step = e.shiftKey ? 120 : 40;
      const move = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
      if (move) { stop(); tx += move[0]; ty += move[1]; apply(); }
      else if (e.key === '+' || e.key === '=') zoomAt(s * 1.5, W / 2, H / 2);
      else if (e.key === '-' || e.key === '_') zoomAt(s / 1.5, W / 2, H / 2);
      else if (e.key === '0') toFit(false);
      else if (e.key === 'Enter' && pos) toRoom(false);
      else return;
      e.preventDefault();
    }, on);
    dlg.querySelector('.map-controls').addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]');
      if (!z) return;
      if (z.dataset.z === 'in') zoomAt(s * 1.5, W / 2, H / 2);
      if (z.dataset.z === 'out') zoomAt(s / 1.5, W / 2, H / 2);
      if (z.dataset.z === 'fit') toFit(false);
      if (z.dataset.z === 'room') toRoom(false);
      // Moving without dragging (WCAG 2.5.7): the same steps as the arrow keys, a bit bigger.
      const pan = { left: [80, 0], right: [-80, 0], up: [0, 80], down: [0, -80] }[z.dataset.z];
      if (pan) { stop(); tx += pan[0]; ty += pan[1]; apply(); }
    }, on);

    if (window.ResizeObserver) { const ro = new ResizeObserver(() => measure()); ro.observe(view); ctl.signal.addEventListener('abort', () => ro.disconnect()); }
    dlg.addEventListener('close', () => {
      stop(); clearTimeout(timer); ctl.abort();
      // Back to the button that opened the map, or the same button if the page was re-drawn meanwhile.
      const back = opener && opener.isConnected ? opener : findKey(openerKey);
      if (back) back.focus();
    }, on);

    dlg.showModal();
    measure();
    dlg.querySelector('#map-h').focus();
  }

  // ---------- Missions: herd, sign, handshake ----------
  // No server: herd meetups come from the programme, and a handshake travels inside a link / QR code.

  const HERD_LOOK = [
    ['accessibility', '#263f6e', '#fff'], ['sparkles', '#f4b223', '#1b2a4a'], ['heart-pulse', '#1f7a4d', '#fff'], ['glasses', '#6b4fb3', '#fff'],
    ['backpack', '#f07a22', '#1b2a4a'], ['lock-keyhole', '#0f6f78', '#fff'], ['hand', '#e37bb0', '#1b2a4a'], ['users', '#2167a7', '#fff'],
    ['dice-5', '#f47a79', '#1b2a4a'], ['chart-column', '#263f6e', '#fff'], ['earth', '#1f7a4d', '#fff'], ['palette', '#e37bb0', '#1b2a4a'],
    ['hand-heart', '#6b4fb3', '#fff'], ['bot', '#f4b223', '#1b2a4a'], ['car', '#f07a22', '#1b2a4a'], ['briefcase', '#0f6f78', '#fff'], ['scale', '#2167a7', '#fff'],
  ];
  // Open areas where a small group can stand and talk. Placeholders until the CHI 2027 venue is known.
  const MEET_POINTS = ['the Entrance Hall', 'the SIGCHI Lounge', 'the poster area', 'the exhibit area', 'the Patio (P1)', 'the Terrace (P1)'];

  function herd(i) {
    if (!TOPICS[i]) i = 0; // a code or saved handshake from a longer topic list
    const look = HERD_LOOK[i % HERD_LOOK.length];
    // symbol: next to text, the herd colour as a quiet layer. symbolOn: inside the herd colour, a lighter shade of it.
    return { i, name: `${TOPICS[i][0]} herd`, symbol: icon(look[0], { tint: look[1], alpha: 0.25 }), symbolOn: icon(look[0], { tint: herdShade(look[1], look[2]), solid: true }), icon: look[0], bg: look[1], fg: look[2], point: MEET_POINTS[i % MEET_POINTS.length] };
  }
  // The herd you're joining at the next break (your choice, or your first topic).
  function myHerd() {
    let i = TOPICS.findIndex((t) => t[0] === state.herd);
    if (i < 0) i = TOPICS.findIndex((t) => t[0] === state.topics[0]);
    return herd(Math.max(0, i));
  }
  // All your herds: one for every topic you picked. They all meet at every break, at a few spots (MEET_POINTS,
  // shared), so you can be part of several and pick one per break. The one you're joining comes first.
  function myHerds() {
    const cur = myHerd();
    const all = state.topics.map((n) => TOPICS.findIndex((t) => t[0] === n)).filter((i) => i >= 0).map(herd);
    return [cur, ...all.filter((x) => x.i !== cur.i)];
  }
  const topicOf = (h) => TOPICS[h.i][0];

  // Breaks in the main paper grid: that is when the herd gathers.
  function meetups() {
    const main_ = data.sessions.filter((x) => x.type === 'Paper');
    const busy = [];
    for (const x of (main_.length ? main_ : data.sessions).slice().sort((a, b) => a.start - b.start)) {
      const last = busy[busy.length - 1];
      if (last && x.start <= last[1]) last[1] = Math.max(last[1], x.end); else busy.push([x.start, x.end]);
    }
    const out = [];
    for (let i = 0; i + 1 < busy.length; i++) {
      const gap = (busy[i + 1][0] - busy[i][1]) / 60000;
      if (gap >= 20 && gap <= 150 && day(busy[i][1]) === day(busy[i + 1][0])) out.push({ key: String(busy[i][1]), at: busy[i][1] + 5 * 60000, until: busy[i + 1][0] });
    }
    return out;
  }

  function missionList() {
    const liked = state.liked.map((id) => byId.get(id)).filter(Boolean);
    const perDay = {};
    for (const st of buildStops(liked).stops) perDay[day(st.start)] = (perDay[day(st.start)] || 0) + 1;
    return [
      ['Learn the ropes', 'Finish a round of Myth or Fact.', state.quizDone, '', 'Culture-savvy', '#4a2f7a', '#f8dc86'],
      ['Bring CHImo home', 'Take CHImo all the way to Pittsburgh (CHI 101).', journeyDone() === JOURNEY.length, `${journeyDone()} of ${JOURNEY.length}`, 'Voyager', '#0b4a6e', '#f8dc86'],
      ['Pick your trail', 'Save 5 sessions you are curious about.', liked.length >= 5, `${Math.min(liked.length, 5)} of 5`, 'Trailblazer', '#b3122b', '#f8dc86'],
      ['Wander off', 'Save one session CHImo surprised you with.', state.luckyLiked >= 1, '', 'Wanderer', '#6b4fb3', '#f8dc86'],
      ['Plan a full day', 'Have at least 3 stops on one day of your plan.', Object.values(perDay).some((n) => n >= 3), '', 'Day planner', '#263f6e', '#f8dc86'],
      ['Join the herd', 'Go to one herd meetup during a break.', state.went.length >= 1, '', 'Herd member', '#186640', '#f8dc86'],
      ['First handshake', 'Swap codes with one person you did not know.', state.met.length >= 1, '', 'First handshake', '#0b5c64', '#f8dc86'],
      ['Herd of three', 'Shake hands with three people.', state.met.length >= 3, `${Math.min(state.met.length, 3)} of 3`, 'Herd of three', '#7a1f3d', '#f8dc86'],
      ['CHI Bingo', 'Complete a row, column or diagonal on your CHI Bingo card.', bingoLines().length > 0, '', 'Bingo!', '#8a2f00', '#f8dc86'],
    ];
  }

  function myCode(replyTo) {
    if (!state.uid) { state.uid = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); save(); }
    const topics = state.topics.map((n) => TOPICS.findIndex((t) => t[0] === n)).filter((i) => i >= 0).map((i) => i.toString(36)).join('');
    const likes = state.liked.slice(-30).map((id) => id.toString(36)).join('.');
    // v2 adds flags: f = first CHI, l = happy to listen, r = recharging. Still no name and no contact details.
    const flags = `${state.firstTimer ? 'f' : ''}${SOCIAL[state.social].code}`;
    // A reply (shown right after you scanned someone) ends with their id, so their phone knows it's mutual.
    const reply = /^[a-z0-9]{4,10}$/.test(replyTo || '') ? `~${replyTo}` : '';
    return `v2~${state.uid}~${myHerd().i}~${topics}~${likes}~${flags}${reply}`;
  }
  const myLink = (replyTo) => `${location.origin}${location.pathname}#hi=${myCode(replyTo)}`;

  // From the page address (a scanned code), or from a pasted link (Meet → "Paste it").
  function readHi(text) {
    const src = text === undefined ? location.hash : String(text).trim();
    // v1 links (before flags) still work.
    const m = /[#&]hi=(v1~[a-z0-9]{4,10}~\d{1,2}~[0-9a-z]*~[0-9a-z.]*|v2~[a-z0-9]{4,10}~\d{1,2}~[0-9a-z]*~[0-9a-z.]*~[flr]{0,3}(?:~[a-z0-9]{4,10})?)(?=[\s.,;:!?)\]>"'”’»]|$)/.exec(src); // a pasted link may have more text, a full stop or a closing quote after it
    if (!m) return null;
    const [ver, uid, h, topics, likes, flags = '', reply = ''] = m[1].split('~');
    const old = ver === 'v1'; // a v1 code says nothing about first CHI or mood: null = unknown
    return {
      code: m[1], // the checked code itself, to hand on to the Home Screen app (renderHi)
      reply, // set when this is their answer to a scan of your code: the handshake went both ways
      uid, herd: Number(h) < TOPICS.length ? Number(h) : 0, // same fallback as herd()
      firstTimer: old ? null : flags.includes('f'),
      social: old ? null : flags.includes('r') ? 'recharge' : flags.includes('l') ? 'listen' : 'open',
      topics: [...new Set([...topics].map((c) => parseInt(c, 36)))].filter((i) => i >= 0 && i < TOPICS.length),
      likes: likes ? [...new Set(likes.split('.').map((x) => parseInt(x, 36)))].filter((id) => byId.has(id)) : [],
    };
  }

  // Optional: if vendor/qrcode.js (qrcode-generator, MIT) is loaded, draw the link as a QR code.
  function qrSvg(text) {
    if (typeof window.qrcode !== 'function') return '';
    const qr = window.qrcode(0, 'L');
    qr.addData(text); qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="QR code with your handshake link"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  // ---------- Move your progress (Safari → Home Screen app, or another phone) ----------
  // On iPhone a Home Screen app keeps its own storage, apart from Safari, so it starts empty.
  // With no server, the progress travels as a code you copy and paste: everything in `state`, nothing else.
  const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Only an iPhone/iPad Home Screen app: an installed app on a computer or on Android shares the browser's storage,
  // so it already has your progress and needs none of the "Started in Safari?" help.
  const IN_HOME_APP = IS_IOS && ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true);
  const MOVE_PREFIX = 'CHIMO-MOVE-1:';

  function moveCode() {
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
    return MOVE_PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // Returns a clean state, or null. Only fields the app knows, with the right types; migrate() then checks the rest.
  function readMoveCode(text) {
    const m = /CHIMO-MOVE-1:([A-Za-z0-9_-]{8,200000})/.exec(String(text || '').replace(/\s+/g, ''));
    if (!m) return null;
    let o;
    try {
      const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
      o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.onboarded !== 'boolean') return null;
    const b = blank(), out = {};
    for (const k of Object.keys(b)) {
      if (!(k in o)) continue;
      const v = o[k], d = b[k];
      if (Array.isArray(d)) { if (Array.isArray(v)) out[k] = v.slice(0, 2000); } else if (d === null || typeof d === 'object') out[k] = v;
      else if (typeof v === typeof d && (typeof v !== 'string' || v.length <= 200)) out[k] = v;
    }
    const prim = (x) => typeof x === 'string' ? x.length <= 200 : Number.isFinite(x);
    for (const k of ['liked', 'disliked', 'going', 'went', 'ribbons', 'ribbonsSeen', 'bingo', 'catchUp']) if (out[k]) out[k] = out[k].filter(prim);
    if (out.topics) out.topics = out.topics.filter((n) => TOPICS.some((t) => t[0] === n));
    if (out.liked) out.liked = out.liked.filter((id) => byId.has(id));
    if (out.met) out.met = cleanMet(out.met);
    if (out.uid && !/^[a-z0-9]{4,10}$/.test(out.uid)) delete out.uid;
    return Object.assign(blank(), out);
  }

  function copyProgress(btn) {
    const code = moveCode();
    const done = () => { btn.textContent = 'Copied. Now open the app'; announce('Progress code copied. Open CHImo from your Home Screen and paste it there.'); };
    const show = () => { // no clipboard: show the code to copy by hand
      const box = main.querySelector('#move-code');
      if (box) {
        const label = main.querySelector('label[for="move-code"]');
        if (label) label.classList.remove('sr-only');
        box.hidden = false; box.value = code; box.focus(); box.select();
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, show); else show();
  }

  // "Use CHImo as an app" (Safari on iPhone) or "Bring your progress" (in the Home Screen app).
  function moveCardHtml() {
    if (IN_HOME_APP) {
      return `<section class="card move-card" aria-labelledby="move-h">
        <h3 id="move-h">Started in Safari?</h3>
        <p class="small">The Home Screen app keeps its own copy, so it doesn't see what you did in Safari. Bring it over in a few seconds.</p>
        <button class="btn block" data-view="move">Bring my progress</button></section>`;
    }
    if (!IS_IOS) return '';
    return `<section class="card move-card" aria-labelledby="move-h">
      <h3 id="move-h">Use CHImo as an app</h3>
      <ol class="items">
        <li>Tap <strong>Copy my progress</strong> below.</li>
        <li>Tap Share <span aria-hidden="true">${icon('share')}</span>, then <strong>Add to Home Screen</strong>.</li>
        <li>Open CHImo from your Home Screen and tap <strong>Bring my progress</strong>.</li>
      </ol>
      <p class="small">iPhone keeps the app's data apart from Safari, so this is how your plan, herd and ribbons come along. The code stays on your phone.</p>
      <button class="btn primary block" data-act="copy-progress">Copy my progress</button>
      <label class="sr-only" for="move-code">Your progress code</label>
      <textarea id="move-code" class="move-code" rows="3" readonly hidden></textarea></section>`;
  }

  function renderMove() {
    main.innerHTML = `
      ${chimoSays('<h2>Bring your progress</h2><p>In Safari, open CHImo, go to Badge and tap “Copy my progress”. Then come back here and paste it.</p>')}
      <section class="card" aria-labelledby="paste-h">
        <h3 id="paste-h"><label for="move-in">Your progress code</label></h3>
        <textarea id="move-in" class="move-code" aria-describedby="move-msg" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="CHIMO-MOVE-1:…"></textarea>
        <p class="small" id="move-msg" role="status"></p>
        <div class="row">
          ${navigator.clipboard && navigator.clipboard.readText ? '<button class="btn" data-act="paste-progress">Paste</button>' : ''}
          <button class="btn primary" data-act="load-progress">Bring it over</button>
        </div>
        ${state.onboarded ? '<p class="small">This replaces what you have in the app now.</p>' : ''}
      </section>
      <p class="hint"><button class="link" data-view="${state.onboarded ? 'badge' : 'intro'}">Back</button></p>`;
  }

  function loadProgress() {
    const msg = main.querySelector('#move-msg'), field = main.querySelector('#move-in');
    const next = readMoveCode(field && field.value);
    if (!next) return fieldError(field, msg, 'That doesn\'t look like a CHImo progress code. Copy it again in Safari and paste the whole thing.');
    state = next;
    migrate(); save(); buildProfile();
    // The imported settings, and nothing left over from before (same reset as "Start over").
    applyCalm(); applyNavCollapsed(); lastRate = null; quiz = null; notice = null; pendingHi = null; breakOpen = false; demoOpen = false;
    current = null; step = 0;
    showToast('<span class="toast-label">Welcome back</span><span>Your progress is here</span>', state.onboarded ? 'badge' : 'intro', 'Your progress is here.');
    show(state.onboarded ? 'feed' : 'intro');
  }

  // A field that doesn't check out (a pasted code, the demo time): the message is shown under it and tied to it
  // (aria-describedby), the field is marked invalid, the message is said out loud, and focus goes back to the field.
  function fieldError(field, msg, text) {
    // Said once, by the message's own status region: emptied first, so the same error tried twice is said again.
    msg.textContent = '';
    setTimeout(() => { msg.textContent = text; }, 50);
    if (field.getAttribute('aria-invalid') !== 'true') {
      field.setAttribute('aria-invalid', 'true');
      field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); msg.textContent = ''; }, { once: true });
    }
    field.focus();
  }

  // A handshake link pasted in Meet: the same page as scanning the code.
  function openHi() {
    const field = main.querySelector('#hi-in'), msg = main.querySelector('#hi-msg');
    const hi = readHi(field && field.value);
    if (!hi) return fieldError(field, msg, 'That doesn\'t look like a CHImo handshake link. Ask them to tap “Copy my handshake link” and send it again.');
    pendingHi = hi;
    show('hi');
  }

  // "Add to my plan" outside Discover (Plan B, a handshake's tip, a free slot). It also un-hides the session if you
  // had said "Not for me", and everything that counts saved sessions updates at once.
  function takeSession(btn) {
    const id = Number(btn.dataset.id);
    if (!byId.has(id)) return;
    if (!state.liked.includes(id)) state.liked.push(id);
    state.disliked = state.disliked.filter((x) => x !== id);
    save(); buildProfile();
    busy(btn, true); btn.textContent = 'Saved to your plan';
    $('#plan-count').innerHTML = `<span class="sr-only">, </span>${state.liked.length}<span class="sr-only"> saved</span>`;
    announce(`Saved to your plan: ${byId.get(id).name}`);
    checkJourney(); checkRibbons();
    if (view === 'plan') show('plan', { keepFocus: true, focusFallback: '#break-h' }); // the rejoin card it was on
  }

  function copyLink(btn) {
    const link = myLink(btn && btn.dataset.reply);
    const label = btn.textContent;
    const done = () => { btn.textContent = 'Link copied'; announce('Handshake link copied'); setTimeout(() => { btn.textContent = label; }, 2500); };
    const touch = navigator.maxTouchPoints > 0;
    const copy = () => {
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, () => prompt('Copy this link:', link));
      else prompt('Copy this link:', link);
    };
    // Closing the share sheet is fine; a share that fails for another reason falls back to copying.
    if (touch && navigator.share) navigator.share({ title: 'CHImo handshake', url: link }).catch((e) => { if (e && e.name !== 'AbortError') copy(); });
    else copy();
  }

  function showSign(from) {
    const h = myHerd();
    let dlg = document.querySelector('#sign-dialog');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'sign-dialog'; dlg.setAttribute('aria-labelledby', 'sign-h'); document.body.appendChild(dlg); }
    dlg.style.background = h.bg; dlg.style.color = h.fg;
    dlg.style.setProperty('--focus', h.fg); // the focus ring in the herd's text colour, which stands out on every herd colour
    dlg.innerHTML = `<div class="sign">
      <p class="sign-symbol" aria-hidden="true">${h.symbolOn}</p>
      <h2 id="sign-h">${esc(h.name)}</h2>
      <div class="sign-face">${CHIMO}</div>
      ${state.firstTimer ? `<p class="sign-first"><span aria-hidden="true">${icon('sprout', { tint: herdShade(h.bg, h.fg), solid: true })}</span> My first CHI</p>` : ''}
      <p class="sign-line"><span aria-hidden="true">${moodIcon(SOCIAL[state.social])}</span> ${SOCIAL[state.social].sign}</p>
      <form method="dialog"><button class="btn" style="width:100%">Put the sign down</button></form>
    </div>`;
    if (dlg.showModal) {
      dlg.showModal();
      // Back to the button that showed the sign (Safari wouldn't, as a tap doesn't focus it), or to the same button
      // on the page drawn again behind the sign (another tab saved meanwhile).
      if (from) {
        const fromKey = keyOf(from);
        dlg.addEventListener('close', () => { const back = from.isConnected ? from : findKey(fromKey); if (back) back.focus(); }, { once: true });
      }
    }
    if (!state.seen.sign) {
      state.seen.sign = true; save();
      // A journey step: say so once the sign is put down, not behind it (the page under an open dialog is inert).
      // The last step also earns the Voyager ribbon, which shows then too.
      const stepDone = () => { checkJourney(); checkRibbons(); };
      if (dlg.open) dlg.addEventListener('close', stepDone, { once: true }); else stepDone();
    }
  }

  // Ribbons, as worn under the name badge at CHI. Everyone starts with one.
  // Everyone starts with one: First-timer, or Welcome back for people who have been to CHI before.
  const starter = () => (state.firstTimer === false
    ? ['', 'You came back. The herd remembers you.', true, '', 'Welcome back', '#fdeeb8', '#6b4d00']
    : ['', 'You showed up. That is the hard part.', true, '', 'First-timer', '#fdeeb8', '#6b4d00']);
  const ribbon = (m) => `<li class="ribbon" style="background:${m[5]};color:${m[6]}">${esc(m[4])}<span class="sr-only">: ${esc(m[1])}</span></li>`;

  function badgeHtml() {
    const h = myHerd();
    const all = [starter(), ...missionList()];
    const earned = all.filter((m) => m[2]), todo = all.filter((m) => !m[2]);
    return `<section class="card badge-card" id="badge-card" aria-labelledby="badge-h">
      <h3 id="badge-h">Ribbons</h3>
      <p class="small">Every mission earns a ribbon, like the ones people wear under their badge at CHI. ${earned.length} of ${all.length} so far.</p>
      <div class="badge-face">${CHIMO}</div>
      <div class="conf-badge">
        <span class="clip" aria-hidden="true"></span><span class="clip r" aria-hidden="true"></span>
        <img class="badge-logo" src="assets/chi27-logo.png" alt="CHI 2027">
        <p class="badge-name">CHImo's herd-mate</p>
        <p class="badge-aff"><span aria-hidden="true">${h.symbol}</span> ${esc(h.name)}</p>
        ${state.firstTimer ? `<p class="badge-first"><span aria-hidden="true">${icon('sprout')}</span> First CHI</p>` : ''}
        <p class="badge-city">Pittsburgh, PA</p>
      </div>
      <ul role="list" class="ribbons" aria-label="Ribbons you have earned">${earned.map(ribbon).join('')}</ul>
      ${todo.length ? `<h4>Still to earn</h4>
      <ul role="list" class="ribbons-todo">${todo.map((m) => `<li><span class="ghost">${esc(m[4])}</span>
        <span><strong>${esc(m[0])}</strong>${m[3] ? `<span class="small"> ${m[3]}</span>` : ''}<br><span class="small">${esc(m[1])}</span></span></li>`).join('')}</ul>` : '<p><strong>Full set.</strong> You are officially not lost.</p>'}
    </section>`;
  }

  // Notice ribbons earned since last time, remember them, and say so once.
  function checkRibbons() {
    if (!data || !state.onboarded) return;
    const earned = missionList().filter((m) => m[2]);
    const fresh = earned.filter((m) => !state.ribbons.includes(m[4]));
    // The tab counts ribbons you haven't seen yet. Opening the Badge page (or earning one while on it) clears it.
    if (view === 'badge') {
      const add = earned.map((m) => m[4]).filter((n) => !state.ribbonsSeen.includes(n));
      if (add.length) { state.ribbonsSeen.push(...add); save(); }
    }
    const unseen = earned.filter((m) => !state.ribbonsSeen.includes(m[4])).length;
    $('#ribbon-count').innerHTML = unseen ? `<span class="sr-only">, </span>${unseen}<span class="sr-only"> new ${unseen === 1 ? 'ribbon' : 'ribbons'}</span>` : '';
    if (!fresh.length) return;
    for (const m of fresh) state.ribbons.push(m[4]);
    save();
    const m = fresh[fresh.length - 1];
    setTimeout(() => setMood(main.querySelector('.chimo'), 'party'), 0); // after the new page is drawn
    showToast(`<span class="toast-label">${fresh.length > 1 ? `${fresh.length} new ribbons` : 'New ribbon'}</span>
      <span class="ribbon" style="background:${m[5]};color:${m[6]}">${esc(m[4])}</span>`, 'badge',
      `${fresh.length > 1 ? 'New ribbons' : 'New ribbon'}: ${fresh.map((x) => x[4]).join(', ')}`);
  }

  // The little card in the corner. Tapping it opens `view`; a message with no page of its own (no view) just closes.
  function showToast(html, view, spoken) {
    let toast = document.querySelector('#toast');
    if (!toast) { toast = document.createElement('button'); toast.id = 'toast'; toast.type = 'button'; document.body.appendChild(toast); }
    if (view) toast.dataset.view = view; else delete toast.dataset.view;
    toast.innerHTML = html;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    // Gone after 4.5 s, but not while someone is pointing at it or has it focused (wait for them).
    const hide = () => {
      // :hover only counts with a real pointer: on touch screens the last tapped element keeps it.
      if (toast.matches(':focus') || (matchMedia('(hover: hover)').matches && toast.matches(':hover'))) { showToast.timer = setTimeout(hide, 1500); return; }
      toast.hidden = true;
    };
    const plain = html.replace(/<[^>]*>/g, '');
    showToast.timer = setTimeout(hide, view ? 4500 : Math.max(8000, 60 * plain.length));
    announce(spoken);
  }
  // A short message on screen (as a toast) that screen readers hear too, for when nothing else on the page changes.
  // A tap only closes it: the page stays as it is (no redraw, no jump to the top).
  const flash = (text) => showToast(`<span>${esc(text)}</span>`, null, text);

  // Storage blocked (some privacy settings) or full: nothing is kept once the page closes. Said once, on screen
  // (in place of "Your choices stay on this device." in the footer, and as a toast) and to screen readers.
  function cantSave() {
    const msg = 'This browser won\'t let me save, so your choices are gone when you close the page.';
    const note = document.getElementById('privacy-note');
    if (note) { note.textContent = msg; note.classList.add('warn-note'); }
    showToast(`<span class="toast-label">Can't save here</span><span>${msg}</span>`, null, msg); // no page to open (at start-up `view` is still 'intro')
  }

  // CHImo's journey: when a new step is done, say where he sailed to (once).
  function checkJourney() {
    if (!data || !state.onboarded) return;
    const n = journeyDone();
    if (n <= state.journeyAt) { if (n < state.journeyAt) { state.journeyAt = n; save(); } return; } // e.g. a session removed
    state.journeyAt = n; save();
    const done = n === JOURNEY.length, place = JOURNEY[n - 1].place; // the same stop the journey map shows
    showToast(`<span class="toast-label"><span aria-hidden="true">${icon(done ? 'party-popper' : 'sailboat')}</span> ${done ? 'CHImo made it!' : 'CHImo sailed on'}</span>
      <span>${done ? 'He\'s in Pittsburgh, waiting for you.' : `Now near ${esc(place)}. ${n} of ${JOURNEY.length}.`}</span>`, 'journey',
      done ? 'CHImo made it to Pittsburgh!' : `CHImo sailed to ${place}. Step ${n} of ${JOURNEY.length}.`);
  }

  // ---------- Your CHI postcard ----------
  // A keepsake for after the conference: what you picked, your ribbons and your donkey herd on one card.
  // Drawn as SVG on the device and turned into a PNG with a canvas. Nothing is uploaded.
  const PC_FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);
  function wrapWords(text, max, lines) {
    const out = [''];
    for (const w of text.split(' ')) {
      const cur = out[out.length - 1];
      if (!cur || (cur + ' ' + w).length <= max) out[out.length - 1] = cur ? `${cur} ${w}` : w;
      else if (out.length < lines) out.push(w);
      else { out[out.length - 1] = clip(`${cur} ${w}`, max); break; }
    }
    return out;
  }

  function postcardFacts() {
    const liked = state.liked.map((id) => byId.get(id)).filter(Boolean);
    return {
      liked, ribbons: missionList().filter((m) => m[2]).length + 1, met: state.met.slice(-7),
      metCount: state.met.length, topics: state.topics.filter((n) => TOPICS.some((x) => x[0] === n)), herd: myHerd(),
    };
  }

  function postcardSvg() {
    const f = postcardFacts();
    const T = (x, y, size, fill, text, extra = '') =>
      `<text x="${x}" y="${y}" font-family="${PC_FONT}" font-size="${size}" fill="${fill}" ${extra}>${esc(text)}</text>`;
    const chimo = `<svg x="770" y="78" width="230" height="253" viewBox="0 0 120 132">${PART.ears}${PART.jacket.replace(/<image[^>]*\/>/,
      '<text x="60" y="124" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#263f6e">CHI\'27</text>')}${PART.head}${PART.cap}</svg>`;
    const stat = (x, n, label) => T(x, 520, 92, '#263f6e', String(n), 'font-weight="800" text-anchor="middle"') + T(x, 562, 28, '#56607a', label, 'text-anchor="middle"');
    const topicLines = wrapWords(f.topics.join(' · ') || 'Curious about everything', 44, 2);
    const titles = f.liked.slice(0, 4).map((g) => clip(g.name, 46));
    const donkeys = f.met.length
      ? f.met.map((m, i) => donkeySvg(donkeyFor(m.id, m.herd)).replace('<svg ', `<svg x="${80 + i * 132}" y="1080" width="120" height="132" `)).join('')
      : `<svg x="80" y="1080" width="120" height="132" viewBox="0 0 120 132">${PART.ears}${PART.head}${PART.cap}</svg>${T(220, 1160, 30, '#56607a', 'Just me and CHImo this time.')}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs><linearGradient id="pc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f5"/><stop offset="1" stop-color="#e9f7ff"/></linearGradient></defs>
      <rect width="1080" height="1350" fill="#263f6e"/>
      <rect x="40" y="40" width="1000" height="330" rx="36" fill="url(#pc-sky)"/>
      <g fill="#263f6e" opacity=".9"><rect x="430" y="250" width="40" height="120"/><rect x="478" y="214" width="34" height="156"/><rect x="520" y="268" width="46" height="102"/></g>
      <rect x="574" y="236" width="30" height="134" fill="#e37bb0"/><rect x="612" y="282" width="38" height="88" fill="#f07a22"/>
      <path d="M380 334 Q500 306 590 262 Q680 306 780 334" fill="none" stroke="#f4b223" stroke-width="10"/>
      <path d="M380 344 H1040" stroke="#f4b223" stroke-width="12"/>
      ${T(80, 130, 66, '#1b2a4a', 'Greetings from CHI', 'font-weight="800"')}
      ${T(82, 182, 34, '#2167a7', 'Pittsburgh · with CHImo', 'font-weight="700"')}
      ${state.firstTimer ? `<rect x="80" y="198" width="270" height="50" rx="25" fill="#f4b223"/>${iconAt('sprout', 108, 208, 30, '#1b2a4a', '#1f7a4d')}${T(148, 233, 28, '#1b2a4a', 'My first CHI', 'font-weight="800"')}` : ''}
      ${chimo}
      ${bingoLines().length ? `<g transform="rotate(-6 180 290)"><rect x="80" y="262" width="200" height="58" rx="12" fill="#8a2f00" stroke="#f8dc86" stroke-width="4"/>${T(180, 304, 34, '#f8dc86', 'BINGO!', 'font-weight="900" text-anchor="middle" letter-spacing="4"')}</g>` : ''}
      <rect x="40" y="400" width="1000" height="890" rx="36" fill="#ffffff"/>
      ${stat(220, f.liked.length, plural(f.liked.length, 'session picked', 'sessions picked'))}${stat(540, f.ribbons, plural(f.ribbons, 'ribbon', 'ribbons'))}${stat(860, f.metCount, plural(f.metCount, 'donkey met', 'donkeys met'))}
      <path d="M90 600 H990" stroke="#e3e5ee" stroke-width="3"/>
      ${T(90, 650, 26, '#56607a', 'MY TOPICS', 'font-weight="800" letter-spacing="3"')}
      ${topicLines.map((l, i) => T(90, 698 + i * 46, 38, '#1b2a4a', l, 'font-weight="700"')).join('')}
      ${T(90, 820, 26, '#56607a', 'SESSIONS I PICKED', 'font-weight="800" letter-spacing="3"')}
      ${(titles.length ? titles.map((s) => `• ${s}`) : ['Still exploring. That\'s CHI too.']).map((l, i) => T(90, 868 + i * 46, 31, '#1b2a4a', l)).join('')}
      ${T(90, 1060, 26, '#56607a', 'MY DONKEY HERD', 'font-weight="800" letter-spacing="3"')}
      ${donkeys}
      ${iconAt(f.herd.icon, 90, 1232, 32, '#1b2a4a', f.herd.bg)}${T(134, 1258, 30, '#1b2a4a', f.herd.name, 'font-weight="700"')}
      ${T(540, 1326, 24, '#c9dcf5', 'Made with CHImo on my phone · nothing uploaded', 'text-anchor="middle"')}
    </svg>`;
  }

  function postcardAlt() {
    const f = postcardFacts();
    return `Postcard: Greetings from CHI, Pittsburgh, with CHImo${state.firstTimer ? ', my first CHI' : ''}. ${f.liked.length} ${plural(f.liked.length, 'session', 'sessions')} picked, `
      + `${f.ribbons} ${plural(f.ribbons, 'ribbon', 'ribbons')}, ${f.metCount} ${plural(f.metCount, 'donkey', 'donkeys')} met. Topics: ${f.topics.join(', ') || 'none yet'}. `
      + (f.liked.length ? `Sessions: ${f.liked.slice(0, 4).map((g) => g.name).join('; ')}. ` : '')
      + `${f.herd.name}.${bingoLines().length ? ' A BINGO! sticker.' : ''}`;
  }

  function postcardBlob() {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png');
      };
      img.onerror = () => reject(new Error('could not draw the postcard'));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(postcardSvg())}`;
    });
  }

  // Busy or done buttons use aria-disabled, not disabled: a disabled button drops keyboard focus to the page.
  const busy = (btn, on) => { if (on) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled'); };
  async function savePostcard(btn) {
    busy(btn, true);
    try {
      const url = URL.createObjectURL(await postcardBlob());
      const a = document.createElement('a'); a.href = url; a.download = 'my-chi-postcard.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      announce('Postcard saved as my-chi-postcard.png');
    } catch (e) { flash('Sorry, I could not make the image on this device.'); }
    busy(btn, false);
  }

  async function sharePostcard(btn) {
    busy(btn, true);
    try {
      const file = new File([await postcardBlob()], 'my-chi-postcard.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My CHI postcard', text: 'Greetings from CHI, with CHImo' });
      } else { busy(btn, false); return savePostcard(btn); }
    } catch (e) { // closed the share sheet: fine. Anything else: save the image instead of doing nothing.
      if (e && e.name !== 'AbortError') { busy(btn, false); return savePostcard(btn); }
    }
    busy(btn, false);
  }

  const postcardHtml = () => `<section class="card postcard-card" aria-labelledby="pc-h">
      <h3 id="pc-h">Your CHI postcard</h3>
      <p class="small">Keep CHI after CHI: your sessions, ribbons and donkey herd on one card. It grows as you go, and it's made on your phone: nothing is uploaded.</p>
      <img class="postcard-img" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(postcardSvg())}" alt="${esc(postcardAlt())}" width="1080" height="1350">
      <div class="row">
        <button class="btn primary" data-act="postcard-save">Save image</button>
        ${navigator.share ? '<button class="btn" data-act="postcard-share">Share</button>' : ''}
      </div>
    </section>`;

  function renderBadge() {
    const n = missionList().filter((m) => m[2]).length + 1, all = missionList().length + 1; // + the First-timer ribbon
    const toast = document.querySelector('#toast');
    if (toast) toast.hidden = true;   // the ribbon is right here, no need to announce it on top
    main.innerHTML = `
      ${chimoSays(`<h2>Your badge</h2><p><span id="mission-count">${n}</span> of ${all} ribbons. Wear them with pride.</p>`)}
      ${badgeHtml()}
      ${postcardHtml()}
      ${moveCardHtml()}
      <section class="card calm-card" aria-label="Settings">${calmHtml()}</section>
      <button class="btn" data-view="meet" style="width:100%">Meet people</button>`;
  }

  // "What if nobody from my herd turns up?" A herd of one is still a herd: CHImo always has a plan B.
  function planBHtml(m, h) {
    const b = planB(m, h);
    return `<details class="plan-b"><summary>${caret()}Nobody there? Plan B</summary>
      <ol class="items">
        <li>Keep your sign up for 5 minutes. People are often a bit late from the last talk.</li>
        <li>Still alone? Say hi to someone else standing alone: “Standing alone?” below has a first sentence ready.</li>
        ${b ? `<li>Or go early to <strong>${esc(b.g.name)}</strong> (${time(b.s.start)}, ${esc(b.s.room || 'room to be announced')}).
          It's the closest session to ${esc(TOPICS[h.i][0])} after this break, so your herd's people will be in that room.
          Sit next to someone and ask what brought them.
          ${state.liked.includes(b.g.id) ? '<span class="small">Already in your plan.</span>'
            : `<button class="btn small-btn yes" data-act="take" data-id="${b.g.id}"><span aria-hidden="true">${icon('heart')}</span> Add to my plan<span class="sr-only">: ${esc(b.g.name)}</span></button>`}</li>` : ''}
      </ol></details>`;
  }

  // Meet: your herd, its meetups and the handshake. Ribbons for all of this live on the Badge page.
  function renderMeet() {
    const h = myHerd(), t = now(), hs = myHerds(), others = hs.slice(1);
    const qr = qrSvg(myLink());
    const next = nextMeetup(t);

    const byDay = new Map();
    for (const m of meetups()) { const d = day(m.at); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(m); }
    let meet = '';
    for (const [d, ms] of byDay) {
      meet += `<details class="meet-day"${next && day(next.at) === d ? ' open' : ''}><summary>${caret()}${d}</summary><ul role="list" class="meet-list">${ms.map((m) => `
        <li><p class="time">${time(m.at)}<span class="small"> · until ${time(m.until)}</span></p>
          <p><span aria-hidden="true">${h.symbol}</span> ${esc(topicOf(h))}: <strong>${esc(h.point)}</strong></p>
          ${others.length ? `<p class="small">${others.map((x) => `<span aria-hidden="true">${x.symbol}</span> ${esc(topicOf(x))}: ${esc(x.point)}`).join(' · ')}</p>` : ''}
          <div class="stop-actions">
            <button class="chip" data-going="${m.key}" aria-pressed="${state.going.includes(m.key)}">${tickMark()}I'll be there<span class="sr-only">: ${esc(day(m.at))}, ${time(m.at)}</span></button>
            <button class="chip" data-went="${m.key}" aria-pressed="${state.went.includes(m.key)}">${tickMark()}I went<span class="sr-only">: ${esc(day(m.at))}, ${time(m.at)}</span></button>
          </div></li>`).join('')}</ul></details>`;
    }

    iceDeck = icebreakers(null); iceAt = 0;
    const slots = Math.max(0, 3 - state.met.length); // empty places until a herd of three

    // What matters at a break comes first: when and where your herd meets, the sign, your code.
    // Everything else (all meetups, switching herd, how it works) is folded away below.
    main.innerHTML = `
      ${chimoSays('<h2>Meet people</h2><p>Your herd, your code, a first sentence. Nobody has to be brave alone.</p>')}

      <section class="card meet-hero" aria-labelledby="herd-h">
        ${others.length ? `<p class="kicker">Joining at the next break · ${hs.length} herds</p>` : ''}
        <div class="herd-badge" style="background:${h.bg};color:${h.fg}"><span class="herd-symbol" aria-hidden="true">${h.symbolOn}</span><h3 id="herd-h" class="herd-name">${esc(h.name)}</h3></div>
        ${next ? `<p class="next-meet"><span class="kicker">${next.at <= t ? 'Meeting now' : 'Next meetup'}</span>
            <strong>${next.at <= t ? `until ${time(next.until)}` : esc(relTime(next.at, t))}</strong> · ${esc(h.point)}</p>
          <button class="chip" data-going="${next.key}" aria-pressed="${state.going.includes(next.key)}">${tickMark()}I'll be there<span class="sr-only">: next meetup, ${esc(day(next.at))}, ${time(next.at)}</span></button>
          <button class="chip" data-went="${next.key}" aria-pressed="${state.went.includes(next.key)}">${tickMark()}I went<span class="sr-only">: next meetup, ${esc(day(next.at))}, ${time(next.at)}</span></button>
          ${others.length ? `<div class="other-herds">
            <p class="kicker" id="oh-h">Your other herds meet at the same time</p>
            <ul role="list" aria-labelledby="oh-h">${others.map((x) => `<li>
              <span class="oh-dot" style="background:${x.bg};color:${x.fg}" aria-hidden="true">${x.symbolOn}</span>
              <span class="oh-text"><strong>${esc(topicOf(x))}</strong><span class="small"> · ${esc(x.point)}${x.point === h.point ? ', right next to yours' : ''}</span></span>
              <button class="btn small-btn" data-herd="${esc(topicOf(x))}">Join this one<span class="sr-only"> instead: ${esc(x.name)}</span></button></li>`).join('')}</ul>
          </div>` : ''}
          ${planBHtml(next, h)}`
          : '<p class="next-meet">No more herd meetups in this programme.</p>'}
        <div class="row hero-actions">
          <button class="btn primary" data-act="sign">Hold up my herd sign</button>
          <button class="btn" data-act="show-code">Show my code</button>
        </div>
        <p class="kicker" id="mood-h">Today I'm…</p>
        <div class="topics social-pick" role="group" aria-labelledby="mood-h">${socialChips('meet')}
          <button class="chip" data-act="first-toggle" aria-pressed="${state.firstTimer === true}">${tickMark()}<span aria-hidden="true">${icon('sprout', { states: true })}</span> My first CHI</button></div>
        <p class="small">Shown on your sign and in your code, so people know how to approach you.</p>
      </section>

      <section class="card ice-card" aria-labelledby="ice-h">
        <h3 id="ice-h">Standing alone?</h3>
        <p class="small">Everyone at a break hopes someone else says hi first. Find someone standing alone too, and try one of these.</p>
        ${iceHtml()}
      </section>

      <section class="card" aria-labelledby="shake-h" id="shake">
        <h3 id="shake-h" tabindex="-1">Handshake</h3>
        <p>Met someone? Let them scan your code. You both see what you have in common and get a question to start with.</p>
        ${qr ? `<div class="qr-box">${qr}</div>` : ''}
        <button class="btn" data-act="copy-link" style="width:100%">Copy my handshake link</button>
        <details class="paste-hi">
          <summary>${caret()}Got someone's link instead? Paste it</summary>
          ${IN_HOME_APP ? '<p class="small">Scanned a code and it opened in Safari? Tap “Copy this link for the app” there and paste it here, so the donkey joins this app\'s herd.</p>' : ''}
          <label for="hi-in">Their handshake link</label>
          <textarea id="hi-in" class="move-code" aria-describedby="hi-msg" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…#hi=v2~…"></textarea>
          <p class="small" id="hi-msg" role="status"></p>
          <div class="row">
            ${navigator.clipboard && navigator.clipboard.readText ? '<button class="btn" data-act="paste-hi">Paste</button>' : ''}
            <button class="btn primary" data-act="open-hi">Open</button>
          </div>
        </details>
        <p class="small">Your code shares your topics, your herd, the sessions you saved, today's mood and whether it's your first CHI. No name, no contact details, and nothing is sent to a server.</p>
        <h4 id="met-h">Your donkey herd <span class="count">(${state.met.length})</span></h4>
        <p class="small">Every handshake brings a plush donkey into your herd. ${slots ? `${slots} more for a herd of three.` : 'A proper herd!'}</p>
        <ul role="list" class="herd-grid" aria-labelledby="met-h">${state.met.map((m) => donkeyLi(m)).join('')}${
          Array.from({ length: slots }, () => '<li class="donkey-slot" aria-hidden="true"><span>?</span></li>').join('')}</ul>
      </section>

      <details class="card fold">
        <summary>${caret()}All herd meetups</summary>
        <p class="small">Every break in the paper programme. Times from the ${esc(data.conference.name)} schedule.</p>
        <p class="first-hint"><span aria-hidden="true">${icon('sprout')}</span> First time? Look for the <span aria-hidden="true">${icon('sprout')}</span><span class="sr-only">seedling</span> on herd signs: other first-timers are there too.</p>
        ${meet || '<p>No breaks found in this programme.</p>'}
      </details>

      <details class="card fold">
        <summary>${caret()}How herds work</summary>
        <p>A herd is a handful of people into the same thing, meeting at the same spot every break. No sign-up. Just turn up.
          You're in one herd for every topic you picked${hs.length > 1 ? ` (${hs.length} for you)` : ''}. They all meet at every break,
          at a few spots around the venue (some side by side), so pick the one you feel like that day: the sign, your code and Plan B follow the herd you're joining.</p>
        <p>Your herd sign fills the screen with your herd's colour and symbol so the others can spot you.</p>
        <p>${changeTopicsBtn}</p>
      </details>`;
  }

  function donkeyLi(m) {
    const v = donkeyFor(m.id, m.herd);
    return `<li class="donkey-card"><button type="button" class="donkey-btn" data-donkey="${esc(m.id)}">${donkeySvg(v)}<span class="donkey-name">${esc(v.name)}</span>
      <span class="small">${esc(v.herd.name)}</span>${m.both ? '<span class="small both-ways">Both ways</span>' : ''}<span class="sr-only">, a plush donkey with ${ACC_NAMES[v.accessory]}${m.both ? ', you scanned each other' : ''}. Show what you share</span></button></li>`;
  }

  // Tapping a donkey in your herd: who it stands for, and what you share with them (from the code they showed you).
  function showDonkey(id, from) {
    const m = state.met.find((x) => x.id === id);
    if (!m) return;
    const v = donkeyFor(m.id, m.herd), them = herd(m.herd);
    const known = Array.isArray(m.t);
    const sharedTopics = known ? m.t.map((i) => TOPICS[i][0]).filter((n) => state.topics.includes(n)) : [];
    const sharedLikes = known ? (m.l || []).filter((x) => state.liked.includes(x)).map((x) => byId.get(x)).filter(Boolean) : [];
    const seen = new Set([...state.liked, ...state.disliked]);
    const tip = known ? (m.l || []).filter((x) => !seen.has(x)).map((x) => byId.get(x)).filter(Boolean).sort((a, b) => score(b.vec) - score(a.vec))[0] : null;
    const bothFirst = m.f && state.firstTimer;
    let dlg = document.querySelector('#donkey-dialog');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'donkey-dialog'; dlg.setAttribute('aria-labelledby', 'donkey-h'); document.body.appendChild(dlg); }
    dlg.innerHTML = `
      <div class="donkey-join">${donkeySvg(v)}
        <div><h2 id="donkey-h">${esc(v.name)}</h2>
          <p class="small">A plush donkey with ${ACC_NAMES[v.accessory]}, from the ${esc(them.name)}.${m.both ? ' You scanned each other.' : ''}</p></div></div>
      <div class="herd-badge" style="background:${them.bg};color:${them.fg}"><span class="herd-symbol" aria-hidden="true">${them.symbolOn}</span><span>They are in the ${esc(them.name)}${m.f ? ' · First CHI' : ''}</span></div>
      <h3>What you share</h3>
      ${!known ? '<p>This handshake is from an older version of CHImo, which didn\'t keep their interests. Scan their code again to see what you share.</p>'
        : sharedTopics.length || sharedLikes.length || bothFirst ? `<ul class="items">
          ${bothFirst ? '<li>You\'re both at your first CHI</li>' : ''}
          ${sharedTopics.map((n) => `<li>Topic: ${esc(n)}</li>`).join('')}
          ${sharedLikes.slice(0, 6).map((g) => `<li>Both saved: ${esc(g.name)}<span class="small"> · ${whenWhere(g)}</span></li>`).join('')}</ul>`
        : '<p>Nothing yet. Ask them what they\'re looking forward to: that\'s a whole conversation.</p>'}
      ${sharedLikes.length ? '<p class="small">Saved the same session? Ask if they want to go together.</p>' : ''}
      ${tip ? `<h3>From their trail</h3>
        <p class="meta">${tag(tip.type)}${whenWhere(tip)}</p><p><strong>${esc(tip.name)}</strong></p>
        <button class="btn yes" data-act="take" data-id="${tip.id}" style="width:100%"><span aria-hidden="true">${icon('heart')}</span> Add to my plan<span class="sr-only">: ${esc(tip.name)}</span></button>` : ''}
      <form method="dialog"><button class="btn primary" style="width:100%;margin-top:14px">Close</button></form>`;
    if (!dlg.showModal) return;
    dlg.showModal();
    const fromKey = from && keyOf(from);
    dlg.addEventListener('close', () => {
      const back = from && from.isConnected ? from : (fromKey && findKey(fromKey)) || main.querySelector(`[data-donkey="${id}"]`);
      if (back) back.focus();
    }, { once: true });
  }

  // ---------- Icebreakers ----------
  const OPENERS = [
    'What\'s the best thing you\'ve seen so far today?',
    'Which talk would you send a friend to?',
    'What are you working on right now, in one sentence?',
    'What brought you to CHI this year?',
    'Which method do you wish more people used?',
    'Seen a paper title today that made you smile?',
    'Where do you go to recharge between sessions?',
    'What would you build if you had no deadline?',
    'Where are you from, and what should I eat there?',
    'What\'s one thing you\'d change about conferences?',
    'Any session you\'re skipping on purpose?',
    'Who did you come to CHI hoping to meet?',
  ];

  // Questions for a conversation: what you share first (sessions, topics, both being new), then general openers.
  // hi = the other person's handshake, or null for "standing alone" (then your own topics).
  function icebreakers(hi) {
    const out = [];
    if (hi) {
      const sharedLikes = hi.likes.filter((id) => state.liked.includes(id)).map((id) => byId.get(id));
      const sharedTopics = hi.topics.map((i) => TOPICS[i][0]).filter((n) => state.topics.includes(n));
      if (hi.firstTimer && state.firstTimer) out.push('You\'re both at your first CHI. What surprised you most so far?');
      else if (hi.firstTimer) out.push('It\'s their first CHI. Ask: what are you most curious about here? Then share your best tip.');
      else if (state.firstTimer && hi.firstTimer === false) out.push('They\'ve been to CHI before. Ask: what\'s your best tip for a first-timer?');
      // With data/llm.json, the opener comes from what the session is about; otherwise a general one.
      for (const g of sharedLikes.slice(0, 2)) {
        const n = noteFor(g.id);
        out.push(n && n.ice ? `You both saved “${g.name}”. ${n.ice}` : `You both saved “${g.name}”. Ask: what made you pick it?`);
      }
      for (const t of sharedTopics.slice(0, 2)) out.push(`You're both into ${t}. Ask: what's the most exciting thing in ${t} right now?`);
      if (!sharedLikes.length && !sharedTopics.length) out.push('Your trails don\'t cross yet. Ask: what is the one session I shouldn\'t miss?');
    } else {
      for (const t of state.topics.slice(0, 2)) out.push(`Are you into ${t} too? What's the best ${t} talk you've seen here?`);
      if (state.firstTimer) out.push('Is this your first CHI too? I\'m still figuring out how it all works.');
    }
    // The same person always gets the same order, and a different person a different one.
    const seed = hashOf(hi ? hi.uid : state.uid || 'me');
    const rest = OPENERS.map((q, i) => [hashOf(`${seed}:${i}`), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return out.concat(rest);
  }

  const iceHtml = () => `<div class="ice">
      <p class="ice-q" id="ice-q">${esc(iceDeck[iceAt])}</p>
      <div class="ice-foot"><span class="small" id="ice-n">Card ${iceAt + 1} of ${iceDeck.length}</span>
        <button class="btn small-btn" data-act="ice-next">Another question</button></div></div>`;

  function nextIce() {
    iceAt = (iceAt + 1) % iceDeck.length;
    if (!state.seen.ice) { state.seen.ice = true; save(); checkJourney(); checkRibbons(); } // the last journey step also earns Voyager
    const box = main.querySelector('.ice');
    if (!box) return;
    box.querySelector('#ice-q').textContent = iceDeck[iceAt];
    box.querySelector('#ice-n').textContent = `Card ${iceAt + 1} of ${iceDeck.length}`;
    box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip');
    announce(iceDeck[iceAt]);
  }

  function renderHi() {
    const hi = pendingHi || readHi();
    pendingHi = null;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    if (!hi) return renderMeet();
    if (hi.uid === state.uid) {
      main.innerHTML = chimoSays('<h2>That\'s your own code.</h2><p>Show it to someone else. I believe in you.</p>')
        + '<button class="btn primary" data-view="meet" style="width:100%">Back to Meet</button>';
      return;
    }
    const isNew = !state.met.some((m) => m.id === hi.uid);
    // Their code is a reply to yours: they scanned you first, you just scanned them back. Both phones now have both.
    const complete = !!state.uid && hi.reply === state.uid;
    if (isNew) state.met.push({ id: hi.uid, herd: hi.herd, at: Date.now(), ...(hi.firstTimer ? { f: true } : {}) });
    const entry = state.met.find((m) => m.id === hi.uid);
    if (complete) entry.both = true;
    // Their latest topics and saved sessions (also when you meet again), for their donkey's "what you share".
    entry.t = hi.topics.slice(); entry.l = hi.likes.slice(0, 30);
    save();
    if (complete) announce(`Handshake complete. You're in each other's herds.`);
    else if (isNew) announce(`${donkeyFor(hi.uid, hi.herd).name} the donkey joined your herd. Now let them scan your code back.`);
    if (isNew) checkRibbons(); // show() checked before this handshake was added: a "First handshake" ribbon shows now, not on the next page
    const them = herd(hi.herd);
    const sharedTopics = hi.topics.map((i) => TOPICS[i][0]).filter((n) => state.topics.includes(n));
    const sharedLikes = hi.likes.filter((id) => state.liked.includes(id)).map((id) => byId.get(id));
    const seen = new Set([...state.liked, ...state.disliked]);
    const tip = hi.likes.filter((id) => !seen.has(id)).map((id) => byId.get(id)).sort((a, b) => score(b.vec) - score(a.vec))[0];
    const v = donkeyFor(hi.uid, hi.herd);
    iceDeck = icebreakers(hi); iceAt = 0;
    const theirMood = hi.social ? SOCIAL[hi.social] : null;
    const moodTip = { listen: 'They\'d rather listen today: ask something easy and let them answer at their own pace.',
      recharge: 'They\'re recharging: keep it short and sweet. A wave and one question is plenty.' }[hi.social];

    main.innerHTML = `
      ${complete
        ? chimoSays(`<h2>Handshake complete!</h2><p>You scanned each other, so you're in each other's herds. ${isNew ? `That's handshake number ${state.met.length}.` : ''}</p>`, false, 'party')
        : chimoSays(`<h2>${isNew ? `${esc(v.name)} joined your herd!` : 'You two again.'}</h2><p>${isNew ? `That's handshake number ${state.met.length}. ` : ''}Now let them scan you back.</p>`, false, isNew ? 'party' : 'happy')}
      ${complete ? '' : `<section class="card reply-card" aria-labelledby="reply-h">
        <h3 id="reply-h">Your turn: let them scan you back</h3>
        <p>Hold up your phone. When they scan this, you join their herd too, and their phone says “Handshake complete”.</p>
        ${qrSvg(myLink(hi.uid)) ? `<div class="qr-box">${qrSvg(myLink(hi.uid))}</div>` : ''}
        <button class="btn" data-act="copy-link" data-reply="${esc(hi.uid)}" style="width:100%">Copy my reply link</button>
      </section>`}
      <section class="card">
        <div class="donkey-join${isNew ? ' new' : ''}">${donkeySvg(v)}
          <p><strong>${esc(v.name)}</strong><br><span class="small">A plush donkey with ${ACC_NAMES[v.accessory]}, from the ${esc(them.name)}</span></p></div>
        <div class="herd-badge" style="background:${them.bg};color:${them.fg}"><span class="herd-symbol" aria-hidden="true">${them.symbolOn}</span><span>They are in the ${esc(them.name)}</span></div>
        ${theirMood ? `<p class="their-status"><span aria-hidden="true">${moodIcon(theirMood)}</span> ${theirMood.label}${hi.firstTimer ? ` · <span aria-hidden="true">${icon('sprout')}</span> First CHI` : ''}</p>` : ''}
        ${moodTip ? `<p class="small">${moodTip}</p>` : ''}
        <h3>In common</h3>
        ${sharedTopics.length || sharedLikes.length || (hi.firstTimer && state.firstTimer) ? `<ul class="items">
          ${hi.firstTimer && state.firstTimer ? '<li>You\'re both at your first CHI</li>' : ''}
          ${sharedTopics.map((n) => `<li>Topic: ${esc(n)}</li>`).join('')}
          ${sharedLikes.slice(0, 4).map((g) => `<li>Both saved: ${esc(g.name)}</li>`).join('')}</ul>` : '<p>Nothing yet. That is the interesting kind of person to meet.</p>'}
      </section>
      <section class="card ice-card" aria-labelledby="ice-h">
        <h3 id="ice-h">Start with this</h3>
        ${iceHtml()}
      </section>
      ${tip ? `<section class="card lucky"><h3>From their trail</h3>
        <p class="meta">${tag(tip.type)}${whenWhere(tip)}</p><p><strong>${esc(tip.name)}</strong></p>
        <button class="btn yes" data-act="take" data-id="${tip.id}" style="width:100%"><span aria-hidden="true">${icon('heart')}</span> Add to my plan</button></section>` : ''}
      <div class="row"><button class="btn primary" data-view="meet">Back to Meet</button></div>
      ${IS_IOS && !IN_HOME_APP ? `<section class="card move-card" aria-labelledby="app-hi-h">
        <h3 id="app-hi-h">Using CHImo from your Home Screen?</h3>
        <p class="small">The camera opened this in Safari, which keeps its own herd. Copy the link, open the CHImo app, and paste it in
          Meet ${arrowSaid(', then')} “Got someone's link instead?”.</p>
        <button class="btn" data-act="copy-their-link" data-code="${esc(hi.code)}" style="width:100%">Copy this link for the app</button>
      </section>` : ''}`;
  }

  window.addEventListener('hashchange', () => {
    const hi = readHi();
    if (!hi || !data) return;
    pendingHi = hi; // during onboarding it waits until the topics are picked
    if (!state.onboarded) return;
    // A floor map or herd sign left open would sit over the new page, and give focus back to a button that's gone.
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    show('hi');
  });

  // ---------- Topic time machine ----------
  // data/trends.json (scripts/build_trends.py): per year, how many contributions mention each topic
  // and word. We always compare shares (count / total), because the conferences differ in size.

  function loadTrends() {
    if (!trendsLoading) {
      trendsLoading = fetch('data/trends.json')
        .then((res) => { if (!res.ok) throw new Error('Trend data not found. Run scripts/build_trends.py first.'); return res.json(); })
        .then((t) => {
          // Numbers that go into the page as text: make sure they are numbers.
          t.years = (t.years || []).map(Number); t.totals = (t.totals || []).map(Number); t.smooth = Number(t.smooth) || 0; t.minMentions = Number(t.minMentions) || 20;
          trends = t; return t;
        })
        .catch((err) => { trendsLoading = null; throw err; }); // let the next visit try again
    }
    return trendsLoading;
  }

  const shareOf = (v, i) => v[i] / trends.totals[i];
  const pct = (x) => `${(100 * x).toFixed(1)}%`;
  const since = () => `${trends.cities[0]} ${trends.years[0]}`;
  // Latest share over first share, with a pseudo-count so a word that was rare in year one can't look 40× bigger.
  const growth = (v) => {
    const k = trends.smooth || 0, last = v.length - 1;
    return ((v[last] + k) / trends.totals[last]) / ((v[0] + k) / trends.totals[0]);
  };
  const sum = (v) => v.reduce((a, b) => a + b, 0);
  const counted = (v) => sum(v) >= (trends.minMentions || 20);
  const times = (r) => `${r >= 10 ? Math.round(r) : r.toFixed(1)} times`;

  function verdict(v) {
    const r = growth(v);
    if (r >= 1.25) return { cls: 'up', icon: 'trend-up', text: `Rising: ${times(r)} since ${since()}` };
    if (r <= 0.8) return { cls: 'down', icon: 'trend-down', text: `Fading: down to ${times(r)} its ${since()} share` };
    return { cls: 'flat', icon: 'arrow-right', text: `Steady since ${since()}` };
  }
  const verdictHtml = (v) => { const d = verdict(v); return `<p class="verdict ${d.cls}">${icon(d.icon)} ${esc(d.text)}</p>`; };

  // The same numbers as the chart, for screen readers.
  function trendTable(caption, v) {
    // Wrapped in a div: a table ignores the 1px width of .sr-only and would widen the page.
    return `<div class="sr-only"><table><caption>${esc(caption)}</caption>
      <thead><tr><th scope="col">Year</th><th scope="col">City</th><th scope="col">Share</th></tr></thead>
      <tbody>${trends.years.map((y, i) => `<tr><td>${y}</td><td>${esc(trends.cities[i])}</td><td>${pct(shareOf(v, i))}</td></tr>`).join('')}</tbody></table></div>`;
  }

  // Four bars from a zero baseline, labelled with share, year and city. Decorative: the table above says it all.
  function trendChart(v) {
    const W = 280, H = 132, top = 18, base = 92, bw = 44, step = W / v.length;
    const shares = v.map((_, i) => shareOf(v, i));
    const max = Math.max(...shares) || 1;
    const bars = shares.map((s, i) => {
      const h = Math.max(2, ((base - top) * s) / max), x = step * i + (step - bw) / 2, cx = x + bw / 2;
      return `<rect class="tm-bar${i === shares.length - 1 ? ' now' : ''}" x="${x}" y="${base - h}" width="${bw}" height="${h}" rx="3"/>
        <text class="tm-val" x="${cx}" y="${base - h - 5}" text-anchor="middle">${pct(s)}</text>
        <text class="tm-year" x="${cx}" y="${base + 17}" text-anchor="middle">${trends.years[i]}</text>
        <text class="tm-city" x="${cx}" y="${base + 33}" text-anchor="middle">${esc(trends.cities[i])}</text>`;
    }).join('');
    return `<svg class="tm-chart" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
      <line class="tm-axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>${bars}</svg>`;
  }

  // Tiny version for words: four bars, no labels; the text next to it carries the numbers.
  function sparkBars(v) {
    const shares = v.map((_, i) => shareOf(v, i)), max = Math.max(...shares) || 1;
    return `<svg class="tm-spark" viewBox="0 0 56 28" aria-hidden="true" focusable="false">${shares.map((s, i) => {
      const h = Math.max(1.5, (26 * s) / max);
      return `<rect class="tm-bar${i === shares.length - 1 ? ' now' : ''}" x="${i * 14 + 1}" y="${27 - h}" width="11" height="${h}" rx="1.5"/>`;
    }).join('')}</svg>`;
  }

  // Best unseen session for a word (and its aliases): the group whose vector weighs that word most.
  function sessionFor(term) {
    const ks = termIdx(term);
    if (!ks.length) return null;
    const seen = new Set([...state.liked, ...state.disliked]);
    const weight = (g) => ks.reduce((s, k) => s + (g.vec[k] || 0), 0);
    let best = null, bestW = 0;
    for (const g of groups) if (!seen.has(g.id)) { const w = weight(g); if (w > bestW) { best = g; bestW = w; } }
    return best;
  }

  function risingTerms(n) {
    return Object.entries(trends.terms).filter(([, v]) => counted(v))
      .map(([t, v]) => [t, v, growth(v)]).sort((a, b) => b[2] - a[2]).slice(0, n);
  }

  // Small Discover badge; only once the Trends tab has loaded the data.
  function risingBadge(word) {
    const v = trends && trends.terms[word];
    if (!v || !counted(v) || growth(v) < 1.5) return '';
    return ` <span class="rising">${icon('trend-up')} rising at CHI<span class="sr-only">: “${esc(word)}” appears in a bigger share of CHI contributions than in ${esc(since())}</span></span>`;
  }

  function renderTrends() {
    if (!trends) {
      main.innerHTML = chimoSays('<h2>Topic time machine</h2><p>Hold on, I\'m dusting off four years of programmes…</p>');
      loadTrends().then(() => { if (view === 'trends') show('trends'); }, (err) => {
        if (view !== 'trends') return;
        main.innerHTML = `<h1 class="sr-only">Trends</h1>` + chimoSays(`<h2>I'm lost in time.</h2><p>${esc(err instanceof TypeError // no network: "Failed to fetch" / "Load failed" means nothing to people
          ? 'I can\'t reach the trend data right now. Come back to Trends when you\'re online.' : err.message)}</p>`);
        const h = main.querySelector('h2'); // the heading that had focus was just replaced
        if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      });
      return;
    }
    const cities = trends.cities;
    const route = `${cities.slice(0, -1).map(esc).join(', ')} and ${esc(cities[cities.length - 1])}`;
    const mine = state.topics.map((name) => [name, trends.topics[name]]).filter(([, v]) => v);
    const words = Object.keys(profile).filter((k) => profile[k] > 0).sort((a, b) => profile[b] - profile[a])
      .map((k) => data.vocab[k]).filter((w) => trends.terms[w]).slice(0, 5);

    const topicCards = mine.map(([name, v], i) => `
      <article class="card tm-card" aria-labelledby="tm-t${i}">
        <h4 id="tm-t${i}">${esc(name)}</h4>
        ${verdictHtml(v)}
        ${trendTable(`Share of CHI contributions that mention ${name}, by year`, v)}
        ${trendChart(v)}
      </article>`).join('');

    const wordRows = words.map((w) => {
      const v = trends.terms[w];
      return `<li class="tm-word">
        <div class="tm-word-head"><strong>${esc(w)}</strong>${sparkBars(v)}</div>
        <p class="small">${pct(shareOf(v, 0))} in ${trends.years[0]} ${arrowSaid('to')} ${pct(shareOf(v, v.length - 1))} in ${trends.years[v.length - 1]}</p>
        ${verdictHtml(v)}
        ${trendTable(`Share of CHI contributions that mention “${w}”, by year`, v)}
      </li>`;
    }).join('');

    const rising = risingTerms(5).map(([t, v, r]) => `
      <li class="tm-rise">
        <p><strong>${esc(t)}</strong> <span class="small">${times(r)} since ${esc(since())} · ${pct(shareOf(v, 0))} ${arrowSaid('to')} ${pct(shareOf(v, v.length - 1))}</span></p>
        <button class="btn small-btn" data-act="time-pick" data-term="${esc(t)}">Show me a session<span class="sr-only"> on ${esc(t)}</span></button>
      </li>`).join('');

    main.innerHTML = `
      ${chimoSays(`<h2>Topic time machine</h2><p>I didn't only get lost on the way to Barcelona. I got lost in time. Here's how your interests travelled through four CHIs: ${route}.</p>`)}
      <section aria-labelledby="tm-topics">
        <h3 id="tm-topics" class="day">Your topics</h3>
        <p class="small">Share of all CHI contributions that mention each topic, per year. The latest year is highlighted. ${changeTopicsBtn}</p>
        ${topicCards || '<p>I have no trend data for your topics yet.</p>'}
      </section>
      <details class="card fold" id="tm-words-box">
        <summary id="tm-words">${caret()}Your words, year by year</summary>
        ${wordRows ? `<p class="small">The words I've picked up from your topics and what you liked.</p><ul role="list" class="tm-words">${wordRows}</ul>`
          : '<p class="small">Rate a few sessions in Discover and I\'ll trace your words too.</p>'}
      </details>
      <section aria-labelledby="tm-rising">
        <h3 id="tm-rising" class="day">Rising at CHI</h3>
        <p class="small">Fastest-growing words since ${esc(since())}, counting only words mentioned at least ${trends.minMentions || 20} times.</p>
        <ul role="list" class="tm-rises">${rising}</ul>
      </section>
      <details class="card method">
        <summary>${caret()}How is this measured?</summary>
        <ul class="items">
          <li>Each percentage is the share of contributions (papers and everything else in the programme) whose title or abstract mentions the word.
            Shares, not counts, because the conferences differ in size:
            ${trends.years.map((y, i) => `${y}: ${trends.totals[i].toLocaleString('en-GB')}`).join(', ')}.</li>
          <li>“Rising” compares the latest year with ${esc(since())}${trends.smooth ? `, after adding ${trends.smooth} to every count, so a word that was almost absent can't look many times bigger` : ''}.</li>
          <li>Only words mentioned at least ${trends.minMentions || 20} times in all are ranked. A few academic-writing words that rise for reasons of style are left out.</li>
        </ul>
        <p class="small">A rough signal, not a census. Programmes from CHI ${trends.years[0]}–${trends.years[trends.years.length - 1]}. ${esc(trends.attribution)}</p>
      </details>`;
  }

  function timePick(term) {
    const g = sessionFor(term);
    if (!g) { flash(`I couldn't find a session on ${term} that you haven't seen yet.`); return; }
    current = { id: g.id, lucky: false };
    said = `Straight from the future: here's one on <strong>${esc(term)}</strong>.`;
    show('feed');
  }

  // ---------- Actions ----------

  let lastRate = null; // { id, liked, lucky, fresh }: the last "Interested" / "Not for me", for Undo
  function rate(liked) {
    if (!current) return;
    const g = byId.get(current.id);
    (liked ? state.liked : state.disliked).push(g.id);
    if (liked && current.lucky) state.luckyLiked++;
    lastRate = { id: g.id, liked, lucky: current.lucky, fresh: true };
    save();
    buildProfile();
    said = liked ? 'Noted. More like that coming up.' : 'Got it. You won\'t see that one again.';
    saidMood = liked ? 'happy' : 'sad';
    announce(`${liked ? 'Saved' : 'Hidden'}: ${g.name}`);
    current = null;
    show('feed');
  }

  // Undo is for the choice you just made: only while the card that came after it is still on screen
  // (not after "Surprise me" or another choice).
  const canUndo = () => !!(lastRate && byId.has(lastRate.id) && lastRate.next !== undefined
    && (current ? lastRate.next === current.id : lastRate.next === null));
  // Put the last rated session back on the card, as if it had never been rated.
  function undoRate() {
    const r = lastRate;
    if (!canUndo()) return;
    lastRate = null;
    const list = r.liked ? state.liked : state.disliked, i = list.lastIndexOf(r.id);
    if (i < 0) return; // already removed some other way
    list.splice(i, 1);
    if (r.liked && r.lucky && state.luckyLiked > 0) state.luckyLiked--;
    save();
    buildProfile();
    current = { id: r.id, lucky: r.lucky };
    said = 'No problem, here it is again.';
    saidMood = 'wow';
    show('feed');
    announce(`Undone. ${byId.get(r.id).name} is back.`);
  }

  // ---------- Find my way back: actions ----------

  function startBreak(preset) {
    const t = now(), until = presetEnd(preset, t);
    if (!until || until <= t) { flash('That option has passed. Pick another one.'); show('plan', { focus: '#fmwb-h' }); return; }
    state.brk = { v: 1, from: t, until, preset: String(preset) };
    save();
    breakOpen = false;
    const r = breakRejoin(state.brk, planStops().stops);
    show('plan', { focus: '#break-h' });
    announce(`Break until ${time(until)}. ${r.slot ? `Rejoin at ${time(r.at)} in ${r.slot.stop.s.room || 'your next room'}.` : 'Nothing else on your plan today.'}`);
  }

  function endBreak(back) {
    if (!state.brk) return;
    const t = now();
    state.brk = null;
    save();
    if (back) {
      const r = findRejoin({ stops: planStops().stops, t, until: t, prefs: state.prefs });
      notice = { title: 'Welcome back', r, at: t };
      show('plan', { focus: '#back-h' });
      announce(r.slot ? `Welcome back. Next: ${time(r.at)} in ${r.slot.stop.s.room || 'your next room'}.` : 'Welcome back. Nothing else on your plan today.');
    } else {
      show('plan', { focus: '#fmwb-h' });
      announce('Break cancelled. Your plan is back as it was.');
    }
  }

  // Ends a break whose time is up, or one that no longer makes sense (the clock moved back). Returns a message.
  function checkBreak() {
    const b = state.brk;
    if (!b) return '';
    const t = now();
    if (t >= b.until) {
      const stops = planStops().stops;
      let r = breakRejoin(b, stops);
      // The clock went past the planned rejoin time (a phone woken late, "+15 min"): rejoin from now instead.
      if (r.slot && r.at < t) r = findRejoin({ stops, t, until: t, prefs: state.prefs });
      state.brk = null; save();
      notice = { title: 'Break\'s over', r, ended: true, at: t };
      return r.slot ? `Break's over. Head to ${r.slot.stop.s.room || 'your next room'} for ${time(r.at)}.` : 'Break\'s over. Nothing else on your plan today.';
    }
    if (t < b.from) { state.brk = null; save(); return 'Your break was cleared because the clock changed.'; }
    return '';
  }

  // Another tab saved (a handshake link often opens a new tab): take what it saved instead of writing over it with
  // this tab's older copy at the next save, and draw this page again in place: same focus, same typed text, same open folds.
  function syncFromStorage() {
    let s, next;
    try { s = localStorage.getItem(KEY); } catch (e) { return; }
    if (s === stored) return;
    try { next = Object.assign(blank(), JSON.parse(s || '{}')); } catch (e) { return; } // unreadable: keep this tab's copy
    stored = s;
    const wasIn = state.onboarded && IN_APP.includes(view);
    state = next;
    if (!data || !win) return; // still starting up: start-up runs migrate() on it
    migrate(); applyCalm(); applyNavCollapsed(); buildProfile();
    if (!state.onboarded && wasIn) { // "Start over" in the other tab: the same reset here
      for (const d of document.querySelectorAll('dialog[open]')) d.close();
      step = 0; current = null; lastRate = null; quiz = null; notice = null; pendingHi = null; breakOpen = false; demoOpen = false;
      const toast = $('#toast'); if (toast) toast.hidden = true;
      show('intro');
      return;
    }
    if (view === 'hi') return; // a handshake page can't be drawn twice (its link is used up): the next page shows the new data
    const key = focusKey(document.activeElement);
    // Only what someone typed or changed (a field showing the clock as drawn is drawn again with the new data).
    const typed = [...main.querySelectorAll('textarea[id]:not([readonly]), input[type="time"][id]')].filter((x) => x.value !== x.defaultValue).map((x) => [x.id, x.value]);
    const open = [...main.querySelectorAll('details')].map((d) => d.open);
    show(view, { keepFocus: true });
    for (const [id, v] of typed) { const x = document.getElementById(id); if (x) x.value = v; }
    const folds = main.querySelectorAll('details');
    if (folds.length === open.length) folds.forEach((d, i) => { d.open = open[i]; });
    const el = findKey(key, main); // inside a fold that was closed while drawing: focus it now that it's open again
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) syncFromStorage(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) syncFromStorage(); }); // back to a page kept in memory

  function tick() {
    if (!data || !win || !state.onboarded) return;
    const msg = checkBreak();
    if (msg) {
      announce(msg);
      if (view === 'plan') show('plan', { keepFocus: true, focusFallback: '#back-h' }); else { renderBanner(); renderDemoBadge(); }
    }
    const el = document.getElementById('demo-now');
    if (el) el.textContent = nowLabel();
    if (IN_APP.includes(view)) renderSidebar();
  }

  // emptied: "Remove" in Catch-up reading (the talk was read), which may leave "All read". Unticking "Catch up later"
  // on a break isn't reading it, so an emptied list then simply goes away.
  function setCatch(cids, on, emptied = false) {
    for (const cid of cids) {
      const i = state.catchUp.indexOf(cid);
      if (on && i < 0) state.catchUp.push(cid);
      if (!on && i >= 0) state.catchUp.splice(i, 1);
      document.querySelectorAll(`[data-act="catch-toggle"][data-cid="${cid}"]`).forEach((b) => b.setAttribute('aria-pressed', on));
    }
    save();
    const box = $('#catchup');
    if (box) box.outerHTML = catchUpHtml(emptied);
  }

  function setDemoTime(ms, msg) {
    const had = !!state.brk;
    state.brk = null;
    setDemo(ms);
    demoOpen = false;
    show('plan', { focus: '#demo-h' });
    announce(`${msg} ${day(ms)}, ${time(ms)}.${had ? ' Your break was cancelled because the clock changed.' : ''}`);
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'pref-floor') { state.prefs.sameFloor = t.checked; save(); }
    else if (t.name === 'pref-extra') { state.prefs.extraMin = Number(t.value); save(); }
  });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    // A dialog's own close button (in a form method="dialog"): closed here, so no browser's form rules (such as the
    // CSP's form-action 'none') can ever keep someone stuck behind a full-screen sign or map.
    if (t.type === 'submit' && t.closest('form[method="dialog"]')) {
      e.preventDefault();
      const d = t.closest('dialog');
      if (d && d.open) d.close();
      return;
    }
    if (t.getAttribute('aria-disabled') === 'true') return; // busy, or already done (see busy())
    if (t.id === 'toast') { // it did its job: opens its page below, or (a message with no page) just closes
      const had = document.activeElement === t;
      clearTimeout(showToast.timer); t.hidden = true;
      if (!t.dataset.view) { if (had) main.focus({ preventScroll: true }); return; } // as with Escape: focus not lost
    }
    if (t.dataset.view) return show(t.dataset.view);
    if (t.dataset.donkey) return showDonkey(t.dataset.donkey, t);
    if (t.id === 'nav-collapse') { state.navCollapsed = !state.navCollapsed; save(); applyNavCollapsed(); return; }
    if (t.dataset.herd) {
      state.herd = t.dataset.herd; save();
      show('meet');
      announce(`Joining the ${t.dataset.herd} herd at the next break. Your sign and code now show it.`);
      return;
    }
    if (t.dataset.bingo) return toggleBingo(t);
    if (t.dataset.journey) {
      const go = JOURNEY[Number(t.dataset.journey)].go;
      if (go === 'quiz') return startQuiz('learn');
      return show(go);
    }
    if (t.dataset.social) {
      state.social = t.dataset.social; save();
      document.querySelectorAll('[data-social]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.social === state.social)));
      if (view === 'meet') { const box = main.querySelector('.qr-box'); if (box) box.innerHTML = qrSvg(myLink()); } // the code carries it
      if (IN_APP.includes(view)) renderSidebar(); // now, not at the next clock tick (which would move focus later)
      announce(`Today you're: ${SOCIAL[state.social].label}`);
      return;
    }
    if (t.dataset.going || t.dataset.went) {
      // One answer per meetup: "I'll be there" or "I went", never both. Tapping the active one clears it.
      const list = t.dataset.going ? state.going : state.went, other = t.dataset.going ? state.went : state.going;
      const key = t.dataset.going || t.dataset.went;
      const i = list.indexOf(key), j = other.indexOf(key);
      if (j >= 0) other.splice(j, 1);
      if (i >= 0) list.splice(i, 1); else list.push(key);
      save();
      // The next meetup has its buttons twice (top card and the full list): keep every copy in step.
      main.querySelectorAll(`[data-going="${key}"]`).forEach((b) => b.setAttribute('aria-pressed', state.going.includes(key)));
      main.querySelectorAll(`[data-went="${key}"]`).forEach((b) => b.setAttribute('aria-pressed', state.went.includes(key)));
      checkRibbons(); // "I went" can earn a ribbon
      return;
    }
    if (t.dataset.topic) {
      const name = t.dataset.topic, on = state.topics.includes(name);
      // Changing them later, one has to stay: herds, suggestions and Trends all start from your topics.
      if (on && state.onboarded && state.topics.length === 1) return flash('Keep at least one topic.');
      state.topics = on ? state.topics.filter((x) => x !== name) : [...state.topics, name];
      t.setAttribute('aria-pressed', state.topics.includes(name));
      main.querySelector('[data-act="topics-done"]').disabled = !state.topics.length;
      if (state.onboarded) {
        if (state.herd && !state.topics.includes(state.herd)) state.herd = ''; // left the herd you were joining: your first topic's herd
        buildProfile(); current = null; // the next Discover card follows the new topics
        renderSidebar(); // its herds too
      }
      return save();
    }
    if (t.dataset.map) return showMap(Number(t.dataset.map), t.dataset.room, t);
    if (t.dataset.remove) {
      const id = Number(t.dataset.remove);
      // The button is gone after this: focus moves to the next "Remove" (or the one before), so you can go on from there.
      const all = [...main.querySelectorAll('[data-remove]')], at = all.indexOf(t), other = (b) => Number(b.dataset.remove) !== id;
      const near = all.slice(at + 1).find(other) || all.slice(0, Math.max(0, at)).reverse().find(other);
      const nearKey = near ? keyOf(near, main) : null;
      state.liked = state.liked.filter((x) => x !== id);
      save(); buildProfile();
      t.focus({ preventScroll: true }); // Safari doesn't focus a tapped button, and keepFocus starts from the focused control
      show('plan', { keepFocus: true, focusFallback: nearKey });
      return announce(`Removed from your plan: ${byId.has(id) ? byId.get(id).name : 'session'}`);
    }
    if (t.id === 'reset') {
      // Two taps instead of a browser dialog (those are blocked in some embedded browsers).
      if (!t.dataset.armed) {
        t.dataset.armed = '1'; t.textContent = 'Tap again to forget everything';
        announce('Tap Start over again to forget everything. This can\'t be undone.');
        setTimeout(() => { delete t.dataset.armed; t.textContent = 'Start over'; }, 4000);
        return;
      }
      delete t.dataset.armed; t.textContent = 'Start over';
      announce('Everything is forgotten. Starting over.');
      state = blank(); save(); step = 0; current = null; lastRate = null; quiz = null; notice = null; pendingHi = null;
      breakOpen = false; demoOpen = false; applyNavCollapsed(); applyCalm();
      const toast = $('#toast'); if (toast) toast.hidden = true;
      return show('intro');
    }
    switch (t.dataset.act) {
      case 'reload': location.reload(); break; // "Try again" after the programme didn't load
      case 'next-story': if (step < STORY.length - 1) { step++; show('intro'); } else show('first'); break;
      case 'skip-story': show('first'); break;
      case 'first-yes': state.firstTimer = true; save(); startQuiz('onboarding'); break;
      case 'first-no': state.firstTimer = false; save(); show('topics'); break;
      case 'first-toggle': {
        state.firstTimer = !state.firstTimer; save();
        t.setAttribute('aria-pressed', String(state.firstTimer));
        const box = main.querySelector('.qr-box'); if (box) box.innerHTML = qrSvg(myLink());
        renderSidebar();
        announce(state.firstTimer ? 'Marked as your first CHI' : 'Not your first CHI');
        break;
      }
      case 'chimo-tip': chimoTip(t); break;
      case 'explain': explain(t); break;
      case 'plain': togglePlain(t); break;
      case 'quiz-start': startQuiz(state.onboarded ? 'learn' : 'onboarding'); break;
      case 'quiz-myth': answerQuiz(false); break;
      case 'quiz-fact': answerQuiz(true); break;
      case 'quiz-next': {
        quiz.i++; quiz.answer = null;
        if (quiz.i >= quiz.cards.length) { // a full round counts for the best score; any finished round earns the ribbon
          quiz.newRibbon = !state.quizDone; // the end screen says "ribbon earned" only the first time
          state.quizDone = true;
          if (quiz.cards.length === CULTURE.length) { state.quizFull = true; state.quizBest = Math.max(state.quizBest, quiz.score); }
          save();
        }
        show('quiz');
        break;
      }
      case 'quiz-skip': case 'quiz-finish': quiz = null; show('topics'); break;
      case 'ice-next': nextIce(); break;
      case 'show-code': {
        const h = $('#shake-h');
        h.scrollIntoView({ block: 'start', behavior: lessMotion() ? 'auto' : 'smooth' });
        h.focus({ preventScroll: true });
        break;
      }
      case 'postcard-save': savePostcard(t); break;
      case 'calm':
        state.prefs.calm = !state.prefs.calm; save(); applyCalm();
        show(view, { keepFocus: true });
        announce(state.prefs.calm ? 'Calm mode on. Animations are paused.' : 'Calm mode off.');
        break;
      case 'gentle': {
        state.prefs.gentle = !state.prefs.gentle; save();
        show('plan', { focus: '[data-act="gentle"]' });
        announce(state.prefs.gentle ? 'Gentle route on: one room per time slot, fewer floor changes, a rest every two hours.' : 'Gentle route off.');
        break;
      }
      case 'postcard-share': sharePostcard(t); break;
      case 'demo-why': {
        const open = t.getAttribute('aria-expanded') !== 'true';
        t.setAttribute('aria-expanded', open);
        $('#demo-why').hidden = !open;
        break;
      }
      case 'topics-done': { // first pick: on to Discover; a change: back to the page it was made from
        const back = state.onboarded && IN_APP.includes(topicsBack) ? topicsBack : 'feed';
        state.onboarded = true; save(); buildProfile(); current = null; topicsBack = null;
        show(pendingHi ? 'hi' : back);
        break;
      }
      case 'topics-edit': show('topics'); break; // show() notes where you came from
      case 'sign': showSign(t); break;
      case 'copy-link': copyLink(t); break;
      case 'copy-their-link': {
        const link = `${location.origin}${location.pathname}#hi=${t.dataset.code}`;
        const done = () => { t.textContent = 'Copied. Now open the CHImo app'; announce('Link copied. Open CHImo from your Home Screen and paste it in Meet.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, () => prompt('Copy this link:', link));
        else prompt('Copy this link:', link);
        break;
      }
      case 'copy-progress': copyProgress(t); break;
      case 'load-progress': loadProgress(); break;
      case 'open-hi': openHi(); break;
      case 'paste-hi':
        navigator.clipboard.readText().then((text) => { const f = main.querySelector('#hi-in'); if (f) { f.value = text; openHi(); } },
          () => { const f = main.querySelector('#hi-in'); if (f) f.focus(); });
        break;
      case 'paste-progress':
        navigator.clipboard.readText().then((text) => { const f = main.querySelector('#move-in'); if (f) { f.value = text; loadProgress(); } },
          () => { const f = main.querySelector('#move-in'); if (f) f.focus(); });
        break;
      case 'time-pick': timePick(t.dataset.term); break;
      case 'take': takeSession(t); break;
      case 'like': rate(true); break;
      case 'dislike': rate(false); break;
      case 'undo-rate': undoRate(); break;
      case 'lucky': {
        const pick = pickLucky();
        if (pick) { current = pick; show('feed'); } else flash('That\'s the last one I have. Rate this one, and I\'ll go looking for more.');
        break;
      }
      case 'break-open': {
        breakOpen = t.getAttribute('aria-expanded') !== 'true';
        t.setAttribute('aria-expanded', breakOpen);
        $('#break-opts').hidden = !breakOpen;
        break;
      }
      case 'break-start': startBreak(t.dataset.preset); break;
      case 'break-back': endBreak(true); break;
      case 'break-cancel': endBreak(false); break;
      case 'catch-toggle': {
        const cid = Number(t.dataset.cid), on = !state.catchUp.includes(cid);
        setCatch([cid], on);
        announce(`${on ? 'Saved to' : 'Removed from'} Catch-up reading: ${data.contents[cid].t}`);
        if (on) checkRibbons(); // Bingo "Saved a talk for later" can finish a line: the ribbon shows now, not on the next page
        break;
      }
      case 'catch-all': {
        const cids = t.dataset.cids.split(',').map(Number).filter((id) => data.contents[id]);
        setCatch(cids, true);
        announce(`Saved ${cids.length} talks to Catch-up reading.`);
        checkRibbons();
        break;
      }
      case 'catch-remove': {
        const cid = Number(t.dataset.cid);
        setCatch([cid], false, true);
        announce(`Removed from Catch-up reading: ${data.contents[cid].t}`);
        const h = $('#catchup-h') || main.querySelector('h2');
        if (h) { h.tabIndex = -1; h.focus(); }
        break;
      }
      case 'demo-open': {
        demoOpen = t.getAttribute('aria-expanded') !== 'true';
        t.setAttribute('aria-expanded', demoOpen);
        $('#demo-form').hidden = !demoOpen;
        if (demoOpen) $('#demo-day').focus();
        break;
      }
      case 'demo-set': {
        const m = /^(\d{1,2}):(\d{2})/.exec($('#demo-time').value), d = $('#demo-day').value;
        const ms = m && confDays.includes(d) && +m[1] < 24 && +m[2] < 60 ? zonedMs(d, +m[1], +m[2]) : NaN;
        if (!(ms >= win.start && ms <= win.end)) { fieldError($('#demo-time'), $('#demo-msg'), 'Pick a time first.'); break; }
        setDemoTime(ms, 'Demo time set to');
        break;
      }
      case 'demo-reset': setDemoTime(defaultDemo(), 'Demo time back to'); break;
      case 'demo-plus': {
        if (isLive()) break;
        const ms = Math.min(now() + 15 * 60000, win.end);
        setDemo(ms); // moving forward keeps a break running, so you can watch it end
        const msg = checkBreak();
        show('plan', { keepFocus: true });
        announce(`Demo time is now ${time(ms)}.${msg ? ` ${msg}` : ''}`);
        break;
      }
    }
  });

  // CHImo's journey: "skim an abstract" = opening "Read more" on a Discover card. (toggle doesn't bubble: capture it.)
  document.addEventListener('toggle', (e) => {
    if (view !== 'feed' || state.seen.abstract || !e.target.open || !e.target.closest('main article.card')) return;
    state.seen.abstract = true; save(); checkJourney(); checkRibbons(); // the last journey step also earns Voyager
  }, true);

  document.addEventListener('keydown', (e) => {
    if ((view !== 'feed' && view !== 'quiz') || e.altKey || e.repeat) return;
    // Keys belong to form fields and open dialogs, never to "rate this session".
    if (document.querySelector('dialog[open]')) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"])')) return;
    // Undo needs Ctrl or ⌘ (Ctrl+Z / ⌘Z), so a stray key or a voice command can't trigger it (WCAG 2.1.4).
    if (view === 'feed' && (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ')) { // KeyZ: Greek and other layouts
      if (canUndo()) { e.preventDefault(); undoRate(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    // ← / → only where they can't mean "scroll sideways" or something else: on the card, CHImo's bubble above it
    // or the rating buttons. Not on the page itself (a zoomed-in page scrolls with them), links, menus or other buttons.
    if (!t || !t.closest('main article.card, main .chimo .bubble, [data-act="like"], [data-act="dislike"], [data-act="quiz-myth"], [data-act="quiz-fact"]')
      || t.closest('a, summary, button:not([data-act="like"]):not([data-act="dislike"]):not([data-act="quiz-myth"]):not([data-act="quiz-fact"])')) return;
    e.preventDefault();
    if (view === 'quiz') { if (quiz && quiz.answer === null) answerQuiz(e.key === 'ArrowRight'); return; }
    rate(e.key === 'ArrowRight');
  });

  // ---------- Start ----------

  // Works offline after the first visit (sw.js), and can be added to the home screen (manifest.webmanifest).
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* still works online */ }));
  }

  document.querySelector('.brand-face').innerHTML = CHIMO_PLAIN;
  document.querySelector('.sb-face').innerHTML = CHIMO_PLAIN;
  load().then(() => {
    migrate();
    applyNavCollapsed();
    initClock();
    demoFromUrl();
    buildProfile();
    pendingHi = readHi();
    checkBreak(); notice = null; // a break that ran out while the page was closed ends quietly
    show(!state.onboarded ? 'intro' : pendingHi ? 'hi' : 'feed');
    setInterval(tick, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncFromStorage(); tick(); } });
  }).catch((err) => {
    main.innerHTML = `<h1 class="sr-only">CHImo</h1>` + chimoSays(`<h2 id="lost-h" tabindex="-1">I'm lost again.</h2><p>${esc(err.message)}</p>`)
      + '<button type="button" class="btn primary block" data-act="reload">Try again</button>';
    $('#lost-h').focus(); // screen readers hear what went wrong, then find "Try again" right after it
  });
})();
