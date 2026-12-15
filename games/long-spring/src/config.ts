/**
 * Everything you might want to tune lives here. The ?tune panel changes TUNE while you play.
 * Units: world pixels (the game draws at whatever resolution the screen has) and seconds.
 * Speeds are real: a mount runs at its own km/h, and the metres on the counter are real metres.
 */

export const TUNE = {
  /** metres of land per world pixel: sets how fast the land slides past at a given km/h */
  metresPerPx: 0.12,
  /** how much faster than you a monster runs (0.08 = 8 %) */
  monsterGain: 0.1,
  /** side speed, px/s (multiplied by the mount's turning) */
  steer: 135,
  /** how quickly you reach full side speed (1/s) */
  steerAccel: 7,
  /** obstacles per 160×160 px of ground before the land gets busier */
  density: 2.8,
  /** after you hit something: how close the nearest monster jumps (px behind you) */
  surgeTo: 60,
  /** the lunge: how close a monster must be before it leaps at you (px) */
  lungeFrom: 90,
};

/** where the run ends: ten kilometres of real riding is about nine minutes */
export const GOAL_M = 10000;

export type Kind = "tree" | "boulder" | "menhir" | "stone" | "pit" | "log" | "thorns" | "arch" | "cottage" | "well" | "ruin" | "tower" | "ring" | "fairythorn" | "dolmen" | "ogham";
export type PickKind = "soul" | "bow" | "trap" | "rune" | "heart" | "hound" | "raven" | "doe" | "letter" | "wreath";

/**
 * What you do with each obstacle. The rule is simple and the pictures say it:
 * wood lying on the ground and the small stones you jump, a stone arch you duck under, everything else you ride round.
 */
export const OBSTACLES: Record<Kind, { from: number; hint?: string }> = {
  tree: { from: 0 },
  boulder: { from: 0 },
  menhir: { from: 0 },
  stone: { from: 0, hint: "A small stone: jump it (↑), or ride round." },
  pit: { from: 0 },
  log: { from: 700, hint: "A fallen trunk: jump over it (↑)." },
  arch: { from: 1600, hint: "A stone arch: duck (↓) and ride under it. Its pillars are solid." },
  thorns: { from: 2600, hint: "Thorns lying low: jump them (↑). The boar runs straight through." },
  ruin: { from: 0 },
  // only in the villages, never scattered on their own
  cottage: { from: Infinity },
  well: { from: Infinity },
  // the rare places: one now and then on the road, never scattered (see Game.markStep)
  tower: { from: Infinity },
  ring: { from: Infinity },
  fairythorn: { from: Infinity },
  dolmen: { from: Infinity },
  ogham: { from: Infinity },
};

/* ---------------- riders and mounts ---------------- */

export type RiderId = "dryad" | "knight" | "amazon";
export type MountId = "elk" | "wolf" | "boar";

export type Rider = {
  id: RiderId;
  name: string;
  line: string;
  ability: string;
  abilityHelp: string;
  passive: string;
  /** multiplier the player needs before this rider can be chosen */
  unlock: number;
  cooldown: number;
};

export const RIDERS: Rider[] = [
  {
    id: "dryad",
    name: "The Dryad",
    line: "She was a tree for three hundred years. Now she runs.",
    ability: "Roots",
    abilityHelp: "Roots grab the nearest monster and hold it for 2.5 s. Ready again after 12 s.",
    passive: "Her hold is quicker: she turns one back in a second and a half. No monster ever sees her rune traps.",
    unlock: 1,
    cooldown: 12,
  },
  {
    id: "knight",
    name: "The Knight",
    line: "The last of an order that swore to hold the rot back.",
    ability: "Warhorn",
    abilityHelp: "Her horn stops every monster behind her for 1.5 s and throws the nearest one back. Ready again after 14 s.",
    passive: "She can carry two hearts more, and once every 30 s her rune costs her no light: a strike, or, in the story, turning one back.",
    unlock: 3,
    cooldown: 14,
  },
  {
    id: "amazon",
    name: "The Amazon",
    line: "She has never missed. She has never had to strike backwards at seventy.",
    ability: "Spear",
    abilityHelp: "She throws a spear ahead and breaks the first thing in her way. Ready again after 8 s.",
    passive: "She drinks deep: every spring gives her ribbon one light more, and her strike reaches further.",
    unlock: 5,
    cooldown: 8,
  },
];

