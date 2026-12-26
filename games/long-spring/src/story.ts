/**
 * The story of The Long Spring: the prologue, Brigid's memories (seven chapters in four lands), the ending,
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
  /** nothing hunts her here: a happy memory, only the task */
  calm?: boolean;
  /** a fight that only counts what falls to this (the bow's chapter: arrows) */
  by?: "arrow";
  /** rune-stones laid along the road, so the runes just learnt can be used */
  runes?: number;
  /** what the small voice says as the chapter begins: the land, speaking through her daughter */
  aine?: string;
  /** the last ride: the Colossus hunts her down the ribbon's road */
  last?: boolean;
  /** the same moment seen wide, by the land (the rot, the wells, the willow, the larks, the river): an extra page, open once the memory came back whole */
  earth?: { text: string; pic: string };
  /** her hands turned the wrong way round: left is right, up is down */
  mirror?: boolean;
  /** Áine rides behind her as a wisp with a ribbon: a crash, or a monster's touch, and she is taken */
  carry?: boolean;
  /** a picture to show while this face's own picture is not there yet */
  fallback?: string;
};
/** the two faces of a memory: hers, or the land's (the land's is an extra page, not a choice) */
export type Face = "her" | "land";
/** the road no longer parts: there are no crossroads (kept empty for old saves) */
export const CROSSROADS: number[] = [];
/**
 * ribbon: follow Áine's ribbon; dance: the trees of the hall step to the drum;
 * count: three small lights (the children) ride behind you, and nothing may take them;
 * trap / bloom / rescue / give / rune / fight / herd / wreath: the chapter asks for so many of something (RULE_NEED);
 * rune: runes cast; ward: runes drawn stroke by stroke on black stones (no fighting); herd: sheep rounded up as they dodge and run; wreath: flowers woven in the order shown;
 * give: hearts given to the hunt (X), so they turn back into what they were; name: her name found letter by letter on ogham stones
 */
export type ChapterRule = "ribbon" | "dance" | "count" | "trap" | "bloom" | "rescue" | "give" | "rune" | "fight" | "quiet" | "flee" | "herd" | "wreath" | "ward" | "name" | "light";
/** what the whole chapter asks, for the rules that count something: how many of what */
export const RULE_NEED: Partial<Record<ChapterRule, number>> = { trap: 5, bloom: 10, rescue: 3, give: 3, rune: 3, fight: 6, quiet: 12, herd: 10, wreath: 8, ward: 4, name: 14, light: 12 };
/** how many of each the chapter brings along the way (a few more than it asks for) */
export const RULE_SPAWN: Partial<Record<ChapterRule, number>> = { trap: 11, bloom: 12, rescue: 6, give: 6, rune: 5, fight: 9, quiet: 12, herd: 18, wreath: 24, ward: 7, light: 12 };
export type ChapterPlace = "thorn" | "hall" | "door" | "stone" | "riverTree" | "fire";

/**
 * Brigid's memories: twelve were written, seven are ridden (STORY below). Two of them hold two moments each:
 * the hall, and the counting after it; the flight to the sea, and the bridge where it ended.
 * Each one is a moment of the old world; win it back and that place stays in the world.
 * `sign` is what she sees on the road that brings it back.
 */
