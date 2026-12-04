// Writes data/llm.json: for every session, a plain-language summary ("In plain words"), one question to ask the
// authors and one conversation opener; plus a short glossary of technical words in the programme's titles.
//
// Runs once, on a team member's computer, never in the app: the app only reads the static file it writes.
// Only public programme data (titles and abstracts) is sent to the model. Nothing about any user.
//
// Model: Claude Haiku 5.5 at low effort, one request per session, so the abstracts are sent once for all three texts.
// The whole programme costs a few cents. Stops and resumes: sessions already in data/llm.json are skipped.
//
// Setup (once):     npm install --save-dev @anthropic-ai/sdk zod
// Key:              $env:ANTHROPIC_API_KEY = "…"   (PowerShell; macOS/Linux: export ANTHROPIC_API_KEY="…")
//                   Never in a file. Some keys go in ANTHROPIC_AUTH_TOKEN.
// Preview, no API:  node scripts/build_llm.mjs --dry
// Try 5 sessions:   node scripts/build_llm.mjs --limit 5
// Everything:       node scripts/build_llm.mjs
// Only glossary:    node scripts/build_llm.mjs --terms-only
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'llm.json');
const MODEL = 'claude-haiku-5-5';
const PRICE = { input: 0.10, output: 0.50 }; // USD per million tokens (prompts under 100K tokens)
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const num = (n, d) => { const i = args.indexOf(n); return i >= 0 ? Number(args[i + 1]) : d; };
const DRY = flag('--dry'), LIMIT = num('--limit', Infinity), WORKERS = num('--workers', 3);

// ---------- the programme, grouped the same way the app groups it (one card per set of talks) ----------
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'programme.json'), 'utf8'));
const groups = new Map();
for (const s of data.sessions) {
  const key = (s.items || []).join(',');
  if (!groups.has(key)) groups.set(key, { id: s.id, name: s.name, type: s.type, items: s.items || [] });
}
const sessions = [...groups.values()].filter((g) => g.items.length);

// ---------- what we ask ----------
const SYSTEM = `You write short notes for people at their first CHI, the big conference on human-computer interaction.
Many readers are students or newcomers to the field; some read English as a second language.
Use only the session information you are given. Never invent results, numbers, names or claims.
Write plain, friendly English with no jargon; if a technical word is unavoidable, say what it means in a few words.
- plain: what the session is about and why it might matter to someone, in 2 short sentences, 40 words at most.
- ask: one open question an attendee could ask the authors after a talk, 20 words at most.
- ice: one easy opener for two people who both chose this session, 18 words at most.`;

const sessionPrompt = (g) => {
  const talks = g.items.slice(0, 8).map((id) => data.contents[id]).filter(Boolean)
    .map((c) => `- Title: ${c.t}\n  Abstract: ${c.a || '(none)'}`).join('\n');
  return `Session: ${g.name}\nType: ${g.type || 'Session'}\nTalks:\n${talks}`;
};

// Candidate glossary words: frequent words in titles that aren't everyday English. The model picks the hard ones.
// "mixed" and "augmented" are left out: a single meaning (mixed / augmented reality) is wrong for titles such as
// "mixed-methods", "mixed-ability" or "retrieval-augmented generation".
const STOP = new Set(('a an and are as at be by for from in into is it of on or our the their this to toward towards using via with '
  + 'what when where how why who we you your can not more than through across between about after over under its these those '
  + 'study studies understanding exploring designing design designs towards case new based use users user people human '
  + 'mixed augmented').split(' '));
function termCandidates() {
  const count = new Map();
  const titles = [...sessions.map((g) => g.name), ...Object.values(data.contents).map((c) => c.t || '')];
  for (const t of titles) for (const w of t.toLowerCase().match(/[a-z][a-z-]{3,}/g) || []) if (!STOP.has(w)) count.set(w, (count.get(w) || 0) + 1);
  return [...count].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 400).map(([w]) => w);
}
const TERMS_SYSTEM = `You write a short glossary for people at their first CHI, the big conference on human-computer interaction.
Write plain, friendly English. Never invent meanings: if a word has no clear meaning in this field, leave it out.`;
const TERMS_PROMPT = (words) => `Here are frequent words from the titles of a human-computer interaction conference programme.
Choose up to 120 that a first-time attendee who is not an HCI researcher might not know (field terms, acronyms, methods, technologies).
Skip everyday words. For each, give its meaning in this field in 15 words at most, in plain English.
Words: ${words.join(', ')}`;

// ---------- saved results (resume) ----------
const saved = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const out = { model: MODEL, note: 'Written by Claude Haiku from the programme\'s titles and abstracts. It may miss nuance.',
  made: saved.made || new Date().toISOString().slice(0, 10), sessions: saved.sessions || {}, terms: saved.terms || {} };
const write = () => { const tmp = `${OUT}.tmp`; fs.writeFileSync(tmp, JSON.stringify(out, null, 1) + '\n'); fs.renameSync(tmp, OUT); };
const todo = flag('--terms-only') ? [] : sessions.filter((g) => !out.sessions[g.id]).slice(0, LIMIT);
const termsTodo = !Object.keys(out.terms).length && (flag('--terms-only') || !Number.isFinite(LIMIT));