export type Mount = {
  id: MountId;
  name: string;
  strength: string;
  weakness: string;
  unlock: number;
  /** real speed at the start and at the end of the run */
  kmh: [number, number];
  turn: number;
  /** seconds in the air */
  jump: number;
  hearts: number;
  /** runs straight through small stones and thorns */
  smashes: boolean;
};

export const MOUNTS: Mount[] = [
  {
    id: "elk",
    name: "The Great Elk",
    strength: "The longest jump: logs and thorns are easy to time.",
    weakness: "Turns like any honest elk.",
    unlock: 1,
    kmh: [56, 68],
    turn: 1,
    jump: 0.8,
    hearts: 3,
    smashes: false,
  },
  {
    id: "wolf",
    name: "The Giant Wolf",
    strength: "Fast and the quickest to turn: the best for leading monsters into things.",
    weakness: "A short jump.",
    unlock: 2,
    kmh: [60, 72],
    turn: 1.35,
    jump: 0.5,
    hearts: 3,
    smashes: false,
  },
  {
    id: "boar",
    name: "The War Boar",
    strength: "Runs straight through small stones and thorns, and takes one more hit.",
    weakness: "The slowest, and turns heavily.",
    unlock: 4,
    kmh: [48, 60],
    turn: 0.8,
    jump: 0.5,
    hearts: 4,
    smashes: true,
  },
];

/* ---------------- colours you can choose ---------------- */

export type Look = {
  hair: string;
  skin: string;
  garment: string;
  accent: string;
  coat: string;
  horn: string;
};

export const SWATCHES: Record<keyof Look, { label: string; colours: string[] }> = {
  hair: { label: "Hair", colours: ["#2b1d14", "#6b3a1e", "#c8742a", "#f0d27a", "#efe9e0", "#b8322a", "#3f7a3a", "#5a4aa0"] },
  skin: { label: "Skin", colours: ["#f6d8bf", "#e6b48c", "#c78a5e", "#8d5a3a", "#5e3a26", "#b8d49a"] },
  garment: { label: "Clothes", colours: ["#3f7a3a", "#2a4a8a", "#8a2a3a", "#6a4226", "#c8ccd6", "#2a2a32", "#d0a84a", "#6a3a8a"] },
  accent: { label: "Trim", colours: ["#f0c85a", "#e85a82", "#6ad0e8", "#f6f1e4", "#8ae05a", "#d0303a"] },
  coat: { label: "Mount", colours: ["#8a5a32", "#5a3f2e", "#c0ae94", "#4a4a54", "#e2dacb", "#33261f"] },
  horn: { label: "Antlers & tusks", colours: ["#efe3c6", "#c09a6a", "#7a5a3a", "#9ae8a8"] },
};

export const DEFAULT_LOOK: Record<RiderId, Look> = {
  dryad: { hair: "#3f7a3a", skin: "#b8d49a", garment: "#6a4226", accent: "#e85a82", coat: "#8a5a32", horn: "#efe3c6" },
  knight: { hair: "#f0d27a", skin: "#f6d8bf", garment: "#c8ccd6", accent: "#d0303a", coat: "#4a4a54", horn: "#c09a6a" },
  amazon: { hair: "#2b1d14", skin: "#c78a5e", garment: "#8a2a3a", accent: "#f0c85a", coat: "#5a3f2e", horn: "#7a5a3a" },
};

/* ---------------- monsters ---------------- */

export type MonsterId = "hollow" | "hound" | "spitter" | "burrower" | "hands" | "collector" | "colossus";

