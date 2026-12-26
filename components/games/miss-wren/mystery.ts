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
  // --- works by women
  { id: "Q1334940", readings: ["A nameless second wife fights a dead woman for a house, a husband and a self.", "A ghost story in which Rebecca's spirit walks at Manderley.", "A comedy about a housekeeper who runs her employers.", "A happy romance spoiled only by the weather."] },
  { id: "Q313129", readings: ["Large hopes in a small town: good people changed by marriage, money and what the neighbours think.", "A murder mystery in a provincial bank.", "A celebration of the coming of the railway.", "A satire in which every clergyman is a villain."] },
  { id: "Q752584", readings: ["One June day and a lifetime of memory, with the war still going on inside those who came back.", "A guide to giving a successful party.", "A love story that ends in a second wedding.", "A political novel about a prime minister's wife."] },
  { id: "Q1204366", readings: ["To write, a woman needs money and a door that locks; talent was never what was missing.", "Advice on decorating a London flat.", "An argument that men and women should live apart.", "The diary of a student at Oxford."] },
  { id: "Q472194", readings: ["Neglected children and a neglected garden bring each other back to life.", "A warning against trespassing.", "A tale of treasure buried under a rose bed.", "A ghost story about a crying child who is not there."] },
  { id: "Q580463", readings: ["The pull of a forbidden garden: disobedience is thrilling, frightening and sends you to bed.", "A plea for better fences.", "A fable in which the farmer learns kindness.", "A story about sharing food with the poor."] },
  { id: "Q300646", readings: ["Women are not born weak but taught to be so: give them the same education, and see.", "A demand that women rule instead of men.", "A handbook of manners for young ladies.", "A defence of the French king."] },
  { id: "x-book-goblin-market", readings: ["Temptation and rescue: one sister falls to the goblins' fruit, and the other's love buys her back.", "A nursery rhyme about a village fair.", "A complaint about the price of fruit.", "A tale in which goblins turn out to be friends."] },
  { id: "x-book-the-bloody-chamber", readings: ["Old fairy tales retold so that the girl, the beast and desire all answer back.", "A history of torture in France.", "Bedtime stories for small children.", "A detective novel set in a castle."] },
  { id: "x-book-mary-poppins", readings: ["Magic arrives strict, on time and unexplained, and leaves when the wind changes.", "A manual for training nannies.", "A tragedy about children left alone.", "A satire of the Bank of England."] },
  { id: "x-art-scotland-forever", readings: ["The rush and terror of a charge, seen from in front, as if the horses were coming at us.", "A record of a parade before the Queen.", "A cavalry retreat, painted as a disgrace.", "A race meeting in the Highlands."] },
  { id: "x-art-nameless-and-friendless", readings: ["A woman artist with no name and no protector tries to sell her work in a shop full of men.", "A customer returning a forged painting.", "A widow buying a portrait of her husband.", "A thief caught by a dealer."] },
  { id: "x-art-house", readings: ["The inside of a lost terraced home, cast in concrete: a monument to ordinary lives.", "A prototype for cheap new housing.", "A bunker left over from the war.", "A joke about estate agents."] },
  { id: "x-art-ruby-loftus-screwing-a-breech-ring", readings: ["A young woman's skill at a man's job, painted as seriously as any general.", "A protest against factory work.", "A seamstress making uniforms.", "An advertisement for machine oil."] },
  { id: "x-art-my-bed", readings: ["A breakdown laid out as evidence: private shame shown in public, as a self-portrait.", "A display from a furniture shop.", "A copy of a hospital ward.", "A satire of untidy students."] },
  { id: "x-music-wuthering-heights", readings: ["Cathy's ghost at the window, begging to be let in from the cold.", "Heathcliff remembering his childhood.", "A holiday song about the Yorkshire moors.", "A wife leaving her husband for good."] },
  { id: "Q56043480", readings: ["If two lovers could swap places, they might at last understand each other.", "A song about training for a race.", "A prayer for rain.", "A soldier's farewell."] },
  { id: "Q156670", readings: ["Grief for a man who went back to his old love, with sixties soul for mourning clothes.", "A song about the London blackout.", "A happy reunion.", "A complaint about fame."] },
  { id: "x-music-the-march-of-the-women", readings: ["A marching song for the vote: courage, comradeship and dawn on the way.", "A lament for soldiers' wives.", "A hymn for a royal wedding.", "A comic song about shopping."] },
  { id: "x-music-we-ll-meet-again", readings: ["A promise to those parted by war, made as if it were certain because it was not.", "A song about a business meeting.", "A farewell to a holiday romance.", "A boast that the war was already won."] },
  { id: "x-stage-a-taste-of-honey", readings: ["A working-class girl, a baby and a friend: love and family outside every rule of 1958.", "A comedy about bee-keeping.", "A drawing-room play about an inheritance.", "A thriller set in Salford docks."] },
  { id: "x-stage-the-mousetrap", readings: ["Snowed in with a murderer: anyone may be the killer, and nobody is quite who they say.", "A satire of country hotels, with no crime in it.", "A ghost story set in a nursery.", "A courtroom drama."] },
  { id: "x-stage-top-girls", readings: ["What does one woman's success cost the women left behind?", "A celebration of a fashion agency.", "A history play about Pope Joan alone.", "A comedy about schoolgirls."] },
  { id: "fleabag-2016", readings: ["Jokes to the camera as a way of hiding: grief and guilt behind the best line in the room.", "A cheerful comedy about running a café.", "A documentary about dating in London.", "A drama about a runaway priest."] },
  { id: "Q369492", readings: ["A girl between two sets of rules finds a way to play, and to stay a daughter.", "A biography of David Beckham.", "A film against professional football.", "A romance in which she gives the game up."] },
  { id: "x-book-the-railway-children", readings: ["A father vanishes, and three children keep hope on a railway line until he is given back.", "A campaign for safer level crossings.", "A holiday adventure in which nothing is really wrong.", "A history of the steam engine."] },
  { id: "x-book-bridget-jones-s-diary", readings: ["A comedy of trying to be perfect, and of being liked just as you are.", "A serious guide to losing weight.", "A tragedy about a woman who never marries.", "A thriller set in a publishing house."] },
  { id: "x-book-wolf-hall", readings: ["Tudor power seen from the shoulder of a blacksmith's son who learned how everything works.", "A love story told by Anne Boleyn.", "A portrait of Thomas More as a flawless saint.", "A tale of wolves in the north of England."] },
  { id: "Q775917", readings: ["A small creature survives on wit: he invents a monster, and then has to outface it.", "A warning never to go for a walk alone.", "A story in which the strongest animal wins.", "A lesson in cooking wild food."] },
  { id: "Q132269", readings: ["A girl who expects nothing is turned into an old woman, and finds she can say what she likes.", "A history of castle building.", "A cautionary tale against magic.", "A war story about a flying fortress."] },
  { id: "x-book-noughts-crosses", readings: ["Racism turned the other way round, so that nobody can look at it from outside.", "A story about a game played at school.", "A romance in which the families are soon friends.", "A vision of a future ruled by machines."] },
  { id: "x-music-all-things-bright-and-beautiful", readings: ["A hymn that teaches children to see a maker behind every small thing.", "A song to welcome the railway.", "A complaint about bad weather.", "A carol for Christmas morning."] },
  { id: "x-music-son-of-a-preacher-man", readings: ["A grown woman remembers, without regret, the one who taught her about love.", "A hymn asking for forgiveness.", "A father's advice to his son.", "A protest against the Church."] },
  { id: "x-music-downtown", readings: ["Loneliness has a cure, and it is lit by neon: the city as company.", "A warning about crime after dark.", "A farewell to village life.", "A song about missing the last train."] },
  { id: "x-art-the-roll-call", readings: ["The battle is over and what is left is counting: ordinary soldiers, exhausted, in the snow.", "A general receiving a medal.", "New recruits joining the army.", "A victory parade in London."] },
  { id: "x-art-cold-dark-matter-an-exploded-view", readings: ["A blown-up garden shed, stopped in mid-air: destruction turned into something like a universe.", "A design for a tidier shed.", "A model of a coal mine.", "A memorial to a lost gardener."] },
  { id: "x-art-self-portrait-with-nude", readings: ["A woman paints herself painting from life, which art schools had forbidden her to do.", "A portrait of two sisters at home.", "An advertisement for red jackets.", "An apology for modern art."] },
  { id: "x-film-gavin-stacey", readings: ["Love between two people turns out to be a treaty between two families and two countries.", "A satire of Welsh politics.", "A drama about a divorce.", "A thriller about a missing fishing trip."] },
  { id: "x-film-killing-eve", readings: ["The hunter and the hunted become each other's obsession, and duty has little to do with it.", "A documentary about MI6.", "A comedy about a wedding in Paris.", "A simple tale of justice done."] },
  { id: "x-stage-six", readings: ["Henry's wives take back the story: not one man's list, but six women with a band.", "A lecture on Tudor law.", "A tribute to Henry VIII.", "A contest that Jane Seymour wins."] },
  { id: "x-architecture-the-london-aquatics-centre", readings: ["A building that behaves like water: a roof that swells over the pools like a wave.", "A boat house for the Thames.", "A copy of a Roman bath.", "A warehouse, left plain to save money."] },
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

/** The works players may guess: the whole deck but the historical events. Only the famous ones are ever in the parcel. */
export function guessable(deck: Card[]): Card[] {
  return deck.filter((c) => c.kind !== "history");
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
