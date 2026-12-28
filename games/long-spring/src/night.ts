/**
 * The night of the story. There are no chapters any more, only hours: one ride from dusk to morning through one land that
 * darkens, snows, rains, mists over and comes light again. Each hour has its own trees and its own light, two stone gates
 * with a few words of the song, memories standing by the road, and shadows that run across the land like slides of a magic
 * lantern. And the king, who is a little less of a man every hour.
 *
 * Everything to tune is here. The hours are the entries of MEMORIES (story.ts) by index; STORY says which are ridden.
 */
import type { MonsterId } from "./config";
import type { KingForm, LanternId, NightLook, WaysideId } from "./night-art";

/** a slide of the lantern: it crosses her road, stands in the land and is ridden past, or turns in a ring round her */
export type Slide = { id: LanternId; how: "cross" | "still" | "ring"; s: number; with?: { id: LanternId; s: number }; glow: string; ink: string; len: number };
export type Beat =
  | { at: number; what: "gate"; text: string; /** it was broken before she came */ broken?: boolean }
  | { at: number; what: "words"; text: string }
  | { at: number; what: "wayside"; id: WaysideId; alt: string }
  | { at: number; what: "slide"; slide: Slide; alt: string };
export type Hour = {
  /** the time, as the menu and the pause say it */
  time: string; name: string;
  look: NightLook;
  /** how the shadows fall: aside, how long, how dark, in what colour */
  shadow: [number, number, number, string];
  /** the light over everything, from the top of the view to the bottom: r, g, b, a */
  air: [number[], number[], number[]];
  mist: number;
  /** how far the dark closes in round her, 0 to 1 */
  dark?: number;
  /** what hunts her, and how he looks */
  king: MonsterId | null; form: KingForm;
  /** does he break the gates? (at first he only bows his head and comes through) */
  breaks: boolean;
  /** what her daughter says, five words at most, and the one line of what to do */
  voice: string; task: string;
  beats: Beat[];
  /** how the hour ends: she rides through it */
  close: { slide: Slide | null; alt: string; sea?: boolean; leap?: boolean };
};

const GOLD = "255,214,140", COLD = "186,206,245", SNOWY = "226,236,255";
const DUSK = "#1c1230", INK = "#0b0a1e";