export type MonsterType = {
  id: MonsterId;
  name: string;
  /** what it was before the rot (the bestiary) */
  lore: string;
  /** what the player learns about it the first time it appears */
  tell: string;
  /** how it gets you, and how to stay alive (the bestiary) */
  danger: string;
  counter: string;
  /** shows up from this distance (m) in the endless ride */
  from: number;
  /** extra speed on top of TUNE.monsterGain */
  gain: number;
  /** side speed px/s, and how quickly it can change direction (1/s) */
  side: number;
  agility: number;
  radius: number;
  /** how it aims: "trail" follows your scent (where you were), "lead" aims where you will be */
  aim: "trail" | "lead" | "zigzag";
  /** how it reaches you */
  way: "plain" | "spit" | "burrow" | "grab" | "thief";
  /** chance to see and dodge each kind of thing in its path */
  sees: { tree: number; pit: number; trap: number };
  /** walks through trees and rocks */
  smashes: boolean;
  /** blows to bring it down: an arrow is one, a trap or a companion three */
  hp: number;
  /** how often it turns up, against the others it is allowed beside */
  weight: number;
};

/** every weapon works on every monster; they differ in how they come for you */
export const MONSTERS: Record<MonsterId, MonsterType> = {
  hollow: {
    id: "hollow",
    name: "the Hollow",
    lore: "Once a villager nobody reached in time. The rot ate the rest and left the hunger. It runs on all fours now, on arms grown too long, and its jaw hangs open to the chest.",
    tell: "The Hollow is slow and nearly blind: it runs where you ran. Swerve close past a tree and it goes straight in.",
    danger: "Numbers. It follows your scent and leaps when it is close.",
    counter: "Anything kills it. Lead it into a tree, or shoot it once.",
    from: 0, gain: 0, side: 115, agility: 4, radius: 13, aim: "trail", way: "plain",
    sees: { tree: 0.25, pit: 0.2, trap: 0.15 }, smashes: false, hp: 1, weight: 5,
  },
  hound: {
    id: "hound",
    name: "the Rot-hound",
    lore: "It has more legs than a dog should, and they do not all bend the same way. Its spine has come out through its back like a row of thorns.",
    tell: "The Rot-hound is fast and never runs straight, and it jumps the logs you jump.",
    danger: "Speed. It weaves from side to side and leaps from further off than the rest.",
    counter: "Anything kills it, if you can hit it. A trap where it will run is surest.",
    from: 600, gain: 0.06, side: 170, agility: 7, radius: 12, aim: "zigzag", way: "plain",
    sees: { tree: 0.5, pit: 0.4, trap: 0.2 }, smashes: false, hp: 1, weight: 4,
  },
  spitter: {
    id: "spitter",
    name: "the Spitter",
    lore: "A thing of swollen throats. It has three mouths and every one of them is full. What it brings up burns the ground for a long time.",
    tell: "The Spitter keeps its distance and spits rot where you are going. A ring on the ground shows where it will land: don't be there.",
    danger: "From afar. It stops, swells and spits; the rot lands where you will be, and burns there a while.",
    counter: "Watch for the ring and swerve. Shoot it while it swells: it holds still.",
    from: 1300, gain: -0.04, side: 120, agility: 4, radius: 14, aim: "lead", way: "spit",
    sees: { tree: 0.6, pit: 0.6, trap: 0.3 }, smashes: false, hp: 1, weight: 3,
  },
  burrower: {
    id: "burrower",
    name: "the Burrower",
    lore: "A worm the length of a cart, with a ring of teeth that were once somebody's. It hears hooves through the ground.",
    tell: "The Burrower comes from in front, under the ground. Where the earth swells ahead of you, ride round it.",
    danger: "From below and ahead. The ground swells, follows you a little, and bursts.",
    counter: "Steer away from the swelling. Once it is out, anything kills it.",
    from: 2000, gain: 0, side: 110, agility: 3, radius: 15, aim: "trail", way: "burrow",
    sees: { tree: 0.4, pit: 0.4, trap: 0.3 }, smashes: false, hp: 2, weight: 2,
  },
  hands: {
    id: "hands",
    name: "the Hands",
    lore: "No body any more: only arms, knotted together, walking on their fingers. Some of them still wear rings.",
    tell: "The Hands reach. When one stretches out behind you, swerve, or it drags you back to the rest.",
    danger: "Reach. It throws out a long arm from far behind and pulls you back towards it.",
    counter: "Swerve when the arm draws back. Two strikes of the rune, or a trap.",
    from: 2800, gain: 0.02, side: 150, agility: 6, radius: 14, aim: "lead", way: "grab",
    sees: { tree: 0.6, pit: 0.6, trap: 0.4 }, smashes: false, hp: 2, weight: 2,
  },
  collector: {
    id: "collector",
    name: "the Collector",
    lore: "A belly like a sack, sewn shut with sinew, and inside it the stolen things glow. It has no face to speak of: only a slit, and fingers.",
    tell: "The Collector does not kill. It takes what you carry and runs: a piece of a memory, or the flowers of your garland. Strike it before it is gone, and you get it back.",
    danger: "Theft. It rushes you, takes something and runs off sideways.",
    counter: "Strike it as it runs. Anything kills it.",
    from: 3600, gain: 0.06, side: 170, agility: 6, radius: 11, aim: "lead", way: "thief",
    sees: { tree: 0.7, pit: 0.7, trap: 0.5 }, smashes: false, hp: 1, weight: 1,
  },
  colossus: {
    id: "colossus",
    name: "the Colossus",
    lore: "Stitched together out of many: arms and legs that belonged to other people stick out of it at every angle, and some of them still move on their own.",
    tell: "The Colossus! It breaks trees and rocks like straw, and it wears a crown. Ten blows bring it down: the rune, traps, the green fire. Or, in the story, hold the rune by it ten times.",
    danger: "Strength. Trees and rocks don't stop it; it only slows in the water and the fire.",
    counter: "Ten blows, one at a time: a strike of the rune or a trap, each is one. Or, in the story, hold the rune by it ten times.",
    from: 4500, gain: -0.03, side: 80, agility: 2.5, radius: 20, aim: "lead", way: "plain",
    sees: { tree: 0, pit: 0.35, trap: 0.3 }, smashes: true, hp: 10, weight: 0,
  },
};

