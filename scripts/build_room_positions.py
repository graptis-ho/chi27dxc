#!/usr/bin/env python3
"""Find each programme room on its floor map and save its position to data/room-positions.json.

The programme feed only says which floor a room is on. This script downloads each floor map,
reads the room labels with Tesseract OCR, matches them to the programme's room names (same floor
only) and stores each room's position as a percentage of the image width and height.

Positions are keyed by the map image's id (the file name in its URL), so new or re-uploaded maps
start empty instead of showing stale pins. Each map has two sections:
  "ocr"    - written by this script, replaced on every run
  "manual" - written by tools/mark-rooms.html, NEVER touched here; manual always wins in the app

Needs Tesseract (`brew install tesseract`) and Pillow (`pip install pillow`, in a virtualenv).

  python scripts/build_room_positions.py              # OCR and write data/room-positions.json
  python scripts/build_room_positions.py --dry-run    # report only
  python scripts/build_room_positions.py --save-maps  # also save self-hosted copies in data/maps/
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is missing. Create a virtualenv and run: pip install pillow (see README).")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROGRAMME = os.path.join(ROOT, "data", "programme.json")
OUT = os.path.join(ROOT, "data", "room-positions.json")
CACHE = os.path.join(ROOT, "data", "raw", "maps")  # gitignored download cache
MAPS_OUT = os.path.join(ROOT, "data", "maps")       # self-hosted copies served by the app
MIN_CONF = 30  # low on purpose: a reading only counts if it names a programme room on that same floor

# Same rule as roomKey() in app.js: drop the floor prefix ("P1 - ", "M2 - ").
ROOM_KEY_CASES = {
    "P1 - Room 114": "Room 114",
    "M2 - Room M211/212": "Room M211/212",
    "Area 1 + 2 + 3: theatre": "Area 1 + 2 + 3: theatre",
    "Auditorium": "Auditorium",
}


def room_key(name):
    return re.sub(r"^[A-Z]\d\s*-\s*", "", (name or "").strip())


def map_id(url):
    return url.rstrip("/").rsplit("/", 1)[-1].rsplit(".", 1)[0]


# ---------- What a programme room looks like on a map ----------

def wanted_tokens(room):
    """Label tokens that must all be found for a room, e.g. Room M211/212 -> {M211, M212}."""
    key = room_key(room)
    m = re.match(r"Room\s+([A-Z]?)(\d+)((?:/\d+)*)$", key, re.I)
    if m:
        prefix = m.group(1).upper()
        nums = [m.group(2)] + [n for n in m.group(3).split("/") if n]
        return {prefix + n for n in nums}
    m = re.match(r"Area\s+([\d\s+]+)", key, re.I)
    if m:
        return {"AREA" + n for n in re.findall(r"\d+", m.group(1))}
    return {re.sub(r"[^A-Z ]", "", key.upper()).strip()}


# ---------- Reading labels ----------

DIGIT_FIX = str.maketrans({"O": "0", "D": "0", "Q": "0", "I": "1", "L": "1", "|": "1", "S": "5", "B": "8", "Z": "2", "G": "6"})


def fix_number(s):
    return s.translate(DIGIT_FIX)


def label_tokens(text):
    """Tokens a label stands for: '118-119' -> {118, 119}, 'M211-212' -> {M211, M212}, 'AREA 1' -> {AREA1}."""
    t = text.upper().strip()
    t = re.sub(r"^[|!\[\]I]\s*(?=[\dOSBZ])", "", t)  # the white leader bar in front of a label
    m = re.match(r"AREA\s*([0-9OISZBL]{1,2})$", t)
    if m:
        return {"AREA" + fix_number(m.group(1))}
    m = re.match(r"(M?)(\d{3})\s+[|I1-]?(\d{3})$", t)  # "124 425": the hyphen of "124-125" read as a 4
    if m and int(m.group(3)) % 100 == (int(m.group(2)) + 1) % 100:
        return {m.group(1) + m.group(2), m.group(1) + str(int(m.group(2)) + 1)}
    m = re.match(r"(M?)([0-9OISZBLDQG]{2,3})(?:\s*[-–/]\s*M?([0-9OISZBLDQG]{2,3}))?$", t)
    if m and re.search(r"\d", m.group(2)):
        prefix, a, b = m.group(1), fix_number(m.group(2)), m.group(3)
        out = {prefix + a}
        if b:
            out.add(prefix + fix_number(b))
        return out
    words = re.sub(r"[^A-Z ]", "", t).strip()
    return {words} if len(words) >= 4 else set()


def variants(img):
    """Several versions of the map: labels are white on grey, navy or red tags, so 'white text only'
    thresholds at a few levels catch different tags. Each is (name, scale, image)."""
    gray = img.convert("L")
    out = []
    for scale in (3, 4):
        big = gray.resize((img.width * scale, img.height * scale), Image.LANCZOS)
        if scale == 3:
            out += [("gray", 3, big), ("inverted", 3, ImageOps.invert(big))]
        for th in ((195, 225, 245) if scale == 3 else (245,)):
            out.append((f"white>{th}@{scale}", scale, big.point(lambda p, th=th: 0 if p > th else 255)))
    return out


BAR = re.compile(r"^[|!\[\]I]+$")


def ocr_lines(img):
    """Run Tesseract on each variant and return text lines with boxes (original pixels) and confidence."""
    lines = []
    with tempfile.TemporaryDirectory() as tmp:
        for name, scale, v in variants(img):
            path = os.path.join(tmp, name + ".png")
            v.save(path)
            out = subprocess.run(
                ["tesseract", path, "stdout", "--psm", "11", "-c", "tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-/+| ", "tsv"],
                capture_output=True, text=True, check=True, timeout=120).stdout
            groups = {}
            for row in out.splitlines()[1:]:
                f = row.split("\t")
                if len(f) < 12 or not f[11].strip() or float(f[10]) < 0:
                    continue
                key = (f[2], f[3], f[4])  # block, paragraph, line
                x, y, w, h, conf = (int(f[6]), int(f[7]), int(f[8]), int(f[9]), float(f[10]))
                groups.setdefault(key, []).append((x, y, w, h, conf, f[11]))
            for words in groups.values():
                # The whole line ("124-125", "AREA 1", "BANQUET HALL") and each word on its own ("113" in "| 113").
                # Leader bars are left out of the confidence, since they are not part of the label.
                parts = [words] + ([[w] for w in words] if len(words) > 1 else [])
                for ws in parts:
                    real = [w for w in ws if not BAR.match(w[5])] or ws
                    x0 = min(w[0] for w in real); y0 = min(w[1] for w in real)
                    x1 = max(w[0] + w[2] for w in real); y1 = max(w[1] + w[3] for w in real)
                    lines.append({
                        "text": " ".join(w[5] for w in ws),
                        "conf": round(min(w[4] for w in real)),
                        "x": (x0 + x1) / 2 / scale, "y": (y0 + y1) / 2 / scale,
                        "variant": name,
                    })
    return lines


# ---------- Main ----------

def fetch(url, mid):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, mid + ".png")
    if not os.path.exists(path):
        if not url.startswith("https://"):  # map URLs come from the programme feed: only plain https downloads
            raise SystemExit(f"refusing to download a map that is not https: {url[:80]}")
        print(f"  downloading {url}")
        req = urllib.request.Request(url, headers={"User-Agent": "chimo-build/1"})
        part = path + ".part"  # a cut-off download never becomes the cached map that later runs reuse
        with urllib.request.urlopen(req, timeout=60) as r, open(part, "wb") as f:
            shutil.copyfileobj(r, f)
        os.replace(part, path)
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true",
                    help="report only: changes nothing in the repo (downloads still go to the gitignored data/raw/maps/)")
    ap.add_argument("--save-maps", action="store_true", help="save self-hosted WebP copies in data/maps/")
    ap.add_argument("--maps", help="folder with already-downloaded maps named <id>.png")
    ap.add_argument("--force", action="store_true", help="write even if a map with manual positions changed")
    args = ap.parse_args()

    for raw, key in ROOM_KEY_CASES.items():
        assert room_key(raw) == key, (raw, room_key(raw))
    if not shutil.which("tesseract"):
        sys.exit("Tesseract is missing. Install it with: brew install tesseract (see README).")

    with open(PROGRAMME, encoding="utf-8") as f:
        prog = json.load(f)
    rooms_on = {}
    for s in prog["sessions"]:
        if s.get("floor", -1) >= 0 and s.get("room"):
            rooms_on.setdefault(s["floor"], set()).add(s["room"])

    store = {"version": 1, "maps": {}}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            store = json.load(f)
    store.setdefault("maps", {})

    problems = 0
    summary = []
    for i, floor in enumerate(prog["floors"]):
        if not floor.get("map"):
            continue
        mid = map_id(floor["map"])
        if not re.fullmatch(r"[A-Za-z0-9-]{1,80}", mid):  # it becomes a file name: same rule as scripts/serve.js
            print(f"skipping floor {floor.get('name')!r}: unexpected map id {mid[:40]!r}")
            continue
        path = os.path.join(args.maps, mid + ".png") if args.maps else fetch(floor["map"], mid)
        with open(path, "rb") as f:
            sha1 = hashlib.sha1(f.read()).hexdigest()
        img = Image.open(path).convert("RGB")
        entry = store["maps"].get(mid, {})
        manual = entry.get("manual", {})
        if entry.get("sha1") and entry["sha1"] != sha1 and manual and not args.force:
            print(f"! {floor['name']}: the map image changed but has {len(manual)} manual positions. Check them, then rerun with --force.")
            problems += 1
            continue

        if args.save_maps and not args.dry_run:
            os.makedirs(MAPS_OUT, exist_ok=True)
            img.save(os.path.join(MAPS_OUT, mid + ".webp"), "WEBP", quality=82, method=6)

        lines = ocr_lines(img)
        # Every reading of every token: keep the most confident one per token.
        seen = {}
        for ln in lines:
            if ln["conf"] < MIN_CONF:
                continue
            toks = label_tokens(ln["text"])
            for t in toks:
                if t not in seen or ln["conf"] > seen[t]["conf"]:
                    seen[t] = dict(ln, shared=len(toks) > 1)

        ocr, missing, used = {}, [], set()
        for room in sorted(rooms_on.get(i, [])):
            want = wanted_tokens(room)
            hits = [seen[t] for t in want if t in seen]
            if len(hits) != len(want):
                partial = f" (read {', '.join(sorted(t for t in want if t in seen))} only)" if hits else ""
                missing.append(room_key(room) + partial)
                continue
            used.update(want)
            x = sum(h["x"] for h in hits) / len(hits)
            y = sum(h["y"] for h in hits) / len(hits)
            rec = {"x": round(100 * x / img.width, 1), "y": round(100 * y / img.height, 1),
                   "label": " + ".join(sorted({h["text"] for h in hits})), "conf": min(h["conf"] for h in hits)}
            if any(h["shared"] for h in hits) and len(want) == 1:
                rec["shared"] = True
            ocr[room_key(room)] = rec

        total = len(rooms_on.get(i, []))
        manual_wins = sorted(k for k in ocr if k in manual)
        keys = {room_key(r) for r in rooms_on.get(i, [])}
        placed = len(set(ocr) | (set(manual) & keys))
        extra = sorted({t for t in seen if t not in used and not re.match(r"^M?\d+$", t)})
        short = floor["name"].split(" - ")[-1]
        print(f"{short:<12} {len(ocr)}/{total} found by OCR, {placed}/{total} placed with manual"
              + (f" · missing: {'; '.join(missing)}" if missing else ""))
        if manual_wins:
            print(f"{'':<12} manual wins over OCR for: {', '.join(manual_wins)}")
        if extra:
            print(f"{'':<12} other labels: {', '.join(extra[:12])}")
        summary.append((short, total, len(ocr), placed, [m for m in missing if m.split(" (")[0] not in manual]))

        store["maps"][mid] = {"floor": floor["name"], "size": [img.width, img.height], "sha1": sha1,
                              "ocr": ocr, "manual": manual}

    still = [(f, m) for f, _, _, _, ms in summary for m in ms]
    print("\nStill without a position:", ", ".join(f"{m} ({f})" for f, m in still) if still else "none")
    if not args.dry_run:
        tmp = OUT + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(store, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write("\n")
        os.replace(tmp, OUT)
        print(f"Wrote {os.path.relpath(OUT, ROOT)}" + (f" and maps in {os.path.relpath(MAPS_OUT, ROOT)}/" if args.save_maps else ""))
    sys.exit(2 if problems else 0)


if __name__ == "__main__":
    main()