export const MEMORIES: Memory[] = [
  // Before: autumn, the grass still green
  { land: 0, title: "The ribbon", pic: "01-ribbon", rule: "ribbon", place: "riverTree", aine: "Follow my ribbon, Mama. Where it bends, they can’t.", pieces: ["the green silk", "the wind in the field", "her mother's hands"],
    sign: "A green ribbon flutters on a thorn.", text: `My mother plaited river-weed
and tied it in my hair:
what grass has bound, the wind can’t loose.
I’m bound. I’m everywhere.` },
  { land: 0, title: "The hall", pic: "02-hall", rule: "dance", place: "fire", aine: "Follow my ribbon, Mama. There’s music where it goes. When the trees step, step with them, and don’t tread on their roots.", pieces: ["the music", "the dancers", "the fire"],
    sign: "Somewhere, someone hums a dance tune.", text: `He came in spring, when sap goes up
through every sleeping tree;
it rose in me before I knew,
and would not let me be.

We danced till blossom thinned to fruit;
the hall’s green rafters swayed.
What’s sweet in sap is sweet because
it climbs, and is not stayed.`,
    earth: { pic: "03-counting-earth", text: `Behind the hall a spring ran clear
where one small daughter played.
The land was counting even then
each well, as it decayed.` } },
  { land: 0, title: "The court", pic: "03-court", fallback: "02-hall", rule: "ward", place: "hall", unarmed: true, calm: true, aine: "Draw the old signs in the grass, Mama, the way the lights go. Every sign you draw, a tree grows for me.", pieces: ["the harpers", "the cradle", "the young trees"],
    sign: "Bunting hangs from a thorn, and someone is laughing.", text: `The court hung heavy as a bough
with harp and song and wine;
then she was born: the seed that makes
the orchard and the vine.

I plaited river-weed for her
and tied it in her hair:
what grass has bound, the wind can’t loose.
She’s bound. She’s everywhere.` },
  // The hunger: a wet autumn, then the first snow
  { land: 1, title: "Never again", pic: "04-never-again", rule: "wreath", unarmed: true, aine: "Make a wreath for her grave, Mama, the way you used to. The flowers will tell you the order.", pieces: ["the candles", "the grave in the snow", "his vow"],
    sign: "Two candles burn in the snow.", text: `The first frost took his mother off
as frost takes every leaf;
he knelt, and swore he’d not go so,
and made a vow of grief.
He swore he’d never fall, like leaves;
and down below, it heard.` },
  { land: 1, title: "The cup", pic: "05-cup", rule: "light", aine: "Something comes up after the cup. Catch it, Mama. Don’t let it near.", pieces: ["the knife", "the black cup", "his eyes"],
    sign: "A cracked black cup stands on a stone.", text: `He followed where the roots go down,
beneath the reach of light,
and held a cup up to the dark.
It filled the cup with night.
He drank it, climbed, and came back up
with roots behind his sight.` },
  { land: 1, title: "The first blossom", pic: "06-first-blossom", rule: "fight", need: 5, by: "arrow", aine: "Your bow is singing again. Let it sing at what hunts us.", pieces: ["the falling petal", "the bare earth", "the hundred springs"],
    sign: "Petals lie on bare black earth.", text: `A blossom fell, the first to fall
in a hundred years of spring.
A petal is a little death
we never count. This thing
fell on bare earth, and nothing grew,
and the birds forgot to sing.`,
    earth: { pic: "06-first-blossom-earth", text: `The willow by the ford was pierced
by something from below;
it drank the black up through its roots
so blossoms could not grow.` } },
  { land: 1, title: "The voice below", pic: "07-voice-below", rule: "rune", aine: "It talks like Papa, but it isn’t him. Don’t listen, Mama. The old signs are coming back to you: take the stones, and burn what follows.", pieces: ["the growling dog", "the mouth in the floor", "her name, in his voice"],
    sign: "A dog growls at the ground.", text: `A voice came up the well at night
and said my name his way.
An echo wears the voice it stole,
and this one meant to stay.` },
  // The turning: deep winter
  { land: 2, title: "Too many teeth", pic: "08-teeth", rule: "flee", runes: 4, aine: "Run, Mama! Don’t stop.", pieces: ["the long table", "the raw meat", "the teeth"],
    sign: "Bread lies untouched on a table.", text: `The lords sat down to eat. Their mouths
had thorns where teeth had been.
A briar takes a garden so:
it grows up in between.`,
    earth: { pic: "09-inside-out-earth", text: `The red night came to every glen,
not only to our door:
the larks fell burning on the heath,
and none sang any more.` } },
  { land: 2, title: "The sheep", pic: "10-eyes", rule: "herd", aine: "His eyes are on the sheep. Bring them home before he looks.", pieces: ["the sheep", "the wall", "his eyes"],
    sign: "Sheep huddle against a wall.", text: `We fled the feast, and hid all night
among the hill-farm sheep;
the wall was old; the wolf is older.
My daughter fell asleep.
And from the wood two lights stayed lit
that did not blink, or weep.` },
  // The ravine: the thaw, and spring
  { land: 3, title: "To see the sea", pic: "11-sea", rule: "bloom", carry: true, aine: "Take me to the sea, Mama. I’m right behind you.", pieces: ["the whisper", "the broken bridge", "their hands"],
    sign: "Someone has drawn waves in the dust.", text: `I woke her: come, we’ll see the sea,
where every river goes.
He met us at the bridge. He smiled
with teeth. The water rose.
We leapt. The tide gives nothing back
but this: our hands, held close.`,
    earth: { pic: "12-bridge-earth", text: `The river carried what he'd done
down every glen and lea;
for rot goes where the water goes,
and water finds the sea.` } },
  { land: 3, title: "Her name", pic: "13-her-name", rule: "name", aine: "Say my name, Mama. The old stones know it: ride through them letter by letter, and don’t believe the ones that only look like me.", pieces: ["the stream", "the ribbon", "her name"],
    sign: "A green ribbon drifts down a stream.", text: `Her name went down the stream, the way
a ribbon slips from hair;
the reeds held on to it for me.
Her name was ${CHILD}. There.` },
  { land: 3, title: "Where she went", pic: "14-fire", fallback: "14-tree", rule: "ribbon", last: true, aine: "Don’t look back. Follow my ribbon, and pick up the golden signs on the way. At the end you’ll need every one.", pieces: ["the blossom", "the ribbon in the branches", "the green of things"],
    sign: "An apple tree in blossom, alone in the rot.", text: `I followed where her ribbon went,
beyond the last of light,
and found her by an ember-fire
that keeps the whole of night.`,
    earth: { pic: "14-tree", text: `The land could keep just one of us;
it chose, and it kept me,
and kept her in the green of things,
in every bud and tree.` } },
];
/**
 * THE NIGHT AS IT IS RIDDEN: seven hours, one after another without a stop. The ribbon (dusk), The hall, Never again
 * (his mother's grave: the turn), The cup (midnight), The sheep (the flight, and the sea), Her name (the bridge, and
 * another life), Where she went (morning). What each hour looks like and tells is in night.ts.
 * The other five are not ridden: they are leaves of the book that opens in the morning.
 */