/* ---------------- runes and fords ---------------- */

export type SpellId = "thorn" | "light" | "wind" | "bridge";
export const SPELLS: Record<SpellId, { name: string; help: string; colour: string; ogham: string }> = {
  thorn: { name: "Thorn wall", help: "A hedge of thorns springs up behind you and holds every monster there for 3 s.", colour: "#8ae05a", ogham: "᚛ᚑᚅ᚜" },
  light: { name: "Light", help: "A burst of light: the Hollow and the Rot-hound near you fall, the rest stagger.", colour: "#fff4a0", ogham: "᚛ᚂᚔ᚜" },
  wind: { name: "Wind arrow", help: "Your next three arrows bend in the air and find a memory or a monster on their own.", colour: "#a8e8ff", ogham: "᚛ᚃᚆ᚜" },
  bridge: { name: "Root bridge", help: "Roots knit across the next ford: you ride over it safely.", colour: "#d8b070", ogham: "᚛ᚇᚏ᚜" },
};
/** a rune is cast by repeating its pattern: how long it is in each land, how long it shows, time per stroke */
/** ogham pieces per rune (by land), how long the letter shows, and the time to set it again */
/** a rune: 3 to 5 strokes (by land); each shows for `each` s after `lead`; then `base` + `perStroke` a stroke to repeat them */
export const RUNE = { len: [3, 3, 3, 3], lead: 0.35, each: 0.55, perStroke: 1.2, base: 2 };
/** fords: rows of stepping stones over black water; the right stone of each row lights up in turn, then goes dark */
/** a smaller river: four rows of three stones, wide apart, built well beyond the bottom of the screen */
export const FORD = { rows: 4, gap: 64, stones: 3, spread: 76, lightEach: 0.45, ahead: 720, endlessGap: [800, 1200] as [number, number] };

