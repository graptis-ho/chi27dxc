/* CHImo – prototype for the CHI 2027 Digital Experience Competition.
   Everything runs in the browser: no account, no server, choices live in localStorage. */
(() => {
  'use strict';

  // ---------- Content ----------

  const STORY = [
    ['Hey, yinz. I\'m CHImo.',
     'I\'m a <em>burrito</em>. The small-donkey kind, not the lunch kind. I was made for CHI 2026 in Barcelona, red barretina and all.'],
    ['Then the paperwork happened.',
     'My whole herd got stopped at the border. Not cleared to enter. Somebody suggested walking us across like pack mules. They called the whole thing <em>Plushiegate</em>.'],
    ['So I went west instead.',
     'Barcelona happened without me. I sailed west across the Atlantic and landed in a city with 446 bridges and zero tapas. But that\'s CHI: you never end up where you planned.'],
    ['I got lost so you don\'t have to.',
     'I swapped my barretina for a ball cap and learned my way around. I\'ve been waiting in Pittsburgh for you. Tell me what you\'re into.'],
  ];

  // Topics (name + seed words) live in data/topics.json, shared with scripts/build_trends.py.
  // Seed words must exist in the programme vocabulary. Order matters: herds and handshake codes use the index.
  let TOPICS = [];

  // ---------- State ----------

  const KEY = 'chimo.v1';
  const blank = () => ({ onboarded: false, topics: [], liked: [], disliked: [], uid: '', herd: '', going: [], went: [], met: [], luckyLiked: 0, ribbons: [] });
  let state = blank();
  try { state = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };

  let data, groups, byId, vocabIndex, profile;
  let trends = null, trendsLoading = null; // data/trends.json, loaded the first time Trends opens
  let view = 'intro', step = 0, current = null, said = '', pendingHi = null;

  const $ = (sel) => document.querySelector(sel);
  const main = $('#main');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- Vectors ----------

  const normTerm = (t) => {
    if (t.length > 4 && t.endsWith('ies')) return t.slice(0, -3) + 'y';
    return t.length > 4 && t.endsWith('s') && !/(ss|us|is)$/.test(t) ? t.slice(0, -1) : t;
  };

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
      if (!topic) continue;
      const v = {};
      for (const w of topic[1].split(' ')) {
        const i = vocabIndex.get(normTerm(w));
        if (i !== undefined) v[i] = 1;
      }
      addTo(p, normalise(v), 1);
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

  async function load() {
    const [res, tres] = await Promise.all([fetch('data/programme.json'), fetch('data/topics.json')]);
    if (!res.ok) throw new Error('Programme data not found. Run scripts/build_data.py first.');
    if (!tres.ok) throw new Error('Topic list (data/topics.json) not found.');
    [data, TOPICS] = await Promise.all([res.json(), tres.json()]);
    vocabIndex = new Map(data.vocab.map((t, i) => [t, i]));

    for (const id in data.contents) {
      const c = data.contents[id], v = {};
      for (let i = 0; i < c.v.length; i += 2) v[c.v[i]] = c.v[i + 1] / 1000;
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
    $('#attribution').textContent = `${data.conference.name} programme, shown as a stand-in for CHI 2027. ${data.attribution}`;
  }

  // ---------- Formatting ----------

  const fmt = (opts) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: data.conference.timeZone }, opts));
  const day = (ms) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(ms);
  const time = (ms) => fmt({ hour: '2-digit', minute: '2-digit' }).format(ms);
  const range = (s) => `${time(s.start)}–${time(s.end)}`;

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

  const stars = [[24, 30], [70, 18], [118, 44], [150, 22], [205, 36], [248, 16], [296, 40], [180, 64], [52, 62]]
    .map(([x, y], i) => `<circle class="twinkle" style="animation-delay:${(i * 0.37).toFixed(2)}s" cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}" fill="#fff"/>`).join('');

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

  const chimoSays = (html, big) =>
    `<div class="chimo${big ? ' big' : ''}"><div class="face">${CHIMO}</div><div class="bubble">${html}</div></div>`;

  // ---------- Views ----------

  function announce(msg) { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = msg; }, 50); }

  function show(name) {
    view = name;
    const inApp = ['feed', 'plan', 'missions', 'hi', 'trends'].includes(name);
    $('#tabs').hidden = !inApp;
    $('#reset').hidden = !state.onboarded;
    document.querySelectorAll('#tabs button').forEach((b) => {
      if (b.dataset.view === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#plan-count').textContent = state.liked.length ? `(${state.liked.length})` : '';
    checkRibbons();
    ({ intro: renderIntro, topics: renderTopics, feed: renderFeed, plan: renderPlan, missions: renderMissions, hi: renderHi, trends: renderTrends })[name]();
    const h = main.querySelector('h1, h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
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
      </div>`;
  }

  function renderTopics() {
    main.innerHTML = `
      ${chimoSays('<h2>What are you into?</h2><p>Pick a few. I\'ll learn the rest as we go.</p>')}
      <ul class="topics">${TOPICS.map(([name]) =>
        `<li><button type="button" class="chip" data-topic="${esc(name)}" aria-pressed="${state.topics.includes(name)}">${esc(name)}</button></li>`).join('')}</ul>
      <button class="btn primary" data-act="topics-done" ${state.topics.length ? '' : 'disabled'} style="width:100%">Show me sessions</button>
      <p class="hint">Pick at least one. You can change these later with “Start over”.</p>`;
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
      <span class="abs">${esc(c.a)}</span>${c.doi ? ` <a href="${esc(c.doi)}" target="_blank" rel="noopener">Open in ACM DL<span class="sr-only"> (new tab)</span></a>` : ''}</li>`;
    return `<ul class="items">${items.slice(0, limit).map(li).join('')}</ul>
      <details><summary>Read more (${items.length} ${items.length === 1 ? 'item' : 'items'})</summary><ul class="items">${items.map(full).join('')}</ul></details>`;
  }

  function renderFeed() {
    if (!current || !byId.has(current.id) || state.liked.includes(current.id) || state.disliked.includes(current.id)) current = pickNext();
    if (!current) {
      main.innerHTML = chimoSays('<h2>That\'s everything.</h2><p>You went through the whole programme. Even I never managed that.</p>');
      return;
    }
    const g = byId.get(current.id);
    const why = reasons(g.vec);
    const intro = said || (current.lucky
      ? 'I got lost and wandered into this one. Not your usual trail, but hear me out.'
      : 'Here\'s one I think you\'d like.');
    said = '';
    main.innerHTML = `
      ${chimoSays(`<p>${intro}</p>`)}
      <article class="card${current.lucky ? ' lucky' : ''}" aria-labelledby="card-title">
        <p class="meta">${tag(g.type)}${whenWhere(g)}</p>
        <h2 id="card-title">${esc(g.name)}</h2>
        ${current.lucky
          ? '<p class="why">Few people have saved this one. <span class="small">(Crowd numbers are simulated in this prototype.)</span></p>'
          : ''}
        <p class="why">${why.length ? `Because you seem into: <strong>${why.map(esc).join(', ')}</strong>${risingBadge(why[0])}` : 'A bit outside what you picked so far.'}</p>
        ${itemList(g, 3)}
      </article>
      <div class="row">
        <button class="btn no" data-act="dislike">✕ Not for me</button>
        <button class="btn yes" data-act="like">♥ Interested</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn primary" data-act="lucky">🍀 Surprise me, CHImo</button>
      </div>
      <p class="hint">Keyboard: ← not for me · → interested</p>`;
  }

  // Session type -> coloured tag (colours live in styles.css as .t-*).
  const tag = (type) =>
    `<span class="tag t-${(type || 'session').toLowerCase().replace(/[^a-z]+/g, '-')}">${esc(type || 'Session')}</span>`;

  const roomShort = (name) => { const m = /Room\s+(.+)$/.exec(name || ''); return m ? m[1] : (name || '?'); };
  const floorName = (i) => (data.floors && data.floors[i] ? data.floors[i].name : '');
  const floorShort = (i) => floorName(i).split(' - ').pop();

  function hopPlan(sessions) {
    const cand = [];
    for (const s of sessions) {
      const len = (s.end - s.start) / s.items.length;
      s.items.forEach((id, i) => cand.push({
        start: s.start + i * len, end: s.start + (i + 1) * len, s,
        c: data.contents[id], score: score(data.contents[id].vec),
      }));
    }
    // At most one room change per slot: either stay put, or leave session A for session B once.
    const HOP_COST = 0.05;
    const bySession = sessions.map((s) => cand.filter((x) => x.s === s));
    let best = null;
    const consider = (list, hops) => {
      const total = list.reduce((sum, x) => sum + x.score, 0) - hops * HOP_COST;
      if (!best || total > best.total) best = { total, list };
    };
    bySession.forEach((a) => consider(a, 0));
    for (const a of bySession) for (const b of bySession) {
      if (a === b) continue;
      for (const x of b.slice(1)) {
        const head = a.filter((p) => p.end <= x.start + 1000);
        const tail = b.filter((p) => p.start >= x.start - 1000);
        if (head.length && tail.length) consider(head.concat(tail), 1);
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
      const picked = hopPlan(list);
      const kept = new Set(picked.map((x) => x.s));
      const skipped = list.filter((s) => !kept.has(s));
      for (const x of picked) {
        const last = stops[stops.length - 1];
        if (last && last.talks && last.s === x.s) { last.end = x.end; last.talks.push(x); }
        else stops.push({ start: x.start, end: x.end, s: x.s, talks: [x], others: skipped, partial: kept.size > 1 });
      }
    }
    return { stops, clashes };
  }

  function legBetween(prev, stop) {
    const gap = Math.round((stop.start - prev.end) / 60000);
    const wait = gap >= 5 ? ` · ${gap} min break` : '';
    if (prev.s.room === stop.s.room) return { move: false, text: `Stay in ${roomShort(stop.s.room)}${wait}` };
    const floors = prev.s.floor === stop.s.floor
      ? 'same floor'
      : `change floor: ${floorShort(prev.s.floor) || '?'} → ${floorShort(stop.s.floor) || '?'}`;
    const hurry = gap < 5 ? ' · slip out between talks' : '';
    return { move: true, text: `Walk to ${roomShort(stop.s.room)} · ${floors}${wait}${hurry}` };
  }

  function stopHtml(stop) {
    const s = stop.s;
    const cls = (s.type || 'session').toLowerCase().replace(/[^a-z]+/g, '-');
    const talks = stop.talks
      ? `<details><summary>${stop.talks.length} ${stop.talks.length === 1 ? 'talk' : 'talks'} here</summary>
          <ul class="talks">${stop.talks.map((x) => `<li><span class="when">${time(x.start)}</span> ${esc(x.c.t)}</li>`).join('')}</ul>
          <p class="small">Talk times are estimated from the order within the session.</p></details>`
      : '';
    const others = stop.others.length
      ? `<p class="small">Clashes with: ${stop.others.map((o) => esc(o.name)).join('; ')}. I picked the better match.</p>`
      : '';
    const remove = [s, ...stop.others].map((o) =>
      `<button class="remove" data-remove="${o.gid}">Remove<span class="sr-only"> ${esc(o.name)}</span>${stop.others.length ? ` “${esc(o.name)}”` : ''}</button>`).join(' ');
    return `<li class="stop">
      <div class="door t-${cls}" aria-hidden="true"><span class="door-room${roomShort(s.room).length > 6 ? ' long' : ''}">${esc(roomShort(s.room))}</span><span class="door-floor">${esc(floorShort(s.floor))}</span></div>
      <div class="stop-body">
        <p class="time">${time(stop.start)}–${time(stop.end)}</p>
        <p class="where"><span class="sr-only">Room: </span>${esc(s.room)}${floorName(s.floor) ? `<span class="small"> · ${esc(floorName(s.floor))}</span>` : ''}</p>
        <p class="what">${tag(s.type)} ${esc(s.name)}</p>
        ${talks}${others}
        <div class="stop-actions">
          ${s.floor >= 0 && data.floors[s.floor].map ? `<button class="btn small-btn" data-map="${s.floor}" data-room="${esc(s.room)}">Show floor map</button>` : ''}
          ${remove}
        </div>
      </div>
    </li>`;
  }

  function renderPlan() {
    const liked = state.liked.map((id) => byId.get(id)).filter(Boolean);
    if (!liked.length) {
      main.innerHTML = chimoSays('<h2>Nothing saved yet.</h2><p>Tap “Interested” on a few sessions and I\'ll turn them into a route.</p>');
      return;
    }
    const { stops, clashes } = buildStops(liked);
    let html = chimoSays(`<h2>Your route</h2><p>${liked.length} saved. ${clashes
      ? `${clashes} time ${clashes === 1 ? 'slot has' : 'slots have'} a clash, so I planned where to be.`
      : 'No clashes so far. Enjoy sitting still.'}</p>`);

    const days = new Map();
    for (const st of stops) {
      const d = day(st.start);
      if (!days.has(d)) days.set(d, []);
      days.get(d).push(st);
    }
    for (const [d, list] of days) {
      const rooms = list.map((st) => roomShort(st.s.room)).filter((r, i, a) => i === 0 || r !== a[i - 1]);
      html += `<h3 class="day">${d}</h3>
        <p class="route-strip"><span class="sr-only">Rooms in order: </span>${rooms.map((r) => `<span class="room-chip">${esc(r)}</span>`).join('<span class="arrow" aria-hidden="true">→</span><span class="sr-only">, then </span>')}</p>
        <ol class="timeline">`;
      list.forEach((st, i) => {
        if (i > 0) {
          const leg = legBetween(list[i - 1], st);
          html += `<li class="leg${leg.move ? ' move' : ''}"><span aria-hidden="true">${leg.move ? '🚶' : '⏸'}</span> ${esc(leg.text)}</li>`;
        }
        html += stopHtml(st);
      });
      html += '</ol>';
    }
    main.innerHTML = html;
  }

  function showMap(floor, room) {
    const f = data.floors[floor];
    let dlg = document.querySelector('#map-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'map-dialog';
      document.body.appendChild(dlg);
    }
    if (!dlg.showModal) { window.open(f.map, '_blank', 'noopener'); return; }
    dlg.innerHTML = `<h2>${esc(f.name)}</h2>
      <p>Look for <strong>${esc(roomShort(room))}</strong> on the map.</p>
      <div class="map-scroll"><img src="${esc(f.map)}" alt="Floor map of ${esc(f.name)}. Rooms are labelled with their numbers; your room is ${esc(room)}."></div>
      <p class="small">Map from the ${esc(data.conference.name)} programme feed. Pinch or scroll to look around.</p>
      <form method="dialog"><button class="btn primary" style="width:100%">Close map</button></form>`;
    dlg.showModal();
    // The maps have wide white margins: start in the middle, where the rooms are.
    const box = dlg.querySelector('.map-scroll'), img = box.querySelector('img');
    const centre = () => { box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; box.scrollTop = (box.scrollHeight - box.clientHeight) / 2; };
    if (img.complete) centre(); else img.addEventListener('load', centre, { once: true });
  }

  // ---------- Missions: herd, sign, handshake ----------
  // No server: herd meetups come from the programme, and a handshake travels inside a link / QR code.

  const HERD_LOOK = [
    ['🦉', '#263f6e', '#fff'], ['🤖', '#f4b223', '#1b2a4a'], ['🌿', '#1f7a4d', '#fff'], ['🕶️', '#6b4fb3', '#fff'],
    ['🎒', '#f07a22', '#1b2a4a'], ['🔐', '#0f6f78', '#fff'], ['🧵', '#e37bb0', '#1b2a4a'], ['🤝', '#2167a7', '#fff'],
    ['🎲', '#f0605f', '#1b2a4a'], ['📊', '#263f6e', '#fff'], ['🌍', '#1f7a4d', '#fff'], ['🎨', '#e37bb0', '#1b2a4a'],
    ['🧶', '#6b4fb3', '#fff'], ['🦾', '#f4b223', '#1b2a4a'], ['🚗', '#f07a22', '#1b2a4a'], ['💼', '#0f6f78', '#fff'], ['⚖️', '#2167a7', '#fff'],
  ];
  // Open areas where a small group can stand and talk. Placeholders until the CHI 2027 venue is known.
  const MEET_POINTS = ['the Entrance Hall', 'the SIGCHI Lounge', 'the poster area', 'the exhibit area', 'the Patio (P1)', 'the Terrace (P1)'];

  function herd(i) {
    const look = HERD_LOOK[i % HERD_LOOK.length];
    return { i, name: `${TOPICS[i][0]} herd`, symbol: look[0], bg: look[1], fg: look[2], point: MEET_POINTS[i % MEET_POINTS.length] };
  }
  function myHerd() {
    let i = TOPICS.findIndex((t) => t[0] === state.herd);
    if (i < 0) i = TOPICS.findIndex((t) => t[0] === state.topics[0]);
    return herd(Math.max(0, i));
  }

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
      ['Pick your trail', 'Save 5 sessions you are curious about.', liked.length >= 5, `${Math.min(liked.length, 5)}/5`, 'Trailblazer', '#b3122b', '#f8dc86'],
      ['Wander off', 'Save one session CHImo surprised you with.', state.luckyLiked >= 1, '', 'Wanderer', '#6b4fb3', '#f8dc86'],
      ['Plan a full day', 'Have at least 3 stops on one day of your plan.', Object.values(perDay).some((n) => n >= 3), '', 'Day planner', '#263f6e', '#f8dc86'],
      ['Join the herd', 'Go to one herd meetup during a break.', state.went.length >= 1, '', 'Herd member', '#1f7a4d', '#f8dc86'],
      ['First handshake', 'Swap codes with one person you did not know.', state.met.length >= 1, '', 'First handshake', '#0f6f78', '#f8dc86'],
      ['Herd of three', 'Shake hands with three people.', state.met.length >= 3, `${Math.min(state.met.length, 3)}/3`, 'Herd of three', '#7a1f3d', '#f8dc86'],
    ];
  }

  function myCode() {
    if (!state.uid) { state.uid = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); save(); }
    const topics = state.topics.map((n) => TOPICS.findIndex((t) => t[0] === n)).filter((i) => i >= 0).map((i) => i.toString(36)).join('');
    const likes = state.liked.slice(-30).map((id) => id.toString(36)).join('.');
    return `v1~${state.uid}~${myHerd().i}~${topics}~${likes}`;
  }
  const myLink = () => `${location.origin}${location.pathname}#hi=${myCode()}`;

  function readHi() {
    const m = /[#&]hi=(v1~[a-z0-9]{4,10}~\d{1,2}~[0-9a-z]*~[0-9a-z.]*)$/.exec(location.hash);
    if (!m) return null;
    const [, uid, h, topics, likes] = m[1].split('~');
    return {
      uid, herd: Math.min(Number(h), TOPICS.length - 1),
      topics: [...topics].map((c) => parseInt(c, 36)).filter((i) => i >= 0 && i < TOPICS.length),
      likes: likes ? likes.split('.').map((x) => parseInt(x, 36)).filter((id) => byId.has(id)) : [],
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

  function copyLink(btn) {
    const link = myLink();
    const done = () => { btn.textContent = 'Link copied'; announce('Handshake link copied'); setTimeout(() => { btn.textContent = 'Copy my handshake link'; }, 2500); };
    const touch = navigator.maxTouchPoints > 0;
    if (touch && navigator.share) navigator.share({ title: 'CHImo handshake', url: link }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, () => prompt('Copy this link:', link));
    else prompt('Copy this link:', link);
  }

  function showSign() {
    const h = myHerd();
    let dlg = document.querySelector('#sign-dialog');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'sign-dialog'; document.body.appendChild(dlg); }
    dlg.style.background = h.bg; dlg.style.color = h.fg;
    dlg.innerHTML = `<div class="sign">
      <p class="sign-symbol" aria-hidden="true">${h.symbol}</p>
      <h2>${esc(h.name)}</h2>
      <div class="sign-face">${CHIMO}</div>
      <p class="sign-line">I'm with CHImo. Come say hi!</p>
      <form method="dialog"><button class="btn" style="width:100%">Put the sign down</button></form>
    </div>`;
    if (dlg.showModal) dlg.showModal();
  }

  // Ribbons, as worn under the name badge at CHI. Everyone starts with one.
  const STARTER = ['', 'You showed up. That is the hard part.', true, '', 'First-timer', '#fdeeb8', '#6b4d00'];
  const ribbon = (m) => `<li class="ribbon" style="background:${m[5]};color:${m[6]}">${esc(m[4])}<span class="sr-only">: ${esc(m[1])}</span></li>`;

  function badgeHtml(quiet) {
    const h = myHerd();
    const all = [STARTER, ...missionList()];
    const earned = all.filter((m) => m[2]), todo = all.filter((m) => !m[2]);
    return `<section class="card badge-card${quiet ? ' quiet' : ''}" id="badge-card" aria-labelledby="badge-h">
      <h3 id="badge-h">Your badge</h3>
      <p class="small">Every mission earns a ribbon, like the ones people wear under their badge at CHI. ${earned.length} of ${all.length} so far.</p>
      <div class="badge-face">${CHIMO}</div>
      <div class="conf-badge">
        <span class="clip" aria-hidden="true"></span><span class="clip r" aria-hidden="true"></span>
        <img class="badge-logo" src="assets/chi27-logo.png" alt="CHI 2027">
        <p class="badge-name">CHImo's herd-mate</p>
        <p class="badge-aff"><span aria-hidden="true">${h.symbol}</span> ${esc(h.name)}</p>
        <p class="badge-city">Pittsburgh, PA</p>
      </div>
      <ul class="ribbons" aria-label="Ribbons you have earned">${earned.map(ribbon).join('')}</ul>
      ${todo.length ? `<h4>Still to earn</h4>
      <ul class="ribbons-todo">${todo.map((m) => `<li><span class="ghost">${esc(m[4])}</span>
        <span><strong>${esc(m[0])}</strong>${m[3] ? `<span class="small"> ${m[3]}</span>` : ''}<br><span class="small">${esc(m[1])}</span></span></li>`).join('')}</ul>` : '<p><strong>Full set.</strong> You are officially not lost.</p>'}
    </section>`;
  }

  // Notice ribbons earned since last time, remember them, and say so once.
  function checkRibbons() {
    if (!data || !state.onboarded) return;
    const fresh = missionList().filter((m) => m[2] && !state.ribbons.includes(m[4]));
    $('#ribbon-count').textContent = `(${missionList().filter((m) => m[2]).length + 1})`;
    if (!fresh.length) return;
    for (const m of fresh) state.ribbons.push(m[4]);
    save();
    let toast = document.querySelector('#toast');
    if (!toast) { toast = document.createElement('button'); toast.id = 'toast'; toast.type = 'button'; toast.dataset.view = 'missions'; document.body.appendChild(toast); }
    const m = fresh[fresh.length - 1];
    toast.innerHTML = `<span class="toast-label">${fresh.length > 1 ? `${fresh.length} new ribbons` : 'New ribbon'}</span>
      <span class="ribbon" style="background:${m[5]};color:${m[6]}">${esc(m[4])}</span>`;
    toast.hidden = false;
    clearTimeout(checkRibbons.timer);
    checkRibbons.timer = setTimeout(() => { toast.hidden = true; }, 4500);
    announce(`${fresh.length > 1 ? 'New ribbons' : 'New ribbon'}: ${fresh.map((x) => x[4]).join(', ')}`);
  }

  // Update the badge in place, without redrawing the whole Missions page.
  function refreshBadge() {
    checkRibbons();
    const card = document.querySelector('#badge-card');
    if (card) card.outerHTML = badgeHtml(true);
    const count = document.querySelector('#mission-count');
    if (count) count.textContent = missionList().filter((m) => m[2]).length + 1;
  }

  function renderMissions() {
    const h = myHerd();
    const list = missionList();
    const done = list.filter((m) => m[2]).length;
    const mine = state.topics.filter((n) => TOPICS.some((t) => t[0] === n));
    const qr = qrSvg(myLink());

    const byDay = new Map();
    for (const m of meetups()) { const d = day(m.at); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(m); }
    let meet = '';
    let first = true;
    for (const [d, ms] of byDay) {
      meet += `<details class="meet-day"${first ? ' open' : ''}><summary>${d}</summary><ul class="meet-list">${ms.map((m) => `
        <li><p class="time">${time(m.at)}<span class="small"> · until ${time(m.until)}</span></p>
          <p>Meet at <strong>${esc(h.point)}</strong></p>
          <div class="stop-actions">
            <button class="chip" data-going="${m.key}" aria-pressed="${state.going.includes(m.key)}">I'll be there</button>
            <button class="chip" data-went="${m.key}" aria-pressed="${state.went.includes(m.key)}">I went</button>
          </div></li>`).join('')}</ul></details>`;
      first = false;
    }

    main.innerHTML = `
      ${chimoSays(`<h2>Missions</h2><p><span id="mission-count">${done + 1}</span> of ${list.length + 1} ribbons. Small steps. Nobody has to be brave alone.</p>`)}

      ${badgeHtml(false)}

      <section class="card herd-card" aria-labelledby="herd-h">
        <h3 id="herd-h">Your herd</h3>
        <div class="herd-badge" style="background:${h.bg};color:${h.fg}"><span class="herd-symbol" aria-hidden="true">${h.symbol}</span><span>${esc(h.name)}</span></div>
        <p>A herd is a handful of people into the same thing, meeting at the same spot every break. No sign-up. Just turn up.</p>
        ${mine.length > 1 ? `<p class="small">Switch herd:</p><ul class="topics">${mine.map((n) =>
          `<li><button class="chip" data-herd="${esc(n)}" aria-pressed="${TOPICS[h.i][0] === n}">${esc(n)}</button></li>`).join('')}</ul>` : ''}
        <button class="btn primary" data-act="sign" style="width:100%">Hold up my herd sign</button>
        <p class="hint">Fills the screen with your herd's colour and symbol so the others can spot you.</p>
      </section>

      <section class="card" aria-labelledby="meet-h">
        <h3 id="meet-h">Herd meetups</h3>
        <p class="small">Every break in the paper programme. Times from the ${esc(data.conference.name)} schedule.</p>
        ${meet || '<p>No breaks found in this programme.</p>'}
      </section>

      <section class="card" aria-labelledby="shake-h">
        <h3 id="shake-h">Handshake</h3>
        <p>Met someone? Let them scan your code. You both see what you have in common and get a question to start with.</p>
        ${qr ? `<div class="qr-box">${qr}</div>` : ''}
        <button class="btn" data-act="copy-link" style="width:100%">Copy my handshake link</button>
        <p class="small">Your code shares your topics, your herd and the sessions you saved. No name, no contact details, and nothing is sent to a server.</p>
        <p class="stamps" aria-label="${state.met.length} handshakes so far">${state.met.map((m) => `<span class="stamp-dot" style="background:${herd(m.herd).bg}" aria-hidden="true">${herd(m.herd).symbol}</span>`).join('') || '<span class="small">No handshakes yet.</span>'}</p>
      </section>`;
  }

  function renderHi() {
    const hi = pendingHi || readHi();
    pendingHi = null;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    if (!hi) return renderMissions();
    if (hi.uid === state.uid) {
      main.innerHTML = chimoSays('<h2>That\'s your own code.</h2><p>Show it to someone else. I believe in you.</p>')
        + '<button class="btn primary" data-view="missions" style="width:100%">Back to missions</button>';
      return;
    }
    const isNew = !state.met.some((m) => m.id === hi.uid);
    if (isNew) { state.met.push({ id: hi.uid, herd: hi.herd, at: Date.now() }); save(); }
    const them = herd(hi.herd);
    const sharedTopics = hi.topics.map((i) => TOPICS[i][0]).filter((n) => state.topics.includes(n));
    const sharedLikes = hi.likes.filter((id) => state.liked.includes(id)).map((id) => byId.get(id));
    const seen = new Set([...state.liked, ...state.disliked]);
    const tip = hi.likes.filter((id) => !seen.has(id)).map((id) => byId.get(id)).sort((a, b) => score(b.vec) - score(a.vec))[0];

    let ask;
    if (sharedLikes.length) ask = `You both saved “${esc(sharedLikes[0].name)}”. Ask: what made you pick it?`;
    else if (sharedTopics.length) ask = `You're both into ${esc(sharedTopics[0])}. Ask: which session are you most looking forward to?`;
    else ask = 'Your trails don\'t cross yet. Ask: what is the one session I shouldn\'t miss?';

    main.innerHTML = `
      ${chimoSays(`<h2>${isNew ? 'Handshake!' : 'You two again.'}</h2><p>${isNew ? `That's handshake number ${state.met.length}.` : 'Already in your stamps, but always nice.'}</p>`)}
      <section class="card">
        <div class="herd-badge" style="background:${them.bg};color:${them.fg}"><span class="herd-symbol" aria-hidden="true">${them.symbol}</span><span>They are in the ${esc(them.name)}</span></div>
        <h3>In common</h3>
        ${sharedTopics.length || sharedLikes.length ? `<ul class="items">
          ${sharedTopics.map((n) => `<li>Topic: ${esc(n)}</li>`).join('')}
          ${sharedLikes.slice(0, 4).map((g) => `<li>Both saved: ${esc(g.name)}</li>`).join('')}</ul>` : '<p>Nothing yet. That is the interesting kind of person to meet.</p>'}
        <p class="why"><strong>Start with this:</strong> ${ask}</p>
      </section>
      ${tip ? `<section class="card lucky"><h3>From their trail</h3>
        <p class="meta">${tag(tip.type)}${whenWhere(tip)}</p><p><strong>${esc(tip.name)}</strong></p>
        <button class="btn yes" data-act="take" data-id="${tip.id}" style="width:100%">♥ Add to my plan</button></section>` : ''}
      <div class="row"><button class="btn primary" data-view="missions">Now show them my code</button></div>`;
  }

  window.addEventListener('hashchange', () => {
    const hi = readHi();
    if (hi && data && state.onboarded) { pendingHi = hi; show('hi'); }
  });

  // ---------- Topic time machine ----------
  // data/trends.json (scripts/build_trends.py): per year, how many contributions mention each topic
  // and word. We always compare shares (count / total), because the conferences differ in size.

  function loadTrends() {
    if (!trendsLoading) {
      trendsLoading = fetch('data/trends.json')
        .then((res) => { if (!res.ok) throw new Error('Trend data not found. Run scripts/build_trends.py first.'); return res.json(); })
        .then((t) => { trends = t; return t; })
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
  const times = (r) => `${r >= 10 ? Math.round(r) : r.toFixed(1)}×`;

  function verdict(v) {
    const r = growth(v);
    if (r >= 1.25) return { cls: 'up', arrow: '↑', text: `Rising: ${times(r)} since ${since()}` };
    if (r <= 0.8) return { cls: 'down', arrow: '↓', text: `Fading: down to ${times(r)} its ${since()} share` };
    return { cls: 'flat', arrow: '→', text: `Steady since ${since()}` };
  }
  const verdictHtml = (v) => { const d = verdict(v); return `<p class="verdict ${d.cls}"><span aria-hidden="true">${d.arrow}</span> ${esc(d.text)}</p>`; };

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

  // Best unseen session for a word: the group whose vector weighs that word most.
  function sessionFor(term) {
    const k = vocabIndex.get(term);
    if (k === undefined) return null;
    const seen = new Set([...state.liked, ...state.disliked]);
    let best = null;
    for (const g of groups) if (!seen.has(g.id) && (g.vec[k] || 0) > (best ? best.vec[k] : 0)) best = g;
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
    return ` <span class="rising"><span aria-hidden="true">↑</span> rising at CHI<span class="sr-only">: “${esc(word)}” appears in a bigger share of CHI contributions than in ${esc(since())}</span></span>`;
  }

  function renderTrends() {
    if (!trends) {
      main.innerHTML = chimoSays('<h2>Topic time machine</h2><p>Hold on, I\'m dusting off four years of programmes…</p>');
      loadTrends().then(() => { if (view === 'trends') show('trends'); }, (err) => {
        if (view === 'trends') main.innerHTML = chimoSays(`<h2>I'm lost in time.</h2><p>${esc(err.message)}</p>`);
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
        <p class="small">${pct(shareOf(v, 0))} in ${trends.years[0]} → ${pct(shareOf(v, v.length - 1))} in ${trends.years[v.length - 1]}</p>
        ${verdictHtml(v)}
        ${trendTable(`Share of CHI contributions that mention “${w}”, by year`, v)}
      </li>`;
    }).join('');

    const rising = risingTerms(5).map(([t, v, r]) => `
      <li class="tm-rise">
        <p><strong>${esc(t)}</strong> <span class="small">${times(r)} since ${esc(since())} · ${pct(shareOf(v, 0))} → ${pct(shareOf(v, v.length - 1))}</span></p>
        <button class="btn small-btn" data-act="time-pick" data-term="${esc(t)}">Show me a session<span class="sr-only"> on ${esc(t)}</span></button>
      </li>`).join('');

    main.innerHTML = `
      ${chimoSays(`<h2>Topic time machine</h2><p>I didn't only get lost on the way to Barcelona. I got lost in time. Here's how your interests travelled through four CHIs: ${route}.</p>`)}
      <section aria-labelledby="tm-topics">
        <h3 id="tm-topics" class="day">Your topics</h3>
        <p class="small">Share of all CHI contributions that mention each topic.</p>
        ${topicCards || '<p>Pick some topics with “Start over” and I\'ll trace them.</p>'}
      </section>
      <section aria-labelledby="tm-words">
        <h3 id="tm-words" class="day">Your words</h3>
        ${wordRows ? `<p class="small">The words I've picked up from what you liked.</p><ul class="tm-words">${wordRows}</ul>`
          : '<p class="small">Rate a few sessions in Discover and I\'ll trace your words too.</p>'}
      </section>
      <section aria-labelledby="tm-rising">
        <h3 id="tm-rising" class="day">Rising at CHI</h3>
        <p class="small">Fastest-growing words since ${esc(since())}, counting only words mentioned at least ${trends.minMentions || 20} times.</p>
        <ul class="tm-rises">${rising}</ul>
      </section>
      <p class="small tm-note">Based on how many papers and other contributions mention these words in their title or abstract
        (${trends.years.map((y, i) => `${y}: ${trends.totals[i].toLocaleString('en-GB')}`).join(', ')}). A rough signal, not a census.
        Programmes from CHI ${trends.years[0]}–${trends.years[trends.years.length - 1]}. ${esc(trends.attribution)}</p>`;
  }

  function timePick(term) {
    const g = sessionFor(term);
    if (!g) { announce(`I couldn't find a session on ${term} that you haven't seen yet.`); return; }
    current = { id: g.id, lucky: false };
    said = `Straight from the future: here's one on <strong>${esc(term)}</strong>.`;
    show('feed');
  }

  // ---------- Actions ----------

  function rate(liked) {
    if (!current) return;
    const g = byId.get(current.id);
    (liked ? state.liked : state.disliked).push(g.id);
    if (liked && current.lucky) state.luckyLiked++;
    save();
    buildProfile();
    said = liked ? 'Noted. More like that coming up.' : 'Got it. You won\'t see that one again.';
    announce(`${liked ? 'Saved' : 'Hidden'}: ${g.name}`);
    current = null;
    show('feed');
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.view) return show(t.dataset.view);
    if (t.dataset.herd) { state.herd = t.dataset.herd; save(); return show('missions'); }
    if (t.dataset.going || t.dataset.went) {
      // One answer per meetup: "I'll be there" or "I went", never both. Tapping the active one clears it.
      const list = t.dataset.going ? state.going : state.went, other = t.dataset.going ? state.went : state.going;
      const key = t.dataset.going || t.dataset.went;
      const i = list.indexOf(key), j = other.indexOf(key);
      if (j >= 0) other.splice(j, 1);
      if (i >= 0) list.splice(i, 1); else list.push(key);
      save();
      const row = t.closest('li');
      row.querySelector('[data-going]').setAttribute('aria-pressed', state.going.includes(key));
      row.querySelector('[data-went]').setAttribute('aria-pressed', state.went.includes(key));
      refreshBadge();
      return;
    }
    if (t.dataset.topic) {
      const name = t.dataset.topic;
      state.topics = state.topics.includes(name) ? state.topics.filter((x) => x !== name) : [...state.topics, name];
      t.setAttribute('aria-pressed', state.topics.includes(name));
      main.querySelector('[data-act="topics-done"]').disabled = !state.topics.length;
      return save();
    }
    if (t.dataset.map) return showMap(Number(t.dataset.map), t.dataset.room);
    if (t.dataset.remove) {
      state.liked = state.liked.filter((id) => id !== Number(t.dataset.remove));
      save(); buildProfile();
      return show('plan');
    }
    if (t.id === 'reset') {
      // Two taps instead of a browser dialog (those are blocked in some embedded browsers).
      if (!t.dataset.armed) {
        t.dataset.armed = '1'; t.textContent = 'Tap again to forget everything';
        setTimeout(() => { delete t.dataset.armed; t.textContent = 'Start over'; }, 4000);
        return;
      }
      delete t.dataset.armed; t.textContent = 'Start over';
      state = blank(); save(); step = 0; current = null;
      return show('intro');
    }
    switch (t.dataset.act) {
      case 'next-story': if (step < STORY.length - 1) { step++; show('intro'); } else show('topics'); break;
      case 'skip-story': show('topics'); break;
      case 'topics-done': state.onboarded = true; save(); buildProfile(); current = null; show(pendingHi ? 'hi' : 'feed'); break;
      case 'sign': showSign(); break;
      case 'copy-link': copyLink(t); break;
      case 'time-pick': timePick(t.dataset.term); break;
      case 'take': if (!state.liked.includes(Number(t.dataset.id))) { state.liked.push(Number(t.dataset.id)); save(); buildProfile(); } t.disabled = true; t.textContent = 'Saved to your plan'; announce('Saved to your plan'); break;
      case 'like': rate(true); break;
      case 'dislike': rate(false); break;
      case 'lucky': { const pick = pickLucky(); if (pick) { current = pick; show('feed'); } break; }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (view !== 'feed' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') rate(true);
    if (e.key === 'ArrowLeft') rate(false);
  });

  // ---------- Start ----------

  document.querySelector('.brand-face').innerHTML = CHIMO.replace('role="img"', 'aria-hidden="true"').replace(/aria-label="[^"]*"/, '');
  load().then(() => {
    buildProfile();
    pendingHi = readHi();
    show(!state.onboarded ? 'intro' : pendingHi ? 'hi' : 'feed');
  }).catch((err) => {
    main.innerHTML = chimoSays(`<h2>I'm lost again.</h2><p>${esc(err.message)}</p>`);
  });
})();
