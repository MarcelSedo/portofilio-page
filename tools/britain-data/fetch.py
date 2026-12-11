"""Fetch candidate British works from Wikidata in small, fast queries.

Run from the repo root (Codespace has internet):
    python3 tools/britain-data/fetch.py

Step 1: for each type of work, list items with enough Wikipedia editions (sitelinks).
Step 2: look those items up in batches (title, year, creator, countries) and keep British ones.
Writes tools/britain-data/wikidata-new.txt as  kind|qid|year|title|creator|sitelinks
skipping every QID already in wikidata-rows.txt. Progress is cached in .fetch-cache.json,
so if it stops halfway, just run it again. No packages needed.
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / ".fetch-cache.json"
ENDPOINT = "https://query.wikidata.org/sparql"
UA = "MissWrenGame/1.0 (portfolio game by Marcel Sedo; data fetch script)"

# UK, UK of GB & Ireland, Kingdom of GB, Kingdom of England, Kingdom of Scotland, England, Scotland, Wales
BRITISH = {"Q145", "Q174193", "Q161885", "Q179876", "Q230791", "Q21", "Q22", "Q25"}
MIN_SITELINKS = 15
BATCH = 120

# kind: (types, creator properties, date properties, rule)
# rule "creator" = creator is British, "origin" = the work's country of origin is British, "either" = one of them
KINDS = {
    "book": (["Q7725634", "Q8261", "Q47461344", "Q5185279", "Q49084", "Q1279564", "Q149537"],
             "wdt:P50", "wdt:P577|wdt:P571", "creator"),
    "film": (["Q11424", "Q24869", "Q29168811"], "wdt:P57", "wdt:P577", "origin"),
    "music": (["Q482994", "Q208569", "Q134556", "Q7366", "Q207628", "Q105543609"],
              "wdt:P175|wdt:P86", "wdt:P577|wdt:P571|wdt:P1191", "either"),
    # most plays are "literary work" whose *form* (P7937) is a play, hence form:…
    "stage": (["Q25379", "form:Q25379", "form:Q80930", "form:Q40831", "Q1344", "Q2743", "Q1428", "Q7024"],
              "wdt:P50|wdt:P86|wdt:P87", "wdt:P1191|wdt:P577|wdt:P571", "creator"),
    "art": (["Q3305213", "Q860861"], "wdt:P170", "wdt:P571|wdt:P577", "creator"),
}

def run(sparql, tries=4):
    data = urllib.parse.urlencode({"query": sparql}).encode()
    req = urllib.request.Request(ENDPOINT, data=data, headers={
        "User-Agent": UA, "Accept": "application/sparql-results+json",
        "Content-Type": "application/x-www-form-urlencoded"})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=70) as r:
                return json.load(r)["results"]["bindings"]
        except Exception as e:
            print("    retry after error:", e, flush=True)
            time.sleep(8 * (attempt + 1))
    return None

qid = lambda uri: uri.rsplit("/", 1)[1]
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {"lists": {}, "details": {}}
save = lambda: CACHE.write_text(json.dumps(cache))

# ---- step 1: candidate lists, one type at a time, fetched in pages ----
# Run with  --redo stage:Q25379 art:Q3305213  to fetch those lists again.
import sys
if "--redo" in sys.argv:
    for key in sys.argv[sys.argv.index("--redo") + 1:]:
        cache["lists"].pop(key, None)
        print("will fetch again:", key)
    save()

PAGE = 1500

def candidates(t, threshold):
    found, offset = {}, 0
    while True:
        prop, target = ("wdt:P7937", t[5:]) if t.startswith("form:") else ("wdt:P31", t)
        rows = run(f"SELECT ?item ?sl WHERE {{ ?item {prop} wd:{target} ; wikibase:sitelinks ?sl . FILTER(?sl >= {threshold}) }} "
                   f"ORDER BY ?item LIMIT {PAGE} OFFSET {offset}")
        if rows is None:
            return None
        found.update({qid(b["item"]["value"]): int(b["sl"]["value"]) for b in rows})
        if len(rows) < PAGE:
            return found
        offset += PAGE
        time.sleep(2)

for kind, (types, *_ ) in KINDS.items():
    for t in types:
        key = f"{kind}:{t}"
        if key in cache["lists"]:
            continue
        print(f"{kind} {t} (sitelinks >= {MIN_SITELINKS}) …", flush=True)
        found = candidates(t, MIN_SITELINKS)
        if found is None:
            print(f"    !! gave up on {key}; run the script again later", flush=True)
            continue
        cache["lists"][key] = found
        print(f"    {len(found)} items", flush=True)
        save()
        time.sleep(2)

# ---- step 2: details in batches ----
def details(kind, ids):
    _, creator_p, date_p, _ = KINDS[kind]
    values = " ".join("wd:" + i for i in ids)
    return run(f"""
