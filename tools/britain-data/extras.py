"""Add the hand-written rows of extras-3.txt to content/games/britain.ts (run after build.py and curate.py).

Rows whose kind and title are already in the deck are skipped, so it is safe to run twice.
"""
import json, re
from pathlib import Path

HERE = Path(__file__).parent
PATH = HERE.parent.parent / "content/games/britain.ts"
src = PATH.read_text(encoding="utf-8")
existing = {(k, t) for t, k in re.findall(r'^\s*\["[^"]+", "((?:[^"\\]|\\.)*)", -?\d+, "(?:[^"\\]|\\.)*", "(\w+)"', src, re.M)}
js = lambda s: json.dumps(s, ensure_ascii=False)
added = []
for line in (HERE / "extras-3.txt").read_text(encoding="utf-8").splitlines():
    if not line.strip() or line.startswith("#"):
        continue
    kind, title, year, creator, fame, *genre = line.split("|")
    if (kind, title) in existing:
        continue
    existing.add((kind, title))
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    extra = f", {js(genre[0])}" if genre and genre[0] else ""
    added.append(f'  [{js("x-" + kind + "-" + slug)}, {js(title)}, {int(year)}, {js(creator)}, {js(kind)}, {int(fame)}{extra}],')
if added:
    end = src.index("\n];\n\nexport const cards")
    src = src[:end] + "\n" + "\n".join(added) + src[end:]
    PATH.write_text(src, encoding="utf-8")
print(f"added {len(added)} rows")
