// Miss Wren's voice: affectionate, dry and a touch barbed. She teases the situation, never the player,
// gets sharper after mistakes and softens again when someone is clearly having a bad day.
// Also: what the things on her desk have to say, and a small memory of how the filing has gone lately.

import type { Card } from "./data";
import type { Progress } from "./core";
import { msToNextFolio } from "./folio";

/* --------------------------------------------------------------------------- recent filing, remembered */

const MOOD_KEY = "miss-wren-mood";
interface MoodStore {
  /** the last dozen filings, newest last */
  recent: boolean[];
  /** hits and misses per century, keyed by its first year ("1800") */
  centuries: Record<string, [number, number]>;
}

function readStore(): MoodStore {
  try {
    const v = JSON.parse(window.localStorage.getItem(MOOD_KEY) ?? "null") as MoodStore | null;
    if (v && Array.isArray(v.recent) && v.centuries) return v;
  } catch {
    /* private mode or a broken value: start afresh */
  }
  return { recent: [], centuries: {} };
}

/** Called by the Timeline each time a card is filed (not during the lesson). */
export function noteFiling(year: number, ok: boolean) {
  const s = readStore();
  s.recent = [...s.recent, ok].slice(-12);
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
  const r = readStore().recent;
  if (r.length === 0) return "fresh";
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
    "You're getting the hang of it, dear. I can tell; the drawers have stopped sighing.",
    "Steady work. Mr Ruskin would have found something to complain about, but he always did.",
    "Carry on, dear. I shall pretend not to watch.",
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
  sharp: [
    "Oh, my dear. We didn't sleep terribly well, did we?",
    "I see we're filing by instinct today. How modern.",
    "Bold. Wrong, but bold.",
    "Perhaps you'd rather have a cup of tea, dear, and leave this one to me.",
    "Shall I fetch the smelling salts, or will the reference books do?",
    "That drawer is for the eighteenth century, dear. I only mention it.",
    "Interesting choice. History may yet come round to your point of view. It won't, but it may.",
  ],
  consoling: [
    "Sit down. Have a biscuit. The past isn't going anywhere; that's rather its point.",
    "Everyone has an afternoon like this, dear. Mine lasted most of 1859.",
    "Never mind the last few. The next one is a fresh card and it doesn't know what you've been up to.",
    "Deep breath. Look at who made it, then at what was happening around them. The year usually follows.",
  ],
};

const NIGHT = [
  "At this hour? Either you're devoted or you're avoiding something. I won't ask which.",
  "It's gone midnight, dear. The paintings will still be lost in the morning.",
];
const MORNING = ["Tea first, dear. Chronology second. Civilisation depends on that order.", "Up with the milkman, I see. Commendable, if a little alarming."];

export function wrenQuip(seed: number, now: Date = new Date()): string {
  const h = now.getHours();
  if (seed % 5 === 4) {
    if (h < 5) return NIGHT[seed % NIGHT.length];
    if (h >= 6 && h < 9) return MORNING[seed % MORNING.length];
  }
  const pool = LINES[currentMood()];
  return pool[seed % pool.length];
}

/** Said during the Timeline after a miss (every second one). */
export const MISS_LINES = [
  "Ah. Back to the drawer with that one.",
  "Bold. Wrong, but bold.",
  "Close, dear. The ink says otherwise.",
  "Look at the company it keeps, dear.",
  "I see we're filing by instinct today. How modern.",
  "Never mind. Every archivist misfiles a folio now and then. Some of us only once.",
];

/* --------------------------------------------------------------------------- the desk */

export type DeskItem = "tea" | "drawer" | "watch" | "books" | "ink";

export const DESK_LABEL: Record<DeskItem, string> = {
  tea: "Miss Wren's cup of tea",
  drawer: "The card index drawer",
  watch: "Miss Wren's pocket watch",
  books: "A stack of reference books",
  ink: "The inkwell and the ledger of your work",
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

function fmtWait(ms: number) {
  const m = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${m % 60} min` : `${m} min`;
}

/** What a thing on the desk has to say. `seed` rotates the facts. */
export function deskLine(item: DeskItem, seed: number, ctx: { progress: Progress; deck: Card[]; dailyDone: boolean }): string {
  const { progress, deck, dailyDone } = ctx;
  if (item === "tea") return `That one's mine, dear. But I'll pour you another. ${TEA[seed % TEA.length]}`;
  if (item === "books") return BOOKS[seed % BOOKS.length];
  if (item === "watch") {
    const wait = fmtWait(msToNextFolio());
    return dailyDone
      ? `You've done today's Folio; I saw. The next one arrives at midnight, London time: in ${wait}.`
      : `Today's Folio is still waiting for you, dear. It turns over at midnight, London time: in ${wait}.`;
  }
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
    return "The index drawer is sticking again. Try me later, dear.";
  }
  // the inkwell: the player's own ledger
  const recs = Object.values(progress.filed);
  const total = recs.reduce((n, r) => n + r.count, 0);
  if (total === 0) return "The ledger is empty, dear. Nothing has been filed in your hand yet. The Timeline is a good place to start.";
  const gilt = recs.filter((r) => r.gilt).length;
  const cents = Object.entries(readStore().centuries)
    .filter(([, [h, m]]) => h + m >= 3)
    .map(([c, [h, m]]) => ({ c: Number(c), rate: h / (h + m) }));
  const cname = (c: number) => (c < 0 ? "the ancient world" : `the ${ordinal(c / 100 + 1)} century`);
  let line = `By my ledger you have filed ${total} ${total === 1 ? "work" : "works"}${gilt ? `, ${gilt} of them with a gilt edge` : ""}, over ${progress.expeditions} ${progress.expeditions === 1 ? "expedition" : "expeditions"}.`;
  if (progress.best.timeline > 0) line += ` Your best evening on the Timeline came to ${progress.best.timeline} points.`;
  if (cents.length >= 2) {
    cents.sort((a, b) => b.rate - a.rate);
    const best = cents[0];
    const worst = cents[cents.length - 1];
    if (best.rate > worst.rate) line += ` You are surest in ${cname(best.c)} and shakiest in ${cname(worst.c)}. I say nothing.`;
  }
  return line;
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
