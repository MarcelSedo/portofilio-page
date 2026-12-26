// Patrons' letters, built fresh every time: half ask for a mood and have several good answers (readings.ts),
// the rest ask for a circle of artists (pool.ts) or were written by hand (data.ts).

import { LETTERS, type Kind } from "./data";
import { POOL, type Era, type PoolMovement } from "./pool";
import { PATRONS, patronByName, type Patron } from "./patrons";
import { RANK_PAY, patronRankFor } from "./standing";
import { READINGS, THEMES, type Reading, type Theme } from "./readings";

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
  /** open letters: what the patron says of each work, and whether a line is true of the three on show */
  open?: { remark: (i: number) => { ok: boolean; text: string }; holds: (picked: number[], thesis: number) => { ok: boolean; whole: boolean; note: string }; clue: (i: number) => string };
  /** checks a pick of three candidate indices */
  check: (picked: number[]) => { perfect: boolean; fitting: number; note: string };
  pieces: number;
  /** written by hand for the game, not generated */
  hand: boolean;
}


const OPENERS = [
  "I write in some haste.",
  "Forgive the blotted page; the rain came in through the study window.",
  "You were so very helpful last time.",
  "My nephew assures me you are the best archivist in Bloomsbury.",
  "I have a small evening planned, and by small I mean forty guests.",
  "My husband says I am too particular. My husband is wrong.",
  "I shall come straight to the point, as my late father always did, at length.",
  "A delicate matter, Miss Wren, and I could trust nobody else with it.",
  "The vicar is coming to dinner, and he considers himself an expert.",
  "I hope this finds you well and your drawers in better order than mine.",
];
const CLOSERS = [
  "I await your parcel.",
  "Do send it by Friday.",
  "The carriage will call for it on Thursday.",
  "I am counting on you, dear Miss Wren.",
  "Please do not disappoint me; I have already told everyone.",
  "Wrap it well. The last parcel arrived smelling of kippers.",
  "My card is enclosed, should anyone ask who sent you.",
  "With every confidence, and a little anxiety.",
];

/** Only lines this patron could say: a vicar has no husband, and Miss Quill no eldest. */
function sayable(p: Patron, lines: string[]): string[] {
  const wife = /^(Mrs|Lady) /.test(p.name), single = /^Miss /.test(p.name);
  const ok = lines.filter((l) => !(/\b[Mm]y husband\b/.test(l) && !wife) && !(/\b[Mm]y (daughters?|sons?|eldest|grandson)\b|six at home/.test(l) && single));
  return ok.length ? ok : lines;
}

/* Recently used circles and kinds of request, so the post does not repeat itself. */
const recentMv: string[] = [];
const recentKind: string[] = [];
function remember(list: string[], id: string, keep: number) {
  list.push(id);
  while (list.length > keep) list.shift();
}
/** A movement for a letter, avoiding the last few that were used. */
function freshMovement(ok: (mv: PoolMovement) => boolean): PoolMovement {
  const all = POOL.filter(ok);
  const fresh = all.filter((mv) => !recentMv.includes(mv.id));
  const mv = pick(fresh.length ? fresh : all);
  remember(recentMv, mv.id, 10);
  return mv;
}

const KIND_PLURAL: Record<Kind, string> = { history: "documents", book: "books or poems", art: "paintings or sculptures", music: "pieces of music", stage: "plays", film: "films", architecture: "buildings" };
const ERA_LABEL: Record<Era, string> = {
  renaissance: "under the Tudors and the Stuarts",
  c18: "in the Georgian century",
  romantic: "in the age of the Romantics and the Regency",
  victorian: "while Queen Victoria was on the throne",
  early20: "in the first half of the twentieth century",
  postwar: "in the years after the Second World War",
  late20: "in the last decades of the twentieth century",
};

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
  const mv = freshMovement((x) => x.makers.length >= 3);
  const byMaker = Math.random() < 0.4;
  const anchorMaker = pick(mv.makers);
  const anchorWork = pick(anchorMaker.works);
  // The named work (or every work by the named maker) is not among the candidates.
  const others = { ...mv, makers: byMaker ? mv.makers.filter((m) => m !== anchorMaker) : mv.makers.map((m) => (m === anchorMaker ? { ...m, works: m.works.filter((w) => w !== anchorWork) } : m)) };
  const ok = shuffle(optionsOf(others, true)).slice(0, 4).map((o) => ({ ...o, why: mv.name }));
  const rest = fillers(new Set([mv.id]), [mv], 9 - ok.length);
  const candidates = shuffle([...ok, ...rest]);
  const ask = byMaker
    ? pick([
        `My guests talk of nothing but *${anchorMaker.name}*. I want *three works by others of the same circle*: friends, rivals, fellow travellers. Not ${anchorMaker.name} again, though: we have plenty.`,
        `We have quite enough *${anchorMaker.name}* in the house already. Send me *three works by the company ${anchorMaker.name.split(" ").slice(-1)[0]} kept*, the circle rather than the star.`,
        `My niece has fallen for *${anchorMaker.name}*. Distract her, please, with *three works by others of that circle*.`,
      ])
    : pick([
        `Ever since I saw *${anchorWork.title}* I have thought of little else. Please send *three more works from the same circle*, by any of its members.`,
        `*${anchorWork.title}* has spoilt everything else for me. I need *three more like it*: the same circle, any hand.`,
        `A guest left a copy of *${anchorWork.title}* behind and now I want the rest of its world: *three works from the same circle*.`,
      ]);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [pick(sayable(p, OPENERS)), ask, pick(CLOSERS)],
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
    hand: false,
  };
}