/** how many monsters hunt you at once, by distance (m) */
/** how many hunt you at once in the endless ride: one for a long while, then more */
export const huntersAt = (m: number) => (m < 1500 ? 1 : m < 4000 ? 2 : 3);
/** who hunts in each land of the mission (the Colossus comes on its own, once, in Bloom) */
export const MISSION_ROSTER: MonsterId[][] = [
  ["hollow", "hound"],
  ["hollow", "hound", "spitter", "burrower"],
  ["hollow", "hound", "spitter", "burrower", "hands", "collector"],
  ["hollow", "hound", "spitter", "burrower", "hands", "collector"],
];

/* ---------------- the land ---------------- */

export type Biome = {
  name: string;
  from: number;
  banner: string;
  ground: [string, string];
  specks: string[];
  grass: string;
  flowers: string[];
  trunk: string;
  leaves: string[];
  /** 0 = dead branches, 1 = some leaves, 2 = full, 3 = full with blossom */
  foliage: number;
  rock: string;
  moss: string;
  glow: string;
  busy: number;
  pits: number;
  /** the pits heal land by land: 0 green fire, 1 lower fire and the first stones, 2 a broken rim with embers, 3 a well of water */
  well: number;
};

export const BIOMES: Biome[] = [
  {
    name: "The Rot",
    from: 0,
    banner: "",
    ground: ["#3b3a35", "#33322e"],
    specks: ["#4a4840", "#2a2925", "#55523f"],
    grass: "#4f4c3c",
    flowers: [],
    trunk: "#4a4239",
    leaves: ["#5c564b", "#48423a"],
    foliage: 0,
    rock: "#6a665c",
    moss: "#55523f",
    glow: "#7dff4f",
    busy: 1,
    pits: 1,
    well: 0,
  },
  {
    name: "First Green",
    from: 1000,
    banner: "First Green: the rot gives way",
    ground: ["#41452f", "#383c2a"],
    specks: ["#4f5a34", "#32352a", "#5a663a"],
    grass: "#5f7a38",
    flowers: [],
    trunk: "#4f4030",
    leaves: ["#5a7a38", "#46602c"],
    foliage: 1,
    rock: "#6e6c60",
    moss: "#5a7a38",
    glow: "#72f24c",
    busy: 1.1,
    pits: 0.85,
    well: 1,
  },
  {
    name: "Deep Green",
    from: 2000,
    banner: "Deep Green: the forest remembers",
    ground: ["#476836", "#3d5a2f"],
    specks: ["#5a7e40", "#36502a", "#6a8f48"],
    grass: "#6aa048",
    flowers: ["#f0e070"],
    trunk: "#56402c",
    leaves: ["#3f8a38", "#2f6a2a"],
    foliage: 2,
    rock: "#787666",
    moss: "#4f8a3a",
    glow: "#8aff6a",
    busy: 1.15,
    pits: 0.7,
    well: 2,
  },
  {
    name: "Bloom",
    from: 5000,
    banner: "Bloom: spring has come back",
    ground: ["#5e9440", "#548638"],
    specks: ["#6ea44c", "#4a7a32", "#7cb456"],
    grass: "#86c058",
    flowers: ["#ffd6e2", "#ffe46a", "#ffffff", "#c8a0ff", "#ff9ab4"],
    trunk: "#5c4430",
    leaves: ["#4aa040", "#ffc4d8"],
    foliage: 3,
    rock: "#828074",
    moss: "#5aa040",
    glow: "#b8ffb0",
    busy: 1.2,
    pits: 0.45,
    well: 3,
  },
];

export const biomeAt = (m: number) => {
  let i = 0;
  for (let k = 0; k < BIOMES.length; k++) if (m >= BIOMES[k].from) i = k;
  return i;
};

