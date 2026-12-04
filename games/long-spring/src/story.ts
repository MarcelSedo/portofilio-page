/**
 * The story of The Long Spring: the prologue, Brigid's memories (twelve chapters in four lands), the ending,
 * and the generators for the names of villages and their people.
 * Everything a player reads in the mission lives here, so it can be rewritten without touching the game.
 */

export const HEROINE = "Brigid";
/** her youngest; the name is only learned near the end */
export const CHILD = "Áine";

export const PROLOGUE: string[] = [
  `The year forgot its turning,
the hawthorn kept its white;
the kings grew fat on all it gave,
and hungered in the night.`,
  `They dug beneath the oldest roots
and woke what lay below;
it turned them inside out; and I
lay broken far below.`,
  `The land took up what I had been
and gave me roots and rain:
so ride, and win back what is left,
ere dark takes all again.`,
];

/** the kinds of place Brigid can heal, as the codex explains them */
export const VILLAGE_KINDS = {
  hamlet: {
    name: "The Hamlet",
    souls: 1,
    short: "One soul",
    text: "A cottage on the way, alone. One soul, for one of your hearts. Ride past, and the rot takes it: it comes after you as a monster.",
  },
  village: {
    name: "The Village",
    souls: 2,
    short: "Two souls",
    text: "Where the road forks, one way leads to a village: two souls, a step closer to the gate. It costs a heart.",
  },
  glade: {
    name: "The Glade",
    souls: 0,
    short: "The land itself",
    text: "The other way leads to a glade choked by the rot. No souls, and it asks no heart. Heal it, and the animals come back: one walks with you, and the land gives you back a memory. Its creatures lead the villagers away into the woods: not saved, but not lost.",
  },
} as const;
export type VillageKind = keyof typeof VILLAGE_KINDS;
/** souls a place gives: 1, 2 or none */
export type VillageSize = 0 | 1 | 2;

export const RULES: string[] = [
  "Each chapter is a memory and a stretch of the road. It starts grey; ride each third of it well, and a third of its picture comes back in colour.",
  "Each chapter asks something else: follow a ribbon, dance with the trees and your animal friends, give hearts in the graveyard, trap what follows, bring it down with the bow, cut the penned beasts free with the sword, fight with the runes, ride the runes in the grass, round up the sheep, wake the black cores so spring comes back, and weave a wreath. The first six each use what the one before gave back. A small voice says what it wants of you, and the card tells you how.",
  "Some stand by the road, half taken by the rot. Ride through their ring to give them a heart, or ride on: those you pass by come after you.",
  "Runes help you through the land. Fall, and you rise again at the start of the chapter. At the end of the road, the golden gate.",
];

export type Memory = {
  land: number; title: string; sign: string; text: string;
  /** the picture in /public/long-spring/memories */
  pic: string;
  /** the three parts of the moment, one for each third of the chapter (the picture colours a third at a time) */
  pieces: [string, string, string];
  /** what is different in this chapter (the rest ride as usual: a third for each stretch ridden without losing a heart) */
  rule?: ChapterRule;
  /** the place on the road where it happened, which blooms when it is remembered */
  place?: ChapterPlace;
  /** how many the task asks here, when not the usual (RULE_NEED) */
  need?: number;
  /** no weapons in this memory (the land keeps them at its edge) */
  unarmed?: boolean;
  /** a fight that only counts what falls to this (the bow's chapter: arrows) */
  by?: "arrow";
  /** rune-stones laid along the road, so the runes just learnt can be used */
  runes?: number;
  /** what the small voice says as the chapter begins: the land, speaking through her daughter */
  aine?: string;
  /** the last ride: the Colossus hunts her down the ribbon's road */
  last?: boolean;
  /** a crossroads: the same moment seen wide, by the land (the rot, the wells, the willow, the larks, the river) */
  earth?: { text: string; pic: string };
  /** a picture to show while this face's own picture is not there yet */
  fallback?: string;
};
/** the two faces of a crossroads memory: hers, or the land's (a heart given to the land heals it) */
export type Face = "her" | "land";
/** chapters 2, 5, 8, 10 and 12: the road parts at the end of each */
/** the crossroads: late, when she knows who she was (chapters 8, 10 and 12) */
export const CROSSROADS = [7, 9, 11];
/**
 * ribbon: follow Áine's ribbon; dance: the trees of the hall step to the drum;
 * count: three small lights (the children) ride behind you, and nothing may take them;
 * trap / bloom / rescue / give / rune / fight / herd / wreath: the chapter asks for so many of something (RULE_NEED);
 * rune: runes cast; ward: runes drawn stroke by stroke on black stones (no fighting); herd: sheep rounded up as they dodge and run; wreath: flowers woven in the order shown
 */
