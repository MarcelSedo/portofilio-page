/**
 * What each chapter of the story looks like and how it breathes: its own ground, trees, weather and light, what grows
 * and lies on each of its three stretches, how much of it the rot still holds, and the one moment past the middle that
 * belongs to it alone. All the numbers to tune a chapter's land are here; what a chapter ASKS is in story.ts.
 *
 * The first three chapters are kept gentle on purpose: their moments are only to be looked at, nothing more hunts her.
 */
import type { Biome, Kind } from "./config";

export type Weather = "none" | "leaves" | "snow" | "rain" | "petals" | "embers" | "motes" | "fog";
/** the moment of a chapter: see peakStart in game.ts */
export type PeakId = "stream" | "ring" | "orchard" | "candles" | "well" | "petalfall" | "voice" | "table" | "eyes" | "flood" | "hush";

export type Stretch = { name: string; busy: number; w: Partial<Record<Kind, number>> };
export type ChapterLand = {
  /** the ground, the trees and the stones (a land of its own, see BIOMES in config.ts) */
  look: Biome & { snow?: boolean; soft?: boolean };
  /** how much of it the rot still holds, 0 to 1 */
  rot: number;
  /** bones and ash in the grass, 0 to 1 of the usual */
  bones: number;
  stretches: [Stretch, Stretch, Stretch];
  weather: Weather;
  /** a wash of colour over the whole land (kept thin: everything must stay readable) */
  light?: string;
  /** trees stand in lines along the road, like the pillars of a hall: this many px apart */
  columns?: number;
  /** how often the way between two places is shut by a wall, a hedge or a trunk, 0 to 1. This is what makes a chapter hard */
  shut: number;
  /** how unevenly the tasks come: 0 like a clock, up to 0.8 in waves with room to breathe between them */
  waves: number;
  /** one more hunter on the last stretch */
  harder?: boolean;
  peak?: PeakId;
};

const land = (name: string, ground: [string, string], o: Partial<Biome> & { snow?: boolean; soft?: boolean }): ChapterLand["look"] => ({
  name, from: 0, banner: "", ground, specks: ["#6a7444", "#3a4028"], grass: "#7a8a48", flowers: [], trunk: "#56402c", leaves: ["#5a7a38", "#46602c"],
  foliage: 2, rock: "#7a7668", moss: "#5f7a38", glow: "#6fb858", busy: 1, pits: 1, well: 1, ...o,
});

