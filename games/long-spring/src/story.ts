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
  "The story goes through four seasons. In summer nothing hunts you: follow the ribbon through the mist, dance on the numbered stones, pick the flowers for the wedding wreaths. With the autumn the dark comes, and the rune with it: strike, lay the wreaths on the graves, follow his voice. In winter you learn who you were striking. Then the thaw, her name, and the last ride. A small voice says what each chapter wants of you, and the card tells you how.",
  "You have one rune, and the ribbon on your shoulder is its light. Tap R (or Space): a beam strikes the nearest monster down, for one light. Hold R by one for two seconds: it gets up as what it was before the rot, for three. Ride through the springs to fill the ribbon; what it lacks, a heart pays (never your last).",
  "Fall, and you rise again at the start of the chapter. At the end of the road, the golden gate.",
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
  /** the same moment seen wide, by the land (the rot, the wells, the willow, the larks, the river): an extra page, open once the memory came back whole */
  earth?: { text: string; pic: string };
  /** her hands turned the wrong way round: left is right, up is down */
  mirror?: boolean;
  /** Áine rides behind her as a wisp with a ribbon: a crash, or a monster's touch, and she is taken */
  carry?: boolean;
  /** a picture to show while this face's own picture is not there yet */
  fallback?: string;
  /** summer: nothing hunts her here (no monsters, no rune needed) */
  peace?: boolean;
  /** the springs clear the mist: the more light in the ribbon, the clearer the land */
  fogLift?: boolean;
  /** the stones of the dance carry numbers; each step spends a light of the ribbon and a tree blossoms */
  numbers?: boolean;
  /** the chapter begins with the ribbon full: summer's gift */
  gift?: boolean;
  /** it is dark: she sees only a little way round her */
  dark?: boolean;
  /** what the card says the chapter asks, when the rule's own words don't fit */
  task?: string;
  /** the season, as the card and the book name it */
  season?: string;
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
export type ChapterRule = "ribbon" | "dance" | "count" | "trap" | "bloom" | "rescue" | "give" | "rune" | "fight" | "quiet" | "flee" | "herd" | "wreath" | "ward" | "name";
/** what the whole chapter asks, for the rules that count something: how many of what */
export const RULE_NEED: Partial<Record<ChapterRule, number>> = { trap: 5, bloom: 10, rescue: 3, give: 3, rune: 3, fight: 6, quiet: 12, herd: 14, wreath: 10, ward: 4, name: 12 };
/** how many of each the chapter brings along the way (a few more than it asks for) */
export const RULE_SPAWN: Partial<Record<ChapterRule, number>> = { trap: 11, bloom: 12, rescue: 6, give: 6, rune: 5, fight: 9, quiet: 12, herd: 20, wreath: 24, ward: 7 };
export type ChapterPlace = "thorn" | "hall" | "door" | "stone" | "riverTree" | "fire";

/**
 * Brigid's memories: twelve chapters of the mission, in four seasons (3, 3, 3, 3): summer, autumn, winter, and the thaw into spring.
 * Summer is happy and nothing hunts her; the rune comes with the first dark; in winter she learns who the hunt was.
 * Each one is a moment of the old world; win it back and that place stays in the world.
 * `sign` is what she sees on the road that brings it back.
 */