export type ChapterRule = "ribbon" | "dance" | "count" | "trap" | "bloom" | "rescue" | "give" | "rune" | "fight" | "quiet" | "flee" | "herd" | "wreath" | "ward";
/** what the whole chapter asks, for the rules that count something: how many of what */
export const RULE_NEED: Partial<Record<ChapterRule, number>> = { trap: 5, bloom: 10, rescue: 3, give: 5, rune: 3, fight: 6, quiet: 12, herd: 14, wreath: 12, ward: 4 };
/** how many of each the chapter brings along the way (a few more than it asks for) */
export const RULE_SPAWN: Partial<Record<ChapterRule, number>> = { trap: 11, bloom: 12, rescue: 6, give: 7, rune: 5, fight: 9, quiet: 12, herd: 20, wreath: 24, ward: 7 };
export type ChapterPlace = "thorn" | "hall" | "door" | "stone" | "riverTree" | "fire";

/**
 * Brigid's memories: twelve chapters of the mission, in four lands (2, 4, 4, 2). Two of them hold two moments each:
 * the hall, and the counting after it; the flight to the sea, and the bridge where it ended.
 * Each one is a moment of the old world; win it back and that place stays in the world.
 * `sign` is what she sees on the road that brings it back.
 */
export const MEMORIES: Memory[] = [
  // Before
  { land: 0, title: "The ribbon", pic: "01-ribbon", rule: "ribbon", place: "riverTree", aine: "Follow my ribbon, Mama. Where it bends, they can’t.", pieces: ["the green silk", "the wind in the field", "her mother's hands"],
    sign: "A green ribbon flutters on a thorn.", text: `My mother tied a ribbon green
of river-weed and grass:
a girl who wears the field, she said,
goes where the wild things pass.` },
  { land: 0, title: "The hall", pic: "02-hall", rule: "dance", place: "fire", aine: "Listen, the trees are dancing! And your friends came too: the hare, the fox, the deer. Dance with them, Mama.", pieces: ["the music", "the dancers", "the fire"],
    sign: "Somewhere, someone hums a dance tune.", text: `A king came to my hall of trees,
its rafters living wood;
we danced until the petals fell.
I thought we always would.

One. I had one. I cannot hear
her name, not yet, not now;
I only hear the cradle-song
I sang beneath the bough.`,
    earth: { pic: "03-counting-earth", text: `Behind the hall a spring ran clear
where one small daughter played.
The land was counting even then
each well, as it decayed.` } },
  // The hunger
  { land: 1, title: "Never again", pic: "04-never-again", rule: "give", need: 6, unarmed: true, aine: "They are so cold here, Mama. Give them your heart, the way you gave it to him.", pieces: ["the candles", "the grave in the snow", "his vow"],
    sign: "Two candles burn in the snow.", text: `His mother died at winter’s end.
My king knelt in the snow,
and knew that he would die like her,
as all the living go.
He swore he’d never die like that,
and something heard, below.` },
  { land: 1, title: "The cup", pic: "05-cup", rule: "trap", aine: "Something comes up after the cup. Catch it, Mama. Don’t let it near.", pieces: ["the knife", "the black cup", "his eyes"],
    sign: "A cracked black cup stands on a stone.", text: `He took a knife, he took a cup,
he went below the light.
He begged it not to let him die;
it filled the cup with night.
He climbed back up, and something looked
out of his eyes all night.` },
  { land: 1, title: "The first blossom", pic: "06-first-blossom", rule: "fight", need: 5, by: "arrow", aine: "Your bow is singing again. Let it sing at what hunts us.", pieces: ["the falling petal", "the bare earth", "the hundred springs"],
    sign: "Petals lie on bare black earth.", text: `A blossom fell, the first to fall
in a hundred years of spring;
and where it fell, the earth was bare,
and did not grow a thing.`,
    earth: { pic: "06-first-blossom-earth", text: `The willow by the ford was pierced
by something from below;
it drank the black up through its roots
so blossoms could not grow.` } },
  { land: 1, title: "The voice below", pic: "07-voice-below", rule: "rescue", aine: "Can you hear them in their pens? They’re frightened. Cut them free, Mama.", pieces: ["the growling dog", "the mouth in the floor", "her name, in his voice"],
    sign: "A dog growls at the ground.", text: `A voice came up through root and stone
and said my name, his way,
the way he said it every dawn.
He’d gone. It meant to stay.` },
  // The turning
  { land: 2, title: "Too many teeth", pic: "08-teeth", rule: "fight", need: 6, runes: 4, aine: "So many teeth. But you remember the old signs now. Fight, Mama, and I’ll keep the light.", pieces: ["the long table", "the raw meat", "the teeth"],
    sign: "Bread lies untouched on a table.", text: `The lords stopped eating bread. They ate
the meat raw from the bone,
and laughed across the table, and
their teeth were not their own.` },
  { land: 2, title: "Inside out", pic: "09-inside-out", rule: "ward", aine: "The sky is wrong. Draw the runes the way I light them, one after another.", pieces: ["the red sky", "the black sun", "the crooked houses"],
    sign: "The sky ahead is the wrong colour.", text: `One night the sky turned to the red
of what lies under skin;
and when it passed, the homes were full
of what had once been men.`,
    earth: { pic: "09-inside-out-earth", text: `The red night came to every glen,
not only to our door:
the larks fell burning on the heath,
and none sang any more.` } },
  { land: 2, title: "His eyes", pic: "10-eyes", rule: "herd", aine: "His eyes are on the sheep. Bring them home before he looks.", pieces: ["the sheep", "the wall", "his eyes"],
    sign: "Sheep huddle against a wall.", text: `He still was mostly him. And that
was the worst thing of all:
he watched our daughter like the sheep
are watched beyond the wall.` },
  { land: 2, title: "To see the sea", pic: "11-sea", rule: "bloom", aine: "I wanted to see the sea. Wake the black hearts in the rot, Mama, and the spring will run all the way there.", pieces: ["the whisper", "the broken bridge", "their hands"],
    sign: "Someone has drawn waves in the dust.", text: `I woke my daughter before dawn
and whispered: come with me.
We’re going on a journey, love.
We’re going to see the sea.

He found us at the bridge. We leapt.
Of all of it, the land
lets me keep one thing, only one:
that we were holding hands.`,
    earth: { pic: "12-bridge-earth", text: `The river carried what he'd done
down every glen and lea;
for rot goes where the water goes,
and water finds the sea.` } },
  // The ravine
  { land: 3, title: "Her name", pic: "13-her-name", rule: "wreath", aine: "Make me a wreath, Mama, the way you used to. The flowers will tell you the order.", pieces: ["the stream", "the ribbon", "her name"],
    sign: "A green ribbon drifts down a stream.", text: `Her name: I lost it in the stream
like ribbon from her hair.
I have it now. I’ll hold it tight.
Her name was ${CHILD}. There.` },
  { land: 3, title: "Where she went", pic: "14-fire", fallback: "14-tree", rule: "ribbon", last: true, aine: "Don’t look back. Follow my ribbon, all the way to the apple tree. I’m waiting there.", pieces: ["the blossom", "the ribbon in the branches", "the green of things"],
    sign: "An apple tree in blossom, alone in the rot.", text: `I followed where her ribbon went,
beyond the last of light,
and found her sitting by a fire
that never ends at night.`,
    earth: { pic: "14-tree", text: `The land could keep just one of us;
it chose, and it kept me,
and kept her in another way:
in every bud and tree.
Each spring I bring is ${CHILD}’s spring.
She’s in the green of things.` } },
];
/** chapters in each land: 2, 4, 4, 2 */
export const CHAPTERS = [0, 1, 2, 3].map((l) => MEMORIES.filter((m) => m.land === l).length);
/** how many of a land's memories must be won back before its gate opens: all but one */
export const NEED = CHAPTERS.map((n) => n - 1);
export const memoryPic = (i: number, face?: Face) => `/long-spring/memories/${face === "land" && MEMORIES[i].earth ? MEMORIES[i].earth!.pic : MEMORIES[i].pic}.webp`;
/** what to show while a face's picture is still missing */
export const memoryPicFallback = (i: number) => `/long-spring/memories/${MEMORIES[i].fallback ?? MEMORIES[i].pic}.webp`;
/** the verse of a memory as it was kept: her face (the default) or the land's */
export const verseOf = (i: number, face?: Face) => (face === "land" && MEMORIES[i].earth ? MEMORIES[i].earth!.text : MEMORIES[i].text);
/** whose road it was: more of the three crossroads kept as the land's than as hers (until all three are chosen, whichever leads; a tie is hers) */
export const earthPath = (faces: Partial<Record<number, Face>>) => {
  let land = 0;
  let her = 0;
  for (const i of CROSSROADS) {
    if (faces[i] === "land") land++;
    else if (faces[i] === "her") her++;
  }
  return land > her;
};


