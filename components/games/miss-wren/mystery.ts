// The Daily Folio: one wrapped parcel a day, the same for everyone. Inside is a work you guess from
// Miss Wren's "warmer, colder" notes; once it is unwrapped, a patron asks which reading of it she
// should accept. No React and no browser code here, so the server replays a player's moves with it.

import type { Card, Kind } from "./data";
import { folioNumber } from "./folio";

export const MAX_GUESSES = 8;
/** within this many years a year is "warm" */
export const WARM_YEARS = 15;
const POINTS = [1000, 900, 800, 700, 600, 500, 400, 300];
export const READING_POINTS = 250;

/**
 * The works that can be in the parcel, each with four readings a patron might offer. The first one
 * is the reading critics broadly agree on; the other three sound possible and are not right. The
 * order is shuffled for the player by date.
 */
export const MYSTERIES: { id: string; readings: [string, string, string, string] }[] = [
  { id: "Q257580", readings: ["A farewell to the age of sail: an old hero of Trafalgar towed by a little steam tug to be broken up.", "A celebration of steam power sweeping away outdated warships.", "A record of the Battle of Trafalgar at sunset.", "A calm harbour at dawn, painted for its light alone, with no story in it."] },
  { id: "Q2366825", readings: ["A quiet hymn to the ordinary working countryside Constable knew from boyhood.", "A protest against the poverty of farm labourers.", "An allegory of the harvest of souls at the Last Judgement.", "A scene from a pastoral poem by Wordsworth."] },
  { id: "Q1065493", readings: ["Ophelia drifting to her death in Hamlet, among flowers that stand for grief, love and lost innocence.", "The model resting in a cool stream on a summer afternoon.", "The Lady of Shalott floating down the river to Camelot.", "A saint in ecstasy, painted for a chapel."] },
  { id: "Q2339059", readings: ["The thrill and menace of the new railway age, dissolving in rain, steam and speed.", "An advertisement commissioned by the Great Western Railway.", "A railway accident at night, painted as a news picture.", "A careful engineering portrait of a locomotive."] },
  { id: "x-art-the-lady-of-shalott", readings: ["The Lady leaves her tower for life and love, and her curse carries her to her death.", "A bride sailing to her wedding in Camelot.", "Ophelia, drowned in Hamlet, painted on a lake.", "A celebration of the knights of the Round Table."] },
  { id: "Q1167796", readings: ["Science as a drama of wonder and cruelty: everyone watches as a bird's life hangs on the experiment.", "A satire mocking scientists as frauds.", "A family praying around a sick pet.", "A religious scene of resurrection by candlelight."] },
  { id: "Q604761", readings: ["A dazzling costume portrait in homage to Van Dyck, and a show of what blue can do.", "The young Prince of Wales in his coronation robes.", "A melancholy study of a dying child.", "A page boy at a royal wedding."] },
  { id: "Q1619527", readings: ["A couple painted with the land they own: a portrait of property as much as of people.", "Two lovers eloping across the fields.", "A satire of idle country labourers.", "A hunting scene with the hunt left out."] },
  { id: "Q2317837", readings: ["A dream given a body: an incubus on a sleeper's chest, fear and desire in one image.", "A scene from Macbeth.", "An illustration for a medical book on sleep.", "A church warning against witchcraft."] },
  { id: "Q846213", readings: ["Summer sleep in a classical pose, beauty for its own sake, with a poisonous oleander hinting that sleep and death are close.", "A portrait of a Spanish dancer resting between performances.", "A memorial to a woman drowned at sea.", "An allegory of the British Empire at its height."] },
  { id: "Q987711", readings: ["Post-war horror: screaming creatures in an empty room, the Crucifixion with no hope left in it.", "Studies for a church altarpiece.", "Monsters from Greek legend for a children's book.", "A celebration of victory in 1944."] },
  { id: "x-art-girl-with-balloon", readings: ["Love and hope slipping out of reach, or just within it, depending on how you look.", "An advertisement for a toy shop.", "A child's birthday party, painted as a joke.", "A protest against air pollution."] },
  { id: "Q208460", readings: ["A warning about a state that controls truth, language and memory itself.", "A love story set in London during the Blitz.", "A society kept happy and docile with pleasure and drugs.", "A prediction, made in good faith, of Britain in the year 1984."] },
  { id: "Q1396889", readings: ["A fable of a revolution betrayed: the Russian Revolution turning into a new tyranny.", "A children's story about life on a farm.", "An argument for vegetarianism.", "A satire of the English aristocracy and its hunting."] },
  { id: "Q150827", readings: ["A maker who abandons what he made: the responsibilities of science and the loneliness of the rejected.", "A warning against grave-robbing.", "A tale of a creature evil from birth.", "A celebration of science triumphing over death."] },
  { id: "Q170583", readings: ["First impressions are wrong: two proud people learn to see each other, in a world where marriage is money.", "A satire of the army officers stationed in Meryton.", "A romance in which love conquers class with no irony at all.", "The tragedy of a doomed elopement."] },
  { id: "Q202975", readings: ["A love so fierce it destroys, passed down like an inheritance through two generations.", "A gentle courtship comedy on the moors.", "A ghost story with no love in it.", "A governess who marries her employer."] },
  { id: "Q182961", readings: ["A poor, plain woman insists on her own worth and equality, in love and in conscience.", "A gothic horror about a haunted house.", "A comedy of manners set in Bath.", "A woman who gives up everything for the man she loves."] },
  { id: "Q62879", readings: ["A miser reformed: generosity, and the duty of the comfortable to the poor.", "A ghost story with no moral to it.", "A celebration of Victorian industry and thrift.", "A children's tale about Father Christmas."] },
  { id: "Q92640", readings: ["Nonsense with its own logic: a child keeps her head in a world of absurd grown-ups.", "A record of a drug-fuelled dream.", "A coded history of the Crimean War.", "A moral tale warning children not to wander off."] },
  { id: "Q82464", readings: ["Beauty and pleasure without conscience: the portrait carries the sins the face never shows.", "A biography of a Victorian painter.", "A detective story set in London's opium dens.", "A celebration of eternal youth."] },
  { id: "Q41542", readings: ["Victorian fears of the foreign, of desire and of disease, fought off with modern methods.", "A biography of Vlad the Impaler.", "A love story with a misunderstood hero.", "A comic novel about a Transylvanian count in London society."] },
  { id: "Q74287", readings: ["A homely person discovers his courage, and finds that greed spoils even a dragon's gold.", "A thinly veiled account of the Second World War.", "A satire of English bureaucracy.", "The tragedy of a king's fall."] },
  { id: "Q185118", readings: ["A boy's adventure in which the most charming man aboard is the pirate.", "A true account of Captain Kidd's treasure.", "A satire of the Royal Navy.", "A tale of a castaway surviving alone."] },
  { id: "Q6511", readings: ["One ordinary day in Dublin told as an epic: Homer's Odyssey in a single walk round the city.", "A retelling of Homer set in ancient Greece.", "A sea adventure in the Mediterranean.", "A political manifesto for Irish independence."] },
  { id: "Q191949", readings: ["A society kept content with pleasure, drugs and comfort, and robbed of its freedom by them.", "A society kept down by fear and constant surveillance.", "A utopia to aim for.", "A colonial adventure in the South Seas."] },
  { id: "Q41567", readings: ["A mind that thinks too much to act: grief, doubt and a son's revenge.", "A comedy of mistaken identity at court.", "A thane pushed by his wife's ambition to murder.", "A history of the Danish royal line."] },
  { id: "Q130283", readings: ["Ambition, once let loose, devours the soul and the kingdom.", "A husband driven to jealousy by a false friend.", "A prince who cannot bring himself to avenge his father.", "A comedy about three witches."] },
  { id: "Q181598", readings: ["An old king mistakes flattery for love, loses everything, and learns too late.", "A king who conquers France.", "A comedy about a king who divides his land fairly.", "A Roman general betrayed by Rome."] },
  { id: "Q83186", readings: ["Young love destroyed by its elders' feud and by its own haste.", "A comedy of two lovers who end up married.", "A history of an Italian civil war.", "A warning against duelling, with no love in it."] },
  { id: "Q303508", readings: ["The astrological characters of the planets in sound: Mars brings war, Jupiter jollity, Saturn old age.", "An astronomer's description of the solar system.", "Music written for a science-fiction film.", "A requiem for the dead of the Great War."] },
  { id: "Q83875934", readings: ["A bird rising into the sky, and with it a vision of the English countryside on the eve of war.", "A battle piece for full orchestra.", "A hymn for a coronation.", "A dance for a royal ball."] },
  { id: "Q934028", readings: ["Musical portraits of Elgar's friends: each variation is one of them, his wife included.", "A code hiding military secrets.", "A tribute to Queen Victoria's jubilee.", "Variations on a well-known church hymn."] },
  { id: "Q207732", readings: ["The Christian story from prophecy to resurrection, written for the concert hall rather than the church service.", "An opera about a Roman emperor.", "A coronation anthem for George II.", "A requiem for Handel's patron."] },
  { id: "Q278596", readings: ["Music for the King's barge on the Thames, made to be played in the open air.", "A storm at sea, painted in sound.", "Music for a royal fireworks display.", "A cantata for a church service."] },
  { id: "Q489607", readings: ["Blake's question whether Christ once walked in England, and a vow to build a better country here.", "A hymn about the holy city in the Middle East and nowhere else.", "A military march from the Great War.", "A song in praise of the mills of the Industrial Revolution."] },
  { id: "Q103474", readings: ["Humanity's great leaps, from bone to spaceship to something beyond, nudged by an unknown intelligence.", "A documentary about the Apollo programme.", "A thriller about a computer that wants to rule the world, and nothing more.", "A comedy about astronauts."] },
  { id: "Q228186", readings: ["A man who becomes a legend in the desert, and loses himself in it.", "A straightforward hero's tale of a British victory.", "A romance between an officer and a desert princess.", "A documentary about the Arab Revolt."] },
  { id: "Q103569", readings: ["Horror in the dark of space, where the crew is expendable to the company that sent them.", "A hopeful story of first contact.", "A war film about space marines.", "A comedy about a ship's cat."] },
  { id: "x-architecture-st-paul-s-cathedral", readings: ["Wren’s answer to the Great Fire: a classical dome rising over the rebuilt City, finished in one architect’s lifetime.", "A Gothic cathedral completed in the Middle Ages.", "A royal palace turned into a church.", "A Victorian copy of St Peter’s in Rome."] },
  { id: "x-architecture-the-crystal-palace", readings: ["A vast greenhouse of iron and glass, put up in months to show the world’s industry at the Great Exhibition.", "A winter garden built for Queen Victoria alone.", "A railway terminus for south London.", "A cathedral of the Gothic Revival."] },
  { id: "x-architecture-the-palace-of-westminster", readings: ["Parliament rebuilt after the fire of 1834 in a Gothic style meant to look ancient and English.", "A medieval palace unchanged since the Normans.", "A classical temple of democracy modelled on Athens.", "A royal residence where the monarch still lives."] },
  { id: "x-architecture-the-barbican-estate", readings: ["A post-war city within the City: concrete towers, terraces and an arts centre on a bombed site.", "A Roman fort restored as a museum.", "Victorian slums kept as offices.", "A Gothic college for the City’s guilds."] },
  { id: "Q160060", readings: ["A king's struggle with his stammer, and a friendship across the lines of class.", "The story of Edward VIII's abdication from his side.", "A war film about Churchill's speeches.", "A comedy about a speech therapist who becomes king."] },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The works players may guess: the well-known part of the deck, plus every work that can be in the parcel. */
export function guessable(deck: Card[]): Card[] {
  const ids = new Set(MYSTERIES.map((m) => m.id));
  return deck.filter((c) => c.kind !== "history" && (c.fame >= 50 || ids.has(c.id)));
}

/** Today's parcel. The list is walked in a shuffled order that repeats only after every work has had its day. */
export function mysteryFor(deck: Card[], date: string) {
  const byId = new Map(deck.map((c) => [c.id, c]));
  const list = MYSTERIES.filter((m) => byId.has(m.id));
  const n = folioNumber(date) - 1;
  const round = Math.floor(n / list.length);
  const rnd = mulberry32(0x5eed + round * 7919);
  const order = list.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const m = list[order[((n % list.length) + list.length) % list.length]];
  // the readings, in an order fixed for the day; `right` is where the agreed reading landed
  const r2 = mulberry32(0xbead + n);
  const idx = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(r2() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { card: byId.get(m.id) as Card, readings: idx.map((i) => m.readings[i]), right: idx.indexOf(0) };
}

export type Heat = "hit" | "warm" | "cold";
export interface Feedback {
  id: string;
  kind: Heat;
  year: Heat;
  /** where the hidden year lies from this guess */
  dir: "later" | "earlier" | "same";
  maker: Heat;
  hit: boolean;
}

const sameMaker = (a: string, b: string) => {
  const split = (s: string) => s.split(/\s*(?:&|,| and )\s*/).map((x) => x.trim().toLowerCase());
  const A = split(a);
  return split(b).some((x) => A.includes(x));
};

export function feedback(guess: Card, target: Card): Feedback {
  const hit = guess.id === target.id;
  const dy = target.year - guess.year;
  return {
    id: guess.id,
    hit,
    kind: guess.kind === target.kind ? "hit" : "cold",
    year: dy === 0 ? "hit" : Math.abs(dy) <= WARM_YEARS ? "warm" : "cold",
    dir: dy > 0 ? "later" : dy < 0 ? "earlier" : "same",
    maker: hit || sameMaker(guess.creator, target.creator) ? "hit" : "cold",
  };
}

/** What Miss Wren lets slip as the guesses go wrong. */
export function clues(target: Card, wrong: number): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (wrong >= 2) out.push({ label: "THE DECADE", value: `${Math.floor(target.year / 10) * 10}s` });
  if (wrong >= 4)
    out.push({
      label: "THE MAKER'S INITIALS",
      value: target.creator
        .split(/\s*(?:&|,| and )\s*/)[0]
        .split(/\s+/)
        .map((w) => w[0])
        .join(". ") + ".",
    });
  return out;
}

/** What the guesses so far have proved: the kind, and the years the work must lie between. */
export function deduced(target: Card, guesses: Card[]) {
  let lo = -Infinity;
  let hi = Infinity;
  let kind: Kind | null = null;
  const notKinds = new Set<Kind>();
  for (const g of guesses) {
    if (g.id === target.id) return { lo: target.year, hi: target.year, kind: target.kind, notKinds };
    if (g.kind === target.kind) kind = target.kind;
    else notKinds.add(g.kind);
    if (target.year > g.year) lo = Math.max(lo, g.year);
    else if (target.year < g.year) hi = Math.min(hi, g.year);
    else {
      lo = hi = g.year;
    }
  }
  return { lo, hi, kind, notKinds };
}

export interface MysteryMoves {
  guesses: string[];
  /** index into the day's shuffled readings, or null when the player left it */
  reading: number | null;
}
export interface MysteryOutcome {
  valid: boolean;
  reason?: string;
  points: number;
  solved: boolean;
  tries: number;
  readingRight: boolean | null;
  rows: Feedback[];
}

/** Replays a day's moves and scores them. */
export function scoreMystery(deck: Card[], date: string, moves: MysteryMoves): MysteryOutcome {
  const { card: target, right } = mysteryFor(deck, date);
  const out: MysteryOutcome = { valid: true, points: 0, solved: false, tries: 0, readingRight: null, rows: [] };
  const fail = (reason: string): MysteryOutcome => ({ ...out, valid: false, reason });
  if (!moves || !Array.isArray(moves.guesses) || moves.guesses.length > MAX_GUESSES) return fail("Too many guesses.");
  const pool = new Map(guessable(deck).map((c) => [c.id, c]));
  const seen = new Set<string>();
  for (const id of moves.guesses) {
    if (out.solved) return fail("A guess came after the parcel was opened.");
    const g = typeof id === "string" ? pool.get(id) : undefined;
    if (!g) return fail("No such work in the catalogue.");
    if (seen.has(id)) return fail("The same guess twice.");
    seen.add(id);
    const f = feedback(g, target);
    out.rows.push(f);
    out.tries++;
    if (f.hit) {
      out.solved = true;
      out.points += POINTS[out.tries - 1];
    }
  }
  const opened = out.solved || out.tries === MAX_GUESSES;
  if (moves.reading !== null && moves.reading !== undefined) {
    if (!opened) return fail("The reading comes after the parcel is opened.");
    if (!Number.isInteger(moves.reading) || moves.reading < 0 || moves.reading > 3) return fail("No such reading.");
    out.readingRight = moves.reading === right;
    if (out.readingRight) out.points += READING_POINTS;
  }
  return out;
}

/** "Better than 99% of keepers": the share of today's other players who scored less, or null when too few have played. */
export function betterThan(rank?: number, total?: number): number | null {
  if (!rank || !total || total < 3) return null;
  return Math.max(0, Math.min(99, Math.floor(((total - rank) / total) * 100)));
}

/** Text for sharing a result, in the spirit of Wordle: one row per guess, kind · year · maker. */
export function shareMystery(date: string, o: Pick<MysteryOutcome, "points" | "solved" | "tries" | "rows">, better: number | null, url?: string) {
  const sq = (h: Heat) => (h === "hit" ? "🟩" : h === "warm" ? "🟨" : "⬛");
  return [
    `Miss Wren’s Daily Folio No. ${folioNumber(date)}`,
    `${o.solved ? o.tries : "X"}/${MAX_GUESSES} · ${o.points.toLocaleString("en-GB")} points`,
    ...o.rows.map((r) => `${sq(r.kind)}${sq(r.year)}${sq(r.maker)}`),
    better !== null ? `Better than ${better}% of keepers` : "",
    url ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}
