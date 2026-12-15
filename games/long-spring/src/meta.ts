/**
 * Everything that lasts between runs: missions and the score multiplier, the daily word,
 * the chosen rider and colours, settings and the best score. Saved in this browser only.
 */
import { DEFAULT_LOOK, WORDS, type Look, type MountId, type RiderId } from "./config";

/** What a run counts. Missions are always "in one run". */
export type Stats = {
  metres: number;
  seeds: number;
  logs: number;
  /** stone arches ducked under */
  branches: number;
  pitted: number;
  crashed: number;
  trapped: number;
  arrowKills: number;
  /** monsters given a heart (X): they turn back into what they were */
  heartsGiven: number;
  companions: number;
  /** the longest stretch without losing a heart, m */
  clean: number;
  /** spring gates ridden through the arch */
  gates: number;
  /** animals and villagers the monsters ate */
  animalsLost: number;
  peopleLost: number;
  /** villages left behind with nobody taken */
  villagesSafe: number;
  /** the mission: souls saved, villages saved and lost, memories found on this ride */
  souls: number;
  villagesSaved: number;
  villagesLost: number;
  memoriesFound: number;
  /** runes cast, fords crossed dry, soul-lights and memories shot */
  spells: number;
  fords: number;
  wisps: number;
  /** lamps filled in the endless ride */
  lamps: number;
  /** monsters brought down, by any means */
  kills: number;
  /** memories forgotten on this ride */
  memoriesLost: number;
  /** golden boughs won on this ride */
  /** the spring ride: sheep brought home, wreaths found, and of how many (the level) */
  calmSheep?: number;
  calmWreaths?: number;
  calmLevel?: number;
  boughs?: number;
};

export const emptyStats = (): Stats => ({
  metres: 0, seeds: 0, logs: 0, branches: 0, pitted: 0, crashed: 0, trapped: 0,
  arrowKills: 0, heartsGiven: 0, companions: 0, clean: 0,
  gates: 0, animalsLost: 0, peopleLost: 0, villagesSafe: 0,
  souls: 0, villagesSaved: 0, villagesLost: 0, memoriesFound: 0, spells: 0, fords: 0, wisps: 0, lamps: 0, kills: 0, memoriesLost: 0,
});

export type Mission = { stat: keyof Stats; goal: number; text: string };

const m = (stat: keyof Stats, goal: number, text: string): Mission => ({ stat, goal, text });
const n = (x: number) => x.toLocaleString("en-GB");

/** The missions in the order they are handed out; three are open at a time. */
const LIST: Mission[] = [
  m("metres", 500, "Ride 500 m"),
  m("crashed", 1, "Lead a monster into a tree or a rock"),
  m("lamps", 1, "Fill your lamp"),
  m("logs", 3, "Jump over 3 fallen trunks"),
  m("pitted", 1, "Lead a monster into a burning pit"),
  m("metres", 1000, "Reach First Green (1,000 m)"),
  m("gates", 1, "Ride through the arch of a spring gate"),
  m("branches", 3, "Duck under 3 stone arches"),
  m("kills", 2, "Bring down 2 monsters in one ride"),
  m("clean", 600, "Ride 600 m without losing a heart"),
  m("arrowKills", 1, "Strike a monster down with the rune"),
  m("spells", 3, "Use your rune 3 times in one ride"),
  m("lamps", 3, "Fill your lamp 3 times in one ride"),
  m("pitted", 3, "Lead 3 monsters into pits"),
  m("crashed", 2, "Lead 2 monsters into trees or rocks"),
  m("kills", 5, "Bring down 5 monsters in one ride"),
  m("metres", 2000, "Reach Deep Green (2,000 m)"),
  m("logs", 15, "Jump over 15 fallen trunks"),
  m("crashed", 5, "Lead 5 monsters into trees or rocks"),
  m("arrowKills", 3, "Strike 3 monsters down with the rune"),
  m("clean", 1500, "Ride 1,500 m without losing a heart"),
  m("logs", 8, "Jump over 8 fallen trunks"),
  m("fords", 2, "Cross 2 fords without slipping"),
  m("spells", 8, "Use your rune 8 times in one ride"),
  m("lamps", 2, "Fill your lamp twice in one ride"),
  m("lamps", 6, "Fill your lamp 6 times in one ride"),
  m("metres", 5000, "Reach Bloom (5,000 m)"),
  m("kills", 12, "Bring down 12 monsters in one ride"),
  m("pitted", 8, "Lead 8 monsters into pits"),
  m("arrowKills", 10, "Strike 10 monsters down with the rune"),
  m("metres", 7500, "Ride 7,500 m"),
  m("lamps", 10, "Fill your lamp 10 times in one ride"),
  m("metres", 10000, "Ride the whole Long Spring (10 km)"),
];