/**
 * How a memory reads the first time it comes back: in mist. A few of the longer words are hidden
 * (always the same ones) and the last two lines are missing. Found again, it comes back clear.
 */
export function mistOf(i: number): { text: string; hidden: number } {
  const lines = MEMORIES[i].text.split("\n");
  const keep = lines.length > 2 ? lines.length - 2 : lines.length;
  let n = 0;
  const shown = lines.slice(0, keep).map((line) =>
    line.replace(/[A-Za-zÁ’]{5,}/g, (w) => ((w.length * 7 + n++ * 3 + i) % 4 === 0 ? "░".repeat(Math.min(6, w.length - 1)) : w)),
  );
  return { text: shown.join("\n").replace(/\n+$/, ""), hidden: lines.filter(Boolean).length - shown.filter(Boolean).length };
}

export const LAND_CHAPTERS = ["Before", "The hunger", "The turning", "The ravine"];

export const ENDING: string[] = [
  `At the golden gate I left the elk
and walked the last alone;
one piece of heart was left to me,
and that one was my own.`,
  `Now let the heart I carried
go down into the ground;
where one red drop of me is lost,
let many more be found.`,
  `The spring broke open where I stood:
the orchards and the hall,
and ${CHILD} laughing in the light,
and those I carried, all.`,
];

