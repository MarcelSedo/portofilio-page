// Random maps and patrons' letters, built fresh from the pool every time.

import { LETTERS, type Kind } from "./data";
import { POOL, type Era, type PoolMovement } from "./pool";
import { PATRONS, patronByName, type Patron } from "./patrons";
import { RANK_PAY, patronRankFor } from "./standing";

const shuffle = <T,>(items: T[]): T[] => {
  const x = [...items];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const ERA_ORDER: Era[] = ["renaissance", "c18", "romantic", "victorian", "early20", "postwar", "late20"];
const eraDistance = (x: Era, y: Era) => Math.abs(ERA_ORDER.indexOf(x) - ERA_ORDER.indexOf(y));

/** The kind most of a movement's works are. */
export function domainOf(mv: PoolMovement): Kind {
  const count: Partial<Record<Kind, number>> = {};
  for (const mk of mv.makers) for (const w of mk.works) count[w.kind] = (count[w.kind] ?? 0) + 1;
  return (Object.entries(count) as [Kind, number][]).sort((a, b) => b[1] - a[1])[0][0];
}

/** Movements like `mv`: the same kind of work first (so the kind gives nothing away), then nearest in time. */
function similar(exclude: Set<string>, like: PoolMovement[]): PoolMovement[] {
  const domains = new Set(like.map(domainOf));
  const eras = like.map((m) => m.era);
  const dist = (x: PoolMovement) => Math.min(...eras.map((e) => eraDistance(x.era, e)));
  return shuffle(POOL.filter((mv) => !exclude.has(mv.id))).sort((x, y) => Number(!domains.has(domainOf(x))) - Number(!domains.has(domainOf(y))) || dist(x) - dist(y));
}

/** Movements ordered by closeness in time to `era`, nearest first, a little shuffled. */
function neighbours(exclude: Set<string>, eras: Era[]): PoolMovement[] {
  return shuffle(POOL.filter((mv) => !exclude.has(mv.id))).sort(
    (x, y) => Math.min(...eras.map((e) => eraDistance(x.era, e))) - Math.min(...eras.map((e) => eraDistance(y.era, e)))
  );
}

/* =========================================================================== maps */

export interface GenWork {
  title: string;
  kind: Kind;
}
export interface GenMap {
  level: number;
  title: string;
  seconds: number;
  /** share of papers dealt already in their right place, so early maps are gentler */
  presorted: number;
  movements: { name: string; makers: { name: string; works: GenWork[] }[] }[];
  strays: GenWork[];
}

const LEVELS = [
  { N: 3, K: 2, W: 2, S: 2, seconds: 180, presorted: 0.5 },
  { N: 3, K: 2, W: 3, S: 3, seconds: 180, presorted: 0.25 },
  { N: 4, K: 2, W: 2, S: 4, seconds: 200, presorted: 0 },
  { N: 4, K: 2, W: 3, S: 4, seconds: 240, presorted: 0 },
];

const MAP_TITLES = ["The lower drawer", "A box from the attic", "The Bloomsbury bequest", "Papers from a house sale", "The flooded cellar", "A trunk from the docks", "The vicar's donation"];

/** level is 0-based; past the last level the size stays the same but the content keeps changing. */
export function generateMap(level: number): GenMap {
  const L = LEVELS[Math.min(level, LEVELS.length - 1)];
  // All movements on one map share a kind of work (all literature, say), so the label on a paper gives nothing away.
  const usable = POOL.filter((mv) => mv.makers.filter((mk) => mk.works.length >= L.W).length >= L.K);
  const groups = new Map<string, PoolMovement[]>();
  for (const mv of usable) groups.set(domainOf(mv), [...(groups.get(domainOf(mv)) ?? []), mv]);
  // A group needs one movement more than the map uses, so the strays can be of the same kind too.
  // In practice maps are literature or fine art: music and drama have too few movements in the pool.
  const big = [...groups.values()].filter((g) => g.length >= L.N + 1);
  const chosen = shuffle(big.length ? pick(big) : usable).slice(0, L.N);
  const movements = chosen.map((mv) => ({
    name: mv.name,
    makers: shuffle(mv.makers.filter((mk) => mk.works.length >= L.W))
      .slice(0, L.K)
      .map((mk) => ({ name: mk.name, works: shuffle(mk.works).slice(0, L.W) })),
  }));
  const used = new Set(chosen.map((mv) => mv.id));
  // Strays come from movements close in time, so they look as if they might belong.
  const strays: GenWork[] = [];
  // Strays are works of the same kind (a painting among paintings), from movements close in time.
  const all = movements.flatMap((m) => m.makers.flatMap((mk) => mk.works.map((w) => w.kind)));
  const kinds = new Set(all.filter((k) => all.filter((x) => x === k).length >= all.length / 4));
  for (const mv of similar(used, chosen)) {
    if (strays.length >= L.S) break;
    const same = mv.makers.flatMap((mk) => mk.works).filter((w) => kinds.has(w.kind));
    if (same.length) strays.push(pick(same));
  }
  // Not enough of the same kind left in the pool: any work from a nearby movement will do.
  for (const mv of similar(used, chosen)) {
    if (strays.length >= L.S) break;
    const w = pick(mv.makers.flatMap((mk) => mk.works));
    if (!strays.includes(w)) strays.push(w);
  }
  return { level: level + 1, title: pick(MAP_TITLES), seconds: L.seconds, presorted: L.presorted, movements, strays: shuffle(strays) };
}

/* =========================================================================== letters */

export interface LetterOption {
  title: string;
  creator: string;
  kind: Kind;
  /** could this item be part of a right answer? */
  fits: boolean;
  /** shown in the result for a wrong pick */
  why?: string;
}

export interface GenLetter {
  id: string;
  patron: string;
  address: string;
  /** 1 modest, 2 of standing, 3 grand */
  rank: number;
  /** paragraphs; *word* is shown in bold */
  body: string[];
  candidates: LetterOption[];
  theses: { text: string; right: boolean }[];
  /** checks a pick of three candidate indices */
  check: (picked: number[]) => { perfect: boolean; fitting: number; note: string };
  pieces: number;
  curio: string | null;
  /** written by hand for the game, not generated */
  hand: boolean;
}


const OPENERS = [
  "I write in some haste.",
  "Forgive the blotted page; the rain came in through the study window.",
  "You were so very helpful last time.",
  "My nephew assures me you are the best archivist in Bloomsbury.",
];
const CLOSERS = ["I await your parcel.", "Do send it by Friday.", "The carriage will call for it on Thursday.", "I am counting on you, dear Miss Wren."];

function optionsOf(mv: PoolMovement, fits: boolean, why?: string): LetterOption[] {
  return mv.makers.flatMap((mk) => mk.works.map((w) => ({ title: w.title, creator: mk.name, kind: w.kind, fits, why })));
}

function thesesFor(right: PoolMovement): { text: string; right: boolean }[] {
  const others = neighbours(new Set([right.id]), [right.era]).slice(0, 2);
  return shuffle([{ text: right.thesis, right: true }, ...others.map((o) => ({ text: o.thesis, right: false }))]);
}

/** Wrong answers that look right: the same kind of work as the brief, from nearby in time. */
function fillers(exclude: Set<string>, like: PoolMovement[], n: number): LetterOption[] {
  const out: LetterOption[] = [];
  const kinds = new Set(like.flatMap((mv) => mv.makers.flatMap((mk) => mk.works.map((w) => w.kind))));
  for (const mv of similar(exclude, like)) {
    if (out.length >= n) break;
    const opts = optionsOf(mv, false, `${mv.name}, not what was asked`);
    const same = opts.filter((o) => kinds.has(o.kind));
    out.push(pick(same.length ? same : opts));
  }
  return out;
}

const fromCard = (title: string, creator: string, kind: Kind, fits: boolean): LetterOption => ({ title, creator, kind, fits, why: fits ? undefined : "outside the brief" });

let counter = 0;

/**
 * Template: the patron names one work they love, or one maker, but not the movement.
 * The player has to know which circle it belongs to, then find three more works from it.
 */
function spiritOf(p: Patron): GenLetter | null {
  const mv = pick(POOL.filter((p) => p.makers.length >= 3));
  const byMaker = Math.random() < 0.4;
  const anchorMaker = pick(mv.makers);
  const anchorWork = pick(anchorMaker.works);
  // The named work (or every work by the named maker) is not among the candidates.
  const others = { ...mv, makers: byMaker ? mv.makers.filter((m) => m !== anchorMaker) : mv.makers.map((m) => (m === anchorMaker ? { ...m, works: m.works.filter((w) => w !== anchorWork) } : m)) };
  const ok = shuffle(optionsOf(others, true)).slice(0, 4).map((o) => ({ ...o, why: mv.name }));
  const rest = fillers(new Set([mv.id]), [mv], 9 - ok.length);
  const candidates = shuffle([...ok, ...rest]);
  const ask = byMaker
    ? `My guests talk of nothing but *${anchorMaker.name}*. I want *three works by others of the same circle*: friends, rivals, fellow travellers. Not ${anchorMaker.name} again, though: we have plenty.`
    : `Ever since I saw *${anchorWork.title}* I have thought of little else. Please send *three more works from the same circle*, by any of its members.`;
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [pick(OPENERS), ask, pick(CLOSERS)],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      const wrong = picked.find((i) => !candidates[i].fits);
      return {
        perfect: fitting === 3,
        fitting,
        note: wrong === undefined ? `All three belong with ${byMaker ? anchorMaker.name : anchorWork.title}: the ${mv.name}.` : `${candidates[wrong].title}: ${candidates[wrong].why}. The circle was the ${mv.name}.`,
      };
    },
    pieces: RANK_PAY[p.rank],
    curio: null,
    hand: false,
  };
}