export const STORY: number[] = [0, 1, 3, 4, 8, 10, 11];
/** the number a chapter wears, from 1 */
export const chapterNo = (i: number) => STORY.indexOf(i) + 1;
export const FIRST_CHAPTER = STORY[0];
export const LAST_CHAPTER = STORY[STORY.length - 1];
/** the chapter to ride for a saved place: itself, or the next one the story still has */
export const storyAt = (i: number) => STORY.find((k) => k >= i) ?? LAST_CHAPTER;
export const nextChapter = (i: number) => STORY.find((k) => k > i) ?? LAST_CHAPTER;
/** how many of a list of chapters belong to the story */
export const inStory = (xs: number[]) => xs.filter((i) => STORY.includes(i)).length;
/** chapters in each land */
export const CHAPTERS = [0, 1, 2, 3].map((l) => STORY.filter((i) => MEMORIES[i].land === l).length);
/** how many of a land's memories must be won back before its gate opens: all but one */
export const NEED = CHAPTERS.map((n) => n - 1);
export const memoryPic = (i: number, face?: Face) => `/long-spring/memories/${face === "land" && MEMORIES[i].earth ? MEMORIES[i].earth!.pic : MEMORIES[i].pic}.webp`;
/** what to show while a face's picture is still missing */
export const memoryPicFallback = (i: number) => `/long-spring/memories/${MEMORIES[i].fallback ?? MEMORIES[i].pic}.webp`;
/** the verse of a memory as it was kept: her face (the default) or the land's */
export const verseOf = (i: number, face?: Face) => (face === "land" && MEMORIES[i].earth ? MEMORIES[i].earth!.text : MEMORIES[i].text);
/** the land's face of a memory is an extra page: open once the memory came back whole (all three thirds) */
export const hasLandFace = (i: number) => !!MEMORIES[i]?.earth;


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
and walked the last alone.`,
  `The spring broke open where I stood,
the orchard and the hall,`,
  `and ${CHILD} laughing in the leaves,
in bud, in green, in all.`,
];

/** the signs of return, drawn at the Colossus, turned it back into the man he was */
export const ENDING_TOGETHER: string[] = [
  `The signs went into him like light
goes down into a stone.`,
  `What knelt there was no beast, but bark
grown back around the bone.`,
  `As grafted boughs grow into one,
we three grew whole again.`,
];
/**
 * The signs of return: rare golden rune-stones on the last road. At the Colossus each one is drawn as a long figure of
 * arrows (`len` strokes, `time` s for each stroke, twice that with "more time"); `need` drawn, and the king comes back.
 */
export const RETURN_RUNES = { lie: 7, need: 5, len: 7, time: 1.1 };
export type EndingId = "together" | "alone";
/** the two ends of the road: the signs of return drawn at the Colossus bring the king back; blows bring him down */
export const ENDINGS: Record<EndingId, { name: string; hint: string; pic: string; alt: string; verses: () => string[] }> = {
  together: {
    name: "Spring, and together",
    hint: `Carry ${RETURN_RUNES.need} golden signs to the last gate, and he remembers who he was.`,
    pic: "/long-spring/ending-together.webp",
    alt: "Brigid and her king beneath a blossoming tree, their daughter running in the light.",
    verses: () => ENDING_TOGETHER,
  },
  alone: {
    name: "Spring, without him",
    hint: "Reach the last gate with fewer. He breaks on it, and Áine is in the wind and the rivers.",
    pic: "/long-spring/ending-alone.webp",
    alt: "Brigid on her elk at the edge of the wood, looking out at a spring sunrise.",
    verses: () => ENDING,
  },
};
/** an old save may remember one of the four ends there used to be */
export const endingId = (e: string | undefined): EndingId | undefined => (e === "together" || e === "strangers" ? "together" : e === "alone" || e === "limbo" ? "alone" : undefined);
/** redeemed: the king came back (the signs of return drawn at the Colossus) */
export const endingOf = (redeemed: boolean): EndingId => (redeemed ? "together" : "alone");
/** blows that bring the Colossus down */
export const KING_HEARTS = 10;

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

export type GiftId = "bow" | "traps" | "rune" | "hound" | "raven" | "doe" | "heart";
export const GIFTS: { id: GiftId; weight: number; text: string }[] = [
  { id: "bow", weight: 30, text: "a bow and five arrows" },
  { id: "traps", weight: 24, text: "two root traps" },
  { id: "rune", weight: 12, text: "a rune-stone" },
  { id: "heart", weight: 17, text: "a heart (a healer's gift)" },
];
export function gift(r: () => number): (typeof GIFTS)[number] {
  const total = GIFTS.reduce((s, g) => s + g.weight, 0);
  let roll = r() * total;
  for (const g of GIFTS) if ((roll -= g.weight) < 0) return g;
  return GIFTS[0];
}