/** After the list runs out, the same kinds come back, harder each round. */
export function missionAt(i: number): Mission {
  if (i < LIST.length) return LIST[i];
  const round = Math.floor((i - LIST.length) / 6) + 2;
  const kinds: Mission[] = [
    m("pitted", 4 * round, `Lead ${4 * round} monsters into pits`),
    m("crashed", 6 * round, `Lead ${6 * round} monsters into trees or rocks`),
    m("lamps", 4 * round, `Fill your lamp ${n(4 * round)} times`),
    m("clean", 1000 * round, `Ride ${n(1000 * round)} m without losing a heart`),
    m("kills", 6 * round, `Bring down ${6 * round} monsters in one ride`),
    m("arrowKills", 4 * round, `Strike ${4 * round} monsters down with the rune`),
  ];
  return kinds[(i - LIST.length) % kinds.length];
}

export type Settings = {
  slow: boolean;
  visible: boolean;
  lessBlood: boolean;
  calm: boolean;
  sound: boolean;
  /** go full screen when a ride starts */
  full: boolean;
  /** the voice and the drum */
  music: boolean;
  musicVol: number;
  soundVol: number;
  /** on a phone: steer with a finger anywhere on the picture instead of the left stick */
  finger: boolean;
};

export type Save = {
  best: number;
  bestMetres: number;
  /** most souls saved on one endless ride (old) */
  bestSouls: number;
  /** most lamps filled on one endless ride */
  bestLamps: number;
  /** the hunt: most monsters brought down in ten minutes, and how often it was outlasted */
  bestKills: number;
  huntsWon: number;
  /** the spring ride: the levels done, by index */
  calmWon?: number[];
  /** 2: the book of fourteen chapters (older saves had 24 memories, which are let go) */
  book: number;
  /** missions completed so far = multiplier − 1 (plus daily words) */
  multiplier: number;
  /** the three open missions, as indexes into missionAt */
  open: number[];
  nextMission: number;
  rider: RiderId;
  mount: MountId;
  looks: Record<RiderId, Look>;
  settings: Settings;
  word: { day: string; got: number; done: boolean };
  seenSword: boolean;
  seenMonsters: string[];
  /** monsters brought down at least once: the bestiary tells all about them */
  killedMonsters: string[];
  /** obstacles the game has already explained */
  seenKinds: string[];
  wins: number;
  /* the mission */
  /** finished (or skipped) The First Morning */
  tutorialDone: boolean;
  /** the skills a memory has given back that have been shown once at the start of a chapter */
  taught?: string[];
  /** skills ever given back, even before beginning the story again: the endless ride, the hunt and the creatures keep them */
  skillsEver?: string[];
  /** the painted prologue has played before the first chapter (only once, on the very first story) */
  prologueBook?: boolean;
  /** the prologue and the codex have been shown once */
  prologueSeen: boolean;
  /** the opening pictures have been seen */
  introSeen?: boolean;
  /** the furthest land reached in the mission (0–3); the endless ride is set there. 4 = the mission is done */
  furthestLand: number;
  /** a fallen Brigid rises again at the start of this land */
  checkpoint: number;
  /** chapters reached (indexes into MEMORIES): a memory glimpsed, even if it was then forgotten */
  memories: number[];
  /** memories won back: they show clear in the book */
  clear: number[];
  /** this story's ride through (since it was last begun): how each chapter came back, 0–3 */
  runThirds?: number[];
  /** this story's crossroads: which face of each memory was kept, hers or the land's (by MEMORIES index) */
  faces?: Record<number, "her" | "land">;
  /** the hearts she carries from chapter to chapter in the story */
  storyHearts?: number;
  /** the face the book shows for each crossroads memory (the last one chosen, kept across stories) */
  bookFaces?: Record<number, "her" | "land">;
  /** the best each chapter has come back: thirds of its picture in colour (0–3), by MEMORIES index */
  thirds: number[];
  /** the chapter a fallen Brigid rises again at */
  chapterAt: number;
  /** everyone named she has saved, newest last (kept to the last 400) */
  named: string[];
  /** all souls ever saved, and the best ending (souls + reborn) */
  soulsTotal: number;
  bestEnding: number;
  endings: number;
  /** the story, across all its rides: souls given a heart, and souls passed by or lost with their village */
  storySaved?: number;
  storyLost?: number;
  /** the Colossus became a man again in this story (the other ending) */
  redeemed?: boolean;
  /** the other ending has been seen at least once */
  together?: number;
  /** golden boughs to spend at the forge, and what has been bought there */
  boughs?: number;
  gear?: string[];
  /** the loadout: one weapon upgrade and one mount upgrade ride along */
  equip?: { weapon?: string; mount?: string };
  /** how many rides have shown the weapon hint */
  weaponHints?: number;
  /** the ends of the road found so far */
  ends?: ("together" | "alone" | "strangers" | "limbo")[];
};

