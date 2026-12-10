// Random maps and patrons' letters, built fresh from the pool every time.

import { KIND_INFO, LETTERS, type Kind } from "./data";
import { PATRONS, POOL, type Era, type PoolMovement } from "./pool";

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
  const chosen = shuffle(POOL.filter((mv) => mv.makers.filter((mk) => mk.works.length >= L.W).length >= L.K)).slice(0, L.N);
  const movements = chosen.map((mv) => ({
    name: mv.name,
    makers: shuffle(mv.makers.filter((mk) => mk.works.length >= L.W))
      .slice(0, L.K)
      .map((mk) => ({ name: mk.name, works: shuffle(mk.works).slice(0, L.W) })),
  }));
  const used = new Set(chosen.map((mv) => mv.id));
  // Strays come from movements close in time, so they look as if they might belong.
  const strays: GenWork[] = [];
  for (const mv of neighbours(used, chosen.map((c) => c.era))) {
    if (strays.length >= L.S) break;
    const w = pick(pick(mv.makers).works);
    strays.push(w);
  }
  // Sometimes a stray is a leftover work by a maker who IS on the map: the hardest trap.
  if (Math.random() < 0.5) {
    const mv = movements[Math.floor(Math.random() * movements.length)];
    const pool = POOL.find((p) => p.name === mv.name)!;
    const mk = pick(mv.makers);
    const spare = pool.makers.find((x) => x.name === mk.name)!.works.filter((w) => !mk.works.some((y) => y.title === w.title));
    if (spare.length) strays[strays.length - 1] = pick(spare);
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

const KIND_BAN: Partial<Record<Kind, string>> = {
  art: "nothing painted or carved",
  book: "no books or poems at all",
  stage: "nothing written for the stage",
  music: "nothing musical",
};

const REASONS = [
  "The family has had a long quarrel with that name.",
  "We had quite enough of that name last season.",
  "The vicar will not hear of it.",
  "My late husband could never abide that name.",
];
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

function fillers(exclude: Set<string>, eras: Era[], n: number): LetterOption[] {
  const out: LetterOption[] = [];
  for (const mv of neighbours(exclude, eras)) {
    if (out.length >= n) break;
    const o = pick(optionsOf(mv, false, `${mv.name}, not what was asked`));
    out.push(o);
  }
  return out;
}

const fromCard = (title: string, creator: string, kind: Kind, fits: boolean): LetterOption => ({ title, creator, kind, fits, why: fits ? undefined : "outside the brief" });

let counter = 0;

/** Template: works of one movement, but nothing by one named maker. */
function notByMaker(): GenLetter | null {
  const mv = pick(POOL.filter((p) => p.makers.length >= 3));
  const banned = pick(mv.makers);
  const ok = shuffle(optionsOf({ ...mv, makers: mv.makers.filter((x) => x !== banned) }, true)).slice(0, 4);
  const traps = shuffle(banned.works.map((w) => fromCard(w.title, banned.name, w.kind, false))).slice(0, 2);
  traps.forEach((t) => (t.why = `by ${banned.name}, whom the patron refused`));
  const rest = fillers(new Set([mv.id]), [mv.era], 9 - ok.length - traps.length);
  const candidates = shuffle([...ok, ...traps, ...rest]);
  const p = pick(PATRONS);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    body: [
      pick(OPENERS),
      `I am giving an evening devoted to the *${mv.name}* and require *three works* from that circle.`,
      `But *nothing by ${banned.name}*, if you please. ${pick(REASONS)}`,
      pick(CLOSERS),
    ],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      const wrong = picked.find((i) => !candidates[i].fits);
      return { perfect: fitting === 3, fitting, note: wrong === undefined ? "Every work came from the right circle." : `${candidates[wrong].title}: ${candidates[wrong].why}.` };
    },
    pieces: 6,
    curio: null,
    hand: false,
  };
}

/** Template: three works of one movement, each by a different maker. */
function differentHands(): GenLetter | null {
  const mv = pick(POOL.filter((p) => p.makers.length >= 3));
  const makers = shuffle(mv.makers).slice(0, 3);
  const ok = makers.flatMap((mk) => shuffle(mk.works).slice(0, 2).map((w) => fromCard(w.title, mk.name, w.kind, true)));
  const rest = fillers(new Set([mv.id]), [mv.era], 9 - ok.length);
  const candidates = shuffle([...ok, ...rest]);
  const p = pick(PATRONS);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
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
    pieces: 7,
    curio: null,
    hand: false,
  };
}