/** Template: three works of one movement, each by a different maker. */
function differentHands(p: Patron): GenLetter | null {
  const mv = freshMovement((x) => x.makers.length >= 3);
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
      pick(sayable(p, OPENERS)),
      pick([
        `My guests adore the *${mv.name}*. Please send *three works*, and *each by a different hand*, so that nobody in the room feels slighted.`,
        `I am hanging a little room for the *${mv.name}*. *Three works, three different makers*: I will not have one of them hogging the wall.`,
        `For a reading party on the *${mv.name}*: *three works by three different hands*, so that every voice gets a turn.`,
      ]),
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
  chosen.forEach((c) => remember(recentMv, c.id, 10));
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
      pick(sayable(p, OPENERS)),
      pick([
        `For my lecture on *how British taste has changed*, I need *one work from each*: the *${names[0]}*, the *${names[1]}* and the *${names[2]}*.`,
        `My guests quarrel about which age was best. Settle it with *one work from each*: the *${names[0]}*, the *${names[1]}* and the *${names[2]}*.`,
        `A school prize-giving, of all things. *One work apiece* from the *${names[0]}*, the *${names[1]}* and the *${names[2]}*, so the children see how things change.`,
      ]),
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
    hand: false,
  };
}

/** Template: the patron quotes what a circle believed, but not its name. */
function creedOf(p: Patron): GenLetter | null {
  const mv = freshMovement((x) => x.makers.length >= 3);
  const ok = shuffle(optionsOf(mv, true)).slice(0, 4).map((o) => ({ ...o, why: mv.name }));
  const rest = fillers(new Set([mv.id]), [mv], 9 - ok.length);
  const candidates = shuffle([...ok, ...rest]);
  const creed = mv.thesis.replace(/\.$/, "");
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [
      pick(sayable(p, OPENERS)),
      pick([
        `A gentleman at dinner described a circle of artists to me, and I cannot get it out of my head: *“${creed}.”* He would not tell me who they were. Send me *three of their works*.`,
        `I have only a scrap of a review, which says: *“${creed}.”* Whoever they are, I want *three works by them*.`,
      ]),
      pick(CLOSERS),
    ],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      const wrong = picked.find((i) => !candidates[i].fits);
      return {
        perfect: fitting === 3,
        fitting,
        note: wrong === undefined ? `The circle was the ${mv.name}, and all three belong to it.` : `${candidates[wrong].title}: ${candidates[wrong].why}. The gentleman meant the ${mv.name}.`,
      };
    },
    pieces: RANK_PAY[p.rank],
    hand: false,
  };
}

/** Template: three works of one kind from one age, from any circle of that age. */
function ofAnAge(p: Patron): GenLetter | null {
  const eras = shuffle(Object.keys(ERA_LABEL) as Era[]);
  for (const era of eras) {
    const inEra = POOL.filter((mv) => mv.era === era);
    if (inEra.length < 2) continue;
    const kinds = shuffle(Object.keys(KIND_PLURAL) as Kind[]);
    for (const kind of kinds) {
      const ok = inEra.flatMap((mv) => optionsOf(mv, true, mv.name).filter((o) => o.kind === kind));
      if (ok.length < 4 || new Set(ok.map((o) => o.why)).size < 2) continue;
      // wrong answers: the same kind of work, from other ages
      const wrongPool = POOL.filter((mv) => mv.era !== era).flatMap((mv) =>
        optionsOf(mv, false, `${mv.name}: the wrong age`).filter((o) => o.kind === kind)
      );
      if (wrongPool.length < 4) continue;
      const right = shuffle(ok).slice(0, 4);
      const candidates = shuffle([...right, ...shuffle(wrongPool).slice(0, 5)]);
      const plural = KIND_PLURAL[kind];
      const when = ERA_LABEL[era];
      return {
        id: `gen-${++counter}`,
        patron: p.name,
        address: p.address,
        rank: p.rank,
        body: [
          pick(sayable(p, OPENERS)),
          pick([
            `I am dressing the house as it was *${when}*, down to the last teaspoon. Send me *three ${plural}* made in those years, from whichever circle you please.`,
            `My guests will come in costume from the time *${when}*. I want *three ${plural}* of that age to match: any circle, any hand.`,
          ]),
          pick(CLOSERS),
        ],
        candidates,
        theses: thesesFor(pick(inEra)),
        check: (picked) => {
          const fitting = picked.filter((i) => candidates[i].fits).length;
          const wrong = picked.find((i) => !candidates[i].fits);
          return {
            perfect: fitting === 3,
            fitting,
            note: wrong === undefined ? `Three ${plural}, all made ${when}.` : `${candidates[wrong].title}: ${candidates[wrong].why}.`,
          };
        },
        pieces: RANK_PAY[p.rank],
        hand: false,
      };
    }
  }
  return null;
}