export const HOURS: Record<number, Hour> = {
  0: {
    time: "Dusk", name: "The ribbon",
    look: { trees: [["willow", "#97924e"], ["oak", "#8a8a4a"], ["willow", "#8c8a4a"], ["birch", "#b89a4c"], ["oak", "#94884a"], ["apple", "#a8894c"]], sun: "#f0c070", sunK: 0.26, rock: "#857d80" },
    shadow: [-0.8, 0.7, 0.3, "#3a2050"],
    air: [[255, 170, 90, 0.14], [170, 96, 110, 0.07], [50, 34, 90, 0.2]], mist: 0.1,
    king: "hollow", form: "shadow", breaks: false,
    voice: "Follow my ribbon, Mama.", task: "Stay close to the green ribbon. Where it bends, he can’t.",
    beats: [
      { at: 0.1, what: "wayside", id: "plait", alt: "By the road a mother plaits a green ribbon into her daughter’s hair." },
      { at: 0.24, what: "gate", text: "what grass has bound" },
      { at: 0.42, what: "slide", alt: "A great shadow lies over the meadow: a mother plaiting her child’s hair.", slide: { id: "plait", how: "still", s: 2.3, glow: GOLD, ink: DUSK, len: 9 } },
      { at: 0.6, what: "wayside", id: "ribbongirl", alt: "A girl runs along the road, a green ribbon flying behind her." },
      { at: 0.74, what: "gate", text: "the wind can’t loose" },
      { at: 0.88, what: "wayside", id: "pair", alt: "Far off a man in a crown takes a woman’s hand." },
    ],
    close: { slide: { id: "family", how: "still", s: 2.4, glow: GOLD, ink: DUSK, len: 7 }, alt: "Three shadows stand in the last light, the small one swinging between the other two." },
  },
  1: {
    time: "Nightfall", name: "The hall",
    look: { trees: [["oak", "#7f7b42"], ["yew", "#4d5c4c"], ["oak", "#757440"], ["birch", "#a88842"], ["oak", "#86803f"], ["apple", "#957842"]], sun: "#f2a860", sunK: 0.26, rock: "#7c7480" },
    shadow: [-1.05, 0.85, 0.36, "#2c1848"],
    air: [[255, 140, 80, 0.16], [120, 60, 110, 0.13], [30, 20, 76, 0.32]], mist: 0.1,
    king: "hollow", form: "king", breaks: false,
    voice: "When they step, step.", task: "The trees dance to the drum. Go between them: three crashes, and the dance is lost.",
    beats: [
      { at: 0.1, what: "wayside", id: "dancers", alt: "By the road small figures dance round a fire." },
      { at: 0.26, what: "gate", text: "through every sleeping tree" },
      { at: 0.4, what: "slide", alt: "Two great shadows waltz across the land, he in a crown.", slide: { id: "dance", how: "cross", s: 2.1, glow: GOLD, ink: DUSK, len: 7 } },
      { at: 0.56, what: "wayside", id: "pair", alt: "A king and a woman walk hand in hand." },
      { at: 0.72, what: "gate", text: "it rose in me" },
      { at: 0.88, what: "wayside", id: "cradle", alt: "A woman rocks a cradle." },
    ],
    close: { slide: { id: "dance", how: "ring", s: 1.35, glow: GOLD, ink: DUSK, len: 10 }, alt: "The dance: their shadows turn all round her, and for a while nothing hunts her." },
  },
  3: {
    time: "Night", name: "Never again",
    look: { trees: [["yew", "#3a4c5a"], ["bare", ""], ["yew", "#33454f"], ["birch", "#8a8a86"], ["yew", "#40525f"], ["bare", ""]], snow: true, sun: "#dfe8f4", sunK: 0.3, rock: "#7c7a8a" },
    shadow: [-0.5, 0.8, 0.36, "#1c2452"],
    air: [[150, 170, 220, 0.08], [60, 70, 130, 0.1], [24, 28, 80, 0.32]], mist: 0.14,
    king: "hound", form: "crawl", breaks: true,
    voice: "Make her a wreath, Mama.", task: "Pick the flowers in the order shown on the right. A wrong one costs three.",
    beats: [
      { at: 0.08, what: "wayside", id: "procession", alt: "Four people carry a coffin through the snow." },
      { at: 0.24, what: "gate", text: "as frost takes every leaf" },
      { at: 0.46, what: "wayside", id: "mourner", alt: "He kneels at an open grave. His crown lies in the snow." },
      { at: 0.66, what: "gate", text: "he swore he’d never fall" },
      { at: 0.86, what: "wayside", id: "hound", alt: "A dog growls at its master." },
    ],
    close: { slide: { id: "king", how: "cross", s: 2.7, glow: SNOWY, ink: INK, len: 7 }, alt: "His shadow gets up from the grave and runs over the snow, its arms too long." },
  },
  4: {
    time: "Midnight", name: "The cup",
    look: { trees: [["oak", "#48523c"], ["bare", ""], ["willow", "#525a42"], ["yew", "#2f403e"], ["bare", ""], ["birch", "#6d6a42"]], sun: "#a8b8c8", sunK: 0.16, rock: "#6c6876" },
    shadow: [-0.35, 0.62, 0.46, "#0c0a26"],
    air: [[70, 80, 110, 0.12], [20, 22, 50, 0.18], [10, 8, 30, 0.4]], mist: 0.16,
    king: "hound", form: "crawl", breaks: true,
    voice: "Catch the lights, Mama.", task: "Ride through twelve lights. Your own way draws something between them.",
    beats: [
      { at: 0.1, what: "gate", text: "beneath the reach of light", broken: true },
      { at: 0.26, what: "wayside", id: "hound", alt: "A dog will not go down with him." },
      { at: 0.44, what: "wayside", id: "kneelcup", alt: "He kneels and holds a cup up to a mouth that has no face." },
      { at: 0.62, what: "gate", text: "every sleeping tree", broken: true },
      { at: 0.78, what: "words", text: "I’m everywhere" },
    ],
    close: { slide: { id: "cup", how: "still", s: 2.3, glow: "150,220,140", ink: "#07060f", len: 8 }, alt: "It was the cup you were drawing. The dark leans over it and fills it, and the light goes out." },
  },
  8: {
    time: "The wolf’s hour", name: "The sheep",
    look: { trees: [["oak", "#6b7a62"], ["birch", "#948f62"], ["willow", "#7a8568"], ["oak", "#627260"], ["yew", "#48605c"], ["bare", ""]], sun: "#dfe6ee", sunK: 0.24, rock: "#848492" },
    shadow: [-0.25, 0.42, 0.2, "#1c2c44"],
    air: [[190, 204, 216, 0.1], [90, 112, 146, 0.16], [30, 46, 88, 0.3]], mist: 0.4,
    king: "hound", form: "wolf", breaks: true,
    voice: "Hide with the sheep, Mama.", task: "Gather ten sheep. With three beside you the wolf can’t tell you from them.",
    beats: [
      { at: 0.06, what: "wayside", id: "feast", alt: "Lords sit at a long table. They have too many teeth." },
      { at: 0.18, what: "slide", alt: "The shadow of a woman runs, her child in her arms.", slide: { id: "flight", how: "cross", s: 1.8, with: { id: "king", s: 2.5 }, glow: COLD, ink: INK, len: 6.5 } },
      { at: 0.36, what: "words", text: "the wind can’t loose" },
      { at: 0.5, what: "wayside", id: "hiding", alt: "Two of them crouch behind a wall and do not breathe." },
      { at: 0.64, what: "gate", text: "my daughter fell asleep" },
      { at: 0.8, what: "wayside", id: "eyes", alt: "Two lights in the wood that do not blink." },
    ],
    close: { slide: { id: "wolf", how: "cross", s: 1.7, with: { id: "flock", s: 1.3 }, glow: COLD, ink: INK, len: 8 }, alt: "The land ends. It is the sea, and the first grey of the morning on it.", sea: true },
  },
  10: {
    time: "Before dawn", name: "Her name",
    look: { trees: [["willow", "#4f6b62"], ["willow", "#56736a"], ["oak", "#476259"], ["birch", "#7f8a72"], ["willow", "#4a655f"], ["yew", "#38524e"]], sun: "#cfdbe8", sunK: 0.18, rock: "#777c90" },
    shadow: [0.15, 0.3, 0.16, "#141a40"],
    air: [[236, 170, 180, 0.13], [90, 110, 170, 0.14], [26, 34, 84, 0.34]], mist: 0.2,
    king: "hands", form: "hands", breaks: false,
    voice: "Say my name, Mama.", task: "Ride into the gate with the right letter: the names on the right show which. A wrong gate opens in his land.",
    beats: [
      { at: 0.1, what: "wayside", id: "walk", alt: "A woman leads a child by the hand, down to the water." },
      { at: 0.45, what: "wayside", id: "boat", alt: "A ferryman waits, and there is nobody to take across." },
    ],
    close: { slide: { id: "leap", how: "still", s: 2.2, glow: COLD, ink: "#07081c", len: 6.4 }, alt: "A broken bridge. Two shadows go over the edge together, holding hands.", leap: true },
  },
  11: {
    time: "Morning", name: "Where she went",
    look: { trees: [["apple", "#e0a8b0"], ["oak", "#7c9a4c"], ["birch", "#b0ae56"], ["willow", "#8fa656"], ["apple", "#e8b8be"], ["oak", "#86a452"]], sun: "#fff0c0", sunK: 0.34, rock: "#948c8c" },
    shadow: [0.75, 0.95, 0.28, "#3a2c66"],
    air: [[255, 206, 130, 0.2], [255, 214, 170, 0.05], [110, 110, 190, 0.1]], mist: 0.05,
    king: null, form: "colossus", breaks: false,
    voice: "", task: "Follow the ribbon to the last gate. Five golden signs on the way, and he may remember who he was.",
    beats: [
      { at: 0.14, what: "wayside", id: "ember", alt: "A child warms her hands at an ember fire." },
      { at: 0.34, what: "slide", alt: "A long morning shadow: a man, a woman, and a child between them.", slide: { id: "family", how: "still", s: 2.2, glow: "255,240,200", ink: "#3a2c50", len: 9 } },
      { at: 0.56, what: "wayside", id: "three", alt: "Three of them stand under the trees and look this way." },
      // the last gate, "she’s everywhere", stands before the tree: see chapterStep
    ],
    close: { slide: null, alt: "" },
  },
  // the hours of the Wild Hunt: they are no part of the story. Always dark, always snow, only the light changes
  12: {
    time: "The long night", name: "Under the moon",
    look: { trees: [["yew", "#33475c"], ["bare", ""], ["yew", "#2c3f52"], ["yew", "#3b5064"], ["birch", "#7f8796"], ["bare", ""]], snow: true, sun: "#dfeaff", sunK: 0.34, rock: "#6c7088" },
    shadow: [-0.55, 0.85, 0.42, "#141c48"],
    air: [[60, 80, 160, 0.24], [24, 32, 88, 0.36], [10, 14, 52, 0.5]], mist: 0.12, dark: 0.86,
    king: null, form: "crawl", breaks: false, voice: "", task: "", beats: [], close: { slide: null, alt: "" },
  },
  13: {
    time: "The long night", name: "Under the green lights",
    look: { trees: [["yew", "#2c5250"], ["yew", "#264744"], ["bare", ""], ["yew", "#33605a"], ["bare", ""], ["birch", "#7c948a"]], snow: true, sun: "#bff5dc", sunK: 0.32, rock: "#66787c" },
    shadow: [0.5, 0.8, 0.42, "#0c2a40"],
    air: [[30, 110, 110, 0.24], [12, 48, 70, 0.38], [6, 18, 44, 0.52]], mist: 0.12, dark: 0.86,
    king: null, form: "crawl", breaks: false, voice: "", task: "", beats: [], close: { slide: null, alt: "" },
  },
  14: {
    time: "The long night", name: "Under the red moon",
    look: { trees: [["bare", ""], ["yew", "#4a3a4c"], ["bare", ""], ["yew", "#42334a"], ["yew", "#54404e"], ["birch", "#94808a"]], snow: true, sun: "#ffc2b0", sunK: 0.32, rock: "#76687a" },
    shadow: [-0.7, 0.9, 0.44, "#2a1038"],
    air: [[130, 40, 60, 0.26], [62, 18, 54, 0.38], [30, 10, 44, 0.52]], mist: 0.14, dark: 0.88,
    king: null, form: "crawl", breaks: false, voice: "", task: "", beats: [], close: { slide: null, alt: "" },
  },
};
/** the night's figure for each creature of the hunt: seven faces of one king */
export const FORM_OF: Record<MonsterId, KingForm> = {
  hollow: "shadow", collector: "king", hound: "crawl", spitter: "maw", burrower: "wolf", hands: "hands", colossus: "colossus",
};
/** and the other way: what the bestiary writes down when one of them is met */
export const ID_OF: Record<KingForm, MonsterId> = {
  shadow: "hollow", king: "collector", crawl: "hound", maw: "spitter", wolf: "burrower", hands: "hands", colossus: "colossus",
};
/** an hour's road, in metres, and the slides' pictures in a second */
export const NIGHT = { road: 1080, fps: 8, first: 4 };

