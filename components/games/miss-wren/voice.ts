// Miss Wren's voice: affectionate, dry and a touch barbed. She teases the situation, never the player,
// gets sharper after mistakes and softens again when someone is clearly having a bad day.
// Also: what the things on her desk have to say, and a small memory of how the filing has gone lately.

import type { Card } from "./data";
import type { Progress } from "./core";
import { MAST_LINES, SERVER_LINES } from "./world";

/* --------------------------------------------------------------------------- recent filing, remembered */

const MOOD_KEY = "miss-wren-mood";
interface MoodStore {
  /** the last dozen filings, newest last */
  recent: boolean[];
  /** hits and misses per century, keyed by its first year ("1800") */
  centuries: Record<string, [number, number]>;
  /** when the last card was filed (ms); she does not carry yesterday's mistakes into today */
  at?: number;
}

/** How long an evening's filing colours what she says in the Study. */
const MOOD_LASTS_MS = 10 * 60 * 1000;

function readStore(): MoodStore {
  try {
    const v = JSON.parse(window.localStorage.getItem(MOOD_KEY) ?? "null") as MoodStore | null;
    if (v && Array.isArray(v.recent) && v.centuries) return v;
  } catch {
    /* private mode or a broken value: start afresh */
  }
  return { recent: [], centuries: {} };
}

const stale = (s: MoodStore) => Date.now() - (s.at ?? 0) > MOOD_LASTS_MS;

/** Called by the Timeline each time a card is filed (not during the lesson). */
export function noteFiling(year: number, ok: boolean) {
  const s = readStore();
  s.recent = [...(stale(s) ? [] : s.recent), ok].slice(-12);
  s.at = Date.now();
  const c = String(Math.floor(year / 100) * 100);
  const [hit, miss] = s.centuries[c] ?? [0, 0];
  s.centuries[c] = ok ? [hit + 1, miss] : [hit, miss + 1];
  try {
    window.localStorage.setItem(MOOD_KEY, JSON.stringify(s));
  } catch {
    /* nothing to be done */
  }
}

export type Mood = "fresh" | "kind" | "proud" | "sharp" | "consoling";

export function currentMood(): Mood {
  const store = readStore();
  const r = store.recent;
  if (r.length === 0) return "fresh";
  if (stale(store)) return "kind";
  const last = r.slice(-5);
  const misses = last.filter((x) => !x).length;
  let streak = 0;
  for (let i = r.length - 1; i >= 0 && r[i]; i--) streak++;
  let missRun = 0;
  for (let i = r.length - 1; i >= 0 && !r[i]; i--) missRun++;
  if (missRun >= 4) return "consoling";
  if (misses >= 3 || missRun >= 2) return "sharp";
  if (streak >= 5) return "proud";
  return "kind";
}

/* --------------------------------------------------------------------------- what she says when clicked */

const LINES: Record<Mood, string[]> = {
  fresh: [
    "Do come in, dear. Mind the umbrella stand; it bites.",
    "A new pair of hands. How lovely. Try not to file anything under ‘miscellaneous’.",
    "The kettle has boiled and the past is in a dreadful state. Shall we begin?",
  ],
  kind: [
    "You're getting the hang of it. I can tell; the drawers have stopped sighing.",
    "Steady work. Mr Ruskin would have found something to complain about, but he always did.",
    "Carry on. I shall pretend not to watch.",
    "Very tidy. If you keep this up I may let you near the Turner.",
    "Good. A date is only a number until someone puts it in the right place.",
  ],
  proud: [
    "Splendid. I shall stop hovering. For now.",
    "You have a gift for this. Do try not to let it go to your head; hats are expensive.",
    "Mr Dickens would have approved. He approved of very little.",
    "At this rate the Keeper of Prints will want you. He can't have you.",
    "Remarkable. I may have to buy a second filing cabinet, and I despise shopping.",
  ],
  // Said in the Study, so these speak of the evening just past. Remarks on a single card are in MISS below.
  sharp: [
    "An adventurous evening. I have put most of it back.",
    "I went round after you with a lamp. Several centuries were surprised to meet.",
    "We might call it a loose interpretation of the calendar.",
  ],
  consoling: [
    "Sit down. Have a biscuit. The past isn't going anywhere; that's rather its point.",
    "Everyone has an evening like this, dear. Mine lasted most of 1859.",
    "Never mind the last few. The next card doesn't know what you've been up to.",
    "Deep breath. Look at who made it, then at what was happening around them. The year usually follows.",
  ],
};

const NIGHT = [
  "At this hour? Either you're devoted or you're avoiding something. I won't ask which.",
  "It's gone midnight. The paintings will still be lost in the morning.",
];
const MORNING = ["Tea first. Chronology second. Civilisation depends on that order.", "Up with the milkman, I see. Commendable, if a little alarming."];

/** What she said lately, so that no line comes round again while others are still waiting. */
const said: string[] = [];
function pick(pool: string[]): string {
  const unsaid = pool.filter((l) => !said.includes(l));
  // all of them used: take the one said longest ago
  const line = unsaid.length ? unsaid[Math.floor(Math.random() * unsaid.length)] : [...pool].sort((a, b) => said.indexOf(a) - said.indexOf(b))[0];
  const old = said.indexOf(line);
  if (old >= 0) said.splice(old, 1);
  said.push(line);
  return line;
}

export function wrenQuip(now: Date = new Date()): string {
  const h = now.getHours();
  if (Math.random() < 0.2) {
    if (h < 5) return pick(NIGHT);
    if (h >= 6 && h < 9) return pick(MORNING);
  }
  return pick(LINES[currentMood()]);
}

