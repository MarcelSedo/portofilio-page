"""Recount fame for every Wikidata card from its number of Wikipedia language editions (sitelinks).

Run from the repo root in the Codespace (it needs internet; no packages):
    python3 tools/britain-data/refame.py           # shows what would change
    python3 tools/britain-data/refame.py --write   # writes content/games/britain.ts

Why: the first batch ranked fame inside each kind, the second capped it at 65, and hand rows are estimates,
so a famous work (The Tale of Peter Rabbit, Winnie-the-Pooh) could sit beside an obscure one. Sitelinks
measure how widely a work is known outside Britain too, which is what the "front drawer" needs.

fame = the card's percentile among all Wikidata cards of the same kind (1-100) by sitelinks.
Hand rows ("x-…" ids) keep their fame. Progress is cached in .refame-cache.json.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
PATH = HERE.parent.parent / "content/games/britain.ts"
CACHE = HERE / ".refame-cache.json"
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "MissWrenGame/1.0 (portfolio game by Marcel Sedo; fame recount)"

src = PATH.read_text(encoding="utf-8")
ROW = re.compile(r'^(\s*\["(Q\d+)", "(?:[^"\\]|\\.)*", -?\d+, "(?:[^"\\]|\\.)*", "(\w+)", )(\d+)', re.M)
rows = [(m.group(2), m.group(3), int(m.group(4))) for m in ROW.finditer(src)]
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}

def run(sparql):
    data = urllib.parse.urlencode({"query": sparql}).encode()
    req = urllib.request.Request(ENDPOINT, data=data, headers={"User-Agent": UA, "Accept": "application/sparql-results+json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)["results"]["bindings"]
        except Exception as e:
            print("  retry:", e, flush=True)
            time.sleep(6 * (attempt + 1))
    return None

todo = [q for q, _, _ in rows if q not in cache]
print(f"{len(rows)} Wikidata cards, {len(todo)} to look up")
for n in range(0, len(todo), 200):
    part = todo[n:n + 200]
    got = run("SELECT ?item ?sl WHERE { VALUES ?item { %s } ?item wikibase:sitelinks ?sl . }" % " ".join("wd:" + q for q in part))
    if got is None:
        print("  gave up on a batch; run again later")
        continue
    for b in got:
        cache[b["item"]["value"].rsplit("/", 1)[1]] = int(b["sl"]["value"])
    CACHE.write_text(json.dumps(cache))
    print(f"  {min(n + 200, len(todo))}/{len(todo)}", flush=True)
    time.sleep(1)

by_kind = {}
for q, kind, _ in rows:
    if q in cache:
        by_kind.setdefault(kind, []).append(cache[q])
for v in by_kind.values():
    v.sort()

def percentile(kind, sl):
    v = by_kind[kind]
    below = sum(1 for x in v if x < sl)
    return max(1, min(100, round(100 * (below + 1) / len(v))))

new = {q: percentile(kind, cache[q]) for q, kind, _ in rows if q in cache}
changes = [(q, old, new[q]) for q, _, old in rows if q in new and abs(new[q] - old) >= 15]
print(f"{len(changes)} cards move by 15 or more")
for q, old, nw in changes[:40]:
    title = re.search(r'\["%s", "((?:[^"\\]|\\.)*)"' % q, src).group(1)
    print(f"  {title[:50]:50} {old:3} -> {nw:3}")

if "--write" in sys.argv:
    out = ROW.sub(lambda m: m.group(1) + str(new.get(m.group(2), int(m.group(4)))), src)
    PATH.write_text(out, encoding="utf-8")
    print("wrote", PATH)
