"""Build the compact programme file the app loads.

Reads a CHI programme feed (see https://chidigitalexperience.org/programme-data/)
and writes data/programme.json: sessions, their contributions, and a small
TF-IDF vector per contribution so recommendations can run entirely in the browser.

Usage:
    python scripts/build_data.py [path-or-url-to-latest.json]
"""
import json
import math
import re
import sys
import urllib.request
from collections import Counter
from pathlib import Path

DEFAULT_SRC = "https://chidigitalexperience.org/data/chi2026/latest.json"
OUT = Path(__file__).resolve().parent.parent / "data" / "programme.json"

MAX_SESSION_ITEMS = 15   # larger sessions (poster halls, video loops) are skipped for now
TERMS_PER_DOC = 30
ABSTRACT_CHARS = 420

STOP = set("""
a about above after again against all also am an and any are as at be because been before being below
between both but by can could did do does doing down during each few for from further had has have having
he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only
or other our out over own same she should so some such than that the their them then there these they this
those through to too under until up very was we were what when where which while who whom why will with
would you your may might must shall via per et al among across within without toward towards upon whether
paper study studies research work present presents presented propose proposed proposes approach results
result findings finding show shows showed using use used uses based new novel one two three four five
first second however while thus therefore well often many much can also our us their participants
participant user users system systems design designs designed designing human computer interaction hci
chi provide provides provided explore explores explored investigate investigated investigates conducted
conduct understand understanding insights implications discuss future how what towards toward
""".split())


def norm(tok):
    """Shared with app.js (normTerm): lowercase, crude plural stripping."""
    if len(tok) > 4 and tok.endswith("ies"):
        return tok[:-3] + "y"
    if len(tok) > 4 and tok.endswith("s") and not tok.endswith(("ss", "us", "is")):
        tok = tok[:-1]
    return tok


def tokens(text):
    out = []
    for t in re.findall(r"[a-z][a-z\-]{2,}", (text or "").lower()):
        t = t.strip("-")
        if len(t) < 3 or t in STOP:
            continue
        t = norm(t)
        if t not in STOP:
            out.append(t)
    return out


def load(src):
    if re.match(r"https?://", src):
        with urllib.request.urlopen(src, timeout=60) as r:
            return json.load(r)
    return json.loads(Path(src).read_text(encoding="utf-8"))


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SRC
    d = load(src)

    slots = {s["id"]: s for s in d.get("timeSlots", [])}
    rooms = {r["id"]: r for r in d.get("rooms", [])}
    types = {t["id"]: t for t in d.get("contentTypes", [])}
    people = {p["id"]: p for p in d.get("people", [])}
    contents = {c["id"]: c for c in d["contents"]}

    # Floors come with a map image; rooms carry no coordinates, only floor membership.
    floors, floor_of = [], {}
    for f in sorted(d.get("floors", []), key=lambda f: f.get("name", "")):
        if not f.get("roomIds"):
            continue
        for rid in f["roomIds"]:
            floor_of[rid] = len(floors)
        floors.append({"name": re.sub(r"^\d+\.\s*", "", f.get("name", "")), "map": f.get("mapImageUrl", "")})

    sessions = []
    used = {}
    for s in d["sessions"]:
        slot = slots.get(s.get("timeSlotId"))
        ids = [i for i in s.get("contentIds", []) if i in contents and not contents[i].get("isBreak")]
        if not slot or not ids or len(ids) > MAX_SESSION_ITEMS:
            continue
        ids = [i for i in ids if (contents[i].get("abstract") or "").strip()]
        if not ids:
            continue
        sessions.append({
            "id": s["id"],
            "name": s["name"].strip(),
            "room": (rooms.get(s.get("roomId")) or {}).get("name", ""),
            "type": (types.get(s.get("typeId")) or {}).get("name", ""),
            "floor": floor_of.get(s.get("roomId"), -1),
            "start": slot["startDate"],
            "end": slot["endDate"],
            "items": ids,
        })
        for i in ids:
            used[i] = contents[i]

    # TF-IDF over title (x3) + abstract
    docs = {i: Counter(tokens(c["title"]) * 3 + tokens(c.get("abstract"))) for i, c in used.items()}
    df = Counter()
    for tf in docs.values():
        df.update(tf.keys())
    n = len(docs)
    keep = {t for t, k in df.items() if 3 <= k <= 0.25 * n}

    vecs = {}
    for i, tf in docs.items():
        w = {t: (1 + math.log(f)) * math.log(n / df[t]) for t, f in tf.items() if t in keep}
        top = sorted(w.items(), key=lambda kv: -kv[1])[:TERMS_PER_DOC]
        length = math.sqrt(sum(v * v for _, v in top)) or 1
        vecs[i] = [(t, v / length) for t, v in top]

    vocab = sorted({t for v in vecs.values() for t, _ in v})
    index = {t: k for k, t in enumerate(vocab)}

    def authors(c):
        names = []
        for a in c.get("authors") or []:
            p = people.get(a.get("personId")) if isinstance(a, dict) else None
            if p:
                names.append(f"{p.get('firstName') or ''} {p.get('lastName') or ''}".strip())
        return ", ".join(names[:3]) + (" et al." if len(names) > 3 else "")

    def trim(text):
        text = " ".join((text or "").split())
        if len(text) <= ABSTRACT_CHARS:
            return text
        return text[:ABSTRACT_CHARS].rsplit(" ", 1)[0] + "…"

    out_contents = {}
    for i, c in used.items():
        flat = []
        for t, v in vecs[i]:
            flat += [index[t], round(v * 1000)]
        out_contents[i] = {
            "t": c["title"].strip(),
            "a": trim(c.get("abstract")),
            "au": authors(c),
            "doi": ((c.get("addons") or {}).get("doi") or {}).get("url", ""),
            "v": flat,
        }

    conf = d["conference"]
    out = {
        "conference": {
            "name": f"{conf.get('shortName', 'CHI')} {conf.get('year', '')}".strip(),
            "location": conf.get("location", ""),
            "timeZone": conf.get("timeZoneName", "UTC"),
        },
        "attribution": "Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0.",
        "floors": floors,
        "vocab": vocab,
        "sessions": sorted(sessions, key=lambda s: (s["start"], s["name"])),
        "contents": out_contents,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"sessions: {len(sessions)}  contributions: {len(out_contents)}  vocab: {len(vocab)}")
    print(f"types: {Counter(s['type'] for s in sessions).most_common()}")
    print(f"wrote {OUT} ({OUT.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