SELECT ?item (SAMPLE(?t) AS ?title) (MIN(YEAR(?date)) AS ?year) (SAMPLE(?cn) AS ?creator)
       (GROUP_CONCAT(DISTINCT STRAFTER(STR(?o), "entity/")) AS ?origins)
       (GROUP_CONCAT(DISTINCT STRAFTER(STR(?cc), "entity/")) AS ?ccountries) WHERE {{
  VALUES ?item {{ {values} }}
  OPTIONAL {{ ?item rdfs:label ?t . FILTER(LANG(?t) = "en") }}
  OPTIONAL {{ ?item {date_p} ?date . }}
  OPTIONAL {{ ?item wdt:P495 ?o . }}
  OPTIONAL {{ ?item {creator_p} ?c .
             OPTIONAL {{ ?c rdfs:label ?cn . FILTER(LANG(?cn) = "en") }}
             OPTIONAL {{ ?c wdt:P27|wdt:P495 ?cc . }} }}
}} GROUP BY ?item""")

known = {l.split("|")[1] for l in (HERE / "wikidata-rows.txt").read_text(encoding="utf-8").splitlines() if l}
out, seen = [], set()
# stage first, so a play that is also listed as a literary work is kept as a play
for kind in ["stage", "art", "music", "film", "book"]:
    types, _, _, rule = KINDS[kind]
    sl = {}
    for t in types:
        sl.update(cache["lists"].get(f"{kind}:{t}", {}))
    todo = [i for i in sl if i not in known and i not in cache["details"]]
    print(f"{kind}: {len(sl)} candidates, {len(todo)} to look up", flush=True)
    for n in range(0, len(todo), BATCH):
        part = todo[n:n + BATCH]
        rows = details(kind, part)
        if rows is None:
            print("    !! batch skipped (run the script again later)", flush=True)
            continue
        for b in rows:
            v = lambda k: b.get(k, {}).get("value", "")
            cache["details"][qid(v("item"))] = [v("title"), v("year"), v("creator"), v("origins"), v("ccountries")]
        save()
        print(f"    {min(n + BATCH, len(todo))}/{len(todo)}", flush=True)
        time.sleep(1)

    new = 0
    for i, links in sorted(sl.items(), key=lambda x: -x[1]):
        if i in known or i in seen or i not in cache["details"]:
            continue
        title, year, creator, origins, ccs = cache["details"][i]
        if not title or not year or not creator:
            continue
        year = int(float(year))
        if not 1100 <= year <= 2026:
            continue
        by_origin = bool(BRITISH & set(origins.split()))
        by_creator = bool(BRITISH & set(ccs.split()))
        ok = {"creator": by_creator, "origin": by_origin, "either": by_origin or by_creator}[rule]
        if not ok:
            continue
        seen.add(i)
        clean = lambda s: s.replace("|", "/").strip()
        out.append(f"{kind}|{i}|{year}|{clean(title)}|{clean(creator)}|{links}")
        new += 1
    print(f"  -> {new} new British {kind} rows", flush=True)

(HERE / "wikidata-new.txt").write_text("\n".join(out) + "\n", encoding="utf-8")
print(f"wrote {len(out)} rows to tools/britain-data/wikidata-new.txt")