/** the land's road, and the souls she saved turned the Colossus back into the man he was */
export const ENDING_TOGETHER: string[] = [
  `The souls I'd carried went in him
like light into a stone;
and what knelt there was not the beast:
a man. My man. My own.`,
  `He knelt, and would not lift his eyes,
and asked for nothing more.
I'd kept my anger all that road;
I laid it by the door.`,
  `Not in the world of living things,
but somewhere past the rain,
our daughter runs beneath the boughs,
and we are whole again.`,
];
/** her own road, with the souls saved: she keeps it all, the man comes back, and they leave the land as it is; the dark stirs */
export const ENDING_STRANGERS: string[] = [
  `I kept them all: the hall, the bridge,
the ribbon and the knife;
I kept the man who knelt at last
and asked me for his life.`,
  `We left the land as it was left,
the grey upon the hill;
he took my hand, and I took his.
I know him. Even still.`,
  `And something underneath the road
turned over in its sleep:
the dark we did not mend behind
is waking, slow and deep.`,
];
/** her own road, and too few souls: she has the truth, and nothing else; the dark spreads */
export const ENDING_LIMBO: string[] = [
  `I kept the truth. I kept it all,
each name and every scar;
I know the hall, I know the sea,
I know what my hands are.`,
  `But none came with me through the gate,
no king, no child, no friend;
I carry all twelve memories
along a road with no end.`,
  `Behind me, where I would not heal,
the dark goes out like ink,
and every field I did not save
lies deeper than I think.`,
];
export type EndingId = "together" | "alone" | "strangers" | "limbo";
/** the four ends of the road: the land's road or hers (the five crossroads), and enough souls saved or not */
export const ENDINGS: Record<EndingId, { name: string; hint: string; pic: string; alt: string; verses: () => string[] }> = {
  together: {
    name: "Spring, and together",
    hint: "Most crossroads given to the land, and at least one soul more saved than lost.",
    pic: "/long-spring/ending-together.webp",
    alt: "Brigid and her king beneath a blossoming tree, their daughter running in the light.",
    verses: () => ENDING_TOGETHER,
  },
  alone: {
    name: "Spring, without them",
    hint: "Most crossroads given to the land; too few souls saved. Áine is in the wind and the rivers.",
    pic: "/long-spring/ending-alone.webp",
    alt: "Brigid on her elk at the edge of the wood, looking out at a spring sunrise.",
    verses: () => ENDING,
  },
  strangers: {
    name: "Together, into the dark",
    hint: "Most crossroads kept as hers, and at least one soul more saved than lost.",
    pic: "/long-spring/ending-strangers.webp",
    alt: "Two figures walking side by side along a grey road, under a sky without sun.",
    verses: () => ENDING_STRANGERS,
  },
  limbo: {
    name: "Alone with the truth",
    hint: "Most crossroads kept as hers, and too few souls saved.",
    pic: "/long-spring/ending-limbo.webp",
    alt: "Brigid's face in a grey mist, the memories drifting away from her in pale bubbles.",
    verses: () => ENDING_LIMBO,
  },
};
/** land: the land's road (most crossroads given to the land); redeemed: at least one soul more saved than lost */
export const endingOf = (land: boolean, redeemed: boolean): EndingId => (land ? (redeemed ? "together" : "alone") : redeemed ? "strangers" : "limbo");
/** how many more souls she must have saved than lost for the other ending */
export const REDEEM_AT = 1;

/* ---------------- names: there must never be too few ---------------- */