/** Template: three works of one movement, each by a different maker. */
function differentHands(p: Patron): GenLetter | null {
  const mv = pick(POOL.filter((p) => p.makers.length >= 3));
  const makers = shuffle(mv.makers).slice(0, 3);
  const ok = makers.flatMap((mk) => shuffle(mk.works).slice(0, 2).map((w) => fromCard(w.title, mk.name, w.kind, true)));
  const rest = fillers(new Set([mv.id]), [mv], 9 - ok.length);
  const candidates = shuffle([...ok, ...rest]);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [
      pick(OPENERS),
      `My guests adore the *${mv.name}*. Please send *three works*, and *each by a different hand*, so that nobody in the room feels slighted.`,
      pick(CLOSERS),
    ],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const inMv = picked.filter((i) => candidates[i].fits);
      const distinct = new Set(inMv.map((i) => candidates[i].creator)).size;
      const perfect = inMv.length === 3 && distinct === 3;
      const wrong = picked.find((i) => !candidates[i].fits);
      const note =
        wrong !== undefined
          ? `${candidates[wrong].title}: ${candidates[wrong].why}.`
          : distinct < 3
          ? "Two of your works were by the same hand."
          : "Three hands, one circle. Exactly right.";
      return { perfect, fitting: perfect ? 3 : Math.min(inMv.length, distinct), note };
    },
    pieces: RANK_PAY[p.rank],
    curio: null,
    hand: false,
  };
}