export const MEMORIES: Memory[] = [
  // Summer
  { land: 0, season: "summer", title: "The ribbon", pic: "01-ribbon", rule: "ribbon", peace: true, fogLift: true, place: "riverTree",
    aine: "Follow my ribbon, Mama, through the mist. Ride through the springs: each one clears the air a little.",
    task: "Follow the ribbon through the mist and the rain. Ride through the springs on the way: each one fills the ribbon on your shoulder, and the mist draws back. Nothing hunts you here.",
    pieces: ["the green silk", "the wind in the field", "her mother's hands"],
    sign: "A green ribbon flutters on a thorn.", text: `My mother tied a ribbon green
of river-weed and grass:
a girl who wears the field, she said,
goes where the wild things pass.` },
  { land: 0, season: "summer", title: "The hall", pic: "02-hall", rule: "ward", peace: true, numbers: true, need: 4, place: "fire",
    aine: "Dance, Mama, the way you danced that summer: step on the stones as they light, one, two, three.",
    task: "A summer dance in the hall of trees. Stones light up on the grass, numbered: ride over them in order, the pulsing one next. Each step spends a light of your ribbon, and a tree blossoms. Nothing hunts you here.",
    pieces: ["the music", "the dancers", "the fire"],
    sign: "Somewhere, someone hums a dance tune.", text: `A king came to my hall of trees,
its rafters living wood;
we danced until the petals fell.
I thought we always would.` },
  { land: 0, season: "summer", title: "The wreaths", pic: "02-hall", rule: "wreath", peace: true, need: 10,
    aine: "Pick the flowers, Mama. Every guest at your wedding will wear one of your wreaths.",
    task: "The way to the wedding. Pick the flowers in the order the column on the right shows: they are woven into wreaths for the guests. Nothing hunts you here.",
    pieces: ["the clover", "the kneeling king", "the doors hung with flowers"],
    sign: "Petals are scattered on the path, as if for a bride.", text: `We wove the summer into rings
of clover, rue and meadowsweet;
the king knelt down, the whole hall sang,
and petals fell about our feet.

A wreath for every guest that night,
for smith and nurse and shepherd boy;
they hung them over every door
and called the drying petals joy.`,
    earth: { pic: "03-counting-earth", text: `Behind the hall a spring ran clear
where one small daughter played.
The land was counting even then
each well, as it decayed.` } },
  // Autumn
  { land: 1, season: "autumn", title: "The first blossom", pic: "06-first-blossom", rule: "fight", need: 5, gift: true,
    aine: "I came the autumn after the wedding, Mama. And so did they. Your hand remembers the rune: strike.",
    task: "The first dark. Something hunts you now. Tap the rune (R, or Space): a beam strikes it down, for one light of your ribbon. Bring down five. Summer filled your ribbon; the springs are fewer now.",
    pieces: ["the falling petal", "the bare earth", "the hundred springs"],
    sign: "Petals lie on bare black earth.", text: `A blossom fell, the first to fall
in a hundred years of spring;
and where it fell, the earth was bare,
and did not grow a thing.`,
    earth: { pic: "06-first-blossom-earth", text: `The willow by the ford was pierced
by something from below;
it drank the black up through its roots
so blossoms could not grow.` } },
  { land: 1, season: "autumn", title: "Never again", pic: "04-never-again", rule: "quiet", need: 8,
    aine: "The wreaths from the wedding, Mama. Ride past every grave and the wreath lies down by itself. They still come: strike them.",
    task: "The wreaths from the wedding have dried. Ride close past each grave: a wreath lies down on it by itself. Eight graves. Whatever hunts you still comes: strike it down with the rune.",
    pieces: ["the candles", "the grave in the snow", "his vow"],
    sign: "Two candles burn in the snow.", text: `His mother died at winter’s end.
My king knelt in the snow,
and knew that he would die like her,
as all the living go.
He swore he’d never die like that,
and something heard, below.

The wreaths we wove in summer's heat
had dried to paper on the door.
I laid them where the names were cut
of those who'd dance with me no more.` },
  { land: 1, season: "autumn", title: "The voice below", pic: "07-voice-below", rule: "ribbon", dark: true,
    aine: "It's so dark, Mama. Follow his voice. Keep close to it.",
    task: "The king has gone looking for a cure, and it is dark: you see only a little way round you. Follow the trail of his voice and keep close to it. Whatever hunts you runs into the trees where it bends; strike the rest.",
    pieces: ["the growling dog", "the mouth in the floor", "her name, in his voice"],
    sign: "A dog growls at the ground.", text: `A voice came up through root and stone
and said my name, his way,
the way he said it every dawn.
He’d gone. It meant to stay.`,
    earth: { pic: "05-cup", text: `He took a knife, he took a cup,
he went below the light.
He begged it not to let him die;
it filled the cup with night.
He climbed back up, and something looked
out of his eyes all night.` } },
  // Winter
  { land: 2, season: "winter", title: "The empty graves", pic: "04-never-again", rule: "give",
    aine: "The graves are empty, Mama. They never died. Hold the rune by them, and they remember who they were.",
    task: "The graves are empty: what hunts you are the ones you mourned. Hold the rune (R) by one for two seconds: the golden ring closes, and it is who it was. Three lights each; what the ribbon lacks, a heart pays. Bring three back.",
    pieces: ["the open earth", "the dry wreath", "the smith's face"],
    sign: "A dry wreath lies beside an open grave.", text: `I went to lay the last wreath down
and found the soil was loose and red.
No bone was there beneath the name:
the ones I mourned were never dead.

They came at night with winter eyes;
I'd struck them down, the smith, the nurse.
I held the next, and held, and stayed,
and winter lifted, like a curse.` },
  { land: 2, season: "winter", title: "Too many teeth", pic: "08-teeth", rule: "fight", need: 6, mirror: true,
    aine: "He's giving them the cup, Mama. Strike, or hold. Every one you hold comes home.",
    task: "The feast. The king gives the last of his court the cup, and they change before your eyes; the hall is turned inside out, but your hands stay your own. Strike them down or hold the rune and bring them back: six, either way.",
    pieces: ["the long table", "the raw meat", "the teeth"],
    sign: "Bread lies untouched on a table.", text: `The lords stopped eating bread. They ate
the meat raw from the bone,
and laughed across the table, and
their teeth were not their own.`,
    earth: { pic: "09-inside-out", text: `One night the sky turned to the red
of what lies under skin;
and when it passed, the homes were full
of what had once been men.` } },
  { land: 2, season: "winter", title: "His eyes", pic: "10-eyes", rule: "herd", aine: "His eyes are on the sheep. Bring them home before he looks.", pieces: ["the sheep", "the wall", "his eyes"],
    sign: "Sheep huddle against a wall.", text: `He still was mostly him. And that
was the worst thing of all:
he watched our daughter like the sheep
are watched beyond the wall.` },
  // The thaw
  { land: 3, season: "the thaw", title: "To see the sea", pic: "11-sea", rule: "bloom", carry: true, aine: "Take me to the sea, Mama. I’m right behind you: don’t crash, and don’t let them touch me. Wake the black hearts on the way.", pieces: ["the whisper", "the broken bridge", "their hands"],
    sign: "Someone has drawn waves in the dust.", text: `I woke my daughter before dawn
and whispered: come with me.
We’re going on a journey, love.
We’re going to see the sea.

He found us at the bridge. We leapt.
Of all of it, the land
lets me keep one thing, only one:
that we were holding hands.

One. I had one. I cannot hear
her name, not yet, not now;
I only hear the cradle-song
I sang beneath the bough.`,
    earth: { pic: "12-bridge-earth", text: `The river carried what he'd done
down every glen and lea;
for rot goes where the water goes,
and water finds the sea.` } },
  // Spring
  { land: 3, season: "spring", title: "Her name", pic: "13-her-name", rule: "name", aine: "Say my name, Mama. The old stones know it: ride through them letter by letter, and don’t believe the ones that only look like me.", pieces: ["the stream", "the ribbon", "her name"],
    sign: "A green ribbon drifts down a stream.", text: `Her name: I lost it in the stream
like ribbon from her hair.
I have it now. I’ll hold it tight.
Her name was ${CHILD}. There.` },
  { land: 3, season: "blossom", title: "Where she went", pic: "14-fire", fallback: "14-tree", rule: "ribbon", last: true, aine: "Don’t look back. Follow my ribbon, all the way to the apple tree. I’m waiting there.", pieces: ["the blossom", "the ribbon in the branches", "the green of things"],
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
/** chapters in each season: 3, 3, 3, 3 */
export const CHAPTERS = [0, 1, 2, 3].map((l) => MEMORIES.filter((m) => m.land === l).length);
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

export const LAND_CHAPTERS = ["Summer", "Autumn", "Winter", "Spring"];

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
export type EndingId = "together" | "alone";
/** the two ends of the road: ten hearts given to the Colossus bring the king back; ten blows bring him down */
export const ENDINGS: Record<EndingId, { name: string; hint: string; pic: string; alt: string; verses: () => string[] }> = {
  together: {
    name: "Spring, and together",
    hint: "The rune held by the Colossus ten times: he remembers who he was.",
    pic: "/long-spring/ending-together.webp",
    alt: "Brigid and her king beneath a blossoming tree, their daughter running in the light.",
    verses: () => ENDING_TOGETHER,
  },
  alone: {
    name: "Spring, without him",
    hint: "The Colossus brought down by ten strikes of the rune. Áine is in the wind and the rivers.",
    pic: "/long-spring/ending-alone.webp",
    alt: "Brigid on her elk at the edge of the wood, looking out at a spring sunrise.",
    verses: () => ENDING,
  },
};
/** an old save may remember one of the four ends there used to be */
export const endingId = (e: string | undefined): EndingId | undefined => (e === "together" || e === "strangers" ? "together" : e === "alone" || e === "limbo" ? "alone" : undefined);
/** redeemed: the king came back (ten hearts given to the Colossus) */
export const endingOf = (redeemed: boolean): EndingId => (redeemed ? "together" : "alone");
/** hearts the Colossus must be given before the king remembers, and blows that bring it down */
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
  // the bow is gone: what was its share is the light of their well now
  { id: "bow", weight: 30, text: "the light of their well" },
  { id: "traps", weight: 24, text: "two root traps" },
  { id: "rune", weight: 12, text: "the light of their well" },
  { id: "hound", weight: 5, text: "a hound, who follows you" },
  { id: "raven", weight: 5, text: "a raven, who flies with you" },
  { id: "doe", weight: 5, text: "a white doe, who runs with you" },
  { id: "heart", weight: 17, text: "a heart (a healer's gift)" },
];
export function gift(r: () => number): (typeof GIFTS)[number] {
  const total = GIFTS.reduce((s, g) => s + g.weight, 0);
  let roll = r() * total;
  for (const g of GIFTS) if ((roll -= g.weight) < 0) return g;
  return GIFTS[0];
}