/** Template: anything from one circle, except one member the patron has fallen out with. */
function butNotHim(p: Patron): GenLetter | null {
  const mv = freshMovement((x) => x.makers.length >= 3);
  const shunned = pick(mv.makers);
  const ok = mv.makers
    .filter((mk) => mk !== shunned)
    .flatMap((mk) => mk.works.map((w) => fromCard(w.title, mk.name, w.kind, true)))
    .map((o) => ({ ...o, why: mv.name }));
  const bad = shuffle(shunned.works).slice(0, 2).map((w) => ({ ...fromCard(w.title, shunned.name, w.kind, false), why: `by ${shunned.name}, whom you were asked to leave out` }));
  const right = shuffle(ok).slice(0, 4);
  const rest = fillers(new Set([mv.id]), [mv], 9 - right.length - bad.length);
  const candidates = shuffle([...right, ...bad, ...rest]);
  return {
    id: `gen-${++counter}`,
    patron: p.name,
    address: p.address,
    rank: p.rank,
    body: [
      pick(sayable(p, OPENERS)),
      pick([
        `Send me *three works from the ${mv.name}*. But *nothing by ${shunned.name}*: we had words at a christening and I have not forgiven it.`,
        `I want *three works from the ${mv.name}*, and I must insist on *nothing by ${shunned.name}*. My reasons are my own, and they are excellent.`,
      ]),
      pick(CLOSERS),
    ],
    candidates,
    theses: thesesFor(mv),
    check: (picked) => {
      const fitting = picked.filter((i) => candidates[i].fits).length;
      const wrong = picked.find((i) => !candidates[i].fits);
      return {
        perfect: fitting === 3,
        fitting,
        note: wrong === undefined ? `Three from the ${mv.name}, and not a whisper of ${shunned.name}.` : `${candidates[wrong].title}: ${candidates[wrong].why}.`,
      };
    },
    pieces: RANK_PAY[p.rank],
    hand: false,
  };
}

const recentWorks: string[] = [];
/** A reading as a sentence of its own. */
const sentence = (x: string) => `${x[0].toUpperCase()}${x.slice(1)}${/[.?!]$/.test(x) ? "" : "."}`;

/**
 * An open letter: the patron names a mood and one thing that must not come up. Several exhibitions will do;
 * which line for the evening is true depends on the three works chosen.
 */