/** the daily word: one letter waits on the road every LETTER_GAP_M metres */
export const WORDS = ["SPRING", "BLOOM", "ANTLER", "ACORN", "WILLOW", "THAW", "FERN", "ROWAN", "BRAMBLE", "MOSS", "DAWN", "CLOVER", "BIRCH", "HAZEL"];
export const LETTER_GAP_M = 450;

/** the gates of spring: a glowing brook with living arches where each new land begins, and a golden one at the end */
export const GATES = [
  ...BIOMES.slice(1).map((b, i) => ({ m: b.from, biome: i + 1, gold: false })),
  { m: GOAL_M, biome: BIOMES.length - 1, gold: true },
];

/** life on the road: animals crossing (from First Green), villages (in Bloom), and what they are worth */
export const LIFE = {
  animalsFrom: 300,
  /** metres between two animals, at least and at most */
  animalGap: [220, 480] as [number, number],
  villagesFrom: 5500,
  villageGap: [800, 1200] as [number, number],
  /** points lost when a monster eats an animal / a villager (times the multiplier) */
  animalLoss: 100,
  villagerLoss: 300,
  /** points for leaving a village with nobody taken, and for riding through a gate's arch */
  villageSafe: 250,
  gateBonus: 150,
  /** how much faster a monster gets with each meal (0.07 = 7 %), counted up to five meals; a villager counts as two */
  fedGain: 0.07,
  /** how close a monster must come before villagers run for their doors (px) */
  fleeAt: 170,
};

export const VILLAGE_NAMES = ["Bibury", "Lower Slaughter", "Castle Combe", "Snowshill", "Stanton", "Naunton", "Great Tew", "Guiting Power", "Upper Swell", "Broadwell"];

/**
 * The one rune, and the light it costs. The light is the ribbon on Brigid's shoulder: it fills at the springs
 * (ride through them) and empties as she uses the rune.
 *  - a quick tap: a beam strikes the nearest monster down (cheap and fast)
 *  - held, standing by one: it turns back into what it was (dear and slow; the story only, never the endless ride)
 * What the ribbon can't pay, a heart pays (never the last one).
 */
export const MANA = {
  max: 6,
  /** what she starts a ride with */
  start: 6,
  /** a spring on the road */
  spring: 2,
  strike: 1,
  restore: 3,
  /** a press shorter than this is a tap (a strike) */
  tapS: 0.3,
  /** how long the rune is held to turn one back */
  holdS: 2,
  /** how close a monster must be to be turned back (px) */
  reach: 230,
  /** while she holds the rune the mount slows to this share of its speed */
  holdSlow: 0.45,
};

/** the mission: souls open the gates, hearts are what you pay with */
export const MISSION = {
  /** kept for older code paths (the gate count is NEED in story.ts) */
  need: [2, 3, 3, 2],
  villageGap: [190, 280],
  /** the shortest the world holds still after a saved village or glade (then it waits for the player) */
  moment: { village: 1.2, glade: 1.6 },
  heartGap: [300, 460], weaponGap: [160, 260] as [number, number], maxHearts: 6, hunters: [1, 1, 1, 2], sanctuary: 120, gateAhead: 900,
  /** how far each way of a fork lies from the road, and how far ahead the fork shows */
  forkOff: [215, 255], forkAhead: 380,
  /** monsters made from what was forgotten, beyond the usual hunt */
  turnedMax: 3,
  /** the quiver at the start of each ride */
  arrows: 4, villageArrows: 3,
  wispGap: [240, 400] as [number, number],
  /** a ford in each of the first three lands, this far past its gate (m) */
  fordAt: [380, 700] as [number, number],
  /** the mission rides a little slower than the other two: it is a story */
  pace: 0.78,
  /** the monsters of the mission, in the order they come: a new kind every two chapters */
  order: ["hollow", "hound", "spitter", "burrower", "hands", "collector"],
  /**
   * a chapter: the first comes this far into a land, the next this far after the last (m);
   * `limit` is how long the memory lasts before it is forgotten in each land (s);
   * a piece shows `pieceDelay` s after the last one, a missed one comes back after `again` s;
   * `lend`: arrows the memory lends you when the quiver is empty and its light comes
   */
  chapter: {
    first: 0, gap: [70, 110] as [number, number], limit: [80, 74, 70, 66], pieceDelay: 2.2, again: 3, lend: 2,
    /** a chapter is three stretches of `seg` m; following the ribbon, `near` of the stretch must be close to it */
    seg: 480, near: 0.55,
    /** how close to the ribbon's path counts as on it (px either side) */
    width: 32,
    /** the hall: a drum beat every `beat` s, the trees step `step` px */
    beat: 0.65, step: 16,
    /** the hall's rows of trees: one tree every `row` px across the road */
    row: 62, rows: false,
  },
};
/**
 * The endless ride: only the lamp. Weapons come back by themselves; every five minutes the land
 * does something (fog, a storm, a run of fords, rune-stones, the Colossus), then it is quiet for a while.
 */