const KEY = "long-spring-v2";

export const today = () => new Date().toISOString().slice(0, 10);

export function wordOfDay(day = today()) {
  const d = Math.floor(Date.parse(day) / 86400000);
  return WORDS[((d % WORDS.length) + WORDS.length) % WORDS.length];
}

export function freshSave(calm = false): Save {
  return {
    best: 0,
    bestMetres: 0,
    bestSouls: 0,
    bestLamps: 0,
    bestKills: 0,
    huntsWon: 0,
    book: 6,
    multiplier: 1,
    open: [0, 1, 2],
    nextMission: 3,
    rider: "dryad",
    mount: "elk",
    looks: { ...DEFAULT_LOOK },
    settings: { slow: false, visible: false, lessBlood: false, calm, sound: false, full: false, music: true, musicVol: 0.6, soundVol: 0.8, finger: false },
    word: { day: today(), got: 0, done: false },
    seenSword: false,
    seenMonsters: [],
    killedMonsters: [],
    seenKinds: [],
    wins: 0,
    tutorialDone: false,
    prologueSeen: false,
    furthestLand: 0,
    checkpoint: 0,
    memories: [],
    clear: [],
    thirds: [],
    chapterAt: 0,
    named: [],
    soulsTotal: 0,
    bestEnding: 0,
    endings: 0,
  };
}