/** Template: works of one movement, but not of one kind. */
function kindBan(): GenLetter | null {
  const candidatesMv = POOL.filter((p) => {
    const kinds = new Set(p.makers.flatMap((mk) => mk.works.map((w) => w.kind)));
    return kinds.size >= 2;
  });
  if (!candidatesMv.length) return null;
  const mv = pick(candidatesMv);
  const all = optionsOf(mv, true);
  const kinds = [...new Set(all.map((o) => o.kind))].filter((k) => KIND_BAN[k] && all.filter((o) => o.kind !== k).length >= 3);
  if (!kinds.length) return null;
  const banned = pick(kinds);
  const ok = shuffle(all.filter((o) => o.kind !== banned)).slice(0, 4);
  const traps = shuffle(all.filter((o) => o.kind === banned)).slice(0, 2).map((o) => ({ ...o, fits: false, why: `${KIND_INFO[banned].label.toLowerCase()}, which the patron refused` }));
  const rest = fillers(new Set([mv.id]), [mv.era], 9 - ok.length - traps.length);
  const candidates = shuffle([...ok, ...traps, ...rest]);
  const p = pick(PATRONS);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    body: [pick(OPENERS), `I should like *three works* of the *${mv.name}* for my drawing room, but *${KIND_BAN[banned]}*. The room is simply too small.`, pick(CLOSERS)],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      const wrong = picked.find((i) => !candidates[i].fits);
      return { perfect: fitting === 3, fitting, note: wrong === undefined ? "Right circle, right kind of work." : `${candidates[wrong].title}: ${candidates[wrong].why}.` };
    },
    pieces: 7,
    curio: null,
    hand: false,
  };
}

/** Template: one work from each of three movements, far apart in time. */
function contrasts(): GenLetter | null {
  const pool = shuffle(POOL);
  const chosen: PoolMovement[] = [];
  for (const mv of pool) {
    if (chosen.length === 3) break;
    if (chosen.every((c) => eraDistance(c.era, mv.era) >= 2)) chosen.push(mv);
  }
  if (chosen.length < 3) return null;
  const ok = chosen.flatMap((mv) => shuffle(optionsOf(mv, true)).slice(0, 2).map((o) => ({ ...o, why: mv.name })));
  const rest = fillers(new Set(chosen.map((c) => c.id)), chosen.map((c) => c.era), 3);
  const candidates = shuffle([...ok, ...rest]);
  const p = pick(PATRONS);
  const names = chosen.map((c) => c.name);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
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
    pieces: 8,
    curio: null,
    hand: false,
  };
}

/** The hand-written letters from data.ts, each answered for a curio. */
function special(id: string): GenLetter {
  const L = LETTERS.find((l) => l.id === id)!;
  const candidates = shuffle(L.candidates.map((c) => fromCard(c.title, c.creator, c.kind, c.fits)));
  return {
    id: L.id,
    patron: L.patron,
    address: L.address,
    body: L.body,
    candidates,
    theses: shuffle(L.theses),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      return { perfect: fitting === 3, fitting, note: fitting === 3 ? "Exactly what was asked." : L.hint };
    },
    pieces: L.pieces,
    curio: L.curio,
    hand: true,
  };
}

/** Next letter: usually a hand-written one until all are answered, otherwise a generated one. */
export function generateLetter(answeredSpecial: string[]): GenLetter {
  const open = LETTERS.filter((l) => !answeredSpecial.includes(l.id));
  // Hand-written letters are the heart of the post: most evenings bring one, and old favourites return now and then.
  if (open.length && Math.random() < 0.6) return special(pick(open).id);
  if (!open.length && Math.random() < 0.3) return { ...special(pick(LETTERS).id), curio: null };
  const makers = [notByMaker, differentHands, kindBan, contrasts];
  for (let i = 0; i < 10; i++) {
    const l = pick(makers)();
    if (l) return l;
  }
  return special(LETTERS[0].id);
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
