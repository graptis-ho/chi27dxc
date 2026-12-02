"""Build the "Topic time machine" file the app loads on the Trends tab.

Reads the CHI 2023–2026 programme feeds (see https://chidigitalexperience.org/programme-data/)
and writes data/trends.json: for each year, how many contributions mention each topic
(data/topics.json) and each programme word (data/programme.json's vocab).

A contribution "mentions" a term if the term is among the tokens of its title + abstract,
using the same tokenizer as build_data.py. Shares (count / total) are what the app shows,
because the conferences differ a lot in size.

Usage:
    python3 scripts/build_trends.py [path-or-url-to-latest.json ...]
"""
import json
import re
import sys
from pathlib import Path

from build_data import STOP, load, norm, tokens, write_atomic

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "trends.json"
PROGRAMME = ROOT / "data" / "programme.json"
TOPICS = ROOT / "data" / "topics.json"

DEFAULT_SRCS = [f"https://chidigitalexperience.org/data/chi{y}/latest.json" for y in (2023, 2024, 2025, 2026)]

MIN_TERM_MENTIONS = 15     # summed over all years; raised automatically if the file gets too big
MAX_BYTES = 300_000
MIN_RANK_MENTIONS = 20     # for the rising/falling summary (the app uses the same rule)
SMOOTH = 5                 # pseudo-count added to every count before taking a ratio, so a word with
                           # 0-2 mentions in 2023 can't look "40x rising"; the app reads it from trends.json

# Words that rise or fall because of how CHI abstracts are *written*, not what they are about.
# Picked by hand from this script's own rising/falling lists; they are left out of trends.json.
STYLE = set("""
alongside able afford called closer constrain constrained context-dependent done foregrounding fragmented
grounded interpretive last layered mostly persistent recurring reframe reframing relational remain reshape
reshaping scalable shape shaped shaping special stronger structured subject sustained sustaining underexplored
underscore underscoring variety
""".split())

# norm() only strips plurals from words longer than 4 letters, so "llms" stays apart from "llm".
ALIASES = {"llms": "llm"}

VENUE = re.compile(r"\b(centre|center|convention|congress|hall|venue|hotel|university|campus)\b", re.I)


def city(location):
    """'Hamburg, Germany' -> 'Hamburg'; 'Barcelona International Convention Centre, Barcelona' -> 'Barcelona'."""
    parts = [p.strip() for p in (location or "").split(",") if p.strip()]
    if not parts:
        return ""
    for p in parts:
        if not VENUE.search(p):
            return p
    return parts[-1]


def year_counts(d, seeds, terms):
    types = {t["id"]: t.get("name", "") for t in d.get("contentTypes", [])}
    total = 0
    topic_n = {name: 0 for name in seeds}
    term_n = dict.fromkeys(terms, 0)
    for c in d["contents"]:
        if c.get("isBreak") or types.get(c.get("typeId")) == "Break":
            continue
        if not (c.get("abstract") or "").strip():
            continue
        total += 1
        toks = {ALIASES.get(t, t) for t in tokens(f"{c.get('title') or ''} {c.get('abstract') or ''}")}
        for name, words in seeds.items():
            if toks & words:
                topic_n[name] += 1
        for t in toks & term_n.keys():
            term_n[t] += 1
    return total, topic_n, term_n


def ratio(counts, totals, a=0, b=-1):
    return ((counts[b] + SMOOTH) / totals[b]) / ((counts[a] + SMOOTH) / totals[a])


def main():
    srcs = sys.argv[1:] or DEFAULT_SRCS
    programme = json.loads(PROGRAMME.read_text(encoding="utf-8"))
    vocab = set(programme["vocab"]) - STYLE - ALIASES.keys()
    topics = json.loads(TOPICS.read_text(encoding="utf-8"))
    seeds = {name: {norm(w) for w in words.split()} for name, words in topics}
    for name, words in seeds.items():
        for w in sorted(words):
            if w in STOP or w not in vocab:
                print(f"warning: seed word '{w}' ({name}) is {'a stop word' if w in STOP else 'not in the programme vocab'}")

    rows = []
    for src in srcs:
        d = load(src)
        conf = d["conference"]
        total, topic_n, term_n = year_counts(d, seeds, vocab)
        rows.append((int(conf["year"]), city(conf.get("location", "")), total, topic_n, term_n))
        print(f"read {conf.get('shortName', 'CHI')} {conf['year']}: {conf.get('location', '')!r} -> {rows[-1][1]}")
    rows.sort(key=lambda r: r[0])

    years = [r[0] for r in rows]
    totals = [r[2] for r in rows]
    if not all(totals):  # every share divides by this; a feed without abstracts would give Infinity in the app
        raise SystemExit(f"a year has no contributions with an abstract: {dict(zip(years, totals))}")
    topic_series = {name: [r[3][name] for r in rows] for name, _ in topics}
    all_terms = {t: [r[4][t] for r in rows] for t in sorted(vocab)}

    threshold = MIN_TERM_MENTIONS
    while True:
        terms = {t: v for t, v in all_terms.items() if sum(v) >= threshold}
        out = {
            "years": years,
            "cities": [r[1] for r in rows],
            "totals": totals,
            "attribution": programme.get("attribution", "Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0."),
            "smooth": SMOOTH,
            "minMentions": MIN_RANK_MENTIONS,
            "topics": topic_series,
            "terms": terms,
        }
        text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
        if len(text.encode("utf-8")) <= MAX_BYTES:
            break
        if not terms:  # the topics alone are already too big: raising the threshold can't help
            raise SystemExit(f"trends.json would be over {MAX_BYTES} bytes even without any words")
        threshold += 5
    write_atomic(OUT, text)

    # ---- sanity summary ----
    print(f"\ntotals: {dict(zip(years, totals))}")
    print("\ntopic share per year:")
    w = max(len(n) for n in topic_series)
    print(f"  {'':{w}}  " + "  ".join(f"{y:>6}" for y in years) + "   ratio")
    for name, v in topic_series.items():
        shares = "  ".join(f"{100 * c / t:5.1f}%" for c, t in zip(v, totals))
        print(f"  {name:{w}}  {shares}   {ratio(v, totals):.2f}x")
    ranked = sorted(((ratio(v, totals), t, v) for t, v in terms.items() if sum(v) >= MIN_RANK_MENTIONS), reverse=True)
    fmt = lambda r: f"  {r[1]:<20} {r[0]:5.2f}x  counts {r[2]}"
    print(f"\ntop 10 rising terms ({years[-1]} vs {years[0]} share, min {MIN_RANK_MENTIONS} mentions):")
    print("\n".join(fmt(r) for r in ranked[:10]))
    print("top 10 falling terms:")
    print("\n".join(fmt(r) for r in ranked[::-1][:10]))
    print(f"\nterms kept: {len(terms)} (threshold {threshold} mentions)  wrote {OUT} ({OUT.stat().st_size / 1e3:.0f} KB)")


if __name__ == "__main__":
    main()