const PRE = [
  "Ash", "Oak", "Thorn", "Wen", "Brack", "Hazel", "Stan", "Mere", "Holly", "Brad", "Elm", "Wil", "Lark", "Fern", "Rook", "Bourne", "Kings",
  "Saxon", "Tad", "Haw", "Wych", "Comb", "Shep", "Moor", "Stone", "Brook", "Black", "White", "Red", "Cold", "Willow", "Apple", "Barrow",
  "Lin", "Ox", "Wood", "Ivy", "Sedge", "Hart", "Fox",
];
const SUF = [
  "combe", "ford", "ley", "ton", "well", "bury", "stow", "wick", "ham", "by", "field", "thorpe", "den", "hurst", "brook", "cote", "wold",
  "mere", "stead", "bridge", "ridge", "worth", "hope", "low",
];
const MOD = ["", "", "", "", "", "Upper ", "Lower ", "Little ", "Long ", "Great ", "Nether "];
const GIVEN = [
  "Niamh", "Eamon", "Cormac", "Aoife", "Ciarán", "Bridie", "Orla", "Fergus", "Ruairí", "Siobhán", "Tadhg", "Nuala", "Declan", "Mairéad",
  "Rónán", "Eileen", "Peadar", "Gráinne", "Colm", "Saoirse", "Edith", "Alfred", "Hilda", "Oswin", "Wynn", "Godric", "Elsie", "Mabel", "Tom",
  "Agnes", "Walter", "Rose", "Will", "Martha", "Hal", "Ada", "Bryn", "Ellen", "Owain", "Meg", "Jack", "Ida", "Ned", "Ivy", "Seán", "Una",
];
const WHO = [
  "the weaver", "who keeps bees", "the smith's boy", "the miller's widow", "the shepherd", "who mends nets", "the midwife", "the thatcher",
  "the well-keeper's girl", "the cooper", "who sings at wakes", "the herb-woman", "the blind fiddler", "the ferryman's son", "the swineherd",
  "the hedge-layer", "the baker", "the orphan", "the old soldier", "who counts the stars", "the potter", "the reeve's daughter", "the gravedigger",
  "the goose-girl", "the carter", "the schoolmistress", "the charcoal-burner", "the twins' mother", "the apple-picker", "the tinker",
];

export const LINES = [
  "We hid in the well for three days. Then we heard you.",
  "My mother said spring would come back on an elk. I didn't believe her.",
  "We'll plant again. We kept the seed dry.",
  "Take this. We've nothing else worth giving.",
  "The beasts went round us like water round a stone.",
  "Will it hold? The light, I mean. Will it hold?",
  "Tell the others in the valley. Tell them it can be done.",
  "I counted the monsters at night. Last night there were fewer.",
  "The bees came back this morning.",
  "You look tired, lady. Sit a moment. No? Then go well.",
  "We'll remember your face. We'll carve it on the door.",
  "The children are singing again. I'd forgotten the words.",
  "The well tastes sweet. It hasn't tasted sweet in years.",
  "I thought we were the last. We weren't the last, were we?",
];

/** a little deterministic randomness, so a village keeps its name */
function pick<T>(list: readonly T[], r: () => number) {
  return list[Math.floor(r() * list.length)];
}

export function villageName(r: () => number) {
  const p = pick(PRE, r);
  let s = pick(SUF, r);
  if (p.toLowerCase().endsWith(s[0])) s = pick(SUF, r);
  return `${pick(MOD, r)}${p}${s}`;
}

export function personName(r: () => number) {
  return `${pick(GIVEN, r)} ${pick(WHO, r)}`;
}

export function line(r: () => number) {
  return pick(LINES, r);
}

export type GiftId = "sword" | "bow" | "traps" | "rune" | "hound" | "raven" | "doe" | "heart";
export const GIFTS: { id: GiftId; weight: number; text: string }[] = [
  { id: "sword", weight: 22, text: "an old sword" },
  { id: "bow", weight: 22, text: "a bow and five arrows" },
  { id: "traps", weight: 18, text: "two root traps" },
  { id: "rune", weight: 12, text: "a rune-stone" },
  { id: "hound", weight: 5, text: "a hound, who follows you" },
  { id: "raven", weight: 5, text: "a raven, who flies with you" },
  { id: "doe", weight: 5, text: "a white doe, who runs with you" },
  { id: "heart", weight: 11, text: "a heart (a healer's gift)" },
];
export function gift(r: () => number): (typeof GIFTS)[number] {
  const total = GIFTS.reduce((s, g) => s + g.weight, 0);
  let roll = r() * total;
  for (const g of GIFTS) if ((roll -= g.weight) < 0) return g;
  return GIFTS[0];
}