export const ENDLESS = {
  soulsPerHeart: 10, wispGap: [300, 520] as [number, number], wispSouls: 3,
  /** the lamp is an occasional game, not the goal: the first lights after this many metres, then a new lamp every so often */
  lampFirst: 250, lampGap: [450, 750] as [number, number],
  /** now and then a village: a heart for its souls, and points for each soul */
  villageFirst: 380, villageGap: [650, 1000] as [number, number], soulPts: 100,
  arrows: 3, arrowEvery: 4, maxArrows: 6, trapEvery: 30, maxTraps: 2,
  /** the first event (s into the ride), then one every `every` s; each lasts its own time, then `calm` s of quiet */
  firstEvent: 200, every: 300, calm: 30,
  /** lamp length by minutes ridden: 3 lights, then 4 from 10 min, 5 from 25 min; mirrored lamps from 10 min */
  lampAt: [600, 1500], mirrorFrom: 600, mirrorP: 0.3,
  /** points for a right light, and for a full lamp per light in it */
  lightPts: 20, lampPts: 150,
};
export type EndlessEvent = "fog" | "storm" | "fords" | "runes" | "boss";
export const EVENTS: Record<EndlessEvent, { name: string; len: number; say: string }> = {
  fog: { name: "Fog", len: 60, say: "Fog comes down over the land. You will see things late." },
  storm: { name: "Storm", len: 60, say: "A storm breaks. The hunt runs faster in the rain." },
  fords: { name: "The fords", len: 80, say: "The land floods: ford after ford ahead." },
  runes: { name: "Rune-stones", len: 50, say: "Rune-stones rise along the road. Take them, and cast." },
  boss: { name: "The Colossus", len: 100, say: "The ground shakes." },
};
/** The hunt: five minutes, nothing to gather, only the monsters. What counts is how many you bring down, and whether you live. */
export const EXTREME = {
  time: 300, boss: 240, heartGap: [110, 180] as [number, number], every: 50, arrows: 6, arrowEvery: 2.2, maxArrows: 9, trapEvery: 20, maxTraps: 3, healEvery: 150,
  /** hunters at once, every 100 s */
  hunters: [3, 3, 4, 4, 5, 6], respawn: 1.3,
  /** metres added for what turns up (all obstacles and monsters from the start) */
  mOff: 3000,
};
/**
 * The spring ride (where the hunt was): ten minutes of spring, and nothing hunts her. Catch the stray sheep (they run
 * from her) and pick up the wreaths lying in the grass; a crash still costs a heart. All of it in time, or nothing:
 * then golden boughs, the only place they grow, for the forge and the endless ride.
 */
export const CALM = {
  time: 600,
  levels: [
    { name: "Gentle", sheep: 10, wreaths: 3, boughs: 120 },
    { name: "Steady", sheep: 20, wreaths: 7, boughs: 300 },
    { name: "Hard", sheep: 30, wreaths: 12, boughs: 600 },
  ],
  /** metres between flocks of stray sheep, and how many in each */
  strayGap: [90, 170] as [number, number],
  flock: [3, 5] as [number, number],
  /** a wreath lies in this share of the cells */
  wreath: 0.035,
};
/** how much of each land the rot still holds: all of The Rot, then less and less */
export const RUIN = [1, 0.7, 0.4, 0.2];