/** the cup of the midnight hour, drawn stroke by stroke as the lights are caught (0 to 1 across, 0 to 1 down) */
export const CUP: [number, number][] = [
  [0.1, 0.06], [0.9, 0.06], [0.86, 0.34], [0.7, 0.52], [0.56, 0.58], [0.56, 0.82], [0.76, 0.94], [0.24, 0.94], [0.44, 0.82], [0.44, 0.58], [0.3, 0.52], [0.14, 0.34], [0.1, 0.06],
];

/** the names on the stones: his, which does not hold; hers, that she will wear; and the one that matters */
export const NAMES: { name: string; letters: string[]; shown: string[]; done: string }[] = [
  { name: "BRES", letters: ["B", "R", "E", "S"], shown: ["B", "R", "E", "S"], done: "Bres. His name. It crumbles as you say it." },
  { name: "BRIGID", letters: ["B", "R", "I", "G", "I", "D"], shown: ["B", "R", "I", "G", "I", "D"], done: "Brigid. You do not know yet whose it is." },
  { name: "ÁINE", letters: ["A", "I", "N", "E"], shown: ["Á", "I", "N", "E"], done: "Áine. Her name was Áine." },
];

/** what the Wild Hunt rides through, one after another */
export const HUNT_HOURS = [12, 13, 14];