/** Template: one work from each of three movements, far apart in time. */
function contrasts(p: Patron): GenLetter | null {
  const pool = shuffle(POOL);
  const chosen: PoolMovement[] = [];
  for (const mv of pool) {
    if (chosen.length === 3) break;
    if (chosen.every((c) => eraDistance(c.era, mv.era) >= 2)) chosen.push(mv);
  }
  if (chosen.length < 3) return null;
  const ok = chosen.flatMap((mv) => shuffle(optionsOf(mv, true)).slice(0, 2).map((o) => ({ ...o, why: mv.name })));
  const rest = fillers(new Set(chosen.map((c) => c.id)), chosen, 3);
  const candidates = shuffle([...ok, ...rest]);
  const names = chosen.map((c) => c.name);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [
      pick(OPENERS),
      `For my lecture on *how British taste has changed*, I need *one work from each*: the *${names[0]}*, the *${names[1]}* and the *${names[2]}*.`,
      pick(CLOSERS),
    ],
    candidates,
    theses: shuffle([
      { text: "Three movements, three answers to one old question: what is art for?", right: true },
      { text: chosen[0].thesis, right: false },
      { text: chosen[1].thesis, right: false },
    ]),
    check: (picked) => {
      const groups = new Set(picked.filter((i) => candidates[i].fits).map((i) => candidates[i].why));
      const fitting = groups.size;
      const wrong = picked.find((i) => !candidates[i].fits);
      const note =
        wrong !== undefined ? `${candidates[wrong].title}: ${candidates[wrong].why}.` : fitting < 3 ? "Two works came from the same movement." : "One from each, as asked.";
      return { perfect: fitting === 3 && wrong === undefined, fitting, note };
    },
    pieces: RANK_PAY[p.rank],
    curio: null,
    hand: false,
  };
}