/* ---------------- the forge: golden boughs, and what they buy (the endless ride and the hunt only) ---------------- */

export type GearId =
  | "runeDeep" | "runeFire" | "runeRoad"
  | "trapRune" | "trapLong" | "trapBurst"
  | "comp" | "compPack"
  | "shoe" | "saddle" | "fodder" | "leap";
export type Gear = { id: GearId; group: "Rune" | "Trap" | "Friend" | "Mount"; name: string; help: string; cost: number; needs?: GearId };
/** in the order the forge shows them; some need the one before. No bows, no blades: the rune is her only weapon */
export const GEAR: Gear[] = [
  { id: "runeDeep", group: "Rune", name: "A longer ribbon", help: "Your ribbon holds eight lights instead of six.", cost: 240 },
  { id: "runeFire", group: "Rune", name: "Ring of fire", help: "A strike no longer takes one monster: a ring of green fire burns all round you.", cost: 600 },
  { id: "runeRoad", group: "Rune", name: "The green road", help: "A strike also opens a road of green light for 10 seconds: you ride through anything (the monsters do not).", cost: 1300, needs: "runeFire" },
  { id: "trapRune", group: "Trap", name: "The rune trap", help: "Z draws a rune of roots on the road behind you: whatever runs into it is caught. You carry two, and they grow back, one every 20 s.", cost: 300 },
  { id: "trapLong", group: "Trap", name: "Long roots", help: "Your rune traps lie wide across the road: harder to run round.", cost: 420, needs: "trapRune" },
  { id: "trapBurst", group: "Trap", name: "Bursting roots", help: "A sprung trap bursts and catches every monster near it.", cost: 650, needs: "trapLong" },
  { id: "comp", group: "Friend", name: "A friend of the field", help: "A hound runs with you from the start, and the animals of the field join you on the road.", cost: 350 },
  { id: "compPack", group: "Friend", name: "The pack", help: "Up to three animals run with you at once.", cost: 900, needs: "comp" },
  { id: "shoe", group: "Mount", name: "Silver shoes", help: "Your mount turns a fifth more sharply.", cost: 200 },
  { id: "saddle", group: "Mount", name: "Deep saddle", help: "Once every 20 seconds a crash costs you no heart: you keep your seat.", cost: 480 },
  { id: "fodder", group: "Mount", name: "Oats of the Otherworld", help: "One heart more at the start, and one more you can carry.", cost: 420 },
  { id: "leap", group: "Mount", name: "Salmon-leap", help: "Jumps last half as long again, clear rocks too, and land further on.", cost: 650 },
];
/** the weapons' upgrades and the mount's: only one of each rides with you at a time */
export const isMountGear = (id: string) => GEAR.find((g) => g.id === id)?.group === "Mount";
/** a save from before the loadout: the last weapon and mount upgrade bought ride along */
export const equipOf = (owned: string[], equip?: { weapon?: string; mount?: string }) =>
  equip ?? { weapon: [...owned].reverse().find((id) => !isMountGear(id)), mount: [...owned].reverse().find(isMountGear) };
/** what is in force for the equipped pair: the equipped upgrade and the steps it was built on (a later upgrade keeps the earlier steps) */
export function activeGear(owned: string[], equip?: { weapon?: string; mount?: string }): GearId[] {
  const out: GearId[] = [];
  equip = equipOf(owned, equip);
  for (const id of [equip.weapon, equip.mount]) {
    let g = GEAR.find((o) => o.id === id && owned.includes(o.id));
    while (g) {
      out.push(g.id);
      g = g.needs ? GEAR.find((o) => o.id === g!.needs) : undefined;
    }
  }
  return out;
}
/** what a ride brings in golden boughs */
export const BOUGHS = { light: 1, lamp: 6, wisp: 1, village: 2, kill: 1, huntWon: 10 };