// ---------- dry run: what would be sent and roughly what it costs, without the API ----------
if (DRY) {
  const tok = (s) => Math.ceil(s.length / 3.5); // rough: ~3.5 characters a token for English
  const inTok = todo.reduce((a, g) => a + tok(SYSTEM) + tok(sessionPrompt(g)), 0) + (termsTodo ? tok(TERMS_PROMPT(termCandidates())) : 0);
  const outTok = todo.length * 110 + (termsTodo ? 3500 : 0);
  console.log(`Sessions to write: ${todo.length} of ${sessions.length} (already done: ${Object.keys(out.sessions).length})`);
  console.log(`Glossary: ${termsTodo ? `${termCandidates().length} candidate words, 1 request` : 'already done or skipped'}`);
  console.log(`Estimated tokens: ~${inTok.toLocaleString()} in, ~${outTok.toLocaleString()} out → about $${((inTok * PRICE.input + outTok * PRICE.output) / 1e6).toFixed(3)}`);
  if (todo[0]) console.log(`\n--- example request (session ${todo[0].id}) ---\n${sessionPrompt(todo[0])}`);
  process.exit(0);
}

// ---------- the real run ----------
const [{ default: Anthropic }, { zodOutputFormat }, { z }] = await Promise.all([
  import('@anthropic-ai/sdk'), import('@anthropic-ai/sdk/helpers/zod'), import('zod'),
]).catch(() => { console.error('Missing packages. Run once: npm install --save-dev @anthropic-ai/sdk zod'); process.exit(1); });

const client = new Anthropic(); // reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN) from the environment
const SessionNote = z.object({ plain: z.string(), ask: z.string(), ice: z.string() });
const Glossary = z.object({ terms: z.array(z.object({ term: z.string(), meaning: z.string() })) });
const used = { input: 0, output: 0 };
const words = (s) => s.trim().split(/\s+/).length;

async function ask(prompt, schema, maxTokens, system = SYSTEM) {
  const r = await client.messages.parse({
    model: MODEL,
    max_tokens: maxTokens, // room for the model's (low-effort) thinking plus the answer
    system,
    output_config: { effort: 'low', format: zodOutputFormat(schema) },
    messages: [{ role: 'user', content: prompt }],
  });
  used.input += r.usage.input_tokens; used.output += r.usage.output_tokens;
  if (r.stop_reason === 'refusal') throw new Error('declined by the model');
  if (r.stop_reason === 'max_tokens') throw new Error('answer cut off (max_tokens)');
  if (!r.parsed_output) throw new Error('no valid JSON in the answer');
  return r.parsed_output;
}

function fatal(e) {
  if (e instanceof Anthropic.AuthenticationError) {
    console.error('\nThe key was refused (401). If it is in ANTHROPIC_API_KEY, try ANTHROPIC_AUTH_TOKEN instead, or check it with whoever gave it.');
    process.exit(1);
  }
  if (e instanceof Anthropic.PermissionDeniedError || e instanceof Anthropic.NotFoundError) {
    console.error(`\nThis key can't use ${MODEL} (${e.status}). Ask whoever gave the key.`);
    process.exit(1);
  }
}

let done = 0, failed = 0;
async function worker(queue) {
  for (let g = queue.shift(); g; g = queue.shift()) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const n = await ask(sessionPrompt(g), SessionNote, 1200);
        if (words(n.plain) > 60 || words(n.ask) > 30 || words(n.ice) > 30) throw new Error('too long');
        out.sessions[g.id] = { plain: n.plain.trim(), ask: n.ask.trim(), ice: n.ice.trim() };
        if (++done % 10 === 0) { write(); console.log(`${done}/${todo.length} sessions…`); }
        break;
      } catch (e) {
        fatal(e);
        if (e instanceof Anthropic.RateLimitError) { await new Promise((r) => setTimeout(r, 20000)); attempt--; continue; }
        if (attempt === 2) { failed++; console.warn(`  skipped session ${g.id} "${g.name}": ${e.message}`); }
      }
    }
  }
}

console.log(`Writing notes for ${todo.length} sessions with ${MODEL}…`);
const queue = [...todo];
await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length || 1) }, () => worker(queue)));
write();

if (termsTodo) {
  console.log('Writing the glossary…');
  try {
    const known = new Set(termCandidates());
    const g = await ask(TERMS_PROMPT([...known]), Glossary, 12000, TERMS_SYSTEM);
    for (const { term, meaning } of g.terms) {
      const k = term.trim().toLowerCase();
      if (known.has(k) && words(meaning) <= 25) out.terms[k] = meaning.trim();
    }
    write();
  } catch (e) { fatal(e); console.warn(`  glossary skipped: ${e.message}`); }
}

const cost = (used.input * PRICE.input + used.output * PRICE.output) / 1e6;
console.log(`\nDone: ${done} sessions written, ${failed} skipped, ${Object.keys(out.terms).length} glossary words.`);
console.log(`Total in data/llm.json: ${Object.keys(out.sessions).length} of ${sessions.length} sessions.`);
console.log(`Tokens used: ${used.input.toLocaleString()} in, ${used.output.toLocaleString()} out → about $${cost.toFixed(3)}`);
if (failed) console.log('Run the same command again to retry the skipped ones.');