/** Said at the desk the moment a card goes wrong: mild at first, barbed when it goes on, kind when it goes on too long. */
const MISS = {
  first: [
    "Ah. Back to the drawer with that one.",
    "Close, dear. The ink says otherwise.",
    "Look at the company it keeps.",
    "Never mind. Every archivist misfiles a folio now and then. Some of us only once.",
    "Bold. Wrong, but bold.",
  ],
  again: [
    "Oh, my dear. We didn't sleep terribly well, did we?",
    "Perhaps you'd rather have a cup of tea, dear, and leave this one to me.",
    "I see we're filing by instinct today. How modern.",
    "Shall I fetch the smelling salts, or will the reference books do?",
    "Interesting choice. History may yet come round to your point of view.",
  ],
  many: [
    "Deep breath. Look at who made it, then at what was happening around them.",
    "Sit down a moment. The past isn't going anywhere; that's rather its point.",
    "Ask me about the next one, dear. That is what I'm for.",
  ],
};

/** Call after noteFiling, so that the miss just made is counted. */
export function missLine(): string {
  const r = readStore().recent;
  const run = r.length - 1 - r.lastIndexOf(true);
  return pick(run >= 4 ? MISS.many : run >= 2 ? MISS.again : MISS.first);
}

/* --------------------------------------------------------------------------- the desk */

export type DeskItem = "tea" | "drawer" | "books" | "server" | "mast";

export const DESK_LABEL: Record<DeskItem, string> = {
  tea: "Miss Wren's tea things",
  drawer: "The card index drawer",
  books: "A stack of reference books",
  server: "The plant stand",
  mast: "The mast across the square",
};

const TEA = [
  "Samuel Pepys tried tea for the first time in 1660 and noted it in his diary as ‘a China drink’. He was not, I think, a convert.",
  "Tea became fashionable at court after Charles II married Catherine of Braganza in 1662. She brought the habit from Portugal.",
  "Thomas Twining took over a coffee house on the Strand in 1706 and sold tea from it. The shop is still there.",
  "Tea was taxed so heavily that smuggling it was practically a national sport, until Pitt cut the duty in 1784.",
  "Afternoon tea is said to be the invention of Anna, Duchess of Bedford, in the 1840s. Dinner was late and she was hungry. I sympathise.",
  "The first tea from Assam was sold in London in 1839. Before that, nearly all of it came from China.",
  "The Cutty Sark was launched in 1869 to race tea home from China. Hardly a decade later the steamers had won.",
];

const TEA_QUIPS = [
  "That cup is mine, dear. The pot is for both of us. The last biscuit, I'm afraid, is spoken for.",
  "Milk in afterwards. We are not savages, whatever Lady Ashworth says.",
  "I find that most problems of chronology dissolve in a second cup. The third is for problems of character.",
  "The pot was a gift from a patron who misdated Wordsworth by forty years. I kept the pot.",
  "Do pour. I've been holding this cup for a quarter of an hour purely for effect.",
];

const BOOKS = [
  "Shakespeare wrote between about 1590 and 1613. If a play is in verse and somebody dies of a misunderstanding, start there.",
  "A governess in a novel usually means the 1840s to the 1890s. After that they mostly become detectives.",
  "The Pre-Raphaelite Brotherhood was founded in 1848. Red hair and a great deal of foliage: think after that.",
  "British films found their voices in 1929; Hitchcock's Blackmail was among the first talkies. Silence means earlier.",
  "The great Ealing comedies cluster between 1947 and the mid-1950s. If it's whimsical and post-war, look there.",
  "The Beatles recorded together from 1962 to 1970. Punk arrived in 1976 and left in rather a hurry.",
  "Turner's late storms and steam belong to the 1830s and 1840s. If the paint looks like weather, so does the date.",
  "A writer's whole career usually spans thirty or forty years. Place one book and the others aren't far away.",
];

function fmtYear(y: number) {
  return y < 0 ? `${-y} BC` : String(y);
}


/** What a thing on the desk has to say. `seed` rotates the facts. */
export function deskLine(item: DeskItem, seed: number, ctx: { progress: Progress; deck: Card[] }): string {
  const { progress, deck } = ctx;
  if (item === "tea") return seed % 2 === 0 ? TEA_QUIPS[(seed / 2) % TEA_QUIPS.length] : TEA[((seed - 1) / 2) % TEA.length];
  if (item === "books") return BOOKS[seed % BOOKS.length];
  if (item === "server") return SERVER_LINES[seed % SERVER_LINES.length];
  if (item === "mast") return MAST_LINES[seed % MAST_LINES.length];
  if (item === "drawer") {
    const filedIds = Object.keys(progress.filed);
    const known = filedIds.map((id) => deck.find((c) => c.id === id)).filter((c): c is Card => !!c);
    const from = known.length ? known : deck;
    for (let tries = 0; tries < 12 && from.length; tries++) {
      const a = from[(seed * 7 + tries * 13) % from.length];
      const twins = deck.filter((c) => c.year === a.year && c.id !== a.id && c.creator !== a.creator);
      if (twins.length) {
        const b = twins[(seed + tries) % twins.length];
        return `From the index: ${a.title} (${a.creator}) and ${b.title} (${b.creator}) both date from ${fmtYear(a.year)}. Odd company, isn't it?`;
      }
    }
    return "The index drawer is sticking again. Try me later.";
  }
  return BOOKS[seed % BOOKS.length];
}