function openLetter(p: Patron): GenLetter | null {
  const themes = shuffle(Object.keys(THEMES) as Theme[]);
  const want = themes.find((t) => !recentKind.includes(`open-${t}`)) ?? themes[0];
  const has = (r: Reading, t: Theme) => r.themes[t] !== undefined;
  for (let tries = 0; tries < 300; tries++) {
    const [avoid, ...others] = shuffle(themes.filter((t) => t !== want));
    const all = shuffle(READINGS).sort((x, y) => Number(recentWorks.includes(x.title)) - Number(recentWorks.includes(y.title)));
    const good = all.filter((r) => has(r, want) && !has(r, avoid)).slice(0, 5);
    const traps = all.filter((r) => has(r, want) && has(r, avoid)).slice(0, 2);
    const idle = all.filter((r) => !has(r, want)).slice(0, 9 - good.length - traps.length);
    if (good.length < 4 || traps.length < 1) continue;
    const works = shuffle([...good, ...traps, ...idle]);
    if (works.length < 9 || new Set(works.map((w) => w.creator)).size < 7) continue;
    // count the exhibitions a line would be true of: enough to have a choice, few enough to need a thought
    const triples = (t: Theme) => {
      const n = good.filter((r) => has(r, t)).length;
      return (n * (n - 1) * (n - 2)) / 6;
    };
    const lines = others.filter((t) => triples(t) >= 1 && triples(t) <= 4).slice(0, 2);
    const false_ = others.find((t) => triples(t) === 0 && good.some((r) => has(r, t)));
    if (lines.length < 2 || !false_) continue;
    const shown = shuffle([...lines, false_]);
    remember(recentKind, `open-${want}`, 8);
    works.forEach((w) => remember(recentWorks, w.title, 27));
    const T = THEMES[want], N = THEMES[avoid];
    return {
      id: `gen-${++counter}`,
      patron: p.name,
      address: p.address,
      rank: p.rank,
      body: [pick(sayable(p, T.ask)), pick(sayable(p, N.avoid)), "I leave the choice to you. There is more than one good answer; I shall know it when I see it."],
      candidates: works.map((w) => ({ title: w.title, creator: w.creator, kind: w.kind, fits: has(w, want) && !has(w, avoid) })),
      theses: shown.map((t) => ({ text: THEMES[t].line, right: false })),
      open: {
        remark: (i) => {
          const w = works[i];
          if (has(w, avoid)) return { ok: false, text: `${sentence(w.themes[avoid]!)} ${N.offended}.` };
          if (!has(w, want)) return { ok: false, text: `I looked for ${T.noun} in it and found none.` };
          return { ok: true, text: sentence(w.themes[want]!) };
        },
        holds: (picked, ti) => {
          const t = shown[ti];
          const without = picked.filter((i) => !has(works[i], t)).map((i) => works[i].title);
          // a line that fits two of the three is still an honest reading; only one that fits none of them is not
          if (without.length === 0) return { ok: true, whole: true, note: "Your line was true of all three, and the room went quiet." };
          if (without.length === 1) return { ok: true, whole: false, note: `Your line was sound, though somebody asked what it had to do with ${without[0]}.` };
          return { ok: false, whole: false, note: "Your line did not convince: hardly any of the works bore it out." };
        },
        clue: (i) => {
          const w = works[i];
          return `${w.title}? ${Object.values(w.themes).slice(0, 3).map(sentence).join(" ")} But you may see it differently.`;
        },
      },
      check: (picked) => {
        const fitting = picked.filter((i) => has(works[i], want) && !has(works[i], avoid)).length;
        return { perfect: fitting === 3, fitting, note: "" };
      },
      pieces: RANK_PAY[p.rank],
      hand: false,
    };
  }
  return null;
}

/** The hand-written letters from data.ts, each perfect answer remembered. */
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
    hand: true,
  };
}

/** Next letter. Only patrons of the Home's rank write: grand houses ignore an obscure Home. */
export function generateLetter(answeredSpecial: string[], standing: number): GenLetter {
  const rank = patronRankFor(standing);
  const writes = (name: string) => patronByName(name).rank <= rank;
  const open = LETTERS.filter((l) => !answeredSpecial.includes(l.id) && writes(l.patron));
  // Hand-written letters are the heart of the post: most evenings bring one, and old favourites return now and then.
  // Hand-written letters come now and then, not every time, and never the same one twice in a short while.
  const freshOpen = open.filter((l) => !recentKind.includes(l.id));
  if (freshOpen.length && Math.random() < 0.25) {
    const l = pick(freshOpen);
    remember(recentKind, l.id, 8);
    return special(l.id);
  }
  const known = LETTERS.filter((l) => writes(l.patron) && !recentKind.includes(l.id));
  if (!open.length && known.length && Math.random() < 0.15) {
    const l = pick(known);
    remember(recentKind, l.id, 8);
    return special(l.id);
  }
  // the grander patrons who may write are a little more likely to
  const who = PATRONS.filter((p) => p.rank <= rank).flatMap((p) => Array(p.rank + 1).fill(p) as Patron[]);
  if (Math.random() < 0.75) {
    const l = openLetter(pick(who));
    if (l) return l;
  }
  const makers = [spiritOf, differentHands, contrasts, creedOf, ofAnAge, butNotHim];
  for (let i = 0; i < 12; i++) {
    // not the same kind of request twice running
    const lastT = recentKind.filter((k) => /^t\d$/.test(k)).slice(-2);
    const fresh = makers.filter((mk, i) => !lastT.includes(`t${i}`));
    const make = pick(fresh.length ? fresh : makers);
    const l = make(pick(who));
    if (l) {
      remember(recentKind, `t${makers.indexOf(make)}`, 8);
      // movement names that begin with "The" would read "the *The novel of manners*"
      return { ...l, body: l.body.map((b) => b.replace(/\b([Tt])he \*The /g, "$1he *")) };
    }
  }
  return special(LETTERS.find((l) => writes(l.patron))?.id ?? LETTERS[0].id);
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
