/**
 * The Long Spring: the game itself. One class, one canvas, one loop.
 *
 * The world: y grows in the direction you ride (down the screen), x is sideways and endless.
 * You stay near the top of the screen; the land comes up at you from below.
 * The monsters come from behind (the top of the screen), are a little faster than you,
 * and leap at you when they are close. You can't outrun them: lead them into things.
 */
import {
  BIOMES, ENDLESS, EVENTS, EXTREME, FORD, GOAL_M, LIFE, MISSION, MONSTERS, OBSTACLES, RUIN, RUNE, SPELLS, TUNE, huntersAt,
  type EndlessEvent, type Kind, type Look, type MonsterId, type Mount, type PickKind, type Rider, type SpellId,
} from "./config";
import { CHAPTER_LANDS, PEAK_AT, PEAK_LEN, waveAt, type PeakId } from "./chapters";
import { emptyStats, type Mission, type Settings, type Stats } from "./meta";
import {
  FALLEN, GROUND_TILE, HERO, HERO_FRAMES, allLands, landGround, landSet, shade, boneSprites, ruinSprites, companionRun, fallenFrame, heroFrame, heroFrames, letterStone, mix, monsterFrames, pickSprites, trapSet,
  type Land, type Picks, type Spr,
} from "./sprites";
import { hash2, rng } from "./rand";
import { drawBlight, drawHeart, rotted, sick, type Blight } from "./blight";
import { keep, watchPictures } from "./care";
import { Woods } from "./woods";
import { HUNTER, LEARNS, MOVES, RING, drawCrack, drawFlow, drawWell, leanArt, plateArt, ringArt, trunkArt, type Crack, type Lean, type Shed, type Trunk } from "./moves";
import { WILD, elkFrame, mantleFrame, sidheFrame, wildFrame, type WildId } from "./wild";
import { GREAT, SMALL, SMALL_LIGHT, VISIONS, glass, rimmed, wheelArt } from "./vision";
import { HUNT_HOURS, FORM_OF, HOURS, ID_OF, NAMES, NIGHT, CUP, type Beat, type Hour, type Slide } from "./night";
import { GATE, KING_BOX, burntWords, castShadow, drawSlide, drawWayside, gateArt, gateGlow, kingFrames, lazily, nightArt, type GateArt, type KingForm, type NightArt, type WaysideId } from "./night-art";
import { sfx, soundFrame, still } from "./sound";
import { duckMusic, setMusicFlow } from "./music";
import {
  SPRING_TREE, animalSprites, cottageSprites, gateSprite, springTreeSprites, villagerSprites, wellSprite, VILLAGER_KINDS,
  type AnimalId,
} from "./art-life";
import { bakeScene, liveScene, type SceneArt } from "./scenes";
import { drawOghamLight, markSet, type Marks } from "./art-magic";
import { celticCross, drawBeast, drawBogPlants, drawKnot, drawPenHalf, drawPools, drawRipples, drawTriskele, makePool, penKnot, type Beast, type Pool } from "./art-farm";
import { KING_HEARTS, RETURN_RUNES, RULE_NEED, RULE_SPAWN, endingOf, type ChapterRule, type EndingId, type Face } from "./story";
/** the share of the way close to the ribbon that brings it all back */
const RIBBON_WHOLE = 0.7;
import { BOUGHS, MAY, type GearId } from "./config";
import { FIRST_CHAPTER, GIFTS, MEMORIES, NEED, STORY, chapterNo, VILLAGE_KINDS, type ChapterPlace, line as folkLine, personName, type GiftId, type VillageKind, type VillageSize } from "./story";

/** the height of the view in world units, whatever the screen */
export const VIEW_H = 600;
const PY_AT = 0.3; // where you ride, from the top
const CELL = 160;

type Obstacle = { id: number; kind: Kind; x: number; y: number; w: number; h: number; v: number; dead?: boolean; still?: boolean; wall?: boolean; cleared?: boolean; vid?: number; scar?: boolean; t0?: number; /** a pillar of a stone gate: drawn with its gate */ gate?: boolean; /** she kicked off from it */ kicked?: number; near?: boolean; /** one of the great old trees in the heart of a wood */ big?: boolean };
type Pick = { id: number; kind: PickKind; x: number; y: number; taken?: boolean; letter?: string };
/** life in the woods: crows and flies in the rot, butterflies and small birds where it is green */
type Critter = { kind: "crow" | "flies" | "butterfly" | "finch"; x: number; y: number; ph: number; c: string; flown?: number };
type Cell = { obs: Obstacle[]; picks: Pick[]; scar?: boolean; life?: Critter[]; decor?: { x: number; y: number; v: number }[] };
type MState = "emerge" | "run" | "windup" | "lunge" | "recover" | "stunned" | "rooted" | "flee" | "dying" | "gone" | "under" | "burst" | "swell" | "reach";
/** something alive the monsters would eat: an animal crossing, or someone from a village */
type Prey = {
  id: number; kind: AnimalId | "villager"; v: number; x: number; y: number; vx: number; vy: number;
  state: "idle" | "run" | "flee" | "safe" | "eaten" | "cheer" | "leave"; t: number; dir: number; door?: { x: number; y: number }; village?: number;
};
/** a village of the mission: it waits for a heart, then it is saved, or it is lost */
type Village = {
  id: number; kind: VillageKind; name: string; size: VillageSize; x: number; y0: number; y1: number;
  /** the glowing ring at its heart */
  ax: number; ay: number;
  /** spared: its people were led away by a healed glade; left: a glade nobody healed */
  state: "waiting" | "saved" | "lost" | "spared" | "left"; t: number; names: string[]; memory: number; told: boolean;
  /** a glade's memory that was found before: this time it comes back clear */
  clarify?: boolean;
  tree?: { x: number; y: number; big: boolean };
  /** the other way of a fork, and where the road splits */
  pair?: number; fork?: { x: number; y: number };
};
/** a gate of spring, standing where the next land begins */
type Gate = { y: number; land: number; gold: boolean; passed: boolean; hidden?: boolean };
type Pt = { x: number; y: number };
/** a sheep of His eyes: grazing, running from her, caught (it trots behind), or got away */
type Sheep = Pt & { state: "graze" | "flee" | "caught" | "lost" | "home"; seed: number; ph: number; t: number; dir: number; turn: number; vy?: number };
/** a flower for the wreath, on the road */
type Bloom = Pt & { c: number; got: number; ph: number; wrong?: boolean };
type Leaf = Pt & { vx: number; vy: number; rot: number; c: string };
export type Mode = "endless" | "mission" | "tutorial" | "extreme";
/** what Brigid remembers how to do: the first memories give them back */
export type Skill = "friends" | "heart" | "trap" | "bow" | "rune";
/** no hour of the night gives a skill back any more */
export const SKILL_OF: (Skill | null)[] = [];
/** what the open rides fight with: the tutorial teaches it, the story has no weapons at all */
export const SKILLS: Skill[] = ["trap", "rune", "bow"];
export const SKILL_INFO: Record<Skill, { name: string; key: string; teach: string; voice: string }> = {
  friends: { name: "Friends of the field", key: "", teach: "An animal crosses the road: ride into its path and it runs with you, and stands between you and the hunt.", voice: "The wild ones were always your friends, Mama. Ride into their path, and they’ll run with you." },
  heart: { name: "A heart to give", key: "X", teach: "When a monster is right behind you, press X: you give it one of your hearts. It falls, and gets up as what it was before the rot: a man, or a beast that runs with you. Your last heart you keep.", voice: "You gave him your heart once, Mama. Give it to what hunts us, and it remembers what it was." },
  trap: { name: "Traps", key: "Z", teach: "Press Z: a trap falls behind you. Whatever runs into it is caught.", voice: "The roots will help you. Leave them behind you, and they hold whatever follows." },
  bow: { name: "The bow", key: "Space", teach: "Hold Space: the bow swings behind you. Let go when it points at the hunt.", voice: "Your bow, Mama, from the first thorn that ever blossomed. Your hands remember it." },
  rune: { name: "Runes", key: "R", teach: "Ride through a rune-stone, then press R and the arrow it shows: a ring of green fire rolls out round you.", voice: "The old signs are coming back to you, Mama, stroke by stroke." },
};
type Monster = {
  /** which of his seven faces he wears (the story) */
  form?: KingForm;
  id: number; type: MonsterId; x: number; y: number; vx: number; state: MState; timer: number; cool: number;
  judged: Set<number>; dodgeT: number; dodgeDir: number; blind: number; flinch: number; phase: number;
  /** drawn this much higher than it stands (a leap) */
  hop?: number;
  aimX: number; lure?: Companion; how?: "pit" | "trap" | "arrow" | "heart" | "hound" | "dawn" | "beam";
  /** hearts she has given it (the Colossus: ten, and the king remembers) */
  given?: number;
  /** when lianas from a root trap took hold of it */
  vines?: number;
  /** meals: each one makes it faster and quicker to leap */
  fed?: number;
  /** the Colossus, being turned back into a man by the souls she saved */
  redeeming?: boolean;
  /** made from the people of a lost village */
  turned?: boolean;
  /** what is left of it (arrows), and a flash when hit */
  hp: number; hitT: number;
  /** which side it flees to, the Collector's stolen soul */
  side: number; stolen?: { kind: "piece" | "lamp" | "arrows"; n: number };
  /** the Hands: where the arm is thrown */
  reachX?: number;
};
export type LampColour = "green" | "gold" | "blue";
export const LAMP: Record<LampColour, { rgb: string; core: string; name: string; gift: string }> = {
  // on the endless ride the lights are flowers for a garland: red campion, primrose, bluebell (each its own shape, not colour alone)
  green: { rgb: "232,67,90", core: "#ffd0d8", name: "campion", gift: "a heart" },
  gold: { rgb: "255,214,80", core: "#fff4c8", name: "primrose", gift: "three arrows" },
  blue: { rgb: "90,138,240", core: "#e0f0ff", name: "bluebell", gift: "a quiet step: they lose you for a while" },
};
/** the garland's flowers are the wreath's: red campion, primrose, bluebell */
const LAMP_BLOOM: Record<LampColour, number> = { green: 0, gold: 1, blue: 2 };
type LampLight = { id: number; row: number; colour: LampColour; x: number; y: number; ph: number; gone?: boolean; taken?: boolean };
type Spit = { x: number; y: number; tx: number; ty: number; t: number; dur: number };
type Puddle = { x: number; y: number; t: number; hit?: boolean };
type Companion = { kind: "hound" | "raven" | "doe" | "fox" | "hare"; x: number; y: number; state: "follow" | "fight" | "rest" | "scared" | "away" | "gone"; t: number; target?: Monster; vx: number; kills?: number; back?: number };
type Dir4 = "up" | "down" | "left" | "right";
type Ford = { id: number; y0: number; y1: number; cx: number; land: number; rows: { y: number; xs: number[]; ok: number; passed?: boolean }[]; lit: number; bridged?: boolean; slipped?: boolean; told?: boolean; counted?: boolean };
type Wisp = { id: number; x: number; y: number; vx: number; ph: number; memory: number; clarify: boolean; hit?: number; piece?: boolean };
/** a chapter of the mission: a memory coming back, and the forgetting that runs against it */
type Chapter = {
  i: number; t: number; startM: number; seg: number;
  /** at a crossroads chapter: the way she took halfway along (the rest of the chapter is wilder on the land's way, quieter on hers) */
  face?: Face; forked?: boolean;
  /** thirds of the picture coloured so far, and whether this stretch went well */
  thirds: number; segHit: boolean; segT: number; nearT: number; done?: boolean;
  /** hits taken in the chapter: three, and the memory is lost */
  hits: number;
  /** how each stretch went, for the card: "ok", "hurt", "far" (lost the ribbon) */
  results: string[];
  /** the ribbon: where it flies, and where it has been */
  ribbon?: { x: number; y: number; cx: number; y0: number; ph: number; tail: { x: number; y: number }[]; cleared: number; on: number; treeY?: number; offT?: number };
  /** the three small lights that ride behind you */
  kids?: { alive: boolean; x: number; y: number; ph: number }[];
  /** the drum of the hall */
  beat?: number; beatT?: number; rowY?: number;
  place?: { x: number; y: number; kind: ChapterPlace; bloom?: number; i?: number; hidden?: boolean; face?: Face };
  shadesPut: number;
  /** the rules that count something: how many done in this stretch, and what is still to come in it (at metres) */
  goal: number;
  /** souls given a heart, and souls passed by, in this chapter: they count only if the chapter is finished */
  saved?: number;
  lostSouls?: number;
  /** the graveyard said once that it goes on until every candle is lit */
  moreSaid?: boolean;
  /** the optional heart said once; the catch prompt shown a few times; the first rope cut */
  shadeSaid?: boolean;
  catchN?: number;
  catchLast?: number;
  ropeCut?: boolean;
  /** lost outright (three crashes in the dance, or the last small light) */
  lost?: boolean;
  /** a friend has already stood between her and the last blow in this chapter */
  guarded?: boolean;
  todo: { m: number; what: "monster" | "patch" | "animal" | "shade" | "rune" | "candle" | "sheep" | "flower" | "ward" | "pen" | "core" | "sign" }[];
  /** The voice below: the pens by the road */
  pens?: Pen[];
  penN?: number;
  penSaid?: boolean;
  penMissSaid?: boolean;
  /** Her name: the round (three), the letter of it, the row of stones on the road, and when the next row comes */
  ogham?: { round: number; letter: number; row: NameStone[]; next: number; flash: number; wrongT: number; /** wrong gates since the name began */ slips: number; /** gates ridden through in this hour */ rode: number };
  /** Inside out: the runes lying in the grass */
  glyphs?: GroundRune[];
  runeN?: number;
  glyphSaid?: boolean;
  /** Her name: the black cores in the rot */
  cores?: Core[];
  coreSaid?: boolean;
  /** His eyes: the sheep, and how many are in */
  flock?: Sheep[];
  herded?: number;
  /** Her name: the wreath and its order, and the flowers on the road */
  wreath?: { seq: number[]; got: number; slideT: number; shake: number };
  blooms?: Bloom[];
  /** how many flowers a wrong one costs */
  lose?: number;
  /** until when nothing can take the daughter: while she learns, and a breath after */
  safeT?: number;
  /** hearts given to those by the road in this chapter: each brings the memory closer */
  given?: number;
  /** the one moment that belongs to this chapter (chapters.ts), and the streams across its road */
  peak?: { id: PeakId; t: number; over?: boolean };
  streams?: { y: number; wet?: boolean }[];
  /** the bare patches of the blossom chapters: ride over them and they green */
  /** the night: the road's own story still to come, how the hour closes, the lights of the cup and the line between them */
  beats: Beat[];
  close?: { t: number; len: number; turned?: boolean };
  sparks?: { x: number; y: number; got?: number }[];
  drawn?: Pt[];
  cupAt?: number;
  sniff?: number;
  hidSaid?: boolean;
  patches: { x: number; y: number; r: number; healed?: number; candle?: boolean; seg?: number; beast?: AnimalId; side?: number }[];
};
/** a tree of the hall: where it stands, and the step it is taking */
type Dancer = Obstacle & { bx?: number; fromX?: number; toX?: number; moveT?: number };
/** someone the rot has touched, standing by the road: give a heart and they live; ride past and they turn */
type Shade = { id: number; x: number; y: number; v: number; state: "wait" | "saved" | "turning" | "gone"; t: number; rot: number; told?: boolean; side: number; owesBack?: boolean };
/** one notch-group of an ogham letter: strokes to the right, to the left, slanting across the stem, dots on it, or short notches straight across (the vowels) */
type Piece = { side: "R" | "L" | "X" | "D" | "A"; n: number };
/** the ogham letters Her name uses: Á I N E, and the stones that only look like them */
const OG: Record<string, Piece> = {
  A: { side: "A", n: 1 }, O: { side: "A", n: 2 }, U: { side: "A", n: 3 }, E: { side: "A", n: 4 }, I: { side: "A", n: 5 },
  B: { side: "R", n: 1 }, L: { side: "R", n: 2 }, F: { side: "R", n: 3 }, S: { side: "R", n: 4 }, N: { side: "R", n: 5 },
  H: { side: "L", n: 1 }, D: { side: "L", n: 2 }, C: { side: "L", n: 4 }, Q: { side: "L", n: 5 }, M: { side: "X", n: 1 }, G: { side: "X", n: 2 }, R: { side: "X", n: 5 },
};
/** her name, and for each letter the stones that only look like it: [far, far, close, close] */
const nameAt = (round: number) => NAMES[Math.min(NAMES.length - 1, round)];
const LOOKALIKE: Record<string, string[]> = { A: ["M", "H", "O", "B"], I: ["R", "U", "E", "N"], N: ["F", "I", "S", "Q"], E: ["C", "S", "I", "U"], B: ["H", "A", "L", "F"], R: ["I", "E", "G", "M"], S: ["N", "C", "F", "L"], G: ["A", "O", "M", "R"], D: ["O", "B", "C", "H"] };
/** where the right gates lead, one after another: back through the hours of the night, and at the last to this one */
const GATE_ROAD = [0, 1, 3, 4, 8, 10];
/** a gate of her name in the ground */
type NameStone = { x: number; y: number; l: string; ok: boolean; state: "stand" | "right" | "wrong" | "dark" | /** ridden past: open still, for whoever comes after */ "left"; t: number; /** what its stone says */ shown?: string; /** it closes as she comes nearer */ shuts?: boolean; /** the quiet gate at dusk: no letter to choose */ safe?: boolean };
/** a rune being drawn: its shape is shown, and she follows its strokes in order; a wrong one begins it again */
type Cast = { dirs: Dir4[]; got: number; t: number; show: number; limit: number; spell: SpellId; end?: number; ok?: boolean; miss?: number; pen?: Pen; keep?: SpellId | null; ret?: Monster };
/** what a wreath is woven on: a chapter, or May Morning */
type WreathHost = { wreath?: { seq: number[]; got: number; slideT: number; shake: number }; blooms?: Bloom[]; goal: number; lose?: number };
/** May Morning: the great wreath, its flowers on the road, and the sheep */
type MayRide = { level: MayLevel; lose: number; wreath: { seq: number[]; got: number; slideT: number; shake: number }; blooms: Bloom[]; goal: number; flock: Sheep[]; herded: number; nextFlowerM: number; nextSheepM: number };
/** a sign of return: a rare golden stone on the last road */

type ReturnStone = { id: number; x: number; y: number; ph: number; got?: number };
/** a rune drawn on a black stone (Inside out): its strokes in order; a wrong one, and it is begun again */
type PenBeast = { kind: Beast; x: number; y: number; vx: number; vy: number; ph: number; flip: boolean; out: boolean; t: number };
type Pen = { x: number; y: number; rx: number; ry: number; gateA: number; knots: number; cut: number; ph: number; state: "shut" | "open" | "missed"; beasts: PenBeast[]; bounce: number; open: number; said?: boolean };
type GroundRune = { x: number; y: number; R: number; nodes: Pt[]; got: number; state: "lit" | "done" | "fail"; t: number; trail: Pt[]; on: boolean };
type Core = { x: number; y: number; ph: number; state: "rot" | "green" | "missed"; t: number; wave: number; shutT?: number };
type Bog = { y0: number; y1: number; pools: Pool[]; reeds: [number, number][]; cotton: [number, number][]; /** frozen over */ rot: boolean };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number; ground?: boolean };

export type Choice = { rider: Rider; mount: Mount; look: Look };

export type MayLevel = "easy" | "hard";
export type Hud = {
  /** the last road: the Colossus is close and she carries a sign of return (R draws it) */
  sign?: boolean;
  /** May Morning: flowers woven of how many, and sheep caught */
  may?: { got: number; of: number; sheep: number; level: MayLevel } | null;
  metres: number; kmh: number; score: number; multiplier: number; hearts: number; maxHearts: number;
  arrows: number; traps: number;
  rune: SpellId | null; casting: boolean; focus: number; homing: number;
  ability: string; abilityReady: number; companion: string | null; companions: number; companionRest: boolean; boughs: number; roadT: number; danger: number;
  biome: string; wordGot: number; aiming: boolean;
  /** the endless ride's lamp: the lights it wants, in order, and how many are in */
  lamp: { want: LampColour[]; got: number; mirror: boolean; streak: number } | null;
  mode: Mode; souls: number; need: number; land: number; finale: boolean; finaleT: number;
  /** the mission's chapter: the memory, its pieces won back, and how far the forgetting has gone (0–1) */
  chapter: { memory: number; got: number; forget: number; kids: number; goal: number; need: number; label: string; frac: number; ribbon?: { pct: number; whole: number } } | null;
  /** the endless ride's event, and the hunt's clock and count */
  event: string | null; timeLeft: number; kills: number; lamps: number;
  /** the world is standing still for a moment (the end of a memory, a choice): no pause menu over it */
  hold: boolean;
  /** what she can do (null: everything), and the skill just learned, glowing until it is first used */
  skills: Skill[] | null;
  fresh: Skill | null;
};

/** soft round glows, painted once per colour and stamped wherever they are needed */
const GLOWS = new Map<string, HTMLCanvasElement>();
keep(() => GLOWS.clear());
function glowCanvas(rgb: string) {
  let c = GLOWS.get(rgb);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    GLOWS.set(rgb, c);
  }
  return c;
}

/** a copy of a sprite with a canvas filter baked in (filters are slow when drawn every frame) */
function tinted(s: Spr, filter: string): Spr {
  const c = document.createElement("canvas");
  c.width = s.c.width;
  c.height = s.c.height;
  const g = c.getContext("2d")!;
  g.filter = filter;
  g.drawImage(s.c, 0, 0);
  return { ...s, c };
}

export type GameEvent =
  | { type: "say"; text: string; important?: boolean }
  /** read out to screen readers only: the same words are written large on the canvas */
  | { type: "live"; text: string }
  | { type: "mission"; slot: number }
  | { type: "letter"; got: number; done: boolean }
  | { type: "lamp" }
  | { type: "biome"; index: number }
  | { type: "seen"; monster: MonsterId }
  | { type: "killed"; monster: MonsterId }
  | { type: "wisp"; memory: number; clear: boolean }
  /** a chapter begins; a piece of it is won back; it is remembered (the world waits `hold` s) or forgotten */
  | { type: "chapter"; memory: number; hearts: number }
  | { type: "piece"; memory: number; n: number; name: string }
  | { type: "memory"; memory: number; saved: boolean; thirds: number; results: string[]; hold: number; hearts: number; got: number; need: number; soulsIn: number; soulsOut: number; face?: Face }
  | { type: "grey"; n: number; why: string }
  | { type: "shade"; saved: boolean }
  | { type: "redeemed" }
  | { type: "epilogue"; ending: EndingId; again: boolean }
  | { type: "fork"; memory: number; first: boolean }
  | { type: "choose"; memory: number }
  | { type: "forkChosen"; face: Face }
  | { type: "headline"; text: string; sub: string; moment?: boolean }
  | { type: "weaponHint"; arrows: number; traps: number; rune: boolean }
  | { type: "gateOpen"; gold: boolean }
  | { type: "event"; name: string }
  | { type: "spell"; spell: SpellId; ok: boolean }
  | { type: "seenKind"; kind: Kind | "prey" | "village" }
  | { type: "saved"; village: string; kind: VillageKind; size: VillageSize; names: string[]; memory: number; clear: boolean; line?: string; gift?: string }
  | { type: "lost"; village: string; kind: VillageKind; size: VillageSize }

  | { type: "tutorial"; step: number; done: boolean }
  /** a memory gave a skill back; then, at the next chapter, it is shown once */
  | { type: "learned"; skill: Skill; memory: number }
  | { type: "taught"; skill: Skill }
  | { type: "lesson"; text: string }
  /** a village saved: the world holds still for `hold` seconds while the card shows what it gave */
  | {
      type: "moment"; village: string; kind: VillageKind; size: VillageSize; names: string[]; gift?: string; giftId?: GiftId; memory: number; clear: boolean; hold: number;
      hearts: number; souls: number; need: number;
    }
  | { type: "end"; win: boolean; cause: string; metres: number; score: number; stats: Stats; mode: Mode; land: number; reborn: number };

export type Options = {
  choice: Choice;
  settings: Settings;
  multiplier: number;
  missions: Mission[];
  word: string;
  wordGot: number;
  seenSword?: boolean;
  seenMonsters: string[];
  seenKinds: string[];
  /** a still picture of the land for the menus: no rider, no monsters, no loop */
  showcase?: boolean;
  /** May Morning: how hard the wreath is (easy: a wrong flower costs three; hard: it costs the whole wreath) */
  may?: MayLevel;
  /** the endless ride, the mission, or The First Morning (default: endless) */
  mode?: Mode;
  /** the land to start in: the mission's checkpoint, or where the endless ride is set */
  startLand?: number;
  /** memories already found (the next marked hamlet carries the next one of its land) */
  memories?: number[];
  /** memories that have already come back clear (found twice) */
  clear?: number[];
  /** the mission: the chapter to ride first (a fallen Brigid rises again at its start) */
  startChapter?: number;
  /** the story so far: souls saved minus souls lost, before this ride */
  soulBalance?: number;
  /** what was bought at the forge (the endless ride and the hunt only) */
  gear?: string[];
  /** the story so far: the Colossus was already turned back into a man on an earlier ride */
  redeemedBefore?: boolean;
  /** the story so far: the chapters already won back whole (all three thirds) */
  wholeBefore?: number[];
  /** the story so far: how each crossroads memory was kept, hers or the land's */
  faces?: Partial<Record<number, Face>>;
  /** the story's hearts, carried from the last chapter (they are her currency) */
  startHearts?: number;
  /** what she remembers how to do (the story, and the endless ride); left out, everything */
  skills?: Skill[];
  /** how well the memory that gave each skill came back (1–3): the friends she can keep follow it */
  skillThirds?: Partial<Record<Skill, number>>;
  /** skills already shown once at the start of a chapter */
  taught?: Skill[];
  /** after a saved village of 4 or 2 the world waits for the player (release); false for bots */
  holdMoments?: boolean;
  onHud: (h: Hud) => void;
  onEvent: (e: GameEvent) => void;
};



/** hit boxes, in world units */
const SIZE: Record<Kind, [number, number]> = {
  tree: [16, 10], boulder: [46, 16], menhir: [20, 10], stone: [18, 8], pit: [50, 20], log: [88, 12], thorns: [84, 12], arch: [104, 12],
  cottage: [104, 46], well: [28, 12], ruin: [70, 16],
  tower: [44, 14], ring: [124, 56], fairythorn: [16, 10], dolmen: [78, 14], ogham: [18, 10],
};
const SEES_AS: Partial<Record<Kind, "tree" | "pit">> = {
  tree: "tree", boulder: "tree", menhir: "tree", stone: "tree", arch: "tree", pit: "pit", cottage: "tree", well: "tree", ruin: "tree",
  tower: "tree", fairythorn: "tree", dolmen: "tree", ogham: "tree",
};
const fmtN = (n: number) => Math.round(n).toLocaleString("en-GB");
/** world x of the gate arches nearest to x (one every 260 px) */
const archX = (x: number) => Math.round((x - 130) / 260) * 260 + 130;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** a frame number that is always inside 0..n-1, also for odd times (NaN or below zero) */
function wrap(i: number, n: number) {
  return Number.isFinite(i) ? ((i % n) + n) % n : 0;
}

export class Game {
  private ctx: CanvasRenderingContext2D;
  W = 400;
  private S = 2;
  private PY = VIEW_H * PY_AT;
  private o: Options;
  private hero: Spr[] = [];
  /** the rider and mount on the ground, drawn the first time it is needed */
  private fallen: Spr | null = null;
  private deathSeed = 1;
  private deathDir = 1;
  private lands: Land[] = [];
  /** the rare places, as each land has them */
  private marks: Marks[] = [];
  /** the next rare place: at how many metres, and what is still in the bag */
  private nextMarkM = 260;
  private markBag: ("tower" | "ring" | "fairythorn" | "dolmen" | "ogham" | "bog")[] = [];
  private mons = {} as Record<MonsterId, Spr[]>;
  private ruinArt: Spr[] = [];
  private boneArt: Spr[] = [];
  private picksArt!: Picks;
  private runArt = {} as Record<"hound" | "raven" | "doe", Spr[]>;
  private trapArt!: Spr;
  private letters = new Map<string, Spr>();
  private life!: { cottage: Spr[]; cottageGrey: Spr[]; cottageLost: Spr[]; well: Spr; folk: Spr[][]; animals: Record<AnimalId, Spr[]>; gates: Spr[]; gold: Spr; trees: Spr[] };

  // world
  private seed = (Math.random() * 1e9) | 0;
  private woods = new Woods(this.seed, 1);
  private cells = new Map<string, Cell>();
  private nextId = 1;
  private t = 0;
  private running = false;
  private over = false;
  private raf = 0;
  private last = 0;
  private hudT = 0;

  // you
  private x = 0;
  private y = 0;
  private vx = 0;
  private speed = 0;
  private air = 0;
  private airDur = 0;
  private duck = 0;
  private hearts: number;
  private inv = 0;
  private stun = 0;
  private dead = 0;
  private won = 0;
  private camX = 0;
  private shake = 0;
  private aimT = -1;
  /** after a fall (or a card), a moment when the bow will not draw: a click left over from before must not shoot */
  private noAim = 0;
  /** the Colossus: seconds to its next lunge, and how long the one in hand lasts */
  private lungeT = 3;
  private lunge = 0;
  /** the Colossus' leap: it gathers itself (a mark on the ground shows where it will come down), then leaps there */
  private leap: { x: number; gather: number; air: number } | null = null;
  private keys = { left: false, right: false };
  private arrows = 0;
  private traps = 0;
  /** the rune you carry, and the one being cast */
  private rune: SpellId | null = null;
  private casting: Cast | null = null;
  /** the endless ride: a lamp to fill with lights, in the right order */
  private lamp: { want: LampColour[]; got: number; spilt: number; mirror: boolean } | null = null;
  private lampStreak = 0;
  private lights: LampLight[] = [];
  /** when the garland's column last slid up */
  private lampSlideT = -9;
  /** the Hands have hold of you */
  private grab: { q: Monster; t: number } | null = null;
  private spits: Spit[] = [];
  private puddles: Puddle[] = [];
  private bossDone = false;
  private lastCast: { ok: boolean; t: number } | undefined;
  private coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
  private homing = 0;
  private bridge = false;
  /** the bow: where the mouse or the right stick points (screen units), and the calm of a drawn string */
  private pointer: { x: number; y: number; t: number } | null = null;
  private stick: number | null = null;
  /** touch steering: how far the left stick is pushed (−1…1), or the world x the finger points at */
  private steerAxis: number | null = null;
  private steerTo: number | null = null;
  private focus = 1;
  private slow = 1;
  private cool = 0;
  /** the animals running with her: the dryad can have three, the others one */
  private comps: Companion[] = [];
  private get comp(): Companion | null {
    return this.comps.find((c) => c.state !== "gone" && c.state !== "away") ?? null;
  }
  private maxComps() {
    const base = this.o.choice.rider.id === "dryad" ? 3 : 1;
    // in the story the friends she keeps follow how well the first memory came back
    const t = this.skills ? this.skillThirds.friends ?? 1 : 0;
    return Math.max(base, t);
  }
  /** null: she can do everything (the hunt, the tutorial's free ride) */
  private skills: Set<Skill> | null = null;
  private skillThirds: Partial<Record<Skill, number>> = {};
  private taught: Skill[] = [];
  /** a skill just given back, glowing in the bar until first used */
  private fresh: Skill | null = null;
  knows(s: Skill) {
    if (s === "friends" || s === "heart") return false;
    return !this.skills || this.skills.has(s);
  }
  private used(s: Skill) {
    if (this.fresh === s) this.fresh = null;
  }
  /** a thing on the road she does not yet know how to use is not there for her */
  private pickOk(kind: PickKind) {
    if (kind === "hound" || kind === "raven" || kind === "doe") return false;
    if (!this.skills) return true;
    if (kind === "bow" || kind === "trap" || kind === "rune") return this.skills.has(kind);
    return true;
  }
  /** a hand that does not remember: said once for each thing */
  private notYet(s: Skill) {
    const k = `noskill-${s}`;
    if (this.o.seenKinds.includes(k)) return;
    this.o.seenKinds.push(k);
    this.say(`${s === "heart" ? "Your heart doesn't remember how to give itself" : `Your hands don't remember ${s === "bow" ? "a bow" : s === "trap" ? "how to set a trap" : s === "rune" ? "the runes" : "this"}`} here.`);
  }
  private canTakeComp() {
    return this.comps.filter((c) => c.state !== "gone").length < this.maxComps();
  }
  /** endless: the next time a friend may stand in for the last heart */
  private guardAt = 0;
  /** a hit frightens a friend now and then: it runs off and comes back in the next chapter */
  private scare() {
    if (this.hearts <= 1) return;
    const c = this.comps.find((o) => o.state === "follow" || o.state === "rest");
    if (!c || Math.random() > 0.4) return;
    c.state = "scared";
    c.t = 0;
    c.vx = 0;
    c.back = this.metres + 600;
    const name = c.kind === "raven" ? "raven" : c.kind === "doe" ? "deer" : c.kind;
    this.float(c.x, c.y - 40, `the ${name} took fright`, "#d8e4ff");
  }
  private compBack(c: Companion) {
    c.state = "follow";
    c.t = 0;
    c.x = this.x + (Math.random() < 0.5 ? -60 : 60);
    c.y = this.y + 30;
    c.back = undefined;
  }
  private mult: number;
  private trail: { t: number; x: number }[] = [];
  private score = 0;
  private endCause = "";

  // the hunt
  private monsters: Monster[] = [];
  private respawn = 1.5;
  private pending: { t: number; n: number }[] = [];
  private placed: { x: number; y: number; alive: boolean; id: number }[] = [];
  private shots: { x: number; y: number; vx: number; vy: number; life: number; spear?: boolean; to?: Obstacle; home?: boolean; skip?: number[] }[] = [];
  private fords: Ford[] = [];
  private fordDone = -1;
  private fordAtM = 0;
  private wisps: Wisp[] = [];
  private soulRun = 0;
  private drops: { x: number; y: number; l: number; s: number }[] = [];
  private fx: Particle[] = [];
  private swing = 0;

  // the clock of the ride (s, real time, not counting held moments), what comes back by itself, and the endless ride's events
  private runT = 0;
  private regen = { a: 0, t: 0, s: 0, h: 0 };
  private event: { name: EndlessEvent; t: number; len: number } | null = null;
  private eventN = 0;
  private nextEventT: number = ENDLESS.firstEvent;
  private calmT = 0;
  private flash = 0;
  /** a rune's beam: it reaches its target in a quarter of a second, strikes, and glows a while */
  private beams: { x0: number; y0: number; x1: number; y1: number; t: number; q?: Monster; hit?: boolean }[] = [];
  /** the rune's fire: a ring of green flame rolling out from her, burning every monster it reaches */
  private waves: { x: number; y: number; t: number; hit: Set<Monster>; r?: number }[] = [];
  private readonly WAVE_R = 440;
  private readonly WAVE_T = 0.7;
  /** the creeping fog: comes now and then, green in the rot, grey as it heals, a bright blue in Bloom */
  private fog: { t: number; len: number } | null = null;
  private nextFogT = 25 + Math.random() * 20;
  private nextRuneT = 0;
  // the mission's chapters
  private chapter: Chapter | null = null;
  private queue: number[] = [];
  private savedLand = 0;
  private nextChapterM = 0;
  private savedRun: number[] = [];
  /** how grey the world is: follows the forgetting, and comes back to colour when a memory is won */
  private forgetVis = 0;
  private mistVis = 0;
  private shades: Shade[] = [];
  /** when a chapter was finished, for the word over the scene */
  private finishAt: { t: number; thirds: number } | null = null;
  /** a failure that matters: red at the edges */
  private redT = -9;
  /** the chapter being ridden (or last ridden) */
  private curCh = 0;
  /** places remembered on this ride, still in sight */
  private places: { x: number; y: number; kind: ChapterPlace; bloom?: number; i?: number }[] = [];
  /** the chapter-end scenes, baked once each */
  private sceneArt: SceneArt | null = null;
  private sceneBaked = new Map<number, Spr>();
  /** the drum's beats, as rings on the ground */
  private pulses: { t: number }[] = [];
  /** people passed by on this ride: they come after you when the next chapter begins */
  private owed = 0;
  /** where the mission starts (the chapter to ride), and the grey of the sleeping villagers */
  private greyFolk: Spr[] = [];
  /** The First Morning's ring of light */
  private tring: { x: number; y: number; ph: number } | null = null;

  // progress
  private stats: Stats = emptyStats();
  private lastHit = 0;
  private biome = 0;
  private trans = { from: 0, t: 1 };
  private wave = -1;
  /** -1 her way (warm) … 1 the land's way (dark) */
  private faceTint = 0;
  /** what she must do now, written large where it happens (by her, or over the thing): not in the bar at the bottom */
  private prompt: { id: string; text: string; key?: string; sub?: string; at?: { x: number; y: number }; t: number; until?: number; below?: boolean } | null = null;
  private showPrompt(id: string, text: string, o: { key?: string; sub?: string; at?: { x: number; y: number }; for?: number; below?: boolean } = {}) {
    if (this.prompt?.id === id && this.prompt.text === text) {
      // the same words: only follow the thing it points at
      this.prompt.at = o.at;
      this.prompt.sub = o.sub;
      return;
    }
    this.prompt = { id, text, key: o.key, sub: o.sub, at: o.at, t: this.t, until: o.for ? this.t + o.for : undefined, below: o.below };
    this.o.onEvent({ type: "live", text: `${text}${o.key ? ` (${o.key})` : ""}${o.sub ? `. ${o.sub}` : ""}` });
  }
  private clearPrompt(id?: string) {
    if (!id || this.prompt?.id === id) this.prompt = null;
  }
  private beatT = 0;
  private done = new Set<number>();
  private wordGot: number;
  private extra: Pick[] = [];

  // life on the road
  private prey: Prey[] = [];
  private villages: Village[] = [];
  private nextAnimal = LIFE.animalsFrom;
  private floats: { x: number; y: number; text: string; t: number; c: string }[] = [];

  // the mission
  private mode: Mode;
  private startLand: number;
  private land: number;
  /** metres added for what turns up when (obstacles, monsters) when you start in a later land */
  private mOff: number;
  private gates: Gate[] = [];
  private souls = 0;
  private need = 0;
  private nextHeart = 140;
  private villageRand = rng((Math.random() * 1e9) | 0);
  private memories: number[];
  private clear: number[];
  private trees: { x: number; y: number; big: boolean; t: number }[] = [];
  private finaleT = 0;
  /** souls saved and lost on this ride (the story keeps the rest) */
  private rideSaved = 0;
  private rideLost = 0;
  private redeem: { q: Monster; t0: number; x: number; y: number } | null = null;
  private redeemed = false;
  private get isRedeemed() {
    return this.redeemed || !!this.o.redeemedBefore;
  }
  /** chapters won back whole on this ride */
  private wholeRide: number[] = [];
  /** how the crossroads were kept on an old story (there are none now) */
  private faces: Partial<Record<number, Face>> = {};
  /** spring comes at the end on every road now */
  private allWhole() {
    return true;
  }
  /** the land always comes back into colour */
  private greyFloor() {
    return 0;
  }
  /** so far, every memory ridden has come back whole (what she can still remember at the Colossus) */
  private wholeSoFar() {
    const all = new Set([...(this.o.wholeBefore ?? []), ...this.wholeRide]);
    for (const i of STORY) if (i < this.curCh && !all.has(i)) return false;
    return true;
  }
  /** Inside out: her hands are turned the wrong way round (not while the world waits, nor in a lesson) */
  private get mirrored() {
    return this.mode === "mission" && !!this.chapter && !!MEMORIES[this.chapter.i].mirror && !this.holding && !this.lesson;
  }
  /** in the graveyard nothing is fought: no weapons, no abilities, the animals only run */
  private get quiet() {
    return !!this.chapter && (MEMORIES[this.chapter.i].rule === "quiet" || !!MEMORIES[this.chapter.i].unarmed);
  }
  /** the end has no spring: the land stays grey round her */
  private noSpring = false;
  private startRedeem(q: Monster) {
    if (this.redeem) return;
    q.redeeming = true;
    q.state = "stunned";
    q.timer = 99;
    q.hp = 1;
    q.vx = 0;
    if (this.grab?.q === q) this.grab = null;
    // it happens where she can see it: a little behind her, on the screen
    const side = q.x < this.x ? -1 : 1;
    q.x = this.x + side * 130;
    q.y = this.y - 40;
    this.redeem = { q, t0: this.t, x: q.x, y: q.y };
    // the world holds still while it happens
    this.freeze = Math.max(this.freeze, 8.6);
    for (const o of this.monsters) if (o !== q && this.hunting(o)) this.kill(o, "dawn");
    this.say("The signs are drawn. The light goes into him, and the crown stays where it was.", true);
    sfx.chime();
  }
  /** the souls stream into the Colossus; then a man kneels where it stood, and goes on ahead */
  private redeemStep() {
    const r = this.redeem;
    if (!r) return;
    const T = this.t - r.t0;
    const q = r.q;
    if (T < 3.2) {
      // lights from every side, flying into him
      const n = Math.random() < 0.9 ? 2 : 0;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = 260 + Math.random() * 140;
        const sx = r.x + Math.cos(a) * d;
        const sy = r.y - 30 + Math.sin(a) * d * 0.6;
        this.fx.push({ x: sx, y: sy, vx: (r.x - sx) * 1.6, vy: (r.y - 30 - sy) * 1.6, life: 0.6, c: ["#ffffff", "#fff4b0", "#b8ffe0"][k % 3], r: 1.6 + Math.random() * 1.2 });
      }
      return;
    }
    if (q.state !== "gone") {
      q.state = "gone";
      this.monsters = this.monsters.filter((o) => o !== q);
      this.burst(r.x, r.y - 30, 70, ["#ffffff", "#fff4a0", "#b8ffe0"], 160);
      this.shake = this.o.settings.calm ? 0 : 0.3;
      sfx.fanfare();
      this.float(r.x, r.y - 90, "Brigid…", "#e8f0ff");
      this.o.onEvent({ type: "headline", text: "It was him", sub: "her king, the father of her daughter: the rot had made him into the Colossus. Her hearts brought him back" });
    }
    const knows = this.wholeSoFar();
    if (T > 4.8 && T - 1 / 60 <= 4.8) this.float(this.x, this.y - 70, knows ? "I forgive you." : "Do I know you?", "#ffe59a");
    if (T > 6.4 && T - 1 / 60 <= 6.4) this.float(r.x, r.y - 90, knows ? "Find me with them. I'll wait." : "You did, once. I'll walk with you.", "#e8f0ff");
    if (T >= 8.4 && !this.redeemed) {
      this.redeemed = true;
      this.redeem = null;
      this.burst(r.x, r.y - 30, 40, ["#ffffff", "#fff4a0"], 90);
      this.say(this.wholeSoFar() ? "He goes on ahead, into the light, and waits for you under the apple tree. The rot has no Colossus now." : "A man with a crown, kneeling where the giant was. He goes on ahead and waits for you at the end of the road.", true);
      this.o.onEvent({ type: "redeemed" });
    }
  }
  private drawRedeem() {
    const r = this.redeem;
    if (!r) return;
    const g = this.ctx;
    const T = this.t - r.t0;
    const x = this.sx(r.x);
    const y = this.sy(r.y);
    if (T < 3.2) {
      // the Colossus fills with light
      if (r.q.state !== "gone") this.drawMonster(r.q);
      this.glow(x, y - 40, 60 + T * 40, "255,250,220", Math.min(0.9, T / 3));
      return;
    }
    // the man he was: kneeling, then rising and going on into the light
    const k = Math.min(1, (T - 3.2) / 0.6);
    const out = Math.max(0, (T - 7.4) / 1.0);
    this.glow(x, y - 30, 90, "255,244,200", 0.55 * k * (1 - out));
    g.save();
    g.globalAlpha = k * (1 - Math.min(1, out));
    // he kneels, then stands, quiet, and walks on: no raised arms, only the crown he still wears
    const s = this.life.folk[5][0];
    const kneel = T < 6 ? 0.78 : 0.78 + Math.min(1, (T - 6) / 0.8) * 0.22;
    g.translate(x, y - out * 30);
    g.scale(1.5, 1.5 * kneel);
    this.put(s, 0, 0, 1);
    g.restore();
    this.drawCrown(x, y - out * 30 - 50 * kneel, 1.3, k * (1 - Math.min(1, out)));
  }
  /** the world holds still for a moment after a grove or a hamlet is saved */
  private freeze = 0;
  /** the world waits after a moment until the player rides on (release) */
  private holding = false;
  private giftGot: GiftId | undefined;
  private cheer: { x: number; y: number; v: number; at: number; reborn: boolean }[] = [];
  private reborn = 0;
  private savedAll: VillageKind[] = [];
  /** the wells left standing at the end (the reborn come out of them) */
  private wells: Obstacle[] = [];
  // The First Morning
  private tut = { step: -1, k: -1, t: 0, x0: 0, y: 0, fail: false, c0: 0, vid: -1, done: 0 };
  /** the tutorial's lessons in order: the ride itself, then one for each skill she remembers (the rest wait for the story) */
  private static TUT_ORDER: { step: number; skill?: Skill }[] = [
    { step: 0 }, { step: 1 },
    { step: 8, skill: "trap" }, { step: 7, skill: "bow" }, { step: 10, skill: "rune" },

  ];
  /** how the last monster died (the lessons with weapons watch it) */
  private lastKill: Monster["how"] | undefined;

  constructor(private canvas: HTMLCanvasElement, opts: Options) {
    this.o = opts;
    this.ctx = canvas.getContext("2d")!;
    this.mode = opts.mode ?? "endless";
    this.startLand = Math.max(0, Math.min(BIOMES.length - 1, opts.mode === "extreme" ? 3 : opts.mode === "mission" && opts.startChapter !== undefined ? MEMORIES[Math.min(MEMORIES.length - 1, opts.startChapter)].land : opts.startLand ?? 0));
    this.land = this.biome = this.startLand;
    this.trans = { from: this.startLand, t: 1 };
    // the endless ride always starts from nothing, whatever land it is painted in
    this.mOff = this.mode === "endless" ? 0 : this.mode === "extreme" ? EXTREME.mOff : BIOMES[this.startLand].from;
    this.need = NEED[this.land];
    this.memories = [...(opts.memories ?? [])];
    this.clear = [...(opts.clear ?? [])];
    if (this.mode === "mission") {
      this.startLandChapters(this.land, opts.startChapter);
      this.curCh = this.queue[0] ?? 0;
    }
    this.faces = { ...(opts.faces ?? {}) };
    if (opts.skills && (this.mode === "mission" || this.mode === "endless" || this.mode === "tutorial")) this.skills = new Set(opts.skills);
    this.skillThirds = { ...(opts.skillThirds ?? {}) };
    this.taught = [...(opts.taught ?? [])];
    this.hearts = opts.choice.mount.hearts + (this.mode === "tutorial" ? 2 : 0) + (this.has("fodder") ? 1 : 0);
    if (this.mode === "mission" && opts.startHearts) this.hearts = Math.max(this.hearts, Math.min(opts.startHearts, MISSION.maxHearts));
    this.mult = opts.multiplier;
    this.wordGot = opts.wordGot;
    this.speed = this.targetSpeed();
    if (this.mode === "mission") this.arrows = this.knows("bow") ? MISSION.arrows : 0;
    else if (this.mode === "endless") {
      this.arrows = ENDLESS.arrows;
      this.turns = [{ y: -1e9, i: HUNT_HOURS[0] }];
    }
    else if (this.mode === "extreme") {
      // May Morning: nothing to fight, only the flowers and the sheep
      this.arrows = 0;
      const lv = opts.may ?? "easy";
      this.may = { level: lv, lose: MAY[lv].lose, wreath: Game.newWreath(MAY[lv].flowers, MAY.colours), blooms: [], goal: 0, flock: [], herded: 0, nextFlowerM: 40, nextSheepM: 90 };
    }
    this.fordAtM = this.mode === "endless" ? 1500 : MISSION.fordAt[0] + Math.random() * (MISSION.fordAt[1] - MISSION.fordAt[0]);
    for (let i = 0; i < 110; i++) this.drops.push({ x: Math.random() * 1600, y: Math.random() * VIEW_H, l: 7 + Math.random() * 7, s: 0.8 + Math.random() * 0.5 });
    if (opts.showcase) this.y = 400;
    this.resize();
    this.unwatch = watchPictures(canvas, () => this.repaint());
    if (this.mode === "tutorial") this.tutorialNext();
  }
  private unwatch: () => void;
  /** the graphics card forgot every picture (its driver restarted, the computer slept): all of them again */
  private repaint() {
    if (this.over) return;
    this.words.clear();
    this.mistSpr = null;
    if (this.slide) this.slide.sheet = undefined;
    this.bakeAll();
    this.draw();
  }

  /* ---------------- outside controls ---------------- */

  /** draw every picture again at the screen's resolution */
  private bakeAll() {
    const S = this.S;
    this.lands = allLands(S);
    this.ownArt.clear();
    this.marks = BIOMES.map((b) => markSet(S, b));
    this.picksArt = pickSprites(S);
    this.trapArt = trapSet(S);
    this.letters.clear();
    for (const id of Object.keys(MONSTERS) as MonsterId[]) this.mons[id] = monsterFrames(S, id);
    this.ruinArt = ruinSprites(S);
    this.boneArt = boneSprites(S);
    for (const id of ["hound", "raven", "doe"] as const) this.runArt[id] = companionRun(S, id);
    this.hero = heroFrames(S, this.o.choice.rider.id, this.o.choice.mount.id, this.o.choice.look);
    this.fallen = null;
    this.life = {
      cottage: cottageSprites(S),
      cottageGrey: [],
      cottageLost: [],
      well: wellSprite(S),
      folk: villagerSprites(S),
      animals: animalSprites(S),
      gates: BIOMES.map((b) => gateSprite(S, b.rock, b.leaves, b.flowers, false)),
      gold: gateSprite(S, BIOMES[3].rock, BIOMES[3].leaves, BIOMES[3].flowers, true),
      trees: springTreeSprites(S),
    };
    this.nights.clear();
    this.shadows = new WeakMap();
    this.kings.clear();
    this.wilt.clear();
    this.inkRider.clear();
    this.stoneArt.clear();
    this.woman = null;
    this.sceneArt = null;
    this.sceneBaked.clear();
    this.greyFolk = this.life.folk.map((f) => tinted(f[0], "grayscale(1) brightness(0.8) contrast(0.9)"));
  }

  setChoice(c: Choice) {
    this.o.choice = c;
    this.hero = heroFrames(this.S, c.rider.id, c.mount.id, c.look);
    this.fallen = null;
  }
  setSettings(s: Settings) {
    if (s.lessBlood !== this.o.settings.lessBlood) this.fallen = null;
    this.o.settings = s;
  }
  setMissions(m: Mission[], multiplier: number) {
    this.o.missions = m;
    this.mult = multiplier;
    this.done.clear();
  }
  /** the window lost the keyboard: no key can stay pressed */
  releaseKeys() {
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    this.setStick(null);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    // never more than twice the CSS pixels, and less when the machine can't keep up
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    const cw = Math.max(1, Math.round(r.width * dpr));
    const ch = Math.max(1, Math.round(r.height * dpr));
    this.canvas.width = cw;
    this.canvas.height = ch;
    const S = ch / VIEW_H;
    this.W = cw / S;
    if (!this.lands.length || Math.abs(S - this.S) / this.S > 0.08) {
      this.S = S;
      this.bakeAll();
    } else this.S = S;
    // on a narrow screen the woods are smaller, or there would be no seeing round them
    const k = Math.round(Math.max(0.52, Math.min(1.1, this.W / 1000)) * 25) / 25;
    if (k !== this.woodK) {
      this.woodK = k;
      this.woods = new Woods(this.seed, k);
      for (const [key] of this.cells) if (Number(key.split(",")[1]) * CELL > this.y + VIEW_H) this.cells.delete(key);
    }
    this.draw();
  }

  start() {
    if (this.running || this.over || this.o.showcase) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      // the first frame's time can be a hair earlier than start(): never step backwards
      const raw = (now - this.last) / 1000;
      const dt = Math.max(0, Math.min(1 / 30, raw));
      this.last = now;
      this.watchFrames(raw);
      this.toBake.shift()?.();
      this.step(dt);
      this.soundStep(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  private toBake: (() => void)[] = [];
  private quality = 1;
  private woodK = 0;
  private frameSum = 0;
  private frameN = 0;
  private slowRuns = 0;
  /** if frames keep coming late, draw the canvas at a lower resolution (twice at most) */
  private watchFrames(raw: number) {
    if (raw <= 0 || raw > 0.25) return;
    this.frameSum += raw;
    this.frameN++;
    if (this.frameN < 120) return;
    const avg = this.frameSum / this.frameN;
    this.frameSum = 0;
    this.frameN = 0;
    if (avg > 1 / 48) this.slowRuns++;
    else this.slowRuns = 0;
    if (this.slowRuns >= 2 && this.quality > 0.6) {
      this.slowRuns = 0;
      this.quality = Math.max(0.6, this.quality - 0.2);
      this.resize();
    }
  }
  /** ride on after a saved village's moment (the world still waits out its shortest hold) */
  release() {
    if (!this.holding) return;
    this.holding = false;
    this.noAim = 0.35;
    this.aimT = -1;
    this.keys.left = this.keys.right = false;
    this.inv = Math.max(this.inv, 0.8);
  }
  get held() {
    return this.holding;
  }
  pause() {
    still();
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
  }
  get paused() {
    return !this.running;
  }
  destroy() {
    this.unwatch();
    this.pause();
    this.over = true;
  }

  /** keyboard and touch both land here */
  key(k: "left" | "right" | "up" | "down" | "aim" | "give" | "trap" | "ability" | "rune", down: boolean) {
    if (!this.running || this.dead || this.won || this.finaleT) return;
    // Inside out: her hands are turned the wrong way round (only the riding; the runes are drawn as they are shown)
    if (this.mirrored && !this.casting) k = k === "left" ? "right" : k === "right" ? "left" : k === "up" ? "down" : k === "down" ? "up" : k;
    // while a rune is being cast the arrows choose and set its pieces, and the mount runs straight on
    if (this.casting && !this.casting.end && (k === "left" || k === "right" || k === "up" || k === "down")) {
      if (down) this.runeStroke(k);
      return;
    }
    if (k === "rune") {
      if (down && !this.knows("rune")) return this.notYet("rune");
      if (down) this.startCast();
      return;
    }
    if (k === "left" || k === "right") this.keys[k] = down;
    else if (k === "aim") {
      if (down && (this.noAim > 0 || this.holding)) return;
      if (down && !this.knows("bow")) return this.notYet("bow");
      if (down && this.arrows > 0 && this.aimT < 0) this.aimT = 0;
      else if (down && this.arrows === 0) this.say("No arrows. Find a bow on the road.");
      else if (!down && this.aimT >= 0) this.fire();
    } else if (!down) return;
    else if (k === "up") this.jump();
    else if (k === "down") this.crouch();
    else if (k === "give") return;
    else if (k === "trap") {
      if (!this.knows("trap")) return this.notYet("trap");
      this.dropTrap();
    }
    else if (k === "ability") this.useAbility();
  }

  /* ---------------- helpers ---------------- */

  /** important lines (new obstacles, new monsters, what a thing does) stay on screen and are not pushed off by chatter */
  private say(text: string, important = false) {
    // in The First Morning the lesson stays on screen until the next one replaces it
    if (this.mode === "tutorial" && important) return this.o.onEvent({ type: "lesson", text });
    this.o.onEvent({ type: "say", text, important });
  }
  private get metres() {
    return this.y * TUNE.metresPerPx;
  }
  private kmhNow() {
    const [a, b] = this.o.choice.mount.kmh;
    return a + (b - a) * Math.min(1, (this.metres + this.mOff) / GOAL_M);
  }
  /** which land a place belongs to: the gates divide them */
  private landAtY(y: number) {
    let l = this.startLand;
    for (const g of this.gates) if (!g.gold && y >= g.y) l = g.land;
    return l;
  }
  private get maxHearts() {
    // in the hunt there is no limit: what you find, you keep
    return this.mode === "extreme" || this.mode === "endless" ? this.o.choice.mount.hearts + (this.has("fodder") ? 1 : 0) : MISSION.maxHearts;
  }
  /** px per second for the mount's real speed */
  private targetSpeed() {
    return ((this.kmhNow() / 3.6) / TUNE.metresPerPx) * (this.o.settings.slow || this.mode === "tutorial" ? 0.75 : 1) * (this.mode === "mission" ? this.storyPace() : 1) * this.slowK();
  }

  private cell(i: number, j: number): Cell {
    const key = `${i},${j}`;
    let c = this.cells.get(key);
    if (!c) {
      c = this.genCell(i, j);
      this.cells.set(key, c);
    }
    return c;
  }

  /** how much of a healing land the rot still holds. The story: the rot overgrows the green, and the green comes
   *  back chapter by chapter (a fifth green in the first, three tenths in the second, two fifths in the third, half
   *  through The Hunger, then as the lands go); the endless ride is mostly green, the hunt half and half */
  private rotShare(land: number) {
    if (this.mode === "endless") return [0, 0.3, 0.3, 0.15][land] ?? 0.15;
    if (this.mode === "extreme") return 0.5;
    if (this.mode === "mission") {
      if (land === 0) return [0.8, 0.7, 0.6][Math.min(2, this.chapter?.i ?? this.queue[0] ?? 0)];
      return [0.8, 0.5, 0.4, 0.2][land] ?? 0.2;
    }
    return RUIN[land] ?? 0;
  }
  /** the chapter whose land lies at y: the one being ridden, and beyond a gate the first of the next land (none on the open rides) */
  private chapterAtY(y: number): number {
    if (!this.lit || this.epi) return -1;
    // May Morning is ridden in the morning, everything else begins at nightfall
    if (!this.turns.length && this.mode !== "mission") return this.mode === "extreme" ? 11 : this.mode === "tutorial" ? 0 : HUNT_HOURS[0];
    if (this.turns.length) {
      let i = this.turns[0].i;
      for (const b of this.turns) if (y >= b.y) i = b.i;
      return i;
    }
    const l = this.landAtY(y);
    const cur = this.chapter?.i ?? this.curCh;
    if (MEMORIES[cur].land === l) return cur;
    const all = STORY.filter((i) => MEMORIES[i].land === l);
    return l > MEMORIES[cur].land ? all[0] : all[all.length - 1];
  }
  private ownLand(y: number) {
    const i = this.chapterAtY(y);
    return i < 0 ? null : CHAPTER_LANDS[i];
  }
  /** the painted ground, trees and stones of a chapter: made the first time it is ridden, the last three kept */
  private ownArt = new Map<number, Land>();
  private artOf(i: number): Land {
    let a = this.ownArt.get(i);
    if (!a) {
      const n = this.nightOf(i);
      // of the older land only the ground is needed: everything that stands on it is the night's
      a = n
        ? lazily<Land>({ ground: landGround(this.S, CHAPTER_LANDS[i].look), tree: n.tree, boulder: n.boulder, pit: n.pit, menhir: () => n.menhir, stone: () => n.stone, log: () => n.log[0], thorns: () => n.bush, arch: () => landSet(this.S, CHAPTER_LANDS[i].look).arch })
        : landSet(this.S, CHAPTER_LANDS[i].look);
      this.ownArt.set(i, a);
      if (this.ownArt.size > 3) this.ownArt.delete(this.ownArt.keys().next().value!);
    }
    return a;
  }
  private artAtY(y: number): Land {
    const i = this.chapterAtY(y);
    return i >= 0 ? this.artOf(i) : this.lands[this.lookLand(this.landAtY(y))] ?? this.lands[this.biome];
  }
  /** the land a place is drawn as: in the story, The Rot is drawn as First Green with the rot over most of it */
  private lookLand(land: number) {
    return this.mode === "mission" && land === 0 ? 1 : land;
  }
  /**
   * The land of a chapter is laid out in places, not strewn: thick clumps of trees, and between them open ground where
   * something old stands (a tower, obelisks, a heap of stones, a felled wood). Each place is decided by its own number,
   * so every cell it reaches into sees the same one.
   */
  private placeAt(gx: number, gy: number, own: (typeof CHAPTER_LANDS)[number]): { kind: Kind; x: number; y: number; v: number; w?: number; h?: number }[] {
    const r = rng(hash2(gx * 613 + this.seed, gy * 9176 + 77));
    const [PX, PY] = [430, 330];
    // every other row stands half a step aside: the way between the places winds
    const cx = (gx + 0.5 + (gy % 2 ? 0.5 : 0)) * PX + (r() - 0.5) * 110;
    const cy = (gy + 0.5) * PY + (r() - 0.5) * 80;
    const out: { kind: Kind; x: number; y: number; v: number; w?: number; h?: number }[] = [];
    const put = (kind: Kind, dx: number, dy: number, v = Math.floor(r() * 3)) => out.push({ kind, x: cx + dx, y: cy + dy, v });
    const stones = own.stretches[1].w.menhir !== 0;
    // the way on to the next place is often shut by something low. Jump it, find the gap in it, or go round:
    // the land is hard because she has to choose, not because everything is in the way
    const q = rng(hash2(gx * 271 + this.seed + 5, gy * 4517 + 31));
    if (q() < own.shut) {
      const w = own.stretches[1].w;
      let roll = q() * ((w.stone ?? 1) + (w.log ?? 1) + (this.lit ? 0 : (w.thorns ?? 0.6) * 0.8));
      const how: Kind = (roll -= w.stone ?? 1) < 0 ? "stone" : (roll -= w.log ?? 1) < 0 || this.lit ? "log" : "thorns";
      const long = how === "stone" ? 44 : how === "log" ? 92 : 88;
      const from = 92;
      const n = Math.max(1, Math.floor((PX - 2 * from + 30) / long));
      const gap = n > 2 ? Math.floor(q() * n) : -1;
      for (let k = 0; k < n; k++)
        if (k !== gap || how !== "stone")
          out.push({ kind: how, x: cx + from + (k + 0.5) * long, y: cy + Math.sin(k * 1.3) * 5 + (how === "stone" ? 0 : (k % 2) * 26), v: how === "stone" ? (k === n - 1 || k + 1 === gap ? 10 : 9) : Math.floor(q() * 3), ...(how === "stone" ? { w: 44, h: 10 } : {}) });
    }
    if (r() < 0.3) {
      // a copse between the great woods: close in the middle, a few younger trees at its edge
      const n = 7 + Math.floor(r() * 8);
      const wide = 1.1 + r() * 0.7;
      const turn = r() * 6;
      for (let k = 0; k < n; k++) {
        const a = turn + k * 2.4;
        const d = 25 * Math.sqrt(k + 0.3);
        put("tree", Math.cos(a) * d * wide + (r() - 0.5) * 10, Math.sin(a) * d * 0.72 + (r() - 0.5) * 8);
      }
      if (r() < 0.5) put("stone", (r() < 0.5 ? -1 : 1) * (70 + r() * 30) * wide, 34, 8);
      return out;
    }
    const what = r();
    if (what < 0.24) {
      put("tower", 0, 0);
      put("stone", 48, 22);
      put("boulder", -58, 14);
      put("stone", -20, 40);
    } else if (what < 0.52 && stones) {
      // obelisks in a bow, the tallest first
      const n = 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) put("menhir", (k - (n - 1) / 2) * 46, Math.abs(k - (n - 1) / 2) * 20);
    } else if (what < 0.76) {
      put("boulder", -26, 0);
      put("boulder", 30, 14);
      put("stone", 4, 34);
      put("stone", 66, 32);
      put("stone", -62, 26);
    } else {
      // a felled wood: stumps, and one trunk still lying there
      put("log", 0, 0);
      for (const [dx, dy] of [[-70, -22], [-34, 32], [18, -34], [64, 26], [92, -16]]) put("stone", dx, dy, 8);
    }
    return out;
  }
  private genCell(i: number, j: number): Cell {
    const r = rng(hash2(i + this.seed, j * 7919 + 13));
    const c: Cell = { obs: [], picks: [] };
    const y0 = j * CELL;
    if (y0 < 520 && !this.o.showcase) return c; // a calm start
    if (this.mode === "tutorial") return c; // The First Morning: only what the lesson puts there
    const m = y0 * TUNE.metresPerPx + this.mOff;
    const real = this.landAtY(y0);
    // how the land looks: in the story even The Rot has green in it, the rot overgrowing it
    const landHere = this.lookLand(real);
    // patches of the rot in the healing lands (see rotShare)
    const own0 = this.ownLand(y0);
    // where the night is ridden, the rot is a land of its own (blight.ts), not a mark on single places
    const scarP = this.lit ? 0 : landHere === 0 ? 0 : this.rotShare(real);
    const scar = scarP > 0 && rng(hash2(Math.floor(i / 2) * 31 + this.seed, Math.floor(j / 2) * 17 + 5))() < scarP;
    c.scar = scar;
    const b = BIOMES[scar ? 0 : landHere];
    // the endless ride opens gently: a third as busy at first, full after some 2.5 km; the story stays a little sparser
    const ramp = this.mode === "endless" ? Math.min(1, 0.3 + m / 3500) : this.mode === "mission" ? (this.epi ? 0.25 : this.lastRide ? 0.6 : 0.82) * Math.min(1, 0.5 + m / 3000) : Math.min(1, 0.5 + m / 3000);
    const own = own0;
    const fl = own && this.chapter ? own.stretches[Math.min(2, this.chapter.seg)] : (own?.stretches[0] ?? null);
    const n = Math.round(TUNE.density * b.busy * ramp * (0.7 + r() * 0.6) * (this.mode === "extreme" ? 0.62 : 1) * (this.mode === "mission" && this.chapter && MEMORIES[this.chapter.i].rule === "flee" ? 0.3 : 1) * (fl?.busy ?? 1) * (this.chapter?.face === "land" ? 1.25 : this.chapter?.face === "her" ? 0.8 : 1));
    const ok = (k: Kind) => m >= OBSTACLES[k].from;
    const weights: [Kind, number][] = (
      [
        ["tree", 30], ["boulder", 12], ["menhir", 5], ["stone", 7], ["pit", 9 * b.pits], ["log", 11], ["arch", this.lit ? 0 : 3.5], ["thorns", this.lit ? 0 : 6],
        // what the rot left: burnt-out houses in the dark lands
        ["ruin", this.lit ? 0 : landHere === 0 ? 2 : landHere === 1 ? 1 : scar ? 0.6 : 0],
      ] as [Kind, number][]
    ).filter(([k]) => ok(k) || (fl?.w[k] ?? 0) > 2).map(([k, w]) => [k, w * (fl?.w[k] ?? 1) + (k === "ruin" && fl?.w.ruin && !this.lit ? 2 : 0)] as [Kind, number]);
    const total = weights.reduce((s, [, w]) => s + w, 0);
    // the gates stand in a clearing: nothing tall may stand in front of the arches or behind them
    const nearGate = (y: number, h: number) =>
      this.gates.some((gt) => {
        const d = y - gt.y;
        return d > -135 - h / 2 && d < 130 + h / 2;
      });
    const free = (x: number, y: number, w: number, h: number, gap = 14) =>
      !nearGate(y, h) &&
      c.obs.every((o) => Math.abs(o.x - x) > (o.w + w) / 2 + gap || Math.abs(o.y - y) > (o.h + h) / 2 + gap + 10);
    const add = (kind: Kind, x: number, y: number) => {
      const [w, h] = SIZE[kind];
      if (!free(x, y, w, h, kind === "tree" ? 8 : 16)) return false;
      // now and then, in the green, an old gnarled oak (v 9) instead of a plain tree
      const v = kind === "tree" && !scar && landHere >= 2 && r() < 0.02 ? 9 : Math.floor(r() * 3);
      c.obs.push({ id: this.nextId++, kind, x, y, w, h, v, scar: scar || undefined });
      return true;
    };
    const places = own && !own.columns;
    if (places) {
      for (const t of this.woods.trees(i * CELL, (i + 1) * CELL, y0, y0 + CELL)) {
        if (nearGate(t.y, 10)) continue;
        const [w, h] = SIZE.tree;
        c.obs.push({ id: this.nextId++, kind: "tree", x: t.x, y: t.y, v: t.v, w: t.big ? w + 6 : w, h: t.big ? h + 3 : h, big: t.big || undefined });
      }
      const gx = Math.floor((i * CELL) / 430);
      const gy = Math.floor(y0 / 330);
      for (let a = gx - 2; a <= gx + 2; a++)
        for (let b = gy - 1; b <= gy + 1; b++)
          for (const o of this.placeAt(a, b, own)) {
            const [w, h] = SIZE[o.kind];
            if (Math.floor(o.x / CELL) !== i || Math.floor(o.y / CELL) !== j || nearGate(o.y, h)) continue;
            // a little place keeps clear of the great woods, and never stands in the mouth of a way
            if (this.woods.shut(o.x, o.y, 0.3) || this.woods.near(o.x, o.x, o.y, o.y).some((w) => Woods.onWay(w, o.x, o.y, 0) < 1.2 && Math.abs(o.y - w.y) < w.ry * 1.35)) continue;
            c.obs.push({ id: this.nextId++, w, h, ...o, scar: scar || undefined });
          }
    }
    for (let k = 0; k < n; k++) {
      let roll = r() * total;
      let kind: Kind = "tree";
      for (const [kk, w] of weights) {
        if ((roll -= w) < 0) {
          kind = kk;
          break;
        }
      }
      // on the open ground between the places only what is low lies about, and not much of it
      if (places && (kind === "tree" || kind === "boulder" || kind === "menhir" || kind === "arch" || r() < 0.45)) continue;
      for (let tries = 0; tries < 6; tries++) {
        const col = kind === "tree" ? own?.columns : undefined;
        const rx = i * CELL + 16 + r() * (CELL - 32);
        // in the hall the trees stand in lines along the road, like pillars
        const x = col ? Math.round(rx / col) * col : rx;
        const y = y0 + 12 + r() * (CELL - 24);
        if (places && this.woods.near(x, x, y, y).some((w) => Woods.depth(w, x, y) > -0.2)) continue;
        if (add(kind, x, y)) {
          // trees like company: sometimes a little grove
          if (kind === "tree" && !col && r() < 0.3) {
            const more = 2 + Math.floor(r() * 3);
            for (let q = 0; q < more; q++) {
              const a = r() * Math.PI * 2;
              const d = 20 + r() * 26;
              add("tree", x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 0.7);
            }
          }
          break;
        }
      }
    }
    const okPick = (x: number, y: number) => free(x, y, 12, 12, 6);
    // bones and ash where the rot has been
    {
      const pBones = (own ? own.bones : 1) * (landHere === 0 ? 0.12 : landHere === 1 ? 0.06 : scar ? 0.04 : 0);
      if (r() < pBones) {
        const k = 1;
        c.decor = [];
        for (let q = 0; q < k; q++) {
          const x = i * CELL + 20 + r() * (CELL - 40);
          const y = y0 + 16 + r() * (CELL - 32);
          if (free(x, y, 40, 10, 2)) c.decor.push({ x, y, v: r() < 0.25 ? 4 : Math.floor(r() * 4) });
        }
      }
    }
    {
      const dark = scar || landHere === 0;
      const life: Critter[] = [];
      // a little life about: in the green lands one creature in about half the cells, butterflies only now and then
      const hr = own ? this.chapterAtY(y0) : -1;
      // by night there are only crows where the black ground is; the butterflies come with the light
      const late = this.lit && hr > 1 && hr !== 11;
      const want = late ? (scar && r() < 0.5 ? 1 : 0) : dark ? Math.floor(r() * 2.2) : r() < (this.lit ? 0.3 : 0.5) ? 1 : 0;
      for (let q = 0; q < want; q++) {
        const kind: Critter["kind"] = dark ? (late || r() < 0.6 ? "crow" : "flies") : r() < (this.lit ? 0.8 : 0.35) ? "butterfly" : "finch";
        const x = i * CELL + 10 + r() * (CELL - 20);
        const y = y0 + 10 + r() * (CELL - 20);
        const c2 = kind === "butterfly" ? ["#ffe46a", "#ff8ab0", "#8ad8ff", "#ffffff", "#ffb35a"][Math.floor(r() * 5)] : kind === "finch" ? ["#e8743a", "#e8c84a", "#5a8ad0"][Math.floor(r() * 3)] : "#151217";
        life.push({ kind, x, y, ph: r() * 10, c: c2 });
      }
      c.life = life;
    }
    // in the mission hearts are laid out ahead of you; weapons lie here and there in the land
    if (this.mode === "mission") {
      if (this.quiet || this.epi) return c;
      const bowCh = this.chapter && MEMORIES[this.chapter.i].by === "arrow";
      // where hearts are given to the hunt, and on the last ride, hearts lie on the road more often
      const giveCh = this.chapter && (MEMORIES[this.chapter.i].rule === "give" || !!MEMORIES[this.chapter.i].last);
      for (const [kind, p] of [["trap", 0.01], ["bow", bowCh ? 0.022 : 0.006], ["rune", 0.006], ["heart", giveCh ? 0.02 : 0]] as [PickKind, number][])
        if (r() < p) {
          const x = i * CELL + 18 + r() * (CELL - 36);
          const y = y0 + 18 + r() * (CELL - 36);
          if (okPick(x, y) && this.pickOk(kind)) c.picks.push({ id: this.nextId++, kind, x, y });
        }
      return c;
    }
    if (this.mode !== "endless" && this.mode !== "extreme") return c;
    // the endless road and the hunt: weapons and now and then a heart lie on the road (more of them in the hunt)
    const hunt = this.mode === "extreme";
    const trapRate = (this.o.choice.rider.id === "dryad" ? 0.08 : 0.04) * (hunt ? 1.4 : 1);
    // May Morning: nothing to fight with, only now and then a heart
    const table: [PickKind, number][] = hunt ? [["heart", 0.006]] : [
      ["trap", trapRate], ["bow", 0.032], ["rune", 0.012], ["heart", 0.012],
    ];

    for (const [kind, p] of table) {
      if (r() < p) {
        const x = i * CELL + 18 + r() * (CELL - 36);
        const y = y0 + 18 + r() * (CELL - 36);
        if (okPick(x, y) && this.pickOk(kind)) c.picks.push({ id: this.nextId++, kind, x, y });
      }
    }
    return c;
  }

  private near(x: number, y: number, rx = 1, ry = 1) {
    const ci = Math.floor(x / CELL);
    const cj = Math.floor(y / CELL);
    const out: Cell[] = [];
    for (let i = ci - rx; i <= ci + rx; i++) for (let j = cj - ry; j <= cj + ry; j++) out.push(this.cell(i, j));
    return out;
  }

  private burst(x: number, y: number, n: number, colours: string[], speed = 80, ground = false) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random());
      this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, c: colours[i % colours.length], r: 0.8 + Math.random() * 1.6, ground });
    }
  }
  /** what spills out of a monster is not blood but the black of the rot */
  private blackBlood(x: number, y: number, n: number) {
    if (this.o.settings.lessBlood) return this.burst(x, y, n, ["#4a4a44", "#2a2a26", "#6a6a60"], 60);
    this.burst(x, y, n, ["#050404", "#140c0c", "#0a0808", "#22100e"], 150, true);
    this.burst(x, y - 6, Math.ceil(n / 2), ["#000000", "#1a0a0a"], 60, true);
    this.stains.push({ x, y: y + 8, r: 10 + n * 0.5, t: this.t, seed: Math.random() * 99 });
    if (this.stains.length > 40) this.stains.shift();
  }
  private stains: { x: number; y: number; r: number; t: number; seed: number }[] = [];
  /** the black stains on the ground where monsters fell, fading slowly */
  private drawStains() {
    const g = this.ctx;
    this.stains = this.stains.filter((st) => this.t - st.t < 30 && st.y > this.y - this.PY - 60);
    for (const st of this.stains) {
      const a = Math.min(1, (this.t - st.t) * 4) * Math.max(0, 1 - (this.t - st.t) / 30) * 0.8;
      const x = this.sx(st.x);
      const y = this.sy(st.y);
      g.fillStyle = `rgba(8,5,5,${a.toFixed(3)})`;
      g.beginPath();
      for (let i = 0; i <= 12; i++) {
        const an = (i / 12) * Math.PI * 2;
        const rr = st.r * (0.75 + 0.35 * Math.sin(an * 3 + st.seed) + 0.15 * Math.sin(an * 7 + st.seed * 2));
        const px = x + Math.cos(an) * rr;
        const py = y + Math.sin(an) * rr * 0.45;
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.fill();
      for (let k = 0; k < 4; k++) {
        const an = st.seed + k * 1.7;
        g.beginPath();
        g.ellipse(x + Math.cos(an) * st.r * 1.5, y + Math.sin(an) * st.r * 0.6, 2.2, 1.2, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  private gore(x: number, y: number, n: number) {
    if (this.o.settings.lessBlood) this.burst(x, y, n, ["#9a9a8a", "#6a7a5a", "#b8c0a8"], 60);
    else this.burst(x, y, n, ["#8a1018", "#b0141c", "#5a0a10"], 100, true);
  }

  /* ---------------- actions ---------------- */

  private jump() {
    if (this.air > 0 || this.duck > 0 || this.warp) return;
    if (this.onLog) this.leaveLog();
    this.airDur = this.o.choice.mount.jump * (this.has("leap") ? 1.5 : 1);
    this.air = this.airDur;
    sfx.jump();
  }
  private crouch() {
    if (this.air > 0 || this.duck > 0) return;
    this.duck = 0.6;
    sfx.duck();
  }
  /** the mouse or a finger points the bow; null lets the keyboard's swinging line do it */
  setPointer(x: number | null, y = 0) {
    this.pointer = x === null ? null : { x, y, t: performance.now() };
  }
  /** the right stick: an angle (0 = straight behind you, up the screen), or null when let go */
  setStick(a: number | null) {
    this.stick = a;
  }
  setSteerAxis(v: number | null) {
    this.steerAxis = v === null ? null : Math.max(-1, Math.min(1, v));
  }
  /** the finger at this x of the view (view units), or null when it is lifted */
  steerToView(vx: number | null) {
    this.steerTo = vx === null ? null : this.camX - this.W / 2 + vx;
  }
  /** a point on the canvas (CSS pixels) in view units */
  viewPoint(px: number, py: number) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (px / Math.max(1, r.width)) * this.W, y: (py / Math.max(1, r.height)) * VIEW_H };
  }
  private aimFree() {
    return this.stick !== null || (this.pointer !== null && performance.now() - this.pointer.t < 4000);
  }
  private aimAngle() {
    if (this.stick !== null) return this.stick;
    if (this.pointer && this.aimFree()) {
      const dx = this.pointer.x - this.sx(this.x);
      const dy = this.pointer.y - (this.PY - 14);
      return Math.atan2(dx, -dy);
    }
    const period = this.o.choice.rider.id === "amazon" ? 2.6 : 1.6;
    return Math.sin((this.aimT * Math.PI * 2) / period) * ((65 * Math.PI) / 180);
  }
  private fire() {
    let a = this.aimAngle();
    const free = this.aimFree();
    const held = this.aimT;
    this.aimT = -1;
    if (this.arrows <= 0) return;
    this.arrows--;
    this.used("bow");
    // aimed freely, a bow drawn too briefly is loose, and one held too long trembles
    if (free) {
      const spread = 0.34 * Math.max(0, 1 - held / 0.45) + Math.max(0, held - 1.8) * 0.22;
      a += (Math.random() - 0.5) * spread;
    }
    // the Amazon's eye: a shot that is near enough finds its mark (anything within about 25° of where she aims)
    if (this.o.choice.rider.id === "amazon") {
      let best = 0.45;
      let to: number | null = null;
      const look = (x: number, y: number) => {
        const dy = this.y - 6 - y;
        if (dy < 10 || dy > 420) return;
        const at = Math.atan2(x - this.x, dy);
        const d = Math.abs(at - a);
        if (d < best) {
          best = d;
          to = at;
        }
      };
      for (const q of this.monsters) if (this.hunting(q) && q.state !== "dying") look(q.x, q.y - 12);
      for (const w of this.wisps) if (w.hit === undefined) look(w.x, w.y - 30);
      if (to !== null) a = to;
    }
    const s = 440;
    const home = this.homing > 0;
    if (home) this.homing--;
    const seek = home || this.has("bowSeek");
    const fan = this.fan();
    const angles = fan > 1 ? Array.from({ length: fan }, (_, k) => a + (k - (fan - 1) / 2) * 0.13) : this.has("bowTwin") ? [a - 0.1, a + 0.1] : [a];
    for (const an of angles) this.shots.push({ x: this.x, y: this.y - 6, vx: Math.sin(an) * s, vy: this.speed - Math.cos(an) * s, life: seek ? 1.4 : 0.95, home: seek });
    this.shotsFired++;
    sfx.arrow();
  }


  /* --- the signs of return (the last road): gathered on the way, drawn at the Colossus as a long figure --- */
  private returnStones: ReturnStone[] = [];
  /** signs carried, and signs drawn into the Colossus on this road */
  private returnHeld = 0;
  /** the names already found on the stones before dawn */
  private namesFound = 0;
  private returnDrawn = 0;
  private returnStep() {
    for (const st of this.returnStones) {
      if (st.got || Math.hypot(st.x - this.x, (st.y - this.y) * 1.2) > 28) continue;
      st.got = this.t;
      this.returnHeld++;
      sfx.chime();
      this.burst(st.x, st.y - 16, this.o.settings.calm ? 6 : 18, ["#fff4b0", "#ffd84a", "#ffffff"], 70);
      this.float(st.x, st.y - 46, `✦ ${this.returnHeld} / ${RETURN_RUNES.need}`, "#ffe08a");
    }
    this.returnStones = this.returnStones.filter((st) => (st.got ? this.t - st.got < 0.7 : st.y > this.y - this.PY - 60));
  }
  /** the Colossus she can draw a sign into: close, and not yet brought back */
  private returnTarget() {
    if (this.mode !== "mission" || this.night || !this.lastRide || this.returnHeld <= 0 || this.isRedeemed) return undefined;
    return this.monsters.find((m) => m.type === "colossus" && !m.redeeming && m.state !== "dying" && m.state !== "gone" && Math.hypot(m.x - this.x, m.y - this.y) < 330);
  }
  /** a sign of return: seven strokes, all of them shown; the Colossus stands and listens while she draws */
  private startReturnCast(q: Monster) {
    const all: Dir4[] = ["up", "right", "down", "left"];
    const dirs: Dir4[] = [];
    while (dirs.length < RETURN_RUNES.len) {
      const d = all[Math.floor(Math.random() * 4)];
      if (d !== dirs[dirs.length - 1]) dirs.push(d);
    }
    const show = RUNE.lead;
    const limit = show + RUNE.base + RETURN_RUNES.len * RETURN_RUNES.time * (this.o.settings.slow ? 2 : 1);
    this.casting = { dirs, got: 0, t: 0, show, limit, spell: this.rune ?? "light", keep: this.rune, ret: q };
    q.state = "stunned";
    q.timer = limit + 0.6;
    q.vx = 0;
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    sfx.chime();
  }
  private endReturnCast(c: Cast, ok: boolean) {
    this.rune = c.keep ?? null;
    const q = c.ret!;
    // where it stood when the sign reached it: the light goes there, before it reels back
    const hx = q.x;
    const hy = q.y;
    // it reels back a little, sign or no sign: she gets a breath to ride on, but it stays in sight
    if (q.state === "stunned") q.timer = Math.min(q.timer, ok ? 1.4 : 0.8);
    q.y = Math.min(q.y, this.y - (ok ? 150 : 120));

    if (!ok) {
      sfx.hit();
      this.float(q.x, q.y - 70, "the sign slips: R, and again", "#ffe08a");
      return;
    }
    this.returnHeld--;
    this.returnDrawn++;
    q.given = (q.given ?? 0) + 1;
    q.hitT = 0.9;
    // the sign flies from her hands to it as a beam of gold, and goes in
    this.signFx = { x1: hx, y1: hy, t: this.t };
    this.burst(hx, hy - 50, this.o.settings.calm ? 10 : 40, ["#ffd84a", "#fff4b0", "#ffffff", "#b8ffe0"], 140);
    // the rot falls off it in flakes
    this.burst(hx, hy - 40, this.o.settings.calm ? 6 : 22, ["#2a1830", "#3d2a20", "#14100c"], 70);
    if (!this.o.settings.calm) this.shake = Math.max(this.shake, 0.35);
    // where the sign goes in, a young tree comes up out of the rot, as in the court
    this.springAt(hx + (Math.random() - 0.5) * 120, hy + 60, 120);
    sfx.fanfare();
    const left = RETURN_RUNES.need - this.returnDrawn;
    if (left <= 0) return this.startRedeem(q);
    this.say(this.returnDrawn === 1 ? `The Colossus stops. Under the crown, something remembers. ${left} signs more.` : `${left} ${left === 1 ? "sign" : "signs"} more, and he remembers.`, true);
  }
  private drawReturnStone(st: ReturnStone) {
    const g = this.ctx;
    const k = st.got ? (this.t - st.got) / 0.7 : 0;
    const x = this.sx(st.x);
    const y = this.sy(st.y) - (st.got ? k * 40 : 0);
    const pulse = 0.7 + 0.3 * Math.sin(this.t * 3 + st.ph);
    this.glow(x, y - 22, 60, "255,216,74", (st.got ? 1 - k : 0.7) * pulse);
    g.save();
    g.globalAlpha = st.got ? Math.max(0, 1 - k) : 1;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x, y + 2, 14, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c9a23a";
    g.strokeStyle = "#3a2a0a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x - 10, y);
    g.lineTo(x - 8, y - 34);
    g.quadraticCurveTo(x, y - 44, x + 8, y - 34);
    g.lineTo(x + 10, y);
    g.closePath();
    g.fill();
    g.stroke();
    // its figure: a knot of strokes, bright
    g.strokeStyle = "#fff4b0";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y - 34);
    g.lineTo(x, y - 6);
    g.moveTo(x - 5, y - 28);
    g.lineTo(x + 5, y - 22);
    g.moveTo(x + 5, y - 18);
    g.lineTo(x - 5, y - 12);
    g.stroke();
    g.restore();
  }
  /** on the last road: the signs carried and drawn, under the top of the screen */
  private drawReturnPanel() {
    const g = this.ctx;
    const need = RETURN_RUNES.need;
    const x = this.W - 14;
    const y = 66;
    g.save();
    g.textAlign = "right";
    g.font = "bold 14px Georgia, serif";
    g.fillStyle = "rgba(14,18,14,0.8)";
    const near = !!this.returnTarget() && !(this.casting && !this.casting.end);
    const txt = near ? `✦ It is close: press R to draw a sign (${this.returnHeld})` : `✦ golden signs: ${this.returnHeld} / ${need}`;
    const w = g.measureText(txt).width + 20;
    g.beginPath();
    g.roundRect(x - w + 6, y - 17, w, 26, 10);
    g.fill();
    g.fillStyle = near ? `rgba(255,236,150,${(0.75 + 0.25 * Math.sin(this.t * 6)).toFixed(2)})` : "#ffe08a";
    g.fillText(txt, x - 4, y);
    g.restore();
  }

  private startCast() {
    if (this.casting && !this.casting.end) return;
    const rq = this.returnTarget();
    if (rq) return this.startReturnCast(rq);
    if (!this.rune) return this.say("No rune. Rune-stones stand here and there in the land: ride through one.");
    if (!this.has("runeFire") && !this.beamTarget()) return this.say("Nothing is close enough for the rune: wait until you can see it.");
    this.used("rune");

    const m = this.metres;
    void m;
    const len = 1;
    const all: Dir4[] = ["up", "right", "down", "left"];
    const dirs: Dir4[] = [];
    while (dirs.length < len) {
      const d = all[Math.floor(Math.random() * 4)];
      // never the same stroke twice in a row: it would look like one
      if (d !== dirs[dirs.length - 1]) dirs.push(d);
    }
    const show = RUNE.lead;
    this.casting = { dirs, got: 0, t: 0, show, limit: show + RUNE.base + len * RUNE.perStroke, spell: this.rune };
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    sfx.chime();
  }
  /** while casting: each arrow (or a flick of the left stick) is a stroke; repeat what the rune showed */
  private runeStroke(d: Dir4) {
    const c = this.casting!;
    if (c.t < c.show || c.end) return;
    if (d !== c.dirs[c.got]) {
      c.miss = c.got;
      return this.endCast(false);
    }
    c.got++;
    sfx.pick();
    if (c.got >= c.dirs.length) this.endCast(true);
  }
  private endCast(ok: boolean) {
    const c = this.casting!;
    c.end = this.t;
    c.ok = ok;
    this.lastCast = { ok, t: this.t };
    if (c.ret) return this.endReturnCast(c, ok);
    if (c.pen) {
      // the gate's rune: the rune she carries (if any) stays hers
      this.rune = c.keep ?? null;
      const p = c.pen;
      const { kx, ky } = this.penKnotAt(p);
      if (!ok) {
        sfx.hit();
        p.bounce = 0.3;
        this.float(kx, ky - 30, "wrong way: R, and again", "#e8ecf0");
        return;
      }
      p.cut++;
      sfx.chime();
      this.burst(kx, ky, this.o.settings.calm ? 6 : 16, ["#fff4a0", "#ffffff", "#b8ffe0"], 70);
      if (p.cut < p.knots) {
        this.float(kx, ky - 30, "one knot undone", "#fff4a0");
        return;
      }
      p.state = "open";
      p.open = 0;
      sfx.fanfare();
      for (const b of p.beasts) {
        b.out = true;
        b.t = Math.random() * 0.4;
      }
      this.float(p.x, p.y - 60, "the gate swings open", "#ffe8a0");
      this.goalUp("rescue", p.x, p.y);
      return;
    }
    this.rune = null;
    this.o.onEvent({ type: "spell", spell: c.spell, ok });
    if (!ok) {
      sfx.hit();
      // a wrong stroke does not break the stone: press R and try again
      this.rune = c.spell;
      this.say("Wrong way. The rune is still yours: press R and try again.");
      return;
    }
    // the beam strikes only what she can see: nothing on the screen, and the rune stays in her hand
    if (!this.has("runeFire") && !this.beamTarget()) {
      this.rune = c.spell;
      this.say("Nothing is close enough for the rune. It stays in your hand.");
      return;
    }
    this.stats.spells = (this.stats.spells ?? 0) + 1;
    this.goalUp("rune", this.x, this.y);
    // the rune strikes the nearest monster; forged into a ring of fire, it burns all round her
    if (this.has("runeFire")) {
      this.waves.push({ x: this.x, y: this.y, t: this.t, hit: new Set() });
      this.shake = this.o.settings.calm ? 0 : 0.35;
    } else this.beam();
    sfx.rune();
    if (this.has("runeRoad")) {
      this.roadT = 10;
      this.say("The green road opens before you: ten seconds, and nothing stops you.", true);
    }
    sfx.fanfare();
    const sp = SPELLS[c.spell];
    if (c.spell === "thorn") {
      let n = 0;
      for (const q of this.monsters)
        if (this.hunting(q) && q.state !== "flee" && this.y - q.y > -20 && this.y - q.y < 360) {
          q.state = "rooted";
          q.timer = 3;
          n++;
        }
      for (let k = -8; k <= 8; k++) this.burst(this.x + k * 22, this.y - 70, 6, ["#3a5a2a", "#6a8a3a", "#a8202a"], 50, true);
      this.say(n ? "A hedge of thorns springs up behind you. They are held." : "Thorns spring up behind you, and hold nothing.");
    } else if (c.spell === "light") {
      for (const q of this.monsters) {
        if (!this.hunting(q) || q.state === "flee" || Math.hypot(q.x - this.x, q.y - this.y) > 260) continue;
        if (q.type === "hollow" || q.type === "hound") this.kill(q, "dawn");
        else {
          q.state = "stunned";
          q.timer = 2;
        }
      }
      this.burst(this.x, this.y - 20, this.o.settings.calm ? 24 : 70, ["#ffffff", "#fff4a0", "#b8ffe0"], 220);
      this.say("Light! The rot falls back from it.");
    } else if (c.spell === "wind") {
      this.homing = 3;
      this.say("The wind is in your arrows: the next three find their own way.");
    } else {
      this.bridge = true;
      const f = this.fords.find((q) => this.y < q.y1 + 10);
      if (f) f.bridged = true;
      this.say(f ? "Roots knit across the ford ahead." : "The roots will knit across the next ford.");
    }
    void sp;
  }
  /** a cast rune looses a beam of green light, made of small glowing leaves, at the nearest monster: it is gone */
  /** what the beam would strike: the nearest of the hunt that is really on the screen, and not too far */
  private beamTarget() {
    return this.monsters
      .filter((m) => this.hunting(m) && m.state !== "dying" && this.sy(m.y) > 24 && this.sy(m.y) < VIEW_H - 10 && this.sx(m.x) > 0 && this.sx(m.x) < this.W && Math.hypot(m.x - this.x, m.y - this.y) < 460)
      .sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
  }
  private beam() {
    const q = this.beamTarget();
    if (!q) return;

    this.beams.push({ x0: this.x, y0: this.y, x1: q.x, y1: q.y, t: this.t, q });
    // it holds the monster, and draws it down into sight, while the light reaches it
    q.state = "stunned";
    q.timer = 0.5;
    q.y = Math.max(q.y, this.y - this.PY + 70);
  }
  /** the fire of a rune rolls out and burns what it reaches (the Colossus only takes a heavy blow) */
  private waveStep() {
    for (const w of this.waves) {
      const r = (Math.min(1, (this.t - w.t) / this.WAVE_T) * (w.r ?? this.WAVE_R));
      for (const q of this.monsters) {
        if (w.hit.has(q) || !this.hunting(q) || q.state === "dying") continue;
        if (Math.hypot(q.x - w.x, (q.y - w.y) * 0.8) > r) continue;
        w.hit.add(q);
        this.burst(q.x, q.y - 16, this.o.settings.calm ? 10 : 30, ["#b8ff9a", "#6aff6a", "#ffffff", "#ffe46a"], 120);
        if (q.type === "colossus") this.heavyBlow(q, "beam", "The rune's fire breaks over the Colossus.");
        else this.kill(q, "beam");
      }
    }
    this.waves = this.waves.filter((w) => this.t - w.t < this.WAVE_T + 0.5);
  }
  private drawWaves() {
    const g = this.ctx;
    for (const w of this.waves) {
      const age = this.t - w.t;
      const k = Math.min(1, age / this.WAVE_T);
      const r = k * (w.r ?? this.WAVE_R);
      const a = age < this.WAVE_T ? 1 : Math.max(0, 1 - (age - this.WAVE_T) / 0.5);
      const x = this.sx(w.x);
      const y = this.sy(w.y) - 12;
      g.save();
      g.globalAlpha = a;
      g.translate(x, y);
      g.scale(1, 0.8);
      const gr = g.createRadialGradient(0, 0, Math.max(0, r - 50), 0, 0, r + 8);
      gr.addColorStop(0, "rgba(120,255,120,0)");
      gr.addColorStop(0.7, "rgba(140,255,120,0.35)");
      gr.addColorStop(0.92, "rgba(255,250,200,0.85)");
      gr.addColorStop(1, "rgba(255,250,200,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, r + 8, 0, Math.PI * 2);
      g.fill();
      // tongues of green flame on the edge
      for (let i = 0; i < 36; i++) {
        const an = (i / 36) * Math.PI * 2;
        const h = 10 + Math.sin(i * 2.7 + this.t * 20) * 6;
        g.fillStyle = i % 3 ? "#9aff7a" : "#fff6b0";
        g.beginPath();
        g.ellipse(Math.cos(an) * r, Math.sin(an) * r - h / 2, 3, h / 2, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  }
  /** the beams reach what they were cast at */
  private beamStep() {
    for (const bm of this.beams) {
      if (bm.q && !bm.hit && bm.q.state !== "dying" && bm.q.state !== "gone") {
        // held in the light, in sight, until it strikes
        bm.q.y = Math.max(bm.q.y, this.y - this.PY + 80);
        bm.x1 = bm.q.x;
        bm.y1 = bm.q.y;
      }
      if (bm.hit || this.t - bm.t < 0.25) continue;
      bm.hit = true;
      const q = bm.q;
      if (!q || q.state === "dying" || q.state === "gone") continue;
      for (let k = 0; k < (this.o.settings.calm ? 14 : 50); k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 140;
        this.fx.push({ x: q.x, y: q.y - 18, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.6, c: ["#b8ff9a", "#6aff6a", "#ffffff", "#e8ffb0"][k % 4], r: 1.2 + Math.random() * 1.4 });
      }
      this.shake = this.o.settings.calm ? 0 : 0.2;
      sfx.crash();
      if (q.type === "colossus") this.heavyBlow(q, "beam", "The beam burns into the Colossus.");
      else {
        this.giveSoulBack(q);
        this.kill(q, "beam");
      }
    }
  }

  private hunting(m: Monster) {
    if (m.redeeming) return false;
    return (
      m.state === "run" || m.state === "windup" || m.state === "lunge" || m.state === "recover" || m.state === "stunned" || m.state === "rooted" ||
      m.state === "flee" || m.state === "burst" || m.state === "swell" || m.state === "reach"
    );
  }
  /** the knight: one heart given to the hunt every 30 s costs her nothing */
  private giveCD = 0;
  /** those a heart turned back: men walking off into the woods, slowly fading */
  private freed: { x: number; y: number; vx: number; t: number; v: number; king?: boolean }[] = [];
  /** a sign of return on its way: a beam of gold from her to the Colossus */
  private signFx: { x1: number; y1: number; t: number } | null = null;
  private drawSignFx() {
    const f = this.signFx;
    if (!f) return;
    const k = (this.t - f.t) / 0.9;
    if (k >= 1) {
      this.signFx = null;
      return;
    }
    const g = this.ctx;
    const x0 = this.sx(this.x);
    const y0 = this.sy(this.y) - 34;
    const x1 = this.sx(f.x1);
    const y1 = this.sy(f.y1) - 60;
    // the beam reaches out in the first third, then fades
    const reach = Math.min(1, k * 3);
    const xe = x0 + (x1 - x0) * reach;
    const ye = y0 + (y1 - y0) * reach;
    const a = k < 0.34 ? 1 : 1 - (k - 0.34) / 0.66;
    g.save();
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (const [w, c] of [[18, "255,200,60,0.25"], [8, "255,224,120,0.6"], [3, "255,255,230,0.95"]] as const) {
      g.strokeStyle = `rgba(${c.split(",").slice(0, 3).join(",")},${(Number(c.split(",")[3]) * a).toFixed(3)})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(xe, ye);
      g.stroke();
    }
    g.restore();
    this.glow(xe, ye, 70 + 40 * reach, "255,220,110", 0.9 * a);
    if (reach >= 1) this.glow(x1, y1, 130, "255,240,190", 0.7 * a);
  }
  private freedStep(dt: number) {
    for (const f of this.freed) {
      f.t += dt;
      // he kneels a moment where he fell, then gets up and walks off into the trees
      if (f.t > 0.9) f.x += f.vx * dt;
      f.y += this.speed * 0.15 * dt;
    }
    this.freed = this.freed.filter((f) => f.t < 4.5 && f.y > this.y - this.PY - 80);
  }
  private drawFreed(f: { x: number; y: number; vx: number; t: number; v: number; king?: boolean }) {
    const x = this.sx(f.x);
    const y = this.sy(f.y);
    const a = Math.min(1, f.t / 0.3) * Math.max(0, Math.min(1, (4.5 - f.t) / 1.2));
    this.glow(x, y - 16, 34, "255,236,220", 0.35 * a);
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    if (f.vx < 0) g.scale(-1, 1);
    const kneel = f.t < 0.9 ? 0.78 : 1;
    g.scale(1, kneel);
    this.put(this.life.folk[f.v % this.life.folk.length][f.t < 0.9 ? 0 : 3 + (Math.floor(f.t * 4) % 2)], 0, 0, a);
    g.restore();
    if (f.king) this.drawCrown(x, y - 34 * kneel, 1, a);
  }
  /** a small gold crown: the king's, on the Colossus and on the man it was */
  private drawCrown(x: number, y: number, s: number, a = 1) {
    const g = this.ctx;
    g.save();
    g.globalAlpha = a;
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = "#e8b83a";
    g.strokeStyle = "#5a3a0a";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-7, 0);
    g.lineTo(-7, -5);
    g.lineTo(-4, -2.5);
    g.lineTo(-2, -7.5);
    g.lineTo(0, -3);
    g.lineTo(2, -7.5);
    g.lineTo(4, -2.5);
    g.lineTo(7, -5);
    g.lineTo(7, 0);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#c8303a";
    g.fillRect(-1, -2, 2, 1.6);
    g.restore();
  }
  private dropTrap() {
    if (this.traps > 0) this.used("trap");
    if (this.traps <= 0) return this.say("No traps. Root traps lie on the road.");
    this.traps--;
    sfx.trap();
    this.placed.push({ x: this.x, y: this.y - 16, alive: true, id: this.nextId++ });
  }
  private useAbility() {
    const r = this.o.choice.rider;
    // the roots answer to Brigid, and she is not born before the morning
    if (this.night && this.isWoman) return;
    if (this.quiet) return this.say("Not here. In the graveyard there is only quiet.");
    if (this.cool > 0) return this.say(`${r.ability}: ready in ${Math.ceil(this.cool)} s.`);
    if (r.id === "knight") {
      const behind = this.monsters.filter((q) => this.hunting(q) && this.y - q.y > -20 && this.y - q.y < 420).sort((a, b) => b.y - a.y);
      for (const q of behind) {
        q.state = "stunned";
        q.timer = 1.5;
      }
      if (behind[0]) behind[0].y -= 90;
      this.cool = r.cooldown;
      this.burst(this.x, this.y - 20, 30, ["#f4efe0", "#d8b45a"], 160);
      sfx.roar();
      this.say(behind.length ? "The horn! They stop dead." : "The horn sounds over the empty land.");
      return;
    }
    if (r.id === "dryad") {
      const m = this.monsters.filter((q) => this.hunting(q) && q.state !== "rooted" && this.y - q.y < 320).sort((a, b) => b.y - a.y)[0];
      if (!m) return this.say("No monster close enough for the roots.");
      m.state = "rooted";
      m.timer = 2.5;
      this.cool = r.cooldown;
      this.burst(m.x, m.y, 14, ["#6a4a2a", "#8ae05a"], 40);
      this.say("Roots hold it fast.");
    } else {
      const ahead = this.near(this.x, this.y + 100, 1, 1)
        .flatMap((c) => c.obs)
        .filter((o) => !o.dead && o.kind !== "pit" && o.y > this.y + 6 && o.y < this.y + 230 && Math.abs(o.x - this.x) < o.w / 2 + 10)
        .sort((a, b) => a.y - b.y)[0];
      this.shots.push({ x: this.x, y: this.y + 6, vx: 0, vy: this.speed + 480, life: 0.6, spear: true, to: ahead });
      this.cool = r.cooldown;
      if (!ahead) this.say("The spear flies, and hits nothing.");
    }
  }

  private kill(m: Monster, how: NonNullable<Monster["how"]>) {
    // the Colossus: whatever it is, a blow takes one of its ten, never more
    if (m.type === "colossus" && how !== "dawn" && how !== "heart" && m.hp > 1 && !m.redeeming) {
      m.hp--;
      m.hitT = 0.4;
      m.state = "stunned";
      m.timer = 0.8;
      m.vx = 0;
      this.burst(m.x, m.y - 14, 18, ["#6a4a2a", "#8ae05a", "#a8202a"], 70);
      sfx.crash();
      this.say(`The Colossus staggers: ${m.hp} ${m.hp === 1 ? "blow" : "blows"} to go.`, true);
      return;
    }
    // the last blow on the Colossus, in the story: the king is brought down, and spring comes without him
    if (m.type === "colossus" && this.mode === "mission" && how !== "dawn" && how !== "heart") {
      this.o.onEvent({ type: "headline", text: "It was him", sub: "under the crown: her king, the father of her daughter. The rot had made him into the Colossus" });
    }
    this.lastKill = how;
    if (this.mode === "endless" && how !== "dawn") this.feed(m);
    if (how !== "dawn" || !this.won) this.stats.kills = (this.stats.kills ?? 0) + 1;
    // The Wild Hunt is scored by what she brings down as much as by the road
    if (this.mode === "endless" && how !== "dawn") this.score += 40 * this.mult;
    const by = this.chapter ? MEMORIES[this.chapter.i].by : undefined;
    if (how !== "dawn" && (!by || by === how)) this.goalUp("fight", m.x, m.y);
    if (this.grab?.q === m) this.grab = null;
    this.o.onEvent({ type: "killed", monster: m.type });
    m.state = "dying";
    m.timer = how === "pit" ? 0.8 : 0.5;
    m.how = how;
    this.respawn = this.mode === "endless" ? Math.max(Math.min(this.respawn, 4), Math.max(0.25, 2.6 - this.metres / 1100)) : Math.max(this.respawn, 4);
    if (how === "heart") {
      /* no blood: it falls, and the light takes what the rot made of it */
    } else if (how === "hound") this.blackBlood(m.x, m.y - 10, 34);
    else if (how === "arrow") this.blackBlood(m.x, m.y - 10, 22);
    // in the chapters that teach them, a trap or an arrow taking one is shown slowed
    if ((how === "trap" || how === "arrow") && this.mode === "mission" && this.chapter && (this.chapter.i === 4 || this.chapter.i === 5)) this.slowMo = Math.max(this.slowMo, 0.9);
    else if (how === "dawn") this.burst(m.x, m.y - 10, 24, ["#fff4c0", "#b8ff5a", "#ffffff"], 60);
    else if (how === "beam") this.burst(m.x, m.y - 14, 34, ["#b8ff9a", "#6aff6a", "#ffffff", "#1a3a12"], 110);
    else if (how === "pit") this.burst(m.x, m.y, 16, ["#7dff4f", "#d8ff9a"], 50);
    else this.blackBlood(m.x, m.y - 6, 22);
    if (how === "beam") this.blackBlood(m.x, m.y - 10, 14);
    sfx.kill();
  }

  /* --- the Wild Hunt's fury: every one brought down gives arrows back, and the more of them in a row, the more fly at once --- */
  private fury = 0;
  private felled = 0;
  private volleyT = 0;
  private furyStep = 0;
  /** how many arrows leave the string at once */
  private fan() {
    return this.mode !== "endless" ? 1 : 1 + 2 * Math.min(3, Math.floor(this.fury / 5));
  }
  private feed(m: Monster) {
    this.felled++;
    this.fury = Math.min(24, this.fury + 1.15);
    if (this.knows("bow")) this.arrows = Math.min(20, this.arrows + 2);
    const step = this.fan() + (this.fury >= 17 ? 2 : 0);
    if (step > this.furyStep) {
      const line = step >= 9 ? "The bow shoots by itself!" : step >= 7 ? "Seven arrows at once!" : step >= 5 ? "Five arrows at once!" : "Three arrows at once!";
      this.float(this.x, this.y - 84, line, "#c8ffb0");
      this.o.onEvent({ type: "live", text: line });
      sfx.fanfare();
    }
    this.furyStep = Math.max(this.furyStep, step);
    // every few of them a ring of green fire goes out on its own, and nobody has to draw it
    const every = Math.max(7, 12 - Math.floor(this.metres / 1200));
    if (this.knows("rune") && this.felled % every === 0) {
      this.waves.push({ x: this.x, y: this.y, t: this.t, hit: new Set([m]), r: 210 });
      this.stats.spells = (this.stats.spells ?? 0) + 1;
      if (!this.o.settings.calm) this.shake = Math.max(this.shake, 0.2);
      sfx.chime();
    }
  }
  private furyRun(dt: number) {
    this.fury = Math.max(0, this.fury - dt * 0.24);
    const now = this.fan() + (this.fury >= 17 ? 2 : 0);
    if (now < this.furyStep) this.furyStep = now;
    if (this.fury < 17 || !this.knows("bow") || this.dead) return;
    this.volleyT -= dt;
    if (this.volleyT > 0) return;
    const near = this.monsters.filter((q) => this.hunting(q) && q.state !== "dying" && q.state !== "emerge" && this.y - q.y > -30 && this.y - q.y < 330 && Math.abs(q.x - this.x) < 300);
    if (!near.length) return;
    this.volleyT = 0.6;
    for (const q of near.sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(this.metres / 4000))) {
      const a = Math.atan2(q.x - this.x, this.y - 6 - (q.y - 12));
      this.shots.push({ x: this.x, y: this.y - 6, vx: Math.sin(a) * 440, vy: this.speed - Math.cos(a) * 440, life: 1, home: true });
    }
    sfx.arrow();
  }

  private hurt(cause: string) {
    if (this.inv > 0 || this.dead || this.elkT > 0 || this.bless > 0 || this.warp) return;
    this.flow = 0;
    if (this.mode === "tutorial") {
      this.tut.fail = true;
      this.inv = 1;
      this.stun = 0.35;
      sfx.hurt();
      duckMusic(1.2);
      this.say(`${cause}.`);
      return;
    }
    if (this.o.choice.rider.id === "knight" && this.giveCD <= 0) {
      // the knight: once every 30 s a crash does not unseat her
      this.giveCD = 30;
      this.inv = 1;
      this.stun = 0.2;
      sfx.hurt();
      duckMusic(1.2);
      this.float(this.x, this.y - 60, "the knight keeps her seat", "#ffe08a");
      return;
    }
    if (this.has("saddle") && this.saddleCD <= 0) {

      // the deep saddle: she keeps her seat
      this.saddleCD = 20;
      this.inv = 1;
      this.stun = 0.2;
      sfx.hurt();
      duckMusic(1.2);
      this.float(this.x, this.y - 60, "the saddle holds", "#ffe08a");
      return;
    }
    // To see the sea: she holds on through two crashes; the third, and they take her (her own heart she keeps)
    if (this.chapter && MEMORIES[this.chapter.i].carry && this.chapter.kids?.[0]?.alive) {
      this.inv = 1.2;
      this.stun = 0.35;
      sfx.hurt();
      duckMusic(1.2);
      // still learning: a crash teaches, it does not count
      if (this.t < (this.chapter.safeT ?? 0)) return;
      this.chapter.hits++;
      if (this.chapter.hits >= 3) {
        this.loseKid(0);
        return;
      }
      const left = 3 - this.chapter.hits;
      this.float(this.x, this.y - 80, `she holds on · ${left} more ${left === 1 ? "crash" : "crashes"} and she falls`, "#ffe08a");
      return;
    }
    this.hearts--;
    if (this.chapter) {
      const r0 = MEMORIES[this.chapter.i].rule;
      // in the graveyard a crash only costs a heart: the candles are all that count
      // only the dance is lost by crashes; in the flight from the long table the monsters are enough
      if (r0 === "dance") {
        this.chapter.hits++;
        if (this.chapter.hits >= 3) {
          this.failMark("the memory is lost");
          this.chapter.segHit = true;
          this.inv = 1.2;
          if (this.hearts > 0) return this.loseChapter();
        }
        if (!this.chapter.segHit) this.failMark("a part of the memory slips away");
      }
      this.chapter.segHit = true;
      // the small lights are taken only by monsters: a crash costs a heart, nothing more
    }
    this.inv = 1.2;
    this.stun = 0.35;
    this.shake = this.o.settings.calm ? 0 : 0.3;
    this.lastHit = this.metres;
    sfx.hurt();
      duckMusic(1.2);
    this.gore(this.x, this.y - 8, 8);
    // the stumble: the nearest monster is suddenly on your neck
    const hunters = this.monsters.filter((m) => m.state === "run" || m.state === "recover").sort((a, b) => b.y - a.y);
    if (hunters[0]) {
      // it closes in, but you always see it come over the edge before it can leap
      hunters[0].y = Math.max(hunters[0].y, this.y - Math.max(TUNE.surgeTo, this.PY - 24));
      hunters[0].cool = Math.max(hunters[0].cool, 1.2);
      if (hunters[0].state === "recover") hunters[0].state = "run";
    }
    for (const m of hunters.slice(1)) m.y += 60;
    if (this.hearts > 0) this.scare();
    if (this.hearts <= 0) this.die(cause);
    else this.say(hunters.length ? `${cause}. It is on your neck!` : `${cause}.`);
  }

  private die(cause: string) {
    if (this.dead) return;
    if (this.mode === "tutorial") {
      // The First Morning can't kill you: it only shows what would have happened
      for (const q of this.monsters) {
        q.state = "stunned";
        q.timer = 1.5;
        q.y = Math.min(q.y, this.y - 170);
      }
      this.inv = 1.5;
      this.say(`${cause}. In a real ride, that would be the end. Ride on, and lead it into a tree.`, true);
      return;
    }
    this.dead = 0.0001;
    this.deathSeed = (Math.random() * 1e6) | 0;
    this.deathDir = this.vx < -5 ? -1 : this.vx > 5 ? 1 : Math.random() < 0.5 ? -1 : 1;
    // whatever caught you leaps onto the body and feeds; any others stop a step behind and stand over it
    let n = 0;
    this.feeder = null;
    for (const q of this.monsters) {
      if (q.state === "dying" || q.state === "gone" || Math.abs(q.y - this.y) > 80 || Math.abs(q.x - this.x) > 90) continue;
      if (n === 0 && q.type !== "colossus" && !this.o.settings.calm) this.feeder = { q, x0: q.x, y0: q.y, bite: 0 };
      else {
        q.y = this.y - 62 - n * 16;
        q.x = this.x + (n % 2 ? 44 : -60);
      }
      q.state = "run";
      n++;
    }
    this.gore(this.x, this.y - 10, 44);
    sfx.death();
    this.say(cause);
    this.endCause = cause;
  }

  /** the one that caught her, at the body: a leap onto it, then it feeds, and the blood runs */
  private feeder: { q: Monster; x0: number; y0: number; bite: number } | null = null;
  private feedStep() {
    const f = this.feeder;
    if (!f) return;
    const q = f.q;
    const p = Math.max(0, Math.min(1, (this.dead - 0.25) / 0.35));
    q.x = f.x0 + (this.x + this.deathDir * 4 - f.x0) * p;
    q.y = f.y0 + (this.y + 4 - f.y0) * p;
    q.phase += 0.02;
    if (p < 1) {
      q.hop = Math.sin(p * Math.PI) * 26;
      return;
    }
    // it tears at the body: the head goes down, and up, and down
    q.hop = -Math.abs(Math.sin(this.dead * 9)) * 4;
    q.x += Math.sin(this.dead * 23) * 1.2;
    if (this.dead >= f.bite) {
      f.bite = this.dead + 0.22 + Math.random() * 0.12;
      this.gore(this.x + (Math.random() - 0.5) * 16, this.y - 6, 7);
      if (Math.random() < 0.5) sfx.hit();
    }
  }

  /* ---------------- the loop ---------------- */

  /** the hooves under the ride, and the voice of the nearest hunter behind her, from its side */
  private soundStep(dt: number) {
    if (this.dead || this.holding || this.won || this.finaleT || this.o.showcase) return soundFrame(dt, 0, "turf", null);
    const ground = this.onLog ? "wood" : this.fords.some((f) => this.y > f.y0 && this.y < f.y1) || (this.bogs.length && this.inBog(this.x, this.y, true)) ? "water" : this.onIce(this.x, this.y) ? "ice" : this.blights.length && this.sickAt(this.x, this.y) > 0 ? "rot" : this.ownLand(this.y)?.look.snow ? "snow" : "turf";
    let best: { pan: number; near: number } | null = null;
    for (const q of this.monsters) {
      const gap = this.y - q.y;
      if (gap < -60 || gap > 420 || q.state === "under" || q.state === "dying" || q.state === "gone") continue;
      const near = Math.max(0, Math.min(1, 1 - Math.max(0, gap) / 380));
      if (!best || near > best.near) best = { pan: (q.x - this.x) / 260, near };
    }
    // in the air there are no hooves, but he is still behind her
    if (this.warp) return soundFrame(dt, 0, ground, null);
    soundFrame(dt, this.air > 0 ? 0 : this.kmhNow(), ground, best);
  }
  private step(dt: number) {
    this.t += dt;
    if (this.slowMo > 0) this.slowMo -= dt;
    if (this.dead) {
      this.dead += dt;
      // the jolt of the blow passes; the screen does not keep shaking over the body
      if (this.shake > 0) this.shake = Math.min(this.shake, 0.15) - dt;
      this.particles(dt);
      this.feedStep();
      if (this.dead > (this.feeder ? 3 : 2)) {
        // in the story a fall is not the end: the chapter is lost, and begins again, fresh
        this.feeder = null;
        if (this.mode === "mission" && this.chapter && !this.finaleT) {
          this.dead = 0;
          this.hearts = 1;
          this.inv = 2;
          this.noAim = 1;
          this.aimT = -1;
          this.loseChapter("You fell, and the memory slipped away.");
          return;
        }
        if (this.mode === "mission" && this.epi && !this.finaleT) {
          this.dead = 0;
          this.startEpilogue(true);
          return;
        }
        this.finish(false);
      }
      return;
    }
    if (this.finaleT) return this.finaleStep(dt);
    if (this.freeze > 0 || this.holding) {
      this.freeze -= dt;
      if (this.shake > 0) this.shake -= dt;
      this.particles(dt);
      this.redeemStep();
      for (const v of this.villages) if (v.state !== "waiting") v.t += dt;
      for (const p of this.prey) p.t += dt;
      if (this.freeze <= 0 && !this.holding) this.inv = Math.max(this.inv, 0.8);
      this.o.onHud(this.hud());
      return;
    }
    if (this.won) {
      this.won += dt;
      this.y += this.speed * dt * 0.5;
      this.particles(dt);
      if (this.won > 2.5) this.finish(true);
      return;
    }
    // a rune being cast: its time runs in real seconds
    if (this.casting) {
      this.casting.t += dt;
      if (!this.casting.end && this.casting.t > this.casting.limit) this.endCast(false);
      if (this.casting.end && this.t - this.casting.end > 0.9) this.casting = null;
    }
    this.runT += dt;
    this.leafStep(dt);
    this.dustStep(dt);
    if (this.flash > 0) this.flash -= dt;
    if (this.mode !== "tutorial" && !this.o.showcase && !this.finaleT && !this.lit) {
      if (this.fog) {
        this.fog.t += dt;
        if (this.fog.t >= this.fog.len) {
          this.fog = null;
          this.nextFogT = this.runT + 55 + Math.random() * 50;
        }
      } else if (this.runT >= this.nextFogT) {
        this.fog = { t: 0, len: 25 + Math.random() * 20 };
        const l = this.landAtY(this.y);
        this.say(l === 0 ? "A green fog creeps in from the edges." : l === 3 ? "A blue fog rises, bright as magic." : "A grey fog creeps over the land.");
      }
    }
    if (this.night) this.nightClock(dt);
    this.elkStep(dt);
    this.wildStep(dt);
    this.visionStep(dt);
    this.blightStep(dt);
    this.iceStep(dt);
    this.warpStep(dt);
    this.armoury(dt);
    if (!this.night) this.markStep();
    if (this.mode === "endless") {
      this.eventStep(dt);
      this.furyRun(dt);
      this.huntHours();
    }
    if (this.mode === "extreme" && this.runT >= MAY.time && !this.won) return this.mayLost();
    const greyBy = [0.9, 0.5, 0.18, 0];
    this.forgetVis += (this.greyTarget(greyBy) - this.forgetVis) * Math.min(1, dt * 3);
    // the drawn bow: the world slows while you hold your breath, for as long as your calm lasts
    const drawing = this.aimT > 0.22 && this.arrows > 0 && this.focus > 0;
    // at a crossroads time slows until she has ridden into one way (the first time, almost to a stop)
    const fk = this.fork && !this.fork.face && this.y >= this.fork.y0 - 20 ? (this.fork.first ? 0.6 : 1) : this.chapter?.pens && this.penReach() ? 0.45 : 1;
    this.slow += (Math.min(drawing ? 0.5 : 1, fk) - this.slow) * Math.min(1, dt * 8);
    if (drawing) this.focus = Math.max(0, this.focus - dt * 0.5);
    else this.focus = Math.min(1, this.focus + dt * 0.07);
    if (this.aimT >= 0) {
      if (this.aimT <= 0.22 && this.aimT + dt > 0.22 && this.arrows > 0) sfx.draw();
      this.aimT += dt;
    }
    dt *= this.slow;

    const mount = this.o.choice.mount;
    if (this.noAim > 0) this.noAim -= dt;
    const target = this.targetSpeed();
    this.speed += (target * (1 + MOVES.flowK * this.flow) - this.speed) * Math.min(1, dt * 2);
    let fwd = this.speed * (this.onLog ? MOVES.trunkK : 1);
    if (this.kickT > 0) {
      this.kickT -= dt;
      fwd *= 1.25;
    }
    if (this.stun > 0) {
      this.stun -= dt;
      fwd *= 0.45;
    }
    if (this.grab) {
      const q = this.grab.q;
      this.grab.t -= dt;
      if (this.grab.t <= 0 || q.state === "dying" || q.state === "gone" || q.state === "stunned") this.grab = null;
      else {
        fwd *= 0.3;
        this.x += (q.x - this.x) * Math.min(1, dt * 1.5);
      }
    }
    // a touch steers by how far it is pushed (the stick) or towards the finger; keys steer full
    let steer = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (this.steerAxis !== null) steer = this.steerAxis * (this.mirrored ? -1 : 1);
    else if (this.steerTo !== null) steer = Math.max(-1, Math.min(1, (this.steerTo - this.x) / 46)) * (this.mirrored ? -1 : 1);
    const maxV = TUNE.steer * mount.turn * (this.has("shoe") ? 1.2 : 1) * (this.aimT >= 0 ? 0.5 : 1) * (this.o.settings.slow ? 0.85 : 1);
    const touch = this.steerAxis !== null || this.steerTo !== null;
    // on ice she keeps the way she was going, and only bends it; in the air she has it back
    const ice = this.air <= 0 && this.elkT <= 0 && this.onIce(this.x, this.y);
    this.vx += (steer * maxV * (ice ? 1.15 : 1) - this.vx) * Math.min(1, dt * (ice ? (steer ? 1.5 : 0.25) : TUNE.steerAccel * mount.turn * (touch ? 1.8 : 1)));
    // off a trunk she flies the way she kicked; along a trunk she keeps to its back
    if (this.kickT > 0) this.vx = this.kickV;
    else if (this.onLog) this.vx = 0;
    if (ice) fwd *= 1.1;
    fwd *= 1 - 0.12 * Math.min(1, Math.abs(this.vx) / (TUNE.steer * 1.4));
    this.x += this.vx * dt;
    const m0 = this.metres;
    this.y += fwd * dt;
    const dm = this.metres - m0;
    this.camX += (this.x - this.camX) * Math.min(1, dt * 4);
    if (this.air > 0) {
      this.air = Math.max(0, this.air - dt);
      if (this.air <= 0) this.landed();
    }
    if (this.duck > 0) this.duck = Math.max(0, this.duck - dt);
    if (this.inv > 0) this.inv -= dt;
    if (this.bless > 0) this.bless -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.swing > 0) this.swing -= dt;
    if (this.roadT > 0) this.roadT -= dt;
    if (this.saddleCD > 0) this.saddleCD -= dt;
    if (this.giveCD > 0) this.giveCD -= dt;
    if (this.cool > 0) this.cool -= dt;
    // your scent: where you have been
    this.trail.push({ t: this.t, x: this.x });
    while (this.trail.length && this.trail[0].t < this.t - 1.5) this.trail.shift();

    const m = this.metres;
    this.stats.metres = m;
    this.stats.clean = Math.max(this.stats.clean, m - this.lastHit);
    if (this.mode === "extreme") this.score = this.stats.kills;
    else this.score += dm * this.mult;

    // a new season of the land
    const bi = this.landAtY(this.y);
    if (bi !== this.biome) {
      this.trans = { from: this.biome, t: 0 };
      this.biome = this.land = bi;
      this.wave = 0;
      for (const q of this.monsters) q.flinch = 2;
      if (this.hearts < mount.hearts) {
        this.hearts = mount.hearts;
        this.say("The land heals, and so do you: every heart is back.", true);
      }
      this.o.onEvent({ type: "biome", index: bi });
    }
    if (this.trans.t < 1) this.trans.t = Math.min(1, this.trans.t + dt / 2.5);
    // the gates of spring
    for (const gt of this.gates) if (!gt.passed && this.y >= gt.y) this.passGate(gt);
    if (this.finaleT) return;
    if (this.wave >= 0) this.wave = this.wave + dt > 1.4 ? -1 : this.wave + dt;

    // the game explains each new kind of obstacle the first time you see it
    for (const c of this.near(this.x, this.y + VIEW_H * 0.55, 2, 2))
      for (const o of c.obs) {
        const hint = OBSTACLES[o.kind].hint;
        if (!hint || this.o.seenKinds.includes(o.kind) || o.dead) continue;
        if (o.y < this.y + VIEW_H * (1 - PY_AT) - 40 && o.y > this.y + 60 && Math.abs(o.x - this.camX) < this.W / 2) {
          this.o.seenKinds.push(o.kind);
          this.say(hint, true);
          this.o.onEvent({ type: "seenKind", kind: o.kind });
        }
      }

    this.movesStep(dt, fwd * dt, steer);
    if (this.dead) return;
    // you against the land
    const px0 = this.x - 7, px1 = this.x + 7, py0 = this.y - 4, py1 = this.y + 4;
    for (const c of this.near(this.x, this.y)) {
      for (const o of c.obs) {
        if (o.dead) continue;
        if (px1 < o.x - o.w / 2 || px0 > o.x + o.w / 2 || py1 < o.y - o.h / 2 || py0 > o.y + o.h / 2) continue;
        this.touch(o);
        if (this.dead) return;
      }
      for (const p of c.picks) if (!p.taken && Math.abs(p.x - this.x) < 20 && Math.abs(p.y - this.y) < 18) this.take(p);
    }
    for (const p of this.extra) if (!p.taken && Math.abs(p.x - this.x) < 20 && Math.abs(p.y - this.y) < 18) this.take(p);

    this.wildlife(dt);
    if (!this.o.showcase) this.missionStep(dt);
    if (!this.o.showcase) {
      this.fordStep();
      this.wispStep(dt);
      // the garland of flowers belongs to May Morning now: The Wild Hunt is only the hunt
    }
    if (this.mode === "tutorial") this.tutorialStep();
    this.hunt(dt);
    this.freedStep(dt);
    this.companion(dt);
    this.projectiles(dt);
    this.beamStep();
    this.waveStep();
    this.particles(dt);

    this.o.missions.forEach((mi, slot) => {
      if (!this.done.has(slot) && (this.stats[mi.stat] ?? 0) >= mi.goal) {
        this.done.add(slot);
        this.mult++;
        // a task done is a heart back
        if (this.hearts < this.maxHearts) {
          this.hearts++;
          this.float(this.x, this.y - 70, "task done: +♥", "#ff8aa0");
        }
        sfx.mission();
        this.o.onEvent({ type: "mission", slot });
      }
    });


    if ((this.t * 4) % 1 < dt * 4) {
      const cj = Math.floor(this.y / CELL);
      const ci = Math.floor(this.x / CELL);
      for (const k of this.cells.keys()) {
        const [i, j] = k.split(",").map(Number);
        if (j < cj - 3 || Math.abs(i - ci) > 6) this.cells.delete(k);
      }
      this.extra = this.extra.filter((p) => p.y > this.y - 400 && this.pickOk(p.kind));
      this.villages = this.villages.filter((v) => v.y1 > this.y - 700);
      this.trees = this.trees.filter((t) => t.y > this.y - 700);
      this.placed = this.placed.filter((p) => p.alive && p.y > this.y - 500);
      this.beams = this.beams.filter((b) => this.t - b.t < 1.5);
      this.places = this.places.filter((p) => p.y > this.y - 700);
      this.fords = this.fords.filter((f) => f.y1 > this.y - 600);
    }

    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.15;
      this.o.onHud(this.hud());
    }
  }

  private touch(o: Obstacle) {
    const mount = this.o.choice.mount;
    const up = this.air > 0;
    // the walls of the narrowing land before the place: nothing gets through them, not a jump, a blade or the green road.
    // they throw her back, and hurt, until she finds the way in the middle
    if (o.wall) {
      this.y -= 46;
      if (!o.cleared) this.burst(this.x, this.y, 5, ["#e8ecf0", "#c8c0b0"], 60);
      return this.hurt(o.kind === "tree" ? "You hit a tree" : o.kind === "log" ? "You hit a fallen trunk" : o.kind === "thorns" ? "The thorns caught you" : "You hit a stone");
    }
    // the green road: she rides through anything
    if (this.roadT > 0 || this.elkT > 0) {
      if (!o.cleared) this.burst(this.x, this.y - 10, 6, ["#9aff7a", "#ffffff"], 40);
      o.cleared = true;
      return;
    }
    // under way through a gate, or flying off a trunk, nothing is in her way
    if (this.warp || (o.kicked && this.t - o.kicked < 1) || (this.kickT > 0 && o.kind === "tree")) return;
    if (up && o.kind === "tree" && this.moving && this.kicks < MOVES.kicks) return this.kickOff(o);
    switch (o.kind) {
      case "log":
      case "thorns":
        if (up) {
          if (!o.cleared && o.kind === "log") this.stats.logs++;
          o.cleared = true;
          return;
        }
        if (o.kind === "thorns" && mount.smashes) return this.smash(o);
        return this.hurt(o.kind === "log" ? "You hit a fallen trunk" : "The thorns caught you");
      case "arch":
        if (Math.abs(this.x - o.x) > 34) return this.hurt("You hit the arch's pillar");
        if (this.duck > 0) {
          if (!o.cleared) this.stats.branches++;
          o.cleared = true;
          return;
        }
        return this.hurt(up ? "You jumped into the stone arch" : "The stone arch knocked you down");
      case "pit":
        return this.hurt(!o.scar && (this.ownLand(o.y)?.look.well ?? BIOMES[this.landAtY(o.y)].well) >= 3 ? "You rode into the stones of a well" : "The green fire burned you");
      case "stone":
        // the small stone is low enough to jump
        if (up) return void (o.cleared = true);
        if (mount.smashes) return this.smash(o);
        return this.hurt("You hit a stone");
      case "tree":
        return this.hurt("You hit a tree");
      case "cottage":
        return this.hurt("You rode into a cottage wall");
      case "well":
        return this.hurt("You hit the well");
      case "ruin":
        return this.hurt("You rode into a burnt-out ruin");
      case "tower":
        return this.hurt("You rode into the old tower");
      case "fairythorn":
        return this.hurt("You rode into the fairy thorn. Never touch a fairy thorn");
      case "dolmen":
        return this.hurt("You rode into the dolmen");
      case "ogham":
        return this.hurt("You hit the ogham stone");
      case "ring":
        if (!o.cleared) this.fairyRing(o);
        return;
      default:
        if (up && this.has("leap")) return void (o.cleared = true);
        return this.hurt("You hit a rock");
    }
  }
  private smash(o: Obstacle) {
    o.dead = true;
    this.burst(o.x, o.y - 6, 14, o.kind === "thorns" ? ["#3a5a2a", "#2a2218", "#a8202a"] : ["#8a8478", "#5a564c"], 80);
    sfx.crash();
  }

  private take(p: Pick) {
    if (!this.pickOk(p.kind)) return;
    if (this.quiet && (p.kind === "bow" || p.kind === "trap" || p.kind === "rune")) {
      // it sinks into the snow: no weapons here
      p.taken = true;
      this.float(p.x, p.y - 20, "no weapons here", "#dfe6ea");
      return;
    }
    p.taken = true;
    const r = this.o.choice.rider;
    switch (p.kind) {
      case "soul":
        this.souls++;
        this.stats.souls++;
        this.score += 10 * this.mult;
        this.soulRun++;
        sfx.seed();
        if (this.soulRun >= ENDLESS.soulsPerHeart) {
          this.soulRun = 0;
          if (this.hearts < this.maxHearts) {
            this.hearts++;
            this.pop("heart", "+1 heart");
            this.say(`${ENDLESS.soulsPerHeart} souls: a heart comes back to you.`);
          }
        }
        return;
      case "bow":
        if (this.arrows >= 9) return this.full(p, "quiver full");
        this.arrows = Math.min(9, this.arrows + (r.id === "amazon" ? 5 : 3));
        this.pop("bow", `${this.arrows} arrows`);
        this.say(`A bow: ${this.arrows} arrows. Hold Space and a line swings behind you; let go to shoot.`, true);
        break;
      case "trap":
        if (this.traps >= 3) return this.full(p, "traps full");
        this.traps++;
        this.pop("trap", `${this.traps} traps`);
        this.say(`A root trap (${this.traps}). Drop it behind you with Z.`, true);
        break;
      case "rune": {
        if (this.rune) return this.full(p, "you carry a rune");
        const fordAhead = this.fords.some((f) => !f.bridged && f.y0 > this.y) || (this.mode === "mission" && this.fordDone < this.land && this.land <= 2);
        const pool: SpellId[] = fordAhead ? ["thorn", "light", "wind", "bridge"] : ["thorn", "light", "wind"];
        this.rune = pool[Math.floor(Math.random() * pool.length)];
        this.pop("rune", `rune: ${SPELLS[this.rune].name}`);
        this.say(`A rune-stone: ${SPELLS[this.rune].name}. ${SPELLS[this.rune].help} Press R: one arrow lights up over the rune; press that arrow.`, true);
        break;
      }
      case "heart":
        if (this.hearts >= this.maxHearts) return this.full(p, "hearts full");
        this.hearts++;
        this.pop("heart", "+1 heart");
        this.say("A heart.");
        break;
      case "letter":
        this.wordGot++;
        this.o.onEvent({ type: "letter", got: this.wordGot, done: this.wordGot >= this.o.word.length });
        break;
      default:
        if (!this.canTakeComp()) return this.full(p, "no room for another");
        this.used("friends"), this.comps.push({ kind: p.kind as Companion["kind"], x: p.x, y: p.y, state: "follow", t: 0, vx: 0 });
        this.pop(p.kind as keyof Picks, "runs with you");
        this.stats.companions++;
        this.say(
          p.kind === "hound" ? "A great hound runs with you. If you are ever down to your last heart, it will stand between you and the blow."
            : p.kind === "raven" ? "A raven flies with you. If you are ever down to your last heart, it will stand between you and the blow."
              : "A white doe runs with you. When a monster is on your heels, she will give her life to stop it.",
          true,
        );
    }
    sfx.pick();
  }

  /* ---------------- the gates and life on the road ---------------- */

  /** what she has just picked up: its icon jumps up over her and fades, with what it gave */
  private pops: { kind: keyof Picks; t: number; text: string; full?: boolean }[] = [];
  private fullSaid = new Set<number>();
  private pop(kind: keyof Picks, text: string) {
    this.pops = this.pops.filter((q) => q.kind !== kind || q.full !== undefined);
    this.pops.push({ kind, t: this.t, text });
  }
  /** she rides over something she has no room for: say so on the screen, once for each thing */
  private full(p: Pick, what: string) {
    p.taken = false;
    if (this.fullSaid.has(p.id)) return;
    this.fullSaid.add(p.id);
    if (p.kind in this.picksArt) this.pops.push({ kind: p.kind as keyof Picks, t: this.t, text: what, full: true });
    sfx.duck();
  }
  private drawPops() {
    const g = this.ctx;
    this.pops = this.pops.filter((q) => this.t - q.t < 1.3);
    let n = 0;
    for (const q of this.pops) {
      const age = this.t - q.t;
      const k = age / 1.3;
      const x = this.sx(this.x) + (n++ - (this.pops.length - 1) / 2) * 130;
      const y = this.PY - 64 - Math.min(1, age / 0.35) * 34;
      const sc = age < 0.18 ? 0.6 + (age / 0.18) * 0.9 : 1.5 - Math.min(0.3, (age - 0.18) * 0.6);
      const a = k < 0.75 ? 1 : Math.max(0, 1 - (k - 0.75) / 0.25);
      const s = this.picksArt[q.kind];
      g.save();
      g.globalAlpha = a;
      if (!q.full) this.glow(x, y, 46, "255,244,190", 0.5 * a);
      g.translate(x, y);
      g.scale(sc, sc);
      if (q.full) g.filter = "grayscale(1) brightness(0.8)";
      this.put(s, 0, 0, 1);
      g.filter = "none";
      g.restore();
      g.save();
      g.globalAlpha = a;
      g.font = "bold 15px system-ui, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "rgba(0,0,0,0.85)";
      if (q.full) {
        // a red ring and a bar across: no room
        g.strokeStyle = "#ff5a4a";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, y - 8, 20, 0, Math.PI * 2);
        g.moveTo(x - 14, y + 6);
        g.lineTo(x + 14, y - 22);
        g.stroke();
        g.strokeStyle = "rgba(0,0,0,0.85)";
        g.lineWidth = 4;
      }
      g.strokeText(q.text, x, y + 26);
      g.fillStyle = q.full ? "#ffb0a8" : "#fff4c0";
      g.fillText(q.text, x, y + 26);
      g.restore();
    }
  }

  private float(x: number, y: number, text: string, c: string) {
    this.floats.push({ x, y, text, t: 1.4, c });
  }

  private passGate(gt: Gate) {
    gt.passed = true;
    const b = BIOMES[gt.land];
    const colours = gt.gold ? ["#fff4a0", "#ffffff", "#ffd86a"] : [...(b.flowers.length ? b.flowers : ["#ffe46a", "#ffffff"]), "#b8ffe0"];
    this.burst(this.x, this.y - 24, this.o.settings.calm ? 16 : 44, colours, 130);
    sfx.fanfare();
    if (gt.gold) return this.startFinale();
    this.souls = 0;
    this.need = NEED[gt.land];
    this.landM = this.metres;
    this.startLandChapters(gt.land);
  }

  /** a free spot near x on the line y (for hearts and letters) */
  private freeX(x: number, y: number) {
    // never in the heart of a wood, where she could not come: beside it, or on the way that leads through
    if (this.ownLand(y) && !this.ownLand(y)!.columns)
      for (let k = 1; k < 26 && (this.woods.shut(x, y, 0.06) || this.woods.shut(x, y - 60, 0)); k++) x += (k % 2 ? -26 : 26) * k;
    for (let k = 0; k < 12; k++) {
      const hit = this.near(x, y).some((c) => c.obs.some((o) => !o.dead && Math.abs(o.x - x) < o.w / 2 + 16 && Math.abs(o.y - y) < o.h / 2 + 16));
      if (!hit) break;
      x += k % 2 ? -24 * k : 24 * k;
    }
    return x;
  }

  /* ---------------- the mission: hearts, villages, gates ---------------- */

  private landM = 0;

  private nextWeapon = 60;
  private weaponsLaid = 0;
  /** which weapon lies on the road: mostly what this rider is good with, sometimes anything */
  private weaponKind(): PickKind {
    const id = this.o.choice.rider.id;
    const mine: PickKind = id === "dryad" ? "trap" : id === "knight" ? "heart" : "bow";
    const r = Math.random();
    return r < 0.45 ? mine : r < 0.68 ? "bow" : r < 0.88 ? "trap" : "rune";
  }

  private missionStep(dt: number) {
    const m = this.metres;
    const pendingGate = this.gates.some((g) => !g.passed);
    if (this.epi) return this.epilogueStep(dt);
    if (this.fork) this.forkStep();
    if (this.mode === "mission") {
      const fordNear = this.fords.some((f) => f.y1 + 260 > this.y && f.y0 - 900 < this.y + VIEW_H);
      // hearts lie in the land, a little more often the longer you stay in one land
      if (m >= this.nextHeart && fordNear) this.nextHeart = m + 30;
      if (m >= this.nextHeart) {
        const [a, b] = MISSION.heartGap;
        const kind = Math.max(0.55, 1 - (m - this.landM) / 4000);
        this.nextHeart = m + (a + Math.random() * (b - a)) * kind;
        const y = this.y + (VIEW_H - this.PY) + 60;
        if (this.hearts < this.maxHearts) this.extra.push({ id: this.nextId++, kind: "heart", x: this.freeX(this.x + (Math.random() - 0.5) * 260, y), y });
      }
      // weapons lie on the road too: one every few hundred metres, near enough to reach
      if (m >= this.nextWeapon && !fordNear && !this.quiet && !this.night) {
        const [a, b] = MISSION.weaponGap;
        this.nextWeapon = m + a + Math.random() * (b - a);
        const y = this.y + (VIEW_H - this.PY) + 80;
        // on the ribbon's way it lies right on the path
        const rb = this.chapter?.ribbon;
        const x = rb ? this.ribbonX(rb, y) + (Math.random() - 0.5) * 30 : this.freeX(this.x + (Math.random() - 0.5) * 220, y);
        this.extra.push({ id: this.nextId++, kind: this.weaponKind(), x, y });
        this.weaponsLaid++;
      }
      this.chapterStep(dt);
      // the night ends at the tree: there is no other road after it
      if (!this.night && !pendingGate && !fordNear && !this.chapter && !this.fork && !this.queue.length && this.savedLand >= this.need) this.openGate();
    } else if (this.mode === "extreme" && !this.o.showcase) {
      this.mayStep(dt);
      // now and then a heart lies on the road, as everywhere
      if (m >= this.nextHeart) {
        const [a, b] = EXTREME.heartGap;
        this.nextHeart = m + a + Math.random() * (b - a);
        const y = this.y + (VIEW_H - this.PY) + 60;
        if (this.hearts < this.maxHearts) this.extra.push({ id: this.nextId++, kind: "heart", x: this.freeX(this.x + (Math.random() - 0.5) * 200, y), y });
      }
    }
    for (const v of this.villages) {
      if (v.state !== "waiting") {
        v.t += dt;
        continue;
      }
      if (Math.abs(this.x - v.ax) < 26 && Math.abs(this.y - v.ay) < 22) {
        if (v.kind === "glade" || this.hearts >= 2) this.saveVillage(v);
        else if (!v.told) {
          v.told = true;
          this.say("You have one heart left. Give it, and you die: you can't.", true);
        }
      } else if (this.y > v.y1 + 40) {
        // a fork is lost only when both ways are passed by
        const other = v.pair !== undefined ? this.villages.find((w) => w.id === v.pair) : undefined;
        if (v.kind === "glade") {
          v.state = "left";
          v.t = 0;
        } else this.loseVillage(v);
        if (other && other.state === "waiting" && other.kind === "glade") {
          other.state = "left";
          other.t = 0;
        }
      }
    }
  }

  private openGate() {
    const gold = this.land >= BIOMES.length - 1;
    // the end of the story is not a gate: it is one more ride, the epilogue
    if (gold && this.mode === "mission") return this.startEpilogue();
    const y = this.y + MISSION.gateAhead;
    this.gates.push({ y, land: gold ? this.land : this.land + 1, gold, passed: false });
    for (let i = Math.floor((this.x - 1200) / CELL); i <= Math.floor((this.x + 1200) / CELL); i++)
      for (let j = Math.floor((y - 300) / CELL); j <= Math.floor((y + 300) / CELL); j++) {
        const key = `${i},${j}`;
        const c = this.cells.get(key);
        if (!c) continue;
        for (const o of c.obs) if (o.y > y - 140 - o.h / 2 && o.y < y + 135 + o.h / 2) o.dead = true;
      }
    sfx.chime();
    this.o.onEvent({ type: "gateOpen", gold });
    this.say(
      gold
        ? "She remembers. Far ahead, the golden gate has opened: the end of the road."
        : `The land remembers enough. A gate of spring has opened ahead: beyond it, ${BIOMES[this.land + 1].name}.`,
      true,
    );
  }

  /** clear the land in a rectangle (a village is built there) */
  private clearArea(inside: (x: number, y: number) => boolean, x0: number, x1: number, y0: number, y1: number, keepExtra = false) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
        const c = this.cell(i, j);
        for (const o of c.obs) if (inside(o.x, o.y)) o.dead = true;
        for (const p of c.picks) if (inside(p.x, p.y)) p.taken = true;
      }
    if (!keepExtra) this.extra = this.extra.filter((p) => !inside(p.x, p.y));
  }

  /** the next memory a healed glade gives: the first one not found yet, or else the first one not yet clear */
  private nextMemory(): { memory: number; clarify: boolean } {
    const assigned = new Set(this.villages.filter((v) => v.state === "waiting").map((v) => v.memory));
    const missing = MEMORIES.findIndex((mm, i) => STORY.includes(i) && mm.land <= this.land && !this.memories.includes(i) && !assigned.has(i));
    if (missing >= 0) return { memory: missing, clarify: false };
    const dim = this.memories.filter((i) => !this.clear.includes(i) && !assigned.has(i)).sort((a, b) => a - b)[0];
    return dim === undefined ? { memory: -1, clarify: false } : { memory: dim, clarify: true };
  }



  /** a point on the path from the fork to a village's ring, t from 0 to 1 */
  private trailAt(f: { x: number; y: number }, v: Village, t: number): [number, number] {
    const c1x = f.x;
    const c1y = f.y + (v.ay - f.y) * 0.55;
    const c2x = v.ax;
    const c2y = f.y + (v.ay - f.y) * 0.45;
    const u = 1 - t;
    return [
      u * u * u * f.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * v.ax,
      u * u * u * f.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * (v.ay - 6),
    ];
  }

  private saveVillage(v: Village) {
    v.state = "saved";
    v.t = 0;
    const glade = v.kind === "glade";
    if (!glade) this.hearts--;
    this.souls += v.size;
    this.stats.souls += v.size;
    this.bough(BOUGHS.village, v.ax, v.ay);
    if (this.mode === "mission" && this.chapter) this.chapter.saved = (this.chapter.saved ?? 0) + v.size;
    this.stats.villagesSaved++;
    if (this.mode === "endless") {
      const pts = ENDLESS.soulPts * v.size * this.mult;
      this.score += pts;
      this.float(v.ax, v.ay - 50, `+${fmtN(pts)}`, "#b8ffe0");
    }
    this.savedAll.push(v.kind);
    sfx.fanfare();
    const b = BIOMES[this.land];
    this.burst(v.ax, v.ay - 10, this.o.settings.calm ? 20 : 60, [...(b.flowers.length ? b.flowers : ["#ffe46a", "#ffffff"]), "#b8ffe0", "#ff8ab0"], 140);
    for (const p of this.prey)
      if (p.village === v.id && p.state !== "eaten") {
        p.state = "cheer";
        p.t = Math.random();
      }
    if (v.tree) this.trees.push({ ...v.tree, t: this.t });
    const other = v.pair !== undefined ? this.villages.find((w) => w.id === v.pair) : undefined;
    let giftText: string | undefined;
    let said = "";
    let clear = false;
    if (glade) {
      // the animals come back; one of them walks with Brigid (or, if one already does, the land arms her)
      const walking = true;

      const pool = GIFTS.filter((gf) => (walking ? ["heart", "bow", "traps", "rune"] : ["hound", "raven", "doe"]).includes(gf.id));
      let roll = this.villageRand() * pool.reduce((n, gf) => n + gf.weight, 0);
      const gf = pool.find((x) => (roll -= x.weight) < 0) ?? pool[0];
      giftText = this.applyGift(gf.id, gf.text);
      for (let k = 0; k < 3; k++)
        this.prey.push({
          id: this.nextId++, kind: (["deer", "hare", "hare"] as AnimalId[])[k], v: 0,
          x: v.ax + (k - 1) * 46 + (Math.random() - 0.5) * 12, y: v.ay - 30 + (k % 2) * 34, vx: 0, vy: 0,
          state: "cheer", t: Math.random(), dir: k === 0 ? -1 : 1, village: v.id,
        });
      if (v.memory >= 0) {
        if (v.clarify) {
          if (!this.clear.includes(v.memory)) this.clear.push(v.memory);
          clear = true;
        } else {
          this.memories.push(v.memory);
          this.stats.memoriesFound++;
        }
      }
      // its creatures lead the people of the other way into the woods
      if (other && other.state === "waiting") {
        other.state = "spared";
        other.t = 0;
        for (const p of this.prey)
          if (p.village === other.id && p.state !== "eaten") {
            p.state = "leave";
            p.door = { x: v.ax + (Math.random() - 0.5) * 60, y: v.ay - 10 };
          }
      }
      said = other ? `The glade breathes again, and its creatures lead the people of ${other.name} into the woods.` : "The glade breathes again.";
    } else {
      if (other && other.state === "waiting") {
        other.state = "left";
        other.t = 0;
      }
      said = v.kind === "village" ? `${v.names[0]} and ${v.names[1].split(" ")[0]} of ${v.name} are saved.` : `${v.names[0]} of ${v.name} is saved.`;
    }
    this.say(said, false);
    if (v.kind !== "hamlet" && this.mode !== "endless") {
      this.freeze = MISSION.moment[v.kind];
      this.holding = this.o.holdMoments !== false;
      this.keys.left = this.keys.right = false;
      this.o.onEvent({
        type: "moment", village: v.name, kind: v.kind, size: v.size, names: v.names, gift: giftText, giftId: glade ? this.giftGot : undefined,
        memory: v.memory, clear, hold: this.freeze, hearts: this.hearts, souls: this.souls, need: this.need,
      });
    }
    this.o.onEvent({
      type: "saved", village: v.name, kind: v.kind, size: v.size, names: v.names, memory: v.memory, clear,
      line: v.kind === "village" ? folkLine(this.villageRand) : undefined, gift: giftText,
    });
  }

  /** people nobody came for: their souls come off the count, and the rot makes one of them into a monster */
  private loseVillage(v: Village) {
    v.state = "lost";
    v.t = 0;
    if (this.mode !== "endless") this.souls = Math.max(0, this.souls - v.size);
    if (this.mode === "mission" && this.chapter) this.chapter.lostSouls = (this.chapter.lostSouls ?? 0) + v.size;
    this.stats.villagesLost++;
    for (const p of this.prey)
      if (p.village === v.id && p.state !== "eaten") {
        p.state = "eaten";
        this.burst(p.x, p.y - 10, 14, ["#7dff4f", "#2a5a1a", "#1a1420"], 70);
      }
    sfx.eat();
    if (this.mode === "endless") {
      // on the endless road a village passed by is only lost: no souls taken, no monster
      this.say(`${v.name} is lost.`);
      this.o.onEvent({ type: "lost", village: v.name, kind: v.kind, size: v.size });
      return;
    }
    const turned = this.monsters.filter((q) => q.turned && q.state !== "gone" && q.state !== "dying").length;
    if (this.mode === "mission" && turned < MISSION.turnedMax) this.spawnMonster(v.ax, v.ay - 20, true);
    this.say(`${v.name} is lost: −${v.size} ${v.size === 1 ? "soul" : "souls"}. The rot takes them, and one comes after you.`, true);
    this.o.onEvent({ type: "lost", village: v.name, kind: v.kind, size: v.size });
  }

  /** what the people of a hamlet give you; returns how it reads */
  private applyGift(id: GiftId, text: string): string {
    this.giftGot = id;
    switch (id) {
      case "bow":
        this.arrows = Math.min(9, this.arrows + 5);
        return `${text}: hold Space to aim, let go to shoot`;
      case "traps":
        this.traps = Math.min(3, this.traps + 2);
        return `${text}: drop them behind you with Z`;
      case "rune": {
        if (this.rune) return this.applyGift("bow", "a bow and five arrows");
        const pool: SpellId[] = this.land <= 2 && this.fordDone < this.land ? ["thorn", "light", "wind", "bridge"] : ["thorn", "light", "wind"];
        this.rune = pool[Math.floor(Math.random() * pool.length)];
        return `${text}: ${SPELLS[this.rune].name}. Press R to cast it`;
      }
      case "heart":
        if (this.hearts >= this.maxHearts) return this.applyGift("traps", "two root traps");
        this.hearts++;
        return text;
      default:
        if (!this.canTakeComp()) return this.applyGift("bow", "a bow and five arrows");
        this.used("friends"), this.comps.push({ kind: id, x: this.x, y: this.y - 20, state: "follow", t: 0, vx: 0 });
        this.stats.companions++;
        return text;
    }
  }

  /* ---------------- the mission's chapters: memories coming back ---------------- */

  /** a new land: its memories wait in order (from a given chapter, when she rises again) */
  private startLandChapters(land: number, from?: number) {
    this.queue = STORY.filter((i) => MEMORIES[i].land === land && (from === undefined || i >= from));
    this.savedLand = 0;
    this.need = this.queue.length;
    this.nextChapterM = this.metres + MISSION.chapter.first;
  }

  /** where the ribbon's path runs at a given depth: it weaves, gently at first */
  private ribbonX(r: { cx: number; y0: number }, y: number) {
    const d = y - r.y0;
    const amp = Math.min(1, Math.max(0, d / 700));
    return r.cx + (Math.sin(d * 0.0055) * 120 + Math.sin(d * 0.0155 + 1) * 34) * amp;
  }

  /** how grey the world is: in the story it is grey until a memory comes back, and stays as it came back until the next chapter */
  private greyTarget(greyBy: number[]) {
    if (this.noSpring) return 0.95;
    if (this.epi) return this.epi.ending === "together" || this.epi.ending === "alone" ? 0 : 0.85;
    if (this.finaleT) return 0;
    if (this.mode !== "mission" || this.o.showcase) return 0;
    if (this.night) return 0;
    const floor = this.greyFloor();
    if (this.chapter) return Math.max(floor, 0.9 * (1 - this.chapterFrac(this.chapter)));
    return Math.max(floor, this.finishAt ? greyBy[this.finishAt.thirds] : greyBy[0]);
  }

  /** how far through the chapter (0–1) */
  private chapterProgress() {
    const ch = this.chapter;
    if (!ch) return 0;
    const byRoad = Math.min(1, (this.metres - ch.startM) / (MISSION.chapter.seg * 3));
    // once the place is in sight, the way left is the way to it
    return ch.place ? Math.max(byRoad, Math.min(1, 1 - (ch.place.y - this.y) / 1400)) : byRoad;
  }

  private chapterStep(dt: number) {
    const C = MISSION.chapter;
    const m = this.metres;
    if (this.calmT > 0) this.calmT -= dt;
    this.shadeStep(dt);
    if (!this.chapter) {
      if (this.gates.some((g) => !g.passed) || !this.queue.length || m < this.nextChapterM || this.fork) return;
      if (this.fords.some((f) => f.y1 + 200 > this.y && f.y0 - 700 < this.y + VIEW_H)) {
        this.nextChapterM = m + 30;
        return;
      }
      const i = this.queue.shift()!;
      const rule = MEMORIES[i].rule;
      const ch: Chapter = { i, t: 0, startM: m, seg: 0, thirds: 0, segHit: false, segT: 0, nearT: 0, shadesPut: 0, results: [], hits: 0, goal: 0, todo: [], patches: [], beats: [] };
      // the last road ridden again: the Colossus comes again
      if (MEMORIES[i].last) this.bossDone = false;
      this.curCh = i;
      // the story opens on the ribbon: it leads her to the hall, and there the drum begins
      if (rule === "ribbon" || i === FIRST_CHAPTER) ch.ribbon = { x: this.x, y: this.y + 170, cx: this.x, y0: this.y, ph: 0, tail: [], cleared: this.y + (VIEW_H - this.PY) + 20, on: 0, offT: 0 };
      if (rule === "count") ch.kids = [0, 1, 2].map((k) => ({ alive: true, x: this.x, y: this.y - 20 * (k + 1), ph: k * 2 }));
      // To see the sea: her daughter rides behind her, a small light with a green ribbon
      else if (MEMORIES[i].carry) ch.kids = [{ alive: true, x: this.x, y: this.y - 24, ph: 0 }];
      if (rule === "dance") {
        ch.beat = 0;
        ch.beatT = 0;
        ch.rowY = this.y + (VIEW_H - this.PY) + 120;
      }
      this.chapter = ch;
      // a chapter begins grey and in mist, at once: no colour left over from before
      if (!this.night) {
        this.forgetVis = 0.9;
        this.mistVis = 0.95;
      }
      // a chapter begins like a new level: an empty road ahead, nobody behind, the last scene gone
      this.places = [];
      for (const q of this.monsters) if (q.state !== "dying") q.state = "gone";
      this.monsters = this.monsters.filter((q) => q.state !== "gone");
      this.spits = [];
      if (!this.night || !this.turns.length) this.clearArea((ox, oy) => Math.abs(ox - this.x) < 260 && oy > this.y - 60 && oy < this.y + (VIEW_H - this.PY) + 280, this.x - 280, this.x + 280, this.y - 80, this.y + VIEW_H + 300);
      if (!this.memories.includes(i)) this.memories.push(i);
      // the first seconds are quiet: time to look at what is at stake (in the first memory the dread comes at once)
      this.calmT = i === FIRST_CHAPTER ? 5 : this.night ? NIGHT.first : 3;
      for (const q of this.monsters) if (this.hunting(q)) q.blind = Math.max(q.blind, 3);
      // those passed by in the last chapter come after you now
      for (let k = 0; k < Math.min(MISSION.turnedMax, this.owed); k++) this.pending.push({ t: 3.5 + k * 1.2, n: 1 });
      if (this.owed) this.say(this.owed === 1 ? "The one you passed by has turned, and comes after you." : `The ${this.owed} you passed by have turned, and come after you.`, true);
      this.owed = 0;
      sfx.chime();
      this.wave = 0;
      // the world waits while the card says what this chapter asks
      if (this.o.holdMoments !== false && !this.night) {
        this.holding = true;
        this.keys.left = this.keys.right = false;
        this.aimT = -1;
      }
      if ((rule === "quiet" || MEMORIES[i].unarmed) && (this.arrows || this.traps || this.rune)) {
        // the graveyard: she lays down every weapon at its edge, and the land keeps them
        this.arrows = 0;
        this.traps = 0;
        this.rune = null;
        this.homing = 0;
        this.say(MEMORIES[i].calm ? "Nothing hunts her here. She lays down her bow, her traps and her runes; the land keeps them." : "At the edge of the graveyard she lays down her bow, her traps and her runes. Here there is only quiet. The land keeps them.", true);

      }
      // every chapter starts fair: at least three hearts; a chapter ridden again after a loss starts
      // always the same, as at the very start of the story
      if (this.retry) {
        this.retry = false;
        this.hearts = this.o.choice.mount.hearts;
        this.arrows = rule === "quiet" || MEMORIES[i].unarmed || !this.knows("bow") ? 0 : MISSION.arrows;
        this.traps = 0;
        this.rune = null;
        this.homing = 0;
        this.comps = [];
        this.owed = 0;
        this.pending = [];
      }
      this.hearts = Math.max(this.hearts, Math.min(3, this.maxHearts));
      this.setupChapter(ch);
      // the land speaks through her daughter: what the chapter asks, as a child would ask it
      if (this.night) this.nightBegin(ch);
      else if (MEMORIES[i].aine) {
        this.say(MEMORIES[i].aine!);
        sfx.aine();
      }
      this.teachNext();
      if (MEMORIES[i].mirror) this.showPrompt("mirror", "Inside out: ← goes right, → goes left", { sub: "↑ ducks and ↓ jumps. Her hands are turned the wrong way round", for: 8, below: true });
      if (MEMORIES[i].carry) this.showPrompt("carry", "Your daughter rides behind you", { sub: "three crashes, or one touch of the hunt, and she is taken", for: 7, below: true });

      if (rule === "name" && !this.night) this.showPrompt("name", "Ride through the stones of her name", { sub: "Á, I, N, E: the column on the right shows each sign. The look-alikes sound false", for: 8, below: true });
      this.o.onEvent({ type: "chapter", memory: i, hearts: this.hearts });
      return;
    }
    const ch = this.chapter;
    ch.t += dt;
    ch.segT += dt;
    if (ch.close) return this.nightCloseStep(ch, dt);
    if (this.night) this.nightStep(ch, dt);
    const rule = MEMORIES[ch.i].rule;
    this.stretchStep(ch, m);
    this.herdStep(ch, dt);
    this.penStep(ch, dt);
    this.lessonStep();
    this.chapterHints(ch);
    this.glyphStep(ch, dt);
    this.coreStep(ch, dt);
    this.wreathStep(ch, dt);
    this.nameStep(ch, dt);
    this.returnStep();
    this.peakStep(ch, dt);
    // the memory comes back as the task is done: a third at a time, as it goes
    const live = this.chapterFrac(ch) >= 0.999 ? 3 : Math.floor(this.chapterFrac(ch) * 3);
    while (ch.thirds < live) this.colourThird();
    if (ch.ribbon && rule !== "ribbon" && m - ch.startM > MISSION.chapter.lead) {
      ch.ribbon = undefined;
      this.clearPrompt("ribbon-off");
      this.clearPrompt("ribbon-start");
      this.showPrompt("drum", "The drum", { sub: "On the beat the trees step. Go between them", for: 5, below: true });
      sfx.beat();
    }
    // the ribbon flies ahead, weaving; staying close to it brings the memory back
    if (ch.ribbon) {
      const r = ch.ribbon;
      r.ph += dt;
      // the ribbon's way is a path through the meadow: nothing stands on it
      while (r.cleared < this.y + (VIEW_H - this.PY) + 360) {
        const y0 = r.cleared;
        for (let yy = y0; yy < y0 + 80; yy += 20) {
          const px = this.ribbonX(r, yy);
          this.clearArea((ox, oy) => Math.abs(ox - px) < 46 && Math.abs(oy - yy) < 14, px - 60, px + 60, yy - 20, yy + 20, true);
          // where the ribbon's way bends, a tree stands on the inside of the bend: whatever runs behind her cuts
          // the corner and runs into it. Following the ribbon is the whole defence of the first memory.
          const dd = this.ribbonX(r, yy + 40) + this.ribbonX(r, yy - 40) - 2 * px;
          const dPrev = this.ribbonX(r, yy - 20 + 1) - this.ribbonX(r, yy - 20 - 1);
          const dNow = this.ribbonX(r, yy + 1) - this.ribbonX(r, yy - 1);
          if (Math.sign(dPrev) !== Math.sign(dNow) && Math.abs(dd) > 2 && yy - (r.treeY ?? -1e9) > 200 && yy - r.y0 > 350) {
            r.treeY = yy;
            const tx = px + Math.sign(dd) * 44;
            const ty = yy + 30;
            const [w, h] = SIZE.tree;
            this.cell(Math.floor(tx / CELL), Math.floor(ty / CELL)).obs.push({ id: this.nextId++, kind: "tree", x: tx, y: ty, w, h, v: Math.floor(Math.random() * 3), still: true });
          }
        }
        r.cleared += 80;
      }
      r.y = this.y + 170;
      r.x = this.ribbonX(r, r.y) + Math.sin(r.ph * 3) * 6;
      r.tail.unshift({ x: r.x, y: r.y });
      if (r.tail.length > 26) r.tail.pop();
      const on = Math.abs(this.ribbonX(r, this.y) - this.x) < MISSION.chapter.width;
      r.on += ((on ? 1 : 0) - r.on) * Math.min(1, dt * 6);
      // the first words: what to do, said where she is. Off the way, a voice calls her back.
      if (!this.holding && !this.night && ch.t < 7 && ch.i === FIRST_CHAPTER) this.showPrompt("ribbon-start", "Follow the ribbon's trail", { sub: "Keep exactly to its path. Whatever hunts you runs into the trees at its bends.", for: 7 - ch.t, below: true });
      r.offT = on ? 0 : (r.offT ?? 0) + dt;
      if ((r.offT ?? 0) > 0.8 && ch.t > (this.night ? 7 : 2) && !ch.place) this.showPrompt("ribbon-off", "“Follow the ribbon!”", { sub: "a voice, from somewhere ahead", below: true });
      else if (on) this.clearPrompt("ribbon-off");
      if (on) {
        ch.nearT += dt;
        // spring follows her where she follows it
        if (Math.random() < dt * 22) this.bloomAt(this.x + (Math.random() - 0.5) * 34, this.y - 4);
        if (Math.random() < dt * 1.2) sfx.pick();
      }
    }
    // the hall's drum: on every beat the trees step to one side or the other
    if (rule === "dance") {
      // the hall: rows of living trees across the road, like the pillars of a roofless hall
      const bottom = this.y + (VIEW_H - this.PY) + 40;
      while (MISSION.chapter.rows && ch.rowY! < bottom + 260 && this.metres - ch.startM < MISSION.chapter.seg * 3 - 60) {
        const ry = Math.max(ch.rowY!, bottom);
        const off = (Math.random() - 0.5) * 30;
        for (let x = this.x - 320 + off; x <= this.x + 320; x += MISSION.chapter.row) {
          const [w, h] = SIZE.tree;
          const c = this.cell(Math.floor(x / CELL), Math.floor(ry / CELL));
          for (const o of c.obs) if (!o.dead && Math.abs(o.x - x) < 30 && Math.abs(o.y - ry) < 20) o.dead = true;
          c.obs.push({ id: this.nextId++, kind: "tree", x, y: ry, w, h, v: Math.floor(Math.random() * 3) });
        }
        ch.rowY = ry + 130 + Math.random() * 50;
      }
      if (!ch.ribbon) ch.beatT! += dt;
      if (ch.beatT! >= C.beat) {
        ch.beatT = 0;
        ch.beat!++;
        sfx.duck();
        this.pulses.push({ t: this.t });
        for (const c of this.near(this.x, this.y + 200, 3, 3))
          for (const o of c.obs) {
            if (o.kind !== "tree" || o.dead || o.still) continue;
            const ob = o as Dancer;
            if (ob.bx === undefined) ob.bx = o.x;
            // never onto her, though
            const nx = this.danceTo(ob, ch.beat!);
            if (Math.abs(o.y - this.y) < 26 && Math.abs(nx - this.x) < 18) continue;
            ob.fromX = o.x;
            ob.toX = nx;
            ob.moveT = this.t;
          }
      }
      // they step, not jump: a quick slide with a little overshoot
      for (const c of this.near(this.x, this.y + 200, 3, 3))
        for (const o of c.obs) {
          const ob = o as Dancer;
          if (ob.moveT === undefined || ob.toX === undefined || ob.fromX === undefined) continue;
          const k = Math.min(1, (this.t - ob.moveT) / 0.22);
          const e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 3) : 1;
          o.x = ob.fromX + (ob.toX - ob.fromX) * e;
        }
    }
    // the children: they follow in her tracks; a monster that reaches one takes it
    if (ch.kids) {
      ch.kids.forEach((k, n) => {
        if (!k.alive) return;
        k.ph += dt;
        const lag = 0.2 + n * 0.18;
        const tr = this.trail.find((p) => p.t >= this.t - lag) ?? { x: this.x };
        k.x += (tr.x - k.x) * Math.min(1, dt * 8);
        k.y = this.y - (MEMORIES[ch.i].carry ? 68 : 22) - n * 17;
        for (const q of this.monsters)
          if (this.hunting(q) && q.state !== "stunned" && Math.abs(q.x - k.x) < 16 && Math.abs(q.y - k.y) < 16) {
            if (this.t < (ch.safeT ?? 0)) q.y -= 60;
            else this.loseKid(n);
            q.state = "stunned";
            q.timer = 0.8;
            break;
          }
      });
    }
    // a stretch is over: the land changes (what counts is the chapter's one task)
    const seg = Math.floor((m - ch.startM) / C.seg);
    if (seg > ch.seg) {
      ch.seg = seg;
      ch.segHit = false;
      ch.segT = 0;
      if (seg < 3) {
        const st = CHAPTER_LANDS[ch.i].stretches[seg];
        if (!this.night) this.say(`The land changes: ${st.name}.`);
      } else ch.done = true;
    }
    // the night: the hour closes when its road is ridden and what it asks is done
    if (this.night && !MEMORIES[ch.i].last) {
      const need = this.needOf(ch);
      if (m - ch.startM >= NIGHT.road * 0.97 && (need === undefined || ch.goal >= need)) this.nightClose(ch);
      return;
    }
    // the chapter ends where its place stands: ride into it
    if (ch.place && this.y >= ch.place.y - 30) return this.endChapter();
    const unfinished = this.needOf(ch) !== undefined && ch.goal < (this.needOf(ch) ?? 0);
    if (ch.done && !ch.place && this.needOf(ch) === undefined) return this.endChapter();
    const need = this.needOf(ch);
    // near the end the place itself comes into sight, right ahead on the road, and the way to it is clear
    // the place comes into sight near the end of the road, or as soon as the task is all done (never while the road is parted)
    if (!ch.place && !this.fork && ((m - ch.startM > C.seg * 3 - 150 && !unfinished) || (need !== undefined && ch.goal >= need && ch.t > 1))) {
      const y0 = this.y + (VIEW_H - this.PY) + 40;
      const y = y0 + 900;
      const x = this.x;
      // the land narrows like a funnel towards the place, made of whatever this stretch is made of:
      // trees, standing stones, ruins, logs and thorns. They stand still, even in the hall.
      this.clearArea((ox, oy) => oy > y0 - 40 && oy < y + 520, x - 900, x + 900, y0 - 60, y + 540);
      const fl = CHAPTER_LANDS[ch.i].stretches[2];
      const pool: [Kind, number][] = this.night ? [["tree", 6], ["boulder", 1]] : (Object.entries(fl.w) as [Kind, number][]).filter(([kk, w]) => w > 0 && kk !== "pit" && kk !== "arch");
      if (!pool.some(([kk]) => kk === "tree")) pool.push(["tree", 0.8]);
      const tot = pool.reduce((a, [, w]) => a + w, 0);
      const pick = (): Kind => {
        let roll = Math.random() * tot;
        for (const [kk, w] of pool) if ((roll -= w) < 0) return kk;
        return "tree";
      };
      // mixed: never two of the same thing side by side
      let last: Kind | null = null;
      const pickMixed = (): Kind => {
        for (let k = 0; k < 4; k++) {
          const kk = pick();
          if (kk !== last || this.night) return (last = kk);
        }
        return (last = pick());
      };
      for (let yy = y0, row = 0; yy < y + 420; yy += 36, row++) {
        const k = Math.min(1, (yy - y0) / (y - y0));
        const half = yy < y - 60 ? 330 - 190 * k : 470; // past the mouth the wall steps back round the scene
        for (const side of [-1, 1]) {
          // from the edge of the way out to the edge of the cleared land, packed tight, staggered row by row
          let off = row % 2 ? 14 : 0;
          while (half + off < 900) {
            const kind = pickMixed();
            const [w, h] = SIZE[kind];
            const tx = x + side * (half + off + w / 2 + (Math.random() - 0.5) * 6);
            off += this.night ? 34 + Math.random() * 26 : w * 0.8 + 2;
            const c = this.cell(Math.floor(tx / CELL), Math.floor(yy / CELL));
            c.obs.push({ id: this.nextId++, kind, x: tx, y: yy + (Math.random() - 0.5) * 8, w, h, v: Math.floor(Math.random() * 3), still: true, wall: true });
          }
        }
      }
      // at a crossroads the funnel leads to where the road parts; the place itself waits at the end of the chosen way
      ch.place = { x, y, kind: MEMORIES[ch.i].place ?? "stone", i: ch.i, face: ch.face };
      if (this.night) {
        const gy = y0 + 470;
        this.stones.push({ x, y: gy, text: "she’s everywhere", hour: ch.i, stands: true });
        for (const s of [-1, 1]) this.cell(Math.floor((x + s * GATE.half) / CELL), Math.floor(gy / CELL)).obs.push({ id: this.nextId++, kind: "menhir", x: x + s * GATE.half, y: gy - 2, w: 44, h: 14, v: 0, still: true, gate: true });
      }
      this.wave = 0;
      this.calmT = 30;
      if (!this.night) for (const q of this.monsters) if (this.hunting(q)) q.blind = Math.max(q.blind, 30);
    }
  }

  private colourThird() {
    const ch = this.chapter!;
    if (ch.thirds >= 3) return;
    const name = MEMORIES[ch.i].pieces[ch.thirds];
    ch.thirds++;
    if (!this.night) this.burst(this.x, this.y - 30, this.o.settings.calm ? 12 : 30, ["#fff4c0", "#ffe46a", "#b8ffe0"], 90);
    if (!this.night) this.float(this.x, this.y - 50, name, "#fff4c0");
    sfx.pick();
    if (!this.night) this.o.onEvent({ type: "piece", memory: ch.i, n: ch.thirds, name });
  }

  private loseKid(n: number) {
    const ch = this.chapter;
    if (!ch?.kids || !ch.kids[n].alive) return;
    const k = ch.kids[n];
    k.alive = false;
    this.burst(k.x, k.y - 6, 16, ["#fff0c0", "#ffd890", "#5a4a3a"], 60);
    sfx.eat();
    if (MEMORIES[ch.i].carry) {
      this.failMark("they took her");
      this.say("They took her. Ride it again: she waits at the start.", true);
      return this.loseChapter("They took her on the way to the sea.");
    }
    this.failMark("a small light is lost");
    const left = ch.kids.filter((q) => q.alive).length;
    if (!left) {
      this.say("The last small light is gone.", true);
      return this.loseChapter();
    }
    this.say(left ? `One of the small lights is gone. ${left} left.` : "The last small light is gone.", true);
  }

  /** the memory is lost on the way (all the lights gone, or too many hits): the chapter ends grey, to be ridden again */
  private loseChapter(why?: string) {
    const ch = this.chapter!;
    this.noAim = 1;
    this.aimT = -1;
    ch.thirds = 0;
    ch.lost = true;
    ch.results = [why ?? (MEMORIES[ch.i].rule === "count" ? "The small lights are gone." : "Three crashes: the memory slipped away.")];
    ch.place = undefined;
    this.endChapter();
  }
  /** something that costs the picture: red at the edges, and the word for it */
  private failMark(why: string) {
    this.redT = this.t;
    sfx.hit();
    this.float(this.x, this.y - 70, why, "#ff6a6a");
  }
  /** which kind of land a stretch of a chapter is */
  /** where a tree of the hall steps on a beat: side to side, or, while they make a ring for her, out of her way */
  private danceTo(o: Dancer, beat: number) {
    const step = MISSION.chapter.step;
    if (this.peakK("ring") > 0) return o.bx! + (o.bx! < this.x ? -1 : 1) * step * 1.7;
    return o.bx! + ((beat + o.id) % 2 ? step : -step);
  }

  /* ---------------- the night (night.ts): one ride from dusk to morning, told by the land ---------------- */

  /** the story is ridden as one night: no cards, no books, no stops between the hours */
  private get night() {
    return this.mode === "mission" && !this.o.showcase;
  }
  /** the land of the night is also where the Wild Hunt rides, and what lies behind the menus */
  private get lit() {
    return true;
  }
  /** the Wild Hunt has hours of its own: always dark, always snow, and the light in the sky changes */
  private huntHours() {
    const last = this.turns[this.turns.length - 1];
    const want = HUNT_HOURS[Math.floor(this.metres / 1300) % HUNT_HOURS.length];
    if (last && last.i !== want && !this.fords.some((f) => f.y1 > this.y - 200)) this.turnTo(want, this.y + VIEW_H + 200);
  }
  /** where each hour's land begins */
  private turns: { y: number; i: number }[] = [];
  private nights = new Map<number, NightArt>();
  private shadows = new WeakMap<Spr, Map<number, Spr>>();
  private kings = new Map<KingForm, Spr[]>();
  private stoneArt = new Map<string, GateArt>();
  private words = new Map<string, Spr>();
  private stones: { x: number; y: number; text: string; hour: number; /** when he broke it; -1: he broke on it */ broken?: number; before?: boolean; stands?: boolean; passed?: boolean }[] = [];
  private burnt: { x: number; y: number; text: string; told?: boolean }[] = [];
  private ways: { x: number; y: number; id: WaysideId; alt: string; told?: boolean }[] = [];
  private slide: { s: Slide; t: number; x: number; y: number; k: number; sheet?: HTMLCanvasElement } | null = null;
  private seas: { y0: number; y1: number; x: number }[] = [];
  private veil: { t: number; act?: () => void; done?: boolean; green?: boolean } | null = null;
  private light: number[][] | null = null;
  /** until she leaps from the bridge she is a red-haired woman; after it, Brigid */
  private woman: Spr[] | null = null;

  private hourAt(y: number): Hour | undefined {
    const i = this.chapterAtY(y);
    return i < 0 ? undefined : HOURS[i];
  }
  private nightOf(i: number): NightArt | null {
    const h = HOURS[i];
    if (!h) return null;
    let a = this.nights.get(i);
    if (!a) {
      a = nightArt(this.S, h.look);
      this.nights.set(i, a);
      // the hour's pictures are painted one to a frame, before she comes to where they stand
      const n = a;
      this.toBake = [];
      for (const list of [n.tree, n.boulder, n.log, n.wall, n.pit]) for (let q = 0; q < list.length; q++) this.toBake.push(() => void list[q]);
      // their long shadows too, one to a frame
      const cast = (s: () => Spr, k = 1) => this.toBake.push(() => {
        let by = this.shadows.get(s());
        if (!by) this.shadows.set(s(), (by = new Map()));
        if (!by.has(i)) by.set(i, castShadow(this.S, s(), h.shadow[0] * k, h.shadow[1] * k, h.shadow[3]));
      });
      for (let q = 0; q < n.tree.length; q++) cast(() => n.tree[q]);
      for (let q = 0; q < n.boulder.length; q++) cast(() => n.boulder[q]);
      cast(() => n.menhir);
      cast(() => n.wall[0]);
      cast(() => n.stump);
      cast(() => n.tower);
      this.toBake.push(() => void n.menhir, () => void n.stone, () => void n.stump, () => void n.tower);
      if (this.nights.size > 2) this.nights.delete(this.nights.keys().next().value!);
    }
    return a;
  }
  private nightAtY(y: number) {
    const i = this.lit ? this.chapterAtY(y) : -1;
    return i < 0 ? null : this.nightOf(i);
  }
  /** which tree of the wood this one is; the same one as long as it stands */
  private wilt = new Map<number, NightArt>();
  private treeOf(l: Land, o: { id: number; v: number; scar?: boolean; x?: number; y: number }): Spr {
    const n = this.nightAtY(o.y);
    const k = o.x === undefined || !this.blights.length ? -1 : this.sickAt(o.x, o.y);
    if (n && k > -0.16) {
      const i = this.chapterAtY(o.y);
      const look = HOURS[i].look;
      let w = this.wilt.get(i);
      if (!w) {
        if (this.wilt.size > 1) this.wilt.clear();
        this.wilt.set(i, (w = nightArt(this.S, { ...look, trees: [...look.trees.map(([t], q) => [t, ["#85758a", "#776880", "#8d7a80"][q % 3]] as (typeof look.trees)[number]), ["bare", ""]] })));
      }
      // first its leaves go grey; further in it stands bare and black
      return k > 0.26 || (k > 0.08 && o.id % 2) ? rotted(w.tree[look.trees.length]) : w.tree[(o.id * 7 + o.v) % n.tree.length];
    }
    if (!n) return l.tree[o.v % l.tree.length];
    return n.tree[(o.id * 7 + o.v) % n.tree.length];
  }
  private looks(): Look {
    const l = this.o.choice.look;
    return this.night && this.isWoman ? { ...l, hair: "#c4602a", skin: "#f3d3b4", garment: "#e6dcc6", accent: "#4fae6c" } : l;
  }
  private get isWoman() {
    return (this.chapter?.i ?? this.curCh) < 11;
  }
  private heroNow() {
    if (!this.night || !this.isWoman) return this.hero;
    this.woman ??= heroFrames(this.S, this.o.choice.rider.id, this.o.choice.mount.id, this.looks());
    return this.woman;
  }
  private kingArt(f: KingForm) {
    let a = this.kings.get(f);
    if (!a) this.kings.set(f, (a = kingFrames(this.S, f).map((s) => rimmed(s, "#ffdfa6", 1.1, this.S))));
    return a;
  }
  /** once the cup is full he has no face any more, only the mouth */
  private kingNow(): { type: MonsterId; form: KingForm } | null {
    const ch = this.chapter;
    const h = ch && HOURS[ch.i];
    if (!h || !h.king || ch.close) return null;
    if (ch.i === 4 && ch.cupAt) return { type: "spitter", form: "maw" };
    return { type: h.king, form: h.form };
  }
  private nameOf(q: Monster) {
    return this.night ? (q.form === "wolf" ? "the wolf" : q.form === "hands" ? "the hands" : q.form === "shadow" ? "the shadow" : "the king") : MONSTERS[q.type].name;
  }
  private hear(text: string) {
    if (text) this.o.onEvent({ type: "live", text });
  }

  /** a new hour begins under her hooves */
  private nightBegin(ch: Chapter) {
    const h = HOURS[ch.i];
    if (!h) return;
    ch.beats = h.beats.map((b) => ({ ...b }));
    if (!this.turns.length) this.turns = [{ y: -1e9, i: ch.i }];
    else if (this.turns[this.turns.length - 1].i !== ch.i) this.turnTo(ch.i, this.y + (VIEW_H - this.PY) + 40);
    this.prompt = null;
    this.showPrompt("task", h.voice ? `“${h.voice}”` : h.name, { sub: h.task, for: 6.5, below: true });
    this.elkAtM = ch.i !== 1 && ch.i < 10 && Math.random() < 0.125 ? this.metres + 220 + Math.random() * 380 : Infinity;
    this.hear(`${h.time}. ${h.voice} ${h.task}`);
    if (h.voice) sfx.aine();
    if (ch.i === 4) {
      ch.sparks = [];
      ch.drawn = [];
    }
  }
  /** from y on the land is the next hour's: what was laid out there is laid out again */
  private turnTo(i: number, y: number) {
    this.turns = [...this.turns.slice(-2), { y, i }];
    for (const [key] of this.cells) if (Number(key.split(",")[1]) * CELL >= y - CELL) this.cells.delete(key);
    this.nightOf(i);
  }
  /** the open way: nothing in it that could stop her while she looks */
  private openWay(x: number, half: number, y0: number, y1: number) {
    for (let y = y0; y < y1; y += CELL) this.clearArea((ox, oy) => Math.abs(ox - x) < half && oy > y0 && oy < y1, x - half, x + half, y, Math.min(y1, y + CELL), true);
  }
  private nightStep(ch: Chapter, dt: number) {
    const h = HOURS[ch.i];
    if (!h) return;
    const road = (this.metres - ch.startM) / NIGHT.road;
    const ahead = this.y + (VIEW_H - this.PY) + 70;
    const mid = (y: number) => (ch.ribbon ? this.ribbonX(ch.ribbon, y) : this.x);
    while (ch.beats.length && road >= ch.beats[0].at && !ch.close) {
      const b = ch.beats.shift()!;
      if (b.what === "gate") {
        const y = ahead + 210;
        const x = mid(y);
        // a breath of open road before it, so there is time to read
        this.openWay(x, GATE.half + 110, y - 330, y + 90);
        this.stones.push({ x, y, text: b.text, hour: ch.i, before: b.broken });
        for (const s of [-1, 1])
          this.cell(Math.floor((x + s * GATE.half) / CELL), Math.floor(y / CELL)).obs.push({ id: this.nextId++, kind: "menhir", x: x + s * GATE.half, y: y - 2, w: 44, h: 14, v: 0, still: true, gate: true });
        this.calmBlooms(ch, y);
      } else if (b.what === "words") {
        const x = mid(ahead + 90) + (Math.random() - 0.5) * 80;
        this.openWay(x, 300, ahead + 10, ahead + 165);
        this.burnt.push({ x, y: ahead + 90, text: b.text });
      }
      else if (b.what === "wayside") {
        const y = ahead + 30;
        const side = Math.random() < 0.5 ? -1 : 1;
        const R = this.wayR();
        const x = mid(y) + side * Math.min(R * 1.25 + 105, Math.max(R * 1.25 + 14, this.W * 0.24));
        // nothing may stand before it: below it the land lies open as far as its light reaches
        this.clearArea((ox, oy) => Math.abs(ox - x) < R * 1.4 && oy > y - 26 && oy < y + 150, x - R * 1.5, x + R * 1.5, y - 40, y + 160, true);
        this.ways.push({ x, y, id: b.id, alt: b.alt });
      } else {
        this.slide = { s: b.slide, t: 0, x: mid(ahead) , y: ahead + 260, k: -1 };
        this.hear(b.alt);
      }
    }
    const lastG = this.stones.find((s) => s.stands && !s.broken);
    if (lastG && this.y > lastG.y + 30) {
      const q = this.monsters.find((m) => m.type === "colossus" && this.hunting(m));
      if (q) this.lastGate(q, lastG);
      else lastG.broken = -1;
    }
    // the gates: he bows and comes through, and later he does not fit any more
    for (const s of this.stones) {
      if (!s.passed && this.y > s.y) {
        s.passed = true;
        if (!s.before) sfx.chime();
      }
      if (s.before || s.broken) continue;
      const half = GATE.half + 34;
      for (const q of this.monsters) {
        if (!this.hunting(q) || q.state === "emerge" || q.y < s.y - 26 || q.y > s.y + 30 || Math.abs(q.x - s.x) > half) continue;
        if (s.stands) this.lastGate(q, s);
        else if (HOURS[s.hour]?.breaks) {
          s.broken = this.t;
          q.state = "stunned";
          q.timer = 2.6;
          q.vx = 0;
          q.y = s.y - 8;
          this.stats.crashed++;
          this.burst(s.x, s.y - 60, this.o.settings.calm ? 16 : 46, ["#968f98", "#6a6272", "#ffe2a0", "#ffd070"], 150);
          if (!this.o.settings.calm) this.shake = Math.max(this.shake, 0.35);
          sfx.crash();
          sfx.sour();
          this.say(`${cap(this.nameOf(q))} breaks the gate, and a piece of the song goes with it.`);
        }
        break;
      }
    }
    for (const w of this.ways)
      if (!w.told && w.y - this.y < 260) {
        w.told = true;
        this.hear(w.alt);
      }
    for (const w of this.burnt)
      if (!w.told && w.y - this.y < 200) {
        w.told = true;
        sfx.sour();
        this.hear(`Burnt into the black ground, in his voice: ${w.text}.`);
      }
    this.cupStep(ch);
    this.wolfStep(ch, dt);
  }
  /** no flower or light lies under a gate's lintel, where it could not be seen */
  private calmBlooms(ch: Chapter, y: number) {
    for (const b of ch.blooms ?? []) if (Math.abs(b.y - y + 60) < 90) b.y -= 160;
  }
  /** the last gate does not break. What she carries decides who stands there then */
  private lastGate(q: Monster, s: { x: number; y: number; broken?: number }) {
    if (q.type !== "colossus" || this.isRedeemed || this.redeem) return;
    this.leap = null;
    this.lunge = 0;
    q.y = s.y - 40;
    this.shake = this.o.settings.calm ? 0 : 0.6;
    this.burst(s.x, s.y - 80, this.o.settings.calm ? 16 : 50, ["#ffe9a8", "#ffffff", "#ffd070"], 170);
    sfx.crash();
    sfx.fanfare();
    if (this.returnHeld >= RETURN_RUNES.need) {
      this.returnDrawn = this.returnHeld;
      this.startRedeem(q);
      this.say("He breaks on the last gate, and the gate stands. Five signs shine in him: he remembers.", true);
    } else {
      this.say("He breaks on the last gate, and the gate stands. Where he falls, there is only a hill.", true);
      q.hp = 1;
      this.kill(q, "dawn");
    }
    s.broken = -1;
  }

  /* --- the cup: her own way draws it, light by light, and she does not see what it is until it is whole --- */
  private cupStep(ch: Chapter) {
    if (ch.i !== 4 || !ch.sparks || !ch.drawn) return;
    const need = this.needOf(ch) ?? 12;
    if (!ch.cupAt) {
      const last = ch.drawn[ch.drawn.length - 1];
      if (!last || this.y - last.y > 7) ch.drawn.push({ x: this.x, y: this.y - 2 });
      if (ch.drawn.length > 90) ch.drawn.shift();
    }
    for (const s of ch.sparks) {
      if (s.got || Math.hypot(s.x - this.x, s.y - this.y) > 34) continue;
      s.got = this.t;
      sfx.seed();
      this.burst(s.x, s.y - 6, this.o.settings.calm ? 4 : 12, ["#eefad8", "#bfe8a0", "#ffffff"], 60);
      this.goalUp("light", s.x, s.y);
      if (ch.goal >= need) this.cupFull(ch);
    }
    ch.sparks = ch.sparks.filter((s) => (s.got ? this.t - s.got < 0.6 : s.y > this.y - this.PY - 30));
    const road = (this.metres - ch.startM) / NIGHT.road;
    const open = ch.sparks.filter((s) => !s.got && s.y > this.y);
    // two of them to be seen at a time, and enough left for the road that is left
    if (ch.goal < need && open.length < 2 && ch.goal + open.length < need && (road > 0.02 + (ch.goal + open.length) * 0.052 || road > 0.75)) {
      const from = open.length ? Math.max(...open.map((s) => s.y)) : this.y + 150;
      const y = Math.max(from + 190, this.y + (VIEW_H - this.PY) + 30);
      const n = ch.goal + open.length;
      const x = this.freeX((open[open.length - 1]?.x ?? this.x) + (n % 2 ? 1 : -1) * (60 + Math.random() * 80), y);
      this.clearArea((ox, oy) => Math.hypot(ox - x, oy - y) < 34, x - 40, x + 40, y - 40, y + 40, true);
      ch.sparks.push({ x, y });
    }
  }
  private cupFull(ch: Chapter) {
    ch.cupAt = this.t;
    ch.sparks = [];
    sfx.sour();
    sfx.roar();
    const c = HOURS[4].close;
    this.slide = c.slide && { s: c.slide, t: 0, x: this.x, y: this.y + 300, k: -1 };
    this.hear(c.alt);
    this.calmT = Math.max(this.calmT, 4.5);
    this.openWay(this.x, 170, this.y + 30, this.y + 620);
    for (const q of this.monsters) if (this.hunting(q)) {
      this.burst(q.x, q.y - 30, 16, ["#120b18", "#5a2330", "#4a7a48"], 80);
      q.state = "gone";
    }
    this.monsters = this.monsters.filter((q) => q.state !== "gone");
  }
  /** how dark it is after the cup: the light goes out, and comes back only by half */
  private cupDark() {
    const at = this.chapter?.cupAt;
    if (!at) return 0;
    const t = this.t - at;
    return Math.max(0, Math.min(1, t / 1.6, 0.35 + Math.max(0, 7.5 - t) / 2.5));
  }

  /* --- the sheep: with three beside her he cannot tell her from them; close to, he takes one and is gone a while --- */
  private hidden() {
    const ch = this.chapter;
    if (!this.night || ch?.i !== 8) return false;
    const near = (ch.flock ?? []).filter((s) => s.state === "caught" || (s.state === "graze" && Math.hypot(s.x - this.x, s.y - this.y) < 80)).length;
    return near >= 3;
  }
  private wolfStep(ch: Chapter, dt: number) {
    if (ch.i !== 8) return;
    ch.sniff = Math.max(0, (ch.sniff ?? 0) - dt);
    const hid = this.hidden();
    if (hid && !ch.hidSaid) {
      ch.hidSaid = true;
      this.showPrompt("hid", "He has lost you", { sub: "among the sheep you smell like one of them", for: 3.4, below: true });
    }
    for (const q of this.monsters) {
      if (!this.hunting(q) || !hid) continue;
      if (this.y - q.y < 74 && ch.sniff <= 0) {
        const s = (ch.flock ?? []).filter((x) => x.state === "caught").sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0];
        if (!s) continue;
        s.state = "lost";
        s.y = q.y;
        ch.sniff = 9;
        q.state = "stunned";
        q.timer = 3.2;
        this.burst(s.x, s.y - 10, this.o.settings.calm ? 6 : 16, ["#ffffff", "#e8e4e0", "#a8202a"], 60);
        sfx.eat();
        this.float(s.x, s.y - 40, "he took a sheep", "#ffd8c8");
      } else if (this.y - q.y < 74) q.y = this.y - 74;
    }
  }

  /* --- the elk of light: hardly ever seen. Ridden into, it closes round her, and for a while nothing can stop her --- */
  private elk: { x: number; y: number; st: "stand" | "run" | "leave"; t: number; dir: number; vx: number; cleared: number } | null = null;
  /** where on the road it will next stand (metres); Infinity: not on this ride */
  private elkAtM = -1;
  private elkT = 0;
  private elkLen = 12;
  private elkFx = 0;
  /** the chance of it: once in some six minutes of the hunt, one May morning in four, one hour of the story in eight */
  private elkNext() {
    const r = Math.random();
    if (this.mode === "endless") return this.metres + 2600 + r * 3600;
    if (this.mode === "extreme") return r < 0.25 ? 260 + Math.random() * 500 : Infinity;
    return Infinity;
  }
  private elkStep(dt: number) {
    if (this.mode === "tutorial" || this.o.showcase || this.epi) return;
    if (this.elkAtM < 0) this.elkAtM = this.elkNext();
    if (this.elkT > 0) {
      this.elkT -= dt;
      this.grab = null;
      this.elkFx -= dt;
      if (this.elkFx <= 0) {
        this.elkFx = this.o.settings.calm ? 0.24 : 0.09;
        for (const k of [-1, 1]) this.bloomAt(this.x + k * (8 + Math.random() * 26), this.y - 6 - Math.random() * 14);
      }
      // whatever hunts her cannot bear to be near it
      for (const q of this.monsters) {
        if (!this.hunting(q) || q.state === "stunned" || Math.hypot(q.x - this.x, q.y - this.y) > 130) continue;
        this.burst(q.x, q.y - 30, this.o.settings.calm ? 8 : 26, ["#ffffff", "#c8ffe4", "#fff0a8"], 150);
        if (this.mode === "endless" && q.type !== "colossus") this.kill(q, "dawn");
        else {
          q.state = "stunned";
          q.timer = 2.4;
          q.y -= 40;
        }
      }
      if (this.elkT <= 0) {
        // it lets her down on open ground
        this.elkT = 0;
        this.inv = Math.max(this.inv, 1.6);
        this.openWay(this.x, 90, this.y - 30, this.y + 330);
        this.burst(this.x, this.y - 40, this.o.settings.calm ? 14 : 44, ["#ffffff", "#c8ffe4", "#fff0a8", "#ffd0de"], 130);
        sfx.chime();
        this.hear("The elk of light lets you go.");
      }
      return;
    }
    const e = this.elk;
    if (!e) {
      if (this.metres < this.elkAtM || (this.chapter && (this.chapter.close || this.vision)) || this.dead) return;
      this.elkAtM = this.elkNext();
      const dir = Math.random() < 0.5 ? -1 : 1;
      const y = this.y + (VIEW_H - this.PY) + 150;
      const x = this.x + dir * Math.min(150, this.W * 0.26);
      this.elk = { x, y, st: "stand", t: 0, dir, vx: 0, cleared: y - 170 };
      this.elkOpens(this.elk);
      sfx.aine();
      this.showPrompt("elk", "The elk of light", { sub: "ride into it", for: 6, below: true });
      this.hear(`The elk of light stands ahead, to the ${dir < 0 ? "left" : "right"}. Ride into it.`);
      return;
    }
    e.t += dt;
    const dy = e.y - this.y;
    if (e.st === "stand" && dy < 250) {
      e.st = "run";
      e.t = 0;
    }
    if (e.st === "run") {
      // it lets itself be caught up with, slowly, and sways from side to side as it goes
      e.y += this.speed * (e.t < 9 ? 0.46 : 1.5) * dt;
      const want = Math.sin(e.t * 1.15 + e.dir) * 62;
      e.vx += (want - e.vx) * Math.min(1, dt * 3);
      e.x += e.vx * dt;
      if (Math.abs(e.vx) > 12) e.dir = Math.sign(e.vx);
      this.elkOpens(e);
      if (Math.random() < dt * 14) this.bloomAt(e.x + (Math.random() - 0.5) * 40, e.y);
    }
    if (e.st !== "leave" && Math.abs(e.x - this.x) < 46 && Math.abs(dy) < 40) return this.elkTakes();
    if (e.st !== "leave" && (dy < -46 || dy > 620)) {
      e.st = "leave";
      e.t = 0;
      this.burst(e.x, e.y - 60, this.o.settings.calm ? 12 : 40, ["#ffffff", "#c8ffe4", "#fff0a8"], 110);
      this.hear("The elk of light is gone.");
    }
    if (e.st === "leave" && e.t > 0.9) this.elk = null;
  }
  /** the trees step aside for it */
  private elkOpens(e: { x: number; y: number; cleared: number }) {
    while (e.cleared < e.y + 190) {
      const y = e.cleared;
      this.clearArea((ox, oy) => Math.abs(ox - e.x) < 84 && Math.abs(oy - y) < 32, e.x - 90, e.x + 90, y - 32, y + 32, true);
      e.cleared += 30;
    }
  }
  private elkTakes() {
    this.elk = null;
    this.elkT = this.elkLen;
    this.grab = null;
    this.stun = 0;
    this.shake = this.o.settings.calm ? 0 : 0.35;
    if (!this.o.settings.calm) this.slowMo = 0.5;
    this.waves.push({ x: this.x, y: this.y, t: this.t, hit: new Set() });
    this.burst(this.x, this.y - 40, this.o.settings.calm ? 20 : 90, ["#ffffff", "#c8ffe4", "#fff0a8", "#ffd0de"], 240);
    sfx.fanfare();
    sfx.glitter();
    this.showPrompt("elk", "You are the elk of light", { sub: "trees, stones, the king himself: nothing can stop you", for: 4.5, below: true });
    this.say("The elk of light closes round you. For twelve seconds nothing can stop you.", true);
  }
  private drawElk() {
    const e = this.elk;
    if (!e) return;
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const x = this.sx(e.x), y = this.sy(e.y);
    const run = e.st !== "stand";
    const hop = run && !calm ? Math.abs(Math.sin(e.t * 5.2)) * 16 : 0;
    const a = e.st === "leave" ? Math.max(0, 1 - e.t / 0.9) : Math.min(1, e.st === "stand" ? 0.4 + e.t : 1);
    const lift = e.st === "leave" ? e.t * 90 : 0;
    this.glow(x, y - 80, 230, "120,255,205", 0.34 * a);
    this.glow(x, y, 110, "255,250,210", 0.3 * a);
    const s = elkFrame(this.S, calm ? 0 : wrap(Math.floor(this.t * 7), 8));
    g.save();
    for (const [k, q] of run && !calm ? [[2, 0.16], [1, 0.34], [0, 1]] : [[0, 1]]) {
      g.save();
      g.translate(x - e.vx * 0.12 * k, y - hop - lift - k * 12);
      // the drawing looks to the left
      g.scale(-e.dir, 1);
      if (run && !calm) g.rotate(Math.sin(e.t * 5.2) * 0.07);
      g.globalAlpha = a * q;
      g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
      if (!k) {
        // and once more as pure light
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = a * (calm ? 0.45 : 0.45 + 0.15 * Math.sin(this.t * 2.2));
        g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
      }
      g.restore();
    }
    g.restore();
  }
  /** its mantle round her while it carries her: it breathes, and flickers when its time is nearly out */
  private drawMantle(x: number, y: number) {
    if (this.elkT <= 0) return;
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const inn = Math.min(1, (this.elkLen - this.elkT) / 0.5);
    const out = this.elkT < 2.6 ? (calm ? 0.35 + this.elkT / 4 : 0.6 + 0.4 * Math.sin(this.t * 11)) : 1;
    const s = mantleFrame(this.S, calm ? 0 : wrap(Math.floor(this.t * 9), 6));
    const z = calm ? 1 : 1.35 - 0.35 * inn;
    this.glow(x, y - 40, 190, "150,255,214", 0.42 * inn * out);
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = inn * out;
    g.translate(x, y + 6);
    g.scale(z, z);
    g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
    g.restore();
  }

  /* --- the rot: a land of the king's that eats hers. What hunts her runs faster on it; jump on its heart and spring comes back --- */
  private blights: Blight[] = [];
  private blightAtM = -1;
  private blightN = 0;
  private sickAt(x: number, y: number) {
    let m = -1;
    for (const b of this.blights) m = Math.max(m, sick(b, x, y));
    return m;
  }
  /** how often (metres) and how wide, by the hour: at dusk one small heart, in the wolf's hour whole woods, none in the hall, none in the morning */
  private rotPlan(): [number, number] | null {
    if (this.mode === "endless") return [Math.max(230, 420 - this.metres * 0.04), Math.min(290, 170 + this.metres * 0.04)];
    if (this.mode !== "mission" || !this.chapter) return null;
    return ({ 0: [330, 120], 3: [300, 180], 4: [240, 225], 8: [210, 275], 10: [230, 250] } as Record<number, [number, number]>)[this.chapter.i] ?? null;
  }
  private blightStep(dt: number) {
    const calm = this.o.settings.calm;
    for (const b of this.blights) {
      if (b.broken) b.heal = Math.min(b.max * 1.9, b.heal + 330 * dt);
      // it spreads while you look on
      else if (b.R < b.max) b.R = Math.min(b.max, b.R + b.max * 0.09 * dt);
      if (b.broken) continue;
      const dx = this.x - b.x, dy = this.y - b.y;
      if (Math.abs(dy) < 40 && Math.abs(dx) < 46 && (this.air > 0 || this.elkT > 0 || this.bless > 0)) this.breakHeart(b);
      else if (this.air <= 0 && Math.abs(dx) < 24 && dy > -14 && dy < 8) {
        this.hurt("You rode into the heart of the rot");
        this.inv = Math.max(this.inv, 1);
      }
    }
    this.blights = this.blights.filter((b) => b.y + b.R * 1.6 > this.y - this.PY - 60);
    const plan = this.rotPlan();
    if (!plan || this.dead || this.vision || this.chapter?.close || this.elk) return;
    const [every, wide] = plan;
    if (this.blightAtM < 0) this.blightAtM = this.metres + every * 0.45;
    if (this.metres < this.blightAtM) return;
    const max = wide * (0.85 + Math.random() * 0.3) * Math.min(1, 0.55 + this.W / 2000);
    const y = this.y + (VIEW_H - this.PY) + max * 0.8 + 60;
    if (this.moveIn(y - max * 1.3, y + max * 1.3) || this.lone || this.bogs.some((q) => q.y1 > y - max - 60 && q.y0 < y + max + 60) || this.gates.some((q) => Math.abs(q.y - y) < max + 160) || this.ways.some((q) => Math.abs(q.y - y) < max + 90)) {
      this.blightAtM = this.metres + 25;
      return;
    }
    // a stone gate and its words stand on clean ground
    for (let i = Math.floor((this.x - 700) / CELL); i <= Math.floor((this.x + 700) / CELL); i++)
      for (let j = Math.floor((y - max - 170) / CELL); j <= Math.floor((y + max + 170) / CELL); j++)
        if (this.cell(i, j).obs.some((o) => o.gate && !o.dead)) {
          this.blightAtM = this.metres + 14;
          return;
        }
    this.blightAtM = this.metres + every * (0.8 + Math.random() * 0.5);
    // always to one side, so there is a way round it
    const side = this.blightN++ % 2 ? -1 : 1;
    const x = this.x + side * (max * 0.35 + Math.random() * max * 0.35);
    this.blights.push({ x, y, R: max * 0.62, max, seed: Math.random() * 90 + 1, heal: 0 });
    // the heart can always be reached: a lane down to it through any wood, and open ground beyond
    this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - y) * 0.8) < 70 || (Math.abs(ox - x) < 48 && oy > y - max - 70 && oy < y + 150), x - 80, x + 80, y - max - 80, y + 160, true);
    if (!this.o.seenKinds.includes("blight")) {
      this.o.seenKinds.push("blight");
      this.say("The rot ahead: the king's own land. Whatever hunts you runs faster on it. Lead it round, or jump on the heart of thorns in its middle and spring comes back.", true);
    } else this.hear(`The rot ahead, to the ${side < 0 ? "left" : "right"}.`);
    void calm;
  }
  private breakHeart(b: Blight) {
    b.broken = true;
    b.heal = 26;
    const calm = this.o.settings.calm;
    this.burst(b.x, b.y - 30, calm ? 14 : 60, ["#ffffff", "#ffd34a", "#ff9ec0", "#c8ffb0"], 200);
    this.burst(b.x, b.y - 30, calm ? 6 : 22, ["#3d2d4c", "#80698f", "#150d1c"], 150);
    if (!calm) this.shake = Math.max(this.shake, 0.22);
    sfx.crash();
    sfx.bloom();
    // whatever stands on it is held fast by what grows
    for (const q of this.monsters)
      if (this.hunting(q) && q.state !== "stunned" && sick({ ...b, heal: 0 }, q.x, q.y) > -0.1) {
        q.state = "stunned";
        q.timer = 2.8;
        this.burst(q.x, q.y - 16, calm ? 6 : 18, ["#8ac850", "#ff9ec0", "#ffd34a"], 60);
      }
    const pts = 60;
    if (this.mode === "endless") this.score += pts * this.mult;
    this.float(b.x, b.y - 70, this.mode === "endless" ? `spring comes back  +${pts * this.mult}` : "spring comes back", "#e6ffd0");
    this.hear("The heart breaks. Spring comes back.");
  }

  /* --- ice: nobody turns on it. She slides, and so does he, further --- */
  private iceAtM = -1;
  private onIce(x: number, y: number) {
    return this.bogs.length > 0 && this.inBog(x, y) && !this.inBog(x, y, true);
  }
  private iceStep(dt: number) {
    if (this.onIce(this.x, this.y) && this.air <= 0 && !this.dead) {
      // two white lines behind the hooves, and a spray when it goes sideways
      this.scratches.push({ x: this.x, y: this.y, t: this.t });
      if (!this.o.settings.calm && Math.abs(this.vx) > 50 && Math.random() < dt * 34) this.burst(this.x - Math.sign(this.vx) * 10, this.y, 2, ["#ffffff", "#dcecfa"], 46);
    }
    if (this.scratches.length) this.scratches = this.scratches.filter((s) => s.y > this.y - this.PY - 40).slice(-240);
    const every = this.mode === "endless" ? 430 : this.mode === "mission" && this.chapter?.i === 3 ? 240 : 0;
    if (!every || this.dead || this.vision || this.chapter?.close || this.elk) return;
    if (this.iceAtM < 0) this.iceAtM = this.metres + every * 0.25;
    if (this.metres < this.iceAtM) return;
    const y0 = this.y + (VIEW_H - this.PY) + 60;
    if (this.bogs.length || this.moveIn(y0 - 60, y0 + 560) || this.blights.some((b) => b.y + b.max * 1.4 > y0 && b.y - b.max * 1.4 < y0 + 480) || this.gates.some((q) => q.y > y0 - 60 && q.y < y0 + 480)) {
      this.iceAtM = this.metres + 20;
      return;
    }
    this.iceAtM = this.metres + every * (0.8 + Math.random() * 0.5);
    this.putBog();
  }
  private scratches: { x: number; y: number; t: number }[] = [];
  private drawScratches() {
    const g = this.ctx;
    g.lineCap = "round";
    g.strokeStyle = "rgba(255,255,255,0.75)";
    g.lineWidth = 1.5;
    for (const d of [-5, 5]) {
      g.beginPath();
      this.scratches.forEach((s, i) => {
        const p = this.scratches[i - 1];
        if (p && s.t - p.t < 0.12) g.lineTo(this.sx(s.x) + d, this.sy(s.y));
        else g.moveTo(this.sx(s.x) + d, this.sy(s.y));
      });
      g.stroke();
    }
  }

  /* --- the wild things: they lift their heads, look, and run --- */
  private wilds: { id: WildId; x: number; y: number; st: "calm" | "look" | "run"; t: number; dir: number; ph: number; vx: number; vy: number; wait: number }[] = [];
  private wildAtM = 60;
  private wildStep(dt: number) {
    if (this.mode === "tutorial" || this.epi || this.finaleT) return;
    if (this.metres > this.wildAtM && !this.vision) {
      this.wildAtM = this.metres + 70 + Math.random() * 90;
      const own = this.ownLand(this.y + 400);
      const snow = !!own?.look.snow;
      const pool: WildId[] = snow ? ["hare", "hare", "fox", "deer", "partridge", "partridge"] : ["hare", "hare", "deer", "deer", "fox", "squirrel", "squirrel", "hedgehog", "partridge", "partridge"];
      const id = pool[Math.floor(Math.random() * pool.length)];
      const [a, b] = WILD[id].n;
      const n = a + Math.floor(Math.random() * (b - a + 1));
      const y = this.y + (VIEW_H - this.PY) + 40;
      const x = this.freeX(this.x + (Math.random() - 0.5) * Math.min(620, this.W * 0.85), y);
      if (this.inBog(x, y) || this.inBog(x, y + 30)) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let k = 0; k < n; k++)
        this.wilds.push({ id: id === "deer" && k === n - 1 && n > 1 ? "fawn" : id, x: x + (k ? (k % 2 ? -1 : 1) * (18 + k * 8) : 0), y: y + (k % 3) * 15 + k * 4, st: "calm", t: Math.random() * 3, dir: Math.random() < 0.75 ? dir : -dir, ph: Math.random() * 6, vx: 0, vy: 0, wait: 0.16 + Math.random() * 0.3 + k * 0.06 });
    }
    for (const w of this.wilds) {
      w.t += dt;
      const T = WILD[w.id];
      const dx = w.x - this.x, dy = w.y - this.y;
      const d = Math.hypot(dx, dy);
      if (w.st === "calm" && d < T.sees + 70) {
        w.st = "look";
        w.t = 0;
        // it turns to look at what is coming
        if (T.v && Math.abs(dx) > 14) w.dir = -Math.sign(dx);
      } else if (w.st === "look" && T.v && (d < T.sees && w.t > w.wait)) {
        w.st = "run";
        w.t = 0;
        w.dir = Math.abs(dx) < 16 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
        const a = 0.35 + Math.random() * 0.5;
        w.vx = Math.cos(a) * T.v * w.dir;
        w.vy = Math.sin(a) * T.v * 0.75;
        if (!this.o.settings.calm) this.burst(w.x, w.y, 3, w.id === "partridge" ? ["#c8b494", "#8a6a4a"] : ["#b8a88a", "#8a7a5a"], 34);
        if (w.id === "partridge" && w.wait < 0.3) sfx.chirp();
      } else if (w.st === "run") {
        if (T.zig && Math.sin(w.t * 6 + w.ph) * T.zig > 0.86) w.vy *= 1 - dt * 3;
        const z = T.zig ? Math.sin(w.t * 5.2 + w.ph) * T.zig * 90 : 0;
        w.x += w.vx * Math.min(1, w.t * 5) * dt;
        w.y += (w.vy + z) * Math.min(1, w.t * 5) * dt;
      }
    }
    this.wilds = this.wilds.filter((w) => w.y > this.y - this.PY - 70 && Math.abs(w.x - this.camX) < this.W / 2 + 240 && w.y < this.y + 900);
  }
  private drawWild(w: (typeof this.wilds)[number]) {
    const x = this.sx(w.x), y = this.sy(w.y);
    if (x < -70 || x > this.W + 70 || y > VIEW_H + 60) return;
    const g = this.ctx;
    const T = WILD[w.id];
    const run = w.st === "run";
    const calm = this.o.settings.calm;
    const gait = run ? w.t * (w.id === "deer" || w.id === "fawn" ? 9 : 13) + w.ph : 0;
    const hop = run && !calm ? (w.id === "partridge" ? Math.min(46, w.t * 70) : Math.abs(Math.sin((gait / 4) * Math.PI)) * T.bound) : 0;
    // now and then a grazing head comes up by itself
    const f = run ? 2 + wrap(Math.floor(gait), 4) : w.st === "look" ? 1 : Math.sin(w.t * 0.9 + w.ph) > 0.82 ? 1 : 0;
    const s = wildFrame(this.S, w.id, w.id === "hedgehog" ? Math.min(1, f) : f, !!this.ownLand(w.y)?.look.snow);
    const wide = w.id === "deer" ? 17 : w.id === "fawn" || w.id === "fox" ? 13 : 8;
    g.fillStyle = `rgba(14,10,26,${hop > 20 ? 0.16 : 0.28})`;
    g.beginPath();
    g.ellipse(x, y + 1, wide, wide * 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(x, y - hop);
    g.scale(w.dir * 1.12, 1.12);
    g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
    g.restore();
  }

  /* --- the great wheel across the road, three times in the story: what is remembered plays in it, and she rides through --- */
  private vision: { id: number; x: number; y: number; r: number; t: number; past?: number } | null = null;
  private inkRider = new Map<Spr, HTMLCanvasElement>();
  private visionK() {
    const v = this.vision;
    if (!v) return 0;
    return v.past !== undefined ? Math.max(0, 1 - (v.t - v.past) / 1.6) : Math.min(1, Math.max(0, (this.sy(v.y) - v.r * 1.25 < VIEW_H ? 1 : 0)) * Math.min(1, v.t / 1.4));
  }
  private startVision(id: number) {
    const r = Math.min(GREAT, Math.max(96, (this.W * 0.5 - 16) / 1.2));
    const y = this.y + (VIEW_H - this.PY) + r * 0.75;
    this.vision = { id, x: this.x, y, r, t: 0 };
    return this.vision;
  }
  private visionStep(dt: number) {
    const v = this.vision;
    if (!v) return;
    v.t += dt;
    if (v.past === undefined && this.y > v.y - 4) {
      v.past = v.t;
      this.flash = 0;
      const [a, b] = VISIONS[v.id].light;
      this.burst(this.x, this.y - 30, this.o.settings.calm ? 20 : 90, [a, b, "#ffffff"], 230);
      if (!this.o.settings.calm) this.shake = Math.max(this.shake, 0.25);
      sfx.chime();
      sfx.bloom();
    }
    if (v.past !== undefined && v.t - v.past > 7) this.vision = null;
  }
  private drawVisionDark() {
    const k = this.visionK();
    if (k <= 0) return;
    this.ctx.fillStyle = `rgba(7,6,18,${(0.72 * k).toFixed(3)})`;
    this.ctx.fillRect(0, 0, this.W, VIEW_H);
  }
  private drawVision() {
    const v = this.vision;
    if (!v) return;
    const g = this.ctx;
    const X = this.sx(v.x), Y = this.sy(v.y);
    if (Y < -20 || Y - v.r * 1.3 > VIEW_H) return;
    const V = VISIONS[v.id];
    const calm = this.o.settings.calm;
    const snow = !!this.ownLand(v.y - 10)?.look.snow;
    if (v.past === undefined) this.drawVisionDark();
    const lit = v.past === undefined ? 1 : Math.max(0, 1 - (v.t - v.past) / 2.4);
    const rgb = V.light[1].match(/[0-9a-f]{2}/g)!.map((h) => parseInt(h, 16)).join(",");
    this.glow(X, Y - v.r * 0.45, v.r * 2.3, rgb, 0.62 * lit);
    // its light on the ground before it
    g.save();
    g.translate(X, Y + 6);
    g.scale(1, 0.34);
    this.glow(0, 0, v.r * 1.7, rgb, 0.6 * lit);
    g.restore();
    g.save();
    g.translate(X, Y);
    glass(g, v.r, V.light, 0.12 + 0.88 * lit, this.t, calm, () => {
      const kk = calm ? 24 : Math.floor(v.t * NIGHT.fps);
      g.save();
      const s = v.r / GREAT;
      g.scale(s, s);
      V.play(g, kk, V.ink);
      g.restore();
      // she is behind the glass, coming: her own shadow falls into the picture
      if (v.past === undefined && !this.dead) {
        const f = this.heroNow()[this.air > 0 ? 8 : wrap(Math.floor(this.t * 12 * (Math.max(30, this.speed) / 130)), 8)];
        let c = this.inkRider.get(f);
        if (!c) {
          c = document.createElement("canvas");
          c.width = f.c.width;
          c.height = f.c.height;
          const q = c.getContext("2d")!;
          q.drawImage(f.c, 0, 0);
          q.globalCompositeOperation = "source-in";
          q.fillStyle = V.ink;
          q.fillRect(0, 0, c.width, c.height);
          this.inkRider.set(f, c);
        }
        const hx = this.sx(this.x) - X, hy = this.PY + 6 - Y;
        this.glow(hx, hy - 50, 90, "255,255,255", 0.6);
        g.drawImage(c, hx - f.ax * 1.15, hy - f.ay * 1.15, f.w * 1.15, f.h * 1.15);
      }
    });
    g.restore();
    this.put(wheelArt(this.S, Math.round(v.r), snow), X, Y);
  }
  /** what is said, in the song's own letters, over it all */
  private drawVisionLine() {
    const v = this.vision;
    const k = this.visionK();
    if (!v || k <= 0) return;
    const g = this.ctx;
    const text = VISIONS[v.id].line;
    const size = this.W < 420 ? 21 : 31;
    g.save();
    g.font = `${size}px "LS Uncial", Georgia, serif`;
    g.textAlign = "left";
    g.textBaseline = "middle";
    const rows: string[] = [""];
    for (const w of text.split(" ")) {
      const next = rows[rows.length - 1] ? `${rows[rows.length - 1]} ${w}` : w;
      if (g.measureText(next).width > this.W - 36 && rows[rows.length - 1]) rows.push(w);
      else rows[rows.length - 1] = next;
    }
    const shown = this.o.settings.calm ? 999 : Math.max(0, (v.t - 1.1) * 17);
    let n = 0;
    rows.forEach((row, i) => {
      let x = this.W / 2 - g.measureText(row).width / 2;
      const y = 48 + i * size * 1.25;
      for (const ch of row) {
        const a = Math.max(0, Math.min(1, (shown - n) / 4)) * k;
        n++;
        if (a > 0) {
          g.globalAlpha = a;
          g.lineWidth = 6;
          g.lineJoin = "round";
          g.strokeStyle = "rgba(8,6,16,0.86)";
          g.strokeText(ch, x, y);
          g.fillStyle = "#fff3cf";
          g.fillText(ch, x, y);
        }
        x += g.measureText(ch).width;
      }
    });
    g.restore();
  }
  /** a memory by the road: small dark figures in a small wheel full of light */
  private wayR() {
    return Math.min(SMALL, this.W * 0.23);
  }
  private drawWay(w: { x: number; y: number; id: WaysideId }) {
    const Y = this.sy(w.y), X = this.sx(w.x);
    const r = this.wayR();
    if (Y < -20 || Y - r * 1.4 > VIEW_H || X < -r * 1.5 || X > this.W + r * 1.5) return;
    const g = this.ctx;
    const hi = this.chapterAtY(w.y);
    const light = SMALL_LIGHT[hi] ?? SMALL_LIGHT[0];
    const calm = this.o.settings.calm;
    const rgb = light[1].match(/[0-9a-f]{2}/g)!.map((h) => parseInt(h, 16)).join(",");
    this.glow(X, Y - r * 0.4, r * 2.2, rgb, 0.5);
    g.save();
    g.translate(X, Y);
    glass(g, r, light, 1, this.t + w.x, calm, () => {
      const z = (r / 58) * 0.98;
      g.scale(z, z);
      drawWayside(g, w.id, calm ? 1 : this.t, true);
      g.scale(1 / z, 1 / z);
    });
    g.restore();
    this.put(wheelArt(this.S, Math.round(r), !!this.ownLand(w.y)?.look.snow), X, Y);
  }

  /* --- how an hour ends: she rides through it, and the next one is already there --- */
  private nightClose(ch: Chapter) {
    const h = HOURS[ch.i];
    const c = VISIONS[ch.i] ? { ...h.close, slide: null } : h.close;
    const len = VISIONS[ch.i] ? 24 : ch.i === 4 ? 3.5 : (c.slide?.len ?? 6) + (c.leap ? 0.6 : 0.3);
    ch.close = { t: 0, len };
    ch.todo = [];
    this.elk = null;
    this.calmT = (VISIONS[ch.i] ? 12 : len) + 3;
    const px = this.targetSpeed() * len;
    this.openWay(this.x, 330, this.y + 60, this.y + px + 200);
    for (const q of this.monsters) if (q.state !== "dying") {
      q.state = "stunned";
      q.timer = 99;
      q.blind = 0;
    }
    if (ch.i !== 4 && c.slide) this.slide = { s: c.slide, t: 0, x: this.x, y: this.y + (c.leap ? 470 : 420), k: -1 };
    if (VISIONS[ch.i]) {
      // the great wheel stands where this hour's land ends, and the next one begins behind it
      this.slide = null;
      const v = this.startVision(ch.i);
      const next = STORY[STORY.indexOf(ch.i) + 1];
      if (next !== undefined) this.turnTo(next, v.y);
      this.openWay(this.x, v.r + 60, this.y + 30, v.y + 260);
      this.blights = this.blights.filter((b) => b.y + b.R < this.y + 260);
      this.bogs = this.bogs.filter((b) => b.y1 < this.y + 260);
      this.blightAtM = this.iceAtM = -1;
      if (c.sea) this.seas.push({ y0: v.y + 120, y1: v.y + 1150, x: this.x - 130 });
      sfx.fanfare();
      sfx.aine();
      this.hear(`${VISIONS[ch.i].alt} “${VISIONS[ch.i].line}”`);
      return;
    }
    if (ch.i !== 4) this.hear(c.alt);
    if (c.sea) this.seas.push({ y0: this.y + 160, y1: this.y + px + 700, x: this.x - 130 });
    sfx.fanfare();
    const next = STORY[STORY.indexOf(ch.i) + 1];
    // the next hour's land comes up from below while the shadows are still moving (not across the leap: that is another life)
    if (next !== undefined && !c.leap) this.turnTo(next, this.y + Math.max(px, VIEW_H) + 160);
  }
  private nightCloseStep(ch: Chapter, dt: number) {
    const k = ch.close!;
    k.t += dt;
    if (HOURS[ch.i].close.leap) {
      // the edge: she leaps, and it is dark for as long as it takes to be born again
      if (k.t > k.len - 1.5 && !k.turned) {
        k.turned = true;
        if (this.air <= 0) this.airDur = this.air = 1.4;
        sfx.aine();
        this.veil = {
          t: 0, green: true,
          act: () => {
            this.slide = null;
            this.cells.clear();
            this.ways = [];
            this.stones = [];
            this.turns = [{ y: -1e9, i: 11 }];
            this.fallen = null;
            this.chapter && this.endChapter();
            this.burst(this.x, this.y - 30, this.o.settings.calm ? 12 : 40, ["#8ae05a", "#ffffff", "#ffd0de", "#b8ffe0"], 120);
          },
        };
      }
      return;
    }
    if (this.vision && this.vision.past === undefined && k.t < k.len) return;
    if (this.vision && k.t < k.len && this.vision.t - this.vision.past! < 1.2) return;
    if (k.t >= k.len || this.vision || VISIONS[ch.i]) this.endChapter();
  }
  /** an hour is over, or lost: nothing stops, the next begins (or this one again) */
  private nightTurn(ch: Chapter, won: boolean) {
    this.freeze = 0;
    this.finishAt = null;
    this.nextChapterM = this.metres;
    this.prompt = null;
    this.monsters = this.monsters.filter((q) => q.state === "dying");
    if (!won) {
      this.slide = null;
      this.inv = 2.5;
      this.veil = { t: 0.35 };
      this.openWay(this.x, 130, this.y - 40, this.y + 340);
      return;
    }
    if (!this.queue.length && this.land < BIOMES.length - 1) {
      this.gates.push({ y: this.y - 1, land: this.land + 1, gold: false, passed: true, hidden: true });
      this.souls = 0;
      this.need = NEED[this.land + 1];
      this.landM = this.metres;
      this.startLandChapters(this.land + 1);
    }
  }
  private nightClock(dt: number) {
    if (this.veil) {
      const v = this.veil;
      v.t += dt;
      if (v.t > 0.9 && v.act && !v.done) {
        v.done = true;
        v.act();
      }
      if (v.t > 3) this.veil = null;
    }
    if (this.slide) {
      this.slide.t += dt;
      if (this.slide.t > this.slide.s.len) this.slide = null;
    }
    const back = this.y - this.PY - 260;
    this.stones = this.stones.filter((s) => s.y > back);
    this.ways = this.ways.filter((s) => s.y > back);
    this.burnt = this.burnt.filter((s) => s.y > back);
    this.seas = this.seas.filter((s) => s.y1 > back);
  }

  /* --- drawing --- */

  /** the long shadow of whatever stands here, laid on the ground before anything stands on it */
  private drawShadow(s: Spr, x: number, y: number, h: Hour, hi: number, a = 1, k = 1) {
    let by = this.shadows.get(s);
    if (!by) this.shadows.set(s, (by = new Map()));
    let sh = by.get(hi);
    if (!sh) by.set(hi, (sh = castShadow(this.S, s, h.shadow[0] * k, h.shadow[1] * k, h.shadow[3])));
    this.put(sh, x, y, h.shadow[2] * a);
  }
  private drawNightGround(top: number, bottom: number, ci0: number, ci1: number) {
    const g = this.ctx;
    // the next hour's ground comes up softly, not at a line
    for (const s of this.seas) this.drawSea(s);
    this.drawWays(top, bottom);
    for (const b of this.blights) {
      const y = this.sy(b.y);
      if (y < -b.R * 1.6 || y - b.R * 1.6 > VIEW_H) continue;
      drawBlight(g, this.S, b, this.sx(b.x), y, !!this.ownLand(b.y)?.look.snow, this.o.settings.calm ? 1 : this.t, this.monsters.some((q) => this.hunting(q) && sick(b, q.x, q.y) > 0));
    }
    for (const w of this.burnt) {
      let b = this.words.get(w.text);
      if (!b) this.words.set(w.text, (b = burntWords(this.S, w.text)));
      this.put(b, this.sx(w.x), this.sy(w.y));
    }
    const ch = this.chapter;
    if (ch?.drawn && ch.drawn.length > 1 && !ch.cupAt) {
      // the line her own ride draws
      g.lineCap = g.lineJoin = "round";
      for (const [w, c] of [[11, "rgba(160,220,150,0.22)"], [2.8, "#cfeeb0"]] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        ch.drawn.forEach((p, i) => (i ? g.lineTo(this.sx(p.x), this.sy(p.y)) : g.moveTo(this.sx(p.x), this.sy(p.y))));
        g.lineTo(this.sx(this.x), this.PY);
        g.stroke();
      }
    }
    this.drawSlides();
    for (let i = ci0; i <= ci1; i++)
      for (let j = Math.floor(top / CELL); j <= Math.floor(bottom / CELL); j++)
        for (const o of this.cell(i, j).obs) {
          if (o.dead || (o.kind !== "tree" && o.kind !== "boulder" && o.kind !== "menhir" && o.kind !== "stone" && o.kind !== "tower")) continue;
          const hi = this.chapterAtY(o.y);
          const h = HOURS[hi];
          const n = h && this.nightOf(hi);
          if (!n) continue;
          const spr = o.gate ? this.gateOf("", h).post[0] : o.kind === "tower" ? n.tower : o.kind === "tree" ? n.tree[(o.id * 7 + o.v) % n.tree.length] : o.kind === "menhir" ? n.menhir : o.kind === "boulder" ? n.boulder[o.v % 2] : o.v >= 9 ? n.wall[0] : o.v === 8 ? n.stump : n.stone;
          this.drawShadow(spr, this.sx(o.x), this.sy(o.y) + o.h / 2, h, hi, 1, o.kind === "stone" ? 0.7 : o.big ? 1.42 : 1);
        }
    const hi = this.chapterAtY(this.y);
    const h = HOURS[hi];
    if (!h) return;
    // his shadow reaches her before he does
    for (const q of this.monsters) {
      if (q.state === "gone" || q.state === "under" || q.state === "dying" || !q.form || q.form === "shadow" || q.form === "hands") continue;
      this.drawShadow(this.kingArt(q.form)[0], this.sx(q.x), this.sy(q.y), h, hi, 1.1, 1.25);
    }
    if (!this.dead) this.drawShadow(this.heroNow()[0], this.sx(this.x), this.PY + 2, h, hi, this.air > 0 ? 0.5 : 0.8, 0.8);
  }
  /** the trodden ways through the woods */
  private drawWays(top: number, bottom: number) {
    const g = this.ctx;
    const x0 = this.camX - this.W / 2 - 80;
    g.lineCap = g.lineJoin = "round";
    for (const w of this.woods.near(x0, x0 + this.W + 160, top, bottom)) {
      const own = this.ownLand(w.y);
      if (!own || own.columns) continue;
      const snow = own.look.snow;
      for (const p of w.ways) {
        // as far as the wood itself reaches over the way, and a little out into the open at both ends
        let y0 = w.y, y1 = w.y;
        while (y0 > w.y - w.ry * 1.4 && Woods.depth(w, Woods.wayX(p, y0), y0) > -0.1) y0 -= 20;
        while (y1 < w.y + w.ry * 1.4 && Woods.depth(w, Woods.wayX(p, y1), y1) > -0.1) y1 += 20;
        if (y1 < top || y0 > bottom) continue;
        const from = y0 + Math.max(0, Math.floor((top - 60 - y0) / 16)) * 16;
        const to = Math.min(y1, bottom + 60);
        const line = (dx: number, width: number, c: string) => {
          g.strokeStyle = c;
          g.lineWidth = width;
          g.beginPath();
          // always the same points of the land, or the ends would tremble as she rides
          for (let y = from; y <= to; y += 16) g.lineTo(this.sx(Woods.wayX(p, y) + dx + Math.sin(y / 23) * 2), this.sy(y));
          g.stroke();
        };
        const [far, near, mark] = snow ? ["rgba(70,84,130,0.16)", "rgba(66,80,128,0.24)", "rgba(40,50,96,0.4)"] : ["rgba(58,40,30,0.16)", "rgba(196,164,112,0.3)", "rgba(52,34,26,0.34)"];
        line(0, 52, far);
        line(0, 34, near);
        // hooves went here before
        g.fillStyle = mark;
        g.beginPath();
        for (let y = Math.ceil(from / 27) * 27; y <= to; y += 27)
          for (const d of [-7, 8]) {
            const x = this.sx(Woods.wayX(p, y) + d + Math.sin(y / 23) * 2), Y = this.sy(y + d);
            g.moveTo(x + 2.2, Y);
            g.ellipse(x, Y, 2.2, 1.7, 0, 0, Math.PI * 2);
          }
        g.fill();
      }
    }
  }
  private drawSea(s: { y0: number; y1: number; x: number }) {
    const g = this.ctx;
    const Y0 = this.sy(s.y0), Y1 = this.sy(s.y1);
    if (Y1 < -20 || Y0 > VIEW_H + 20) return;
    const t = this.o.settings.calm ? 0 : this.t;
    const edge = (y: number, d: number) => {
      const wy = y - Y0 + s.y0;
      const k = Math.min(1, Math.max(0, (y - Y0) / 260), Math.max(0, (Y1 - y) / 300));
      return this.sx(s.x) - (1 - k) * (1 - k) * (this.W * 0.75) + Math.sin(wy * 0.011) * 26 + Math.sin(wy * 0.031 + 1) * 9 + Math.sin(t * 1.1 + wy * 0.01) * 5 - d;
    };
    const lay = (d: number, c: string) => {
      g.beginPath();
      g.moveTo(-10, Math.max(-20, Y0));
      for (let y = Math.max(-20, Y0); y <= Math.min(VIEW_H + 20, Y1); y += 10) g.lineTo(edge(y, d), y);
      g.lineTo(-10, Math.min(VIEW_H + 20, Y1));
      g.closePath();
      g.fillStyle = c;
      g.fill();
    };
    lay(-16, "#b5a98c");
    lay(0, "#4f7386");
    lay(34, "#456a80");
    lay(90, "#3b5d76");
    g.strokeStyle = "rgba(238,246,248,0.85)";
    g.lineWidth = 2.6;
    g.beginPath();
    for (let y = Math.max(-20, Y0); y <= Math.min(VIEW_H + 20, Y1); y += 10) g.lineTo(edge(y, 2), y);
    g.stroke();
  }
  /** the magic lantern: a pool of light on the land, and figures in it that move by jerks, a few pictures a second */
  private drawSlides() {
    const L = this.slide;
    if (!L) return;
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const s = L.s;
    const kk = calm ? 1 : Math.floor(L.t * NIGHT.fps);
    const tq = calm ? s.len / 2 : kk / NIGHT.fps;
    const e = Math.max(0, Math.min(1, tq / 0.7, (s.len - tq) / 0.8, (s.len - L.t) / 0.4));
    if (e <= 0) return;
    const figs: { id: Slide["id"]; x: number; y: number; s: number; f: number; k: number }[] = [];
    const jit = (n: number) => {
      const v = Math.sin((kk + n) * 127.1) * 43758.5;
      return calm ? 0 : (v - Math.floor(v) - 0.5) * 4;
    };
    if (s.how === "cross") {
      const p = tq / s.len;
      const x = -140 + p * (this.W + 420);
      figs.push({ id: s.id, x: calm ? this.W * 0.66 : x, y: VIEW_H - 34, s: s.s, f: 1, k: kk });
      if (s.with) figs.push({ id: s.with.id, x: (calm ? this.W * 0.3 : x - 330 + p * 60), y: VIEW_H - 24, s: s.with.s, f: 1, k: kk + 2 });
    } else if (s.how === "still") {
      const y = this.sy(L.y) + 80;
      figs.push({ id: s.id, x: this.sx(L.x) + (s.id === "cup" || s.id === "leap" ? 0 : 60), y: calm ? VIEW_H - 40 : y, s: s.s, f: 1, k: kk });
    } else {
      // the ring: pairs turning round her, small behind her and great in front
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2 + (calm ? 0.5 : tq * 0.62);
        const d = 1 + Math.sin(a) * 0.42;
        figs.push({ id: s.id, x: this.sx(this.x) + Math.cos(a) * Math.min(330, this.W * 0.36), y: this.PY + 150 + Math.sin(a) * 210, s: s.s * d, f: q % 2 ? 1 : -1, k: kk + q * 3 });
      }
      figs.sort((a, b) => a.y - b.y);
    }
    for (const f of figs) {
      g.save();
      g.translate(f.x, f.y - f.s * 66);
      g.scale(1, 0.72);
      const r = f.s * 128;
      g.globalAlpha = 0.72 * e;
      g.drawImage(glowCanvas(s.glow), -r * 1.35, -r * 1.35, r * 2.7, r * 2.7);
      g.globalAlpha = 0.6 * e;
      g.drawImage(glowCanvas("255,252,236"), -r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      // the rings of the lantern's glass
      g.strokeStyle = `rgba(${s.glow},0.5)`;
      g.lineWidth = 2;
      for (let q = 0.55; q < 1.1; q += 0.17) {
        g.globalAlpha = (1.2 - q) * 0.6 * e;
        g.beginPath();
        g.arc(0, 0, r * q, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
    // the slide itself: drawn anew only when the picture changes, at half size, which is what makes its edge soft
    const w = Math.ceil(this.W / 1.6), hh = Math.ceil(VIEW_H / 1.6);
    const sheet = (L.sheet ??= document.createElement("canvas"));
    const moves = s.how === "still" && !calm;
    if (kk !== L.k || moves || sheet.width !== w) {
      if (sheet.width !== w || sheet.height !== hh) {
        sheet.width = w;
        sheet.height = hh;
      }
      L.k = kk;
      const c = sheet.getContext("2d")!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, hh);
      figs.forEach((f, n) => {
        c.setTransform(1 / 1.6, 0, 0, 1 / 1.6, 0, 0);
        c.translate(f.x + jit(n), f.y + jit(n + 50) * 0.7);
        c.scale(f.s * f.f, f.s);
        drawSlide(c, f.id, f.k, s.ink);
      });
    }
    g.globalAlpha = 0.3 * e;
    g.drawImage(sheet, 5, 4, this.W, VIEW_H);
    g.globalAlpha = 0.94 * e;
    g.drawImage(sheet, 0, 0, this.W, VIEW_H);
    g.globalAlpha = 1;
  }
  private gateOf(text: string, h: Hour): GateArt {
    const key = `${text}|${h.look.snow ? 1 : 0}`;
    let a = this.stoneArt.get(key);
    if (!a) this.stoneArt.set(key, (a = gateArt(this.S, text, !!h.look.snow, this.W / 2)));
    return a;
  }
  private drawGateStone(s: (typeof this.stones)[number], part: "posts" | "top") {
    const h = HOURS[s.hour];
    const Y = this.sy(s.y);
    if (Y < -30 || Y > VIEW_H + 200) return;
    const g = this.ctx;
    const x = this.sx(s.x);
    const a = this.gateOf(s.text, h);
    const down = !!s.before || (!!s.broken && !s.stands);
    const k = s.broken && s.broken > 0 ? Math.min(1, (this.t - s.broken) / (this.o.settings.calm ? 0.01 : 0.45)) : 1;
    if (part === "posts") {
      this.put(a.post[0], x - GATE.half, Y);
      if (!down) this.put(a.post[1], x + GATE.half, Y);
      else {
        g.save();
        g.translate(x + GATE.half + 6, Y + 3);
        g.rotate(0.2 * k);
        this.put(a.post[1], 0, 0);
        g.restore();
      }
      return;
    }
    if (!down) {
      // under the stone she can still be seen
      const under = this.y > s.y - 168 && this.y < s.y && Math.abs(this.x - s.x) < a.half;
      this.put(a.lintel, x, Y, under ? 0.45 : 1);
      const n = Math.ceil(Math.max(0, Math.min(1, (430 - (s.y - this.y)) / 260)) * s.text.length);
      g.save();
      g.translate(x, Y);
      gateGlow(g, s.text, n, under ? 0.6 : 1, a.font);
      g.restore();
      return;
    }
    const e = k * k;
    g.save();
    g.translate(x - 34 * e, Y + 9 * e);
    g.rotate(-0.15 * e);
    this.put(a.left, 0, 0);
    g.restore();
    g.save();
    g.translate(x + 62 * e, Y + 102 * e);
    g.rotate(0.19 * e);
    this.put(a.right, 0, 0);
    g.restore();
  }
  private drawSpark(s: { x: number; y: number; got?: number }) {
    const g = this.ctx;
    const x = this.sx(s.x), y = this.sy(s.y);
    const k = s.got ? 1 - (this.t - s.got) / 0.6 : 1;
    const pulse = this.o.settings.calm ? 0 : Math.sin(this.t * 4 + s.x) * 3;
    this.glow(x, y - 6, 40 + pulse, "190,240,160", 0.75 * k);
    g.globalAlpha = Math.max(0, k);
    g.fillStyle = "#f4fde2";
    g.strokeStyle = "#4a7a48";
    g.lineWidth = 1.4;
    g.beginPath();
    for (let q = 0; q < 8; q++) {
      const a = (q / 8) * Math.PI * 2 - Math.PI / 2;
      const r = q % 2 ? 3.4 : 9.5;
      g.lineTo(x + Math.cos(a) * r, y - 6 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.globalAlpha = 1;
  }
  /** what the lights have drawn so far, in the corner: strokes, and only at the end a cup */
  private drawCupPanel(ch: Chapter) {
    if (ch.i !== 4 || ch.close) return;
    const g = this.ctx;
    const need = this.needOf(ch) ?? 12;
    const w = 86, h = 108, x = this.W - w - 10, y = 52;
    const full = !!ch.cupAt;
    g.save();
    g.fillStyle = "rgba(10,14,14,0.78)";
    g.strokeStyle = full ? "rgba(200,60,60,0.8)" : "rgba(160,220,150,0.6)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x, y, w, h, 10);
    g.fill();
    g.stroke();
    const at = ([a, b]: [number, number]): [number, number] => [x + 16 + a * (w - 32), y + 12 + b * (h - 40)];
    const n = Math.round((ch.goal / need) * (CUP.length - 1));
    g.lineCap = g.lineJoin = "round";
    if (full) {
      g.fillStyle = "#07060f";
      g.beginPath();
      CUP.slice(0, 6).concat(CUP.slice(8)).forEach((p) => g.lineTo(...at(p)));
      g.fill();
    }
    for (const [lw, c] of [[7, "rgba(160,220,150,0.25)"], [2.6, full ? "#8fd07a" : "#dff6c0"]] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.beginPath();
      CUP.slice(0, n + 1).forEach((p) => g.lineTo(...at(p)));
      g.stroke();
    }
    CUP.slice(0, -1).forEach((p, q) => {
      if (q <= n) return;
      const [px, py] = at(p);
      g.fillStyle = "rgba(220,240,200,0.5)";
      g.beginPath();
      g.arc(px, py, 1.8, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = "#e2ecd0";
    g.font = "600 13px Georgia, serif";
    g.textAlign = "center";
    g.fillText(full ? "a cup" : `${Math.min(ch.goal, need)} / ${need}`, x + w / 2, y + h - 9);
    g.restore();
  }
  /** the hour's light, passing slowly into the next one's */
  private drawNightAir() {
    const h = this.hourAt(this.y + 120);
    if (!h) return;
    const g = this.ctx;
    this.light ??= h.air.map((c) => [...c]);
    this.light = this.light.map((c, i) => c.map((v, q) => v + (h.air[i][q] - v) * 0.012));
    const gr = g.createLinearGradient(0, 0, 0, VIEW_H);
    this.light.forEach(([r, gg, b, a], i) => gr.addColorStop(i / 2, `rgba(${r | 0},${gg | 0},${b | 0},${a.toFixed(3)})`));
    g.fillStyle = gr;
    g.fillRect(0, 0, this.W, VIEW_H);
    if (this.deep < 0) this.deep = h.dark ?? 0;
    this.deep += ((h.dark ?? 0) - this.deep) * 0.012;
    if (h.dark) this.drawSkyLight();
    const d = Math.max(this.cupDark(), this.deep) * (this.elkT > 0 ? 0.5 : 1);
    if (d > 0) {
      const x = this.sx(this.x);
      const vg = g.createRadialGradient(x, this.PY + 60, 90, x, this.PY + 90, Math.max(this.W, VIEW_H) * (0.6 - 0.1 * this.deep));
      vg.addColorStop(0, "rgba(6,6,16,0)");
      if (this.deep > 0.1) vg.addColorStop(0.55, `rgba(6,6,20,${(0.42 * d).toFixed(3)})`);
      vg.addColorStop(1, `rgba(6,6,16,${Math.min(0.9, 0.72 * d + 0.3 * this.deep).toFixed(3)})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, this.W, VIEW_H);
    }
  }
  private deep = -1;
  /** what the sky throws on the snow: long slow bands of it, moving */
  private drawSkyLight() {
    const i = this.chapterAtY(this.y + 120);
    const rgb = { 12: "150,190,255", 13: "80,255,170", 14: "255,110,90" }[i];
    if (!rgb) return;
    const g = this.ctx;
    const t = this.o.settings.calm ? 3 : this.t;
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let q = 0; q < 4; q++) {
      const x = this.W * (0.5 + 0.62 * Math.sin(t * 0.07 * (q % 2 ? 1 : -1) + q * 1.9));
      const y = VIEW_H * (0.2 + q * 0.24) + Math.sin(t * 0.16 + q * 2.4) * 46;
      g.save();
      g.translate(x, y);
      g.rotate(-0.42 + Math.sin(t * 0.1 + q) * 0.14);
      g.scale(1, 0.16);
      this.glow(0, 0, 430, rgb, (i === 13 ? 0.3 : 0.17) * (0.7 + 0.3 * Math.sin(t * 0.5 + q * 1.3)));
      g.restore();
    }
    g.restore();
  }
  private drawVeil() {
    const v = this.veil;
    if (!v) return;
    const a = v.t < 0.9 ? v.t / 0.9 : v.t < 1.5 ? 1 : Math.max(0, 1 - (v.t - 1.5) / 1.5);
    this.ctx.fillStyle = v.green && v.t > 1.1 ? `rgba(16,40,30,${a.toFixed(3)})` : `rgba(8,8,22,${a.toFixed(3)})`;
    this.ctx.fillRect(0, 0, this.W, VIEW_H);
  }

  /* ---------------- the moment of a chapter (chapters.ts) ---------------- */

  /** how strongly a moment is there, 0 to 1: it comes in and goes out softly, never at a blow */
  private peakK(id: PeakId) {
    const p = this.chapter?.peak;
    if (!p || p.id !== id || p.over) return 0;
    return Math.max(0, Math.min(1, p.t / 0.9, (PEAK_LEN[id] - p.t) / 1.3));
  }
  private peakStep(ch: Chapter, dt: number) {
    const id = CHAPTER_LANDS[ch.i].peak;
    if (!id) return;
    for (const s of ch.streams ?? [])
      if (!s.wet && this.y >= s.y - 8) {
        s.wet = true;
        this.burst(this.x, this.y, this.o.settings.calm ? 8 : 26, ["#ffffff", "#cfeef6", "#8fd0e0"], 90);
        sfx.pick();
      }
    if (!ch.peak) {
      if (this.holding || this.lesson || ch.place || ch.t < 14) return;
      const road = (this.metres - ch.startM) / (MISSION.chapter.seg * 3);
      const need = this.needOf(ch);
      if (road < PEAK_AT.road && !(need && ch.goal / need >= PEAK_AT.task)) return;
      ch.peak = { id, t: 0 };
      return this.peakStart(ch, id);
    }
    const p = ch.peak;
    if (p.over) return;
    p.t += dt;
    if (p.t < PEAK_LEN[id]) return;
    p.over = true;
    // and then a breath
    this.calmT = Math.max(this.calmT, 3);
    if (id === "candles") {
      sfx.chime();
      this.say("The candles light again, one after another.");
    }
  }
  private peakStart(ch: Chapter, id: PeakId) {
    const ahead = this.y + (VIEW_H - this.PY) + 60;
    const tell = (text: string, sub: string) => this.o.onEvent(this.night ? { type: "live", text: `${text}. ${sub}` } : { type: "headline", text, sub, moment: true });
    const come = (...at: number[]) => at.forEach((t) => this.pending.push({ t, n: 1 }));
    // the hunt loses her for a while: nothing is behind her until it is over
    const lose = () => {
      this.pending = [];
      this.grab = null;
      this.monsters = this.monsters.filter((q) => q.state === "dying");
    };
    const stream = (y: number) => {
      this.clearArea((_, oy) => Math.abs(oy - y) < 34, this.x - 900, this.x + 900, y - 40, y + 40, true);
      (ch.streams ??= []).push({ y });
    };
    const lay = (kind: Kind, x: number, y: number, v: number) => {
      const [w, h] = SIZE[kind];
      this.cell(Math.floor(x / CELL), Math.floor(y / CELL)).obs.push({ id: this.nextId++, kind, x, y, w, h, v, still: true });
    };
    switch (id) {
      case "stream":
        stream(ahead + 40);
        tell("The river", "The ribbon flies across. Ride through: the water is shallow.");
        break;
      case "ring":
        tell("The trees make a ring", "They step back for you. Ride!");
        break;
      case "orchard":
        for (let k = 0; k < 14; k++) {
          const y = ahead - 260 + k * 62;
          this.trees.push({ x: this.x + (k % 2 ? 1 : -1) * (150 + (k % 3) * 46), y, big: k % 3 === 0, t: this.t + k * 0.22 });
        }
        sfx.fanfare();
        tell("The green wakes", "All round you the orchard comes into blossom.");
        break;
      case "candles":
        lose();
        this.calmT = Math.max(this.calmT, PEAK_LEN.candles);
        sfx.sour();
        tell("The candles go out", "The hunt can’t see you either. The flowers still glow.");
        break;
      case "well":
        if (this.knows("trap")) this.traps += 2;
        come(1.4, 3.6);
        tell("Something climbs out of the well", "Two of them. The roots give you two more traps (Z).");
        break;
      case "petalfall":
        if (this.knows("bow")) this.arrows += 4;
        this.focus = 1;
        come(1.6, 4.4);
        tell("A hundred springs fall at once", "Two come through the petals. Four arrows more: take your time.");
        break;
      case "voice": {
        const x = this.freeX(this.x, ahead);
        this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - ahead) * 1.3) < 44, x - 60, x + 60, ahead - 60, ahead + 60);
        this.extra.push({ id: this.nextId++, kind: "rune", x, y: ahead });
        come(2.6, 5);
        sfx.roar();
        tell("“Brigid…”", "His voice, from under the ground. A rune-stone stands ahead: burn what comes.");
        break;
      }
      case "table":
        // the table goes over across the road, twice: jump it, or ride round the end where nobody sat
        for (const [dy, gap] of [[230, -1], [540, 1]]) {
          const y = ahead + dy;
          this.clearArea((ox, oy) => Math.abs(ox - this.x) < 520 && Math.abs(oy - y) < 60, this.x - 540, this.x + 540, y - 70, y + 70);
          for (let k = -4; k <= 4; k++) if (k !== gap * 2) lay("log", this.x + k * 100, y, 7);
        }
        sfx.crash();
        tell("The table goes over", "Jump it (↑), or ride round through the gap.");
        break;
      case "eyes":
        this.pending.push({ t: 3.5, n: 1 });
        sfx.beat();
        tell("Two lights that do not blink", "One comes down from the wood. Keep to the sheep.");
        break;
      case "flood":
        for (let k = 0; k < 3; k++) {
          const y = ahead + 40 + k * 190;
          stream(y);
          lay("log", this.x + (k - 1) * 120, y, k);
        }
        tell("The water rises", "Ride through it, and jump what it carries (↑).");
        break;
      case "hush":
        lose();
        this.calmT = Math.max(this.calmT, PEAK_LEN.hush);
        sfx.aine(true);
        tell("Everything listens", "Nothing hunts you now. The true stones shine.");
        break;
    }
  }
  /** a shallow stream across the road, with stones in it: only to splash through */
  private drawStream(yw: number) {
    const Y = this.sy(yw);
    if (Y < -50 || Y > VIEW_H + 50) return;
    const g = this.ctx;
    const ox = this.camX - this.W / 2;
    const T = this.o.settings.calm ? 0 : this.t;
    const edge = (x: number, ph: number) => Math.sin((x + ox) * 0.021 + ph) * 6 + Math.sin((x + ox) * 0.05 + ph * 2) * 2.5;
    const band = (h: number) => {
      g.beginPath();
      for (let x = -10; x <= this.W + 10; x += 10) g.lineTo(x, Y - h + edge(x, 0));
      for (let x = this.W + 10; x >= -10; x -= 10) g.lineTo(x, Y + h + edge(x, 1.4));
      g.closePath();
    };
    g.fillStyle = "rgba(40,34,24,0.45)";
    band(24);
    g.fill();
    const gr = g.createLinearGradient(0, Y - 22, 0, Y + 22);
    gr.addColorStop(0, "#2f6f82");
    gr.addColorStop(0.5, "#63b4c4");
    gr.addColorStop(1, "#2a6476");
    g.fillStyle = gr;
    band(19);
    g.fill();
    g.strokeStyle = "rgba(235,250,255,0.65)";
    g.lineWidth = 1.4;
    g.beginPath();
    for (let k = 0; k < Math.ceil(this.W / 46) + 2; k++) {
      const x = ((k * 46 - ox + T * 26) % (this.W + 92) + this.W + 92) % (this.W + 92) - 46;
      const y = Y + ((k * 13) % 26) - 13;
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 9, y - 3, x + 20, y);
    }
    g.stroke();
  }
  /** a length of a dry stone wall: low, round stones in two courses */
  private drawWall(x: number, y: number, id: number, look?: { rock: string; snow?: boolean }) {
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    g.lineWidth = 1.5;
    g.strokeStyle = "#1c1410";
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.beginPath();
    g.ellipse(1, 0, 25, 4, 0, 0, Math.PI * 2);
    g.fill();
    const col = look?.rock ?? "#7a7668";
    for (const [row, yy, n] of [[0, -5, 4], [1, -13, 3]])
      for (let k = 0; k < n; k++) {
        const wob = ((id * 7 + k * 5 + row * 3) % 5) - 2;
        g.fillStyle = (id + k + row) % 3 ? col : shade(col, -0.12);
        g.beginPath();
        g.ellipse((k - (n - 1) / 2) * 12 + wob * 0.6, yy + wob * 0.3, 7.4, 5.2, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        if (look?.snow && row) {
          g.fillStyle = "#f4f8fc";
          g.beginPath();
          g.ellipse((k - (n - 1) / 2) * 12 + wob * 0.6, yy - 3 + wob * 0.3, 5.6, 2.2, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
    g.restore();
  }
  /** a tree stump: round and plain, like the trees it came from */
  private drawStump(x: number, y: number, look?: { trunk: string; snow?: boolean }) {
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    g.lineWidth = 1.5;
    g.lineJoin = "round";
    g.strokeStyle = "#1c1410";
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.beginPath();
    g.ellipse(1, 0, 13, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = look?.trunk ?? "#56402c";
    g.beginPath();
    g.moveTo(-8, -11);
    g.quadraticCurveTo(-8, -3, -12, 0);
    g.quadraticCurveTo(0, 4, 12, 0);
    g.quadraticCurveTo(8, -3, 8, -11);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = look?.snow ? "#f0f4f8" : "#c8a878";
    g.beginPath();
    g.ellipse(0, -11, 8, 3.4, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }
  /** a length of the lords' table, on its side: boards, a red cloth, a cup rolling */
  private drawTable(x: number, y: number) {
    const g = this.ctx;
    g.save();
    g.translate(x, y);
    g.lineJoin = "round";
    g.strokeStyle = "#1c110c";
    g.lineWidth = 1.6;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(2, 2, 50, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#8a5a34";
    g.fillRect(-49, -22, 98, 22);
    g.strokeRect(-49, -22, 98, 22);
    g.strokeStyle = "rgba(40,20,10,0.6)";
    g.lineWidth = 0.9;
    for (const yy of [-15, -8]) {
      g.beginPath();
      g.moveTo(-48, yy);
      g.lineTo(48, yy);
      g.stroke();
    }
    g.strokeStyle = "#1c110c";
    g.lineWidth = 1.4;
    g.fillStyle = "#b03038";
    g.beginPath();
    g.moveTo(-26, -23);
    g.lineTo(24, -23);
    g.lineTo(20, -3);
    g.lineTo(8, -8);
    g.lineTo(-4, -2);
    g.lineTo(-18, -7);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#e0b850";
    g.beginPath();
    g.ellipse(36, -1, 6, 3.6, 0.3, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }
  /** the dancers of the hall, made of light, in a ring round her while the trees stand back */
  private drawRingDancer(x: number, y: number, k: number, i: number) {
    const g = this.ctx;
    const X = this.sx(x);
    const Y = this.sy(y);
    const bob = this.o.settings.calm ? 0 : Math.abs(Math.sin(this.t * 4.8 + i)) * 4;
    this.glow(X, Y - 18, 34, "255,214,130", 0.35 * k);
    g.save();
    g.globalAlpha = 0.92 * k;
    g.translate(X, Y - bob);
    g.strokeStyle = "#3a2410";
    g.lineWidth = 1.2;
    g.lineJoin = "round";
    g.fillStyle = "#fff4d6";
    g.beginPath();
    g.moveTo(-3.5, -25);
    g.quadraticCurveTo(-6, -10, -11, 0);
    g.quadraticCurveTo(0, 4, 11, 0);
    g.quadraticCurveTo(6, -10, 3.5, -25);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = "#e8b8a0";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-14, -26);
    g.lineTo(-3, -23);
    g.moveTo(14, -26);
    g.lineTo(3, -23);
    g.stroke();
    g.fillStyle = ["#8a3a1c", "#2c1c14", "#c89a48"][i % 3];
    g.beginPath();
    g.ellipse(0, -28, 5.4, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f0c8a8";
    g.beginPath();
    g.arc(0, -31, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#7ab84a";
    g.fillRect(-4.5, -36, 9, 2.2);
    g.restore();
  }
  /** what lies over the whole land of a chapter: its light, its weather, and the dark of its moment */
  private drawOwnAir() {
    const i = this.chapterAtY(this.y);
    if (i < 0) return;
    const L = CHAPTER_LANDS[i];
    const g = this.ctx;
    const W = this.W;
    const H = VIEW_H;
    if (this.lit) this.drawNightAir();
    else if (L.light) {
      g.fillStyle = L.light;
      g.fillRect(0, 0, W, H);
    }
    const dark = Math.max(this.peakK("candles"), this.peakK("eyes") * 0.85, this.peakK("voice") * 0.7);
    if (dark > 0) {
      const a = dark * (this.o.settings.calm ? 0.5 : 0.74);
      const x = this.sx(this.x);
      const vg = g.createRadialGradient(x, this.PY + 40, 60, x, this.PY + 60, Math.max(W, H) * 0.55);
      vg.addColorStop(0, "rgba(6,8,20,0)");
      vg.addColorStop(0.45, `rgba(6,8,20,${(a * 0.7).toFixed(3)})`);
      vg.addColorStop(1, `rgba(6,8,20,${a.toFixed(3)})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
      // what she looks for still shines through it
      for (const b of this.chapter?.blooms ?? []) if (!b.got && this.sy(b.y) < H + 20) this.drawBloom(b);
      for (const p of this.extra) if (!p.taken && this.sy(p.y) < H + 20) this.drawPick(p);
      for (const sh of this.chapter?.flock ?? []) if (this.sy(sh.y) < H + 20) this.glow(this.sx(sh.x), this.sy(sh.y) - 8, 26, "240,244,255", 0.35 * dark);
    }
    const eyes = this.peakK("eyes");
    if (eyes > 0) {
      // from the wood behind her: two lights, and they do not blink
      const x = W / 2 + (this.sx(this.x) - W / 2) * 0.5;
      for (const s of [-1, 1]) {
        this.glow(x + s * 46, 46, 60, "255,226,120", 0.55 * eyes);
        g.globalAlpha = eyes;
        g.fillStyle = "#ffe89a";
        g.beginPath();
        g.moveTo(x + s * 46 - 22, 46 + s * 5);
        g.quadraticCurveTo(x + s * 46, 28, x + s * 46 + 22, 46 - s * 5);
        g.quadraticCurveTo(x + s * 46, 62, x + s * 46 - 22, 46 + s * 5);
        g.fill();
        g.fillStyle = "#1a1008";
        g.beginPath();
        g.ellipse(x + s * 46, 46, 3.4, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
    }
    this.drawWeather(L.weather === "none" || L.weather === "rain" || L.weather === "fog" ? null : L.weather, 1 + this.peakK("petalfall") * 1.6 + this.peakK("orchard"));
    if (L.weather === "fog") this.drawFogK(0.42 + 0.2 * eyes, "196,206,210");
  }
  /** snow, petals, leaves, sparks or motes of light, falling over the land as she rides under them */
  private drawWeather(kind: "snow" | "petals" | "leaves" | "embers" | "motes" | null, much: number) {
    if (!kind) return;
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const n = Math.min(this.drops.length, Math.round({ snow: 90, petals: 34, leaves: 22, embers: 30, motes: 26 }[kind] * much * (calm ? 0.4 : 1)));
    const cols = { snow: ["#ffffff", "#e6eef6"], petals: ["#ffd0de", "#ffffff", "#f6a8c0"], leaves: ["#e09a38", "#c05a28", "#e8c45a"], embers: ["#ffb060", "#ff7a3a"], motes: ["#ffeeb0", "#ffffff"] }[kind];
    const fall = { snow: 52, petals: 40, leaves: 58, embers: -34, motes: -8 }[kind];
    const W = this.W + 40;
    const H = VIEW_H + 30;
    const t = calm ? this.t * 0.4 : this.t;
    const up = this.y * 0.55;
    const was = g.globalAlpha;
    for (let i = 0; i < n; i++) {
      const d = this.drops[i];
      const sway = Math.sin(t * (0.7 + d.s * 0.4) + i) * (kind === "snow" ? 12 : 22);
      const x = ((d.x + sway - this.camX * 0.8) % W + W) % W - 20;
      const y = ((d.y + t * fall * d.s - up) % H + H) % H - 15;
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = was * (kind === "motes" ? 0.35 + 0.3 * Math.sin(t * 2 + i * 1.7) : kind === "embers" ? 0.75 : 0.85);
      g.beginPath();
      if (kind === "petals" || kind === "leaves") {
        const big = kind === "leaves" ? 5.4 : 3.4;
        g.ellipse(x, y, big, big * (0.28 + 0.3 * Math.abs(Math.sin(t * 1.8 + i))), t * 1.2 + i, 0, Math.PI * 2);
      } else g.arc(x, y, kind === "snow" ? 1.1 + (i % 3) * 0.7 : 1.5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = was;
  }

  /** a few flowers where she rides */
  private bloomAt(x: number, y: number) {
    const b = BIOMES[3];
    this.fx.push({ x, y, vx: 0, vy: 0, life: 0.001, c: b.flowers[Math.floor(Math.random() * b.flowers.length)] ?? "#ffe46a", r: 1.6 + Math.random(), ground: true });
  }

  /** the chapter is ridden: the place blooms, and the memory comes back as whole as it was won */
  private endChapter() {
    const ch = this.chapter!;
    // she reaches the tree with the Colossus at her back: the souls she saved turn it, or the spring burns it down
    if (MEMORIES[ch.i].last && !ch.lost) {
      const q = this.monsters.find((m) => m.type === "colossus" && m.state !== "gone" && m.state !== "dying");
      if (q) {
        // she reaches the tree before either was done: whichever she gave more of decides
        // only enough signs of return bring him back; fewer, and spring comes without him
        if (!this.isRedeemed && Math.max(this.returnDrawn, this.night ? this.returnHeld : 0) >= RETURN_RUNES.need) this.startRedeem(q);

        else {
          this.kill(q, "dawn");
        }
      }
    }
    if (!ch.lost) {
      // v70: no more parts of a memory. Won is won, and it comes back whole; only nothing at all is lost
      const f = this.chapterFrac(ch, true);
      const final = f > 0 ? 3 : 0;
      while (ch.thirds < final) this.colourThird();
      ch.thirds = final;
      ch.results = [this.chapterSummary(ch)];
    }
    this.chapter = null;
    const thirds = ch.thirds;
    const night = this.night;
    // all grey is not finished: the chapter must be ridden again
    if (thirds > 0) {
      this.savedLand++;
      this.rideSaved += ch.saved ?? 0;
      this.rideLost += ch.lostSouls ?? 0;
    } else {
      this.queue.unshift(ch.i);
      this.retry = true;
    }
    if (thirds >= 3 && !this.wholeRide.includes(ch.i)) this.wholeRide.push(ch.i);
    this.prompt = null;
    this.lesson = null;
    // the first six memories each give back something she knew how to do
    const sk = SKILL_OF[ch.i];
    if (thirds > 0 && sk && this.skills) {
      this.skillThirds[sk] = Math.max(this.skillThirds[sk] ?? 0, thirds);
      if (!this.skills.has(sk)) {
        this.skills.add(sk);
        this.fresh = sk;
        this.o.onEvent({ type: "learned", skill: sk, memory: ch.i });
      }
    }
    if (thirds > 0) {
      this.savedRun.push(ch.i);
      this.stats.memoriesFound++;
      if (thirds >= 3 && !this.clear.includes(ch.i)) this.clear.push(ch.i);
    } else this.stats.memoriesLost = (this.stats.memoriesLost ?? 0) + 1;
    if (thirds >= 2 && this.hearts < this.maxHearts) this.hearts++;
    if (night) {
      const last = !!MEMORIES[ch.i].last && thirds > 0;
      if (last && ch.place) {
        ch.place.bloom = this.t;
        this.places.push(ch.place);
      }
      this.o.onEvent({ type: "memory", memory: ch.i, saved: thirds > 0, thirds, results: ch.results, hold: 0, hearts: this.hearts, got: this.savedLand, need: this.need, soulsIn: 0, soulsOut: 0 });
      if (last) return this.startFinale();
      return this.nightTurn(ch, thirds > 0);
    }
    for (const q of this.monsters)
      if (this.hunting(q)) {
        q.y = Math.min(q.y, this.y - 280);
        q.flinch = 2.5;
        q.state = "stunned";
        q.timer = 1.6;
      }
    // the place blooms, and the land round it
    const p = ch.place?.hidden ? undefined : ch.place;
    if (p) {
      p.bloom = this.t;
      this.places.push(p);
    }
    const b = BIOMES[this.land];
    const cx = p?.x ?? this.x;
    const cy = p?.y ?? this.y + 100;
    this.burst(cx, cy - 20, this.o.settings.calm ? 24 : 70 * (0.4 + thirds / 5), [...(b.flowers.length ? b.flowers : ["#ffe46a", "#ffffff"]), "#b8ffe0", "#ff8ab0"], 180);
    if (!p) for (let k = 0; k < thirds + 1; k++) this.trees.push({ x: cx + (k % 2 ? 1 : -1) * (70 + k * 30), y: cy + (k - 1) * 40, big: k === 0, t: this.t + k * 0.2 });
    sfx.fanfare();
    this.wave = 0;
    void MISSION.chapter.gap;
    // the next chapter begins as soon as the picture is closed, like a new level
    this.nextChapterM = this.metres;
    // the last memory of a land: the next land begins right here, with the next chapter (no riding on to a gate)
    if (!this.queue.length && this.savedLand >= this.need && this.land < BIOMES.length - 1) {
      const gt: Gate = { y: this.y - 1, land: this.land + 1, gold: false, passed: true, hidden: true };
      this.gates.push(gt);
      this.passGate(gt);
    }
    // the world stands still on the scene: "Well done", then the picture (at a crossroads, the road parts at once)
    this.freeze = 2.8;
    this.finishAt = { t: this.t, thirds };
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    this.say(thirds >= 3 ? `${MEMORIES[ch.i].title}: it comes back whole.` : thirds ? `${MEMORIES[ch.i].title}: it comes back, in part.` : `${MEMORIES[ch.i].title}: it stays grey. You will ride it again.`, true);
    const ev: Extract<GameEvent, { type: "memory" }> = { type: "memory", memory: ch.i, saved: thirds > 0, thirds, results: ch.results, hold: 2.2, hearts: this.hearts, got: this.savedLand, need: this.need, soulsIn: thirds > 0 ? ch.saved ?? 0 : 0, soulsOut: thirds > 0 ? ch.lostSouls ?? 0 : 0, face: ch.face };
    this.fork = null;
    this.o.onEvent(ev);
  }

  /* ---------------- things on the road that are not fights: sheep to round up, flowers for a wreath, leaves in the wind ---------------- */
  /** someone speaks: a bubble over them, in the world */
  private speech: { x: number; y: number; text: string; until: number; who?: string } | null = null;
  private speak(x: number, y: number, text: string, secs: number, who?: string, stop = false) {
    this.speech = { x, y, text, until: this.t + secs, who };
    // the caption below says it too, for screen readers
    this.say(who ? `${who}: ${text}` : text);
    if (stop) {
      this.freeze = Math.max(this.freeze, Math.min(3.4, 1.2 + text.length / 45));
      this.keys.left = this.keys.right = false;
    }
  }
  /* --- The voice below: pens by the road; cut the gate rope with the blade as the ring closes, and the beasts run free --- */
  private putPen(ch: Chapter, ahead: number) {
    const r = Math.random;
    const side = r() < 0.5 ? -1 : 1;
    const rx = 92 + r() * 14;
    const ry = 38 + r() * 6;
    const x = this.x + side * (rx + 70 + r() * 30);
    const y = ahead + ry + 20;
    // the gate looks toward where she rides
    const gateA = side > 0 ? Math.PI : 0;
    this.clearArea((ox, oy) => ((ox - x) / (rx + 40)) ** 2 + ((oy - y) / (ry + 46)) ** 2 < 1 || (Math.abs(oy - y) < 70 && (ox - x) * side < 0 && Math.abs(ox - x) < rx + 150), x - rx - 170, x + rx + 170, y - ry - 90, y + ry + 90, true);
    const n = (ch.penN = (ch.penN ?? -1) + 1);
    const kinds: Beast[] = r() < 0.5 ? ["goat", "cow", "pig", "pig", "goat"] : ["goat", "goat", "pig", "cow", "pig", "pig"];
    const beasts: PenBeast[] = kinds.map((kind, i) => {
      const a = (i / kinds.length) * Math.PI * 2 + r() * 0.5;
      return { kind, x: x + Math.cos(a) * rx * 0.45, y: y + Math.sin(a) * ry * 0.4, vx: 0, vy: 0, ph: r() * 6, flip: r() < 0.5, out: false, t: 0 };
    });
    (ch.pens ??= []).push({ x, y, rx, ry, gateA, knots: n >= 3 ? 2 : 1, cut: 0, ph: 0, state: "shut", beasts, bounce: 0, open: 0 });
  }
  /** the knot she has to cut next, and whether she is close enough to reach it */
  private penKnotAt(p: Pen) {
    const [kx, ky] = penKnot(p.x, p.y, p.rx, p.ry, p.gateA, p.cut);
    const reach = p.state === "shut" && Math.abs(this.x - kx) < 105 && ky - this.y < 175 && ky - this.y > -45;
    return { kx, ky, reach };
  }
  /** the ring: 1 wide, 0 on the knot */
  private static ringOf(p: Pen) {
    return 1 - (p.ph % 1);
  }
  private penReach() {
    return this.chapter?.pens?.find((p) => this.penKnotAt(p).reach) ?? null;
  }
  private penStep(ch: Chapter, dt: number) {
    if (!ch.pens) return;
    for (const p of ch.pens) {
      if (p.bounce > 0) p.bounce -= dt;
      const { kx: pkx, ky, reach } = this.penKnotAt(p);
      // at the gate, written over the knot: what to do
      if (reach && !ch.ropeCut) this.showPrompt("pen", "Cut the rope", { key: "X", sub: "just as the ring closes on the knot", at: { x: pkx, y: ky } });
      else if (!reach && this.prompt?.id === "pen" && this.prompt.at && Math.abs(this.prompt.at.y - ky) < 2) this.clearPrompt("pen");
      if (reach) {
        p.ph += dt / (p.knots > 1 ? 1.0 : 1.15);
        if (!p.said) {
          p.said = true;
          if (!ch.penSaid) this.say("A pen, its gate tied shut. A ring closes on the knot: press X just as it lies on it, and the rope is cut. Time slows while you are at the gate.");
          ch.penSaid = true;
        }
      } else if (p.state === "shut") p.ph = 0;
      if (p.state === "shut" && ky < this.y - 50) {
        p.state = "missed";
        this.float(p.x, p.y - 60, "still penned", "#c8c0b0");
        if (!ch.penMissSaid) {
          ch.penMissSaid = true;
          this.say("That one stays shut. It isn't lost: more pens come further on, and the road goes on until enough are free.", true);
        }
      }
      // the hurdles are solid: she can't ride through them
      const ex = (this.x - p.x) / (p.rx + 6);
      const ey = (this.y - p.y) / (p.ry + 6);
      if (ex * ex + ey * ey < 1 && this.air <= 0) {
        this.hurt("You rode into the hurdles of the pen");
        this.x = p.x + Math.sign(this.x - p.x || 1) * (p.rx + 10);
      }
      if (p.state === "open") p.open = Math.min(1, p.open + dt * 2.5);
      for (const b of p.beasts) {
        if (!b.out) continue;
        b.t += dt;
        if (b.t < 0.4) continue;
        // out through the gate, then away down the road and off to the sides, kicking up their heels
        if (!b.vx && !b.vy) {
          const gx = p.x + Math.cos(p.gateA) * p.rx;
          b.vx = (gx - b.x) * 1.6 + Math.cos(p.gateA) * 60;
          b.vy = this.speed * (0.7 + Math.random() * 0.6) + (Math.random() - 0.5) * 60;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 1 - dt * 0.3;
        b.flip = b.vx < 0;
      }
    }
    ch.pens = ch.pens.filter((p) => p.y > this.y - this.PY - p.ry - 120 || p.beasts.some((b) => b.out && b.t < 5));
  }
  private drawPen(p: Pen, half: "back" | "front") {
    const g = this.ctx;
    const x = this.sx(p.x);
    const y = this.sy(p.y);
    if (half === "back") return drawPenHalf(g, x, y, p.rx, p.ry, p.gateA, "back", p.open);
    drawPenHalf(g, x, y, p.rx, p.ry, p.gateA, "front", p.open);
    for (let k = 0; k < p.knots; k++) {
      const [kx, ky] = penKnot(p.x, p.y, p.rx, p.ry, p.gateA, k);
      const live = k === p.cut && this.penKnotAt(p).reach;
      drawKnot(g, this.sx(kx) + (p.bounce > 0 && k === p.cut ? Math.sin(this.t * 80) * 2 : 0), this.sy(ky), 1, live && p.state === "shut", k < p.cut || p.state === "open", this.t);
      if (live && p.state === "shut") {
        // the mark where the ring must lie, and the ring closing on it
        const R = 8 + Game.ringOf(p) * 30;
        const near = Math.abs(R - 12) <= 6.5;
        g.save();
        g.lineWidth = 2;
        g.strokeStyle = "rgba(255,255,255,0.55)";
        g.setLineDash([3, 3]);
        g.beginPath();
        g.arc(this.sx(kx), this.sy(ky), 12, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.lineWidth = near ? 4 : 3;
        g.strokeStyle = "#1a1408";
        g.beginPath();
        g.arc(this.sx(kx), this.sy(ky), R, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = near ? 2.4 : 1.6;
        g.strokeStyle = near ? "#8ae05a" : "#fff4a0";
        g.stroke();
        g.restore();
      }
    }
  }
  private drawPenBeast(b: PenBeast) {
    const run = b.out && b.t > 0.4 ? this.t * 14 + b.ph : 0;
    const x = this.sx(b.x);
    const y = this.sy(b.y) + (b.out ? 0 : Math.sin(this.t * 2 + b.ph) * 0.4);
    const g = this.ctx;
    const was = g.globalAlpha;
    if (b.out) g.globalAlpha = was * Math.max(0, Math.min(1, 5 - b.t));
    drawBeast(g, b.kind, x, y, 1.25, b.flip, run, b.ph > 3 ? 1 : 0);
    g.globalAlpha = was;
  }

  /* --- Inside out: a rune lies on the grass, glowing green; ride its nodes in order, and it pales and sinks in --- */
  private putGlyph(ch: Chapter, ahead: number) {
    const r = Math.random;
    const R = 120;
    const x = this.x + (r() - 0.5) * 70;
    const y = ahead + R * 0.5 + 30;
    this.clearArea((ox, oy) => ((ox - x) / (R + 50)) ** 2 + ((oy - y) / (R * 0.5 + 60)) ** 2 < 1, x - R - 60, x + R + 60, y - R, y + R, true);
    const k = (ch.runeN = (ch.runeN ?? -1) + 1);
    const n = 5 + Math.min(2, Math.floor(k / 2));
    const nodes: Pt[] = [];
    let side = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      // down the figure, from side to side (now and then twice on one side)
      if (i && r() < 0.8) side = -side;
      nodes.push({ x: x + side * (14 + r() * 24) + (i === 0 || i === n - 1 ? -side * 10 : 0), y: y - R * 0.42 + (R * 0.84 * i) / (n - 1) });
    }
    (ch.glyphs ??= []).push({ x, y, R, nodes, got: 0, state: "lit", t: 0, trail: [], on: false });
  }
  private glyphOn(): GroundRune | null {
    return this.chapter?.glyphs?.find((q) => q.state === "lit" && q.got > 0) ?? null;
  }
  private glyphStep(ch: Chapter, dt: number) {
    if (!ch.glyphs) return;
    for (const q of ch.glyphs) {
      q.t += dt;
      if (q.state !== "lit") continue;
      const next = q.nodes[q.got];
      if (q.got > 0) {
        q.trail.push({ x: this.x, y: this.y });
        if (q.trail.length > 90) q.trail.shift();
      }
      if (q.got === 0 && !ch.glyphSaid && q.y - this.y < 150) {
        ch.glyphSaid = true;
        this.say("An old sign lies in the grass. Ride over its lights in order, one after another; the next one pulses. Drawn whole, it grows a tree.", true);
      }
      if (Math.hypot(next.x - this.x, (next.y - this.y) * 1.2) < 17) {
        q.got++;
        sfx.note(([523, 587, 659, 698, 784, 880, 988] as const)[Math.min(6, q.got - 1)]);
        this.burst(next.x, next.y, this.o.settings.calm ? 3 : 7, ["#eaffee", "#9affa8"], 40);
        if (q.got === 1) q.trail = [{ x: this.x, y: this.y }];
        if (q.got >= q.nodes.length) {
          q.state = "done";
          q.t = 0;
          sfx.fanfare();
          this.burst(q.x, q.y, this.o.settings.calm ? 10 : 34, ["#ffffff", "#eaffee", "#9affa8"], 110);
          this.springAt(q.x, q.y, 200);
          this.goalUp("ward", q.x, q.y);
        }
        continue;
      }
      // a light passed by, or a later one ridden first: the figure flickers out
      const skipped = q.nodes.slice(q.got + 1).some((o) => Math.hypot(o.x - this.x, (o.y - this.y) * 1.2) < 15);
      if (next.y < this.y - 16 || skipped) {
        q.state = "fail";
        q.t = 0;
        sfx.hit();
        this.float(q.x, q.y - 40, "the sign goes out", "#9a9a8a");
      }
    }
    ch.glyphs = ch.glyphs.filter((q) => q.y + q.R * 0.5 > this.y - this.PY - 40);
  }
  private drawGlyph(q: GroundRune) {
    const g = this.ctx;
    const x = this.sx(q.x);
    const y = this.sy(q.y);
    if (y < -q.R || y > VIEW_H + q.R) return;
    g.save();
    if (q.state === "fail") {
      // flickering out
      const f = Math.max(0, 1 - q.t / 0.9) * (Math.sin(q.t * 40) > 0 ? 1 : 0.3);
      drawTriskele(g, x, y, q.R, "#7a9a7a", 3, 0.5 * f);
      g.restore();
      return;
    }
    if (q.state === "done") {
      // a flare, white, and then it sinks into the ground
      const f = Math.max(0, 1 - q.t / 2.6);
      g.globalCompositeOperation = "lighter";
      drawTriskele(g, x, y, q.R, "#ffffff", 9, 0.35 * f * (q.t < 0.4 ? 2 : 1));
      g.globalCompositeOperation = "source-over";
      drawTriskele(g, x, y, q.R, "#f4fff4", 2.4, 0.9 * f);
      g.restore();
      return;
    }
    const pulse = 0.85 + 0.15 * Math.sin(this.t * 4);
    g.globalCompositeOperation = "lighter";
    drawTriskele(g, x, y, q.R, "#7dff6a", 8, 0.32 * pulse);
    g.globalCompositeOperation = "source-over";
    drawTriskele(g, x, y, q.R, "#c8ffb8", 2.2, 0.85);
    // the trail she has ridden
    if (q.trail.length > 1) {
      g.lineCap = "round";
      g.lineJoin = "round";
      for (const [col, w] of [["rgba(125,255,106,0.35)", 9], ["#f0fff0", 3]] as const) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.beginPath();
        q.trail.forEach((p, i) => (i ? g.lineTo(this.sx(p.x), this.sy(p.y)) : g.moveTo(this.sx(p.x), this.sy(p.y))));
        g.stroke();
      }
    }
    q.nodes.forEach((p, i) => {
      const nx = this.sx(p.x);
      const ny = this.sy(p.y);
      g.strokeStyle = "#1c1410";
      g.lineWidth = 1.2;
      if (i < q.got) {
        g.fillStyle = "#eaffee";
        g.beginPath();
        g.arc(nx, ny, 5.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (i === q.got) {
        this.glow(nx, ny, 22, "125,255,106", 0.5 + 0.3 * Math.sin(this.t * 8));
        g.fillStyle = "#7dff6a";
        g.beginPath();
        g.arc(nx, ny, 7.5 + Math.sin(this.t * 8), 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else {
        g.fillStyle = "rgba(74,122,74,0.9)";
        g.beginPath();
        g.arc(nx, ny, 4.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      // the number, small, so the order can be read without colour
      if (i >= q.got) {
        g.fillStyle = i === q.got ? "#17130e" : "#dfffe0";
        g.font = "bold 9px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText(String(i + 1), nx, ny + 3);
      }
    });
    g.restore();
  }

  /** spring comes back round (x, y): the rot lifts off the cells, trees leaf, dry pits fill, flowers and birds */
  private springAt(x: number, y: number, r: number) {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((y - r) / CELL); j <= Math.floor((y + r) / CELL); j++) {
        const c = this.cell(i, j);
        if (Math.hypot(i * CELL + CELL / 2 - x, j * CELL + CELL / 2 - y) > r + CELL * 0.4) continue;
        c.scar = false;
        for (const o of c.obs) {
          o.scar = undefined;
          if (o.kind === "pit" && !o.dead) o.kind = "well";
        }
        (c.life ??= []).push({ kind: "finch", x: i * CELL + Math.random() * CELL, y: j * CELL + Math.random() * CELL, ph: Math.random() * 6, c: "#f4efe2" });
      }
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * r * 0.8;
      this.bloomAt(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6);
    }
  }

  /* --- Her name: black cores beat in the rot; ride through one while it is open, and spring spreads out of it --- */
  private putCore(ch: Chapter, ahead: number, pair = true) {
    const r = Math.random;
    const x = this.x + (r() - 0.5) * 120;
    const y = ahead + 40;
    // the rot round it
    for (let i = Math.floor((x - 120) / CELL); i <= Math.floor((x + 120) / CELL); i++)
      for (let j = Math.floor((y - 100) / CELL); j <= Math.floor((y + 100) / CELL); j++) {
        const c = this.cell(i, j);
        c.scar = true;
        for (const o of c.obs) o.scar = true;
      }
    this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - y) * 1.4) < 46, x - 60, x + 60, y - 50, y + 50, true);
    (ch.cores ??= []).push({ x, y, ph: r(), state: "rot", t: 0, wave: -1 });
    // now and then two beat close together: strike one, and the spring runs on into the other
    if (pair && r() < 0.4) {
      const x2 = x + (r() < 0.5 ? -1 : 1) * (110 + r() * 50);
      const y2 = y + 150 + r() * 60;
      this.clearArea((ox, oy) => Math.hypot(ox - x2, (oy - y2) * 1.4) < 46, x2 - 60, x2 + 60, y2 - 50, y2 + 50, true);
      for (let i = Math.floor((x2 - 100) / CELL); i <= Math.floor((x2 + 100) / CELL); i++)
        for (let j = Math.floor((y2 - 100) / CELL); j <= Math.floor((y2 + 100) / CELL); j++) {
          const c = this.cell(i, j);
          c.scar = true;
          for (const o of c.obs) o.scar = true;
        }
      ch.cores.push({ x: x2, y: y2, ph: r(), state: "rot", t: 0, wave: -1 });
    }
  }
  /** how open a core is: 0 shut, 1 wide open; it beats every 2.2 s and is open for a little under a second */
  private static coreOpen(c: Core) {
    const f = c.ph % 1;
    return f < 0.36 ? Math.sin((f / 0.36) * Math.PI) : 0;
  }
  private coreStep(ch: Chapter, dt: number) {
    if (!ch.cores) return;
    for (const c of ch.cores) {
      c.t += dt;
      c.ph += dt / 2.2;
      if (c.state === "green" && c.wave >= 0) {
        c.wave = Math.min(260, c.wave + dt * 320);
        // the spring runs on into a core close by
        for (const o of ch.cores)
          if (o.state === "rot" && Math.hypot(o.x - c.x, o.y - c.y) < c.wave) this.greenCore(o, true);
      }
      if (c.state !== "rot") continue;
      if (!ch.coreSaid && c.y - this.y < 170) {
        ch.coreSaid = true;
        this.say("A black core beats in the rot. Ride through it while it is open, and spring comes back.", true);
      }
      const d = Math.hypot(c.x - this.x, (c.y - this.y) * 1.3);
      if (d < 22 && this.air <= 0) {
        if (Game.coreOpen(c) > 0.15) this.greenCore(c, false);
        else if (!c.shutT || this.t - c.shutT > 0.6) {
          c.shutT = this.t;
          this.float(c.x, c.y - 30, "shut: wait for it to open", "#c8c0b0");
        }
      } else if (c.y < this.y - 30) {
        c.state = "missed";
      }
    }
    ch.cores = ch.cores.filter((c) => c.y > this.y - this.PY - 300);
  }
  private greenCore(c: Core, chain: boolean) {
    c.state = "green";
    c.t = 0;
    c.wave = 0;
    sfx.chime();
    if (!chain) sfx.fanfare();
    this.burst(c.x, c.y, this.o.settings.calm ? 10 : 30, ["#b8ffe0", "#ffffff", "#8ae05a", "#ffd0e8"], 100);
    this.springAt(c.x, c.y, 240);
    this.trees.push({ x: c.x + 60, y: c.y - 30, big: false, t: this.t + 0.4 });
    this.trees.push({ x: c.x - 70, y: c.y + 40, big: false, t: this.t + 0.6 });
    if (chain) this.float(c.x, c.y - 40, "and this one too", "#d8ffc8");
    this.goalUp("bloom", c.x, c.y);
  }
  private drawCore(c: Core) {
    const g = this.ctx;
    const x = this.sx(c.x);
    const y = this.sy(c.y);
    if (y < -300 || y > VIEW_H + 300) return;
    if (c.state === "green") {
      if (c.wave >= 0 && c.wave < 260) {
        const a = 1 - c.wave / 260;
        g.strokeStyle = `rgba(216,255,200,${(0.85 * a).toFixed(2)})`;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(x, y, c.wave, c.wave * 0.6, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = `rgba(184,255,176,${(0.25 * a).toFixed(2)})`;
        g.lineWidth = 9;
        g.stroke();
      }
      if (c.t < 1.5) this.glow(x, y, 40, "200,255,184", 0.6 * (1 - c.t / 1.5));
      return;
    }
    const open = c.state === "rot" ? Game.coreOpen(c) : 0;
    if (open > 0) this.glow(x, y, 30, "125,255,106", 0.55 * open);
    g.fillStyle = open > 0.15 ? `rgb(${Math.round(12 + 113 * open)},${Math.round(11 + 244 * open)},${Math.round(14 + 92 * open)})` : "#0c0b0e";
    g.strokeStyle = "#1c1410";
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(x, y, 11 + open * 4, 7 + open * 2.5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (c.state === "rot") {
      // the beat: a dashed ring that tightens toward the opening
      const f = c.ph % 1;
      const k = f < 0.36 ? 0 : (1 - f) / 0.64;
      g.strokeStyle = "rgba(125,255,79,0.65)";
      g.lineWidth = 1.2;
      g.setLineDash([3, 4]);
      g.beginPath();
      g.ellipse(x, y, 16 + k * 22, 10 + k * 13, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
  }

  /* --- the bog: now and then a wet hollow of pools that run into one another; the water slows all who wade --- */
  private bogs: Bog[] = [];
  private putBog() {
    const r = Math.random;
    const y0 = this.y + (VIEW_H - this.PY) + 140;
    // two or three wide pools that lie into one another: one still water with a smooth shore
    const n = 2 + Math.floor(r() * 2);
    const k = Math.min(1, this.W / 900);
    const pools: Pool[] = [];
    let px = this.x + (r() - 0.5) * 140, py = y0 + 90;
    const side = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const rx = (120 + r() * 60) * (0.55 + 0.45 * k), ry = 62 + r() * 26;
      pools.push(makePool(px, py, rx, ry, side * 0.12, py));
      px += side * (i % 2 ? -1 : 1) * rx * (0.55 + r() * 0.35);
      py += ry * (1.05 + r() * 0.3);
    }
    const len = py - y0 + 40;
    const reeds: [number, number][] = [];
    const cotton: [number, number][] = [];
    // reeds in clumps on the shore, lilies on the water
    for (const p of pools) {
      for (let c = 0; c < 2; c++) {
        const a = r() * Math.PI * 2;
        const x = p.cx + Math.cos(a) * p.rx * 1.02, y = p.cy + Math.sin(a) * p.ry * 1.02;
        if (pools.some((q) => q !== p && Math.hypot((x - q.cx) / q.rx, (y - q.cy) / q.ry) < 1)) continue;
        for (let q = 0; q < 3; q++) reeds.push([x + (q - 1) * 13, y + (q % 2) * 5]);
      }
      for (let c = 0; c < 4; c++) {
        const a = r() * Math.PI * 2, d = 0.3 + r() * 0.42;
        cotton.push([p.cx + Math.cos(a) * p.rx * d, p.cy + Math.sin(a) * p.ry * d]);
      }
    }
    // nothing stands in the water
    this.clearArea((ox, oy) => pools.some((p) => Math.hypot((ox - p.cx) / (p.rx + 34), (oy - p.cy) / (p.ry + 34)) < 1), Math.min(...pools.map((p) => p.cx - p.rx)) - 60, Math.max(...pools.map((p) => p.cx + p.rx)) + 60, y0 - 60, y0 + len + 60);
    const rot = !!this.ownLand(y0 + len / 2)?.look.snow;
    this.bogs.push({ y0, y1: y0 + len, pools, reeds, cotton, rot });
    if (!this.o.seenKinds.includes("bog")) {
      this.o.seenKinds.push("bog");
      this.say(rot ? "Ice ahead. Nobody turns on it: you slide the way you were going, and so does whatever hunts you. A jump gives you your feet back." : "Still water ahead. It slows you, and whatever hunts you, too.", true);
    }
  }
  /** is (x, y) in the water of a bog? */
  private inBog(x: number, y: number, wet = false) {
    for (const b of this.bogs) {
      if (wet && b.rot) continue;
      if (y < b.y0 - 40 || y > b.y1 + 40) continue;
      for (const p of b.pools) if (((x - p.cx) / p.rx) ** 2 + ((y - p.cy) / p.ry) ** 2 < 0.9) return true;
    }
    return false;
  }
  private drawBogs() {
    const g = this.ctx;
    const dx = this.W / 2 - this.camX;
    const dy = this.PY - this.y;
    for (const b of this.bogs) {
      if (b.y1 + dy < -60 || b.y0 + dy > VIEW_H + 60) continue;
      g.save();
      drawPools(g, b.pools, dx, dy, b.rot, this.t);
      g.restore();
    }
  }
  private drawBogPlantsAll() {
    const dx = this.W / 2 - this.camX;
    const dy = this.PY - this.y;
    for (const b of this.bogs) if (!(b.y1 + dy < -60 || b.y0 + dy > VIEW_H + 60)) drawBogPlants(this.ctx, b.reeds, b.cotton, dx, dy, b.rot, this.t);
  }
  /** what slows the mount: wading, riding a rune, reaching for a gate rope */
  /** a moment of slowed time, so what happens can be seen (a trap or an arrow, while they are learnt) */
  private slowMo = 0;
  private slowK() {
    let k = 1;
    if (this.slowMo > 0) k *= 0.3;
    if (this.elkT > 0) k *= 1.32;
    if (this.vision && this.vision.past === undefined) k *= 0.62;
    if (this.glyphOn()) k *= 0.42;
    if (this.penReach()) k *= 0.5;
    if (this.inBog(this.x, this.y, true) && this.air <= 0) k *= 0.6;
    return k;
  }
  /** the flowers of the wreath: six colours that cannot be mistaken for each other */
  private static BLOOMS: { name: string; col: string }[] = [
    { name: "red campion", col: "#e8435a" },
    { name: "primrose", col: "#ffe46a" },
    { name: "bluebell", col: "#5a8af0" },
    { name: "daisy", col: "#ffffff" },
    { name: "heather", col: "#c070e0" },
    { name: "marigold", col: "#ff9a2a" },
  ];
  /**
   * each flower has its own shape, not only its colour (so it can be told by shape alone): campion five notched
   * petals, primrose five round ones, bluebell three hanging bells, daisy many thin rays, heather a cluster of beads,
   * marigold pointed rays. Fill and stroke are set by the caller.
   */
  private static petals(g: CanvasRenderingContext2D, c: number, x: number, y: number, s: number, spin: number) {
    const ring = (n: number, d: number, draw: (a: number, px: number, py: number) => void) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + spin;
        draw(a, x + Math.cos(a) * d * s, y + Math.sin(a) * d * s);
      }
    };
    const shape = (f: () => void) => {
      g.beginPath();
      f();
      g.fill();
      g.stroke();
    };
    switch (c) {
      case 0: // red campion: five petals, each with a notch
        ring(5, 4.6, (a, px, py) => shape(() => {
          g.ellipse(px, py, 4 * s, 2.8 * s, a, 0, Math.PI * 2);
        }));
        ring(5, 8, (_a, px, py) => {
          g.save();
          g.fillStyle = "#17130e";
          g.beginPath();
          g.arc(px, py, 1.1 * s, 0, Math.PI * 2);
          g.fill();
          g.restore();
        });
        break;
      case 1: // primrose: five round petals
        ring(5, 4.4, (_a, px, py) => shape(() => g.arc(px, py, 3.3 * s, 0, Math.PI * 2)));
        break;
      case 2: // bluebell: three bells hanging down
        for (let k = -1; k <= 1; k++)
          shape(() => {
            const bx = x + k * 5 * s;
            const by = y + (k === 0 ? 2 : 0) * s;
            g.moveTo(bx - 2.6 * s, by - 3 * s);
            g.quadraticCurveTo(bx - 3.4 * s, by + 3.6 * s, bx - 3.2 * s, by + 4.6 * s);
            g.lineTo(bx + 3.2 * s, by + 4.6 * s);
            g.quadraticCurveTo(bx + 3.4 * s, by + 3.6 * s, bx + 2.6 * s, by - 3 * s);
            g.closePath();
          });
        break;
      case 3: // daisy: many thin rays
        ring(12, 5.4, (a, px, py) => shape(() => g.ellipse(px, py, 3.6 * s, 1.2 * s, a, 0, Math.PI * 2)));
        break;
      case 4: // heather: a cluster of small beads
        ring(7, 4.2, (_a, px, py) => shape(() => g.arc(px, py, 1.9 * s, 0, Math.PI * 2)));
        shape(() => g.arc(x, y - 7 * s, 1.7 * s, 0, Math.PI * 2));
        break;
      default: // marigold: pointed rays
        ring(8, 3, (a, px, py) =>
          shape(() => {
            g.moveTo(px + Math.cos(a + 1.6) * 2.2 * s, py + Math.sin(a + 1.6) * 2.2 * s);
            g.lineTo(px + Math.cos(a) * 5.6 * s, py + Math.sin(a) * 5.6 * s);
            g.lineTo(px + Math.cos(a - 1.6) * 2.2 * s, py + Math.sin(a - 1.6) * 2.2 * s);
            g.closePath();
          }),
        );
    }
  }
  /** a wreath of twelve, in an order of its own */

  private static newWreath(n = RULE_NEED.wreath ?? 10, colours = Game.BLOOMS.length) {
    const seq: number[] = [];
    while (seq.length < n) {
      const c = Math.floor(Math.random() * colours);
      if (c !== seq[seq.length - 1]) seq.push(c);
    }
    return { seq, got: 0, slideT: -9, shake: 0 };
  }

  /* --- the leaves: now and then a gust crosses the road with leaves in it --- */
  private leaves: Leaf[] = [];
  private gust = { next: 10, until: 0, dir: 1 };
  private shower = { next: 30, from: -99, until: -99 };
  /** how hard the shower falls now (0–0.75), easing in and out */
  private showerK() {
    const s = this.shower;
    if (this.runT < s.from || this.runT > s.until) return 0;
    return 0.75 * Math.min(1, (this.runT - s.from) / 3, (s.until - this.runT) / 3);
  }
  private leafStep(dt: number) {
    const r = Math.random;
    if (this.o.settings.calm) {
      this.leaves = [];
      return;
    }
    if (this.runT >= this.gust.next) {
      this.gust.next = this.runT + 16 + r() * 22;
      this.gust.until = this.runT + 5 + r() * 4;
      this.gust.dir = r() < 0.5 ? -1 : 1;
    }
    // a shower now and then on the open ride and the hunt, green lands too
    if ((this.mode === "endless" || this.mode === "extreme") && this.runT >= this.shower.next) {
      this.shower.from = this.runT;
      this.shower.until = this.runT + 18 + r() * 14;
      this.shower.next = this.shower.until + 40 + r() * 50;
    }
    // in a gust leaves come thick; otherwise one now and then drifts across on its own
    const gusting = this.runT < this.gust.until;
    // where the chapter has its own weather, the wind carries nothing else
    const air = this.ownLand(this.y)?.weather;
    if (r() < dt * (air && air !== "leaves" ? 0 : gusting ? 7 : 0.8)) {
      if (!gusting) this.gust.dir = this.gust.dir || 1;
      const side = -this.gust.dir;
      const l = this.landAtY(this.y);
      const cols = air ? ["#e09a38", "#c05a28", "#e8c45a"] : l === 0 ? ["#7a6a4a", "#5a5040", "#8a7a5a"] : l === 3 ? ["#ffc4d8", "#8ae05a", "#ffe46a"] : ["#e8a030", "#d05a2a", "#c8c040", "#7ab040"];
      this.leaves.push({
        x: this.x + side * (this.W / 2 + 20) * (0.8 + r() * 0.4),
        y: this.y - this.PY + r() * (VIEW_H * 0.8),
        vx: this.gust.dir * (gusting ? 90 + r() * 70 : 35 + r() * 30), vy: 10 + r() * 30, rot: r() * 6, c: cols[Math.floor(r() * cols.length)],
      });
    }
    for (const l of this.leaves) {
      l.x += l.vx * dt;
      l.y += (l.vy + this.speed * 0.15) * dt + Math.sin(this.t * 3 + l.rot) * 0.6;
      l.rot += dt * 3;
    }
    this.leaves = this.leaves.filter((l) => Math.abs(l.x - this.x) < this.W && l.y > this.y - this.PY - 40 && l.y < this.y + VIEW_H);
  }
  /* --- the sense of speed: earth and grass kicked up behind the hooves, always; speed lines only when it truly races --- */
  private dustStep(dt: number) {
    if (this.o.settings.calm || this.air > 0 || this.dead || this.finaleT) return;
    const r = Math.random;
    const k = Math.min(1.6, this.speed / 260);
    if (r() < dt * 16 * k) {
      const l = this.landAtY(this.y);
      const scar = this.cell(Math.floor(this.x / CELL), Math.floor(this.y / CELL)).scar;
      const own = this.ownLand(this.y);
      const cols = own && !scar ? [...own.look.specks, own.look.grass, own.look.ground[1]] : l === 0 || scar ? ["#5a5448", "#3e3a32", "#6a6458"] : ["#6a4a2a", "#4a3420", "#5a8a3a", "#7aa04a"];
      const side = r() < 0.5 ? -1 : 1;
      this.fx.push({
        x: this.x + side * (4 + r() * 6), y: this.y - 6,
        vx: side * (12 + r() * 30) + this.vx * 0.2, vy: -(30 + r() * 50) * k,
        life: 0.35 + r() * 0.3, c: cols[Math.floor(r() * cols.length)], r: 0.8 + r() * 1.3,
      });
    }
  }
  /** how hard it races now (0–1): the green road of a rune, the Colossus at her heels, the flight, the last ride */
  private rushK() {
    if (this.o.settings.calm || this.dead || this.finaleT) return 0;
    if (this.roadT > 0 || this.elkT > 0 || this.lunge > 0) return 1;
    if (this.lastRide) return 0.7;
    if (this.chapter && MEMORIES[this.chapter.i].rule === "flee") return 0.6;
    return 0;
  }
  private rushA = 0;
  private drawSpeedLines() {
    this.rushA += (this.rushK() - this.rushA) * 0.08;
    if (this.rushA < 0.03) return;
    const g = this.ctx;
    const W = this.W;
    g.save();
    g.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      // at the edges only, streaming up the screen (the land rushes past her)
      const left = i % 2 === 0;
      const lane = ((i * 37) % 100) / 100;
      const x = left ? lane * W * 0.17 : W - lane * W * 0.17;
      const len = 40 + ((i * 53) % 60);
      const y = VIEW_H - (((this.t * (900 + (i % 5) * 140) + i * 211) % (VIEW_H + len * 2)) - len);
      g.strokeStyle = `rgba(255,255,245,${(0.22 * this.rushA * (0.5 + lane)).toFixed(3)})`;
      g.lineWidth = 1.2 + (i % 3) * 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + len);
      g.stroke();
    }
    g.restore();
  }
  /** where a solid thing would hurt her: a dark footprint the size of what she can hit, and red when she is about to */
  private drawHitPrint(o: Obstacle) {
    if (o.kind === "pit" || o.kind === "ring" || o.kind === "log" || o.kind === "thorns" || o.kind === "arch" || o.kind === "cottage") return;
    const g = this.ctx;
    const x = this.sx(o.x);
    const y = this.sy(o.y);
    const rx = o.w / 2;
    const ry = Math.max(3, o.h / 2);
    g.fillStyle = "rgba(10,8,6,0.22)";
    g.beginPath();
    g.ellipse(x, y + 1, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    // just ahead of her and in her way: the edge of it flushes red, a breath before she would strike it
    const ahead = o.y - this.y;
    const gap = Math.abs(o.x - this.x) - (o.w / 2 + 12);
    if (!this.dead && ahead > -4 && ahead < 90 && gap < 14 && !(o.kind === "stone" && this.air > 0)) {
      const a = Math.max(0, Math.min(1, (90 - ahead) / 70)) * Math.max(0, Math.min(1, (14 - gap) / 14));
      g.strokeStyle = `rgba(255,70,60,${(0.85 * a).toFixed(3)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y + 1, rx + 2, ry + 1.5, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  private drawLeaves() {
    const g = this.ctx;
    for (const l of this.leaves) {
      g.save();
      g.translate(this.sx(l.x), this.sy(l.y));
      g.rotate(l.rot);
      g.scale(1, Math.cos(l.rot * 0.7));
      g.fillStyle = l.c;
      g.strokeStyle = "rgba(40,24,10,0.7)";
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(-7, 0);
      g.quadraticCurveTo(0, -6, 7, 0);
      g.quadraticCurveTo(0, 6, -7, 0);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(6, 0);
      g.stroke();
      g.restore();
    }
  }

  /* --- His eyes: the sheep are scattered over the hill and must be brought in; they dodge, and run --- */
  private putSheep(ch: { flock?: Sheep[] }, ahead: number) {
    const r = Math.random;
    const n = r() < 0.35 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const y = ahead + k * 40;
      const x = this.freeX(this.x + (r() - 0.5) * 340, y);
      this.clearArea((ox, oy) => Math.hypot(ox - x, oy - y) < 34, x - 44, x + 44, y - 44, y + 44, true);
      (ch.flock ??= []).push({ x, y, state: "graze", seed: Math.floor(r() * 99), ph: r() * 6, t: 0, dir: r() < 0.5 ? -1 : 1, turn: 0 });
    }
  }
  private herdStep(ch: { flock?: Sheep[]; herded?: number }, dt: number) {
    const f = ch.flock;
    if (!f) return;
    const r = Math.random;
    let idx = 0;
    for (const s of f) {
      s.t += dt;
      if (s.state === "caught") {
        // the caught ones trot along behind her
        idx++;
        // a little flock behind her, three abreast
        const row = Math.floor((idx - 1) / 3);
        const tx = this.x + (((idx - 1) % 3) - 1) * 20 + Math.sin(this.t * 2 + s.ph) * 6;
        const ty = this.y - 34 - row * 18;
        s.x += (tx - s.x) * Math.min(1, dt * 4);
        s.y += (ty - s.y) * Math.min(1, dt * 4);
        continue;
      }
      if (s.state === "lost" || s.state === "home") continue;
      const dx = s.x - this.x;
      const dy = s.y - this.y;
      const d = Math.hypot(dx, dy);
      if (s.state === "graze" && d < 150 && dy > -20) {
        s.state = "flee";
        s.t = 0;
        s.turn = 0.25;
        this.float(s.x, s.y - 30, "baa!", "#ffffff");
      }
      if (s.state === "flee") {
        // away down the road, almost as fast as she rides, and from side to side: harder the longer she chases
        const tired = Math.min(1, s.t / 4);
        s.vy = this.speed * (0.8 - tired * 0.35);
        s.turn -= dt;
        if (s.turn <= 0) {
          s.turn = 0.35 + r() * 0.45;
          // mostly away from her, now and then a sly turn the other way
          s.dir = Math.abs(dx) < 30 ? (r() < 0.5 ? -1 : 1) : r() < 0.75 ? Math.sign(dx) : -Math.sign(dx);
        }
        if (Math.abs(dx) > 230) s.dir = -Math.sign(dx);
        // a little slower to the side than she can steer: catchable, if she reads the dodge
        s.x += s.dir * 100 * dt;
        s.y += s.vy * dt;
        if (d > 340 && dy > 0) s.state = "graze";
      }
      if (d < 38) {
        s.state = "caught";
        ch.herded = (ch.herded ?? 0) + 1;
        sfx.pick();
        this.burst(s.x, s.y - 10, this.o.settings.calm ? 3 : 8, ["#ffffff", "#f4efe2"], 50);
        this.goalUp("herd", s.x, s.y);
      } else if (dy < -70) {
        s.state = "lost";
        if (ch !== this.may) this.float(s.x, s.y - 30, "gone", "#c8c0b0");
      }
    }
    ch.flock = f.filter((s) => s.state !== "lost" || s.y > this.y - this.PY - 60);
  }
  /* --- Her name: ogham stones in rows across the road; ride through the one that is the next letter --- */
  private nameStep(ch: Chapter, dt: number) {
    const o = ch.ogham;
    if (!o) return;
    const need = this.needOf(ch) ?? 14;
    const nm = nameAt(o.round);
    for (const st of o.row) st.t += dt;
    if (ch.goal >= need) return;
    // the row is on the road: ride through one of its stones
    const live = o.row.filter((st) => st.state === "stand");
    if (live.length) {
      const hit = this.air > 0 || this.warp || this.inv > 1.3 ? undefined : live.find((st) => Math.abs(st.x - this.x) < 30 * this.gateK(st) && Math.abs(st.y - this.y) < 13);
      if (hit) {
        for (const st of o.row) if (st !== hit) st.state = "dark";
        if (hit.ok) {
          hit.state = "right";
          hit.t = 0;
          sfx.whistle(o.letter);
          ch.goal++;
          o.letter++;
          o.flash = this.t;
          this.burst(hit.x, hit.y - 20, this.o.settings.calm ? 6 : 16, ["#eaffee", "#9affa8", "#3ec85a"], 60);
          this.float(hit.x, hit.y - 50, `${nm.shown[o.letter - 1]}`, "#c8ffd8");
          this.addFlow(1);
          this.warpTo("right", GATE_ROAD[(o.rode + (o.letter >= nm.letters.length && o.round >= 2 ? 99 : 0)) % GATE_ROAD.length] ?? 10, hit);
          o.rode++;
          if (o.letter >= nm.letters.length) {
            // the whole name: her motif, all of it
            o.round++;
            this.namesFound = Math.min(NAMES.length - 1, o.round);
            o.letter = 0;
            o.slips = 0;
            sfx.aine();
            // his name does not hold: it falls to dust; the others stay in the land as spring
            if (o.round === 1) {
              for (const st of o.row) this.burst(st.x, st.y - 24, this.o.settings.calm ? 8 : 26, ["#8e8a7e", "#5a5852", "#c8c0b0"], 70);
              sfx.crash();
            }
            this.say(nm.done, true);
          }
        } else {
          // it only looked like her: a false note, and a letter slips away
          hit.state = "wrong";
          hit.t = 0;
          o.wrongT = this.t;
          sfx.sour();
          this.failMark("not her name");
          o.slips++;
          const lose = o.slips >= 3 ? o.letter : Math.min(1, o.letter);
          o.letter -= lose;
          ch.goal = Math.max(0, ch.goal - lose);
          if (o.slips >= 3) {
            o.slips = 0;
            if (lose) this.say(`Three wrong gates: ${nm.name} begins again.`, true);
          } else this.say("The wrong gate. It opens in his own land, and he is there first.", true);
          this.warpTo("wrong", this.chapterAtY(this.y), hit);
        }
        o.next = this.t + 1.9;
      } else if (live.every((st) => st.y < this.y - 30)) {
        // passed by without choosing: the row goes dark, and another comes for the same letter
        for (const st of live) st.state = "left";
        o.next = this.t + 0.4;
      }
    }
    o.row = o.row.filter((st) => st.y > this.y - this.PY - 60);
    if (!o.row.some((st) => st.state === "stand") && this.t >= o.next && !this.holding && !this.warp) this.putNameRow(ch);
  }
  private putNameRow(ch: Chapter) {
    const o = ch.ogham!;
    const want = nameAt(o.round).letters[o.letter];
    const look = LOOKALIKE[want];
    // round 1: one stone that looks nothing like it; round 2: two, one of them close; round 3: three, the close ones among them
    const decoys = o.round === 0 ? [look[Math.floor(Math.random() * 2)]] : o.round === 1 ? [look[Math.floor(Math.random() * 2)], look[2 + Math.floor(Math.random() * 2)]] : [look[2], look[3], look[Math.floor(Math.random() * 2)]];
    // four abreast have no room on a phone held upright
    if (this.W < 480 && decoys.length > 2) decoys.shift();
    const ls = [want, ...decoys].sort(() => Math.random() - 0.5);
    const gap = Math.min(ls.length >= 4 ? 104 : 118, (this.W - 70) / ls.length);
    const say = nameAt(o.round).shown[o.letter];
    let y = this.y + (VIEW_H - this.PY) + 60;
    // in the snow the gates sometimes stand behind the ice: she must choose before she is on it
    if (this.ownLand(y)?.look.snow && !this.bogs.length && Math.random() < 0.6) {
      this.putBog();
      const b = this.bogs[this.bogs.length - 1];
      if (b) y = b.y1 + 90;
    }
    this.blights = this.blights.filter((b) => b.y + b.max * 1.3 < y - 150 || b.broken);
    this.openWay(this.x, gap * (ls.length / 2) + 60, y - 190, y + 150);
    this.trunks = this.trunks.filter((t) => t === this.onLog || t.y1 < y - 120);
    this.leans = this.leans.filter((l) => l.y < y - 120);
    ls.forEach((l, k) => {
      const x = this.x + (k - (ls.length - 1) / 2) * gap + (Math.random() - 0.5) * 10;
      const ok = l === want;
      // the last letter of a name: its gate is already closing
      o.row.push({ x, y: y + (k % 2) * 26, l, ok, state: "stand", t: 0, shown: ok ? say : l, shuts: ok && o.letter === nameAt(o.round).letters.length - 1 });
    });
    this.hear(`Gates ahead, from the left: ${ls.map((l) => (l === want ? say : l)).join(", ")}. You want ${say}.`);
    if (!this.o.seenKinds.includes("nightgate")) {
      this.o.seenKinds.push("nightgate");
      this.say(`Gates in the ground, each with a letter over it. Ride into the one marked ${say}. Jump over the others, or let him fall in.`, true);
    }
  }

  /* ---------------- the gates of the night: rings in the ground, and where they lead ---------------- */

  /** on her way through a gate: she sinks, the land changes behind the closed eye of it, she comes out */
  private warp: { t: number; kind: "right" | "wrong" | "safe"; land: number; x: number; y: number; turned?: boolean } | null = null;
  /** the gate she came out of, standing behind her */
  private exit: { x: number; y: number; t: number } | null = null;
  private lone: NameStone | null = null;
  private loneDone = false;
  private ringPic = new Map<boolean, Spr>();
  private platePic: Spr | null = null;
  /** how far open a gate is (the last one of a name closes as she comes) */
  private gateK(st: NameStone) {
    return st.shuts && st.state === "stand" ? Math.max(0.5, Math.min(1, 0.42 + (st.y - this.y) / 420)) : 1;
  }
  private warpTo(kind: "right" | "wrong" | "safe", land: number, at: { x: number; y: number }) {
    this.warp = { t: 0, kind, land, x: at.x, y: at.y };
    this.grab = null;
    this.onLog = null;
    this.prompt = null;
    // the land beyond is painted while the eye is closing
    if (land >= 0) this.nightOf(land);
    sfx.gateIn(kind === "wrong");
  }
  private warpStep(dt: number) {
    if (this.exit) {
      this.exit.t += dt;
      if (this.exit.y < this.y - this.PY - 220) this.exit = null;
    }
    const w = this.warp;
    if (!w) return;
    w.t += dt;
    if (!w.turned) {
      this.x += (w.x - this.x) * Math.min(1, dt * 14);
      if (w.t < 0.38) return;
      w.turned = true;
      this.throughGate(w);
      return;
    }
    if (w.t > 0.95) this.warp = null;
  }
  /** the other side: another land of the night, laid out new, and nobody on her track */
  private throughGate(w: { kind: "right" | "wrong" | "safe"; land: number }) {
    this.seed = (Math.random() * 1e9) | 0;
    this.woods = new Woods(this.seed, this.woodK);
    this.cells.clear();
    if (w.land >= 0) this.turns = [{ y: -1e9, i: w.land }];
    this.blights = [];
    this.bogs = [];
    this.scratches = [];
    this.trunks = [];
    this.leans = [];
    this.cracks = [];
    this.sheds = [];
    this.hoofs = [];
    this.wilds = [];
    this.shades = [];
    this.stones = [];
    this.burnt = [];
    this.ways = [];
    this.trail = [];
    this.trees = [];
    this.fx = [];
    this.extra = [];
    this.lone = null;
    if (this.chapter?.ogham) this.chapter.ogham.row = [];
    if (this.chapter?.ribbon) this.chapter.ribbon.cleared = this.y;
    this.vx = 0;
    this.camX = this.x;
    this.air = 0;
    this.inv = Math.max(this.inv, 1.1);
    this.exit = { x: this.x, y: this.y - 14, t: 0 };
    this.nextMoveM = Math.max(this.nextMoveM, this.metres + 50);
    this.iceAtM = this.metres + 90;
    this.openWay(this.x, 150, this.y - 330, this.y + 300);
    // whatever hunted her stands at a closed gate, somewhere else
    const his = this.monsters.find((q) => this.hunting(q) || q.state === "emerge");
    for (const q of this.monsters) q.state = "gone";
    this.monsters = [];
    this.spits = [];
    this.respawn = w.kind === "safe" ? 8 : 2.6;
    sfx.gateOut();
    if (!this.o.settings.calm) this.burst(this.x, this.y - 20, 26, ["#d8fff0", "#8ff0d0", "#ffe9b0"], 150);
    if (w.kind === "wrong") {
      // his own land, and he is there before her
      const side = Math.random() < 0.5 ? -1 : 1;
      const max = 250 * Math.min(1, 0.55 + this.W / 2000);
      const hx = this.x + side * 120;
      const hy = this.y + 215;
      this.blights.push({ x: hx, y: hy, R: max * 0.9, max, seed: Math.random() * 90 + 1, heal: 0 });
      this.clearArea((ox, oy) => Math.hypot(ox - hx, oy - hy) < 80, hx - 90, hx + 90, hy - 90, hy + 90, true);
      this.blightAtM = this.metres + 200;
      const kn = his ? null : this.kingNow();
      const type = his?.type ?? kn?.type;
      if (type) {
        this.spawnMonster(this.x - side * 74, this.y + 250, false, type);
        const q = this.monsters[this.monsters.length - 1];
        q.form = his?.form ?? kn?.form ?? q.form;
        // he only turns round once she is past him
        q.state = "stunned";
        q.timer = 2.7;
        q.cool = 3;
      }
    } else if (this.chapter?.ogham && this.chapter.ogham.rode >= 2 && this.chapter.goal < (this.needOf(this.chapter) ?? 14) && Math.random() < 0.45) {
      // the trick: right behind the gate another one lies open, and it is the wrong one
      const l = "MHQF"[Math.floor(Math.random() * 4)];
      this.chapter.ogham.row.push({ x: this.x + (Math.random() - 0.5) * 24, y: this.y + 235, l, ok: false, state: "stand", t: 0, shown: l });
      this.float(this.x, this.y - 96, "not the next one!", "#ffd0a0");
      this.hear(`Another gate right ahead, and it is the wrong one: ${l}. Round it, or over it.`);
    }
  }
  /** one quiet gate at dusk, to learn what they are: he loses her, and nothing is asked */
  private loneStep(ch: Chapter) {
    if (ch.i !== 0 || ch.close) return;
    if (!this.loneDone && !this.lone && this.metres - ch.startM > 330 && !this.blights.some((b) => b.y > this.y + 100) && !this.stones.some((s) => s.y > this.y - 100) && !this.moveIn(this.y + 150, this.y + VIEW_H + 200)) {
      this.loneDone = true;
      const y = this.y + (VIEW_H - this.PY) + 70;
      const x = ch.ribbon ? this.ribbonX(ch.ribbon, y) : this.x;
      this.openWay(x, 90, y - 170, y + 110);
      this.lone = { x, y, l: "A", ok: true, state: "stand", t: 0, shown: "Á", safe: true };
      this.say("A gate in the ground, with her sign over it. Ride in, and he loses you.", true);
    }
    const st = this.lone;
    if (!st) return;
    st.t += 1 / 60;
    if (st.state === "stand" && this.air <= 0 && !this.warp && Math.abs(st.x - this.x) < 32 && Math.abs(st.y - this.y) < 14) {
      st.state = "right";
      sfx.aine(true);
      this.addFlow(1);
      this.warpTo("safe", 0, st);
      this.hear("Through the gate. He has lost your track.");
    } else if (st.y < this.y - 30 && st.state === "stand") st.state = "left";
    if (st.y < this.y - this.PY - 80) this.lone = null;
  }

  /* ---------------- how she gets away: what the land gives her to run with ---------------- */

  private trunks: Trunk[] = [];
  private leans: Lean[] = [];
  private cracks: Crack[] = [];
  private sheds: Shed[] = [];
  /** flowers that come up where she runs well */
  private hoofs: { x: number; y: number; t: number; c: number }[] = [];
  private hoofY = 0;
  private onLog: Trunk | null = null;
  private logOut = 0;
  private perch = 0;
  private kicks = 0;
  private kickT = 0;
  private kickV = 0;
  /** 0 to 5: every move adds to it, a crash takes it all */
  private flow = 0;
  private flowT = -9;
  private nearT = -9;
  private nextMoveM = 70;
  private moveN = 0;
  private trunkPic = new Map<boolean, Spr>();
  private leanPic = new Map<boolean, Spr>();
  /** the story and May Morning have the moves of the land; the Wild Hunt has its weapons */
  private get moving() {
    return (this.mode === "mission" || this.mode === "extreme") && !this.o.showcase && !this.epi && !this.finaleT;
  }
  private addFlow(n: number) {
    if (!this.moving) return;
    const was = Math.floor(this.flow);
    this.flow = Math.min(5, this.flow + n);
    this.flowT = this.t;
    if (Math.floor(this.flow) > was) sfx.flow(Math.floor(this.flow));
    if (this.flow >= 5 && was < 5) {
      this.float(this.x, this.y - 74, "in full flow", "#d8ffb0");
      this.hear("In full flow.");
    }
  }
  /** the first time, a move says what it did */
  private learnt(id: string, text: string) {
    if (this.o.seenKinds.includes(id)) return;
    this.o.seenKinds.push(id);
    this.say(text, true);
  }
  private landed() {
    this.kicks = 0;
    if (this.moving && this.onIce(this.x, this.y)) {
      this.cracks.push({ x: this.x, y: this.y, t: this.t, seed: Math.random() });
      sfx.crack();
      this.learnt("crack", "The ice cracks where you come down. Whoever steps on it next goes through.");
    }
  }
  /** she meets a tree in the air: off it, sideways and on */
  private kickOff(o: { x: number; y: number; kicked?: number; id: number }) {
    const steer = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) || Math.sign(this.steerAxis ?? 0);
    const dir = Math.abs(this.x - o.x) > 3 ? Math.sign(this.x - o.x) : steer || (o.id % 2 ? 1 : -1);
    o.kicked = this.t;
    this.kicks++;
    this.kickT = 0.24;
    this.kickV = dir * 265;
    this.airDur = this.air = 0.5;
    this.addFlow(1);
    this.sheds.push({ x: o.x, y: o.y, t: this.t });
    const snow = this.ownLand(o.y)?.look.snow;
    const calm = this.o.settings.calm;
    const c = snow ? ["#ffffff", "#e2ecf8", "#c8d8ea"] : this.mode === "extreme" ? ["#f4b8c8", "#ffe0e8", "#9ab85a"] : ["#a8a04e", "#c8a04a", "#7c8a4e"];
    this.burst(o.x, o.y - 46, calm ? 8 : 26, c, 95);
    if (!calm) this.shake = Math.max(this.shake, 0.08);
    sfx.kick(snow ? 1 : 0);
    this.learnt("kick", snow ? "Off the trunk! And the snow comes down on whoever is behind you." : "Off the trunk! Jump at a tree and you kick away from it. What falls out of it holds him up.");
  }
  /** does a trunk or a dead tree lie between these two lines */
  private moveIn(y0: number, y1: number) {
    return this.trunks.some((t) => t.y1 > y0 && t.y0 < y1) || this.leans.some((l) => l.y > y0 && l.y < y1);
  }
  private leaveLog() {
    if (this.onLog) this.onLog.used = true;
    this.onLog = null;
    this.logOut = 0;
  }
  private movesStep(dt: number, dy: number, steer: number) {
    if (this.perch > 0.01 || this.onLog) this.perch += ((this.onLog ? 1 : 0) - this.perch) * Math.min(1, dt * 14);
    setMusicFlow(this.flow / 5);
    if (!this.moving || this.warp) return;
    if (this.t - this.flowT > MOVES.hold) this.flow = Math.max(0, this.flow - MOVES.fade * dt);
    const back = this.y - this.PY - 60;
    // along the trunk
    for (const t of this.trunks) {
      if (this.onLog === t) {
        this.x += (t.x - this.x) * Math.min(1, dt * 12);
        // held to one side for a moment, she jumps down
        this.logOut = Math.abs(steer) > 0.4 ? this.logOut + dt : 0;
        if (this.logOut > 0.26) {
          this.leaveLog();
          this.kickV = Math.sign(steer) * 190;
          this.kickT = 0.16;
          this.airDur = this.air = 0.3;
        } else if (this.y > t.y1 - 12) {
          this.leaveLog();
          this.airDur = this.air = 0.62;
          this.addFlow(1);
          sfx.jump();
        }
        continue;
      }
      if (t.used || this.y < t.y0 - 8 || this.y > t.y1 - 24 || Math.abs(this.x - t.x) > 23) continue;
      if (this.air > 0) {
        // she comes down on it
        if (this.y < t.y0 + 4 || (this.air > this.airDur * 0.62 && this.y < t.y0 + 60)) continue;
        this.air = 0;
        this.kicks = 0;
        this.onLog = t;
        this.logOut = 0;
        this.addFlow(1);
        sfx.kick(0);
        this.learnt("trunk", "Along the trunk! You are faster up here, and he has to go round.");
      } else if (this.y < t.y0 + 12 && this.elkT <= 0 && this.roadT <= 0) {
        this.x = t.x + (this.x < t.x ? -27 : 27);
        this.hurt("You hit the roots of a fallen trunk");
        if (this.dead) return;
      } else {
        // against its side she only slides along
        this.x = t.x + (this.x < t.x ? -24 : 24);
        this.vx = 0;
      }
    }
    // the dead trees
    for (const l of this.leans) {
      if (l.state === "fall" && (l.t += dt) > 0.46) {
        l.state = "down";
        l.t = 0;
        if (!this.o.settings.calm && Math.abs(l.y - this.y) < 300) this.shake = Math.max(this.shake, 0.16);
        this.burst(l.x + l.side * 60, l.y, this.o.settings.calm ? 6 : 18, ["#8a6a50", "#c8a878", "#5a4238"], 80);
        sfx.crash();
      }
      if (l.state !== "stand" || Math.abs(l.y - this.y) > 16 || Math.abs(l.x - this.x) > 36) continue;
      if (this.air > 0) {
        l.state = "fall";
        l.t = 0;
        l.side = Math.sign(this.x - l.x) || 1;
        this.kickOff({ x: l.x, y: l.y, id: l.id });
        this.sheds.pop();
        sfx.timber();
        this.float(l.x, l.y - 90, "timber!", "#ffe9b0");
        this.learnt("lean", "Timber! It comes down across the road behind you.");
      } else if (Math.abs(l.x - this.x) < 14 && Math.abs(l.y - this.y) < 8) {
        this.hurt("You hit a tree");
        if (this.dead) return;
      }
    }
    // so close that it brushes her
    if (this.air <= 0 && !this.onLog && this.inv <= 0 && this.t - this.nearT > 0.5)
      for (const c of this.near(this.x, this.y, 1, 0))
        for (const o of c.obs) {
          if (o.dead || o.near || o.cleared || (o.kind !== "tree" && o.kind !== "boulder" && o.kind !== "menhir")) continue;
          if (o.y > this.y || o.y <= this.y - dy) continue;
          const gap = Math.abs(o.x - this.x) - o.w / 2 - 7;
          if (gap < 0 || gap > 9) continue;
          o.near = true;
          this.nearT = this.t;
          this.addFlow(0.5);
          const s = Math.sign(o.x - this.x);
          sfx.swish(s * 0.5);
          if (!this.o.settings.calm) this.burst(this.x + s * 10, this.y - 12, 5, ["#ffffff", "#e8f0d0"], 55);
          this.learnt("near", "That close! Every near miss makes you a little faster.");
        }
    // where she runs well, flowers come up
    if (this.flow >= 3 && this.air <= 0 && !this.onLog && this.y - this.hoofY > 24 && !this.inBog(this.x, this.y) && this.sickAt(this.x, this.y) < 0) {
      this.hoofY = this.y;
      this.hoofs.push({ x: this.x + (this.hoofs.length % 2 ? 7 : -7), y: this.y, t: this.t, c: this.hoofs.length % 4 });
    }
    this.trunks = this.trunks.filter((t) => t.y1 > back - 80);
    this.leans = this.leans.filter((l) => l.y > back - 80);
    this.cracks = this.cracks.filter((c) => c.y > back);
    this.sheds = this.sheds.filter((c) => c.y > back && this.t - c.t < 3);
    this.hoofs = this.hoofs.filter((c) => c.y > back);
    if (this.chapter) this.loneStep(this.chapter);
    this.putMove();
  }
  /** a trunk or a dead tree is laid out ahead, now one and now the other */
  private putMove() {
    if (this.metres < this.nextMoveM) return;
    const i = this.chapter?.i ?? -1;
    const wait = (m: number) => void (this.nextMoveM = this.metres + m);
    if (this.mode === "mission" && (!this.chapter || this.chapter.close || i === 1 || i === 11)) return wait(20);
    const y = this.y + (VIEW_H - this.PY) + 90;
    const y1 = y + MOVES.trunk;
    const in_ = (a: number, b = a) => b > y - 170 && a < y1 + 110;
    if (
      this.vision || this.elk || this.lone || this.chapter?.ogham?.row.some((s) => s.state === "stand") || this.blights.some((b) => !b.broken && in_(b.y - b.max, b.y + b.max)) || this.bogs.some((b) => in_(b.y0, b.y1)) ||
      this.stones.some((s) => in_(s.y)) || this.ways.some((s) => in_(s.y)) || this.gates.some((s) => in_(s.y)) || this.seas.some((s) => in_(s.y0, s.y1)) || this.fords.some((f) => in_(f.y0, f.y1))
    ) return wait(9);
    const trunk = this.moveN++ % 2 === 0;
    const side = Math.random() < 0.5 ? -1 : 1;
    const r = this.chapter?.ribbon;
    const x = (r ? this.ribbonX(r, y) : this.x) + side * (r ? 56 : 22 + Math.random() * 60);
    if (trunk) {
      this.openWay(x, 72, y - 130, y1 + 90);
      this.trunks.push({ id: this.nextId++, x, y0: y, y1 });
      if (!this.o.seenKinds.includes("trunk")) this.showPrompt("trunk", "Jump on to the trunk", { sub: "and run along it: you are faster up there", for: 4.5, below: true });
    } else {
      this.openWay(x, 64, y - 110, y + 60);
      this.leans.push({ id: this.nextId++, x, y, side, state: "stand", t: 0 });
      if (!this.o.seenKinds.includes("lean")) this.showPrompt("lean", "A tree half cut through", { sub: "Jump at it, and it falls behind you", for: 4.5, below: true });
    }
    // no flower or light under them
    for (const b of [...(this.chapter?.blooms ?? []), ...(this.may?.blooms ?? [])]) if (Math.abs(b.x - x) < 40 && b.y > y - 30 && b.y < (trunk ? y1 + 20 : y + 30)) b.x += side * -58;
    wait(MOVES.every[0] + Math.random() * (MOVES.every[1] - MOVES.every[0]) + (trunk ? 25 : 0));
  }
  private tricks = new Map<string, number>();
  private get hunter() {
    return HUNTER[this.chapter?.i ?? -1] ?? HUNTER[0];
  }
  /** what she left behind her, against whoever follows. True when it stops him */
  private movesHit(q: Monster) {
    if (!this.moving || !this.hunting(q)) return false;
    const stop = (secs: number, say: string, colours: string[]) => {
      q.state = "stunned";
      // he learns: the same trick holds him shorter every time (a new hour, and he has forgotten)
      const key = `${this.chapter?.i ?? -1}|${say}`;
      const n = this.tricks.get(key) ?? 0;
      this.tricks.set(key, n + 1);
      q.timer = secs * Math.max(LEARNS.least, LEARNS.by ** n);
      q.vx = 0;
      q.cool = Math.max(q.cool, 1.5);
      this.stats.crashed++;
      this.burst(q.x, q.y - 18, this.o.settings.calm ? 6 : 20, colours, 90);
      this.float(q.x, q.y - 84, say, "#e6ffd0");
      this.hear(`${cap(this.nameOf(q))}: ${say}.`);
      return true;
    };
    const big = q.type === "colossus" ? 0.5 : 1;
    for (const s of this.sheds) {
      if (s.hit || this.t - s.t < 0.2 || Math.abs(q.x - s.x) > 48 || q.y < s.y - 26 || q.y > s.y + 58) continue;
      s.hit = true;
      sfx.crash();
      return stop(1.1 * big, "he sees nothing", this.ownLand(s.y)?.look.snow ? ["#ffffff", "#dfeaf6"] : ["#a8a04e", "#7c8a4e", "#c8a04a"]);
    }
    for (const l of this.leans) {
      if (l.hit || l.state === "stand" || Math.abs(q.y - l.y) > 14) continue;
      const d = (q.x - l.x) * l.side;
      if (d < -16 || d > 128) continue;
      l.hit = true;
      sfx.crash();
      return stop(2.4 * big, "the tree has him", ["#8a6a50", "#c8a878"]);
    }
    for (const t of this.trunks) {
      if (t.hit || Math.abs(q.x - t.x) > 26 || Math.abs(q.y - t.y0) > 12) continue;
      t.hit = true;
      const r = stop(0.9 * big, "he runs into the roots", ["#8a6a50", "#5a4238"]);
      q.x = t.x + (q.x < t.x ? -34 : 34);
      sfx.crash();
      return r;
    }
    for (const c of this.cracks) {
      if (c.broken !== undefined || this.t - c.t < 0.3 || Math.hypot(q.x - c.x, (q.y - c.y) * 1.5) > 40) continue;
      c.broken = this.t;
      q.x = c.x;
      q.y = c.y + 4;
      sfx.splash();
      sfx.crack();
      return stop(3 * big, "through the ice", ["#ffffff", "#8ab0d8", "#cfe0f2"]);
    }
    const row = [...(this.chapter?.ogham?.row ?? []), ...(this.lone ? [this.lone] : [])];
    for (const st of row) {
      if (q.type === "colossus" || (st.state !== "stand" && st.state !== "left") || Math.abs(q.x - st.x) > 34 || Math.abs(q.y - st.y) > 16) continue;
      st.state = "dark";
      st.t = 0;
      q.state = "gone";
      this.respawn = 8;
      this.stats.crashed++;
      this.addFlow(1);
      this.burst(st.x, st.y - 10, this.o.settings.calm ? 8 : 34, ["#d8fff0", "#8ff0d0", "#ffffff"], 120);
      sfx.gateIn();
      this.float(st.x, st.y - 80, "he fell through", "#d8fff0");
      this.hear("He fell through the gate. For a while you are alone.");
      return true;
    }
    return false;
  }
  private drawMovesGround() {
    const g = this.ctx;
    for (const h of this.hoofs) {
      const k = Math.min(1, (this.t - h.t) / 0.4);
      const x = this.sx(h.x), y = this.sy(h.y);
      g.strokeStyle = "#5f8a3c";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 1, y - 7 * k);
      g.stroke();
      g.fillStyle = ["#ffffff", "#ffd34a", "#f4a8c0", "#c8b0f0"][h.c];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        g.beginPath();
        g.arc(x + 1 + Math.cos(a) * 2.6 * k, y - 8 * k + Math.sin(a) * 2.2 * k, 1.9 * k, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = h.c === 1 ? "#b8702a" : "#ffd34a";
      g.beginPath();
      g.arc(x + 1, y - 8 * k, 1.4 * k, 0, Math.PI * 2);
      g.fill();
    }
    for (const c of this.cracks) drawCrack(g, c, this.sx(c.x), this.sy(c.y), this.o.settings.calm && c.broken === undefined ? c.t + 1 : this.t);
  }
  private drawTrunk(t: Trunk) {
    const snow = !!this.ownLand(t.y0)?.look.snow;
    let s = this.trunkPic.get(snow);
    if (!s) this.trunkPic.set(snow, (s = trunkArt(this.S, snow)));
    this.put(s, this.sx(t.x), this.sy(t.y0));
  }
  private drawLean(l: Lean) {
    const g = this.ctx;
    const snow = !!this.ownLand(l.y)?.look.snow;
    let s = this.leanPic.get(snow);
    if (!s) this.leanPic.set(snow, (s = leanArt(this.S, snow)));
    const k = l.state === "stand" ? 0 : l.state === "down" ? 1 : Math.min(1, l.t / 0.46) ** 2;
    g.save();
    g.translate(this.sx(l.x), this.sy(l.y) + 4);
    g.fillStyle = "rgba(24,14,36,0.28)";
    g.beginPath();
    g.ellipse(l.side * 50 * k, 3, 18 + 46 * k, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.scale(l.side, 1);
    g.rotate(0.2 + (1.5 - 0.2) * k);
    this.put(s, 0, 0);
    g.restore();
  }
  private gateArtOf(snow: boolean) {
    let s = this.ringPic.get(snow);
    if (!s) this.ringPic.set(snow, (s = ringArt(this.S, snow)));
    return s;
  }
  /** the gate she came out of: it stands, open downwards, and the light runs out of it */
  private drawExit() {
    const e = this.exit!;
    const h = this.hourAt(e.y) ?? HOURS[10];
    const x = this.sx(e.x), y = this.sy(e.y);
    const a = this.gateOf("", h);
    const g = this.ctx;
    const k = Math.max(0, 1 - e.t / 2.4);
    g.save();
    g.translate(x, y);
    g.scale(0.5, 0.62);
    if (k > 0) {
      const gr = g.createLinearGradient(0, -130, 0, 90);
      gr.addColorStop(0, `rgba(150,240,210,${(0.75 * k).toFixed(2)})`);
      gr.addColorStop(1, "rgba(150,240,210,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(-72, -118);
      g.lineTo(72, -118);
      g.lineTo(130, 90);
      g.lineTo(-130, 90);
      g.fill();
    }
    this.put(a.post[0], -GATE.half * 0.62, 0);
    this.put(a.post[1], GATE.half * 0.62, 0);
    g.scale(0.62, 1);
    this.put(a.lintel, 0, 0);
    g.restore();
  }
  /** the closing and opening eye of a gate, over everything */
  private drawWarp() {
    const w = this.warp;
    if (!w) return;
    const g = this.ctx;
    const W = this.W;
    const k = w.t < 0.38 ? w.t / 0.38 : Math.max(0, 1 - (w.t - 0.42) / 0.5);
    if (this.o.settings.calm) {
      g.fillStyle = `rgba(14,10,30,${Math.min(1, k * 1.25).toFixed(3)})`;
      g.fillRect(0, 0, W, VIEW_H);
      return;
    }
    const x = this.sx(this.x), y = this.PY - 8;
    const R = Math.hypot(W, VIEW_H) * (1 - k) ** 1.7;
    g.save();
    g.fillStyle = w.kind === "wrong" ? "#170b1c" : "#0e0a1e";
    g.beginPath();
    g.rect(0, 0, W, VIEW_H);
    g.arc(x, y, Math.max(0.1, R), 0, Math.PI * 2, true);
    g.fill();
    const rgb = w.kind === "wrong" ? "255,110,100" : "150,240,210";
    g.lineCap = "round";
    for (let q = 0; q < 5; q++) {
      g.strokeStyle = `rgba(${rgb},${(0.85 - q * 0.15).toFixed(2)})`;
      g.lineWidth = 5 - q * 0.8;
      const a = this.t * 7 + q * 1.26;
      g.beginPath();
      g.arc(x, y, R + 6 + q * 13, a, a + 2.4 - q * 0.25);
      g.stroke();
    }
    g.restore();
  }
  private drawNameStone(st: NameStone) {
    const g = this.ctx;
    const x = this.sx(st.x);
    const y = this.sy(st.y);
    if (y < -80 || y > VIEW_H + 90) return;
    const calm = this.o.settings.calm;
    const shut = st.state === "dark" || st.state === "right" || st.state === "wrong";
    const rgb = st.state === "wrong" ? "255,110,100" : "150,240,210";
    const open = shut ? Math.max(0, 1 - st.t * 3) : this.gateK(st);
    this.put(this.gateArtOf(!!this.ownLand(st.y)?.look.snow), x, y);
    if (open > 0.02) {
      this.glow(x, y - 6, 62, rgb, 0.42 * open);
      drawWell(g, x, y, open, calm ? 0.4 : this.t, 1, rgb);
    }
    if (st.state === "dark") return;
    // its letter hangs over it, on a stone
    const by = y - 62 + (calm ? 0 : Math.sin(this.t * 2 + st.x) * 2.4);
    const near = this.y > st.y - 100 && this.y < st.y && Math.abs(this.x - st.x) < 40;
    g.save();
    if (st.state === "left" || near) g.globalAlpha = 0.5;
    g.strokeStyle = `rgba(${rgb},0.5)`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, by + 22);
    g.lineTo(x, y - RING.ry * 0.4);
    g.stroke();
    if (st.state === "stand" && st.ok) this.glow(x, by, 52, "255,236,170", 0.7 * this.peakK("hush"));
    this.platePic ??= plateArt(this.S);
    this.put(this.platePic, x, by);
    const c = st.state === "right" ? "#c8ffd8" : st.state === "wrong" ? "#ffb0b0" : "#fff4d8";
    this.drawPiece(x - 13, by, OG[st.l], c, true, 0.74);
    g.fillStyle = c;
    // the same plain capitals as in the column: the old hand's H looks like a D
    g.font = "bold 25px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(st.shown ?? st.l, x + 12, by + 1);
    g.textBaseline = "alphabetic";
    g.restore();
  }
  /** the column on the right: her name in ogham and in letters, the one to find next lit */
  private drawNameColumn(ch: Chapter) {
    const o = ch.ogham;
    if (!o) return;
    const g = this.ctx;
    const w = 78;
    const x = this.W - w - 8;
    const y = 52;
    const N = nameAt(o.round);
    const rowH = Math.min(46, (VIEW_H - 150) / N.letters.length);
    g.save();
    g.fillStyle = "rgba(10,14,10,0.78)";
    g.strokeStyle = "rgba(160,220,170,0.6)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x, y, w, 30 + rowH * N.letters.length + 18, 10);
    g.fill();
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = "#c8ffd8";
    g.font = "600 12px Georgia, serif";
    g.fillText(o.round > 1 ? "HER NAME" : "A NAME", x + w / 2, y + 18);
    const wrong = this.t - o.wrongT < 0.5;
    N.letters.forEach((l, k) => {
      const cy = y + 30 + rowH * k + rowH / 2;
      const done = k < o.letter;
      const next = k === o.letter && (this.needOf(ch) ?? 14) > ch.goal;
      if (next) {
        g.fillStyle = wrong ? "rgba(255,80,80,0.25)" : `rgba(160,255,170,${(0.16 + 0.08 * Math.sin(this.t * 5)).toFixed(3)})`;
        g.fillRect(x + 4, cy - rowH / 2 + 2, w - 8, rowH - 4);
      }
      const c = done ? "#9affa8" : next ? "#ffffff" : "rgba(240,232,208,0.55)";
      this.drawPiece(x + 22, cy, OG[l], c, true, 0.55);
      g.fillStyle = c;
      g.font = `${next ? "bold " : ""}20px Georgia, serif`;
      g.fillText(N.shown[k], x + 56, cy + 7);
    });
    g.fillStyle = "rgba(220,230,210,0.85)";
    g.font = "11px Georgia, serif";
    g.fillText(`${Math.min(3, o.round + 1)} of 3`, x + w / 2, y + 30 + rowH * N.letters.length + 12);
    // the wrong gates so far: at the third the name begins again
    if (o.slips > 0) {
      g.fillStyle = "#ffb0a0";
      g.fillText(`${"✕".repeat(o.slips)}${"·".repeat(3 - o.slips)}`, x + w / 2, y + 30 + rowH * N.letters.length + 32);
    }
    g.restore();
  }
  private drawSheep(s: Sheep) {
    const g = this.ctx;
    const run = s.state === "flee" || s.state === "caught";
    const x = this.sx(s.x);
    const y = this.sy(s.y) + (run ? Math.abs(Math.sin(this.t * 12 + s.ph)) * -3 : Math.sin(this.t * 2 + s.ph) * 0.6);
    const flip = s.state === "flee" ? s.dir < 0 : s.ph > 3;
    g.save();
    g.translate(x, y);
    g.scale(flip ? -1.5 : 1.5, 1.5);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(0, 1, 12, 3.6, 0, 0, Math.PI * 2);
    g.fill();
    // legs, then the fleece in curls, then the black face
    const kick = run ? Math.sin(this.t * 14 + s.ph) * 2 : 0;
    g.strokeStyle = "#17130e";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(-6, -4);
    g.lineTo(-6 - kick, 0);
    g.moveTo(5, -4);
    g.lineTo(5 + kick, 0);
    g.stroke();
    g.fillStyle = "#f4efe2";
    g.lineWidth = 1.3;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(-7 + k * 2.8, -9 + ((k + s.seed) % 3) - 1, 4.6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.ellipse(0, -9, 9, 4.6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2a2420";
    g.beginPath();
    g.ellipse(10, -11, 3.4, 4.2, 0.4, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(11.4, -12, 0.9, 0, Math.PI * 2);
    g.fill();
    g.restore();
    if (s.state === "graze") this.bubble(x, y - 40, "?");
  }


  /* --- Her name: a wreath woven in the order the panel shows; a wrong flower, and it comes undone --- */
  private putBlooms(ch: WreathHost, ahead: number) {
    const w = ch.wreath;
    if (!w) return;
    const r = Math.random;
    // the one she needs is always among them, with two others
    const want = w.seq[Math.min(w.got, w.seq.length - 1)];
    const cols = [want];
    const pal = Math.max(...w.seq) + 1;
    while (cols.length < 3) {
      const c = r() < 0.3 && w.got + 1 < w.seq.length ? w.seq[w.got + 1] : Math.floor(r() * pal);
      if (!cols.includes(c)) cols.push(c);
    }
    cols.sort(() => r() - 0.5);
    const xs = [-1, 0, 1].map((k) => this.x + k * (90 + r() * 30) + (r() - 0.5) * 50);
    // never behind the words of a gate
    const gate = this.stones.find((g) => Math.abs(g.y - 60 - ahead) < 130);
    if (gate) ahead = gate.y + 60;
    cols.forEach((c, k) => {
      const x = this.freeX(xs[k], ahead + k * 26);
      const y = ahead + k * 26;
      this.clearArea((ox, oy) => Math.hypot(ox - x, oy - y) < 30, x - 40, x + 40, y - 40, y + 40, true);
      (ch.blooms ??= []).push({ x, y, c, got: 0, ph: r() * 6 });
    });
  }
  private wreathStep(ch: WreathHost, dt: number) {
    const w = ch.wreath;
    if (!w || !ch.blooms) return;
    if (w.shake > 0) w.shake -= dt;
    for (const b of ch.blooms) {
      if (b.got || Math.hypot(b.x - this.x, b.y - this.y) > 32) continue;
      b.got = this.t;
      if (w.got >= w.seq.length) {
        // the wreath is whole: a flower left on the road can no longer undo it
        this.burst(b.x, b.y - 10, this.o.settings.calm ? 3 : 8, [Game.BLOOMS[b.c].col, "#ffffff"], 50);
        continue;
      }
      if (b.c === w.seq[w.got]) {
        w.got++;
        w.slideT = this.t;
        ch.goal = w.got;
        sfx.seed();
        this.burst(b.x, b.y - 10, this.o.settings.calm ? 4 : 12, [Game.BLOOMS[b.c].col, "#ffffff", "#ffe46a"], 60);
        this.float(b.x, b.y - 34, w.got >= w.seq.length ? "✦ the wreath is whole" : `${Game.BLOOMS[b.c].name} · ${w.got} / ${w.seq.length}`, Game.BLOOMS[b.c].col);
        if (w.got >= w.seq.length) sfx.fanfare();
      } else {
        // the wrong colour: the wreath comes undone, and she begins it again
        b.wrong = true;
        w.shake = 0.5;
        sfx.hit();
        const lose = ch.lose ?? Infinity;
        if (w.got > 0 && lose < w.got) {
          // May Morning, the easy wreath: the last few flowers fall out, the rest holds
          w.got -= lose;
          this.say(`A ${Game.BLOOMS[b.c].name} does not belong there: ${lose} flowers fall out of the wreath.`, !this.night);
        } else {
          if (w.got > 0) this.say(`A ${Game.BLOOMS[b.c].name} does not belong there: the wreath comes undone.`, !this.night);
          w.got = 0;
        }
        w.slideT = -9;
        ch.goal = w.got;
      }
    }
    ch.blooms = ch.blooms.filter((b) => (b.got ? this.t - b.got < 0.6 : b.y > this.y - this.PY - 40));
  }
  /** a flower on the road: bright, glowing, so it shows from far off; taken, it springs up and is gone */
  private drawBloom(b: Bloom) {
    const g = this.ctx;
    const col = Game.BLOOMS[b.c].col;
    const k = b.got ? (this.t - b.got) / 0.6 : 0;
    const x = this.sx(b.x);
    const y = this.sy(b.y) - (b.got ? Math.sin(Math.min(1, k) * Math.PI) * 30 + k * 20 : 0);
    const pulse = 0.75 + 0.25 * Math.sin(this.t * 4 + b.ph);
    const rgb = `${parseInt(col.slice(1, 3), 16)},${parseInt(col.slice(3, 5), 16)},${parseInt(col.slice(5, 7), 16)}`;
    if (!b.got) {
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.beginPath();
      g.ellipse(x, y + 2, 9, 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    this.glow(x, y - 12, 38, rgb, (b.got ? 1 - k : 0.6) * pulse);
    g.save();
    g.globalAlpha = b.got ? Math.max(0, 1 - k) : 1;
    g.translate(x, y - 10);
    const s = 1.4 * (b.got ? 1 + k * 0.6 : 1);
    g.scale(s, s);
    if (!b.got) {
      g.strokeStyle = "#2f5a30";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 10);
      g.quadraticCurveTo(-2, 5, 0, 2);
      g.stroke();
    }
    g.strokeStyle = "#17130e";
    g.lineWidth = 1.2;
    g.fillStyle = col;
    Game.petals(g, b.c, 0, 0, 1, this.t * 0.6 + b.ph);
    g.fillStyle = b.c === 1 ? "#ff9a2a" : "#ffe46a";
    g.beginPath();
    g.arc(0, 0, 2.6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    if (b.wrong && b.got) {
      g.strokeStyle = `rgba(255,80,80,${Math.max(0, 1 - k).toFixed(2)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x - 9, y - 19);
      g.lineTo(x + 9, y - 1);
      g.moveTo(x + 9, y - 19);
      g.lineTo(x - 9, y - 1);
      g.stroke();
    }
  }
  /** the order of the wreath, on the right: what is woven glows above the mark, the one to find sits on it,
   *  the next ones wait below; a flower taken, and the column slides up */
  private drawWreathPanel(w: { seq: number[]; got: number; slideT: number; shake: number } | undefined) {
    if (!w) return;
    const g = this.ctx;
    const pw = 64;
    const slot = 46;
    const px = this.W - pw - 10;
    const py = 64;
    const ph = slot * 6 + 74;
    const shake = w.shake > 0 ? Math.sin(this.t * 60) * 5 : 0;
    g.save();
    g.fillStyle = "rgba(14,20,14,0.82)";
    g.strokeStyle = w.shake > 0 ? "#ff6a6a" : "rgba(255,228,140,0.8)";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(px + shake, py, pw, ph, 14);
    g.fill();
    g.stroke();
    // the wreath itself, at the top: a ring of twelve places, filled as she weaves
    const wx = px + pw / 2 + shake;
    const wy = py + 34;
    g.strokeStyle = "#3a7a2a";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(wx, wy, 20, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < w.seq.length; i++) {
      const a = -Math.PI / 2 + (i / w.seq.length) * Math.PI * 2;
      const fx = wx + Math.cos(a) * 20;
      const fy = wy + Math.sin(a) * 20;
      g.fillStyle = i < w.got ? Game.BLOOMS[w.seq[i]].col : "rgba(255,255,255,0.12)";
      g.beginPath();
      g.arc(fx, fy, i < w.got ? 4 : 2.4, 0, Math.PI * 2);
      g.fill();
    }
    // the column: clipped, sliding up as she takes each one
    const top = py + 66;
    const mark = top + slot * 1.5;
    const slide = Math.max(0, 1 - (this.t - w.slideT) / 0.35);
    g.beginPath();
    g.rect(px, top, pw, slot * 6);
    g.clip();
    for (let i = Math.max(0, w.got - 2); i < Math.min(w.seq.length, w.got + 5); i++) {
      const cy = mark + (i - w.got + slide) * slot;
      const done = i < w.got;
      const now = i === w.got;
      const col = Game.BLOOMS[w.seq[i]].col;
      const rgb = `${parseInt(col.slice(1, 3), 16)},${parseInt(col.slice(3, 5), 16)},${parseInt(col.slice(5, 7), 16)}`;
      if (done || now) this.glow(wx, cy, now ? 30 : 24, rgb, done ? 0.7 : 0.35 + 0.25 * Math.sin(this.t * 5));
      g.globalAlpha = done ? 0.95 : now ? 1 : 0.55;
      g.fillStyle = col;
      g.strokeStyle = "#17130e";
      g.lineWidth = 1.3;
      const s = now ? 1.35 : 1;
      Game.petals(g, w.seq[i], wx, cy, s * 1.08, 0);
      g.fillStyle = "#ffe46a";
      g.beginPath();
      g.arc(wx, cy, 2.6 * s, 0, Math.PI * 2);
      g.fill();
      if (done) {
        g.fillStyle = "#17130e";
        g.font = "bold 12px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText("✓", wx + 20, cy + 4);
      }
      g.globalAlpha = 1;
    }
    g.restore();
    // the mark: the one to find now
    if (w.got < w.seq.length) {
      g.strokeStyle = "rgba(255,240,190,0.9)";
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(px + 6 + shake, mark - slot / 2 + 2, pw - 12, slot - 4, 10);
      g.stroke();
    }
    g.font = "400 12px 'LS Uncial', Georgia, serif";
    g.textAlign = "center";
    g.fillStyle = "#fff4d0";
    g.fillText(`${w.got} / ${w.seq.length}`, wx, py + ph - 8);
    g.textAlign = "left";
  }

  /** the bubble: a white speech balloon with a tail, the words wrapped, the speaker's name on top */
  /** the prompt: a dark plaque with a gold rim, a key to press, and a bobbing arrow down to the thing it is about */
  private drawPrompt() {
    const p = this.prompt;
    if (!p || this.o.showcase) return;
    if (p.until !== undefined && this.t > p.until) {
      this.prompt = null;
      return;
    }
    const g = this.ctx;
    const W = this.W;
    const k = Math.min(1, (this.t - p.t) / 0.25);
    const bob = this.o.settings.calm ? 0 : Math.sin(this.t * 5) * 4;
    let tx = W / 2;
    let ty = p.below ? this.PY + 110 : Math.max(40, this.PY - 140);
    let arrowTo: { x: number; y: number } | null = null;
    if (p.id === "ribbon-off" || p.id === "ribbon-start" || p.id === "drum") {
      // on the side away from the ribbon: the words never cover the way they speak of
      const rib = this.chapter?.ribbon;
      const left = rib ? this.sx(this.ribbonX(rib, this.y + 160)) > this.sx(this.x) : true;
      if (W > 640) tx = this.sx(this.x) + (left ? -1 : 1) * Math.min(W * 0.32, 300);
      ty = W > 640 ? this.PY + 30 : 44;
    }
    if (p.at) {
      const ax = this.sx(p.at.x);
      const ay = this.sy(p.at.y);
      if (ay > -40 && ay < VIEW_H + 40) {
        arrowTo = { x: ax, y: ay - 30 };
        tx = Math.max(150, Math.min(W - 150, ax));
        ty = Math.max(70, ay - 120);
      }
    }
    g.save();
    g.globalAlpha = k;
    g.font = `700 ${W < 520 ? 18 : 22}px Georgia, serif`;
    const tw = g.measureText(p.text).width;
    g.font = "600 14px ui-sans-serif, system-ui, sans-serif";
    // the small line breaks where the screen is narrow, instead of running off it
    const subs: string[] = [];
    if (p.sub) {
      let line = "";
      for (const word of p.sub.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && g.measureText(next).width > W - 56) {
          subs.push(line);
          line = word;
        } else line = next;
      }
      subs.push(line);
    }
    const sw = subs.reduce((m, s) => Math.max(m, g.measureText(s).width), 0);
    const kw = p.key ? Math.max(34, p.key.length * 11 + 18) : 0;
    const w = Math.min(W - 16, Math.max(tw + (kw ? kw + 14 : 0), sw) + 36);
    const h = subs.length ? 52 + subs.length * 18 : 50;
    const x0 = Math.max(8, Math.min(W - 8 - w, tx - w / 2));
    const y0 = Math.max(6, ty - h / 2);
    g.fillStyle = "rgba(12,18,14,0.92)";
    g.strokeStyle = "#e8c45a";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x0, y0, w, h, 12);
    g.fill();
    g.stroke();
    let cx = x0 + 18;
    if (p.key) {
      // the key, drawn like a key
      g.fillStyle = "#f6e6b0";
      g.beginPath();
      g.roundRect(cx, y0 + 10, kw, 30, 6);
      g.fill();
      g.fillStyle = "#1a1408";
      g.font = "800 16px ui-sans-serif, system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(p.key, cx + kw / 2, y0 + 31);
      cx += kw + 14;
    }
    g.textAlign = "left";
    g.fillStyle = "#fff4d0";
    g.font = `700 ${W < 520 ? 18 : 22}px Georgia, serif`;
    g.fillText(p.text, cx, y0 + 33);
    if (p.sub) {
      g.font = "600 14px ui-sans-serif, system-ui, sans-serif";
      g.fillStyle = "#d8ccb0";
      g.textAlign = "center";
      subs.forEach((s, i) => g.fillText(s, x0 + w / 2, y0 + 58 + i * 18));
    }
    // her daughter's ribbon shows the way: a green light comes down over the thing, its ribbon fluttering after it
    if (arrowTo) {
      const ax = arrowTo.x;
      const ay = arrowTo.y - 10 + bob;
      const glow = g.createRadialGradient(ax, ay + 4, 0, ax, ay + 4, 22);
      glow.addColorStop(0, "rgba(160,255,180,0.75)");
      glow.addColorStop(1, "rgba(160,255,180,0)");
      g.fillStyle = glow;
      g.beginPath();
      g.arc(ax, ay + 4, 22, 0, Math.PI * 2);
      g.fill();
      // the ribbon: two tails waving up from the knot
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(ax, ay + 2);
        for (let k = 1; k <= 8; k++) {
          const f = k / 8;
          g.lineTo(ax + side * (4 + f * 8) + Math.sin(this.t * 5 + f * 5 + side) * 5 * f, ay + 2 - f * 30);
        }
        g.strokeStyle = "#0a2a14";
        g.lineWidth = 6;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke();
        g.strokeStyle = "#2bbf6a";
        g.lineWidth = 3.6;
        g.stroke();
      }
      // the point, down at the thing
      g.fillStyle = "#2bbf6a";
      g.strokeStyle = "#0a2a14";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(ax, ay + 16);
      g.lineTo(ax - 8, ay + 2);
      g.lineTo(ax + 8, ay + 2);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "#c8ffd8";
      g.beginPath();
      g.arc(ax, ay + 1, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  private drawSpeech() {
    const sp = this.speech;
    if (!sp) return;
    if (this.t > sp.until) {
      this.speech = null;
      return;
    }
    const g = this.ctx;
    g.save();
    g.font = "15px Georgia, serif";
    const maxW = 250;
    const words = sp.text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const wd of words) {
      const t = cur ? `${cur} ${wd}` : wd;
      if (g.measureText(t).width > maxW && cur) {
        lines.push(cur);
        cur = wd;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    const lh = 19;
    const head = sp.who ? 18 : 0;
    const w = Math.min(maxW, Math.max(...lines.map((l) => g.measureText(l).width), sp.who ? g.measureText(sp.who).width : 0)) + 24;
    const h = lines.length * lh + head + 16;
    const ax = this.sx(sp.x);
    const ay = this.sy(sp.y);
    const x = Math.max(8, Math.min(this.W - w - 8, ax - w / 2));
    const y = Math.max(8, ay - h - 14);
    const a = Math.min(1, (sp.until - this.t) * 3);
    g.globalAlpha = a;
    g.fillStyle = "rgba(255,251,238,0.97)";
    g.strokeStyle = "#3a3020";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x, y, w, h, 12);
    g.fill();
    g.stroke();
    const tx = Math.max(x + 16, Math.min(x + w - 16, ax));
    g.beginPath();
    g.moveTo(tx - 8, y + h - 1);
    g.lineTo(tx, y + h + 12);
    g.lineTo(tx + 8, y + h - 1);
    g.fill();
    g.beginPath();
    g.moveTo(tx - 8, y + h);
    g.lineTo(tx, y + h + 12);
    g.lineTo(tx + 8, y + h);
    g.stroke();
    g.textAlign = "left";
    if (sp.who) {
      g.font = "700 13px Georgia, serif";
      g.fillStyle = "#7a5a14";
      g.fillText(sp.who, x + 12, y + 18);
    }
    g.font = "15px Georgia, serif";
    g.fillStyle = "#2a2418";
    lines.forEach((l, i) => g.fillText(l, x + 12, y + 14 + head + (i + 1) * lh - 4));
    g.restore();
  }
  private bubble(x: number, y: number, text: string) {
    const g = this.ctx;
    g.fillStyle = "rgba(255,252,240,0.95)";
    g.strokeStyle = "#3a3020";
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(x, y, 13, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#3a3020";
    g.font = "700 13px Georgia, serif";
    g.textAlign = "center";
    g.fillText(text, x, y + 4);
  }

  /* ---------------- the crossroads: the road parts, hers to the left, the land's to the right ---------------- */
  private fork: {
    i: number; x0: number; y0: number; len: number; cleared: number;
    face?: Face; asked?: boolean; side?: 0 | 1;
    /** the first crossroads of the story: time slows right down, and a word explains it */
    first?: boolean;
    /** by her way, saplings tied with ribbons; by the land's, the wild ones sitting, watching */
    decor: { x: number; y: number; kind: "ribbon" | "wolf" | "fox" | "owl" | "stag"; dir: number }[];
  } | null = null;
  /** the choice, made in the stopped moment (or the time ran out): she goes down that way to its end */
  chooseFork(face: Face) {
    const f = this.fork;
    if (!f || f.face) return;
    f.face = face;
    f.side = face === "her" ? 0 : 1;
    this.faces[f.i] = face;
    if (this.chapter && this.chapter.i === f.i) this.chapter.face = face;
    this.freeze = 0.25;
    this.keys.left = this.keys.right = false;
    this.o.onEvent({ type: "forkChosen", face });
    if (face === "land") {
      // the land's way is the harder road, to the chapter's end: darker, more of the hunt, the land thicker
      // the hunt comes after her down the land's way: from behind, never out of the trees ahead
      for (let k = 0; k < 2; k++) this.spawnMonster(this.x + (k ? 30 : -30), this.y - this.PY - 60 - k * 90);
      this.burst(this.x, this.y - 20, this.o.settings.calm ? 12 : 40, ["#ffe46a", "#b8ffe0", "#ffffff"], 130);
      sfx.chime();
      this.say("The land's way. From here to the chapter's end it is darker and wilder, and the hunt is thicker. You keep the memory as the land's.", true);
    } else {
      this.burst(this.x, this.y - 20, this.o.settings.calm ? 10 : 36, ["#5ad07a", "#ffd0e8", "#ffffff"], 120);
      sfx.chime();
      this.say("Her way, under the ribbons. From here to the chapter's end it is quieter. You keep the memory as hers, close and small.", true);
    }
  }
  /** where the forest between the two ways begins */
  private forkWallY() {
    return this.fork!.y0 + this.fork!.len * 0.22;
  }
  /** the chapter's things that fall between the ways are set on the nearer way */
  private forkShift() {
    const f = this.fork!;
    const ch = this.chapter;
    const y0 = this.forkWallY() - 30;
    const y1 = f.y0 + f.len + 30;
    const move = (o: { x: number; y: number }) => {
      if (o.y < y0 || o.y > y1) return;
      const [l, r] = this.forkPaths(o.y);
      if (o.x > l + 60 && o.x < r - 60) o.x = o.x < f.x0 ? l + (Math.random() - 0.5) * 20 : r + (Math.random() - 0.5) * 20;
    };
    if (ch) for (const list of [ch.blooms, ch.glyphs, ch.cores, ch.patches] as ({ x: number; y: number }[] | undefined)[]) list?.forEach(move);
    for (const p of this.extra) move(p);
    for (const l of this.lights) move(l);
  }
  /** the two arches stand where the ways are fully apart: ride under one */
  private forkArchY() {
    return this.fork!.y0 + this.fork!.len * 0.6;
  }
  /** a forest path: trodden earth, darker at the edges, pebbles and grass along it */
  private drawForestPath(xAt: (y: number) => number, y0: number, y1: number, seed: number) {
    const g = this.ctx;
    const top = Math.max(y0, this.y - this.PY - 30);
    const bot = Math.min(y1, this.y + VIEW_H + 30);
    if (bot <= top) return;
    // points on a fixed grid in the world, and the exact ends: the path must not creep as the camera moves
    const ys = [top];
    for (let y = Math.floor(top / 10) * 10 + 10; y < bot; y += 10) ys.push(y);
    ys.push(bot);
    const line = () => {
      g.beginPath();
      ys.forEach((y, k) => {
        const x = this.sx(xAt(y));
        if (k === 0) g.moveTo(x, this.sy(y));
        else g.lineTo(x, this.sy(y));
      });
    };
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    line();
    g.strokeStyle = "rgba(58,44,28,0.55)";
    g.lineWidth = 50;
    g.stroke();
    g.strokeStyle = "rgba(126,98,62,0.95)";
    g.lineWidth = 40;
    g.stroke();
    g.strokeStyle = "rgba(160,128,86,0.55)";
    g.lineWidth = 18;
    g.stroke();
    // pebbles, ruts and grass tufts, always in the same places
    const h = (n: number) => {
      const v = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let y = Math.ceil(top / 14) * 14; y <= bot; y += 14) {
      const n = y / 14;
      const x = this.sx(xAt(y));
      const sy = this.sy(y);
      if (h(n) < 0.45) {
        g.fillStyle = h(n + 1) < 0.5 ? "#8f8a80" : "#6f6a60";
        g.beginPath();
        g.ellipse(x + (h(n + 2) - 0.5) * 30, sy, 2 + h(n + 3) * 2.5, 1.5 + h(n + 4) * 1.5, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (const side of [-1, 1]) {
        if (h(n + side * 7) < 0.55) continue;
        const gx = x + side * (20 + h(n + side * 3) * 6);
        g.strokeStyle = "#4f7a34";
        g.lineWidth = 1.4;
        g.beginPath();
        for (let k = -2; k <= 2; k++) {
          g.moveTo(gx + k * 1.6, sy + 2);
          g.lineTo(gx + k * 2.6, sy - 5 - h(n + k) * 4);
        }
        g.stroke();
      }
    }
    g.restore();
  }
  /** a stone arch across a way, with a blue light under it */
  private drawForkArch(wx: number, wy: number, her: boolean) {
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (y < -140 || y > VIEW_H + 40) return;
    const g = this.ctx;
    this.glow(x, y - 30, 60 + Math.sin(this.t * 2) * 6, "110,180,255", 0.55);
    g.save();
    g.lineCap = "round";
    // the arch: two stone legs and a curve of stones
    g.strokeStyle = "#2a2e34";
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(x - 34, y);
    g.lineTo(x - 34, y - 62);
    g.quadraticCurveTo(x, y - 112, x + 34, y - 62);
    g.lineTo(x + 34, y);
    g.stroke();
    g.strokeStyle = "#8d949c";
    g.lineWidth = 11;
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.lineWidth = 3;
    g.stroke();
    // a sign on the keystone: her ribbon, or a leaf of the land
    g.fillStyle = her ? "#5ad07a" : "#ffe46a";
    g.beginPath();
    g.arc(x, y - 88, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  /** a sapling tied with green ribbons (her way), or one of the wild ones sitting, watching the road (the land's) */
  private drawForkDecor(d: { x: number; y: number; kind: "ribbon" | "wolf" | "fox" | "owl" | "stag"; dir: number }) {
    const x = this.sx(d.x);
    const y = this.sy(d.y);
    if (y < -80 || y > VIEW_H + 60 || x < -60 || x > this.W + 60) return;
    const g = this.ctx;
    const INK = "#1d1610";
    const P = (path: string, fill: string | null, stroke = INK, w = 1.3) => {
      const p = new Path2D(path);
      if (fill) {
        g.fillStyle = fill;
        g.fill(p);
      }
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.stroke(p);
    };
    const t = this.o.settings.calm ? 0 : this.t;
    g.save();
    g.translate(x, y);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    g.fill();
    if (d.kind === "ribbon") {
      this.glow(x, y - 30, 46, "255,236,190", 0.18);
      P("M-2 0 L-1 -26 L1 -26 L2 0 Z", "#6a4426");
      g.fillStyle = INK;
      g.beginPath();
      g.arc(0, -36, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#5a9a3a";
      g.beginPath();
      g.arc(0, -36, 14.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#7ab448";
      g.beginPath();
      g.arc(-4, -40, 8, 0, Math.PI * 2);
      g.fill();
      for (let k = 0; k < 6; k++) {
        g.fillStyle = k % 2 ? "#ffffff" : "#f2a8ba";
        g.beginPath();
        g.arc(Math.cos(k * 1.7) * 9, -36 + Math.sin(k * 2.3) * 8, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      // the ribbon tied to it streams out toward the road
      const dir = -d.dir;
      g.beginPath();
      g.moveTo(dir * 3, -22);
      for (let k = 1; k <= 12; k++) g.lineTo(dir * (3 + k * 3.4), -22 + k * 0.8 + Math.sin(k * 0.7 - t * 4) * 3 * (k / 12));
      g.strokeStyle = INK;
      g.lineWidth = 3.6;
      g.stroke();
      g.strokeStyle = "#2bbf6a";
      g.lineWidth = 2.2;
      g.stroke();
    } else {
      // the wild ones: dark, still, only their eyes in the shade, and they turn to watch her pass
      g.scale(d.dir, 1);
      const eye = (ex: number, ey: number) => {
        const sx = x + ex * d.dir;
        const sy = y + ey;
        this.glow(sx, sy, 7, "255,220,90", 0.7);
        g.fillStyle = "#ffe066";
        g.beginPath();
        g.arc(ex, ey, 1.5, 0, Math.PI * 2);
        g.fill();
      };
      if (d.kind === "wolf") {
        P("M-14 -2 C-24 0 -28 -6 -24 -11", null, INK, 3.6);
        P("M-14 -2 C-24 0 -28 -6 -24 -11", null, "#4a4a52", 2.2);
        P("M-17 0 C-19 -12 -13 -21 -5 -23 C1 -27 4 -33 6 -37 L16 -35 C14 -27 13 -18 13 -10 L13 0 L9 0 L9 -10 L5 -6 C0 -2 -8 0 -17 0 Z", "#5a5a62");
        P("M-9 -8 C-10 -14 -6 -18 -2 -18", null, "#7a7a84", 1.2);
        P("M4 -37 C4 -45 10 -49 16 -47 L27 -43 C29 -41 27 -38 23 -38 L16 -36 Z", "#6a6a72");
        P("M8 -46 L9 -55 L13 -48 Z", "#5a5a62", INK, 1);
        eye(16, -43);
      } else if (d.kind === "fox") {
        P("M-12 0 C-16 -10 -10 -19 -2 -20 C4 -24 6 -28 7 -31 L14 -29 C13 -22 12 -14 12 -7 L12 0 Z", "#c0642a");
        P("M8 -26 C10 -18 10 -8 9 0 L12 0 C13 -8 13 -18 13 -26 Z", "#f2e6d0", INK, 0.8);
        P("M-12 0 C-20 2 -6 6 10 3", "#c0642a", INK, 1.2);
        P("M-2 2 C2 4 8 4 10 3", null, "#f2e6d0", 2);
        P("M5 -31 C5 -38 10 -41 15 -39 L24 -35 C25 -33 23 -31 20 -31 L14 -30 Z", "#c8702e");
        P("M8 -39 L9 -47 L13 -40 Z M12 -40 L15 -47 L16 -38 Z", "#c0642a", INK, 0.9);
        eye(15, -36);
      } else if (d.kind === "owl") {
        P("M-9 0 L-10 -10 L10 -10 L9 0 Z", "#5a3e2a");
        P("M-10 -10 C-12 -24 -8 -34 0 -34 C8 -34 12 -24 10 -10 Z", "#7a6650");
        P("M-6 -14 C-4 -20 4 -20 6 -14", null, "#a08a6c", 1.2);
        P("M-8 -32 L-10 -40 L-4 -34 Z M8 -32 L10 -40 L4 -34 Z", "#7a6650", INK, 1);
        eye(-3.5, -27);
        eye(3.5, -27);
      } else {
        // a stag lying in the grass, head up
        P("M-22 0 C-24 -10 -14 -16 0 -16 C12 -16 20 -10 20 0 Z", "#7a4e30");
        P("M8 -14 C10 -22 12 -30 14 -36 L22 -34 C20 -26 18 -18 16 -12 Z", "#7a4e30");
        P("M14 -38 C16 -44 24 -44 28 -40 L34 -36 C34 -33 31 -32 28 -33 L18 -34 Z", "#86583a");
        P("M17 -42 C14 -52 8 -58 2 -62 M12 -50 L6 -50 M15 -47 L10 -56 M21 -42 C24 -52 30 -58 36 -62 M26 -52 L32 -52 M24 -48 L28 -57", null, "#efe4c8", 2);
        eye(24, -38);
      }
    }
    g.restore();
  }
  /** where each way runs at y: they part, and stay apart */
  private forkPaths(y: number): [number, number] {
    const f = this.fork!;
    const t = Math.max(0, Math.min(1, (y - f.y0) / (f.len * 0.55)));
    const off = t * t * (3 - 2 * t) * 210;
    return [f.x0 - off, f.x0 + off];
  }
  private forkStep() {
    const f = this.fork!;
    // both ways are clear
    while (f.cleared < this.y + (VIEW_H - this.PY) + 300 && f.cleared < f.y0 + f.len + 200) {
      const yy = f.cleared;
      const ways = f.side === undefined || yy < this.forkArchY() ? this.forkPaths(yy) : [this.forkPaths(yy)[f.side]];
      for (const px of ways) this.clearArea((ox, oy) => Math.abs(ox - px) < 115 && Math.abs(oy - yy) < 12, px - 130, px + 130, yy - 20, yy + 20, true);
      // between the ways a forest no one rides through: trees packed close, a line of standing stones down its middle
      if (yy >= this.forkWallY() && yy < f.y0 + f.len) {
        const [l, r] = this.forkPaths(yy);
        const a = l + 82;
        const b = r - 82;
        const row = Math.round(yy / 20);
        for (let x = a + (row % 2 ? 7 : 0); x <= b; x += 15) {
          const mid = Math.abs(x - f.x0) < 9;
          const kind: Kind = mid && row % 3 === 0 ? "menhir" : "tree";
          if (mid && row % 3 !== 0) continue;
          const tx = mid ? f.x0 : x + (Math.random() - 0.5) * 4;
          const c = this.cell(Math.floor(tx / CELL), Math.floor(yy / CELL));
          const [w, h] = SIZE[kind];
          c.obs.push({ id: this.nextId++, kind, x: tx, y: yy + (Math.random() - 0.5) * 6, w, h, v: Math.floor(Math.random() * 3), still: true, wall: true });
        }
      }
      f.cleared += 20;
    }
    // anything the chapter put between the ways goes onto the nearer of them, so nothing is shut in the trees
    this.forkShift();
    // where the road parts (time slows at the first one, see `slow`); she chooses by the way she rides into
    if (!f.face) {
      if (this.y >= this.forkWallY() - 60) this.chooseFork(this.x < f.x0 ? "her" : "land");
      return;
    }
    if (f.side === undefined) return;
    // nothing pulls her: the forest between the ways keeps her on hers, and past it the land opens again
    if (this.y > f.y0 + f.len + 260 + VIEW_H) this.fork = null;
  }
  private drawFork() {
    const f = this.fork;
    if (!f) return;
    // blue light where the road parts
    const py = this.sy(f.y0);
    if (py > -120 && py < VIEW_H + 120) this.glow(this.sx(f.x0), py, 110 + Math.sin(this.t * 1.5) * 10, "110,180,255", 0.45);
    {
      const g0 = this.ctx;
      const top = Math.max(f.y0 - 40, this.y - this.PY - 40);
      const bot = Math.min(f.side === undefined ? f.y0 + f.len + 300 : f.y0 + f.len * 0.6, this.y + VIEW_H + 40);
      if (bot > top) {
        const x0 = this.sx(f.x0);
        const gr = g0.createLinearGradient(x0 - 320, 0, x0 + 320, 0);
        gr.addColorStop(0, "rgba(255,236,180,0.16)");
        gr.addColorStop(0.45, "rgba(255,236,180,0.06)");
        gr.addColorStop(0.55, "rgba(8,12,18,0.12)");
        gr.addColorStop(1, "rgba(8,12,18,0.42)");
        g0.fillStyle = gr;
        g0.fillRect(0, this.sy(top), this.W, this.sy(bot) - this.sy(top));
      }
    }
    for (const side of [0, 1]) {
      const end = f.side === undefined ? f.y0 + f.len + 300 : side === f.side ? f.y0 + f.len + 200 : this.forkArchY() + 60;
      this.drawForestPath((y) => this.forkPaths(y)[side], f.y0 - 260, end, f.i * 2 + side);
    }
    const g = this.ctx;
    // the signs where they part
    const sy = this.sy(f.y0 - 14);
    if (!f.face && sy > -40 && sy < VIEW_H + 40) {
      const l = f.x0 - 26;
      const r = f.x0 + 26;
      g.font = "600 15px Georgia, serif";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "rgba(0,0,0,0.85)";
      for (const [x, txt, col] of [
        [l, "← Her way", "#c8ffd8"],
        [r, "The land's way →", "#fff0a8"],
      ] as [number, string, string][]) {
        g.textAlign = x < f.x0 ? "right" : "left";
        g.fillStyle = col;
        g.strokeText(txt, this.sx(x), sy);
        g.fillText(txt, this.sx(x), sy);
      }
    }
  }

  /* someone by the road: heart or no heart */
  /** how much of the memory has come back (0–1); at the end of the road (final) progress no longer counts */
  private chapterFrac(ch: Chapter, final = false) {
    const rule = MEMORIES[ch.i].rule;
    const prog = final ? 1 : this.chapterProgress();
    // every heart given brings the memory a little closer
    const gift = Math.min(0.3, (ch.given ?? 0) * 0.08);
    if (rule === "ribbon") return Math.min(1, prog * Math.min(1, ch.nearT / Math.max(1, ch.t) / this.ribbonWhole(ch)) + gift);
    if (rule === "dance" || rule === "flee") return Math.min(1, prog * Math.max(0, 1 - ch.hits / 3) + gift);
    if (rule === "count") return prog * ((ch.kids?.filter((k) => k.alive).length ?? 0) / 3);
    const need = this.needOf(ch);
    if (need) return Math.min(1, ch.goal / need + gift);
    return Math.min(1, prog + gift);
  }
  /* ---------------- the epilogue: one last, quiet ride, through the land as the story left it ---------------- */
  private epi: {
    ending: EndingId;
    x0: number;
    y0: number;
    lenPx: number;
    cleared: number;
    gave: boolean;
    place: { x: number; y: number; kind: ChapterPlace; i: number; bloom?: number };
    decor: { x: number; y: number; kind: "folk" | "ribbon" | "beast"; v: number; side: number; said?: boolean; x0?: number }[];
    walls: [number, number][][];
    nextDecor: number;
  } | null = null;
  /** the end the story is riding to */
  endingNow(): EndingId {
    return endingOf(this.isRedeemed);
  }
  private startEpilogue(again = false) {
    for (const q of this.monsters) if (this.hunting(q) || q.state === "emerge") this.kill(q, "dawn");
    this.monsters = [];
    this.waves = [];
    this.prey = this.prey.filter((p) => p.state !== "run");
    // no weapons on the last road
    for (const c of this.cells.values()) for (const p of c.picks) p.taken = true;
    if (again) {
      this.hearts = this.o.choice.mount.hearts;
      this.inv = 2;
    }
    const lenPx = 330 / TUNE.metresPerPx;
    const y0 = this.y + 120;
    const x0 = this.x;
    const ending = this.epi?.ending ?? this.endingNow();
    this.epi = {
      ending, x0, y0, lenPx, cleared: this.y, gave: false,
      // the end of the road is the ending's own scene: the tree, and those who wait under it
      place: { x: x0, y: y0 + lenPx + 420, kind: "stone", i: 11 },
      decor: [], walls: [], nextDecor: this.y + 200,
    };
    this.clearArea((ox, oy) => oy > this.y - 40 && oy < this.y + VIEW_H, x0 - 700, x0 + 700, this.y - 60, this.y + VIEW_H + 40);
    // the last chapter's painted scene stays behind: she does not start the last road underneath it
    this.places = this.places.filter((p) => Math.abs(p.y - this.y) > 900);
    this.freeze = 0.4;
    this.o.onEvent({ type: "epilogue", ending, again });
  }
  /** where each of the two ways runs at y: they part, and meet again at the delta */
  private epiPaths(y: number): [number, number] {
    const e = this.epi!;
    const t = Math.max(0, Math.min(1, (y - e.y0) / e.lenPx));
    const off = Math.sin(t * Math.PI) * 190;
    return [e.x0 - off, e.x0 + off];
  }
  /** the offering lies across the whole road, two thirds of the way: a river on the left, a meadow of animals on the right */
  private epiBandY() {
    return this.epi!.y0 + this.epi!.lenPx * 0.55;
  }
  private epilogueStep(dt: number) {
    const e = this.epi!;
    // the last road keeps her: nothing can hurt her on it, and the verges turn her gently back onto the way
    this.inv = Math.max(this.inv, 0.1);
    {
      const [l, r] = this.epiPaths(this.y);
      const c = Math.abs(this.x - l) <= Math.abs(this.x - r) ? l : r;
      const room = 30;
      const off = this.x - c;
      if (Math.abs(off) > room) this.x = c + Math.sign(off) * (room + (Math.abs(off) - room) * Math.max(0, 1 - dt * 12));
      if (Math.abs(this.x - c) > room + 14) this.x = c + Math.sign(off) * (room + 14);
    }

    // both ways are clear of everything
    while (e.cleared < this.y + (VIEW_H - this.PY) + 360) {
      const y0 = e.cleared;
      for (let yy = y0; yy < y0 + 80; yy += 20) {
        for (const px of this.epiPaths(yy)) this.clearArea((ox, oy) => Math.abs(ox - px) < 72 && Math.abs(oy - yy) < 14, px - 86, px + 86, yy - 20, yy + 20, true);
        const by = this.epiBandY();
        if (Math.abs(yy - by) < 120) this.clearArea((ox, oy) => Math.abs(oy - by) < 110 && Math.abs(ox - e.x0) < 380, e.x0 - 400, e.x0 + 400, by - 130, by + 130);
        if (yy > e.place.y - 600) this.clearArea((_, oy) => oy > e.place.y - 600, e.x0 - 700, e.x0 + 700, yy - 20, yy + 20);
      }
      e.cleared += 80;
    }
    // what lines the way: people standing quietly by the road (they come a step closer and speak), her ribbons on
    // blossoming trees, now and then a cottage with its dry-stone wall; nothing, in the grey
    const spring = e.ending === "together" || e.ending === "alone";
    if (spring && this.y + VIEW_H > e.nextDecor && e.nextDecor < e.place.y - 500) {
      const y = e.nextDecor + VIEW_H;
      const [l, r] = this.epiPaths(y);
      if (Math.random() < 0.3 && Math.abs(y - this.epiBandY()) > 260) {
        // a cottage, its wall running beside the road
        const side = Math.random() < 0.5 ? -1 : 1;
        const hx = (side < 0 ? l : r) + side * 230;
        const [ww, hh] = SIZE.cottage;
        this.clearArea((ox, oy) => Math.hypot(ox - hx, oy - y) < 90, hx - 100, hx + 100, y - 90, y + 90, true);
        this.cell(Math.floor(hx / CELL), Math.floor(y / CELL)).obs.push({ id: this.nextId++, kind: "cottage", x: hx, y, w: ww, h: hh, v: Math.floor(Math.random() * 3), still: true });
        const wx = (side < 0 ? l : r) + side * 120;
        e.walls.push([[wx, y - 120], [wx + side * 10, y - 30], [wx + side * 4, y + 60]]);
      } else
        for (const side of [-1, 1]) {
          const x = (side < 0 ? l : r) + side * (100 + Math.random() * 50);
          const kind = e.ending === "together" ? "folk" : Math.random() < 0.75 ? "ribbon" : "folk";
          this.clearArea((ox, oy) => Math.hypot(ox - x, oy - y) < 40, x - 50, x + 50, y - 50, y + 50, true);
          e.decor.push({ x, y, kind, v: Math.floor(Math.random() * 5), side, x0: x });
        }
      e.nextDecor += 150 + Math.random() * 80;
      if (Math.random() < 0.5) this.bloomAt(e.x0 + (Math.random() - 0.5) * 500, y);
    }
    // the people come a step towards her as she passes, and say something kind
    const LINES = e.ending === "together"
      ? ["Thank you, Brigid.", "Only a little further. They are waiting for you.", "Thank you for the spring, Brigid.", "Your daughter is at the tree. And he is with her.", "We remember you. We always will.", "Go gently. You are nearly home."]
      : ["Thank you for the spring, Brigid.", "She is in the wind now. Listen.", "We will keep the tree for her.", "Thank you, Brigid. Rest soon."];
    for (const d of e.decor) {
      if (d.kind !== "folk") continue;
      const dy = d.y - this.y;
      if (dy < 260 && dy > -40) {
        const [l, r] = this.epiPaths(d.y);
        const toward = (d.side < 0 ? l + 60 : r - 60);
        d.x += (toward - d.x) * Math.min(1, dt * 0.8);
      }
      if (!d.said && dy < 90 && dy > -20 && !this.speech) {
        d.said = true;
        this.speak(d.x, d.y - 50, LINES[(d.v + Math.floor(d.y / 97)) % LINES.length], 2.6, personName(Math.random));
      }
    }
    e.decor = e.decor.filter((d) => d.y > this.y - this.PY - 80);
    e.walls = e.walls.filter((wl) => wl[wl.length - 1][1] > this.y - this.PY - 80);
    if (e.ending === "alone" && Math.random() < 0.004) this.float(this.x + (Math.random() - 0.5) * 200, this.y + 120, "(a child's laughter, in the wind)", "#e8fff0");
    // the old well where the two ways meet: as she passes, its water rises clear of itself, and the land drinks
    const by = this.epiBandY();
    if (!e.gave && this.y >= by) {
      e.gave = true;
      this.burst(e.x0, by - 30, this.o.settings.calm ? 12 : 50, ["#9ad8ff", "#ffffff", "#ffd0e8", "#b8ffe0"], 140);
      for (let k = 0; k < 8; k++) this.bloomAt(e.x0 + (Math.random() - 0.5) * 400, by + (Math.random() - 0.5) * 160);
      sfx.chime();
      this.say("At the old well the water rises clear, and the land drinks.", true);
    }

    // the last stretch draws her gently to the middle of the way, so she rides into the scene, not past it
    if (this.y > e.place.y - 700 && !this.finaleT) this.x += (e.place.x - this.x) * Math.min(1, dt * 1.6);
    // the end of the road: the scene where the story ends, then the last words
    if (this.y >= e.place.y - 30 && !this.finaleT) {
      e.place.bloom = this.t;
      this.startFinale();
    }
  }
  private drawEpilogue() {
    const e = this.epi;
    if (!e) return;
    const g = this.ctx;
    // the two ways: forest paths that part and meet again
    for (const side of [0, 1]) this.drawForestPath((y) => this.epiPaths(y)[side], e.y0 - 400, e.y0 + e.lenPx + 400, 90 + side);
    // the walls of the cottages
    for (const wl of e.walls) this.drawStoneWall(wl);
    // the offering: the old well where both ways meet, ringed with white stones and hung with ribbons
    const by = this.sy(this.epiBandY());
    if (by > -140 && by < VIEW_H + 140) {
      const cx = this.sx(e.x0);
      this.glow(cx, by - 24, 110 + Math.sin(this.t * 1.6) * 8, "190,225,255", e.gave ? 0.3 : 0.55);
      for (let k = 0; k < 16; k++) {
        const a2 = (k / 16) * Math.PI * 2;
        g.fillStyle = k % 2 ? "#f2efe6" : "#dcd8cc";
        g.strokeStyle = "#6a665c";
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(cx + Math.cos(a2) * 70, by + Math.sin(a2) * 28, 6, 4, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      this.put(this.life.well, cx, by, 1.3);
      // ribbons tied to the well's frame
      for (let k = 0; k < 4; k++) {
        const rx = cx - 18 + k * 12;
        g.strokeStyle = ["#3aa060", "#e8435a", "#ffffff", "#5a7ae8"][k];
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(rx, by - 48);
        for (let q = 1; q <= 6; q++) g.lineTo(rx + q * 2 + Math.sin(this.t * 3 + q + k) * 2.5, by - 48 + q * 3);
        g.stroke();
      }
      if (!e.gave) {
        g.font = "600 14px Georgia, serif";
        g.textAlign = "center";
        g.lineWidth = 4;
        g.strokeStyle = "rgba(0,0,0,0.8)";
        g.fillStyle = "#fff4c0";
        const txt = "♥  the old well: here you give a heart  ♥";
        g.strokeText(txt, cx, by - 96);
        g.fillText(txt, cx, by - 96);
      }
    }
  }
  /** a low dry-stone wall along points in the world */
  /* ---------------- the rare places ---------------- */
  /** now and then, a rare place by the road: a fairy ring, a fairy thorn, a dolmen, an ogham stone, rarely the old tower */
  private markStep() {
    if (this.mode === "tutorial" || this.o.showcase || this.epi || this.finaleT || this.fork) return;
    if (this.bogs.length) this.bogs = this.bogs.filter((b) => b.y1 > this.y - this.PY - 200);
    const m = this.metres;
    if (m < this.nextMarkM) return;
    const r = Math.random;
    this.nextMarkM = m + 320 + r() * 260;
    if (!this.markBag.length) {
      // the four places in a fresh order each round; the tower only every other round
      this.markBag = (["ring", "dolmen", "ogham"] as const).slice().sort(() => r() - 0.5);
      if (this.markRound % 2 === 1) this.markBag.splice(1 + Math.floor(r() * 3), 0, "tower");
      // a bog only every third round, and never in the first
      if (this.mode === "extreme" && this.markRound % 3 === 1) this.markBag.splice(Math.floor(r() * this.markBag.length), 0, "bog");
      this.markRound++;
    }
    const kind = this.markBag.shift()!;
    const y = this.y + (VIEW_H - this.PY) + 120;
    if (kind === "bog") {
      if (this.fords.some((f) => f.y1 > this.y - 200 && f.y0 < this.y + 1600) || this.gates.some((gt) => gt.y > this.y - 200 && gt.y < this.y + 1600) || this.villages.some((v) => Math.abs(v.ay - this.y - 700) < 700)) return;
      return this.putBog();
    }
    // the fairy ring lies across the way, to ride through; the rest stand to one side
    const side = r() < 0.5 ? -1 : 1;
    const x = kind === "ring" ? this.x + (r() - 0.5) * 80 : this.x + side * (90 + r() * 90);
    const [w, h] = SIZE[kind];
    if (this.fords.some((f) => y > f.y0 - 160 && y < f.y1 + 160) || this.gates.some((gt) => Math.abs(gt.y - y) < 200)) return;
    this.clearArea((ox, oy) => Math.abs(ox - x) < w / 2 + 30 && Math.abs(oy - y) < h / 2 + 50, x - w / 2 - 40, x + w / 2 + 40, y - 70, y + 70);
    this.cell(Math.floor(x / CELL), Math.floor(y / CELL)).obs.push({ id: this.nextId++, kind, x, y, w, h, v: 0, still: true });
  }
  private markRound = 0;
  /** riding through a fairy ring: for a moment nothing can touch her */
  private fairyRing(o: Obstacle) {
    o.cleared = true;
    o.t0 = this.t;
    this.bless = 5;
    sfx.glitter();
    sfx.chime();
    sfx.aine();
    this.burst(o.x, o.y - 10, this.o.settings.calm ? 10 : 34, ["#ffffff", "#d8ffe0", "#b8ffb0", "#fff4c0"], 90);
    this.float(o.x, o.y - 60, "they ride with you", "#e6fff0");
    if (!this.o.seenKinds.includes("ring")) {
      this.o.seenKinds.push("ring");
      this.say("The dance of the sídhe. Ride through it and they fly round you: for five seconds nothing can touch you.", true);
    }
  }
  /** while the people of the hill fly round her nothing hurts her. She does not flicker: that is what a crash looks like */
  private bless = 0;
  private drawBless(x: number, y: number, front: boolean) {
    if (this.bless <= 0) return;
    const calm = this.o.settings.calm;
    const g = this.ctx;
    const out = Math.min(1, this.bless / 0.8);
    const open = Math.min(1, (5 - this.bless) / 0.7);
    if (!front) this.glow(x, y - 40, 86, "214,255,232", 0.4 * out);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (calm ? 0 : this.t * 2.1);
      if (Math.sin(a) > 0 !== front) continue;
      const far = 60 + (1 - open) * 34 + (1 - out) * 70;
      const s = sidheFrame(this.S, i % 3, calm ? 0 : wrap(Math.floor(this.t * 9 + i), 4));
      g.save();
      g.translate(x + Math.cos(a) * far, y - 24 + Math.sin(a) * far * 0.42 - (1 - out) * 60 - (calm ? 0 : Math.sin(this.t * 3 + i) * 5));
      g.scale(Math.cos(a + 1.5) > 0 ? 1 : -1, 1);
      g.globalAlpha = out;
      g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
      g.restore();
    }
  }
  /** a ring of the sídhe, hand in hand, in a clearing */
  private drawDanceRing(o: Obstacle, x: number, y: number) {
    if (o.cleared) return;
    const g = this.ctx;
    const calm = this.o.settings.calm;
    this.glow(x, y - 12, 104, "206,255,226", 0.42);
    // the flowers that come up where they tread
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      g.fillStyle = i % 3 ? "#ffffff" : "#ffe9a0";
      g.beginPath();
      g.arc(x + Math.cos(a) * (66 + (i % 4) * 2.4), y + Math.sin(a) * (29 + (i % 3) * 1.4), 1.5 + (i % 2) * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    const at = Array.from({ length: 7 }, (_, i) => ({ i, a: (i / 7) * Math.PI * 2 + (calm ? 0.2 : (this.t + o.id % 7) * 0.7) })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    for (const { i, a } of at) {
      const s = sidheFrame(this.S, i % 3, calm ? 0 : wrap(Math.floor(this.t * 7 + i * 1.7), 4));
      g.save();
      g.translate(x + Math.cos(a) * 60, y + Math.sin(a) * 25 - (calm ? 0 : Math.abs(Math.sin(this.t * 3.4 + i)) * 4));
      g.scale(Math.sin(a) > 0 ? -1 : 1, 1);
      g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
      g.restore();
    }
  }
  private drawMark(o: Obstacle, x: number, y: number) {
    const mk = this.marks[o.scar ? 0 : this.landAtY(o.y)] ?? this.marks[0];
    if (o.kind === "tower") return this.put(mk.tower, x, y + 4);
    if (o.kind === "dolmen") return this.put(mk.dolmen, x, y + 2);
    // the ogham stone: as she comes near, its notches light up one after another, and stay lit a while
    this.put(mk.ogham, x, y + 2);
    if (o.t0 === undefined && Math.abs(o.y - this.y) < 170 && Math.abs(o.x - this.x) < 260) o.t0 = this.t;
    if (o.t0 !== undefined) {
      const since = this.t - o.t0;
      const n = Math.floor(since / 0.12);
      if (since < 9) {
        this.ctx.globalAlpha = Math.min(1, (9 - since) / 2);
        drawOghamLight(this.ctx, x, y + 2, n, this.t);
        this.ctx.globalAlpha = 1;
      }
    }
  }

  private drawStoneWall(wl: [number, number][]) {
    const g = this.ctx;
    for (let k = 0; k < wl.length - 1; k++) {
      const [ax, ay] = wl[k];
      const [bx, by] = wl[k + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 11);
      for (let q = 0; q <= n; q++) {
        const x = this.sx(ax + ((bx - ax) * q) / n);
        const y = this.sy(ay + ((by - ay) * q) / n);
        if (y < -20 || y > VIEW_H + 20) continue;
        for (const [dy, col, rx, ry] of [[0, q % 2 ? "#8a8678" : "#9a968a", 7, 5], [-6, "#a29e90", 6, 4]] as const) {
          g.fillStyle = "rgba(0,0,0,0.25)";
          g.beginPath();
          g.ellipse(x + 1.5, y + dy + 1.5, rx, ry * 0.6, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = col;
          g.strokeStyle = "#3a362e";
          g.lineWidth = 1;
          g.beginPath();
          g.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      }
    }
  }
  /** how thick the low mist lies: with the grey, and always a little in the Rot */
  private lowMistK() {
    if (this.o.showcase) return 0;
    const l = this.landAtY(this.y);
    const own = this.ownLand(this.y);
    const base = own ? (own.weather === "fog" ? 0.34 : own.weather === "rain" ? 0.2 : 0.08) : l === 0 ? 0.35 : this.mode === "mission" ? 0.12 : 0.18;
    const k = Math.max(base, this.forgetVis * 0.95);
    return this.o.settings.calm ? k * 0.6 : k;
  }
  private mistSpr: HTMLCanvasElement | null = null;
  /** one row of mist banks at world y: long, flat, drifting sideways at their own pace */
  private drawLowMist(yy: number, k: number) {
    if (!this.mistSpr) {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 64;
      const x = c.getContext("2d")!;
      const gr = x.createRadialGradient(128, 32, 0, 128, 32, 128);
      gr.addColorStop(0, "rgba(226,232,240,0.85)");
      gr.addColorStop(0.45, "rgba(214,222,232,0.45)");
      gr.addColorStop(1, "rgba(206,214,226,0)");
      x.setTransform(1, 0, 0, 0.25, 0, 24);
      x.fillStyle = gr;
      x.fillRect(-20, -200, 300, 600);
      this.mistSpr = c;
    }
    const g = this.ctx;
    const row = Math.round(yy / 72);
    const h = (n: number) => {
      const v = Math.sin(row * 12.9898 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const span = this.W + 600;
    const sy = this.sy(yy);
    g.save();
    for (let n = 0; n < 3; n++) {
      const dir = h(n + 7) < 0.5 ? -1 : 1;
      const sp = 10 + h(n + 3) * 18;
      const w = 240 + h(n + 5) * 260;
      let x = (h(n) * span + dir * this.t * sp - (this.camX ?? 0)) % span;
      if (x < 0) x += span;
      x -= 300;
      if (h(n + 11) < 0.35) continue;
      g.globalAlpha = Math.min(0.5, k * (0.26 + h(n + 9) * 0.3));
      g.drawImage(this.mistSpr, x - w / 2, sy - w * 0.06, w, w * 0.12);
    }
    g.restore();
  }
  /** in the grey, the dark follows her down the road (over the trees and the mist) */
  private drawEpiDark() {
    const e = this.epi;
    if (!e) return;
    const g = this.ctx;
    if (!(e.ending === "together" || e.ending === "alone")) {
      const k = Math.min(1, (this.y - e.y0) / e.lenPx);
      const h = this.PY + 150;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, `rgba(4,2,6,${(0.9 + 0.08 * k).toFixed(2)})`);
      gr.addColorStop(0.45, `rgba(4,2,6,${(0.6 + 0.2 * k).toFixed(2)})`);
      gr.addColorStop(1, "rgba(4,2,6,0)");
      g.fillStyle = gr;
      // a ragged edge, like smoke that keeps pace
      g.beginPath();
      g.moveTo(0, 0);
      for (let x = 0; x <= this.W; x += 20) g.lineTo(x, h - 40 + Math.sin(x * 0.03 + this.t * 1.3) * 22 + Math.sin(x * 0.011 - this.t * 0.7) * 18);
      g.lineTo(this.W, 0);
      g.closePath();
      g.fill();
    }
  }
  private drawEpiDecor(d: { x: number; y: number; kind: "folk" | "ribbon" | "beast"; v: number; side: number }) {
    const x = this.sx(d.x);
    const y = this.sy(d.y);
    if (d.kind === "folk") {
      this.glow(x, y - 20, 26, "255,244,200", 0.18);
      this.put(this.life.folk[d.v % 5][0], x, y, 1);
    } else if (d.kind === "beast") {
      const kinds: AnimalId[] = ["deer", "fox", "hare"];
      const fr = this.life.animals[kinds[d.v % 3]];
      this.glow(x, y - 8, 28, "220,255,200", 0.22);
      if (fr) this.putFlip(fr[0], x, y, d.side > 0);
    } else {
      // a blossoming tree with her green ribbons in it
      this.put(this.life.trees[d.v % this.life.trees.length], x, y, 0.9);
      const g = this.ctx;
      for (let k = 0; k < 3; k++) {
        const bx = x - 20 + k * 20;
        const by = y - 70 + (k % 2) * 8;
        g.strokeStyle = "#3aa060";
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(bx, by);
        for (let q = 1; q <= 8; q++) g.lineTo(bx + q * 3 * (k % 2 ? 1 : -1), by + q * 2 + Math.sin(this.t * 3 + q + k) * 3);
        g.stroke();
      }
    }
  }
  /** the story's gallop: the first chapter as it was, the rest a little slower (and the monsters with it) */
  private storyPace() {
    if (this.epi) return 0.6;
    return !this.chapter || this.chapter.i === 0 ? MISSION.pace : this.night ? (this.chapter.close ? 0.78 : 0.76) : 0.7;
  }
  /** the last chapter: the ribbon's road, with the Colossus hunting her down it */
  private get lastRide() {
    return !!this.chapter && !!MEMORIES[this.chapter.i].last;
  }
  private ribbonWhole(ch: Chapter) {
    return MEMORIES[ch.i].last ? 0.5 : RIBBON_WHOLE;
  }
  /** how many this chapter's task asks (undefined for the rules that do not count) */
  private needOf(ch: Chapter) {
    const M = MEMORIES[ch.i];
    return M.rule && RULE_NEED[M.rule] !== undefined ? M.need ?? RULE_NEED[M.rule] : undefined;
  }
  /** what the chapter asks, as it stands: for the bar at the top */
  private chapterLabel(ch: Chapter) {
    const rule = MEMORIES[ch.i].rule;
    const n = Math.min(ch.goal, this.needOf(ch) ?? ch.goal);
    const of = this.needOf(ch) ?? 0;
    switch (rule) {
      case "ribbon":
        return `Close to the ribbon: ${Math.round((100 * ch.nearT) / Math.max(1, ch.t))}%`;
      case "dance":
        return `Crashes: ${ch.hits} / 3`;
      case "flee":
        return "Run, and don’t stop";
      case "count":
        return `Small lights: ${ch.kids?.filter((k) => k.alive).length ?? 0} / 3`;
      case "quiet":
        return `🕯 ${n} / ${of} candles`;
      case "herd":
        return `🐑 ${n} / ${of} sheep`;
      case "wreath":
        return `✿ ${n} / ${of} in the wreath`;
      case "name":
        return `Her name: ${n} / ${of} letters`;
      case "trap":
        return `Trapped: ${n} / ${of}`;
      case "bloom":
        return `Greened: ${n} / ${of} cores`;
      case "rescue":
        return `Pens opened: ${n} / ${of}`;
      case "give":
        return `♥ given: ${n} / ${of}`;
      case "rune":
        return `Runes cast: ${n} / ${of}`;
      case "ward":
        return `✦ ${n} / ${of} signs drawn${MEMORIES[ch.i].mirror ? " · ⇄ inside out" : ""}`;
      case "light":
        return `✧ ${n} / ${of} lights`;
      case "fight":
        return `Brought down: ${n} / ${of}`;
    }
    return "";
  }
  /** one line for the card at the end */
  private chapterSummary(ch: Chapter) {
    const rule = MEMORIES[ch.i].rule;
    if (rule === "ribbon") return `You kept close to the ribbon ${Math.round((100 * ch.nearT) / Math.max(1, ch.t))}% of the way (${Math.round(this.ribbonWhole(ch) * 100)}% brings it all back).`;
    if (rule === "flee") return "You got away from the long table.";
    if (rule === "dance") return ch.hits ? `You crashed ${ch.hits === 1 ? "once" : "twice"}: every crash tears a piece away.` : "Not one crash.";
    if (rule === "count") {
      const a = ch.kids?.filter((k) => k.alive).length ?? 0;
      return a === 3 ? "All three small lights came through." : `${a} of the 3 small lights came through.`;
    }
    return `${this.chapterLabel(ch)}.`;
  }
  /** what the chapter brings along its road, and when */
  private setupChapter(ch: Chapter) {
    for (const c of this.comps) if (c.state === "away" || c.state === "scared") this.compBack(c);
    const rule = MEMORIES[ch.i].rule;
    if (MEMORIES[ch.i].last) {
      // the last road: the golden signs of return lie along it, far apart
      const n = RETURN_RUNES.lie;
      const len = MISSION.chapter.seg * 3 - 260;
      for (let k = 0; k < n; k++) ch.todo.push({ m: ch.startM + 60 + (len * k) / Math.max(1, n - 1), what: "sign" });
      this.returnHeld = 0;
      this.returnDrawn = 0;
      this.returnStones = [];
    }
    if (rule === "flee") {
      // Too many teeth: she runs, and everything she has comes with her; rune-stones lie along the way
      const rn = MEMORIES[ch.i].runes ?? 0;
      const len = MISSION.chapter.seg * 3 - 200;
      for (let k = 0; k < rn; k++) ch.todo.push({ m: ch.startM + 90 + (len * (k + 0.5)) / rn, what: "rune" });
      if (this.knows("bow")) this.arrows = Math.max(this.arrows, 6);
      if (this.knows("trap")) this.traps = Math.max(this.traps, 2);
    }
    if (!rule || RULE_NEED[rule] === undefined) return;
    ch.goal = 0;
    if (rule === "light") return;
    const n = MEMORIES[ch.i].need ? MEMORIES[ch.i].need! + 2 : RULE_SPAWN[rule] ?? 3;
    const len = MISSION.chapter.seg * 3 - 200;
    const what = this.whatOf(rule);
    // not like a clock: in waves, with room to breathe between them (stronger as the story goes, see chapters.ts)
    const waves = CHAPTER_LANDS[ch.i].waves;
    for (let k = 0; k < n; k++) ch.todo.push({ m: ch.startM + 50 + len * waveAt(k, n, waves), what });
    if (rule === "trap" && this.knows("trap")) this.traps = Math.max(this.traps, 3);
    if (rule === "wreath") {
      ch.wreath = Game.newWreath();
      // a wrong flower costs three, not all ten: it is still an early chapter
      ch.lose = this.night ? 2 : 3;
      // crosses with a lit candle stand here and there among the graves
      for (let k = 0; k < 12; k++) ch.todo.push({ m: ch.startM + 24 + k * 112, what: "candle" });
      ch.todo.sort((a, b) => a.m - b.m);
    }
    if (rule === "name") {
      // no other task on this road: only the stones of her name, row after row
      ch.todo = [];
      // a name once found is not lost with the hour
      const round = this.night ? this.namesFound : 0;
      ch.goal = NAMES.slice(0, round).reduce((a, n) => a + n.letters.length, 0);
      ch.ogham = { round, letter: 0, row: [], next: this.t + 2.5, flash: -9, wrongT: -9, slips: 0, rode: 0 };
      return;
    }
    if (rule === "fight") {
      if (this.knows("bow")) this.arrows = Math.max(this.arrows, MEMORIES[ch.i].by === "arrow" ? 10 : 6);
      // rune-stones along the way, where the runes have just come back
      const rn = MEMORIES[ch.i].runes ?? 0;
      for (let k = 0; k < rn; k++) ch.todo.push({ m: ch.startM + 120 + (len * (k + 0.5)) / rn, what: "rune" });
      ch.todo.sort((a, b) => a.m - b.m);
    }

  }
  /** a skill given back by the last memory is shown once, at the start of the next chapter: a quiet moment, her voice, one thing to try */
  /**
   * A skill given back by the last memory is learnt at the start of the next chapter, like a lesson:
   * her voice says one line, and then the thing itself, written large where it happens, until she has done it.
   * While the lesson lasts the chapter does not move on (its road waits).
   */
  private lesson: { skill: Skill; stage: number; t: number; id?: number; n?: number; c0?: number; lastM: number } | null = null;
  private shotsFired = 0;
  /** chapters whose lesson has been ridden in this ride (a fall does not bring it back) */
  private lessonsRun = new Set<number>();
  private teachNext() {
    this.prompt = null;
    if (!this.skills || this.o.showcase || !this.chapter) return;
    // each chapter from the second opens with the lesson of the skill the one before gave back: every time it is ridden
    const i = this.chapter.i;
    const sk = SKILL_OF[STORY[STORY.indexOf(i) - 1] ?? -1];
    if (!sk || !this.skills.has(sk) || this.lessonsRun.has(i)) return;
    this.lessonsRun.add(i);
    if (!this.taught.includes(sk)) {
      this.taught.push(sk);
      this.fresh = sk;
      this.o.onEvent({ type: "taught", skill: sk });
    }
    this.calmT = Math.max(this.calmT, 4);
    this.say(SKILL_INFO[sk].voice, true);
    sfx.aine(true);
    this.lesson = { skill: sk, stage: 0, t: this.t, lastM: this.metres };
    this.chapter.safeT = this.t + 8;
    const L = this.lesson;
    const y = this.y + (VIEW_H - this.PY) + 120;
    if (sk === "friends") L.id = this.lessonPrey();
    else if (sk === "heart") {
      this.hearts = Math.max(this.hearts, 3);
      this.lastKill = undefined;
    } else if (sk === "trap") this.traps = Math.max(this.traps, 2);
    else if (sk === "bow") {
      this.arrows = Math.max(this.arrows, 6);
      L.c0 = this.shotsFired;
    } else if (sk === "rune") {
      // the gates of the penned beasts teach it; anywhere else, a rune-stone on the road
      if (!this.chapter || MEMORIES[this.chapter.i].rule !== "rescue") {
        const x = this.freeX(this.x, y);
        this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - y) * 1.3) < 44, x - 60, x + 60, y - 60, y + 60);
        L.id = this.nextId++;
        this.extra.push({ id: L.id, kind: "rune", x, y });
      }
    }
  }
  /** a hare crossing the road a little ahead, for the lesson of friends */
  private lessonPrey() {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const sp = 85;
    const dy = 260;
    const when = dy / Math.max(40, this.speed - 40);
    const id = this.nextId++;
    this.prey.push({ id, kind: "hare", v: 0, x: this.x - dir * sp * when, y: this.y + dy, vx: dir * sp, vy: 40, state: "run", t: 0, dir });
    return id;
  }
  /** the chapter of friends (the second): every animal crossing is marked, and the screen says catch it */
  private chapterHints(ch: Chapter) {
    if (this.lesson || ch.i !== 1 || !this.knows("friends")) return;
    const p = this.prey
      .filter((q) => (q.state === "run" || q.state === "flee") && q.y > this.y - 40 && this.sy(q.y) < VIEW_H - 20)
      .sort((a, b) => Math.abs(a.y - this.y) - Math.abs(b.y - this.y))[0];
    if (p && p.id !== ch.catchLast) {
      if ((ch.catchN ?? 0) >= 3) return this.clearPrompt("catch");
      ch.catchLast = p.id;
      ch.catchN = (ch.catchN ?? 0) + 1;
    }
    if (p && this.canTakeComp()) this.showPrompt("catch", "Catch the animal!", { sub: "ride into its path: it runs with you and protects you", at: { x: p.x, y: p.y } });
    else this.clearPrompt("catch");
  }
  private lessonDone(text: string) {
    this.lesson = null;
    this.calmT = Math.max(this.calmT, 2);
    this.showPrompt("lesson", text, { for: 3 });
  }
  /** the lesson, step by step: written where it happens, and nothing else moves on until it is done */
  private lessonStep() {
    const L = this.lesson;
    const ch = this.chapter;
    if (!L || !ch) return;
    // the chapter waits: its road and what it brings move on with her
    const dm = this.metres - L.lastM;
    L.lastM = this.metres;
    ch.safeT = this.t + 4;
    if (dm > 0) {
      ch.startM += dm;
      for (const td of ch.todo) td.m += dm;
    }
    this.calmT = Math.max(this.calmT, 0.5);
    const near = (q: Monster) => q.state !== "dying" && q.state !== "gone";
    const ahead = this.y + (VIEW_H - this.PY);
    switch (L.skill) {
      case "friends": {
        if (L.stage === 0) {
          const p = this.prey.find((q) => q.id === L.id);
          if (this.comps.some((c) => c.state !== "gone")) {
            L.stage = 1;
            L.t = this.t;
            // and at once the hunt comes, so she sees what a friend does
            this.spawnMonster(this.x + 20, this.y - 190);
            // the friend goes for it at once: this is what friends do
            const q = this.monsters[this.monsters.length - 1];
            const c = this.comps.find((cc) => cc.state === "follow");
            if (q && c) {
              c.state = "fight";
              c.t = 0;
              c.target = q;
              q.lure = c;
            }
            this.showPrompt("lesson", "Watch: your friend stands between you", { sub: "it runs at what hunts you, and gives its life to stop it", for: 5 });
          } else if (p && p.state !== "safe" && p.y > this.y - 60) this.showPrompt("lesson", "Catch it: ride into its path", { sub: "a friend of the field runs with you and protects you", at: { x: p.x, y: p.y } });
          else L.id = this.lessonPrey();
        } else if (this.t - L.t > 6 || !this.monsters.some(near)) this.lessonDone("A friend gave its life for you. Catch more as they cross.");
        break;
      }
      case "heart": {
        // one of the king's men comes up behind her, slowly; when it is right behind her she gives it her heart
        this.hearts = Math.max(this.hearts, 2);
        if (this.lastKill === "heart") {
          this.lastKill = undefined;
          this.lessonDone("A heart given: it remembered what it was. Bring back the others.");
          break;
        }
        const q = this.monsters.find(near);
        if (!q) this.spawnMonster(this.x, this.y - 200);
        else if (q.state === "run" && this.y - q.y > 80) q.y += 1.8;
        else if (this.y - q.y < 100) this.showPrompt("lesson", "Now: give it your heart", { key: "X", sub: "it costs one heart; it gets up as what it was", below: true });
        else this.showPrompt("lesson", "Let it come right behind you", { key: "X", sub: "then give it one of your hearts", below: true });
        break;
      }
      case "trap": {
        // nothing comes until she has dropped one: Z
        if (L.stage === 0) {
          this.clearArea((ox, oy) => Math.abs(ox - this.x) < 300 && oy > this.y + 40 && oy < ahead + 80, this.x - 320, this.x + 320, this.y + 20, ahead + 100);
          this.showPrompt("lesson", "Drop a trap behind you", { key: "Z", below: true });
          if (this.placed.some((tr) => tr.alive)) {
            const tr = this.placed.filter((t2) => t2.alive).slice(-1)[0];
            L.stage = 1;
            L.t = this.t;
            this.lastKill = undefined;
            this.spawnMonster(tr.x, tr.y - 70);
            this.slowMo = 3;
            this.showPrompt("lesson", "Here it comes: straight into the roots", { for: 4, below: true });
          }
        } else if (this.lastKill === "trap") this.lessonDone("Caught in the roots. Drop them when it runs right behind you.");
        else if (this.t - L.t > 6) {
          for (const q of this.monsters) if (near(q)) this.kill(q, "dawn");
          this.traps = Math.max(this.traps, 1);
          L.stage = 0;
        }
        break;
      }
      case "bow": {
        if (!this.monsters.some(near)) this.spawnMonster(this.x + 30, this.y - 240);
        // it keeps its distance while she learns
        for (const q of this.monsters) if (near(q) && this.y - q.y < 95) q.y = this.y - 95;
        if (!this.monsters.some((q) => near(q) && this.y - q.y < 130)) for (const q of this.monsters) if (near(q)) q.y += 3;
        this.arrows = Math.max(this.arrows, 1);
        const shots = this.shotsFired - (L.c0 ?? 0);
        if (this.lastKill === "arrow") {
          this.lessonDone("A clean shot. Aim at what hunts you.");
          this.lastKill = undefined;
        } else this.showPrompt("lesson", shots === 0 ? "Shoot it: hold, aim behind you, let go" : "Again: let go when the line points at it", { key: "Space", sub: shots === 0 ? "the line swings behind you" : "it is slowed for you: take your time", below: true });
        break;
      }
      case "rune": {
        if (MEMORIES[ch.i].rule === "rescue") {
          // the first gate is the lesson: it ends when a knot comes undone
          if (ch.pens?.some((p) => p.cut > 0 || p.state === "open")) this.lessonDone("The knot came undone. Every gate opens like that.");
          else if (!this.penReach()) {
            const p = ch.pens?.find((q) => q.state === "shut" && q.y > this.y);
            if (p) this.showPrompt("lesson", "Ride to the gate of the pen", { sub: "its knot is a rune", at: { x: penKnot(p.x, p.y, p.rx, p.ry, p.gateA, p.cut)[0], y: penKnot(p.x, p.y, p.rx, p.ry, p.gateA, p.cut)[1] } });
            else this.lesson = null;
          }
          break;
        }
        const stone = this.extra.find((p) => p.id === L.id && !p.taken);
        if (stone) this.showPrompt("lesson", "Ride through the rune-stone", { at: { x: stone.x, y: stone.y } });
        else if (this.lastCast && this.lastCast.ok && this.lastCast.t > L.t) this.lessonDone("The rune is cast.");
        else if (this.rune) this.showPrompt("lesson", "Cast it: R, then the arrow it shows", { key: "R" });
        else {
          const x = this.freeX(this.x, ahead + 120);
          L.id = this.nextId++;
          this.extra.push({ id: L.id, kind: "rune", x, y: ahead + 120 });
        }
        break;
      }
    }
  }
  /** a few chapters bring more hunters, the gentle ones fewer */
  private chapterHunters() {
    const rule = this.chapter ? MEMORIES[this.chapter.i].rule : undefined;
    const face = this.chapter?.face;
    const carry = this.chapter && MEMORIES[this.chapter.i].carry ? -1 : 0;
    // the last stretch of a few chapters is a little harder; the first four never are
    const late = this.chapter && this.chapter.seg >= 2 && !this.chapter.place && CHAPTER_LANDS[this.chapter.i].harder ? 1 : 0;
    return late + (rule === "flee" ? 3 : rule === "herd" || rule === "name" ? -1 : 0) + carry + (face === "land" ? 1 : face === "her" ? -1 : 0);
  }
  private whatOf(rule: ChapterRule): Chapter["todo"][number]["what"] {
    return rule === "quiet" ? "candle" : rule === "herd" ? "sheep" : rule === "wreath" ? "flower" : rule === "ward" ? "ward" : rule === "bloom" ? "core" : rule === "rescue" ? "pen" : rule === "rune" ? "rune" : "monster";
  }
  /** a chapter's task counts one more */
  private goalUp(rule: ChapterRule, x: number, y: number) {
    const ch = this.chapter;
    if (!ch || MEMORIES[ch.i].rule !== rule) return;
    ch.goal++;
    const need = this.needOf(ch) ?? 1;
    // and the land answers: a burst of flowers where it was done
    this.burst(x, y - 10, this.o.settings.calm ? 6 : 16, ["#ffffff", "#f6c0cc", "#ffe070", "#8ae05a"], 60);
    if (ch.goal < need) sfx.bloom();
    this.float(x, y - 50, ch.goal >= need ? "✦ all of it" : `✦ ${ch.goal} / ${need}`, "#c8ffd8");
    if (ch.goal === need) sfx.fanfare();
  }
  private stretchStep(ch: Chapter, m: number) {
    const rule = MEMORIES[ch.i].rule;
    // all of it done: nothing more comes along the road
    const need = this.needOf(ch);
    if (need !== undefined && ch.goal >= need) ch.todo = [];
    const ahead = this.y + (VIEW_H - this.PY) + 60;
    for (const t of ch.todo) {
      if (m < t.m) continue;
      t.m = Infinity;
      switch (t.what) {
        case "sheep":
          this.putSheep(ch, ahead);
          break;
        case "ward":
          this.putGlyph(ch, ahead);
          break;
        case "pen":
          this.putPen(ch, ahead);
          break;
        case "core":
          this.putCore(ch, ahead);
          break;
        case "flower":
          this.putBlooms(ch, ahead);
          break;
        case "monster":
          if (this.monsters.filter((q) => this.hunting(q)).length < 3) this.spawnMonster();
          break;
        case "patch": {
          const x = this.freeX(this.x + (Math.random() - 0.5) * 260, ahead);
          this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - ahead) * 1.6) < 60, x - 80, x + 80, ahead - 60, ahead + 60);
          ch.patches.push({ x, y: ahead, r: 40, beast: (["hare", "fox", "deer"] as const)[Math.floor(Math.random() * 3)], side: Math.random() < 0.5 ? -1 : 1 });
          break;
        }
        case "animal":
          this.nextAnimal = -1;
          break;
        case "candle": {
          const x = this.freeX(this.x + (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 190), ahead);
          this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - ahead) * 1.6) < 50, x - 70, x + 70, ahead - 60, ahead + 60);
          // (in the graveyard where hearts are given the candles already burn: they are only the place)
          ch.patches.push({ x, y: ahead, r: 22, candle: true, seg: ch.seg, healed: rule === "quiet" ? undefined : this.t });
          break;
        }
        case "shade":
          this.putShade();
          break;
        case "sign": {
          const x = this.freeX(this.x + (Math.random() - 0.5) * 220, ahead);
          this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - ahead) * 1.3) < 44, x - 60, x + 60, ahead - 60, ahead + 60, true);
          this.returnStones.push({ id: this.nextId++, x, y: ahead, ph: Math.random() * 6 });
          if (!this.o.seenKinds.includes("returnSign")) {
            this.o.seenKinds.push("returnSign");
            this.showPrompt("sign", "A golden sign", { sub: `ride through it. With ${RETURN_RUNES.need} of them he may remember who he was`, at: { x, y: ahead }, for: 6 });
          }
          break;
        }
        case "rune": {
          const x = this.freeX(this.x + (Math.random() - 0.5) * 160, ahead);
          this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - ahead) * 1.3) < 44, x - 60, x + 60, ahead - 60, ahead + 60);
          this.extra.push({ id: this.nextId++, kind: "rune", x, y: ahead });
          break;
        }
      }
    }
    ch.todo = ch.todo.filter((t) => t.m !== Infinity);
    // a chapter that asks for so many goes on until it has them all: what was missed comes again further on
    if (need !== undefined && ch.goal < need && !ch.todo.some((t) => t.what !== "candle") && rule && rule !== "name" && m - ch.startM > 120) {
      const live =
        rule === "quiet" ? ch.patches.filter((p) => p.candle && p.healed === undefined && p.y > this.y - 30).length
          : rule === "bloom" ? (ch.cores ?? []).filter((c) => c.state === "rot").length
            : rule === "rescue" ? (ch.pens ?? []).filter((p) => p.state === "shut").length
              : rule === "ward" ? (ch.glyphs ?? []).filter((q) => q.state === "lit").length
            : rule === "herd" ? (ch.flock ?? []).filter((q) => q.state === "graze" || q.state === "flee").length
              : 0;
      if (ch.goal + live < need && rule !== "light") {
        ch.todo.push({ m: m + (rule === "quiet" ? 30 : rule === "bloom" ? 40 : rule === "wreath" ? 22 : rule === "herd" ? 26 : rule === "ward" ? 45 : rule === "rescue" ? 50 : 45), what: this.whatOf(rule) });
        if (rule === "trap") this.traps = Math.max(this.traps, 1);
        if (rule === "fight") this.arrows = Math.max(this.arrows, MEMORIES[ch.i].by === "arrow" ? 6 : 3);
        if (!ch.moreSaid && m - ch.startM > MISSION.chapter.seg * 3 - 250) {
          ch.moreSaid = true;
          this.say(`Not all of it yet: ${ch.goal} of ${need}. The hour waits for the rest.`, true);
        }
      }
    }
    // the bare patches green where she rides over them
    for (const p of ch.patches) {
      if (p.healed === undefined && Math.hypot(p.x - this.x, (p.y - this.y) * 1.5) < p.r + 8) {
        p.healed = this.t;
        if (p.candle) {
          // a candle on a grave: lit by riding past it, quietly
          this.burst(p.x, p.y - 20, 14, ["#fff4c0", "#ffd84a"], 40);
          sfx.chime();
          this.goalUp("quiet", p.x, p.y);
          continue;
        }
        for (let k = 0; k < 10; k++) this.bloomAt(p.x + (Math.random() - 0.5) * p.r * 1.6, p.y + (Math.random() - 0.5) * p.r * 0.8);
        // a tree grows out of it, as on the endless road
        this.trees.push({ x: p.x + (p.side ?? 1) * p.r * 0.9, y: p.y - 4, big: false, t: this.t + 0.2 });
        this.burst(p.x, p.y - 6, 26, ["#b8ffe0", "#ffffff", "#8ae05a", "#ffd0e8"], 70);
        sfx.chime();
        this.goalUp("bloom", p.x, p.y);
      }
    }
    ch.patches = ch.patches.filter((p) => p.y > this.y - this.PY - 80);
  }
  /** the bare patches: black earth with dead stalks, or a green ring of flowers once healed */
  /**
   * the patches: "ground" draws the mires and glades flat on the ground, under everything standing;
   * "stand" draws one candle grave in its place among the trees; "beacon" (over the grey and the mist) only
   * a soft light where something is still to be done, so it can be found
   */
  private drawPatches(mode: "ground" | "beacon" = "ground", only?: Chapter["patches"][number]) {
    const ch = this.chapter;
    if (!ch) return;
    const g = this.ctx;
    for (const p of only ? [only] : ch.patches) {
      const x = this.sx(p.x);
      const y = this.sy(p.y);
      if (y < -60 || y > VIEW_H + 60) continue;
      if (mode === "beacon") {
        if (p.healed !== undefined) continue;
        this.glow(x, y - (p.candle ? 12 : 0), p.candle ? 40 : p.r * 1.6, p.candle ? "255,236,170" : "200,255,200", 0.22 + Math.sin(this.t * 3 + p.x) * 0.06);
        continue;
      }
      if (p.candle && !only) continue;
      if (!p.candle && only) continue;
      if (p.candle) {
        // a small Celtic cross in the snow, and a candle before it: dark, or lit
        const lit = p.healed !== undefined && this.peakK("candles") === 0;
        if (!lit) this.glow(x, y, 46, "255,236,170", 0.14 + Math.sin(this.t * 3 + p.x) * 0.05);
        g.fillStyle = "#eef3f6";
        g.beginPath();
        g.ellipse(x, y + 4, 26, 10, 0, 0, Math.PI * 2);
        g.fill();
        celticCross(g, x, y + 2, 38);
        g.strokeStyle = "#1b1712";
        g.lineWidth = 1.4;
        g.fillStyle = "#f6f1e4";
        g.fillRect(x + 9, y - 10, 5, 10);
        g.strokeRect(x + 9, y - 10, 5, 10);
        if (lit) {
          this.glow(x + 11, y - 14, 30, "255,210,120", 0.6 + Math.sin(this.t * 11 + p.x) * 0.08);
          g.fillStyle = "#ffd84a";
          g.beginPath();
          g.ellipse(x + 11.5, y - 15, 2.4, 4.2, 0, 0, Math.PI * 2);
          g.fill();
        } else {
          g.strokeStyle = "rgba(255,236,170,0.8)";
          g.setLineDash([3, 4]);
          g.beginPath();
          g.ellipse(x, y + 2, 30, 13, 0, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
        }
        continue;
      }
      // a mire choked with rot; healed, a little glade: moss, a clear pond, a tree growing, an animal come home
      const R = rng(Math.round(p.x * 13 + p.y));
      const mud: [number, number, number, number][] = [];
      for (let q = 0; q < 4; q++) mud.push([x + (R() - 0.5) * p.r * 1.2, y + (R() - 0.5) * p.r * 0.4, p.r * (0.55 + R() * 0.3), p.r * (0.28 + R() * 0.12)]);
      const k = p.healed === undefined ? 0 : Math.min(1, (this.t - p.healed) / 0.8);
      if (k < 1) {
        g.globalAlpha = 1 - k;
        this.glow(x, y, p.r * 1.9, "200,255,200", 0.12 + Math.sin(this.t * 3 + p.x) * 0.05);
        for (const [mx, my, rx, ry] of mud) {
          g.fillStyle = "#241a12";
          g.beginPath();
          g.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#3a2c1e";
          g.beginPath();
          g.ellipse(mx - 3, my - 2, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#130e09";
        g.beginPath();
        g.ellipse(x, y, p.r * 0.45, p.r * 0.2, 0, 0, Math.PI * 2);
        g.fill();
        // bubbles of rot coming up
        for (let q = 0; q < 4; q++) {
          const ph = this.o.settings.calm ? 0.5 : (((this.t * 0.6 + q * 0.29 + p.x * 0.01) % 1) + 1) % 1;
          g.fillStyle = `rgba(110,150,60,${(0.7 * (1 - ph)).toFixed(2)})`;
          g.beginPath();
          g.arc(x - p.r * 0.3 + q * p.r * 0.2, y - 2 + (q % 2) * 3, 1.4 + ph * 3, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = "rgba(160,255,170,0.75)";
        g.lineWidth = 2;
        g.setLineDash([4, 6]);
        g.beginPath();
        g.ellipse(x, y, p.r * 1.15, p.r * 0.55, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      }
      if (k > 0) {
        g.globalAlpha = k;
        for (const [mx, my, rx, ry] of mud) {
          g.fillStyle = "#4a8a34";
          g.beginPath();
          g.ellipse(mx, my, rx + 4, ry + 3, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#62a844";
          g.beginPath();
          g.ellipse(mx - 3, my - 3, rx * 0.65, ry * 0.55, 0, 0, Math.PI * 2);
          g.fill();
        }
        const wg = g.createRadialGradient(x - 5, y - 2, 1, x, y, p.r * 0.5);
        wg.addColorStop(0, "#e8fdff");
        wg.addColorStop(0.45, "#6fd2dc");
        wg.addColorStop(1, "#22707e");
        g.fillStyle = wg;
        g.beginPath();
        g.ellipse(x, y, p.r * 0.5 * k + 3, p.r * 0.22 * k + 2, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#3a6a2a";
        g.lineWidth = 1.6;
        g.stroke();
        for (let q = 0; q < 10; q++) {
          g.fillStyle = ["#ffd0e8", "#ffffff", "#ffe46a"][q % 3];
          g.beginPath();
          g.arc(x + Math.cos(q * 2.3) * p.r * 0.95, y + Math.sin(q * 2.3) * p.r * 0.42, 2, 0, Math.PI * 2);
          g.fill();
        }
        // an animal come home to it
        const fr = p.beast ? this.life.animals[p.beast] : undefined;
        if (fr) this.putFlip(fr[0], x - (p.side ?? 1) * p.r * 0.9, y + 4, (p.side ?? 1) > 0);
        g.globalAlpha = 1;
      }
    }
  }

  private putShade() {
    const ch = this.chapter!;
    ch.shadesPut++;
    if (!this.knows("heart")) return;
    const y = this.y + (VIEW_H - this.PY) + 50;
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = this.freeX(this.x + side * (60 + Math.random() * 60), y);
    // their house stands well behind them, away from the road: a real house, solid, for her and for the monsters
    const hx = x + side * 112;
    const hy = y - 24;
    this.clearArea((ox, oy) => Math.abs(ox - (x + side * 56)) < 130 && oy > y - 100 && oy < y + 50, x - 200, x + 200, y - 110, y + 60);
    const [hw, hh] = SIZE.cottage;
    const hc = this.cell(Math.floor(hx / CELL), Math.floor(hy / CELL));
    hc.obs.push({ id: this.nextId++, kind: "cottage", x: hx, y: hy, w: hw, h: hh, v: Math.floor(Math.random() * 2) });
    this.shades.push({ id: this.nextId++, x, y, v: Math.floor(Math.random() * VILLAGER_KINDS), state: "wait", t: 0, rot: 0.25, side });
    if (!this.o.seenKinds.includes("shade")) {
      this.o.seenKinds.push("shade");
      this.say("Someone stands by the road, half taken by the rot. Ride through the ring round them to give them one of your hearts. You don't have to.", true);
    }
    // after the graveyard, the first one in a chapter is marked as what it is: a choice, not the task
    if (MEMORIES[ch.i].rule !== "give" && !ch.shadeSaid && ch.i > 2) {
      ch.shadeSaid = true;
      this.showPrompt("shade", "Optional: give a heart", { sub: "not this chapter's task, but each one saved helps the story's end", at: { x, y }, for: 4 });
    }
  }

  private shadeStep(dt: number) {
    for (const s of this.shades) {
      s.t += dt;
      if (s.state === "wait") {
        // the rot climbs them as she comes nearer
        s.rot = Math.max(s.rot, Math.min(0.7, 0.25 + (1 - Math.max(0, s.y - this.y) / 450) * 0.45));
        if (Math.abs(s.x - this.x) < 28 && Math.abs(s.y - this.y) < 22) {
          if (this.hearts >= 2) {
            this.hearts--;
            s.state = "saved";
            s.t = 0;
            this.stats.souls++;
            if (this.chapter) this.chapter.saved = (this.chapter.saved ?? 0) + 1;
            this.goalUp("give", s.x, s.y);
            if (this.chapter && MEMORIES[this.chapter.i].rule === "give") s.owesBack = true;
            this.float(this.x, this.y - 40, "−1 ♥", "#ff8a8a");
            this.burst(s.x, s.y - 16, 30, ["#ffffff", "#fff4a0", "#b8ffe0"], 80);
            this.float(s.x, s.y - 46, ["Thank you.", "Bless you.", "I'll remember you.", "Thank you, lady."][s.id % 4], "#fff4d8");
            sfx.chime();
            (this.used("heart"), this.o.onEvent({ type: "shade", saved: true }));
            // a heart given brings the spring back where she stands, and the memory closer
            if (this.chapter) {
              this.chapter.given = (this.chapter.given ?? 0) + 1;
              for (let k = 0; k < 14; k++) this.bloomAt(s.x + (Math.random() - 0.5) * 120, s.y + (Math.random() - 0.5) * 60);
              this.float(s.x, s.y - 70, "spring comes back · the memory comes closer", "#b8ffe0");
            }
          } else if (!s.told) {
            s.told = true;
            this.say("You have one heart left. Give it, and you die: you can't.", true);
          }
        } else if (this.y > s.y + 34) {
          s.state = "turning";
          s.t = 0;
          const cry = ["No! Don't leave me!", "It's in me… help!", "No, no, I'm changing!", "Lady, please!"][s.id % 4];
          this.float(s.x, s.y - 50, cry, "#ff9a9a");
          this.say(`“${cry}” The rot takes them.`);
        }
      } else if (s.state === "turning") {
        s.rot = Math.min(1, s.rot + dt * 0.5);
        if (s.t > 1.8) {
          s.state = "gone";
          this.owed++;
          if (this.chapter) this.chapter.lostSouls = (this.chapter.lostSouls ?? 0) + 1;
          this.burst(s.x, s.y - 14, 18, ["#1a1420", "#3a5a1a", "#7dff4f"], 60);
          this.o.onEvent({ type: "shade", saved: false });
        }
      } else if (s.state === "saved") {
        // in the graveyard of hearts, what was given comes back a moment later: their thanks, a heart
        if (s.owesBack && s.t > 1.6) {
          s.owesBack = false;
          if (this.hearts < this.maxHearts) this.hearts++;
          this.float(this.x, this.y - 40, "+1 ♥ given back", "#ffd0d8");
          sfx.pick();
        }
        if (s.t > 3) s.state = "gone";
      }
    }
    this.shades = this.shades.filter((s) => s.state !== "gone" && s.y > this.y - 600);
  }

  /* ---------------- what comes back by itself, the endless ride's events, the end of the hunt ---------------- */

  private armoury(dt: number) {
    // weapons and hearts are found on the road again in every mode: nothing comes back by itself
    const R = null as typeof ENDLESS | typeof EXTREME | null;
    if (!R || this.o.showcase) return;
    const g = this.regen;
    g.a += dt;
    g.t += dt;
    g.s += dt;
    if (g.a >= R.arrowEvery) {
      g.a = 0;
      if (this.arrows < R.maxArrows) this.arrows++;
    }
    if (g.t >= R.trapEvery) {
      g.t = 0;
      if (this.traps < R.maxTraps) this.traps++;
    }
    if (this.mode === "extreme") {
      g.h += dt;
      if (g.h >= EXTREME.healEvery) {
        g.h = 0;
        if (this.hearts < this.maxHearts) {
          this.hearts++;
          this.float(this.x, this.y - 40, "+♥", "#ff8aa0");
          this.say("You held on: a heart comes back.");
        }
      }
    }
  }

  private eventStep(dt: number) {
    if (this.o.showcase) return;
    if (this.calmT > 0) this.calmT -= dt;
    const e = this.event;
    if (!e) {
      if (this.runT < this.nextEventT) return;
      const order: EndlessEvent[] = ["storm", "fords", "runes", "boss"];
      const name = order[this.eventN++ % order.length];
      this.event = { name, t: 0, len: EVENTS[name].len };
      this.nextEventT = this.runT + ENDLESS.every;
      if (name === "boss") this.bossDone = false;
      if (name === "fords") this.fordAtM = Math.min(this.fordAtM, this.metres + 40);
      sfx.chime();
      this.say(EVENTS[name].say, true);
      this.o.onEvent({ type: "event", name: EVENTS[name].name });
      return;
    }
    e.t += dt;
    if (e.name === "storm" && Math.random() < dt / 5 && !this.o.settings.calm) {
      this.flash = 0.35;
      sfx.crash();
    }
    if (e.name === "runes" && this.runT >= this.nextRuneT && !this.rune) {
      this.nextRuneT = this.runT + 8;
      const y = this.y + (VIEW_H - this.PY) + 80;
      const x = this.freeX(this.x + (Math.random() - 0.5) * 200, y);
      this.clearArea((ox, oy) => Math.hypot(ox - x, (oy - y) * 1.3) < 44, x - 60, x + 60, y - 60, y + 60);
      this.extra.push({ id: this.nextId++, kind: "rune", x, y });
    }
    const bossGone = e.name === "boss" && e.t > 8 && !this.monsters.some((q) => q.type === "colossus" && q.state !== "gone" && q.state !== "dying");
    if (e.t >= e.len || bossGone) {
      this.event = null;
      this.calmT = ENDLESS.calm;
      for (const q of this.monsters) if (this.hunting(q)) q.blind = Math.max(q.blind, ENDLESS.calm * 0.6);
      this.say("The land goes quiet for a while. Breathe.", true);
      this.o.onEvent({ type: "event", name: "Quiet" });
    }
  }

  /* ---------------- May Morning: one great wreath in five minutes, and the sheep that run from her ---------------- */
  private may: MayRide | null = null;
  private mayStep(dt: number) {
    const M = this.may;
    if (!M || this.won || this.dead) return;
    const m = this.metres;
    const ahead = this.y + (VIEW_H - this.PY) + 60;
    if (m >= M.nextFlowerM && M.wreath.got < M.wreath.seq.length) {
      M.nextFlowerM = m + MAY.flowerGap[0] + Math.random() * (MAY.flowerGap[1] - MAY.flowerGap[0]);
      this.putBlooms(M, ahead);
    }
    if (m >= M.nextSheepM) {
      M.nextSheepM = m + MAY.sheepGap[0] + Math.random() * (MAY.sheepGap[1] - MAY.sheepGap[0]);
      this.putSheep(M, ahead + 40);
    }
    const before = M.herded;
    this.herdStep(M, dt);
    if (M.herded > before) this.float(this.x, this.y - 70, `🐑 +${MAY[M.level].sheep} 🌿`, "#ffe08a");

    const had = M.wreath.got;
    this.wreathStep(M, dt);
    this.stats.flowers = M.wreath.got;
    this.stats.flowersOf = M.wreath.seq.length;
    this.stats.sheep = M.herded;
    if (M.wreath.got >= M.wreath.seq.length && had < M.wreath.seq.length) this.mayWon();
  }
  private mayWon() {
    const M = this.may!;
    const L = MAY[M.level];
    this.won = 0.0001;
    const n = L.boughs + M.herded * L.sheep;
    this.bough(n, this.x, this.y);
    this.score = M.wreath.seq.length * 10 + M.herded * 5 + Math.max(0, Math.floor(MAY.time - this.runT));
    sfx.fanfare();
    this.burst(this.x, this.y - 20, this.o.settings.calm ? 20 : 60, ["#e8435a", "#ffe46a", "#5a8af0", "#ffffff", "#c070e0"], 160);
    this.say(`The May wreath is whole: ${M.wreath.seq.length} flowers${M.herded ? `, and ${M.herded} ${M.herded === 1 ? "sheep" : "sheep"} caught` : ""}. ${n} golden boughs.`, true);
  }
  private mayLost() {
    const M = this.may!;
    this.endCause = `The wreath was not finished: ${M.wreath.got} of ${M.wreath.seq.length}.`;
    this.say(this.endCause, true);
    this.finish(false);
  }

  /* ---------------- the end of the mission ---------------- */

  /** where the last ride stops: a little way on, and never further, whatever she does */
  private finaleStop = 0;
  private startFinale() {
    this.finaleT = 0.0001;
    this.finaleStop = this.y + 70;
    for (const q of this.monsters) if (this.hunting(q) || q.state === "emerge") this.kill(q, "dawn");
    this.reborn = this.hearts;
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    sfx.chime();
    // without every memory whole, no spring comes: the land stays grey, nobody gathers
    if (this.mode === "mission" && !this.allWhole()) {
      this.noSpring = true;
      this.reborn = 0;
      this.cheer = [];
      this.say(this.isRedeemed ? "No spring comes. He walks beside you; behind you, the dark stirs." : "No spring comes. You know everything now. Behind you the dark spreads like ink.", true);
      return;
    }
    const W = this.W;
    // the rot dissolves: pits, thorns and dead wood go; trees and stones stay, and it is a meadow
    const obs: Obstacle[] = [];
    for (let i = Math.floor((this.x - W) / CELL); i <= Math.floor((this.x + W) / CELL); i++)
      for (let j = Math.floor((this.y - 300) / CELL); j <= Math.floor((this.y + 600) / CELL); j++)
        for (const o of this.cell(i, j).obs) {
          if (o.dead) continue;
          if (o.kind === "pit" && !o.scar) obs.push(o);
          else if (o.kind === "pit" || o.kind === "thorns" || o.kind === "log") {
            o.dead = true;
            this.burst(o.x, o.y - 6, 6, ["#ffe46a", "#ffffff", "#b8ffe0"], 50);
          } else obs.push(o);
        }
    const n = Math.min(40, 4 + this.stats.souls * 2 + this.savedRun.length);
    const spots: [number, number][] = [];
    this.wells = obs.filter((o) => o.kind === "pit");
    const clear = (x: number, y: number) => obs.every((o) => Math.abs(o.x - x) > o.w / 2 + 14 || y < o.y - 4 || y > o.y + o.h / 2 + 40);
    for (let i = 0; i < n + this.reborn; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = this.x + (Math.random() - 0.5) * Math.min(W * 0.9, 700);
        y = this.y + 60 + Math.random() * 280;
        if (Math.abs(x - this.x) < 50 && y < this.y + 120) continue;
        if (clear(x, y) && spots.every(([sx, sy]) => Math.hypot(sx - x, (sy - y) * 1.6) > 22)) break;
      }
      // the reborn come up out of the wells, when there are wells to come out of
      const w = i >= n && this.wells.length ? this.wells[(i - n) % this.wells.length] : undefined;
      spots.push(w ? [w.x + ((i % 3) - 1) * 16, w.y + 14 + Math.floor(i / 3) % 2 * 10] : [x, y]);
    }
    this.cheer = spots.map(([x, y], i) => ({
      x, y, v: Math.floor(Math.random() * VILLAGER_KINDS),
      at: i < n ? 1.6 + i * 0.06 : 6.2 + (i - n) * 0.55,
      reborn: i >= n,
    }));
    const groves: VillageKind[] = this.savedRun.map((_, k) => (k % 2 ? "village" : "hamlet"));
    groves.slice(0, 14).forEach((sz, i) => {
      const left = i % 2 === 0;
      this.trees.push({
        x: this.x + (left ? -1 : 1) * (130 + Math.random() * Math.min(260, W / 2 - 150)),
        y: this.y - 40 + Math.random() * 320,
        big: sz === "village",
        t: this.t + 0.8 + i * 0.25,
      });
    });
  }

  /** the end: no more hunt, the land blooms round her, the saved gather, and her hearts become people */
  private finaleStep(dt: number) {
    this.finaleT += dt;
    // spring: the grey lifts; no spring: it closes in
    this.forgetVis += ((this.noSpring ? 0.95 : 0) - this.forgetVis) * Math.min(1, dt * 1.5);
    this.speed *= Math.exp(-dt * 3.2);
    this.y = Math.min(this.finaleStop, this.y + this.speed * dt);
    this.vx = 0;
    this.camX += (this.x - this.camX) * Math.min(1, dt * 2);
    this.particles(dt);
    const last = 6.2 + this.reborn * 0.55;
    for (const c of this.cheer)
      if (c.reborn && this.finaleT >= c.at && this.finaleT - dt < c.at) {
        this.hearts = Math.max(0, this.hearts - 1);
        this.burst(c.x, c.y - 16, 18, ["#ffffff", "#fff4a0", "#b8ffe0"], 70);
        sfx.pick();
      }
    if (this.finaleT > last + 3.2) this.finish(true);
  }

  /** jump to the last moment of the finale */
  skipFinale() {
    if (!this.finaleT) return;
    this.finaleT = 6.2 + this.reborn * 0.55 + 2.4;
    this.hearts = 0;
  }

  /* ---------------- The First Morning: the lesson ---------------- */

  private tutorialNext() {
    const T = this.tut;
    // the next lesson she can take: skills not yet remembered in the story are left out
    do T.k++;
    while (T.k < Game.TUT_ORDER.length && Game.TUT_ORDER[T.k].skill && !this.knows(Game.TUT_ORDER[T.k].skill!));
    T.step = T.k < Game.TUT_ORDER.length ? Game.TUT_ORDER[T.k].step : 99;
    T.t = this.t;
    T.x0 = this.x;
    T.fail = false;
    const ahead = this.y + (VIEW_H - this.PY) + 40;
    const put = (kind: Kind, x: number, y: number) => {
      const [w, h] = SIZE[kind];
      this.cell(Math.floor(x / CELL), Math.floor(y / CELL)).obs.push({ id: this.nextId++, kind, x, y, w, h, v: 0 });
    };
    const say = (t: string) => this.say(t, true);
    switch (T.step) {
      case 0:
        say("Tutorial: the first morning. Brigid wakes at the bottom of the ravine, on the back of a great elk. Steer with ← → (A D, or the buttons below).");
        break;
      case 1:
        put("log", this.x, ahead);
        T.y = ahead;
        say("A fallen trunk lies across the way. Jump it: ↑ (W). Wood on the ground is always jumped.");
        break;
      case 2:
        put("arch", this.x, ahead);
        T.y = ahead;
        say("A stone arch. Duck under its middle: ↓ (S). The pillars are solid.");
        break;
      case 3:
        for (let k = 0; k < 3; k++) this.extra.push({ id: this.nextId++, kind: "heart", x: this.x + (k - 1) * 70, y: ahead + k * 20 });
        T.y = ahead + 60;
        T.c0 = this.hearts;
        say("Hearts lie here, for the lesson. They are your life. In the mission one comes back with every memory she wins back. Take one.");
        break;
      case 4:
        T.c0 = this.stats.crashed;
        this.spawnMonster();
        for (let k = 0; k < 4; k++) put("tree", this.x + (k % 2 ? 70 : -70), ahead + 60 + k * 170);
        T.y = ahead + 900;
        say("Something has followed you out of the dark. You can't outrun it. Ride close past a tree and it will run straight into it.");
        break;
      case 5:
        this.lastKill = undefined;
        this.hearts = Math.max(this.hearts, 3);
        this.spawnMonster(this.x, this.y - 170);
        say("One of the king's men, turned by the rot. Let it come right behind you, then press X: you give it one of your hearts. It falls, and gets up as what it was: a man who goes home, or a beast who runs with you. Your last heart you always keep.");
        break;
      case 6: {
        T.c0 = this.stats.lamps;
        this.lamp = null;
        say("Your garland. Flowers grow on the road in rows of three; the garland at the top shows which one it wants next. Ride through the right ones, in order. A whole garland gives golden boughs: with them you buy upgrades at the forge.");
        break;
      }
      case 7:
        this.lastKill = undefined;
        this.arrows = 5;
        this.spawnMonster(this.x + 40, this.y - 230);
        say("A bow and five arrows. Hold Space: a line swings behind you. Let go when it points at the monster.");
        break;
      case 8:
        this.lastKill = undefined;
        this.traps = 2;
        this.spawnMonster(this.x, this.y - 190);
        say("Root traps. When the monster runs right behind you, drop one with Z: it runs into it.");
        break;
      case 10:
        this.rune = "light";
        this.spawnMonster(this.x, this.y - 220);
        say("A rune-stone: Light. Press R: one arrow lights up over the rune; press that arrow. A rune cast right sends a ring of green fire out round you, and it burns every monster it reaches.");
        break;
      case 11: {
        // an animal crosses the road: ride into its path
        const dir = Math.random() < 0.5 ? -1 : 1;
        const sp = 90;
        const dy = 230;
        const when = dy / Math.max(40, this.speed - 40);
        this.prey.push({ id: this.nextId++, kind: "hare", v: 0, x: this.x - dir * sp * when, y: this.y + dy, vx: dir * sp, vy: 40, state: "run", t: 0, dir });
        T.c0 = this.comps.length;
        T.y = this.y + dy + 200;
        say("A hare is crossing. Ride right into its path and it runs with you: a friend that stands between you and the hunt.");
        break;
      }
      default: {
        const left = Game.TUT_ORDER.filter((o) => o.skill && !this.knows(o.skill)).map((o) => SKILL_INFO[o.skill!].name.toLowerCase());
        say(left.length ? `That is all you remember for now. The story gives back the rest (${left.join(", ")}), and each comes here as a lesson.` : "You are ready. The mission begins where the rot is deepest.");
        this.o.onEvent({ type: "tutorial", step: T.step, done: true });
        this.finish(true);
        return;
      }
    }
    this.o.onEvent({ type: "tutorial", step: T.step, done: false });
  }

  private tutorialStep() {
    const T = this.tut;
    const again = (why: string) => {
      this.say(why, true);
      T.k--;
      this.tutorialNext();
    };
    switch (T.step) {
      case 0:
        if (Math.abs(this.x - T.x0) > 60 && this.t - T.t > 1.5) this.tutorialNext();
        break;
      case 1:
      case 2:
        if (this.y > T.y + 30) {
          if (T.fail) again("Not quite. Again.");
          else this.tutorialNext();
        }
        break;
      case 3:
        if (this.hearts > T.c0) this.tutorialNext();
        else if (this.y > T.y + 80) again("You rode past it. Another one.");
        break;
      case 4:
        if (this.stats.crashed > T.c0) {
          for (const q of this.monsters) if (this.hunting(q) || q.state === "emerge" || q.state === "stunned") this.kill(q, "dawn");
          this.say("That is the whole art of it: you lead them into the land.", true);
          this.tutorialNext();
        } else if (this.y > T.y) {
          for (const q of this.monsters) this.kill(q, "dawn");
          again("Let's try that again: pass close by a tree, and it will follow you into it.");
        }
        break;
      case 6:
        if (this.stats.lamps > T.c0) {
          this.lamp = null;
          this.lights = [];
          this.float(this.x, this.y - 80, `+${BOUGHS.lamp} 🌿 golden boughs`, "#ffe08a");
          this.say(`The garland is whole: ${BOUGHS.lamp} golden boughs. On the endless ride and in the hunt they gather; at the forge they buy a better bow, stronger traps and runes, swifter shoes for your mount.`, true);
          this.tutorialNext();
        }
        break;
      case 5:
      case 7:
      case 8: {
        const want = T.step === 7 ? "arrow" : T.step === 8 ? "trap" : "heart";
        const alive = this.monsters.some((q) => this.hunting(q) || q.state === "emerge");
        if (T.step === 5) this.hearts = Math.max(this.hearts, 2);
        if (this.lastKill === want) {
          this.say(T.step === 7 ? "A clean shot." : T.step === 8 ? "Caught in the roots." : "A heart given: it remembered what it was.", true);
          this.tutorialNext();
        } else if (!alive && this.t - T.t > 1.5) {
          // it died some other way, or ran off: another one, and more of what you need
          if (T.step === 7) this.arrows = Math.max(this.arrows, 5);
          if (T.step === 8) this.traps = Math.max(this.traps, 2);
          this.lastKill = undefined;
          this.spawnMonster(this.x + (T.step === 7 ? 40 : 0), this.y - 200);
          this.say(T.step === 7 ? "Another one. Hold Space, aim, let go." : T.step === 8 ? "Another one. Z when it is right behind you." : "Another one. X when it is right behind you.", true);
        } else if (T.step === 5) {
          // it comes on, slowly, so she does not wait long
          const q = this.monsters.find((q2) => this.hunting(q2));
          if (q && q.state === "run" && this.y - q.y > 80) q.y += 1.6;
        } else if (T.step === 7 && this.arrows <= 0 && this.shots.length === 0) {
          this.arrows = 5;
          this.say("Five more arrows. The line swings: let go when it points at the monster.", true);
        } else if (T.step === 8 && this.traps <= 0 && !this.placed.some((tr) => tr.alive)) {
          this.traps = 2;
          this.say("Two more traps. Drop one when the monster is right behind you.", true);
        }
        break;
      }
      case 11:
        if (this.comps.length > T.c0) {
          this.say("It runs with you now. When the hunt is on your last heart, it stands between you.", true);
          this.tutorialNext();
        } else if (this.y > T.y) {
          this.prey = [];
          again("It got past you. Another one: steer into its path.");
        }
        break;
      case 10: {
        const c = this.casting;
        const lc = this.lastCast && this.lastCast.t > T.t ? this.lastCast : undefined;
        if (lc?.ok && this.t - lc.t > 1) {
          for (const q of this.monsters) if (this.hunting(q) || q.state === "emerge" || q.state === "stunned") this.kill(q, "dawn");
          this.tutorialNext();
        } else if (lc && !lc.ok && this.t - lc.t > 1) {
          for (const q of this.monsters) this.kill(q, "dawn");
          again("Wrong arrow. Another stone: press R, then the arrow that lights up.");
        } else if (!this.monsters.some((q) => this.hunting(q) || q.state === "emerge" || q.state === "stunned") && !c && this.t - T.t > 2) {
          this.spawnMonster(this.x, this.y - 220);
        }
        break;
      }
    }
  }

  /** animals crossing the road, and the people of the villages */
  private wildlife(dt: number) {
    const m = this.metres;
    if (this.mode !== "tutorial" && !this.epi && m + this.mOff >= this.nextAnimal && this.knows("friends")) {
      const [a, b] = LIFE.animalGap;
      // in the chapter of friends they cross twice as often
      const k2 = this.mode === "mission" && this.chapter?.i === 1 ? 0.5 : 1;
      this.nextAnimal = m + this.mOff + (a + Math.random() * (b - a)) * k2;
      const kinds: AnimalId[] = this.biome <= 1 ? ["hare"] : ["hare", "hare", "fox", "deer"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const dir = Math.random() < 0.5 ? -1 : 1;
      const sp = kind === "hare" ? 120 : kind === "fox" ? 130 : 140;
      // it comes in from the side and crosses your line about when the hunt behind you gets there
      const dy = 170 + Math.random() * 100;
      const vy = 50 + Math.random() * 30;
      let lag = Infinity;
      for (const q of this.monsters) if (this.hunting(q)) lag = Math.min(lag, this.y - q.y);
      lag = Number.isFinite(lag) ? Math.max(40, Math.min(300, lag)) : 120;
      // sometimes a little early, sometimes late: whether the hunt meets it is partly up to you
      const when = ((dy + lag) / Math.max(40, this.speed * (1 + TUNE.monsterGain) - vy)) * (0.7 + Math.random() * 0.6);
      this.prey.push({
        id: this.nextId++, kind, v: 0, x: this.x - dir * sp * when, y: this.y + dy,
        vx: dir * sp, vy, state: "run", t: Math.random(), dir,
      });
      if (!this.o.seenKinds.includes("prey")) {
        this.o.seenKinds.push("prey");
        this.say(`An animal is crossing. Catch it as it runs (ride right into its path) and it becomes your companion.`, true);
        this.o.onEvent({ type: "seenKind", kind: "prey" });
        this.say(
          this.mode === "endless"
            ? `A ${kind} is crossing. The monsters are hungry: if one catches it, it stops to eat, then runs faster, and you lose points. Keep the hunt away from it.`
            : `A ${kind} is crossing. The monsters are hungry: if one catches it, it stops to eat, and comes back faster. Keep the hunt away from it.`,
          true,
        );
      }
    }

    for (const p of this.prey) {
      if (p.state === "safe" || p.state === "eaten") continue;
      p.t += dt;
      let qd = Infinity;
      let qx = p.x;
      for (const q of this.monsters) {
        if (!this.hunting(q)) continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < qd) {
          qd = d;
          qx = q.x;
        }
      }
      if (p.kind === "villager") {
        // in the villages of the mission people wait for Brigid; they don't run
        if (p.state === "leave" && p.door) {
          // led away by the creatures of a healed glade: they walk off into the woods and are gone
          const dx = p.door.x - p.x;
          const dy = p.door.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 6) {
            p.state = "safe";
            continue;
          }
          p.x += (dx / d) * 70 * dt;
          p.y += (dy / d) * 70 * dt;
          if (Math.abs(dx) > 1) p.dir = dx > 0 ? 1 : -1;
        } else if (p.state === "flee" && p.door) {
          const dx = p.door.x - p.x;
          const dy = p.door.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 3) {
            p.state = "safe";
            continue;
          }
          p.x += (dx / d) * 48 * dt;
          p.y += (dy / d) * 48 * dt;
          if (Math.abs(dx) > 1) p.dir = dx > 0 ? 1 : -1;
        }
      } else {
        if (p.state === "run" && qd < 130) {
          // it bolts away from the monster
          p.state = "flee";
          const away = Math.sign(p.x - qx) || Math.sign(p.vx);
          p.vx = away * Math.abs(p.vx);
          p.vy += 10;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    this.prey = this.prey.filter((p) => p.state !== "safe" && p.state !== "eaten" && p.y > this.y - 500 && Math.abs(p.x - this.camX) < this.W + 500);

  }

  private eat(q: Monster, p: Prey) {
    const T = MONSTERS[q.type];
    const person = p.kind === "villager";
    p.state = "eaten";
    q.fed = (q.fed ?? 0) + (person ? 2 : 1);
    q.state = "stunned";
    q.timer = person ? 1.1 : 0.8;
    q.vx = 0;
    const loss = this.mode === "endless" ? (person ? LIFE.villagerLoss : LIFE.animalLoss) * this.mult : 0;
    this.score = Math.max(0, this.score - loss);
    if (person) this.stats.peopleLost++;
    else this.stats.animalsLost++;
    this.gore(p.x, p.y - 6, person ? 28 : 18);
    if (loss) this.float(p.x, p.y - 34, `−${fmtN(loss)}`, "#ff6a6a");
    sfx.eat();
    this.say(`${cap(T.name)} ate ${person ? "someone from the village" : `the ${p.kind}`}. It is faster now${loss ? `: −${fmtN(loss)}` : ""}.`, person);
  }

  /* ---------------- the monsters ---------------- */

  /** who may hunt you here: in the mission each land has its own; in the endless ride it grows with the distance */
  private roster(): MonsterId[] {
    // in the mission a new kind comes every two chapters
    if (this.mode === "mission") return MISSION.order.slice(0, Math.max(1, chapterNo(this.curCh))) as MonsterId[];
    const m = this.metres + this.mOff;
    return (Object.keys(MONSTERS) as MonsterId[]).filter((k) => MONSTERS[k].weight > 0 && MONSTERS[k].from <= m);
  }

  private spawnMonster(atX?: number, atY?: number, turned = false, force?: MonsterId) {
    let pick: MonsterId = "hollow";
    if (force) pick = force;
    else if (!(this.mode === "tutorial" || turned)) {
      const kinds = this.roster();
      // the newest kind comes a little more often while it is new to you; the oldest stay the most common
      const total = kinds.reduce((a, k) => a + MONSTERS[k].weight, 0);
      let r = Math.random() * total;
      for (const k of kinds) {
        r -= MONSTERS[k].weight;
        if (r <= 0) {
          pick = k;
          break;
        }
      }
    }
    const his = this.night && !force ? this.kingNow() : null;
    if (his) pick = his.type;
    const T = MONSTERS[pick];
    const q: Monster = {
      form: his?.form ?? (this.lit ? FORM_OF[pick] : undefined),
      id: this.nextId++, type: pick, x: atX ?? this.x + (Math.random() - 0.5) * (this.mode === "endless" ? 520 : 120), y: atY ?? this.y - this.PY - 90, vx: 0, turned,
      state: "emerge", timer: 0.6, cool: 2, judged: new Set(), dodgeT: 0, dodgeDir: 0, blind: 0, flinch: 0,
      phase: Math.random() * 6, aimX: this.x, hp: T.hp + (this.mode === "endless" && pick !== "colossus" && Math.random() < (this.metres - 2000) / 4000 ? 1 : 0), hitT: 0, side: Math.random() < 0.5 ? -1 : 1,
    };
    if (T.way === "burrow" && atY === undefined) {
      // it comes from in front, under the ground
      q.state = "under";
      q.y = this.y + 320;
      q.x = this.x + (Math.random() - 0.5) * 140;
      q.timer = 0;
    }
    this.monsters.push(q);
    if (q.state !== "under") sfx.roar();
    if (pick === "colossus") {
      this.shake = this.o.settings.calm ? 0 : 0.5;
      if (!this.night) this.say("The ground shakes. The Colossus is coming: it breaks trees like straw. Ten blows bring it down.", true);
    }
    if (q.form && this.night) {
      const id = ID_OF[q.form];
      if (!this.o.seenMonsters.includes(id)) {
        this.o.seenMonsters.push(id);
        this.o.onEvent({ type: "seen", monster: id });
      }
    } else if (!this.o.seenMonsters.includes(pick)) {
      this.o.seenMonsters.push(pick);
      this.o.onEvent({ type: "seen", monster: pick });
      if (pick !== "colossus") this.say(`Something is coming: ${T.name}. ${T.tell}`, true);
    }
  }

  /** what the Collector takes: a piece of the memory you are winning back, the lamp's lights, or arrows */
  private steal(): Monster["stolen"] {

    if (this.lamp && this.lamp.got > 0) {
      const n = this.lamp.got;
      this.lamp.got = 0;
      this.float(this.x, this.y - 30, "the garland is torn", "#fff0c0");
      return { kind: "lamp", n };
    }
    if (this.arrows > 0) {
      const n = Math.min(3, this.arrows);
      this.arrows -= n;
      this.float(this.x, this.y - 30, `−${n} arrows`, "#fff0c0");
      return { kind: "arrows", n };
    }
    return undefined;
  }
  private giveSoulBack(q: Monster) {
    const st = q.stolen;
    if (!st) return;
    q.stolen = undefined;
    if (st.kind === "lamp") {
      if (this.lamp) this.lamp.got = Math.min(this.lamp.want.length - 1, this.lamp.got + st.n);
    } else this.arrows = Math.min(9, this.arrows + st.n);
    this.float(q.x, q.y - 50, "got it back", "#b8ffe0");
    this.say("Got it: what it took comes back to you.", true);
  }

  /** a blow from a trap or a companion: three of an arrow's */
  private heavyBlow(q: Monster, how: NonNullable<Monster["how"]>, line: string) {
    const dmg = q.type === "colossus" ? 1 : 3;
    if (q.hp > dmg) {
      q.hp -= dmg;
      q.hitT = 0.4;
      q.state = "stunned";
      q.timer = 2;
      q.vx = 0;
      q.y -= 20;
      this.burst(q.x, q.y - 14, 18, ["#6a4a2a", "#8ae05a", "#a8202a"], 70);
      sfx.crash();
      this.say(`${cap(MONSTERS[q.type].name)} staggers: ${q.hp} ${q.hp === 1 ? "blow" : "blows"} to go.`, true);
      return false;
    }
    this.giveSoulBack(q);
    this.kill(q, how);
    if (line) this.say(line);
    return true;
  }




  /** the Spitter's rot in the air, and burning on the ground */
  private spitStep(dt: number) {
    for (const p of this.spits) {
      p.t += dt;
      if (p.t >= p.dur) {
        this.puddles.push({ x: p.tx, y: p.ty, t: 4 });
        this.burst(p.tx, p.ty, 12, ["#7a8a2a", "#3a4a12", "#b8c040"], 70);
        sfx.crash();
      }
    }
    this.spits = this.spits.filter((p) => p.t < p.dur);
    for (const p of this.puddles) {
      p.t -= dt;
      if (!p.hit && p.t > 0 && Math.abs(p.x - this.x) < 26 && Math.abs(p.y - this.y) < 16 && this.air <= 0) {
        p.hit = true;
        this.hurt(this.night ? "His rot burned you" : "The Mouth's rot burned you");
      }
    }
    this.puddles = this.puddles.filter((p) => p.t > 0 && p.y > this.y - this.PY - 60);
  }

  private weaponHinted = false;
  /** the forge: does she have it (never in the story) */
  private has(id: GearId) {
    return (this.mode === "endless" || this.mode === "extreme") && !!this.o.gear?.includes(id);
  }
  /** golden boughs won on this ride */
  private boughs = 0;
  private bough(n: number, x?: number, y?: number) {
    // golden boughs grow only on May Morning: The Wild Hunt spends them, it does not give them
    if (this.mode !== "extreme") return;
    this.boughs += n;
    this.stats.boughs = this.boughs;
    if (x !== undefined && y !== undefined) this.float(x, y - 54, `+${n} 🌿`, "#ffe08a");
  }
  /** the green road of a rune (forge): seconds left */
  private roadT = 0;
  /** the deep saddle (forge): seconds until it holds her again */
  private saddleCD = 0;
  /** the next chapter is one ridden again after a loss */
  private retry = false;
  /** the Colossus' strength, along the top of the screen, where it can always be seen */
  private drawBossBar() {
    const q = this.monsters.find((m) => m.type === "colossus" && m.state !== "gone" && !m.redeeming);
    if (!q || this.night) return;
    const g = this.ctx;
    const T = MONSTERS.colossus;
    const w = Math.min(360, this.W - 60);
    const x = (this.W - w) / 2;
    const y = 12;
    const heart = this.knows("heart");
    const signs = this.mode === "mission" && this.lastRide;
    g.save();
    g.fillStyle = "rgba(10,8,6,0.75)";
    g.fillRect(x - 4, y - 4, w + 8, heart || signs ? 38 : 26);
    g.font = "600 11px Georgia, serif";
    g.textAlign = "center";
    g.fillStyle = "#e8d8b0";
    g.fillText(heart ? `THE COLOSSUS · blows ${T.hp - q.hp}/${T.hp} · ♥ ${q.given ?? 0}/${KING_HEARTS}` : "THE COLOSSUS", this.W / 2, y + 8);
    const seg = w / T.hp;
    for (let k = 0; k < T.hp; k++) {
      g.fillStyle = k < q.hp ? "#c8303a" : "rgba(80,40,40,0.5)";
      g.fillRect(x + k * seg + 1, y + 12, seg - 2, 6);
    }
    // the signs of return drawn into it: enough, and the king remembers
    if (signs) {
      const n = RETURN_RUNES.need;
      const hs = w / n;
      for (let k = 0; k < n; k++) {
        g.fillStyle = k < this.returnDrawn ? "#ffd84a" : "rgba(140,120,60,0.45)";
        g.fillRect(x + k * hs + 1, y + 23, hs - 2, 6);
      }
    }
    // the hearts given: ten, and the king remembers
    if (heart && !signs) {
      const hs = w / KING_HEARTS;
      for (let k = 0; k < KING_HEARTS; k++) {
        g.fillStyle = k < (q.given ?? 0) ? "#ff9aa8" : "rgba(120,90,100,0.45)";
        g.fillRect(x + k * hs + 1, y + 23, hs - 2, 6);
      }
    }
    g.restore();
  }
  private hunt(dt: number) {
    // the Colossus never runs on ahead of her: it waits behind
    // but every few seconds it lunges at her: swerve, or it has you
    const col = this.monsters.find((q) => q.type === "colossus" && q.state !== "dying" && q.state !== "gone" && !q.redeeming);
    if (col) {
      this.lungeT -= dt;
      // with the Colossus behind her, the view moves down, so that it can be seen following her
      this.PY += (VIEW_H * 0.62 - this.PY) * Math.min(1, dt * 1.2);
      if (this.lungeT <= 0 && !this.leap && col.state !== "stunned") {
        // it gathers itself: a mark on the ground shows where it will come down. Ride out of it
        this.leap = { x: this.x, gather: 1.1, air: 0.45 };
        this.lunge = 1.55;
        this.lungeT = (this.lastRide ? 6.5 : 5) + Math.random() * 3;
        this.say(this.night ? "He gathers himself: get off the mark!" : "The Colossus gathers itself: get off the mark!", true);
        sfx.roar();
      }
      if (this.leap) {
        const L = this.leap;
        this.lunge = L.gather + L.air;
        if (L.gather > 0) {
          L.gather -= dt;
          // crouched, it hangs back while it gathers
          col.y += (this.y - 150 - col.y) * Math.min(1, dt * 3);
        } else {
          L.air -= dt;
          // the leap: down on the mark, wherever she is by then
          col.x += (L.x - col.x) * Math.min(1, dt * 9);
          col.y += (this.y + 4 - col.y) * Math.min(1, dt * 9);
          if (L.air <= 0) {
            this.leap = null;
            this.lunge = 0;
            if (!this.o.settings.calm) this.shake = Math.max(this.shake, 0.5);
            this.burst(L.x, this.y - 6, 18, ["#6a4a2e", "#8a8478"], 120);
            sfx.crash();
            if (Math.abs(this.x - L.x) < 34 && this.inv <= 0) {
              col.y = this.y - 120;
              // its full weight: two hearts
              if (this.hearts > 1 && this.mode !== "tutorial" && !this.night) this.hearts--;
              this.hurt(this.night ? "He came down on you" : "The Colossus came down on you");
            } else {
              // it misses, and stumbles: for a moment it is close and still
              col.y = this.y - 70;
              col.state = "stunned";
              col.timer = 2.6;
              this.say(this.night ? "He misses, and stumbles." : "It misses, and stumbles.", !this.night);
            }
          }
        }
      } else if (col.state === "stunned") {
        // stumbling, it is carried along close behind her: the moment to draw a sign
        this.lunge = 0;
        col.y += (this.y - 70 - col.y) * Math.min(1, dt * 4);
      } else {
        this.lunge = 0;
        // between leaps it keeps well back, in sight: trees do not stop it, but they slow it

        const back = this.lastRide ? 125 : 110;

        if (col.y > this.y - back) col.y += (this.y - back - col.y) * Math.min(1, dt * 3);
      }
    } else {
      this.lungeT = 3;
      this.leap = null;
      this.lunge = 0;
      // in the Wild Hunt the view sinks as the pack grows: there must be room behind her to see them come, and fall
      const at = VIEW_H * (this.mode === "endless" ? PY_AT + 0.2 * Math.max(0, Math.min(1, (this.metres - 500) / 2200)) : PY_AT);
      this.PY += (at - this.PY) * Math.min(1, dt * 1.2);
      if (Math.abs(this.PY - at) < 0.5) this.PY = at;
    }
    const m = this.metres;
    if (!this.weaponHinted && this.mode !== "tutorial" && !this.lesson && (this.arrows > 0 || this.traps > 0 || this.rune)) {
      const q = this.monsters.find((q) => this.hunting(q) && q.state !== "emerge" && this.sy(q.y) > 0 && this.sy(q.y) < VIEW_H);
      if (q) {
        this.weaponHinted = true;
        this.o.onEvent({ type: "weaponHint", arrows: this.arrows, traps: this.traps, rune: !!this.rune });
      }
    }
    const alive = this.monsters.filter((q) => q.state !== "dying" && q.state !== "gone" && !q.turned).length;
    const want =
      this.mode === "tutorial" || this.calmT > 0 ? 0
        : this.night ? (this.kingNow() && !this.epi ? 1 : 0) : this.mode === "mission" ? (this.lastRide || this.epi || (this.chapter && MEMORIES[this.chapter.i].calm) ? 0 : Math.max(0, MISSION.hunters[this.land] + this.chapterHunters()))
          : this.mode === "extreme" ? 0
            : m < 300 ? 0 : huntersAt(m + this.mOff);
    if (m > 60 && alive < want) {
      this.respawn -= dt;
      if (this.respawn <= 0) {
        this.spawnMonster();
        if (this.mode === "endless")
          for (let k = 1; k < Math.min(4, 1 + Math.floor(m / 1100)) && alive + k < want; k++) this.pending.push({ t: k * 0.35, n: 1 });
        // early in the endless ride they come one at a time, with room to breathe
        this.respawn = this.mode === "endless" ? Math.max(0.9, 8.5 - m / 520) : this.mode === "extreme" ? EXTREME.respawn : this.chapter && (MEMORIES[this.chapter.i].rule === "flee" || this.chapter.i === 0) ? 3 : 6;
      }
    }
    // the Colossus: rare, one at a time, and only when you have something to fight it with
    const armed = this.arrows >= 3 || this.traps > 0 || (this.knows("heart") && this.hearts > 1) || this.lastRide;
    const bossNow = this.monsters.some((q) => q.type === "colossus" && q.state !== "dying" && q.state !== "gone");
    if (!bossNow && armed && this.mode !== "tutorial" && this.mode !== "extreme") {
      const ok =
        this.mode === "endless"
          ? this.event?.name === "boss" && !this.bossDone
          : this.lastRide && !this.bossDone && !this.isRedeemed && (this.chapter?.t ?? 0) > 12;
      if (ok) {
        this.spawnMonster(undefined, undefined, false, "colossus");
        this.bossDone = true;
        // it comes from far behind, and it does not lunge before she has seen it
        const cq = this.monsters.find((q) => q.type === "colossus" && q.state !== "gone");
        if (cq && this.mode === "mission") {
          cq.y = Math.min(cq.y, this.y - this.PY + 20);
          this.lungeT = 9;
          this.lunge = 0;
        }
        if (this.mode === "mission")
          this.say("He is as big as a hill now, and still he wears the crown. When a dark mark opens under you, get off it. Ride for the last gate.", true);

      }
    }
    this.spitStep(dt);
    for (const p of this.pending) {
      p.t -= dt;
      if (p.t <= 0) for (let k = 0; k < p.n && this.monsters.length < (this.mode === "endless" ? 12 : 7); k++) this.spawnMonster();
    }
    this.pending = this.pending.filter((p) => p.t > 0);

    const base = this.targetSpeed();
    const scentAt = (age: number) => {
      const t = this.t - age;
      for (let i = this.trail.length - 1; i >= 0; i--) if (this.trail[i].t <= t) return this.trail[i].x;
      return this.trail[0]?.x ?? this.x;
    };
    for (const q of this.monsters) {
      const T = MONSTERS[q.type];
      q.phase += dt;
      if (q.hitT > 0) q.hitT -= dt;
      if (q.blind > 0) q.blind -= dt;
      if (q.flinch > 0) q.flinch -= dt;
      if (q.cool > 0) q.cool -= dt;
      if (q.state === "dying") {
        q.timer -= dt;
        if (q.timer <= 0) q.state = "gone";
        continue;
      }
      if (q.state === "emerge") {
        q.y += base * 1.1 * dt;
        q.timer -= dt;
        if (q.timer <= 0) q.state = "run";
        continue;
      }
      if (q.state === "stunned" || q.state === "rooted") {
        q.timer -= dt;
        if (q.timer <= 0) {
          q.state = "run";
          q.cool = Math.max(q.cool, 0.8);
        }
        continue;
      }
      if (q.state === "gone") continue;
      if (q.state === "under") {
        // a swelling in the ground ahead, creeping towards your line
        q.x += Math.max(-75 * dt, Math.min(75 * dt, this.x - q.x));
        q.phase += dt;
        if (q.y - this.y < 80) {
          q.state = "burst";
          q.timer = 0.4;
          sfx.roar();
        } else if (q.y < this.y - 40) q.state = "gone";
        continue;
      }
      if (q.state === "burst") {
        q.timer -= dt;
        if (q.timer <= 0) {
          this.burst(q.x, q.y, 26, ["#4a3a2a", "#6a5a42", "#a8202a"], 140);
          this.shake = this.o.settings.calm ? 0 : 0.2;
          if (Math.abs(q.x - this.x) < 30 && Math.abs(q.y - this.y) < 40) this.hurt("The Wolf burst out under you");
          q.state = "stunned";
          q.timer = 0.5;
          q.cool = 2;
        }
        continue;
      }
      if (q.state === "swell") {
        // the Spitter holds still behind you and swells
        q.y += base * dt;
        q.timer -= dt;
        if (q.timer <= 0) {
          const lead = 0.85;
          const tx = Math.max(this.camX - this.W / 2 + 30, Math.min(this.camX + this.W / 2 - 30, this.x + this.vx * lead));
          this.spits.push({ x: q.x, y: q.y - 20, tx, ty: this.y + this.speed * lead, t: 0, dur: lead });
          sfx.eat();
          q.state = "run";
          q.cool = 2.6 + Math.random() * 1.6;
        }
        continue;
      }
      if (q.state === "reach") {
        // the Hands draw an arm back, then throw it where you are going
        q.y += base * dt;
        q.timer -= dt;
        if (q.timer <= 0) {
          const gapNow = this.y - q.y;
          if (Math.abs(this.x - (q.reachX ?? this.x)) < 34 && gapNow < 220 && !this.grab && this.inv <= 0) {
            this.grab = { q, t: 0.9 };
            sfx.hit();
            this.say(this.night ? "The hands have you! They tire: hold on." : "The Hands have you! Shoot them, or wait it out.", !this.night);
          }
          q.state = "recover";
          q.timer = this.grab?.q === q ? 1 : 0.5;
          q.cool = 3 + Math.random();
        }
        continue;
      }
      if (q.state === "flee") {
        q.timer -= dt;
        q.y += base * 0.5 * dt;
        q.x += q.side * 150 * dt;
        if (q.timer <= 0) {
          q.state = "gone";
          this.say("The King got away with it.");
        }
        continue;
      }

      const gap = this.y - q.y;
      // where it wants to be
      let tx: number;
      if (q.lure && q.lure.state !== "gone") tx = q.lure.x;
      else if (q.blind > 0 || this.hidden()) tx = q.x + Math.sin(q.phase * 3) * 60;
      else if (T.aim === "trail") tx = scentAt(Math.min(1.4, Math.max(0, gap) / Math.max(1, base)) * 0.95);
      else if (T.aim === "lead") tx = this.x + this.vx * Math.min(0.5, gap / Math.max(1, base));
      else tx = this.x + Math.sin(q.phase * 2.6) * 40;

      // the pack of the Wild Hunt comes on a broad front, and closes only at the end
      if (this.mode === "endless" && gap > 105 && !q.lure) tx += ((q.id % 5) - 2) * 62;

      // hungry: anything alive just ahead of it is food, and food comes first
      let food: Prey | undefined;
      if ((q.state === "run" || q.state === "recover") && gap <= this.PY + 30 && q.blind <= 0 && !q.lure) {
        let best = 100;
        for (const p of this.prey) {
          if (p.state === "safe" || p.state === "eaten" || p.kind === "villager") continue;
          const dy = p.y - q.y;
          if (dy < -24 || dy > 115) continue;
          const dx = Math.abs(p.x - q.x);
          if (dx < best) {
            best = dx;
            food = p;
          }
        }
        if (food) tx = food.x;
      }
      // close enough: it pounces, straight at it
      if (food && Math.hypot(food.x - q.x, food.y - q.y) < 56) {
        const dx = food.x - q.x;
        const dy = food.y - q.y;
        const d = Math.hypot(dx, dy) || 1;
        const v = base * 2.4 * dt;
        q.x += (dx / d) * Math.min(v, d);
        q.y += (dy / d) * Math.min(v, d);
        q.vx = (dx / d) * base;
        if (d < 14) this.eat(q, food);
        continue;
      }

      const fed = Math.min(5, q.fed ?? 0);
      let sp = base * (1 + TUNE.monsterGain + T.gain + fed * LIFE.fedGain) * (this.mode === "tutorial" ? (this.tut.step >= 7 && this.tut.step <= 9 ? 1.25 : 0.92) : 1);
      if (gap > 300) sp *= 1.7;
      else if (gap > 180) sp *= 1.3;
      if (q.flinch > 0) sp *= 0.55;
      if (this.mode === "mission" && this.chapter) sp *= HUNTER[this.chapter.i]?.pace ?? 0.94;
      // the first memory: she has nothing but the ride, and the dread. The one that hunts her is always there,
      // in sight behind her (it closes in fast when it is far), but near it is slower, and slower still
      // while she keeps to the ribbon, whose bends lead it into the trees
      if (this.mode === "mission" && this.chapter?.ribbon && this.chapter.i === FIRST_CHAPTER) {
        const gap0 = this.y - q.y;
        // it keeps close behind her, always in sight: well over a horse's length back it runs her down, nearer it
        // only just keeps pace, so the bends of the ribbon can lead it into the trees
        // (a middle way: it still closes in when it falls far back, but more gently, and near her it drops back a little
        // more, the more so while she keeps to the ribbon)
        sp *= gap0 > 140 ? 1.25 : gap0 > 90 ? 0.96 : 0.82 * (1 - 0.14 * (this.chapter.ribbon?.on ?? 0));
        // and while she keeps to the ribbon it cannot quite gain on her once it is close: it stays at her heels
        if ((this.chapter.ribbon?.on ?? 0) > 0.5 && gap0 < 110) sp = Math.min(sp, this.speed * 0.97);
      }
      // the hall: he only holds out his hand. He keeps at her heels, and has her when she stumbles, never before
      const courteous = this.night && this.chapter?.i === 1 && this.inv <= 0 && this.stun <= 0;
      if (courteous && gap < 82) sp = Math.min(sp, this.speed * (gap < 64 ? 0.9 : 0.985));
      if (q.blind > 0) sp *= 0.92;
      if (this.event?.name === "storm") sp *= 1.1;
      if (this.fords.some((f) => q.y > f.y0 - 30 && q.y < f.y1 + 30)) sp *= T.smashes ? 0.45 : 0.7;
      if (this.bogs.length && this.inBog(q.x, q.y, true)) sp *= 0.6;
      const ice = this.onIce(q.x, q.y);
      // his own land carries him
      if (this.blights.length && this.sickAt(q.x, q.y) > 0) {
        sp *= 1.3;
        if (!this.o.settings.calm && Math.random() < dt * 16) this.burst(q.x, q.y, 1, ["#c2323f", "#ffab66"], 40);
      }
      if (this.mode === "endless" && this.metres < 900) sp *= 0.95;
      // the Spitter keeps its distance and swells; the Hands reach from far off
      if (T.way === "spit" && q.state === "run") {
        // it hangs back at the top edge of what you can see
        if (gap < 130) sp *= 0.85;
        if (q.cool <= 0 && gap > 100 && gap < 200 && q.blind <= 0) {
          q.state = "swell";
          q.timer = 0.7;
          continue;
        }
      }
      if (T.way === "grab" && q.state === "run" && q.cool <= 0 && gap > 80 && gap < 185 && Math.abs(q.x - this.x) < 90 && q.blind <= 0 && !this.grab) {
        q.state = "reach";
        q.timer = 0.6;
        q.reachX = this.x + this.vx * 0.5;
        continue;
      }

      // the leap: wind up, then jump at where you are going
      // in the first memory it does not leap at her while she keeps to the ribbon: only straying gives it the chance
      const keptRibbon = this.mode === "mission" && this.chapter?.i === FIRST_CHAPTER && (this.chapter.ribbon?.on ?? 0) > 0.5;
      if (q.state === "run" && q.type !== "colossus" && !food && !keptRibbon && !courteous && this.mode !== "tutorial" && q.cool <= 0 && gap < TUNE.lungeFrom * (1 + fed * 0.08) && gap > 12 && Math.abs(q.x - this.x) < (q.type === "hound" ? 80 : 60) && q.blind <= 0 && !this.hidden() && q.flinch <= 0 && T.way !== "spit") {
        q.state = "windup";
        q.timer = 0.35;
        sfx.roar((q.x - this.x) / 260);
      }
      if (q.state === "windup") {
        sp = this.speed * 0.98;
        q.timer -= dt;
        if (q.timer <= 0) {
          q.state = "lunge";
          q.timer = 0.42;
          q.aimX = this.x + this.vx * 0.3;
        }
      } else if (q.state === "lunge") {
        sp = base * 2.1;
        tx = q.aimX;
        q.timer -= dt;
        if (q.timer <= 0) {
          q.state = "recover";
          q.timer = 0.7;
        }
      } else if (q.state === "recover") {
        sp = base * 0.85;
        q.timer -= dt;
        if (q.timer <= 0) {
          q.state = "run";
          q.cool = (1.6 + Math.random() * 1.2) * (1 - fed * 0.1);
        }
      }

      // steer with some weight, not on rails
      const side = food ? T.side * 1.25 : T.side;
      let want = Math.max(-side, Math.min(side, (tx - q.x) * 2.6));
      if (q.state === "lunge") want = Math.max(-T.side * 1.6, Math.min(T.side * 1.6, (tx - q.x) * 6));
      if (q.dodgeT > 0) {
        q.dodgeT -= dt;
        want = q.dodgeDir * T.side * 1.2;
      }
      q.vx += (want - q.vx) * Math.min(1, dt * T.agility * (q.state === "lunge" ? 2.5 : 1) * (ice ? 0.14 : 1));
      q.x += q.vx * dt;
      q.y += sp * dt;

      // off the screen they never trip: every crash is one you can see, and cause
      if (gap > this.PY + 30) continue;

      // a saved village: they break on its light like on stone
      if (this.hunting(q)) {
        const v = this.villages.find((vv) => vv.state === "saved" && Math.hypot(vv.ax - q.x, (vv.ay - q.y) * 1.3) < MISSION.sanctuary);
        if (v) {
          q.state = "stunned";
          q.timer = 1.4;
          q.y -= 26;
          this.stats.crashed++;
          this.burst(q.x, q.y - 20, 22, ["#b8ffe0", "#ffffff", "#7dff4f"], 110);
          sfx.crash();
          if (!this.o.seenKinds.includes("sanctuary")) {
            this.o.seenKinds.push("sanctuary");
            this.say(`${cap(T.name)} broke on the light of ${v.name}. Saved villages are stone to them: lead them in.`, true);
          }
          continue;
        }
      }



      if (q.state === "run" || q.state === "recover") {
        for (const c of this.near(q.x, q.y + 40, 0, 1))
          for (const o of c.obs) {
            if (o.dead || q.judged.has(o.id)) continue;
            if (o.y < q.y || o.y > q.y + 50 || Math.abs(o.x - q.x) > o.w / 2 + T.radius) continue;
            q.judged.add(o.id);
            const as = SEES_AS[o.kind];
            if (!as || (as === "tree" && T.smashes)) continue;
            if (Math.random() < (q.blind > 0 || ice ? 0 : Math.min(0.92, T.sees[as] * (this.night ? this.hunter.eyes : 1)))) {
              q.dodgeT = 0.4;
              q.dodgeDir = q.x < o.x ? -1 : 1;
            }
          }
        for (const tr of this.placed) {
          if (!tr.alive || q.judged.has(tr.id) || tr.y < q.y || tr.y > q.y + 50 || Math.abs(tr.x - q.x) > 16) continue;
          q.judged.add(tr.id);
          const chance = q.blind > 0 || this.o.choice.rider.id === "dryad" ? 0 : T.sees.trap;
          if (Math.random() < chance) {
            q.dodgeT = 0.4;
            q.dodgeDir = q.x < tr.x ? -1 : 1;
          }
        }
      }

      // monsters against the land
      const r = T.radius * 0.6;
      if (this.movesHit(q)) continue;
      let hit = false;
      for (const c of this.near(q.x, q.y, 0, 0)) {
        for (const o of c.obs) {
          if (o.dead || Math.abs(o.x - q.x) > o.w / 2 + r || Math.abs(o.y - q.y) > o.h / 2 + 4) continue;
          if (o.kind === "pit" && (o.scar || (this.ownLand(o.y)?.look.well ?? BIOMES[this.landAtY(o.y)].well) < 3)) {
            this.kill(q, "pit");
            this.stats.pitted++;
            this.say(`${cap(this.nameOf(q))} fell into the green fire.`);
            hit = true;
            break;
          }
          if (o.kind === "log" || o.kind === "thorns") {
            if (q.type === "hound") q.y -= sp * dt * 0.5;
            continue;
          }
          if (o.kind === "arch" && Math.abs(q.x - o.x) <= 34) continue; // they slip under
          if (T.smashes && o.kind !== "cottage" && o.kind !== "well") {
            o.dead = true;
            q.flinch = Math.max(q.flinch, 0.7);
            this.burst(o.x, o.y - 8, 14, ["#6a4a2e", "#8a8478"], 80);
            sfx.crash();
            continue;
          }
          q.state = "stunned";
          q.timer = this.night ? this.hunter.up : 1;
          q.y -= 8;
          q.vx = 0;
          this.stats.crashed++;
          this.burst(q.x, q.y - 8, 10, ["#cdb39a", "#93725f"], 60);
          sfx.crash();
          if (!this.night) this.say(`${cap(T.name)} crashed.`);
          hit = true;
          break;
        }
        if (hit) break;
      }
      if (hit) continue;
      for (const tr of this.placed) {
        if (tr.alive && Math.abs(tr.x - q.x) < (this.has("trapLong") ? 44 : 14) && Math.abs(tr.y - q.y) < 10) {
          tr.alive = false;
          if (this.has("trapBurst")) {
            this.burst(tr.x, tr.y - 10, 40, ["#8ae05a", "#6a4a2a", "#ffe46a"], 160);
            for (const o of this.monsters)
              if (o !== q && this.hunting(o) && Math.hypot(o.x - tr.x, o.y - tr.y) < 110) {
                if (o.type === "colossus") this.heavyBlow(o, "trap", "The roots burst round the Colossus.");
                else this.kill(o, "trap");
              }
          }
          this.stats.trapped++;
          this.goalUp("trap", q.x, q.y);
          q.vines = this.t;
          this.heavyBlow(q, "trap", `${cap(T.name)} is caught in your trap.`);
          hit = true;
          break;
        }
      }
      if (hit) continue;

      // caught? (the Colossus only by coming down on her from a leap)
      if (q.type !== "colossus" && Math.abs(q.x - this.x) < T.radius + 6 && gap < T.radius + 4 && gap > -10) {
        if (T.way === "thief") {
          // the Collector takes a soul and runs
          q.state = "flee";
          q.timer = 3.2;
          q.side = q.x < this.x ? -1 : 1;
          this.inv = Math.max(this.inv, 0.6);
          const took = this.steal();
          if (took) {
            q.stolen = took;
            sfx.eat();
            this.say(`The King took ${took.kind === "piece" ? "a piece of the memory" : took.kind === "lamp" ? "the flowers of your garland" : `${took.n} arrows`}! Shoot him before he is gone.`, true);
          } else this.say("The King found nothing to take, and goes.");
          continue;
        }
        if (this.inv > 0 && this.mode === "tutorial") continue;
        // the hands only hold on: they cost a heart, and she tears herself loose
        if (this.night && q.form === "hands" && this.hearts > 1) {
          if (this.inv <= 0) {
            this.grab = null;
            this.hurt("The hands had you");
            q.y = this.y - 190;
            q.state = "stunned";
            q.timer = 2;
            q.cool = 5;
          }
          continue;
        }
        this.die(`${cap(this.nameOf(q))} caught you`);
        return;
      }
    }
    for (let i = 0; i < this.monsters.length; i++)
      for (let j = i + 1; j < this.monsters.length; j++) {
        const a = this.monsters[i];
        const b = this.monsters[j];
        if (!this.hunting(a) || !this.hunting(b)) continue;
        const dx = b.x - a.x;
        if (Math.abs(dx) < 24 && Math.abs(b.y - a.y) < 20) {
          const s = (dx >= 0 ? 1 : -1) * 40 * dt;
          a.x -= s;
          b.x += s;
        }
      }
    this.monsters = this.monsters.filter((q) => q.state !== "gone" && q.y > this.y - 900);
  }

  private companion(dt: number) {
    // they run beside her in a little line; when a monster comes, one goes, and the next waits its turn
    // a frightened friend comes back on its own when there are no chapters (after a while of riding)
    for (const c of this.comps) if (c.state === "away" && !this.chapter && c.back !== undefined && this.metres > c.back) this.compBack(c);
    const alive = this.comps.filter((c) => c.state !== "gone" && c.state !== "away");
    alive.forEach((c, k) => this.companionStep(c, k, dt, alive.some((o) => o !== c && o.state === "fight")));
    this.comps = this.comps.filter((c) => c.state !== "gone");
  }
  private companionStep(c: Companion, k: number, dt: number, busy0: boolean) {
    const busy = busy0 || (this.quiet && !(this.chapter && MEMORIES[this.chapter.i].unarmed));
    c.t += dt;
    const flyer = c.kind === "raven";
    const side = k === 1 ? -1 : 1;
    const follow = () => {
      c.x += (this.x + side * (26 + (k === 2 ? 22 : 0)) - c.x) * Math.min(1, dt * 6);
      c.y += (this.y - (flyer ? 26 : 8) + (flyer ? Math.sin(c.t * 5) * 4 : 0) - c.y) * Math.min(1, dt * 6);
    };
    if (c.state === "scared") {
      // it bolts off to the side and out of sight; it will find her again later
      c.vx = c.vx || (c.x < this.x ? -1 : 1);
      c.x += c.vx * 190 * dt;
      c.y += (this.y + 40 - c.y) * Math.min(1, dt * 2);
      if (c.t > 1.6) c.state = "away";
      return;
    }
    if (c.state === "follow") {
      follow();
      // in the lessons with weapons the friend only watches
      const drill = this.mode === "tutorial" && this.tut.step >= 7 && this.tut.step <= 9;
      // only when one is right on your heels
      const threat = this.monsters
        .filter((q) => this.hunting(q) && q.state !== "stunned" && q.state !== "rooted" && q.state !== "flee" && !q.lure)
        .sort((a, b) => b.y - a.y)[0];
      // not by a place you have healed: its light stops them anyway, and the friend should not die for nothing
      const sheltered = this.villages.some(
        (v) => (v.state === "saved" || (v.kind === "glade" && v.state === "waiting")) && Math.hypot(v.ax - this.x, (v.ay - this.y) * 1.3) < MISSION.sanctuary + 140,
      );
      // a friend runs at whatever comes too close and gives its life to stop it: in the story always; on the
      // endless ride only for her last heart, now and then
      const ok = this.mode === "mission" || (this.hearts <= 1 && !(this.metres < (this.guardAt ?? 0)));
      if (!busy && !drill && !sheltered && ok && threat && (threat.state === "windup" || threat.state === "lunge" || this.y - threat.y < 95)) {
        if (this.mode !== "mission") this.guardAt = this.metres + 900;
        c.state = "fight";
        c.t = 0;
        c.target = threat;
        threat.lure = c;
      }
      return;
    }
    // the fight: it runs at the monster, the two of them roll in the dirt, and it is over
    const q = c.target;
    if (!q || q.state === "gone" || q.state === "dying") {
      c.state = "follow";
      if (q) q.lure = undefined;
      return;
    }
    const close = Math.abs(q.x - c.x) < 12 && Math.abs(q.y - c.y) < 14;
    if (!close && c.t < 1.4) {
      c.x += (q.x - c.x) * Math.min(1, dt * 10);
      c.y += (q.y - (flyer ? 20 : 0) - c.y) * Math.min(1, dt * 10);
      return;
    }
    if (q.state !== "stunned") {
      q.state = "stunned";
      q.timer = 1.1;
      c.t = Math.min(c.t, 0.2);
    }
    // the struggle
    c.x = q.x + Math.sin(c.t * 40) * 4;
    c.y = q.y - (flyer ? 22 : 2) + Math.cos(c.t * 33) * 3;
    if (Math.random() < dt * 14) this.gore(q.x + (Math.random() - 0.5) * 16, q.y - 12, 3);
    if (c.t < 0.9) return;
    q.lure = undefined;
    c.kills = (c.kills ?? 0) + 1;
    // one fight, and it is the last: the friend dies with the monster
    const name = c.kind === "raven" ? "raven" : c.kind === "doe" ? "deer" : c.kind;
    const fell = this.heavyBlow(q, "hound", "");
    this.gore(c.x, c.y - 6, 34);
    this.shake = this.o.settings.calm ? 0 : 0.25;
    this.float(c.x, c.y - 40, `the ${name} gave its life`, "#ffe0a0");
    this.say(fell ? `The ${name} brought it down, and did not get up again.` : `The ${name} tore into the Colossus and fell. It staggers.`, true);
    c.state = "gone";
  }

  private projectiles(dt: number) {
    for (const s of this.shots) {
      if (s.home && !s.spear) {
        // the wind arrow bends towards the nearest memory or monster
        let best: { x: number; y: number } | null = null;
        let bd = 340;
        for (const w of this.wisps) if (w.hit === undefined) {
          const d = Math.hypot(w.x - s.x, w.y - 30 - s.y);
          if (d < bd) { bd = d; best = { x: w.x, y: w.y - 30 }; }
        }
        for (const q of this.monsters) if (this.hunting(q) && q.state !== "dying") {
          const d = Math.hypot(q.x - s.x, q.y - 12 - s.y);
          if (d < bd) { bd = d; best = { x: q.x, y: q.y - 12 }; }
        }
        if (best) {
          const vy = s.vy - this.speed;
          const a0 = Math.atan2(vy, s.vx);
          const a1 = Math.atan2(best.y - s.y, best.x - s.x);
          let da = a1 - a0;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const a = a0 + Math.max(-7 * dt, Math.min(7 * dt, da));
          const sp = Math.hypot(s.vx, vy);
          s.vx = Math.cos(a) * sp;
          s.vy = this.speed + Math.sin(a) * sp;
        }
        if (Math.random() < dt * 30) this.fx.push({ x: s.x, y: s.y, vx: 0, vy: this.speed, life: 0.3, c: "#a8e8ff", r: 1.2 });
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.spear) {
        if (s.to && !s.to.dead && s.y >= s.to.y) {
          s.to.dead = true;
          s.life = 0;
          this.burst(s.to.x, s.to.y - 10, 18, ["#6a4a2e", "#8a8478", "#3a5a2a"], 90);
          sfx.crash();
        }
        continue;
      }
      // a drifting memory, or a soul-light
      for (const w of this.wisps) {
        if (w.hit !== undefined) continue;
        if (Math.hypot(w.x - s.x, w.y - 30 - s.y) < 15) {
          s.life = 0;
          this.hitWisp(w);
          break;
        }
      }
      if (s.life <= 0) continue;
      for (const q of this.monsters) {
        if (!this.hunting(q) || s.skip?.includes(q.id)) continue;
        const T = MONSTERS[q.type];
        const R = T.radius;
        if (Math.abs(q.x - s.x) < R + 3 && s.y < q.y + 6 && s.y > q.y - R * 2.4) {
          s.life = 0;
          this.focus = Math.min(1, this.focus + 0.3);
          q.hp -= this.has("bowHeart") ? (q.type === "colossus" ? 1 : q.hp) : 1;
          if (q.hp > 0) {
            q.hitT = 0.3;
            if (q.state !== "flee") {
              q.state = "stunned";
              q.timer = 0.35;
              if (this.grab?.q === q) this.grab = null;
            }
            q.y -= 16;
            this.burst(q.x, q.y - 16, 10, ["#cdb39a", "#93725f", "#b8ff5a"], 60);
            sfx.thud((q.x - this.x) / 260);
            this.say(`${cap(T.name)} is hit${q.hp === 1 ? ": once more" : ` (${q.hp} to go)`}.`);
            break;
          }
          const had = q.stolen;
          this.giveSoulBack(q);
          sfx.thud((q.x - this.x) / 260);
          this.kill(q, "arrow");
          this.stats.arrowKills++;
          if (!had) this.say(`Your arrow found ${T.name}.`);
          break;
        }
      }
      if (s.life > 0)
        for (const c of this.near(s.x, s.y, 0, 0))
          for (const o of c.obs)
            if (!o.dead && o.kind !== "pit" && o.kind !== "log" && o.kind !== "thorns" && Math.abs(o.x - s.x) < o.w / 2 && Math.abs(o.y - s.y) < o.h / 2 + 3) s.life = 0;
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  /* ---------------- memories in the air ---------------- */

  private wispStep(dt: number) {
    for (const w of this.wisps) {
      w.ph += dt;
      if (w.hit !== undefined) continue;
      w.x += (w.vx + Math.sin(w.ph * 1.3) * 26) * dt;
      w.y += this.speed * 0.3 * dt;
    }
    this.wisps = this.wisps.filter((w) => (w.hit === undefined ? w.y > this.y - this.PY - 40 : this.t - w.hit < 1));
  }
  private hitWisp(w: Wisp) {
    w.hit = this.t;
    this.stats.wisps++;
    this.focus = Math.min(1, this.focus + 0.4);
    this.burst(w.x, w.y - 30, this.o.settings.calm ? 14 : 36, ["#fff4c0", "#a8e8ff", "#ffffff"], 120);
    sfx.chime();
    if (this.mode === "tutorial") return;
    if (this.mode === "endless" || w.memory < 0) {
      this.bough(BOUGHS.wisp);
      this.souls += ENDLESS.wispSouls;
      this.stats.souls += ENDLESS.wispSouls;
      this.float(w.x, w.y - 40, `+${ENDLESS.wispSouls} souls`, "#b8ffe0");
      return;
    }
    // the memory may have come back some other way meanwhile: take the next one
    let { memory, clarify } = w;
    if ((!clarify && this.memories.includes(memory)) || (clarify && this.clear.includes(memory))) ({ memory, clarify } = this.nextMemory());
    if (memory < 0) return;
    if (clarify) {
      if (!this.clear.includes(memory)) this.clear.push(memory);
    } else {
      this.memories.push(memory);
      this.stats.memoriesFound++;
    }
    this.keys.left = this.keys.right = false;
    this.aimT = -1;
    this.o.onEvent({ type: "wisp", memory, clear: clarify });
  }

  /* ---------------- fords ---------------- */

  private buildFord() {
    const y0 = this.y + FORD.ahead;
    const cx = this.x;
    const rows: Ford["rows"] = [];
    let ok = Math.floor(Math.random() * FORD.stones);
    for (let r = 0; r < FORD.rows; r++) {
      if (r > 0) ok = Math.max(0, Math.min(FORD.stones - 1, ok + [-1, 0, 1][Math.floor(Math.random() * 3)]));
      const xs = Array.from({ length: FORD.stones }, (_, k) => cx + (k - (FORD.stones - 1) / 2) * FORD.spread + (Math.random() - 0.5) * 8);
      rows.push({ y: y0 + 40 + r * FORD.gap, xs, ok });
    }
    const y1 = y0 + 80 + (FORD.rows - 1) * FORD.gap;
    this.clearArea(() => true, cx - 900, cx + 900, y0 - 60, y1 + 60);
    for (const c of this.near(cx, (y0 + y1) / 2, 6, 2)) for (const p of c.picks) if (p.y > y0 - 40 && p.y < y1 + 40) p.taken = true;
    this.extra = this.extra.filter((p) => p.y < y0 - 40 || p.y > y1 + 40);
    const f: Ford = { id: this.nextId++, y0, y1, cx, land: this.land, rows, lit: -1, bridged: this.bridge };
    if (this.bridge) this.bridge = false;
    this.fords.push(f);
    return f;
  }
  private fordStep() {
    const m = this.metres;
    const pendingGate = this.gates.some((g) => !g.passed && g.y > this.y - 100 && g.y < this.y + 1600);
    if (this.mode === "mission" && !this.night && this.land <= 2 && this.fordDone < this.land && m - (this.landM ?? 0) >= this.fordAtM && !this.fords.some((f) => f.y1 > this.y)) {
      const busy = pendingGate || !!this.chapter || this.villages.some((v) => v.state === "waiting" && v.y1 > this.y - 100 && v.y0 < this.y + FORD.ahead + 600);
      if (busy) this.fordAtM += 40;
      else {
        this.buildFord();
        this.fordDone = this.land;
        this.fordAtM = MISSION.fordAt[0] + Math.random() * (MISSION.fordAt[1] - MISSION.fordAt[0]);
      }
    } else if (this.mode === "endless" && this.biome <= 2 && m >= this.fordAtM && !this.fords.some((f) => f.y1 > this.y)) {
      if (this.villages.some((v) => v.state === "waiting" && v.y1 > this.y - 100 && v.y0 < this.y + FORD.ahead + 600)) this.fordAtM += 40;
      else {
        this.buildFord();
        this.fordAtM = this.event?.name === "fords" ? m + 200 + Math.random() * 100 : m + FORD.endlessGap[0] + Math.random() * (FORD.endlessGap[1] - FORD.endlessGap[0]);
      }
    }
    for (const f of this.fords) {
      // the right stones light up one after another as the ford comes into view
      if (f.lit < 0 && this.sy(f.rows[0].y) < VIEW_H * 0.8) {
        f.lit = this.t;
        if (!f.told) {
          f.told = true;
          if (!this.o.seenKinds.includes("ford")) {
            this.o.seenKinds.push("ford");
            this.say(f.bridged ? "A ford, and your roots knit across it." : "A ford. A will-o'-the-wisp hops across it on the safe stones: watch where it treads, then ride the same stones from memory.", true);
          }
        }
      }
      for (const r of f.rows) {
        if (r.passed || this.y < r.y) continue;
        r.passed = true;
        // one slip per ford is enough: the current carries you over the rest
        if (f.bridged || f.slipped) continue;
        if (Math.abs(this.x - r.xs[r.ok]) <= 27) {
          this.burst(this.x, this.y + 2, 8, ["#cfe0e8", "#8ea2b0", "#ffffff"], 50, true);
        } else {
          f.slipped = true;
          this.burst(this.x, this.y, 18, ["#2a3a30", "#7a9a8a", "#cfe0e8"], 90);
          this.hurt("You slipped into the black water");
        }
      }
      if (!f.slipped && !f.counted && f.rows.every((r) => r.passed) && !f.bridged) {
        f.counted = true;
        this.stats.fords++;
        this.say("Across, dry-shod.");
      }
    }
  }

  private particles(dt: number) {
    for (const f of this.floats) {
      f.t -= dt;
      f.y -= 26 * dt;
    }
    this.floats = this.floats.filter((f) => f.t > 0);
    for (const p of this.fx) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.9;
      p.vy *= 0.9;
    }
    this.fx = this.fx.filter((p) => p.life > (p.ground ? -3 : 0));
  }

  private finish(win: boolean) {
    if (this.over) return;
    this.over = true;
    this.running = false;
    this.o.onHud(this.hud());
    this.o.onEvent({
      type: "end", win, cause: win ? (this.mode === "tutorial" ? "Tutorial" : this.mode === "extreme" ? "The May wreath is whole" : "The Long Spring") : this.endCause,
      metres: Math.floor(this.metres), score: Math.floor(this.score), stats: { ...this.stats },
      mode: this.mode, land: this.land, reborn: this.reborn,
    });
  }

  hud(): Hud {
    const r = this.o.choice.rider;
    return {
      metres: Math.floor(this.metres),
      kmh: Math.round((this.speed * TUNE.metresPerPx * 3.6) / (this.o.settings.slow ? 0.75 : 1)),
      score: Math.floor(this.score),
      multiplier: this.mult,
      hearts: Math.max(0, this.hearts),
      maxHearts: this.mode === "endless" ? this.maxHearts : this.mode === "extreme" ? Math.max(this.o.choice.mount.hearts + (this.has("fodder") ? 1 : 0), Math.min(this.hearts, 6)) : Math.max(this.hearts, this.o.choice.mount.hearts),
      arrows: this.arrows,
      traps: this.traps,
      rune: this.rune,
      casting: !!this.casting && !this.casting.end,
      focus: this.focus,
      homing: this.homing,
      ability: r.ability,
      abilityReady: this.cool > 0 ? 1 - this.cool / r.cooldown : 1,
      companion: this.comp && this.comp.state !== "gone" ? this.comp.kind : null,
      companions: this.comps.filter((c) => c.state !== "gone" && c.state !== "away").length,
      boughs: this.boughs,
      roadT: Math.max(0, this.roadT),
      companionRest: !!this.comp && this.comp.state === "rest",
      danger: this.danger(),
      biome: BIOMES[this.biome].name,
      wordGot: this.wordGot,
      lamp: this.lamp ? { want: this.lamp.want, got: this.lamp.got, mirror: this.lamp.mirror, streak: this.lampStreak } : null,
      aiming: this.aimT >= 0,
      mode: this.mode,
      souls: this.mode === "mission" ? this.savedLand : this.souls,
      need: this.need,
      chapter: this.chapter ? { memory: this.chapter.i, got: this.chapter.thirds, forget: this.chapterProgress(), kids: this.chapter.kids ? this.chapter.kids.filter((k) => k.alive).length : -1, goal: this.chapter.goal, need: this.needOf(this.chapter) ?? 0, label: this.chapterLabel(this.chapter), frac: this.chapterFrac(this.chapter), ribbon: this.chapter.ribbon && MEMORIES[this.chapter.i].rule === "ribbon" ? { pct: this.chapter.nearT / Math.max(1, this.chapter.t), whole: this.ribbonWhole(this.chapter) } : undefined } : null,
      event: this.calmT > 0 ? "Quiet" : this.event ? EVENTS[this.event.name].name : this.fog ? "Fog" : null,
      timeLeft: this.mode === "extreme" ? Math.max(0, MAY.time - this.runT) : 0,
      sign: !!this.returnTarget(),
      may: this.may ? { got: this.may.wreath.got, of: this.may.wreath.seq.length, sheep: this.may.herded, level: this.may.level } : null,
      kills: this.stats.kills ?? 0,
      lamps: this.stats.lamps,
      hold: this.freeze > 0.05,
      skills: this.skills ? [...this.skills] : null,
      fresh: this.fresh,
      land: this.land,
      finale: this.finaleT > 0 && !this.over,
      finaleT: this.finaleT,
    };
  }

  private danger() {
    let d = 0;
    for (const q of this.monsters) if (this.hunting(q) && q.state !== "stunned" && q.state !== "rooted" && q.state !== "flee") d = Math.max(d, 1 - Math.max(0, this.y - q.y - 20) / 260);
    return Math.max(0, Math.min(1, d));
  }

  /* ---------------- drawing ---------------- */

  private sx(x: number) {
    return x - this.camX + this.W / 2;
  }
  private sy(y: number) {
    return this.PY + (y - this.y);
  }
  private glow(x: number, y: number, r: number, rgb: string, a: number) {
    if (a <= 0.004 || r <= 0) return;
    const g = this.ctx;
    const was = g.globalAlpha;
    g.globalAlpha = was * Math.min(1, a);
    g.drawImage(glowCanvas(rgb), x - r, y - r, r * 2, r * 2);
    g.globalAlpha = was;
  }
  private put(s: Spr | undefined, x: number, y: number, a = 1, z = 1) {
    if (!s) return;
    const g = this.ctx;
    const S = this.S;
    const dx = Math.round((x - s.ax * z) * S) / S;
    const dy = Math.round((y - s.ay * z) * S) / S;
    if (a < 1) g.globalAlpha = a;
    g.drawImage(s.c, dx, dy, s.w * z, s.h * z);
    if (a < 1) g.globalAlpha = 1;
  }

  draw() {
    const g = this.ctx;
    const S = this.S;
    const W = this.W;
    const H = VIEW_H;
    const sh = this.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    g.setTransform(S, 0, 0, S, sh * S, 0);
    g.imageSmoothingEnabled = true;
    const tr = this.trans;
    const fromB = tr.t < 1 ? tr.from : this.biome;
    const k = tr.t;
    const landA = this.lands[fromB];
    const landB = this.lands[this.biome];
    if (!landB) return;

    // the ground, tiled
    const T = GROUND_TILE;
    const ox = this.camX - W / 2;
    const oy = this.y - this.PY;
    const tile = (l: Land, a: number) => {
      for (let tx = Math.floor(ox / T); tx * T < ox + W; tx++)
        for (let ty = Math.floor(oy / T); ty * T < oy + H; ty++) {
          const x = Math.floor((tx * T - ox) * S) / S;
          const y = Math.floor((ty * T - oy) * S) / S;
          if (a < 1) g.globalAlpha = a;
          // laid softly over another ground, a tile goes exactly to where the next begins: an overlap would show as a line
          if (a < 1) g.drawImage(l.ground.c, x, y, Math.floor(((tx + 1) * T - ox) * S) / S - x, Math.floor(((ty + 1) * T - oy) * S) / S - y);
          else {
            // without the picture's last column and row, which are only half painted and would show as a thin line
            const q = Math.floor(T * S);
            g.drawImage(l.ground.c, 0, 0, q, q, x, y, T + 1 / S, T + 1 / S);
          }
        }
      g.globalAlpha = 1;
    };
    // each land begins at its gate: the ground beyond a gate is already the next land
    const mpp = TUNE.metresPerPx;
    const landAt = (wy: number) => this.artAtY(wy);
    tile(landAt(oy), 1);
    if (this.lit && !this.epi)
      for (const b of this.turns) {
        const Y = this.sy(b.y);
        if (Y < -10 || Y > H + 420) continue;
        const next = this.artOf(b.i);
        const band = (y0: number, y1: number, a: number) => {
          if (y1 <= 0 || y0 >= H) return;
          g.save();
          g.beginPath();
          g.rect(0, Math.floor(y0 * S) / S, W, Math.ceil((y1 - y0) * S) / S);
          g.clip();
          tile(next, a);
          g.restore();
        };
        for (let q = 0; q < 14; q++) band(Y - 420 + q * 30, Y - 390 + q * 30, (q + 1) / 15);
        band(Y, H, 1);
      }
    const gatesOn: { gt: Gate; Y: number }[] = [];
    for (const gt of this.gates) {
      const Y = this.sy(gt.y);
      if (Y < -150 || Y > H + 150 || gt.hidden) continue;
      gatesOn.push({ gt, Y });
      if (!gt.gold && !this.night && Y > 0 && Y < H && this.landAtY(oy) !== gt.land) {
        g.save();
        g.beginPath();
        g.rect(0, Y, W, H - Y);
        g.clip();
        tile(landAt(gt.y + 1), 1);
        g.restore();
      }
    }
    void k;
    void landA;
    void mpp;
    for (const { gt, Y } of gatesOn) if (Y > -30 && Y < H + 30) this.drawBrook(Y, gt.gold);
    for (const v of this.villages) this.drawVillageGround(v);
    for (const f of this.fords) this.drawFord(f);
    this.drawRot();
    if (this.lit) this.drawNightGround(this.y - this.PY - 140, this.y + (H - this.PY) + 260, Math.floor((ox - 200) / CELL), Math.floor((ox + W + 200) / CELL));
    this.drawBogs();
    for (const s of this.chapter?.streams ?? []) this.drawStream(s.y);
    if (this.scratches.length) this.drawScratches();
    if (this.moving) this.drawMovesGround();
    // ripples round whoever wades
    if (this.bogs.length) {
      if (this.inBog(this.x, this.y, true) && this.air <= 0) drawRipples(this.ctx, this.sx(this.x), this.sy(this.y), this.t);
      for (const q of this.monsters) if (this.hunting(q) && this.inBog(q.x, q.y, true)) drawRipples(this.ctx, this.sx(q.x), this.sy(q.y), this.t + q.id);
      this.drawBogPlantsAll();
    }
    if (this.chapter?.glyphs) for (const q of this.chapter.glyphs) this.drawGlyph(q);
    if (this.chapter?.cores) for (const c of this.chapter.cores) this.drawCore(c);

    // blood on the ground
    for (const p of this.fx)
      if (p.ground && p.life <= 0) {
        g.globalAlpha = Math.max(0, 1 + p.life / 3) * 0.75;
        g.fillStyle = p.c;
        g.beginPath();
        g.ellipse(this.sx(p.x), this.sy(p.y), p.r * 1.4, p.r * 0.8, 0, 0, Math.PI * 2);
        g.fill();
      }
    g.globalAlpha = 1;

    // the mires and glades lie flat on the ground
    this.drawPatches("ground");
    this.drawStains();
    this.drawEpilogue();
    this.drawFork();
    // everything standing on the ground, far to near
    type D = { y: number; fn: () => void };
    const list: D[] = [];
    if (this.chapter) for (const p of this.chapter.patches) if (p.candle) list.push({ y: p.y, fn: () => this.drawPatches("ground", p) });
    if (this.epi) for (const d of this.epi.decor) list.push({ y: d.y, fn: () => this.drawEpiDecor(d) });
    if (this.fork) {
      const f = this.fork;
      const ay = this.forkArchY();
      const [l, r] = this.forkPaths(ay);
      list.push({ y: ay, fn: () => this.drawForkArch(l, ay, true) });
      list.push({ y: ay, fn: () => this.drawForkArch(r, ay, false) });
      for (const d of f.decor) list.push({ y: d.y, fn: () => this.drawForkDecor(d) });
      // a row of standing stones between the ways, so there is no crossing over once they part
    }
    if (this.chapter?.flock) for (const sh of this.chapter.flock) list.push({ y: sh.y, fn: () => this.drawSheep(sh) });
    if (this.chapter?.ogham) for (const st of this.chapter.ogham.row) list.push({ y: st.y - 12, fn: () => this.drawNameStone(st) });
    if (this.lone) list.push({ y: this.lone.y - 12, fn: () => this.lone && this.drawNameStone(this.lone) });
    if (this.exit) list.push({ y: this.exit.y, fn: () => this.drawExit() });
    for (const t of this.trunks) list.push({ y: t.y0 - 2, fn: () => this.drawTrunk(t) });
    for (const l of this.leans) list.push({ y: l.y, fn: () => this.drawLean(l) });
    for (const f of this.freed) list.push({ y: f.y, fn: () => this.drawFreed(f) });
    const ring = this.peakK("ring");
    if (ring > 0)
      for (let q = 0; q < 12; q++) {
        const a = (q / 12) * Math.PI * 2 + (this.o.settings.calm ? 0 : this.t * 0.55);
        const x = this.x + Math.cos(a) * 190;
        const y = this.y + 40 + Math.sin(a) * 92;
        list.push({ y, fn: () => this.drawRingDancer(x, y, ring, q) });
      }
    if (this.chapter?.pens)
      for (const p of this.chapter.pens) {
        list.push({ y: p.y - p.ry, fn: () => this.drawPen(p, "back") });
        list.push({ y: p.y + p.ry, fn: () => this.drawPen(p, "front") });
        for (const b of p.beasts) list.push({ y: b.y, fn: () => this.drawPenBeast(b) });
      }
    if (this.chapter?.blooms) for (const bl of this.chapter.blooms) list.push({ y: bl.y + (bl.got ? 60 : 0), fn: () => this.drawBloom(bl) });
    if (this.may) for (const bl of this.may.blooms) list.push({ y: bl.y + (bl.got ? 60 : 0), fn: () => this.drawBloom(bl) });
    if (this.may) for (const sh of this.may.flock) list.push({ y: sh.y, fn: () => this.drawSheep(sh) });
    for (const st of this.returnStones) list.push({ y: st.y, fn: () => this.drawReturnStone(st) });
    // every obstacle is drawn as its own land has it
    let curLand = landB;
    const twoWay = (pick: (l: Land) => Spr, x: number, y: number) => this.put(pick(curLand), x, y);
    const top = this.y - this.PY - 140;
    const bottom = this.y + (H - this.PY) + 140;
    const ci0 = Math.floor((ox - 80) / CELL);
    const ci1 = Math.floor((ox + W + 80) / CELL);
    const vis = this.o.settings.visible;
    for (let i = ci0; i <= ci1; i++)
      for (let j = Math.floor(top / CELL); j <= Math.floor(bottom / CELL); j++) {
        const c = this.cell(i, j);
        for (const o of c.obs) {
          if (o.dead) continue;
          const x = this.sx(o.x);
          const y = this.sy(o.y) + o.h / 2;
          if (x < -90 || x > W + 90) continue;
          const flat = o.kind === "pit" || o.kind === "ring";
          list.push({
            y: flat ? o.y - 30 : o.y,
            fn: () => {
              curLand = o.scar ? this.lands[0] : landAt(o.y);
              const hi = this.lit ? this.chapterAtY(o.y) : -1;
              const nt = hi >= 0 ? this.nightOf(hi) : null;
              if (!this.o.showcase) this.drawHitPrint(o);
              if (o.kind === "cottage") this.drawCottage(o, x, y + 2);
              else if (o.kind === "well") this.put(this.life.well, x, y + 2);
              else if (o.kind === "tree" && o.v === 9 && !nt) this.put(this.marks[this.lookLand(this.landAtY(o.y))]?.oak, x, y + 2);
              else if (o.gate) return;
              else if (nt && o.kind === "tower") this.put(nt.tower, x, y + 2);
              else if (o.kind === "tree") this.put(this.treeOf(curLand, o), x + (o.kicked && !this.o.settings.calm ? Math.sin((this.t - o.kicked) * 34) * 5 * Math.max(0, 1 - (this.t - o.kicked) * 1.6) : 0), y + (nt ? 0 : 2), 1, o.big ? 1.42 : 1);
              else if (nt && o.kind === "log" && o.v !== 7) this.put(nt.log[o.id % 3], x, y);
              else if (nt && o.kind === "stone" && o.v >= 8) this.put(o.v === 8 ? nt.stump : nt.wall[o.v === 10 ? 3 : o.id % 3], x, y);
              else if (nt && this.blights.length && (o.kind === "boulder" || o.kind === "menhir") && this.sickAt(o.x, o.y) > 0) this.put(rotted(o.kind === "boulder" ? nt.boulder[o.v % 2] : nt.menhir), x, y);
              else if (nt && (o.kind === "boulder" || o.kind === "menhir" || o.kind === "stone")) this.put(o.kind === "boulder" ? nt.boulder[o.v % 2] : nt[o.kind], x, y);
              else if (nt && o.kind === "pit") this.put(nt.pit[wrap(Math.floor((this.o.settings.calm ? 0 : this.t * 7) + o.v * 2), 6)], x, y - 4);
              else if (o.kind === "log" && o.v === 7) this.drawTable(x, y + 1);
              else if (o.kind === "stone" && o.v >= 9) this.drawWall(x, y + 1, o.id, this.ownLand(o.y)?.look);
              else if (o.kind === "stone" && o.v === 8) this.drawStump(x, y + 1, this.ownLand(o.y)?.look);
              else if (o.kind === "boulder") twoWay((l) => l.boulder[o.v % 2], x, y + 2);
              else if (o.kind === "ruin") this.put(this.ruinArt[o.v % 3], x, y + 4);
              else if (o.kind === "tower" || o.kind === "fairythorn" || o.kind === "dolmen" || o.kind === "ogham") this.drawMark(o, x, y);
              else if (o.kind === "ring") this.drawDanceRing(o, x, y);
              else if (o.kind === "pit") twoWay((l) => l.pit[wrap(Math.floor(this.t * 10 + o.v * 2), 6)], x, y + 4);
              else if (o.kind === "arch") twoWay((l) => l.arch, x, y + 2);
              else twoWay((l) => l[o.kind as "menhir" | "stone" | "log" | "thorns"], x, y + 1);
              if (vis) this.hint(o, x, this.sy(o.y));
            },
          });
        }
        if (c.decor) for (const d of c.decor) list.push({ y: d.y - 40, fn: () => this.put(this.boneArt[d.v % 5], this.sx(d.x), this.sy(d.y)) });
        for (const p of c.picks) if (!p.taken) list.push({ y: p.y, fn: () => this.drawPick(p) });
        if (c.life && !this.o.showcase) for (const cr of c.life) list.push({ y: cr.kind === "butterfly" ? cr.y + 40 : cr.y, fn: () => this.drawCritter(cr) });
      }
    // the pieces of a memory keep their colour while the land around them greys: they are drawn after the grey
    const grey = this.forgetVis > 0.03;
    const stoneId = -1;
    for (const p of this.extra) if (!p.taken && !(grey && p.id === stoneId)) list.push({ y: p.y, fn: () => this.drawPick(p) });
    for (const w of this.wisps) if (!(grey && w.piece)) list.push({ y: w.y + 40, fn: () => this.drawWisp(w) });
    for (const l of this.lights) if (!l.taken && !l.gone) list.push({ y: l.y, fn: () => this.drawLight(l) });
    for (const t of this.placed) if (t.alive) list.push({ y: t.y - 40, fn: () => this.put(this.trapArt, this.sx(t.x), this.sy(t.y) + 4) });
    if (this.leap) list.push({ y: -1e9, fn: () => this.drawLeapMark() });
    for (const { gt, Y } of gatesOn)
      for (let ax = archX(ox - 70); ax <= ox + W + 70; ax += 260) list.push({ y: gt.y, fn: () => this.drawGate(gt, ax, Y) });
    for (const t of this.trees) list.push({ y: t.y, fn: () => this.drawSpringTree(t) });
    // the low mist: banks that creep along the ground, between the trees (drawn in depth, so a tree nearer stands in front)
    const mk = this.lowMistK();
    if (mk > 0.02) {
      const step = 72;
      const y0 = Math.floor((this.y - this.PY - 40) / step) * step;
      for (let yy = y0; yy < this.y + VIEW_H + 60; yy += step) list.push({ y: yy, fn: () => this.drawLowMist(yy, mk) });
    }
    for (const c of this.cheer) if (this.finaleT >= c.at) list.push({ y: c.y, fn: () => this.drawCheer(c) });
    for (const sh of this.shades) list.push({ y: sh.y, fn: () => this.drawShade(sh) });

    for (const b of this.blights) if (!b.broken) list.push({ y: b.y, fn: () => drawHeart(this.ctx, this.sx(b.x), this.sy(b.y), Math.min(1, 0.45 + b.R / 260), this.o.settings.calm ? 1 : this.t) });
    for (const w of this.wilds) list.push({ y: w.y, fn: () => this.drawWild(w) });
    if (this.elk) list.push({ y: this.elk.y, fn: () => this.drawElk() });
    for (const p of this.prey) if (p.state !== "safe" && p.state !== "eaten") list.push({ y: p.y, fn: () => this.drawPrey(p) });
    if (!this.o.showcase) {
      for (const q of this.monsters) list.push({ y: q.y, fn: () => this.drawMonster(q) });
      if (this.signFx) list.push({ y: this.y + 1, fn: () => this.drawSignFx() });
      for (const c of this.comps) if (c.state !== "gone" && c.state !== "away") list.push({ y: c.y, fn: () => this.drawCompanion(c) });
      if (this.dead) list.push({ y: this.y - 120, fn: () => this.drawPool() });
      // at the very end of the last road she goes into the scene, where she is already: her rider fades
      const fade = this.epi && this.finaleT ? Math.max(0, 1 - this.finaleT / 1.4) : 1;
      if (fade > 0)
        list.push({
          y: this.y,
          fn: () => {
            this.ctx.save();
            this.ctx.globalAlpha *= fade;
            this.drawHero();
            this.ctx.restore();
          },
        });
    }
    if (this.night) {
      for (const s of this.stones) {
        list.push({ y: s.y, fn: () => this.drawGateStone(s, "posts") });
        list.push({ y: s.y + 1, fn: () => this.drawGateStone(s, "top") });
      }
      for (const w of this.ways) list.push({ y: w.y, fn: () => this.drawWay(w) });
      if (this.vision) list.push({ y: this.vision.y, fn: () => this.drawVision() });
      for (const s of this.chapter?.sparks ?? []) list.push({ y: s.y, fn: () => this.drawSpark(s) });
    }
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.fn();

    for (const v of this.villages) this.drawVillageLabel(v);
    if (this.finaleT) this.drawFinale();
    // forgetting: the colour drains out of the world, and the dark closes in from the edges
    if (this.forgetVis > 0.01 && !this.o.showcase && this.mode !== "mission") {
      const f = this.forgetVis;
      g.save();
      g.globalCompositeOperation = "saturation";
      g.fillStyle = `rgba(128,128,128,${Math.min(0.92, f * 1.05).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
      // not a flat grey: ink in the shadows, a cold moonlight on what is lit
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = `rgba(20,26,48,${(0.55 * f).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "color";
      g.fillStyle = `rgba(118,136,170,${(0.22 * f).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "screen";
      const moon = g.createRadialGradient(W * 0.5, this.PY, 10, W * 0.5, this.PY, Math.max(W, H) * 0.7);
      moon.addColorStop(0, `rgba(190,205,235,${(0.14 * f).toFixed(3)})`);
      moon.addColorStop(1, "rgba(190,205,235,0)");
      g.fillStyle = moon;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
      const vg = g.createRadialGradient(W / 2, this.PY + 60, Math.min(W, H) * (0.55 - f * 0.25), W / 2, this.PY + 60, Math.max(W, H) * 0.75);
      vg.addColorStop(0, "rgba(8,6,10,0)");
      vg.addColorStop(1, `rgba(8,6,10,${(f * 0.7).toFixed(3)})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
      g.restore();
    }
    if (this.tring) this.drawRing(this.tring);
    // what keeps its colour in the grey: the ribbon, the small lights, the place, and the people by the road
    if (this.chapter?.ribbon) {
      this.drawRibbonPath(this.chapter.ribbon);
      this.drawRibbon(this.chapter.ribbon);
    }
    if (this.chapter && MEMORIES[this.chapter.i].rule === "dance") this.drawDance(this.chapter);
    // the place where it happened keeps its colour in the grey: it is where she is going
    for (const pl of this.places) this.drawPlace(pl);
    if (this.epi) this.drawPlace(this.epi.place);
    if (this.chapter?.kids) for (const k of this.chapter.kids) if (k.alive) (MEMORIES[this.chapter.i].carry ? this.drawAine(k) : this.drawKid(k));
    if (grey) {
      for (const p of this.extra) if (!p.taken && p.id === stoneId) {
        this.glow(this.sx(p.x), this.sy(p.y) - 14, 34, "255,240,190", 0.5 + Math.sin(this.t * 4) * 0.15);
        this.drawPick(p);
      }
      for (const w of this.wisps) if (w.piece) this.drawWisp(w);
    }

    this.drawPops();
    this.drawBossBar();
    if (this.chapter?.ogham && !this.chapter.close) this.drawNameColumn(this.chapter);
    // points won and lost, rising
    for (const f of this.floats) {
      const a = Math.min(1, f.t / 0.5);
      g.globalAlpha = a;
      g.font = "bold 17px system-ui, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "rgba(0,0,0,0.8)";
      g.strokeText(f.text, this.sx(f.x), this.sy(f.y));
      g.fillStyle = f.c;
      g.fillText(f.text, this.sx(f.x), this.sy(f.y));
      g.globalAlpha = 1;
    }

    // arrows and the spear
    for (const s of this.shots) {
      const x = this.sx(s.x);
      const y = this.sy(s.y);
      const vy = s.vy - this.speed;
      const len = Math.hypot(s.vx, vy) || 1;
      const dx = (s.vx / len) * 9;
      const dy = (vy / len) * 9;
      if (s.spear) {
        g.strokeStyle = "#1c1410";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(x - dx, y - dy);
        g.lineTo(x + dx, y + dy);
        g.stroke();
        g.strokeStyle = "#d8dce4";
        g.lineWidth = 1.4;
        g.stroke();
        continue;
      }
      // the dryad's arrows are light: a glowing green shaft with a trail
      const home = s.home ? "168,232,255" : "120,255,110";
      this.glow(x, y, 16, home, 0.55);
      g.strokeStyle = `rgba(${home},0.35)`;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x - dx * 2.4, y - dy * 2.4);
      g.lineTo(x + dx, y + dy);
      g.stroke();
      g.strokeStyle = s.home ? "#d8f6ff" : "#c8ffb0";
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x - dx, y - dy);
      g.lineTo(x + dx, y + dy);
      g.stroke();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x + dx, y + dy, 1.6, 0, Math.PI * 2);
      g.fill();
    }
    this.drawWaves();
    // the green road: a band of bright light running ahead of her
    if (this.roadT > 0) {
      const k = Math.min(1, this.roadT / 1.5);
      const x = this.sx(this.x);
      const gr = this.ctx.createLinearGradient(0, this.PY, 0, VIEW_H);
      gr.addColorStop(0, `rgba(150,255,120,${(0.45 * k).toFixed(2)})`);
      gr.addColorStop(1, "rgba(150,255,120,0)");
      this.ctx.fillStyle = gr;
      this.ctx.fillRect(x - 34, this.PY - 30, 68, VIEW_H - this.PY + 30);
    }
    // the rune's beam: a river of small glowing leaves from her to what it struck
    for (const bm of this.beams) {
      const age = this.t - bm.t;
      const a = Math.min(1, 1 - (age - 0.6) / 0.7);
      if (a <= 0) continue;
      // it grows from her to its target, then glows and fades
      const grow = Math.min(1, age / 0.25);
      const x0 = this.sx(bm.x0 + (this.x - bm.x0) * 0.5), y0 = this.PY - 18;
      const tx = this.sx(bm.x1), ty = this.sy(bm.y1) - 16;
      const x1 = x0 + (tx - x0) * grow, y1 = y0 + (ty - y0) * grow;
      const d = Math.hypot(x1 - x0, y1 - y0);
      g.save();
      g.globalAlpha = a;
      g.lineCap = "round";
      g.strokeStyle = "rgba(120,255,120,0.22)";
      g.lineWidth = 26;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      g.strokeStyle = "rgba(190,255,170,0.55)";
      g.lineWidth = 9;
      g.stroke();
      g.strokeStyle = "rgba(255,255,240,0.9)";
      g.lineWidth = 2.5;
      g.stroke();
      const n = Math.max(10, Math.floor(d / 6));
      const nx = -(y1 - y0) / (d || 1), ny = (x1 - x0) / (d || 1);
      for (let k = 0; k < n; k++) {
        const f = k / n;
        const w = Math.sin(f * 20 + this.t * 18 + k) * 9;
        const px = x0 + (x1 - x0) * f + nx * w, py = y0 + (y1 - y0) * f + ny * w;
        g.fillStyle = k % 3 === 0 ? "#ffffff" : k % 3 === 1 ? "#b8ff9a" : "#6aff6a";
        g.beginPath();
        g.ellipse(px, py, 3.6, 1.6, f * 9 + this.t * 6, 0, Math.PI * 2);
        g.fill();
      }
      this.glow(x0, y0, 34, "150,255,140", 0.8 * a);
      if (bm.hit) {
        const k = Math.min(1, (age - 0.25) / 0.5);
        this.glow(tx, ty, 70 * (1 - k * 0.4), "190,255,170", (1 - k) * 1);
        g.strokeStyle = `rgba(220,255,200,${(1 - k).toFixed(3)})`;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(tx, ty, 10 + k * 46, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
    // the aim: a dotted line swinging behind you, or following the mouse or the stick
    if (this.aimT >= 0 && !this.o.showcase) {
      const a = this.aimAngle();
      const free = this.aimFree();
      // aimed freely, the line steadies as the string is drawn, and shakes if it is held too long
      const loose = free ? 0.34 * Math.max(0, 1 - this.aimT / 0.45) + Math.max(0, this.aimT - 1.8) * 0.22 : 0;
      const shake = free && this.aimT > 1.8 && !this.o.settings.calm ? Math.sin(this.t * 40) * loose * 0.5 : 0;
      const len = free ? 230 : 150;
      g.fillStyle = this.homing > 0 ? "#a8e8ff" : "#fff4a0";
      for (let d = 18; d < len; d += 9) {
        g.beginPath();
        g.arc(this.sx(this.x) + Math.sin(a + shake) * d, this.PY - 14 - Math.cos(a + shake) * d, 1.6, 0, Math.PI * 2);
        g.fill();
      }
      if (loose > 0.02) {
        g.strokeStyle = "rgba(255,244,160,0.35)";
        g.lineWidth = 1;
        for (const sd of [-1, 1]) {
          g.beginPath();
          g.moveTo(this.sx(this.x), this.PY - 14);
          g.lineTo(this.sx(this.x) + Math.sin(a + sd * loose / 2) * len * 0.7, this.PY - 14 - Math.cos(a + sd * loose / 2) * len * 0.7);
          g.stroke();
        }
      }
    }
    // calm, while the bow is drawn: a ring that empties
    if (this.aimT > 0.22 && !this.o.showcase) {
      g.strokeStyle = this.focus > 0 ? "rgba(168,232,255,0.8)" : "rgba(255,120,120,0.6)";
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(this.sx(this.x), this.PY - 50, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.focus);
      g.stroke();
    }
    for (const p of this.fx) {
      if (p.life <= 0) continue;
      g.globalAlpha = Math.min(1, p.life * 2);
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(this.sx(p.x), this.sy(p.y), p.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    if (this.o.showcase) return;

    this.drawOwnAir();
    this.drawVisionLine();
    this.drawEpiDark();
    this.drawLeaves();
    this.drawSpeedLines();
    this.drawSpeech();
    this.drawPrompt();
    // monsters behind you, off the top of the screen
    for (const q of this.monsters) {
      if (!this.hunting(q) && q.state !== "emerge") continue;
      const y = this.sy(q.y);
      if (y > 0) continue;
      const x = Math.max(10, Math.min(W - 10, this.sx(q.x)));
      g.globalAlpha = Math.max(0.3, 1 + y / 200);
      g.fillStyle = "#e0303a";
      g.beginPath();
      g.moveTo(x - 9, 4);
      g.lineTo(x + 9, 4);
      g.lineTo(x, 15);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
    }
    // in The Rot a dirty rain is always falling
    const rainLand = this.landAtY(this.y);
    const ownAir = this.ownLand(this.y);
    const rain = ownAir ? (ownAir.weather === "rain" ? 0.8 : 0) : this.event?.name === "storm" ? 1 : Math.max([1, 0.7, 0.3, 0][rainLand] ?? 0, this.showerK());
    if (rain > 0 && !this.finaleT) {
      g.strokeStyle = rainLand === 0 ? "rgba(150,140,110,0.38)" : rainLand === 1 ? "rgba(170,185,180,0.34)" : "rgba(200,215,220,0.3)";
      g.lineWidth = rainLand === 2 ? 0.8 : 1.1;
      g.beginPath();
      const ph = this.t;
      const n = Math.round(this.drops.length * rain);
      for (let di = 0; di < n; di++) {
        const d = this.drops[di];
        const dy = (d.y + ph * 520 * d.s) % (H + 30) - 15;
        const dx = ((d.x - ph * 130 * d.s - (this.camX % 1600)) % (W + 40) + W + 40) % (W + 40) - 20;
        g.moveTo(dx, dy);
        g.lineTo(dx - d.l * 0.28, dy + d.l);
      }
      g.stroke();
      if (rainLand <= 1) {
        const mist = g.createLinearGradient(0, H * 0.4, 0, H);
        mist.addColorStop(0, "rgba(60,58,50,0)");
        mist.addColorStop(1, `rgba(60,58,50,${rainLand === 0 ? 0.22 : 0.12})`);
        g.fillStyle = mist;
        g.fillRect(0, H * 0.4, W, H * 0.6);
      }
    }
    if (this.fog) this.drawFog();
    // the mist of a memory not yet won back: thick at the start of a chapter, lifting a third at a time
    if (this.mode === "mission" && !this.o.showcase) {
      // the one thing that fades in the story is the mist: thick at the start of a memory, lifting as it comes back.
      // on her road it never lifts all the way
      const woman = this.epi ? !(this.epi.ending === "together" || this.epi.ending === "alone") : this.noSpring;
      const floor = Math.max(this.greyFloor(), woman ? 0.6 : 0);
      const want = this.epi ? 0 : (this.hourAt(this.y)?.mist ?? 0) * (0.75 + 0.25 * Math.sin(this.t * 0.35));
      this.mistVis += (Math.max(floor, want) - this.mistVis) * Math.min(1, 1 / 20);
      const k = this.mistVis;
      if (k > 0.02) this.drawFogK(k, "205,210,214");
    }
    // the way she took at the crossroads colours the rest of the chapter: the land's way is darker, hers warmer
    const face = this.mode === "mission" && this.chapter && !this.chapter.place ? this.chapter.face : undefined;
    this.faceTint += ((face === "land" ? 1 : face === "her" ? -1 : 0) - this.faceTint) * Math.min(1, 1 / 40);
    if (Math.abs(this.faceTint) > 0.02) {
      const g = this.ctx;
      const k = this.faceTint;
      const gr = g.createRadialGradient(this.W / 2, this.PY, 80, this.W / 2, this.PY, Math.max(this.W, VIEW_H) * 0.8);
      if (k > 0) {
        gr.addColorStop(0, `rgba(10,14,24,${0.16 * k})`);
        gr.addColorStop(1, `rgba(6,8,16,${0.5 * k})`);
      } else {
        gr.addColorStop(0, `rgba(255,236,190,${0.1 * -k})`);
        gr.addColorStop(1, `rgba(255,220,170,${0.04 * -k})`);
      }
      g.fillStyle = gr;
      g.fillRect(0, 0, this.W, VIEW_H);
    }
    // the place where it happened stands clear of the grey and the mist: it is where she is going
    if (this.chapter?.place && !this.chapter.place.hidden && !this.o.showcase) this.drawPlace(this.chapter.place);
    if (this.epi) this.drawPlace(this.epi.place);
    // where a crossroads memory ends, the road parts: a blue light ahead, not the place
    if (this.chapter?.place?.hidden) {
      const hp = this.chapter.place;
      const y = this.sy(hp.y);
      if (y > -150 && y < VIEW_H + 150) this.glow(this.sx(hp.x), y, 130 + Math.sin(this.t * 1.5) * 12, "110,180,255", 0.5);
    }
    // what the chapter asks for can still be found through the mist
    this.drawPatches("beacon");
    this.drawRedeem();
    // the wreath's order is not part of the land: it lies over the mist, in full colour
    if (this.chapter?.wreath && !this.o.showcase && !this.chapter.close) this.drawWreathPanel(this.chapter.wreath);
    if (this.night && this.chapter) this.drawCupPanel(this.chapter);
    if (this.may && !this.o.showcase) this.drawWreathPanel(this.may.wreath);
    if (this.mode === "mission" && this.chapter && MEMORIES[this.chapter.i].last && !this.isRedeemed && !this.o.showcase && !this.finaleT) this.drawReturnPanel();
    // the endless ride's garland: the same flowers as her wreath, the same column at the side
    if (this.lamp && !this.o.showcase && (this.mode === "endless" || (this.mode === "tutorial" && this.tut.step === 6))) {
      const l = this.lamp;
      const order = l.mirror ? [...l.want].reverse() : l.want;
      this.drawWreathPanel({ seq: order.map((c) => LAMP_BLOOM[c]), got: l.got, slideT: this.lampSlideT, shake: l.spilt && this.t - l.spilt < 0.4 ? 0.4 - (this.t - l.spilt) : 0 });
    }
    if (this.t - this.redT < 1.2 && !this.o.showcase) {
      const a = 1 - (this.t - this.redT) / 1.2;
      const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      vg.addColorStop(0, "rgba(200,20,30,0)");
      vg.addColorStop(1, `rgba(200,20,30,${(0.55 * a).toFixed(3)})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = `rgba(255,60,60,${(0.9 * a).toFixed(3)})`;
      g.lineWidth = 6;
      g.strokeRect(3, 3, W - 6, H - 6);
    }
    if (this.finishAt && this.t - this.finishAt.t < 2.6) this.drawFinish();
    if (this.flash > 0) {
      g.fillStyle = `rgba(235,240,255,${(this.flash * 1.2).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
    if (this.night) this.drawWarp();
    this.drawVeil();
    if (this.casting) this.drawCast();
    if (this.wave >= 0 && !this.o.settings.calm) {
      const wy = (this.wave / 1.4) * (H + 120) - 60;
      const grd = g.createLinearGradient(0, wy - 50, 0, wy + 50);
      grd.addColorStop(0, "rgba(255,248,200,0)");
      grd.addColorStop(0.5, "rgba(255,248,200,0.55)");
      grd.addColorStop(1, "rgba(255,248,200,0)");
      g.fillStyle = grd;
      g.fillRect(0, wy - 50, W, 100);
    }
    const d = this.danger();
    if (this.mode === "mission" && !this.night && this.chapter?.i === FIRST_CHAPTER && this.skills && this.skills.size === 0 && d > 0.15 && !this.dead && !this.o.settings.calm) {
      const calm = 1 - 0.6 * (this.chapter.ribbon?.on ?? 0);
      const beat = Math.pow(Math.max(0, Math.sin(this.t * 7.5)), 6);
      const a = Math.min(0.75, (d - 0.15) * 0.9 * calm * (0.75 + 0.25 * beat));
      const vg = g.createRadialGradient(W / 2, H * 0.4, Math.min(W, H) * 0.25, W / 2, H * 0.4, Math.max(W, H) * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, `rgba(4,2,8,${a.toFixed(3)})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
      if (beat > 0.9 && this.t - this.beatT > 0.6) {
        this.beatT = this.t;
        sfx.beat();
      }
    }
    if (d > 0.3 && !this.dead) {
      const a = (d - 0.3) * (this.o.settings.calm ? 0.6 : 0.75 + 0.25 * Math.sin(this.t * 8)) * (this.night ? 0.45 : 1);
      const grd = g.createLinearGradient(0, 0, 0, 140);
      grd.addColorStop(0, `rgba(170,10,20,${a.toFixed(2)})`);
      grd.addColorStop(1, "rgba(170,10,20,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, 140);
    }
    if (this.dead && !this.o.settings.calm && !this.o.settings.lessBlood) {
      g.fillStyle = `rgba(120,0,10,${Math.min(0.2, this.dead * 0.25).toFixed(2)})`;
      g.fillRect(0, 0, W, H);
    }
    if (this.won) {
      g.fillStyle = `rgba(255,250,220,${Math.min(0.7, this.won * 0.35).toFixed(2)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  private hint(o: Obstacle, x: number, y: number) {
    const g = this.ctx;
    g.lineWidth = 1.5;
    g.strokeStyle = o.kind === "pit" ? "#ff5a5a" : "#ffffff";
    g.setLineDash([4, 3]);
    if (o.kind === "arch") {
      g.strokeStyle = "#ff5a5a";
      g.strokeRect(x - o.w / 2, y - o.h / 2, 18, o.h);
      g.strokeRect(x + o.w / 2 - 18, y - o.h / 2, 18, o.h);
      g.strokeStyle = "#ffffff";
      g.strokeRect(x - 34, y - o.h / 2, 68, o.h);
    } else g.strokeRect(x - o.w / 2, y - o.h / 2, o.w, o.h);
    g.setLineDash([]);
    const label = o.kind === "log" || o.kind === "thorns" || o.kind === "stone" ? "↑ jump" : o.kind === "arch" ? "↓ duck" : "";
    if (label) {
      g.font = "bold 13px system-ui, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 3;
      g.strokeStyle = "#000";
      g.strokeText(label, x, y + o.h / 2 + 14);
      g.fillStyle = "#fff";
      g.fillText(label, x, y + o.h / 2 + 14);
    }
  }

  private drawPick(p: Pick) {
    const calm = this.o.settings.calm;
    const bob = calm ? 0 : Math.sin(this.t * 4 + p.id) * 2.5;
    // a ring of light on the ground, so it stands out from the leaves and stones
    if (p.kind !== "soul") {
      const g = this.ctx;
      const x = this.sx(p.x);
      const y = this.sy(p.y) + 4;
      const c = p.kind === "heart" ? "255,90,110" : p.kind === "hound" || p.kind === "raven" || p.kind === "doe" ? "150,200,255" : "255,226,120";
      const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 5 + p.id);
      g.fillStyle = `rgba(${c},${(0.16 + pulse * 0.14).toFixed(2)})`;
      g.beginPath();
      g.ellipse(x, y, 24, 9, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `rgba(${c},${(0.55 + pulse * 0.4).toFixed(2)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y, 20 + pulse * 4, 7.5 + pulse * 1.5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    let s: Spr;
    if (p.kind === "letter") {
      const ch = p.letter ?? "?";
      if (!this.letters.has(ch)) this.letters.set(ch, letterStone(this.S, ch));
      s = this.letters.get(ch)!;
    } else s = this.picksArt[p.kind];
    this.put(s, this.sx(p.x), this.sy(p.y) + 4 + bob);
  }

  /** a picture turned to face left or right */
  private putFlip(s: Spr | undefined, x: number, y: number, flip: boolean) {
    if (!flip || !s) return this.put(s, x, y);
    const g = this.ctx;
    g.save();
    g.translate(Math.round(x * this.S) / this.S, 0);
    g.scale(-1, 1);
    this.put(s, 0, y);
    g.restore();
  }

  private drawPrey(p: Prey) {
    const x = this.sx(p.x);
    const y = this.sy(p.y);
    if (y < -70 || y > VIEW_H + 70 || x < -70 || x > this.W + 70) return;
    const calm = this.o.settings.calm;
    if (p.kind === "villager") {
      const fr = this.life.folk[p.v];
      const f = p.state === "flee" || p.state === "leave" ? 1 + wrap(Math.floor(p.t * 9), 2) : 0;
      const sway = p.state === "idle" && !calm ? Math.sin(p.t * 1.6 + p.id) * 0.6 : 0;
      this.putFlip(fr[f], x + sway, y + 2, p.dir < 0);
      if (p.state === "flee") {
        const g = this.ctx;
        g.font = "bold 13px system-ui, sans-serif";
        g.textAlign = "center";
        g.lineWidth = 3;
        g.strokeStyle = "#000";
        g.strokeText("!", x, y - 40);
        g.fillStyle = "#fff4a0";
        g.fillText("!", x, y - 40);
      }
      return;
    }
    const fr = this.life.animals[p.kind];
    // at home in a healed glade they stand still, and a hare now and then hops
    const home = p.state === "cheer";
    const f = home ? 0 : wrap(Math.floor(p.t * (p.kind === "deer" ? 7 : 9)), 2);
    const hop = p.kind === "hare" && !calm && (!home || Math.sin(p.t * 1.7 + p.id) > 0.93) ? -Math.abs(Math.sin(p.t * 9 * Math.PI)) * 3 : 0;
    // the animals of the wood glow a little: they are the life coming back
    this.glow(x, y - 8, 30, "220,255,200", 0.22 + Math.sin(this.t * 2.4 + p.id) * 0.06);
    this.putFlip(fr[f], x, y + 2 + hop, p.vx < 0);
  }

  /** the brook of light that runs across the land where a new season begins */
  private drawBrook(Y: number, gold: boolean) {
    const g = this.ctx;
    const W = this.W;
    const ox = this.camX - W / 2;
    const calm = this.o.settings.calm;
    const wob = (x: number, ph: number) => Math.sin((x + ox) * 0.045 + ph) * 2.2 + Math.sin((x + ox) * 0.013 + ph * 0.5) * 3;
    const band = (off: number) => {
      g.beginPath();
      for (let x = -12; x <= W + 12; x += 8) {
        const y = Y - 14 - off + wob(x, 0);
        if (x === -12) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      for (let x = W + 12; x >= -12; x -= 8) g.lineTo(x, Y + 14 + off + wob(x, 2));
      g.closePath();
    };
    // a soft light standing over the water
    const glow = g.createLinearGradient(0, Y - 70, 0, Y + 30);
    glow.addColorStop(0, "rgba(190,255,230,0)");
    glow.addColorStop(0.7, gold ? "rgba(255,240,170,0.3)" : "rgba(170,255,225,0.26)");
    glow.addColorStop(1, "rgba(190,255,230,0)");
    g.fillStyle = glow;
    g.fillRect(0, Y - 70, W, 100);
    g.fillStyle = "rgba(40,30,20,0.5)";
    band(3.5);
    g.fill();
    const gr = g.createLinearGradient(0, Y - 16, 0, Y + 16);
    gr.addColorStop(0, gold ? "#b8902a" : "#1f6e62");
    gr.addColorStop(0.5, gold ? "#fff2a8" : "#86f6d8");
    gr.addColorStop(1, gold ? "#9a7420" : "#1a5c52");
    g.fillStyle = gr;
    band(0);
    g.fill();
    // pebbles on the banks, fixed to the ground
    const step = 17;
    for (let xw = Math.floor(ox / step) * step; xw < ox + W + step; xw += step) {
      const h = ((xw * 2654435761) >>> 0) % 1000;
      const x = xw - ox + (h % 9);
      for (const sgn of [-1, 1]) {
        g.fillStyle = h % 3 === 0 ? "#c8c0b0" : "#8a8478";
        g.beginPath();
        g.ellipse(x, Y + sgn * (15 + (h % 4)) + wob(x - (h % 9), sgn > 0 ? 2 : 0), 3 + (h % 3), 2 + (h % 2), 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // ripples flowing to one side, and motes of light rising from the water
    const flow = calm ? 0 : (this.t * 34) % 37;
    g.strokeStyle = "rgba(255,255,255,0.6)";
    g.lineWidth = 1.2;
    for (let xw = Math.floor(ox / 37) * 37 - 37; xw < ox + W + 37; xw += 37) {
      const h = ((xw * 40503) >>> 0) % 5;
      const x = xw - ox + flow;
      const y = Y + (h - 2) * 4.5;
      g.beginPath();
      g.moveTo(x - 4, y);
      g.quadraticCurveTo(x, y - 1.6, x + 5, y);
      g.stroke();
    }
    for (let xw = Math.floor(ox / 29) * 29; xw < ox + W + 29; xw += 29) {
      const h = ((xw * 2246822519) >>> 0) % 997;
      const rise = calm ? (h % 50) + 10 : (this.t * (14 + (h % 9)) + h) % 75;
      const a = 1 - rise / 75;
      g.fillStyle = gold ? `rgba(255,244,170,${(a * 0.9).toFixed(2)})` : `rgba(200,255,235,${(a * 0.9).toFixed(2)})`;
      g.beginPath();
      g.arc(xw - ox + Math.sin(rise * 0.12 + h) * 4, Y - rise, 1.2 + (h % 3) * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** one living arch of a gate, with the light of the spring between its stones */
  private drawGate(gt: Gate, wx: number, Y: number) {
    const g = this.ctx;
    const x = this.sx(wx);
    if (x < -70 || x > this.W + 70) return;
    this.put(gt.gold ? this.life.gold : this.life.gates[gt.land], x, Y + 6);
    const gold = gt.gold;
    const calm = this.o.settings.calm;
    const cy = Y - 36;
    const a = calm ? 0.35 : 0.3 + 0.12 * Math.sin(this.t * 3 + wx);
    const gr = g.createRadialGradient(x, cy, 2, x, cy, 34);
    gr.addColorStop(0, gold ? `rgba(255,250,210,${(a + 0.3).toFixed(2)})` : `rgba(210,255,240,${(a + 0.25).toFixed(2)})`);
    gr.addColorStop(1, "rgba(160,255,220,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, cy, 21, 38, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.75)";
    for (let k = 0; k < 7; k++) {
      const ang = (calm ? 0 : this.t * 1.4) + k * 0.9;
      g.beginPath();
      g.arc(x + Math.cos(ang) * 12, cy + Math.sin(ang) * 24, 1.1 + (k % 2) * 0.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** a cottage, grey while its village waits in the rot, dark when it is lost */
  private drawCottage(o: Obstacle, x: number, y: number) {
    const v = o.vid !== undefined ? this.villages.find((vv) => vv.id === o.vid) : undefined;
    const g = this.ctx;
    void g;
    const kind = !v ? 0 : v.state === "lost" ? 2 : v.state === "waiting" && this.land === 0 ? 1 : 0;
    const i = o.v % 2;
    if (!kind) return this.put(this.life.cottage[i], x, y);
    // the grey and the burnt-out cottage are painted once, not filtered every frame
    const list = kind === 2 ? this.life.cottageLost : this.life.cottageGrey;
    if (!list[i]) list[i] = tinted(this.life.cottage[i], kind === 2 ? "grayscale(1) brightness(0.42)" : "grayscale(0.65) brightness(0.78)");
    this.put(list[i], x, y);
  }

  /** under a village: the ring that asks for a heart, the green of a saved one, the scorch of a lost one */
  /** a crow, a cloud of flies, a butterfly or a little bird; crows and birds fly off when she comes close */
  private drawCritter(cr: Critter) {
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const t = this.t + cr.ph;
    if ((cr.kind === "crow" || cr.kind === "finch") && cr.flown === undefined && Math.hypot(cr.x - this.x, cr.y - this.y) < 95) cr.flown = this.t;
    const away = cr.flown !== undefined ? this.t - cr.flown : 0;
    if (away > 2.2) return;
    let x = this.sx(cr.x);
    let y = this.sy(cr.y);
    if (y < -40 || y > VIEW_H + 40 || x < -40 || x > this.W + 40) return;
    if (cr.kind === "flies") {
      g.fillStyle = "rgba(20,20,20,0.85)";
      for (let k = 0; k < 5; k++) {
        const a = (calm ? k : t * (5 + k)) + k * 1.3;
        g.beginPath();
        g.arc(x + Math.cos(a) * (6 + k * 2), y - 12 + Math.sin(a * 1.3) * 5, 1.1, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    if (cr.kind === "butterfly") {
      x += calm ? 0 : Math.sin(t * 0.7) * 30;
      y += (calm ? 0 : Math.cos(t * 0.5) * 16) - 14;
      const flap = calm ? 0.8 : 0.25 + Math.abs(Math.sin(t * 11)) * 0.75;
      g.fillStyle = cr.c;
      g.strokeStyle = "rgba(0,0,0,0.5)";
      g.lineWidth = 0.6;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + s * 3.2 * flap, y - 1, 3.4 * flap, 2.6, s * 0.4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = "#2a1a10";
      g.fillRect(x - 0.6, y - 3, 1.2, 5);
      return;
    }
    // crow or finch, on the ground or flying off
    const crow = cr.kind === "crow";
    if (away > 0) {
      x += away * 90 * (cr.ph % 2 > 1 ? 1 : -1);
      y -= away * 70;
      g.globalAlpha = Math.max(0, 1 - away / 2.2);
    }
    const hop = !calm && away === 0 && Math.sin(t * 2.3) > 0.92 ? -2 : 0;
    const sz = crow ? 1.35 : 0.8;
    g.fillStyle = crow ? "#151217" : cr.c;
    g.strokeStyle = "rgba(0,0,0,0.7)";
    g.lineWidth = 0.8;
    if (away > 0) {
      const w = Math.sin(this.t * 18) * 5 * sz;
      g.beginPath();
      g.moveTo(x - 7 * sz, y - 10 + w);
      g.quadraticCurveTo(x - 3 * sz, y - 13, x, y - 10);
      g.quadraticCurveTo(x + 3 * sz, y - 13, x + 7 * sz, y - 10 + w);
      g.lineWidth = 2;
      g.strokeStyle = g.fillStyle as string;
      g.stroke();
    } else {
      g.beginPath();
      g.ellipse(x, y - 5 * sz + hop, 5.5 * sz, 3.8 * sz, -0.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(x + 4.5 * sz, y - 8.5 * sz + hop, 2.6 * sz, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = crow ? "#3a3a3a" : "#f0c060";
      g.beginPath();
      g.moveTo(x + 6.6 * sz, y - 9 * sz + hop);
      g.lineTo(x + 10 * sz, y - 8 * sz + hop);
      g.lineTo(x + 6.6 * sz, y - 7.4 * sz + hop);
      g.fill();
      g.fillStyle = crow ? "#d8c040" : "#111";
      g.beginPath();
      g.arc(x + 5.2 * sz, y - 9.2 * sz + hop, 0.7, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /** the path from where the road forks to a village or a glade */
  private drawTrail(v: Village) {
    if (!v.fork) return;
    const g = this.ctx;
    const f = v.fork;
    const top = Math.min(this.sy(f.y), this.sy(v.ay));
    if (top > VIEW_H + 40 || Math.max(this.sy(f.y), this.sy(v.ay)) < -40) return;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 24; k++) {
      const [x, y] = this.trailAt(f, v, k / 24);
      pts.push([this.sx(x), this.sy(y)]);
    }
    const line = (w: number, c: string) => {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    line(34, "rgba(70,52,34,0.45)");
    line(22, "rgba(150,118,80,0.42)");
    line(6, "rgba(190,160,110,0.25)");
  }

  private drawVillageGround(v: Village) {
    const g = this.ctx;
    this.drawTrail(v);
    const x = this.sx(v.ax);
    const y = this.sy(v.ay);
    if (y < -260 || y > VIEW_H + 260 || x < -300 || x > this.W + 300) return;
    const calm = this.o.settings.calm;
    if (v.kind === "glade") this.drawGlade(v, x, y);
    if (v.state === "saved") {
      const k = Math.min(1, v.t / 1.2);
      const R = (v.kind === "glade" ? 170 : v.kind === "village" ? 170 : 130) * (0.3 + 0.7 * k);
      const gr = g.createRadialGradient(x, y - 40, 4, x, y - 40, R);
      gr.addColorStop(0, "rgba(140,240,120,0.42)");
      gr.addColorStop(0.7, "rgba(120,220,110,0.18)");
      gr.addColorStop(1, "rgba(120,220,110,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(x, y - 40, R, R * 0.7, 0, 0, Math.PI * 2);
      g.fill();
      // the edge of the sanctuary
      const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 2.4 + v.id);
      g.strokeStyle = `rgba(190,255,220,${(0.25 + pulse * 0.2).toFixed(2)})`;
      g.lineWidth = 2;
      g.setLineDash([6, 8]);
      g.beginPath();
      g.ellipse(x, y, MISSION.sanctuary * k, MISSION.sanctuary * 0.77 * k, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    if (v.state === "lost" || v.state === "spared" || v.state === "left") {
      if (v.kind === "glade") return;
      g.fillStyle = v.state === "lost" ? "rgba(20,10,10,0.35)" : "rgba(20,20,20,0.18)";
      g.beginPath();
      g.ellipse(x, y - 30, 130, 80, 0, 0, Math.PI * 2);
      g.fill();
      return;
    }
    // waiting: a ring of light at its heart; a heart floats over it, or, at a glade, a green shoot
    const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 4 + v.id);
    const rgb = v.kind === "glade" ? "140,255,170" : "255,140,170";
    const glow = g.createRadialGradient(x, y, 2, x, y, 40);
    glow.addColorStop(0, `rgba(${rgb},${(0.3 + pulse * 0.2).toFixed(2)})`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = glow;
    g.beginPath();
    g.ellipse(x, y, 40, 18, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.beginPath();
    g.ellipse(x, y, 30, 13, 0, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.6;
    g.strokeStyle = v.kind === "glade" ? `rgba(${200 + Math.round(pulse * 40)},255,210,0.95)` : `rgba(255,${236 + Math.round(pulse * 19)},190,0.95)`;
    g.stroke();
    g.lineWidth = 1.4;
    g.setLineDash([5, 6]);
    g.lineDashOffset = calm ? 0 : -this.t * 14;
    g.strokeStyle = v.kind === "glade" ? "rgba(150,240,120,0.9)" : "rgba(240,200,90,0.9)";
    g.beginPath();
    g.ellipse(x, y, 38, 17, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.lineDashOffset = 0;
    const hy = y - 18 - (calm ? 0 : Math.sin(this.t * 3 + v.id) * 3);
    if (v.kind === "glade") {
      // a shoot with two leaves
      g.strokeStyle = "#2e6a22";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x, hy + 8);
      g.quadraticCurveTo(x - 1, hy, x, hy - 8);
      g.stroke();
      g.fillStyle = "#8ae05a";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(x + s * 5, hy - 4, 6, 3, s * -0.5, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    g.beginPath();
    g.moveTo(x, hy + 7);
    g.bezierCurveTo(x - 10, hy, x - 6, hy - 9, x, hy - 4);
    g.bezierCurveTo(x + 6, hy - 9, x + 10, hy, x, hy + 7);
    g.fillStyle = "#e8304a";
    g.fill();
    g.lineWidth = 1.2;
    g.strokeStyle = "#1c1410";
    g.stroke();
  }

  /** a glade: a mire choked with rot, ringed by dead thorn; healed, a spring among bushes, ferns and fireflies */
  private drawGlade(v: Village, x: number, y: number) {
    const g = this.ctx;
    const calm = this.o.settings.calm;
    const k = v.state === "saved" ? Math.min(1, v.t / 1.4) : 0;
    const px = x;
    const py = y - 46;
    const R = rng(v.id * 7919 + 3);
    // the ground: the mire, then moss coming over it
    const mudShapes: [number, number, number, number][] = [];
    for (let q = 0; q < 6; q++) mudShapes.push([px + (R() - 0.5) * 90, py + (R() - 0.5) * 34, 34 + R() * 26, 16 + R() * 10]);
    g.fillStyle = "#2a2016";
    for (const [mx, my, rx, ry] of mudShapes) {
      g.beginPath();
      g.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#3a2c1e";
    for (const [mx, my, rx, ry] of mudShapes) {
      g.beginPath();
      g.ellipse(mx - 4, my - 3, rx * 0.7, ry * 0.6, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (k > 0) {
      g.globalAlpha = k;
      g.fillStyle = "#4a8a34";
      for (const [mx, my, rx, ry] of mudShapes) {
        g.beginPath();
        g.ellipse(mx, my, rx + 4, ry + 3, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#62a844";
      for (const [mx, my, rx, ry] of mudShapes) {
        g.beginPath();
        g.ellipse(mx - 3, my - 3, rx * 0.65, ry * 0.55, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    // the water: a black, glistening slough, or a clear spring
    if (k < 1) {
      g.globalAlpha = 1 - k;
      g.fillStyle = "#17110c";
      g.beginPath();
      g.ellipse(px, py, 40, 17, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(150,140,110,0.3)";
      for (const [dx, dy, w] of [[-18, -5, 9], [10, -8, 6], [20, 4, 5]] as const) {
        g.beginPath();
        g.ellipse(px + dx, py + dy, w, 2, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (let q = 0; q < 5; q++) {
        const ph = calm ? 0.5 : (this.t * 0.6 + q * 0.31) % 1;
        g.fillStyle = `rgba(110,150,60,${(0.7 * (1 - ph)).toFixed(2)})`;
        g.beginPath();
        g.arc(px - 26 + q * 13, py - 2 + (q % 2) * 6, 1.6 + ph * 3.4, 0, Math.PI * 2);
        g.fill();
      }
      // a rot-green breath over it
      if (!calm) {
        const ph = (this.t * 0.4) % 1;
        g.fillStyle = `rgba(125,255,79,${(0.12 * (1 - ph)).toFixed(3)})`;
        g.beginPath();
        g.ellipse(px + 6, py - 14 - ph * 26, 22 + ph * 10, 7, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (k > 0) {
      g.globalAlpha = k;
      const wg = g.createRadialGradient(px - 8, py - 4, 2, px, py, 36);
      wg.addColorStop(0, "#e8fdff");
      wg.addColorStop(0.45, "#6fd2dc");
      wg.addColorStop(1, "#22707e");
      g.fillStyle = wg;
      g.beginPath();
      g.ellipse(px, py, 34 * k + 6, 14 * k + 3, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#3a6a2a";
      g.lineWidth = 2;
      g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(px - 8, py - 4, 12, 2.5, -0.1, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      g.globalAlpha = 1;
    }
    // the ring of bushes: dead thorn, or green and in flower
    for (let q = 0; q < 9; q++) {
      const a = Math.PI * 0.9 + (q / 8) * Math.PI * 1.2 + (R() - 0.5) * 0.2;
      const bx = px + Math.cos(a) * (96 + R() * 10);
      const by = py + 8 + Math.sin(a) * (46 + R() * 6);
      const size = 0.8 + R() * 0.5;
      if (k < 1) {
        g.globalAlpha = 1 - k;
        g.strokeStyle = "#3a2e26";
        g.lineWidth = 1.6;
        g.beginPath();
        for (let b = 0; b < 6; b++) {
          const ang = -Math.PI / 2 + (b - 2.5) * 0.42;
          const len = (12 + (b % 3) * 4) * size;
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
          g.moveTo(bx + Math.cos(ang) * len * 0.6, by + Math.sin(ang) * len * 0.6);
          g.lineTo(bx + Math.cos(ang + 0.6) * len * 0.85, by + Math.sin(ang + 0.6) * len * 0.85);
        }
        g.stroke();
        g.globalAlpha = 1;
      }
      if (k > 0) {
        const s2 = size * (0.4 + 0.6 * k);
        g.globalAlpha = Math.min(1, k * 1.4);
        g.fillStyle = "rgba(0,0,0,0.22)";
        g.beginPath();
        g.ellipse(bx, by + 2, 15 * s2, 5 * s2, 0, 0, Math.PI * 2);
        g.fill();
        for (const [dx, dy, r, c] of [[-7, -8, 9, "#2e6a22"], [7, -9, 9, "#3a7a2a"], [0, -15, 10, "#4a9a34"], [-3, -19, 6, "#6ab84a"]] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(bx + dx * s2, by + dy * s2, r * s2, 0, Math.PI * 2);
          g.fill();
        }
        // blossoms and berries
        const bloom = q % 3 === 0 ? "#ffffff" : q % 3 === 1 ? "#ff8ab0" : "#d02a3a";
        for (let f = 0; f < 3; f++) {
          g.fillStyle = bloom;
          g.beginPath();
          g.arc(bx + (f - 1) * 6 * s2, by - (12 + (f % 2) * 7) * s2, 1.8, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
      }
    }
    if (k <= 0) return;
    // ferns and a fairy ring of mushrooms
    g.globalAlpha = k;
    g.strokeStyle = "#5aa040";
    g.lineWidth = 1.4;
    for (const [fx, fy, dir] of [[px - 52, py + 22, -1], [px + 50, py + 24, 1], [px - 10, py + 30, 1]] as const) {
      for (let f = 0; f < 4; f++) {
        const a = -Math.PI / 2 + dir * (0.3 + f * 0.35);
        g.beginPath();
        g.moveTo(fx, fy);
        g.quadraticCurveTo(fx + Math.cos(a) * 8, fy + Math.sin(a) * 12, fx + Math.cos(a) * 16, fy + Math.sin(a) * 14 + 4);
        g.stroke();
      }
    }
    for (let q = 0; q < 7; q++) {
      const a = (q / 7) * Math.PI * 2;
      const mx = px + Math.cos(a) * 58;
      const my = py + 6 + Math.sin(a) * 26;
      g.fillStyle = "#f2ead8";
      g.fillRect(mx - 0.8, my - 4, 1.6, 4);
      g.fillStyle = q % 2 ? "#d0303a" : "#e8c66a";
      g.beginPath();
      g.ellipse(mx, my - 4, 3, 1.8, 0, Math.PI, 0);
      g.fill();
    }
    // fireflies: the land's own light
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let q = 0; q < 10; q++) {
      const a = (calm ? q : this.t * (0.4 + (q % 3) * 0.15)) + q * 1.9;
      const fx = px + Math.cos(a) * (30 + (q % 4) * 16);
      const fy = py - 22 + Math.sin(a * 1.3) * (14 + (q % 3) * 6);
      const tw = calm ? 0.7 : 0.4 + 0.6 * Math.abs(Math.sin(this.t * 2 + q));
      this.glow(fx, fy, 6, "255,250,170", 0.9 * tw * k);
    }
    g.restore();
    g.globalAlpha = 1;
    // birds over it
    if (k >= 1) {
      const fr = this.runArt.raven;
      for (let q = 0; q < 2; q++) {
        const a = (calm ? 0 : this.t * 0.9) + q * Math.PI;
        const f = fr[wrap(Math.floor(this.t * 8) + q, fr.length)];
        if (f) this.putFlip(f, px + Math.cos(a) * 80, py - 74 + Math.sin(a) * 18, Math.sin(a) < 0);
      }
    }
  }

  /** where the road forks: a post with two arms */
  private drawSignpost(v: Village) {
    if (!v.fork || v.kind !== "village" || v.state !== "waiting") return;
    const other = this.villages.find((w) => w.id === v.pair);
    const g = this.ctx;
    const x = this.sx(v.fork.x);
    const y = this.sy(v.fork.y);
    if (y < -60 || y > VIEW_H + 60) return;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x, y + 2, 12, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#5a3a22";
    g.fillRect(x - 3, y - 44, 6, 46);
    const arm = (dir: number, label: string, c: string, yy: number) => {
      g.fillStyle = "#8a6a3a";
      g.strokeStyle = "#2a1a10";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, yy - 8);
      g.lineTo(x + dir * 52, yy - 8);
      g.lineTo(x + dir * 60, yy);
      g.lineTo(x + dir * 52, yy + 8);
      g.lineTo(x, yy + 8);
      g.closePath();
      g.fill();
      g.stroke();
      g.font = "bold 10px system-ui, sans-serif";
      g.textAlign = dir > 0 ? "left" : "right";
      g.fillStyle = c;
      g.fillText(label, x + dir * 6, yy + 3.5);
    };
    const vDir = Math.sign(v.ax - v.fork.x) || 1;
    arm(vDir, "2 souls", "#fff4d8", y - 36);
    if (other) arm(-vDir, other.memory >= 0 ? "glade ✦" : "glade", "#d8ffd0", y - 18);
  }

  /** what a place is, big and white, while it waits; then what came of it, for a moment */
  private drawVillageLabel(v: Village) {
    this.drawSignpost(v);
    const g = this.ctx;
    const x = Math.max(70, Math.min(this.W - 70, this.sx(v.ax)));
    const y = this.sy(v.ay) - (v.kind === "glade" ? 104 : 54);
    if (y < -40 || y > VIEW_H + 40) return;
    g.textAlign = "center";
    g.lineJoin = "round";
    const text = (t: string, yy: number, size: number, c: string, a = 1) => {
      g.globalAlpha = a;
      g.font = `bold ${size}px system-ui, sans-serif`;
      g.lineWidth = size > 16 ? 5 : 3.5;
      g.strokeStyle = "rgba(0,0,0,0.85)";
      g.strokeText(t, x, yy);
      g.fillStyle = c;
      g.fillText(t, x, yy);
      g.globalAlpha = 1;
    };
    const K = VILLAGE_KINDS[v.kind];
    if (v.state === "waiting") {
      if (v.kind === "glade") {
        text("The Glade", y, 22, "#d8ffd0");
        text(v.memory >= 0 ? `an animal friend · ✦ memory ${v.memory + 1}${v.clarify ? ", to clear" : ""}` : "an animal friend", y + 17, 12, "#b8ffe0");
      } else {
        text(`${v.size} ${v.size === 1 ? "soul" : "souls"}`, y, 24, "#ffffff");
        text(`${K.name} · ${v.name}`, y + 17, 12, "#f3e6b8");
      }
    } else if (v.t < 2.5) {
      const a = Math.max(0, 1 - v.t / 2.5);
      if (v.state === "saved") text(v.kind === "glade" ? "healed" : `+${v.size} ${v.size === 1 ? "soul" : "souls"}`, y - v.t * 14, 22, "#b8ffb0", a);
      else if (v.state === "lost") text(`${v.name} is lost`, y, 18, "#ff8a8a", a);
      else if (v.state === "spared") text("led into the woods", y, 15, "#d8e0d0", a);
    }
  }

  private drawSpringTree(t: { x: number; y: number; big: boolean; t: number }) {
    const k0 = (this.t - t.t) / 1.3;
    if (k0 <= 0) return;
    const k = this.o.settings.calm ? 1 : 1 - Math.pow(1 - Math.min(1, k0), 3);
    const s = this.life.trees[t.big ? 0 : 1];
    const x = this.sx(t.x);
    const y = this.sy(t.y);
    if (y < -160 || y > VIEW_H + 60 || x < -80 || x > this.W + 80) return;
    const g = this.ctx;
    g.save();
    g.translate(x, y + 4);
    g.scale(k, k);
    g.drawImage(s.c, -SPRING_TREE.ax, -SPRING_TREE.ay, s.w, s.h);
    g.restore();
  }

  private drawCheer(c: { x: number; y: number; v: number; at: number; reborn: boolean }) {
    const x = this.sx(c.x);
    const y = this.sy(c.y);
    const since = this.finaleT - c.at;
    const g = this.ctx;
    if (c.reborn && since < 0.6) {
      const r = 6 + since * 60;
      g.strokeStyle = `rgba(255,255,230,${(1 - since / 0.6).toFixed(2)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y - 16, r, r * 0.8, 0, 0, Math.PI * 2);
      g.stroke();
    }
    const f = 3 + wrap(Math.floor(this.finaleT * 4 + c.x * 0.1), 2);
    this.put(this.life.folk[c.v][f], x, y + 2, Math.min(1, since / 0.4));
  }

  /** the light of the end: a warm wave out from her, a pillar where she stood, hearts going to the reborn */
  private drawFinale() {
    const g = this.ctx;
    const T = this.finaleT;
    const x = this.sx(this.x);
    const y = this.PY;
    const W = this.W;
    // the man he was walks beside her; in spring, their daughter runs round them
    if (this.isRedeemed) {
      const a = Math.min(1, T / 1.5);
      g.save();
      g.globalAlpha = a;
      g.translate(x + 46, y + 8);
      g.scale(1.4, 1.4);
      this.put(this.life.folk[5][3 + (Math.floor(T * 3) % 2)], 0, 0, 1);
      g.restore();
      if (!this.noSpring)
        for (let k = 0; k < 1; k++) {
          const an = T * 1.3;
          g.save();
          g.globalAlpha = Math.min(1, Math.max(0, (T - 1.5 - k * 0.4) / 0.8));
          g.translate(x + 20 + Math.cos(an) * 70, y + 30 + Math.sin(an) * 26);
          g.scale(0.8, 0.8);
          this.put(this.life.folk[2][3 + ((Math.floor(T * 4) + k) % 2)], 0, 0, 1);
          g.restore();
        }
    }
    if (this.noSpring) {
      // only mist, closing in
      g.fillStyle = `rgba(196,200,204,${Math.min(0.55, T * 0.06).toFixed(3)})`;
      g.fillRect(0, 0, W, VIEW_H);
      return;
    }
    // the wells light up: a pillar of warm light out of each
    const wa = Math.min(1, Math.max(0, (T - 4.5) / 1.5));
    if (wa > 0)
      for (const o of this.wells) {
        const wx = this.sx(o.x);
        const wy = this.sy(o.y) - 8;
        if (wy < -120 || wy > VIEW_H + 40 || wx < -60 || wx > W + 60) continue;
        g.save();
        g.globalCompositeOperation = "lighter";
        const gr = g.createRadialGradient(wx, wy, 2, wx, wy, 46);
        gr.addColorStop(0, `rgba(255,250,210,${(0.9 * wa).toFixed(2)})`);
        gr.addColorStop(0.5, `rgba(180,255,230,${(0.35 * wa).toFixed(2)})`);
        gr.addColorStop(1, "rgba(180,255,230,0)");
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(wx, wy, 46, 22, 0, 0, Math.PI * 2);
        g.fill();
        const up = g.createLinearGradient(0, wy - 110, 0, wy);
        up.addColorStop(0, "rgba(255,246,210,0)");
        up.addColorStop(1, `rgba(255,246,210,${(0.45 * wa).toFixed(2)})`);
        g.fillStyle = up;
        g.fillRect(wx - 16, wy - 110, 32, 110);
        g.restore();
      }
    g.fillStyle = `rgba(255,240,190,${Math.min(0.22, T * 0.03).toFixed(3)})`;
    g.fillRect(0, 0, W, VIEW_H);
    if (!this.o.settings.calm) {
      const R = T * 240;
      if (R < 1400) {
        const gr = g.createRadialGradient(x, y, Math.max(0, R - 60), x, y, R);
        gr.addColorStop(0, "rgba(220,255,200,0)");
        gr.addColorStop(0.7, "rgba(220,255,200,0.35)");
        gr.addColorStop(1, "rgba(220,255,200,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, VIEW_H);
      }
    }
    if (T > 2.4) {
      // a soft beam where she stands: wide and faint at the top, bright at her feet
      const a = Math.min(1, (T - 2.4) / 1.5);
      const w = 34 + a * 16;
      g.save();
      g.globalCompositeOperation = "lighter";
      const across = g.createLinearGradient(x - w, 0, x + w, 0);
      across.addColorStop(0, "rgba(255,246,210,0)");
      across.addColorStop(0.5, `rgba(255,246,210,${(0.5 * a).toFixed(2)})`);
      across.addColorStop(1, "rgba(255,246,210,0)");
      g.fillStyle = across;
      g.beginPath();
      g.moveTo(x - w * 1.6, 0);
      g.lineTo(x + w * 1.6, 0);
      g.lineTo(x + w * 0.7, y + 6);
      g.lineTo(x - w * 0.7, y + 6);
      g.closePath();
      g.fill();
      const pool = g.createRadialGradient(x, y, 2, x, y, 70);
      pool.addColorStop(0, `rgba(255,250,225,${(0.6 * a).toFixed(2)})`);
      pool.addColorStop(1, "rgba(255,250,225,0)");
      g.fillStyle = pool;
      g.beginPath();
      g.ellipse(x, y, 70, 30, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // her hearts leave her and become people
    const heart = this.picksArt.heart;
    for (const c of this.cheer) {
      if (!c.reborn) continue;
      const k = (T - (c.at - 1.2)) / 1.2;
      if (k < 0 || k >= 1) continue;
      const hx = x + (this.sx(c.x) - x) * k;
      const hy = y - 50 + (this.sy(c.y) - 20 - (y - 50)) * k - Math.sin(k * Math.PI) * 60;
      this.put(heart, hx, hy + 20);
    }
  }

  /** the fall: a quick tumble, then the rider and her mount lying on the ground */
  private drawFallen(x: number, y: number) {
    const g = this.ctx;
    const tumble = this.o.settings.calm ? 1 : Math.min(1, this.dead / 0.22);
    if (tumble < 1) {
      const s = this.heroNow()[0];
      if (!s) return;
      g.save();
      g.translate(x, y + 6 + tumble * 8);
      g.rotate(this.deathDir * tumble * 1.35);
      g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
      g.restore();
      return;
    }
    if (!this.fallen) {
      const c = this.o.choice;
      this.fallen = fallenFrame(this.S, c.rider.id, c.mount.id, this.looks(), !this.o.settings.lessBlood);
    }
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(x - 6, y + 8, FALLEN.w * 0.36, 16, 0, 0, Math.PI * 2);
    g.fill();
    this.put(this.fallen, x, y + 8);
  }

  /** the pool spreading out under the body (grey dust with "less blood") */
  private drawPool() {
    const g = this.ctx;
    const less = this.o.settings.lessBlood;
    const k = this.o.settings.calm ? 1 : 1 - Math.pow(1 - Math.min(1, this.dead / 1.5), 3);
    const R = (less ? 54 : 80) * (0.2 + 0.8 * k);
    const cx = this.sx(this.x) + 2;
    const cy = this.PY + 14;
    const sd = this.deathSeed;
    const a1 = (sd % 7) * 0.9;
    const a2 = (sd % 11) * 0.6;
    const a3 = (sd % 13) * 0.5;
    const edge = (a: number) => R * (1 + 0.14 * Math.sin(3 * a + a1) + 0.09 * Math.sin(5 * a + a2) + 0.05 * Math.sin(9 * a + a3));
    const path = (grow: number) => {
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const r = edge(a) + grow;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r * 0.48;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    };
    if (less) {
      g.fillStyle = "rgba(70,72,62,0.7)";
      path(0);
      g.fill();
      return;
    }
    // a darker rim, the pool, a wet shine
    g.fillStyle = "#3a040a";
    path(2.5);
    g.fill();
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, R * 1.1);
    gr.addColorStop(0, "#9a1020");
    gr.addColorStop(0.7, "#7a0a16");
    gr.addColorStop(1, "#56060e");
    g.fillStyle = gr;
    path(0);
    g.fill();
    g.fillStyle = "rgba(255,150,150,0.22)";
    g.beginPath();
    g.ellipse(cx - R * 0.35, cy - R * 0.2, R * 0.3, R * 0.06, -0.08, 0, Math.PI * 2);
    g.fill();
    // drops thrown further out
    if (k > 0.4) {
      g.fillStyle = "#6a0812";
      for (let i = 0; i < 7; i++) {
        const a = ((sd >> i) % 360) * (Math.PI / 180) + i;
        const r = R * (1.12 + ((sd >> (i + 3)) % 30) / 100);
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.48, 2.6 + (i % 3), 1.4 + (i % 2), 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  private drawHero() {
    const g = this.ctx;
    const x = this.sx(this.x);
    const y = this.PY;
    const jumpP = this.air > 0 ? 1 - this.air / this.airDur : 0;
    const lift = Math.max(this.air > 0 ? Math.sin(jumpP * Math.PI) * 22 : 0, this.perch * 13);
    if (this.dead) {
      this.drawFallen(x, y);
      return;
    }
    g.fillStyle = "rgba(0,0,0,0.32)";
    g.beginPath();
    g.ellipse(x, y + 4, this.air > 0 ? 13 : 18, this.air > 0 ? 4 : 5.5, 0, 0, Math.PI * 2);
    g.fill();
    if (this.inv > 0 && this.elkT <= 0 && !this.warp && !(this.exit && this.exit.t < 1.6) && !this.o.settings.calm && !this.finaleT && Math.floor(this.inv * 12) % 2 === 0) return;
    const f = this.air > 0 ? 8 : this.duck > 0 ? 9 : wrap(Math.floor(this.t * 12 * (Math.max(30, this.speed) / 130)), 8);
    // at the end she goes into the light
    const fade = this.finaleT ? Math.max(0, 1 - (this.finaleT - 3) / 2.6) : 1;
    if (fade <= 0) return;
    // into the gate she sinks; out of the other one she comes growing
    const wp = this.warp ? (this.warp.t < 0.38 ? 1 - this.warp.t / 0.38 : Math.min(1, 0.35 + (this.warp.t - 0.38) * 1.5)) : 1;
    if (wp < 1) {
      g.save();
      g.translate(x, y + 4);
      g.scale(Math.max(0.05, wp), Math.max(0.05, wp));
      this.put(this.heroNow()[f], 0, 2);
      g.restore();
      return;
    }
    if (this.flow > 0.25 && this.moving) drawFlow(g, x, y + 24, this.flow, 0.95);
    this.drawBless(x, y - lift, false);
    // on ice the mount leans against its slide
    const lean = this.kickT > 0 ? Math.sign(this.kickV) * 0.26 : this.air <= 0 && this.onIce(this.x, this.y) ? Math.max(-0.2, Math.min(0.2, -this.vx / 900)) : 0;
    if (lean) {
      g.save();
      g.translate(x, y);
      g.rotate(lean);
      g.translate(-x, -y);
    }
    this.put(this.heroNow()[f], x, y + 6 - lift, (this.inv > 0 && this.o.settings.calm ? 0.6 : 1) * Math.min(1, fade));
    if (lean) g.restore();
    this.drawBless(x, y - lift, true);
    this.drawMantle(x, y - lift);
  }

  private drawMonster(q: Monster) {
    const g = this.ctx;
    const form = q.form ?? FORM_OF[q.type];
    const b = KING_BOX[form];
    const art = this.kingArt(form);
    let x = this.sx(q.x);
    let y = this.sy(q.y) - (this.dead ? q.hop ?? 0 : 0);
    if (y > VIEW_H + 20 || y < -b.h) return;
    if (q.state === "under" || q.state === "burst") return this.drawMound(q, x, y);
    const moving = q.state === "run" || q.state === "lunge" || q.state === "recover" || q.state === "windup";
    const f = moving ? wrap(Math.floor(q.phase * (q.state === "lunge" ? 14 : 9)), 4) : 0;
    let a = 1;
    if (q.state === "emerge") a = 1 - q.timer / 0.6;
    if (q.state === "dying") {
      a = Math.max(0, q.timer / 0.6);
      if (q.how === "pit") y += (1 - q.timer / 0.8) * 16;
    }
    if (q.state === "windup" && !this.o.settings.calm) x += Math.sin(this.t * 60) * 1.6;
    // a smoke of the dark it came from, clinging round its feet
    // a dim light stands behind him, so that he is seen against the dark
    this.glow(x, y - b.h * 0.5, b.w * 0.95, "255,206,140", (q.form === "shadow" ? 0.5 : 0.34) * a);
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x, y + 2, b.w * 0.3, 5, 0, 0, Math.PI * 2);
    g.fill();
    const fed = Math.min(5, q.fed ?? 0);
    if (fed > 0 && q.state !== "dying") {
      // fed on the living: a red glow that grows with every meal
      const pulse = this.o.settings.calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 6 + q.id);
      const cy = y - b.h * 0.45;
      this.glow(x, cy, b.w * (0.5 + fed * 0.06), "255,40,30", 0.16 + fed * 0.07 + pulse * 0.1);
    }
    const lean = q.state === "lunge" ? 6 : 0;
    if (q.state === "reach" || this.grab?.q === q) this.drawReach(q, x, y);
    if (q.state === "swell") {
      // it swells before it spits
      const k = 1 + (1 - q.timer / 0.7) * 0.22 + (this.o.settings.calm ? 0 : Math.sin(this.t * 40) * 0.02);
      g.save();
      g.translate(x, y + 2);
      g.scale(k, k);
      this.put(art[f], 0, 0, a);
      g.restore();
      this.glow(x, y - b.h * 0.5, b.w * 0.6, "190,220,70", 0.35);
    } else this.put(art[f], x, y + 2 + lean, a);
    if (q.hitT > 0) {
      g.globalCompositeOperation = "lighter";
      this.put(art[f], x, y + 2 + lean, Math.min(1, q.hitT * 2.5) * a);
      g.globalCompositeOperation = "source-over";
    }
    if (q.type === "colossus") {
      // under all of it, still on his head: the king's crown
      void a;
      if (q.given) {
        // every sign of return stays in it: seams of gold where the rot was, more with every sign, and a warm light
        const n = Math.min(RETURN_RUNES.need, q.given);
        this.glow(x, y - b.h * 0.5, b.w * (0.5 + n * 0.06), "255,214,120", Math.min(0.75, 0.15 + n * 0.12));
        const r = rng(q.id * 13 + 5);
        g.save();
        g.lineCap = "round";
        g.strokeStyle = `rgba(255,222,120,${(0.75 + 0.25 * Math.sin(this.t * 3)).toFixed(2)})`;
        g.lineWidth = 2.2;
        for (let s = 0; s < n * 3; s++) {
          let cx = x + (r() - 0.5) * b.w * 0.55;
          let cy = y - b.h * (0.2 + r() * 0.6);
          g.beginPath();
          g.moveTo(cx, cy);
          for (let z = 0; z < 4; z++) {
            cx += (r() - 0.5) * 14;
            cy += (r() - 0.35) * 12;
            g.lineTo(cx, cy);
          }
          g.stroke();
        }
        g.restore();
        // and how many signs it has taken, over its crown
        g.save();
        g.font = "700 13px Georgia, serif";
        g.textAlign = "center";
        g.fillStyle = "rgba(20,12,4,0.7)";
        g.fillText(`✦ ${n} / ${RETURN_RUNES.need}`, x + 1, y - b.h - 13);
        g.fillStyle = "#ffe08a";
        g.fillText(`✦ ${n} / ${RETURN_RUNES.need}`, x, y - b.h - 14);
        g.restore();
      }
    }
    // a heart given: it goes out in a warm light, not in blood
    if (q.state === "dying" && q.how === "heart") this.glow(x, y - b.h * 0.45, b.w * 0.9, "255,230,220", a * 0.85);
    const T = MONSTERS[q.type];
    if (T.hp > 1 && q.state !== "dying") {
      if (q.type === "colossus" && q.hp < T.hp) {
        // the bark splits open, and the rot inside glows through
        g.strokeStyle = `rgba(184,255,90,${(0.5 + 0.4 * Math.sin(this.t * 7)).toFixed(2)})`;
        g.lineWidth = 1.6;
        const r = rng(q.id * 7 + 3);
        for (let k = 0; k < (T.hp - q.hp) * 2; k++) {
          let cx = x + (r() - 0.5) * 50;
          let cy = y - 30 - r() * 60;
          g.beginPath();
          g.moveTo(cx, cy);
          for (let z = 0; z < 4; z++) {
            cx += (r() - 0.5) * 12;
            cy += (r() - 0.3) * 10;
            g.lineTo(cx, cy);
          }
          g.stroke();
        }
      }
      // the Colossus has its own bar along the top of the screen
      if (q.type !== "colossus") for (let k = 0; k < T.hp; k++) {
        g.fillStyle = k < q.hp ? "#e0303a" : "rgba(40,20,20,0.6)";
        g.beginPath();
        g.arc(x + (k - (T.hp - 1) / 2) * 7, y - b.h - 4, 2.4, 0, Math.PI * 2);
        g.fill();
      }
    }
    if (q.stolen && q.state === "flee") {
      const gy = y - b.h * 0.55;
      this.glow(x + 18, gy, 16, "184,255,224", 0.9);
    }
    if (q.state === "windup") {
      // the warning before it leaps
      g.font = "bold 22px system-ui, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "#000";
      g.strokeText("!", x, y - b.h + 4);
      g.fillStyle = "#ff4040";
      g.fillText("!", x, y - b.h + 4);
    }
    if (q.vines !== undefined && this.t - q.vines < 1.8) {
      // lianas burst out of the trap and wrap it, glowing
      const k = Math.min(1, (this.t - q.vines) / 0.35);
      const fade = Math.max(0, 1 - Math.max(0, this.t - q.vines - 1.2) / 0.6);
      g.save();
      g.globalAlpha = fade;
      this.glow(x, y - b.h * 0.4, b.w * 0.8, "120,255,110", 0.35);
      for (let i = 0; i < 5; i++) {
        const side = i % 2 ? 1 : -1;
        g.strokeStyle = i % 2 ? "#3a8a2a" : "#6ad84a";
        g.lineWidth = 2.6 - i * 0.25;
        g.beginPath();
        g.moveTo(x + side * (4 + i * 3), y + 3);
        const top = y + 3 - b.h * 0.95 * k;
        for (let s2 = 1; s2 <= 8; s2++) {
          const f = s2 / 8;
          const yy = y + 3 + (top - y - 3) * f;
          g.lineTo(x + Math.sin(f * 7 + i * 1.3) * b.w * 0.32 * side, yy);
        }
        g.stroke();
        g.fillStyle = "#9aff7a";
        for (let s2 = 2; s2 <= 7; s2 += 2) {
          const f = (s2 / 8) * k;
          g.beginPath();
          g.ellipse(x + Math.sin(f * 7 + i * 1.3) * b.w * 0.32 * side + 3, y + 3 - b.h * 0.95 * f, 3, 1.5, 0.6 * side, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.restore();
    }
    if (q.state === "rooted") {
      g.strokeStyle = "#5a3a22";
      g.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(x + i * 7, y + 3);
        g.quadraticCurveTo(x + i * 9, y - 10, x + i * 5, y - 20 - (i % 2 ? 4 : 0));
        g.stroke();
      }
    }
    if (q.state === "stunned") {
      g.fillStyle = "#fff4a0";
      for (const o of [0, 2.1, 4.2]) {
        const an = q.phase * 6 + o;
        g.beginPath();
        g.arc(x + Math.cos(an) * 12, y - b.h + 8 + Math.sin(an) * 3, 2, 0, Math.PI * 2);
        g.fill();
      }
    }
    if (q.blind > 0) {
      g.fillStyle = "rgba(20,20,30,0.85)";
      g.fillRect(x - 14, y - b.h * 0.62, 28, 6);
    }
  }

  /** the Burrower under the ground: a swelling that creeps towards your line, then splits */
  private drawMound(q: Monster, x: number, y: number) {
    const g = this.ctx;
    const burst = q.state === "burst" ? 1 - q.timer / 0.4 : 0;
    const shake = this.o.settings.calm ? 0 : Math.sin(this.t * 50) * (1 + burst * 3);
    const r = 20 + Math.sin(q.phase * 6) * 2 + burst * 8;
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.ellipse(x, y + 3, r + 4, r * 0.4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4e3e2c";
    g.strokeStyle = "#1c1410";
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(x + shake, y - 4, r, r * 0.55, 0, Math.PI, 0);
    g.lineTo(x + r + shake, y);
    g.lineTo(x - r + shake, y);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = "#2a1e14";
    g.lineWidth = 1.2;
    g.beginPath();
    for (const k of [-1, 0, 1]) {
      g.moveTo(x + k * 6 + shake, y - r * 0.5);
      g.lineTo(x + k * 9 + shake, y - r * 0.2);
      g.lineTo(x + k * 13 + shake, y - 2);
    }
    g.stroke();
    // a trail of turned earth behind it
    g.fillStyle = "rgba(70,56,40,0.6)";
    for (let k = 1; k < 5; k++) {
      g.beginPath();
      g.ellipse(x + Math.sin(q.phase * 2 + k) * 3, y + k * 10, 6 - k, 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (burst > 0) {
      this.put(this.mons[q.type][wrap(Math.floor(this.t * 12), 4)], x, y + 2 + (1 - burst) * 50, burst);
    }
  }

  /** the Hands' arm: drawn back while it aims, then out to wherever you are */
  private drawReach(q: Monster, x: number, y: number) {
    const g = this.ctx;
    const holding = this.grab?.q === q;
    const tx = holding ? this.sx(this.x) : this.sx(q.reachX ?? this.x);
    const ty = holding ? this.PY - 10 : this.PY;
    if (!holding) {
      // where it will land: a ring on the ground ahead of you
      const k = 1 - q.timer / 0.6;
      g.strokeStyle = `rgba(224,48,58,${(0.35 + k * 0.5).toFixed(2)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(tx, ty + 6, 34, 11, 0, 0, Math.PI * 2);
      g.stroke();
      return;
    }
    const mx = (x + tx) / 2 + Math.sin(this.t * 9) * 8;
    const my = (y - 30 + ty) / 2;
    for (const [w, c] of [[8, "#1c1410"], [5.5, "#bdb2a6"]] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y - 30);
      g.quadraticCurveTo(mx, my, tx, ty);
      g.stroke();
    }
    g.fillStyle = "#bdb2a6";
    g.strokeStyle = "#1c1410";
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(tx, ty, 7, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  /** the Spitter's rot: an arc through the air, a ring where it will land, and a burning pool after */
  private drawRot() {
    const g = this.ctx;
    for (const p of this.puddles) {
      const x = this.sx(p.x);
      const y = this.sy(p.y);
      if (y < -30 || y > VIEW_H + 30) continue;
      const a = Math.min(1, p.t / 0.8);
      g.fillStyle = `rgba(60,70,14,${(0.75 * a).toFixed(2)})`;
      g.beginPath();
      g.ellipse(x, y, 26, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = `rgba(168,184,58,${(0.55 * a).toFixed(2)})`;
      for (let k = 0; k < 5; k++) {
        const an = k * 1.3 + p.t * 2;
        g.beginPath();
        g.arc(x + Math.cos(an) * 14, y + Math.sin(an) * 4, 2 + (k % 2), 0, Math.PI * 2);
        g.fill();
      }
      this.glow(x, y, 30, "190,220,70", 0.18 * a);
    }
    for (const p of this.spits) {
      const k = p.t / p.dur;
      const tx = this.sx(p.tx);
      const ty = this.sy(p.ty);
      g.strokeStyle = `rgba(190,220,70,${(0.4 + k * 0.5).toFixed(2)})`;
      g.lineWidth = 2;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.ellipse(tx, ty, 26 * (1.4 - k * 0.4), 10 * (1.4 - k * 0.4), 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      const wx = p.x + (p.tx - p.x) * k;
      const wy = p.y + (p.ty - p.y) * k;
      const x = this.sx(wx);
      const y = this.sy(wy) - Math.sin(k * Math.PI) * 70;
      g.fillStyle = "#a8b83a";
      g.strokeStyle = "#2a3008";
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  private drawFord(f: Ford) {
    const g = this.ctx;
    const top = this.sy(f.y0);
    const bot = this.sy(f.y1);
    if (bot < -20 || top > VIEW_H + 20) return;
    const land = Math.min(2, f.land);
    const deep = ["#12191a", "#16262a", "#1a3236"][land];
    const shallow = ["rgba(80,96,70,0.5)", "rgba(90,120,110,0.45)", "rgba(110,150,150,0.45)"][land];
    const calm = this.o.settings.calm;
    // a river across the whole land, running from left to right, with muddy banks
    g.fillStyle = "#3a3024";
    g.fillRect(0, top - 10, this.W, 10);
    g.fillRect(0, bot, this.W, 10);
    g.fillStyle = deep;
    g.fillRect(0, top, this.W, bot - top);
    // the shallows where the stones are, a paler band through the middle of the road
    const sx0 = this.sx(f.cx) - (FORD.stones / 2) * FORD.spread - 20;
    const sw = FORD.stones * FORD.spread + 40;
    const sh = g.createLinearGradient(sx0 - 30, 0, sx0 + sw + 30, 0);
    sh.addColorStop(0, "rgba(0,0,0,0)");
    sh.addColorStop(0.2, shallow);
    sh.addColorStop(0.8, shallow);
    sh.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = sh;
    g.fillRect(sx0 - 30, top + 4, sw + 60, bot - top - 8);
    // the current: streaks drifting sideways
    g.strokeStyle = land === 0 ? "rgba(140,170,110,0.28)" : "rgba(190,225,230,0.3)";
    g.lineWidth = 1.2;
    g.beginPath();
    const flow = calm ? this.t * 12 : this.t * 46;
    for (let k = 0; k < 26; k++) {
      const wy = top + 8 + ((k * 23.7) % Math.max(1, bot - top - 16));
      const wx = (((k * 173 + flow - this.camX) % (this.W + 60)) + this.W + 60) % (this.W + 60) - 30;
      g.moveTo(wx, wy);
      g.quadraticCurveTo(wx + 10, wy - 2, wx + 22, wy);
    }
    g.stroke();
    // the guide: a will-o'-the-wisp hops from stone to stone over the right way, once, then is gone
    const each = FORD.lightEach;
    const since = f.lit >= 0 ? this.t - f.lit : -1;
    const ri = since >= 0 ? Math.floor(since / each) : -1;
    f.rows.forEach((row, r) => {
      const ry = this.sy(row.y);
      if (f.bridged) {
        g.strokeStyle = "#6a4a2a";
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(this.sx(row.xs[0]) - 26, ry);
        g.lineTo(this.sx(row.xs[row.xs.length - 1]) + 26, ry);
        g.stroke();
        g.strokeStyle = "#8ae05a";
        g.lineWidth = 1;
        g.stroke();
      }
      row.xs.forEach((sx0, k) => {
        const x = this.sx(sx0);
        const touched = r === ri && k === row.ok;
        // a ring of water round each stone, as it breaks the current
        g.strokeStyle = "rgba(220,240,240,0.35)";
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(x - 3, ry + 1, 17, 6.5, 0, Math.PI * 0.6, Math.PI * 1.45);
        g.stroke();
        // flat stones, their tops just above the water, wet and dark
        g.fillStyle = ["#4a4840", "#55564c", "#5e6258"][land];
        g.strokeStyle = "#141210";
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(x, ry, 13, 5, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = "rgba(255,255,255,0.1)";
        g.beginPath();
        g.ellipse(x - 3, ry - 1.5, 5, 1.6, 0, 0, Math.PI * 2);
        g.fill();
        if (touched) this.glow(x, ry, 22, "255,236,170", 0.7 * (1 - (since % each) / each));
      });
    });
    if (ri >= 0 && ri < f.rows.length && !f.bridged) {
      const k = (since % each) / each;
      const cur = f.rows[ri];
      const prev = ri > 0 ? f.rows[ri - 1] : null;
      const x0 = prev ? prev.xs[prev.ok] : cur.xs[cur.ok];
      const y0 = prev ? prev.y : cur.y + 50;
      const x1 = cur.xs[cur.ok];
      const t = Math.min(1, k * 1.6);
      const wx = this.sx(x0 + (x1 - x0) * t);
      const wy = this.sy(y0 + (cur.y - y0) * t) - 16 - Math.sin(t * Math.PI) * 18;
      const fade = ri === f.rows.length - 1 ? 1 - Math.max(0, k - 0.7) / 0.3 : 1;
      this.glow(wx, wy, 20, "200,255,230", 0.8 * fade);
      g.fillStyle = `rgba(255,255,255,${fade.toFixed(2)})`;
      g.beginPath();
      g.arc(wx, wy, 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  private drawLight(l: LampLight) {
    const gy = this.sy(l.y);
    if (gy < -40 || gy > VIEW_H + 40) return;
    this.drawBloom({ x: l.x, y: l.y, c: LAMP_BLOOM[l.colour], got: 0, ph: l.ph } as Bloom);
  }

  /** the ribbon's path on the ground, glowing ahead of her; and how she is doing on it */
  private drawRibbonPath(r: { cx: number; y0: number; on: number; y: number }) {
    const g = this.ctx;
    const on = r.on;
    // a soft green lane
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    const pts: [number, number][] = [];
    // the first third shows the whole way; the second only some of it; the last barely a step ahead
    const seg = this.chapter ? Math.min(2, this.chapter.seg) : 0;
    // the last ride, with the Colossus behind her: the way is shown far ahead all along
    // the last stretch shows only a little of the way round the ribbon itself, ahead: read the rest from it
    const third = seg === 2 && !this.lastRide;
    const ahead = this.lastRide ? VIEW_H - this.PY : [VIEW_H - this.PY, (VIEW_H - this.PY) * 0.45, 0][seg];
    const from = third ? r.y - 70 : this.y - 40;
    const to = third ? r.y + 50 : this.y + ahead;
    for (let y = from; y <= to; y += 10) pts.push([this.sx(this.ribbonX(r, y)), this.sy(y)]);
    const path = () => {
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    };
    g.strokeStyle = `rgba(120,255,140,${(0.1 + 0.12 * on).toFixed(3)})`;
    g.lineWidth = MISSION.chapter.width * 2;
    path();
    g.stroke();
    // a line of small lights running along it, towards the ribbon
    g.setLineDash([2, 12]);
    g.lineDashOffset = -this.t * 60;
    g.strokeStyle = `rgba(230,255,220,${(0.55 + 0.4 * on).toFixed(3)})`;
    g.lineWidth = 3;
    path();
    g.stroke();
    g.setLineDash([]);
    g.restore();
    // round her: a green halo while she is on it, a pale flicker when she is not
    const x = this.sx(this.x);
    if (on > 0.05) {
      this.glow(x, this.PY - 8, 46, "140,255,150", 0.55 * on);
      g.strokeStyle = `rgba(190,255,190,${(0.8 * on).toFixed(3)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, this.PY + 4, 24 + Math.sin(this.t * 6) * 2, 8, 0, 0, Math.PI * 2);
      g.stroke();
    }
    if (on < 0.6 && !third) {
      // which way the path is: a small arrow at her feet
      const dx = this.ribbonX(r, this.y + 40) - this.x;
      if (Math.abs(dx) > MISSION.chapter.width) {
        const dir = Math.sign(dx);
        const a = (1 - on) * (0.6 + 0.4 * Math.sin(this.t * 8));
        g.fillStyle = `rgba(230,255,220,${a.toFixed(3)})`;
        g.beginPath();
        g.moveTo(x + dir * 40, this.PY + 2);
        g.lineTo(x + dir * 28, this.PY - 6);
        g.lineTo(x + dir * 28, this.PY + 10);
        g.closePath();
        g.fill();
      }
    }
  }

  /** the hall's dance: where each tree will step on the next beat, and the beat itself as a ring on the ground */
  private drawDance(ch: Chapter) {
    const g = this.ctx;
    const C = MISSION.chapter;
    const toNext = C.beat - (ch.beatT ?? 0);
    for (const p of this.pulses) {
      const k = (this.t - p.t) / 0.6;
      if (k > 1) continue;
      g.strokeStyle = `rgba(255,220,150,${(0.5 * (1 - k)).toFixed(3)})`;
      g.lineWidth = 3 * (1 - k) + 1;
      g.beginPath();
      g.ellipse(this.sx(this.x), this.PY + 4, 30 + k * 140, 10 + k * 48, 0, 0, Math.PI * 2);
      g.stroke();
    }
    this.pulses = this.pulses.filter((p) => this.t - p.t < 0.7);
    // just before the beat: a faint shadow where each tree is about to stand
    if (toNext < 0.45) {
      const a = (1 - toNext / 0.45) * 0.95;
      g.save();
      g.setLineDash([3, 3]);
      g.strokeStyle = `rgba(255,230,170,${a.toFixed(3)})`;
      g.fillStyle = `rgba(255,230,170,${(a * 0.25).toFixed(3)})`;
      g.lineWidth = 1.4;
      for (const c of this.near(this.x, this.y + 200, 3, 3))
        for (const o of c.obs) {
          const ob = o as Dancer;
          if (o.kind !== "tree" || o.dead || o.still || ob.bx === undefined) continue;
          const y = this.sy(o.y);
          if (y < -20 || y > VIEW_H + 20) continue;
          const nx = this.danceTo(ob, ch.beat! + 1);
          // a pale ghost of the tree where it is about to stand
          this.put(this.treeOf(this.artAtY(o.y), o), this.sx(nx), y + o.h / 2 + 2, a * 0.8);
          g.beginPath();
          g.ellipse(this.sx(nx), y + 3, 11, 4, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      g.restore();
    }
  }

  /** Áine's green ribbon, flying ahead and weaving */
  private drawRibbon(r: { x: number; y: number; tail: { x: number; y: number }[]; ph: number }) {
    const g = this.ctx;
    if (r.tail.length < 2) return;
    // the tail trails back towards her: the head where it is, the rest where the head was a moment ago
    const hy = this.sy(r.y) - 26;
    const pts = r.tail.map((p, k) => ({ x: this.sx(p.x) + Math.sin(r.ph * 6 + k * 0.6) * (2 + k * 0.4), y: hy - k * 3.6 }));
    this.glow(pts[0].x, pts[0].y, 34, "120,255,150", 0.5);
    for (const [w, c] of [[9, "rgba(20,80,40,0.55)"], [6, "#2bbf6a"], [2, "#b8ffd0"]] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length - 1; k++) g.quadraticCurveTo(pts[k].x, pts[k].y, (pts[k].x + pts[k + 1].x) / 2, (pts[k].y + pts[k + 1].y) / 2);
      g.stroke();
    }
    // a line of light from her to it while she keeps up
    const near = Math.abs(r.x - this.x) < 55;
    if (near) this.glow(this.sx(this.x), this.PY - 10, 30, "150,255,170", 0.35);
  }

  /** a will-o'-the-wisp: a small flickering flame of light, with a trail */
  private drawKid(k: { x: number; y: number; ph: number }) {
    const g = this.ctx;
    const x = this.sx(k.x) + Math.sin(k.ph * 2.3) * 3;
    const y = this.sy(k.y) - 10 + Math.sin(k.ph * 3.1) * 3;
    const fl = 0.8 + 0.2 * Math.sin(k.ph * 17) * Math.sin(k.ph * 7);
    this.glow(x, y, 26 * fl, "170,230,255", 0.7);
    this.glow(x, y, 12, "255,250,220", 0.9);
    // the trail: little sparks drifting behind
    for (let i = 1; i <= 5; i++) {
      g.fillStyle = `rgba(200,240,255,${(0.5 - i * 0.08).toFixed(3)})`;
      g.beginPath();
      g.arc(x + Math.sin(k.ph * 4 - i) * 3, y - i * 4, 2.4 - i * 0.35, 0, Math.PI * 2);
      g.fill();
    }
    // the flame
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(x, y - 8 * fl);
    g.quadraticCurveTo(x + 4, y - 1, x, y + 3);
    g.quadraticCurveTo(x - 4, y - 1, x, y - 8 * fl);
    g.fill();
  }


  /** her daughter on the way to the sea: a small warm light behind her, a green ribbon streaming from it */
  private drawAine(k: { x: number; y: number; ph: number }) {
    const g = this.ctx;
    const x = this.sx(k.x) + Math.sin(k.ph * 2.3) * 3;
    const y = this.sy(k.y) - 12 + Math.sin(k.ph * 3.1) * 3;
    const fl = 0.85 + 0.15 * Math.sin(k.ph * 13);
    this.glow(x, y, 30 * fl, "190,255,200", 0.6);
    this.glow(x, y, 13, "255,252,230", 0.95);
    // the ribbon: green silk, streaming back towards the hunt
    g.save();
    g.lineCap = "round";
    for (const [w, c] of [[5, "rgba(20,80,30,0.7)"], [3, "#3ec85a"]] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y + 2);
      for (let i = 1; i <= 8; i++) g.lineTo(x + Math.sin(k.ph * 6 - i * 0.8) * (2 + i * 1.3), y + 2 - i * 4.2);
      g.stroke();
    }
    g.restore();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x, y, 4 * fl, 0, Math.PI * 2);
    g.fill();
  }

  /** someone by the road: grey, the rot climbing them; saved, in colour, waving; passed by, turning */
  private drawShade(sh: Shade) {
    const g = this.ctx;
    const x = this.sx(sh.x);
    const y = this.sy(sh.y);
    if (y < -60 || y > VIEW_H + 60) return;
    const fr = this.life.folk[sh.v];
    // their house stands behind them as a real house in the land (an obstacle)
    if (sh.state === "saved") {
      const a = Math.max(0, 1 - Math.max(0, sh.t - 2) / 1);
      this.glow(x, y - 16, 34, "255,244,200", 0.6 * a);
      g.globalAlpha = a;
      this.putFlip(fr[1 + wrap(Math.floor(sh.t * 6), 2)], x + sh.t * 14, y + 2 - Math.abs(Math.sin(sh.t * 8)) * 2, false);
      g.globalAlpha = 1;
      return;
    }
    // the ring: give a heart here
    if (sh.state === "wait") {
      const p = 1 + Math.sin(this.t * 3 + sh.id) * 0.06;
      this.glow(x, y, 36, "255,236,200", 0.3);
      g.strokeStyle = "rgba(255,240,210,0.75)";
      g.lineWidth = 1.6;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.ellipse(x, y + 2, 26 * p, 10 * p, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "rgba(255,120,140,0.9)";
      g.font = "bold 12px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText("♥", x, y - 44 + Math.sin(this.t * 3) * 2);
    }
    const grey = this.greyFolk[sh.v];
    const sp = grey ?? fr[0];
    this.put(sp, x, y + 2);
    // the rot climbs from the feet
    const h = sp.h * sh.rot;
    const top = y + 2 - h;
    g.fillStyle = sh.rot > 0.9 ? "rgba(14,10,16,0.95)" : "rgba(26,40,20,0.75)";
    for (let k = 0; k < 6; k++) {
      const tx = x - 9 + k * 3.6;
      const th = h * (0.6 + 0.4 * Math.sin(k * 2.1 + sh.id));
      g.beginPath();
      g.moveTo(tx - 2.4, y + 2);
      g.quadraticCurveTo(tx + Math.sin(this.t * 2 + k) * 3, y + 2 - th * 0.6, tx, y + 2 - th);
      g.quadraticCurveTo(tx + 2, y + 2 - th * 0.5, tx + 2.4, y + 2);
      g.fill();
    }
    if (sh.state === "turning" && sh.rot > 0.75) {
      g.fillStyle = "#ff3030";
      g.fillRect(x - 3.5, top + 6, 2, 2);
      g.fillRect(x + 1.5, top + 6, 2, 2);
    }
  }

  /** the place where it happened: grey while it is remembered, in bloom once it is */
  private drawPlace(p: { x: number; y: number; kind: ChapterPlace; bloom?: number; i?: number; face?: Face }) {
    const g = this.ctx;
    const x = this.sx(p.x);
    const y = this.sy(p.y);
    // the scene lies below where she stops: x ±360, y −100 … +420 scene units; it is drawn as large as fits the view
    const K = Math.max(0.8, Math.min(1.25, (VIEW_H - this.PY - 14) / 420, (this.W / 2 + 30) / 360));
    if (y < -420 * K || y > VIEW_H + 100 * K || x < -400 * K || x > this.W + 400 * K) return;
    const i = p.i ?? 0;
    const k = p.bloom === undefined ? 0 : Math.min(1, (this.t - p.bloom) / 1.2);
    if (!this.sceneArt) {
      const life = this.life;
      this.sceneArt = { land: this.lands[3], spring: life.trees, folk: life.folk, beasts: life.animals, cott: life.cottage, well: life.well, flowers: BIOMES[3].flowers, mons: this.mons as Record<string, Spr[]>, ruin: this.ruinArt };
    }
    const wide = p.face === "land";
    const key = (wide ? 100 + i : i) + Math.round(K * 100) * 1000;
    let baked = this.sceneBaked.get(key);
    if (!baked) {
      baked = bakeScene(this.S, i, this.sceneArt, K, wide);
      this.sceneBaked.set(key, baked);
    }
    // a beacon: always lit, brighter once it blooms
    this.glow(x, y + 190 * K, 330, "255,236,170", 0.22 + 0.3 * k + Math.sin(this.t * 2) * 0.04);
    g.drawImage(baked.c, x - baked.ax * K, y - baked.ay * K, baked.w * K, baked.h * K);
    g.save();
    g.translate(x, y);
    g.scale(K, K);
    liveScene(g, i, this.sceneArt, this.o.settings.calm ? 0.5 : this.t, wide, i === 11 && this.mode === "mission" ? this.endingNow() : undefined);
    g.restore();
  }


  /** "Well done" over the scene, in the book's hand */
  private drawFinish() {
    const g = this.ctx;
    const f = this.finishAt!;
    const k = Math.min(1, (this.t - f.t) / 0.5);
    const W = this.W;
    const y = VIEW_H * 0.36;
    const word = f.thirds > 0 ? "You finished" : "You lost the memory";
    const sub = f.thirds >= 3 ? "it all comes back to you" : f.thirds === 2 ? "the land and the memory have almost come back" : f.thirds === 1 ? "only a glimpse of it comes back" : "it slips away into the mist: ride it again";
    g.save();
    g.globalAlpha = k;
    g.fillStyle = "rgba(8,10,8,0.45)";
    g.fillRect(0, y - 54, W, 92);
    g.textAlign = "center";
    g.font = `${Math.round(40 + 8 * k)}px "LS Uncial", Georgia, serif`;
    g.lineWidth = 6;
    g.strokeStyle = "rgba(20,14,6,0.9)";
    g.strokeText(word, W / 2, y);
    g.fillStyle = f.thirds > 0 ? "#ffe59a" : "#ff8a8a";
    g.fillText(word, W / 2, y);
    g.font = "italic 16px Georgia, serif";
    g.fillStyle = "#f2ecd8";
    g.fillText(sub, W / 2, y + 26);
    g.restore();
  }

  /** the creeping fog: soft banks rolling in along the edges and the bottom, thin over the middle */
  private drawFog() {
    const f = this.fog!;
    const k = Math.min(1, f.t / 5, (f.len - f.t) / 5);
    if (k <= 0) return;
    const l = this.landAtY(this.y);
    this.drawFogK(k, l === 0 ? "120,180,96" : l === 3 ? "110,190,255" : "190,196,200");
  }
  private drawFogK(k: number, rgb: string) {
    const g = this.ctx;
    const W = this.W;
    const H = VIEW_H;
    const l = this.landAtY(this.y);
    g.fillStyle = `rgba(${rgb},${(0.18 * k).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
    const t = this.t;
    const banks = 9;
    for (let i = 0; i < banks; i++) {
      const ph = i * 1.7;
      const side = i % 3;
      const r = 90 + (i % 4) * 30;
      // left edge, right edge, the bottom; they creep in and out
      const reach = (0.6 + 0.4 * Math.sin(t * 0.35 + ph)) * k;
      let x = 0;
      let y = 0;
      if (side === 0) {
        x = -r * 0.5 + reach * r * 0.6;
        y = ((i * 97 + t * 14) % (H + 200)) - 100;
      } else if (side === 1) {
        x = W + r * 0.5 - reach * r * 0.6;
        y = ((i * 131 + t * 11) % (H + 200)) - 100;
      } else {
        x = ((i * 173 + t * 18) % (W + 200)) - 100;
        y = H + r * 0.3 - reach * r * 0.7;
      }
      this.glow(x, y, r * 1.2, rgb, (l === 3 ? 0.8 : 0.68) * k);
    }
    // in Bloom it is magic: it glitters
    if (l === 3 && !this.o.settings.calm) {
      g.fillStyle = `rgba(220,240,255,${(0.8 * k).toFixed(3)})`;
      for (let i = 0; i < 24; i++) {
        const x = (i * 53 + Math.sin(t + i) * 20) % W;
        const y = (i * 71 + t * 9) % H;
        if (Math.sin(t * 3 + i * 2) > 0.4) g.fillRect(x, y, 1.6, 1.6);
      }
    }
  }

  /** the ring of light a memory's second piece waits in: ride through it */
  private drawRing(r: { x: number; y: number; ph: number }) {
    const g = this.ctx;
    const x = this.sx(r.x);
    const y = this.sy(r.y);
    if (y < -40 || y > VIEW_H + 40) return;
    const p = 1 + Math.sin(r.ph * 4) * 0.08;
    this.glow(x, y, 60 * p, "255,236,170", 0.55);
    g.lineWidth = 3;
    g.strokeStyle = "rgba(255,244,200,0.95)";
    g.beginPath();
    g.ellipse(x, y, 30 * p, 13 * p, 0, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.4;
    g.strokeStyle = "rgba(255,210,120,0.9)";
    g.setLineDash([3, 4]);
    g.lineDashOffset = -r.ph * 20;
    g.beginPath();
    g.ellipse(x, y, 22 * p, 9 * p, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    for (let k = 0; k < 6; k++) {
      const a = r.ph * 1.5 + (k * Math.PI) / 3;
      g.fillStyle = "rgba(255,250,220,0.9)";
      g.fillRect(x + Math.cos(a) * 30 * p - 1, y - 8 - Math.abs(Math.sin(r.ph * 2 + k)) * 18 + Math.sin(a) * 4, 2, 2);
    }
  }

  /** where the Colossus will come down: a dark ring on the road that tightens as it gathers */
  private drawLeapMark() {
    const L = this.leap;
    if (!L) return;
    const g = this.ctx;
    const x = this.sx(L.x);
    const y = this.sy(this.y) + 2;
    const k = L.gather > 0 ? 1 - L.gather / 1.1 : 1;
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 14);
    g.save();
    g.fillStyle = `rgba(40,10,10,${0.18 + 0.22 * k})`;
    g.beginPath();
    g.ellipse(x, y, 34, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `rgba(255,${120 - 60 * k},80,${0.55 + 0.35 * pulse})`;
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(x, y, 34 + 26 * (1 - k), 12 + 9 * (1 - k), 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  private drawWisp(w: Wisp) {

    const g = this.ctx;
    const x = this.sx(w.x);
    const y = this.sy(w.y) - 30 + Math.sin(w.ph * 2.2) * 4;
    if (w.hit !== undefined) return;
    const mem = this.mode === "mission";
    const c = mem ? "255,240,190" : "184,255,224";
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.beginPath();
    g.ellipse(x, this.sy(w.y) + 2, 7, 2.5, 0, 0, Math.PI * 2);
    g.fill();
    const r = 16 + Math.sin(w.ph * 5) * 2;
    const gl = g.createRadialGradient(x, y, 0, x, y, r);
    gl.addColorStop(0, `rgba(${c},0.95)`);
    gl.addColorStop(0.35, `rgba(${c},0.45)`);
    gl.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gl;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x, y, 3.2, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 4; k++) {
      const a = w.ph * 3 + k * 1.6;
      g.fillStyle = `rgba(${c},0.8)`;
      g.fillRect(x + Math.cos(a) * 9 - 0.8, y + Math.sin(a) * 6 + 6 + k * 2, 1.6, 1.6);
    }
  }

  /** one ogham piece: a few strokes off the stem (or across it, or dots on it) */
  private drawPiece(cx: number, cy: number, p: Piece, colour: string, stem: boolean, scale = 1) {
    const g = this.ctx;
    const gap = 6 * scale;
    const len = 13 * scale;
    const top = cy - ((p.n - 1) * gap) / 2;
    g.lineCap = "round";
    if (stem) {
      g.strokeStyle = "rgba(240,230,200,0.35)";
      g.lineWidth = 3 * scale;
      g.beginPath();
      g.moveTo(cx, top - 9 * scale);
      g.lineTo(cx, top + (p.n - 1) * gap + 9 * scale);
      g.stroke();
    }
    g.strokeStyle = colour;
    g.fillStyle = colour;
    g.lineWidth = 3 * scale;
    for (let k = 0; k < p.n; k++) {
      const y = top + k * gap;
      g.beginPath();
      if (p.side === "R") {
        g.moveTo(cx, y);
        g.lineTo(cx + len, y);
      } else if (p.side === "L") {
        g.moveTo(cx - len, y);
        g.lineTo(cx, y);
      } else if (p.side === "X") {
        g.moveTo(cx - len * 0.9, y + 3 * scale);
        g.lineTo(cx + len * 0.9, y - 3 * scale);
      } else if (p.side === "A") {
        g.moveTo(cx - len * 0.45, y);
        g.lineTo(cx + len * 0.45, y);
      } else {
        g.arc(cx, y, 2.6 * scale, 0, Math.PI * 2);
        g.fill();
        continue;
      }
      g.stroke();
    }
  }

  /** the rune being cast: the letter on its stem, then the pieces to set back, and the time left */
  private drawCast() {
    const g = this.ctx;
    const c = this.casting!;
    const sp = c.ret ? { ...SPELLS[c.spell], name: "A sign of return", colour: "#ffd84a" } : SPELLS[c.spell];
    const W = this.W;
    const n = c.dirs.length;
    const cw = Math.min(W - 24, 260);
    const x0 = (W - cw) / 2;
    const y0 = 6;
    const ph = 150;
    const fade = c.end ? Math.max(0, 1 - (this.t - c.end) / 0.9) : 1;
    const showing = c.t < c.show && !c.end;
    g.globalAlpha = fade;
    g.fillStyle = "rgba(14,18,14,0.88)";
    g.strokeStyle = c.end ? (c.ok ? sp.colour : "#e0303a") : "#a8a090";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x0, y0, cw, ph, 12);
    g.fill();
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = sp.colour;
    g.font = "bold 15px Georgia, serif";
    const nm = c.pen ? "The rune-knot" : sp.name;
    g.fillText(c.end ? (c.ok ? `${nm}!` : c.pen || c.ret ? "Wrong way" : "The rune breaks") : nm, W / 2, y0 + 20);

    // the rune: a ring, its letter in the middle, and four ways out of it
    const cx = W / 2;
    const cy = y0 + 76;
    const R = 34;
    const lit = showing ? Math.floor((c.t - RUNE.lead) / RUNE.each) : -1;
    const litOn = showing && c.t >= RUNE.lead && (c.t - RUNE.lead) % RUNE.each < RUNE.each * 0.78;
    this.glow(cx, cy, 70, sp.colour === "#ffffff" ? "255,255,255" : "150,255,140", 0.25);
    g.strokeStyle = "rgba(216,204,176,0.7)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = sp.colour;
    g.font = "26px Georgia, serif";
    g.fillText(sp.ogham, cx, cy + 9);
    const at: Record<Dir4, [number, number, number]> = { up: [0, -1, -Math.PI / 2], right: [1, 0, 0], down: [0, 1, Math.PI / 2], left: [-1, 0, Math.PI] };
    for (const d of ["up", "right", "down", "left"] as Dir4[]) {
      const [dx, dy, an] = at[d];
      // the stroke to draw now glows; nothing to remember
      const on = (litOn && c.dirs[lit] === d) || (!showing && !c.end && c.dirs[c.got] === d);
      const wrong = c.end && !c.ok && c.miss !== undefined && c.dirs[c.miss] === d;
      const ax = cx + dx * (R + 18);
      const ay = cy + dy * (R + 18);
      if (on) this.glow(ax, ay, 26, "200,255,170", 0.9);
      g.save();
      g.translate(ax, ay);
      g.rotate(an);
      g.fillStyle = wrong ? "#ff7070" : on ? "#f6ffe8" : "rgba(216,204,176,0.35)";
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(-6, -9);
      g.lineTo(-2, 0);
      g.lineTo(-6, 9);
      g.closePath();
      g.fill();
      g.restore();
    }
    // the strokes, all of them, as arrows: done ones in colour, the next one large and white
    const glyph: Record<Dir4, string> = { up: "↑", right: "→", down: "↓", left: "←" };
    const dw = 30;
    for (let i = 0; i < n; i++) {
      const dx = cx + (i - (n - 1) / 2) * dw;
      const next = i === c.got && !c.end;
      g.fillStyle = i < c.got ? sp.colour : next ? "#ffffff" : "rgba(255,255,255,0.4)";
      g.font = `bold ${next ? 22 : 16}px system-ui, sans-serif`;
      g.fillText(glyph[c.dirs[i]], dx, y0 + ph - 12);
    }
    if (!c.end) {
      g.fillStyle = "rgba(246,241,228,0.6)";
      g.font = "italic 12px Georgia, serif";
      if (!showing) g.fillText(this.coarse ? "flick the left stick that way" : "press the arrows shown", cx, y0 + 38);
      const k = showing ? 1 : Math.max(0, 1 - (c.t - c.show) / (c.limit - c.show));
      g.fillStyle = "rgba(255,255,255,0.15)";
      g.fillRect(x0 + 14, y0 + ph - 8, cw - 28, 3);
      g.fillStyle = k > 0.3 ? sp.colour : "#e0303a";
      g.fillRect(x0 + 14, y0 + ph - 8, (cw - 28) * k, 3);
    }
    g.globalAlpha = 1;
    g.textAlign = "left";
  }


  private drawCompanion(c: Companion) {
    if (c.state === "rest") {
      const g = this.ctx;
      g.font = "italic bold 13px Georgia, serif";
      g.textAlign = "center";
      g.fillStyle = `rgba(240,240,255,${(0.5 + 0.4 * Math.sin(this.t * 3)).toFixed(2)})`;
      g.fillText("z", this.sx(c.x) + 10, this.sy(c.y) - 34 - ((this.t * 10) % 8));
    }
    const f = wrap(Math.floor(this.t * 8), 2);
    this.glow(this.sx(c.x), this.sy(c.y) - 8, 30, "220,255,200", 0.2 + Math.sin(this.t * 2.4) * 0.06);
    if (c.kind === "fox" || c.kind === "hare") {
      const fr = this.life.animals[c.kind];
      this.putFlip(fr[wrap(Math.floor(this.t * 9), 2)], this.sx(c.x), this.sy(c.y) + 4, c.vx < 0);
      this.glow(this.sx(c.x), this.sy(c.y) - 8, 18, "150,255,170", 0.25);
    } else this.put(this.runArt[c.kind][f], this.sx(c.x), this.sy(c.y) + 4);
  }
}

/** an animated picture of a rider on her mount, for the menus (frame counts up) */
export function heroPreview(choice: Choice, frames: Spr[] | null, frame: number, into: HTMLCanvasElement, S: number) {
  const fr = frames ?? Array.from({ length: HERO_FRAMES }, (_, f) => heroFrame(S, choice.rider.id, choice.mount.id, choice.look, f));
  into.width = Math.ceil(HERO.w * S);
  into.height = Math.ceil((HERO.h + 4) * S);
  const g = into.getContext("2d")!;
  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, HERO.w, HERO.h + 4);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.ellipse(HERO.ax, HERO.ay + 4, 18, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  const s = fr[wrap(frame, 8)];
  g.drawImage(s.c, 0, 0, s.w, s.h);
  return fr;
}

export { mix };