export function loadSave(): Save {
  const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const base = freshSave(calm);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const old = JSON.parse(raw) as Partial<Save>;
    const s = { ...base, ...old } as Save;
    s.looks = { ...DEFAULT_LOOK, ...s.looks };
    s.settings = { ...base.settings, ...s.settings };
    if (s.word.day !== today()) s.word = { day: today(), got: 0, done: false };
    const ids = ["hollow", "hound", "spitter", "burrower", "hands", "collector", "colossus"];
    s.seenMonsters = (s.seenMonsters ?? []).filter((x) => ids.includes(x));
    s.killedMonsters = (s.killedMonsters ?? []).filter((x) => ids.includes(x));
    s.thirds = Array.isArray(s.thirds) ? s.thirds : [];
    for (const i of s.clear) if (!(s.thirds[i] >= 3)) s.thirds[i] = 3;
    if ((old.book ?? 1) < 2) {
      // the book was rewritten: 24 memories became 14 chapters, and the lands start over
      s.memories = [];
      s.clear = [];
      s.thirds = [];
      s.chapterAt = 0;
      s.book = 2;
    }
    if (s.book < 3) {
      // fourteen chapters became twelve: Counting went into The hall, The bridge into To see the sea
      const to = [0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11];
      const map = (xs: number[]) => [...new Set(xs.map((i) => to[i] ?? i))];
      s.memories = map(s.memories);
      s.clear = map(s.clear);
      const thirds: number[] = [];
      s.thirds.forEach((v, i) => (thirds[to[i] ?? i] = Math.max(thirds[to[i] ?? i] ?? 0, v ?? 0)));
      s.thirds = thirds;
      s.runThirds = undefined;
      const faces = (f?: Record<number, "her" | "land">) => (f ? Object.fromEntries(Object.entries(f).map(([k, v]) => [to[+k] ?? +k, v])) : f);
      s.faces = faces(s.faces);
      s.bookFaces = faces(s.bookFaces);
      s.chapterAt = to[s.chapterAt] ?? 0;
      s.book = 3;
    }
    if (s.book < 4) {
      // the sword is gone from the game: what was paid for its upgrades at the forge comes back as golden boughs
      const BLADES: Record<string, number> = { blade1: 220, blade2: 520, blade3: 1100, bladeRound: 700, bladeCleave: 1400 };
      const had = (s.gear ?? []).filter((id) => id in BLADES);
      if (had.length) {
        s.boughs = (s.boughs ?? 0) + had.reduce((n, id) => n + BLADES[id], 0);
        s.gear = (s.gear ?? []).filter((id) => !(id in BLADES));
        if (s.equip?.weapon && s.equip.weapon in BLADES) s.equip = { ...s.equip, weapon: undefined };
      }
      // the road no longer parts: the crossroads of this story are let go (the book keeps both faces of a memory)
      s.faces = {};
      s.book = 4;
    }
    if (s.book < 5) {
      // the story was retold as four seasons: the chapters moved (The cup is now the land's page of The voice below,
      // Inside out the land's page of Too many teeth; The wreaths and The empty graves are new and start empty)
      const to = [0, 1, 4, 5, 3, 5, 7, 7, 8, 9, 10, 11];
      const map = (xs: number[]) => [...new Set(xs.map((i) => to[i] ?? i))];
      s.memories = map(s.memories);
      s.clear = map(s.clear);
      const thirds: number[] = [];
      s.thirds.forEach((v, i) => (thirds[to[i] ?? i] = Math.max(thirds[to[i] ?? i] ?? 0, v ?? 0)));
      s.thirds = thirds;
      s.runThirds = undefined;
      const faces = (f?: Record<number, "her" | "land">) => (f ? Object.fromEntries(Object.entries(f).map(([k, v]) => [to[+k] ?? +k, v])) : f);
      s.bookFaces = faces(s.bookFaces);
      s.chapterAt = to[s.chapterAt] ?? 0;
      s.book = 5;
    }
    if (s.book < 6) {
      // the bow is gone from the forge too: what was paid for its upgrades comes back as golden boughs;
      // whoever had bought root-trap upgrades gets the rune trap they now grow from
      const BOWS: Record<string, number> = { bowTwin: 240, bowSeek: 480, bowHeart: 1250 };
      const gear = s.gear ?? [];
      const had = gear.filter((id) => id in BOWS);
      s.boughs = (s.boughs ?? 0) + had.reduce((n, id) => n + BOWS[id], 0);
      let keep = gear.filter((id) => !(id in BOWS));
      if (keep.some((id) => id === "trapLong" || id === "trapBurst") && !keep.includes("trapRune")) keep = ["trapRune", ...keep];
      s.gear = keep as typeof s.gear;
      if (s.equip?.weapon && s.equip.weapon in BOWS) s.equip = { ...s.equip, weapon: undefined };
      s.book = 6;
    }
    return s;
  } catch {
    return base;
  }
}

export function writeSave(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the game still works, it just forgets */
  }
}