export const CHAPTER_LANDS: ChapterLand[] = [
  // 1 The ribbon: an autumn meadow by the river
  {
    look: land("the river meadow", ["#918f50", "#868648"], { soft: true, specks: ["#c4a864", "#92824a", "#b8843f"], grass: "#8d8548", flowers: ["#e8c45a"], trunk: "#5d4636", leaves: ["#97924e", "#b89a4c"], rock: "#857d80", moss: "#7a7a34" }),
    rot: 0.12, shut: 0.35, bones: 0.4, weather: "leaves", waves: 0, peak: "stream",
    stretches: [
      { name: "the river meadow", busy: 0.6, w: { tree: 0.8, stone: 1, boulder: 0.5, log: 0.6, pit: 0.3, menhir: 0.3 } },
      { name: "the willows", busy: 0.75, w: { tree: 1.8, stone: 0.8, boulder: 0.4, log: 0.7, pit: 0.4, menhir: 0.3 } },
      { name: "the far bank", busy: 0.8, w: { tree: 1.2, stone: 1.2, boulder: 0.8, log: 0.8, pit: 0.5, menhir: 0.5 } },
    ],
  },
  // 2 The hall: evening gold, trees for pillars
  {
    look: land("the hall of trees", ["#74764a", "#6b6e44"], { soft: true, specks: ["#a08c58", "#6c6240"], grass: "#6e6a3e", flowers: ["#f0d070"], trunk: "#5d4636", leaves: ["#7f7b42", "#a88842"], rock: "#7c7480" }),
    rot: 0.12, shut: 0, bones: 0.3, weather: "leaves", columns: 58, waves: 0,
    stretches: [
      { name: "the first pillars", busy: 0.62, w: { tree: 2.4, stone: 0.5, boulder: 0.2, log: 0.4, pit: 0.2, menhir: 0, arch: 0 } },
      { name: "the long hall", busy: 0.8, w: { tree: 2.8, stone: 0.6, boulder: 0.2, log: 0.5, pit: 0.2, menhir: 0, arch: 0 } },
      { name: "the high end", busy: 0.88, w: { tree: 3, stone: 0.7, boulder: 0.2, log: 0.6, pit: 0.2, menhir: 0, arch: 0 } },
    ],
  },
  // 3 The court: the one happy day. No fire, no bones
  {
    look: land("the sunny green", ["#6f9a46", "#648e40"], { specks: ["#8ab85a", "#547a36", "#a8c868"], grass: "#98c060", flowers: ["#ffffff", "#ffe46a", "#ffb0c8", "#e8435a"], leaves: ["#6aa840", "#ffd6e2"], foliage: 3, rock: "#8e8a7c", moss: "#6aa040", pits: 0 }),
    rot: 0, shut: 0.06, bones: 0, weather: "petals", light: "rgba(255,240,180,0.10)", waves: 0, peak: "orchard",
    stretches: [
      { name: "the green", busy: 0.5, w: { tree: 0.8, stone: 1.2, boulder: 0.4, log: 0.4, pit: 0, menhir: 0, thorns: 0, ruin: 0, arch: 0 } },
      { name: "the apple garden", busy: 0.6, w: { tree: 1.4, stone: 1, boulder: 0.3, log: 0.4, pit: 0, menhir: 0, thorns: 0, ruin: 0, arch: 0 } },
      { name: "the edge of the green", busy: 0.6, w: { tree: 1.2, stone: 1.2, boulder: 0.5, log: 0.6, pit: 0, menhir: 0, thorns: 0, ruin: 0, arch: 0 } },
    ],
  },
  // 4 Never again: the first snow, a graveyard with candles
  {
    look: land("the graveyard in the snow", ["#7a8aaa", "#7080a2"], { soft: true, specks: ["#94a2be", "#6272a0", "#a4b2ca"], grass: "#566488", trunk: "#4a4038", leaves: ["#4d443d", "#3a332e"], foliage: 0, rock: "#7c7a8a", moss: "#e6ecf2", snow: true }),
    rot: 0.12, shut: 0.45, bones: 0, weather: "snow", waves: 0.35, peak: "candles",
    stretches: [
      { name: "the lych-gate", busy: 0.6, w: { menhir: 3, stone: 1.6, tree: 0.6, boulder: 0.5, log: 0.4, pit: 0.15, thorns: 0.3, ruin: 0.3 } },
      { name: "the old graves", busy: 0.72, w: { menhir: 4, stone: 2.2, tree: 0.5, boulder: 0.4, log: 0.4, pit: 0.15, thorns: 0.3, ruin: 0.3 } },
      { name: "the yew walk", busy: 0.78, w: { menhir: 2.5, stone: 1.6, tree: 1.2, boulder: 0.5, log: 0.7, pit: 0.2, thorns: 0.5, ruin: 0.3 } },
    ],
  },
  // 5 The cup: a wet, brown end of autumn, where the roots go down
  {
    look: land("where the roots go down", ["#474950", "#404249"], { soft: true, specks: ["#565860", "#34363e", "#4e4a4a"], grass: "#33383a", trunk: "#3e2c22", leaves: ["#48523c", "#525a42"], foliage: 1, rock: "#6c6876", moss: "#5a6242", well: 0 }),
    rot: 0.4, shut: 0.62, bones: 0.7, weather: "rain", waves: 0.45,
    stretches: [
      { name: "fallen wood", busy: 0.8, w: { log: 2.2, thorns: 1, tree: 0.8, boulder: 0.6, pit: 0.6, menhir: 0.3 } },
      { name: "the roots", busy: 0.88, w: { thorns: 2.3, log: 1.4, tree: 0.7, boulder: 0.8, pit: 0.9, menhir: 0.3 } },
      { name: "round the old well", busy: 0.95, w: { ruin: 2.2, pit: 1.2, thorns: 1.4, log: 1, tree: 0.6, boulder: 0.8 } },
    ],
  },
  // 6 The first blossom: bare black earth, and petals falling on it
  {
    look: land("the bare black earth", ["#3a3435", "#322d2f"], { specks: ["#4c4446", "#262224", "#5a4a4e"], grass: "#544848", trunk: "#4a3a38", leaves: ["#d98aa6", "#a85a78"], foliage: 1, rock: "#6e666a", moss: "#7a5a66", well: 0 }),
    rot: 0.25, shut: 0.6, bones: 0.5, weather: "petals", light: "rgba(60,20,50,0.10)", waves: 0.5, harder: true, peak: "petalfall",
    stretches: [
      { name: "bare earth", busy: 0.72, w: { tree: 0.6, boulder: 1.6, stone: 1.2, log: 0.6, pit: 0.5 } },
      { name: "the last orchard", busy: 0.85, w: { tree: 1.6, boulder: 0.8, stone: 0.8, log: 1, pit: 0.6 } },
      { name: "broken ground", busy: 0.92, w: { boulder: 2, pit: 1.2, stone: 1.2, tree: 0.6, log: 0.8 } },
    ],
  },
  // 7 The voice below: night
  {
    look: land("the night fields", ["#3b3f5c", "#343852"], { specks: ["#4e5478", "#2a2d44", "#5a6a8a"], grass: "#55608a", trunk: "#3a3448", leaves: ["#3f6470", "#2e4a5a"], rock: "#686c88", moss: "#4a7080", glow: "#58b8a0", well: 0 }),
    rot: 0.4, shut: 0.65, bones: 0.7, weather: "none", light: "rgba(16,20,70,0.22)", waves: 0.55, harder: true, peak: "voice",
    stretches: [
      { name: "the night fields", busy: 0.8, w: { tree: 1.2, boulder: 0.8, stone: 1, menhir: 1, pit: 0.8, log: 0.6 } },
      { name: "the standing stones", busy: 0.88, w: { menhir: 4, stone: 1.8, arch: 1.2, tree: 0.4, pit: 0.8, log: 0.5 } },
      { name: "where the ground opens", busy: 0.95, w: { pit: 2.2, boulder: 1.6, menhir: 1.4, tree: 0.5, log: 0.6 } },
    ],
  },
  // 8 Too many teeth: a red dusk, briars, and the long table
  {
    look: land("the red dusk", ["#5c3a36", "#52332f"], { specks: ["#7a4a40", "#3e2624", "#8a5a48"], grass: "#7a5044", trunk: "#3c2826", leaves: ["#4a2a28", "#3a2020"], foliage: 0, rock: "#6e5c5a", moss: "#7a4a44", well: 1 }),
    rot: 0.3, shut: 0.75, bones: 0.9, weather: "embers", light: "rgba(150,20,10,0.13)", waves: 0.4, peak: "table",
    stretches: [
      { name: "the briars", busy: 0.95, w: { thorns: 2.4, log: 1, tree: 1, boulder: 0.6, pit: 0.6 } },
      { name: "the long table", busy: 1, w: { log: 2.6, thorns: 1.4, tree: 0.7, boulder: 0.5, pit: 0.6 } },
      { name: "the thorn wood", busy: 1.1, w: { thorns: 2.4, tree: 1.6, log: 1, boulder: 0.6, pit: 0.7 } },
    ],
  },
  // 9 His eyes: hill farms in the mist
  {
    look: land("the hill farm", ["#75878a", "#6c7e83"], { soft: true, specks: ["#8a9a9a", "#5c6e74", "#94a4a2"], grass: "#56686a", trunk: "#4a423a", leaves: ["#6b7a62", "#948f62"], rock: "#848492", moss: "#93a08c", pits: 0.6 }),
    rot: 0.18, shut: 0.6, bones: 0.2, weather: "fog", waves: 0.6, peak: "eyes",
    stretches: [
      { name: "the sheep walk", busy: 0.62, w: { stone: 1.8, boulder: 1, tree: 0.4, menhir: 0.4, log: 0.4, pit: 0.3, thorns: 0.5, arch: 0 } },
      { name: "the stone walls", busy: 0.72, w: { stone: 3, boulder: 1.4, tree: 0.4, menhir: 0.5, log: 0.4, pit: 0.3, thorns: 0.5, arch: 0.6 } },
      { name: "the edge of the wood", busy: 0.8, w: { tree: 1.6, stone: 1.6, boulder: 1, menhir: 0.4, log: 0.7, pit: 0.4, thorns: 0.7, arch: 0 } },
    ],
  },
  // 10 To see the sea: the thaw, water everywhere
  {
    look: land("the thaw", ["#6f9a72", "#648e6a"], { specks: ["#a8c8b0", "#4e7a5a", "#dcebe6"], grass: "#9ac49a", flowers: ["#ffffff", "#e8f4ff", "#ffe98a"], leaves: ["#74b05c", "#568e4a"], rock: "#84908c", moss: "#8ab88a", well: 2 }),
    rot: 0.35, shut: 0.65, bones: 0.2, weather: "none", light: "rgba(120,190,230,0.10)", waves: 0.4, peak: "flood",
    stretches: [
      { name: "the melting wood", busy: 0.85, w: { tree: 1.6, log: 0.9, stone: 1, boulder: 0.6, pit: 0.5 } },
      { name: "the ravine", busy: 0.9, w: { boulder: 1.8, stone: 1.4, tree: 1, log: 1, pit: 0.5 } },
      { name: "down to the river", busy: 0.95, w: { tree: 1.2, stone: 1.4, log: 1.3, boulder: 0.9, pit: 0.5 } },
    ],
  },
  // 11 Her name: reeds, a stream, flowers. No menhirs: only the stones of her name stand here
  {
    look: land("along the stream", ["#4c6470", "#455c69"], { soft: true, specks: ["#5c7682", "#3a4f5c", "#7288a0"], grass: "#36505a", flowers: ["#8ab8ff", "#ffffff", "#c8a0ff"], trunk: "#3f3a40", leaves: ["#4f6b62", "#7f8a72"], foliage: 3, rock: "#777c90", moss: "#4f7468", well: 0 }),
    rot: 0.3, shut: 0.4, bones: 0, weather: "motes", waves: 0, peak: "hush",
    stretches: [
      { name: "along the stream", busy: 0.62, w: { tree: 1, stone: 1.2, boulder: 0.6, log: 0.6, pit: 0.4, menhir: 0, arch: 0, thorns: 0.4 } },
      { name: "the reed beds", busy: 0.7, w: { tree: 0.8, stone: 1.6, boulder: 0.6, log: 0.8, pit: 0.4, menhir: 0, arch: 0, thorns: 0.4 } },
      { name: "the still water", busy: 0.75, w: { tree: 1.3, stone: 1.2, boulder: 0.6, log: 0.7, pit: 0.4, menhir: 0, arch: 0, thorns: 0.4 } },
    ],
  },
  // 12 Where she went: the blue hour, apple blossom, and the Colossus (it is the moment of this chapter)
  {
    look: land("beyond the last of light", ["#9fae66", "#92a45e"], { soft: true, specks: ["#bcbc74", "#869050", "#ffd0de"], grass: "#728448", flowers: ["#ffd0de", "#ffffff", "#ffe46a", "#e8435a"], trunk: "#5d4636", leaves: ["#7c9a4c", "#ffc4d8"], foliage: 3, rock: "#948c8c", moss: "#7f9a4c", well: 0 }),
    rot: 0.1, shut: 0.7, bones: 0.3, weather: "petals", waves: 0.3,
    stretches: [
      { name: "the blue hour", busy: 0.75, w: { tree: 1.2, stone: 1, boulder: 0.8, pit: 0.6, log: 0.6, arch: 0.8 } },
      { name: "the old road", busy: 0.85, w: { menhir: 1.6, arch: 1.6, stone: 1.2, tree: 0.8, pit: 0.6, log: 0.6 } },
      { name: "the last wood", busy: 0.85, w: { tree: 1.6, stone: 1, boulder: 0.8, pit: 0.6, log: 0.8 } },
    ],
  },
  // 13–15 The Wild Hunt: no part of the story. Snow under a moon
  {
    look: land("the white dark", ["#a9b6d2", "#9dabc9"], { snow: true, soft: true, specks: ["#bccae4", "#8a99ba", "#d6e0f2"], grass: "#7585a4", flowers: [], trunk: "#2c2838", leaves: ["#33475c", "#2c3f52"], rock: "#6c7088", moss: "#4c5f70", well: 0 }),
    rot: 0.14, shut: 0.45, bones: 0.5, weather: "snow", waves: 0,
    stretches: [
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
    ],
  },
  // snow under the northern lights
  {
    look: land("the green dark", ["#a2bfc4", "#95b3ba"], { snow: true, soft: true, specks: ["#bcdada", "#82a2a8", "#d4ecea"], grass: "#6f9492", flowers: [], trunk: "#2c2838", leaves: ["#33475c", "#2c3f52"], rock: "#66787c", moss: "#4c5f70", well: 0 }),
    rot: 0.14, shut: 0.45, bones: 0.5, weather: "snow", waves: 0,
    stretches: [
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
    ],
  },
  // snow under a red moon
  {
    look: land("the red dark", ["#c0a9b8", "#b39caf"], { snow: true, soft: true, specks: ["#dcc2cc", "#9c8499", "#f0dce2"], grass: "#8c7488", flowers: [], trunk: "#2c2838", leaves: ["#33475c", "#2c3f52"], rock: "#76687a", moss: "#4c5f70", well: 0 }),
    rot: 0.14, shut: 0.45, bones: 0.5, weather: "snow", waves: 0,
    stretches: [
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
      { name: "the white dark", busy: 0.8, w: { tree: 1.6, stone: 1, boulder: 0.8, menhir: 0.8, log: 0.9, pit: 0.6 } },
    ],
  },
];

/** how long each moment lasts (s) */
export const PEAK_LEN: Record<PeakId, number> = {
  stream: 5, ring: 8, orchard: 6, candles: 9, well: 6, petalfall: 9, voice: 7, table: 6, eyes: 9, flood: 8, hush: 9,
};
/** the moment comes this far along the chapter's road, or once this much of its task is done, whichever is first */
export const PEAK_AT = { road: 0.6, task: 0.6 };

/** where the k-th of n things on a chapter's road lies, 0 to 1: evenly, or gathered in three waves with a breath between */
export const waveAt = (k: number, n: number, waves: number) => {
  const f = k / Math.max(1, n - 1);
  return Math.max(0, Math.min(1, f - (waves * Math.sin(f * Math.PI * 6)) / (Math.PI * 6)));
};