/** The hand-written letters from data.ts, each answered for a curio. */
function special(id: string): GenLetter {
  const L = LETTERS.find((l) => l.id === id)!;
  const rank = patronByName(L.patron).rank;
  const candidates = shuffle(L.candidates.map((c) => fromCard(c.title, c.creator, c.kind, c.fits)));
  return {
    id: L.id,
    patron: L.patron,
    address: L.address,
    rank,
    body: L.body,
    candidates,
    theses: shuffle(L.theses),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      return { perfect: fitting === 3, fitting, note: fitting === 3 ? "Exactly what was asked." : L.hint };
    },
    pieces: RANK_PAY[rank] + 2,
    curio: L.curio,
    hand: true,
  };
}

/** Next letter. Only patrons of the Home's rank write: grand houses ignore an obscure Home. */
export function generateLetter(answeredSpecial: string[], standing: number): GenLetter {
  const rank = patronRankFor(standing);
  const writes = (name: string) => patronByName(name).rank <= rank;
  const open = LETTERS.filter((l) => !answeredSpecial.includes(l.id) && writes(l.patron));
  // Hand-written letters are the heart of the post: most evenings bring one, and old favourites return now and then.
  if (open.length && Math.random() < 0.6) return special(pick(open).id);
  const known = LETTERS.filter((l) => writes(l.patron));
  if (!open.length && known.length && Math.random() < 0.3) return { ...special(pick(known).id), curio: null };
  // the grander patrons who may write are a little more likely to
  const who = PATRONS.filter((p) => p.rank <= rank).flatMap((p) => Array(p.rank + 1).fill(p) as Patron[]);
  const makers = [spiritOf, spiritOf, differentHands, contrasts];
  for (let i = 0; i < 10; i++) {
    const l = pick(makers)(pick(who));
    if (l) return l;
  }
  return special(known[0]?.id ?? LETTERS[0].id);
}

/** Sanity checks for the pool, used by tests. */
export function poolProblems(): string[] {
  const out: string[] = [];
  const titles = new Map<string, string>();
  const makers = new Set<string>();
  for (const mv of POOL)
    for (const mk of mv.makers) {
      if (makers.has(mk.name)) out.push(`maker twice: ${mk.name}`);
      makers.add(mk.name);
      for (const w of mk.works) {
        if (titles.has(w.title)) out.push(`title twice: ${w.title}`);
        titles.set(w.title, mk.name);
      }
    }
  return out;
}
