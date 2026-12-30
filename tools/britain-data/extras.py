"""Add the hand-written rows of extras-3.txt and extras-4.txt to content/games/britain.ts (run after build.py and curate.py),
then the works by women in women.txt: added, raised in fame, with some lesser-known works taken out to make room;
then more-works.txt: further works by makers who had only one.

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
women = [l.split("|") for l in (HERE / "women.txt").read_text(encoding="utf-8").splitlines() if l and not l.startswith("#")]
rows = [line for name in ("extras-3.txt", "extras-4.txt") for line in (HERE / name).read_text(encoding="utf-8").splitlines()]
rows += ["|".join(w[1:]) for w in women if w[0] == "add"]
# more-works.txt keeps a maker's works on one line: kind|maker|fame|title, year[, genre]; title, year …
for line in (HERE / "more-works.txt").read_text(encoding="utf-8").splitlines():
    if line and not line.startswith("#"):
        kind, maker, fame, works = line.split("|")
        for work in works.split("; "):
            title, year, genre = re.fullmatch(r"(.+), (-?\d+)(?:, (\w+))?", work).groups()
            rows.append("|".join([kind, title, year, maker, fame, genre or ""]))
for line in rows:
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


def row(kind, title, maker):
    """The line of one work: its text up to the fame, the fame, and the rest."""
    return re.compile(r'^(\s*\["[^"]+", ' + re.escape(js(title)) + r', -?\d+, ' + re.escape(js(maker)) + r', "' + kind + r'", )(\d+)(.*)\n', re.M)


raised = lowered = dropped = 0
for w in women:
    if w[0] == "raise":
        _, kind, title, maker, fame = w
        hit = row(kind, title, maker).search(src)
        if hit and int(hit[2]) < int(fame):
            src = src[: hit.start(2)] + fame + src[hit.end(2) :]
            raised += 1
    elif w[0] == "lower":
        _, kind, title, maker, fame = w
        hit = row(kind, title, maker).search(src)
        if hit and int(hit[2]) > int(fame):
            src = src[: hit.start(2)] + fame + src[hit.end(2) :]
            lowered += 1
    elif w[0] == "drop":
        _, kind, title, maker = w
        src, n = row(kind, title, maker).subn("", src, count=1)
        dropped += n
# the first Harry Potter book was in the deck twice
src = re.sub(r'^\s*\["harry-potter-philosophers-stone-1997",.*\n', "", src, flags=re.M)
# years that were wrong
for title, wrong, right in [("The Island of Dr Moreau", 1895, 1896), ("A Child of Our Time", 1939, 1944)]:
    src = src.replace(f'{js(title)}, {wrong}, ', f'{js(title)}, {right}, ')
PATH.write_text(src, encoding="utf-8")
print(f"added {len(added)} rows, raised {raised}, lowered {lowered}, took out {dropped}")
