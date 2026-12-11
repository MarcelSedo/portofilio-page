// Shared types, constants and helpers for every room of Miss Wren's Home.

import type React from "react";
import { MILESTONE_CURIOS, PAINTINGS, type Card, type Kind, type Painting, type PerkId } from "./data";
import type { GenMap, GenLetter } from "./generate";

/* =========================================================================== constants */

export const STAGE_W = 1440;
export const STAGE_H = 900;
export const COMPACT_BELOW = 760;
export const STORAGE_KEY = "miss-wren-home-v1";
export const CLASSIC_FAME = 50;
export const LAMP_SECONDS = 90;
export const LEDGER_SECONDS = 15;
export const LOUPE_COST = 3;
export const LETTER_SESSION = 180;
export const HINT_COST: Record<Mode, number> = { timeline: 5, map: 10, letters: 5, daily: 5 };

export type View = "study" | "desk" | "gallery";
export type Mode = "timeline" | "map" | "letters" | "daily";

export interface Progress {
  v: 1;
  score: number;
  expeditions: number;
  filed: Record<string, { count: number; gilt: boolean; misdated: boolean }>;
  placed: Record<string, number[]>;
  loose: Record<string, number[]>;
  curios: string[];
  letters: string[];
  mapLevel: number;
  best: { timeline: number; letters: number };
  /** lessons and room introductions already shown */
  seen: string[];
}

export interface Settings {
  classicsOnly: boolean;
  kind: Kind | "all";
  showGaps: boolean;
  sound: boolean;
}

export const EMPTY: Progress = { v: 1, score: 0, expeditions: 0, filed: {}, placed: {}, loose: {}, curios: [], letters: [], mapLevel: 0, best: { timeline: 0, letters: 0 }, seen: [] };
export const DEFAULT_SETTINGS: Settings = { classicsOnly: true, kind: "all", showGaps: true, sound: false };

/* =========================================================================== helpers */

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fmtYear = (y: number) => (y < 0 ? `${-y} BC` : String(y));
export const fmtTime = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
export const fmtNum = (n: number) => n.toLocaleString("en-GB");
export const totalPieces = (p: Painting) => p.cols * p.rows;
export const isRestored = (pr: Progress, p: Painting) => (pr.placed[p.id]?.length ?? 0) >= totalPieces(p);
export const restoredCount = (pr: Progress) => PAINTINGS.filter((p) => isRestored(pr, p)).length;
export const isUnlocked = (pr: Progress, index: number) => index < 2 + restoredCount(pr);
export const perksOf = (pr: Progress) => new Set<PerkId>(PAINTINGS.filter((p) => isRestored(pr, p)).map((p) => p.perk.id));

/** Gives `n` random unearned pieces, filling the earliest unlocked painting first. */
export function grantPieces(pr: Progress, n: number): { pr: Progress; given: number } {
  let given = 0;
  const placed = { ...pr.placed };
  const loose = { ...pr.loose };
  for (let i = 0; i < PAINTINGS.length && given < n; i++) {
    const p = PAINTINGS[i];
    if (!isUnlocked({ ...pr, placed }, i)) break;
    const have = new Set([...(placed[p.id] ?? []), ...(loose[p.id] ?? [])]);
    const free = shuffle(Array.from({ length: totalPieces(p) }, (_, k) => k).filter((k) => !have.has(k)));
    const take = free.slice(0, n - given);
    if (take.length) {
      loose[p.id] = [...(loose[p.id] ?? []), ...take];
      given += take.length;
    }
  }
  return { pr: { ...pr, placed, loose }, given };
}

/** The next milestone curio, every fifth expedition. */
export function milestoneCurio(pr: Progress): { pr: Progress; curio: string | null } {
  if (pr.expeditions === 0 || pr.expeditions % 5 !== 0) return { pr, curio: null };
  const next = MILESTONE_CURIOS.find((c) => !pr.curios.includes(c));
  if (!next) return { pr, curio: null };
  return { pr: { ...pr, curios: [...pr.curios, next] }, curio: next };
}

export const multiplier = (streak: number) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1);

/* =========================================================================== round types */

export interface TlEntry {
  card: Card;
  ok: boolean;
  gilt: boolean;
}
export interface TlRound {
  line: TlEntry[];
  active: Card | null;
  used: string[];
  time: number;
  total: number;
  points: number;
  pieces: number;
  filed: number;
  misses: number;
  streak: number;
  bestStreak: number;
  sinceLedger: number;
  century: boolean;
  freeLoupe: boolean;
  penalty: number;
  lastPlaced: string | null;
  over: boolean;
  resolved: boolean;
}
export interface LedgerState {
  card: Card;
  order: number[][];
  picks: (number | null)[];
  time: number;
  done: boolean;
  points: number;
}
export interface MapWork {
  title: string;
  kind: Kind;
  maker: number;
}
export interface MapRound {
  gen: GenMap;
  K: number;
  W: number;
  makers: { name: string; mov: number }[];
  works: MapWork[];
  movSlots: number[];
  makerSlots: number[];
  workSlots: number[];
  tray: number[];
  pinMaker: boolean[];
  pinWork: boolean[];
  pinTray: boolean[];
  hint: MapRef | null;
  /** how many times the map was checked */
  checks: number;
  /** seconds of lamplight a check costs when it finds a mistake */
  checkCost: number;
  time: number;
  over: boolean;
  won: boolean;
  resolved: boolean;
}
export type MapRef = { rank: "mov" | "maker" | "work"; where: "map" | "tray"; i: number };
export interface Reaction {
  perfect: boolean;
  fitting: number;
  thesisOk: boolean;
  note: string;
  points: number;
  pieces: number;
  curio: string | null;
}
export interface LetterSession {
  letter: GenLetter;
  slots: (number | null)[];
  thesis: number | null;
  struck: number[];
  time: number;
  total: number;
  reaction: Reaction | null;
  answered: number;
  perfects: number;
  points: number;
  pieces: number;
  curios: string[];
  answeredSpecial: string[];
  over: boolean;
  resolved: boolean;
}
export interface Result {
  kicker: string;
  title: string;
  tier: string;
  points: number;
  pieces: number;
  lines: string[];
  curio: string | null;
  record: boolean;
}

/** Which papers on a map sit in the right place. Everything is relative to the papers above. */
export function mapCorrect(m: Pick<MapRound, "K" | "W" | "makers" | "works" | "movSlots" | "makerSlots" | "workSlots" | "tray">) {
  const maker = m.makerSlots.map((g, s) => m.makers[g].mov === m.movSlots[Math.floor(s / m.K)]);
  const work = m.workSlots.map((id, j) => m.works[id].maker === m.makerSlots[Math.floor(j / m.W)]);
  const tray = m.tray.map((id) => m.works[id].maker === -1);
  return { maker, work, tray, all: maker.every(Boolean) && work.every(Boolean) };
}

export const STREAK_LINES: Record<number, string> = {
  3: "Three in a row, dear. The lamp burns brighter for a steady hand: double points.",
  6: "Six! Triple points now. I shall have to promote you.",
  10: "Ten without a slip. Even the Keeper of Prints never managed that.",
  15: "Fifteen. I am quite speechless, and I am never speechless.",
};
export const MISS_LINES = ["Ah. Back to the drawer with that one.", "Close, but the ink says otherwise.", "Never mind. Every archivist misfiles a folio now and then.", "Look at the company it keeps, dear."];


/** What every room of the Home receives from the shell. */
export interface Ctx {
  compact: boolean;
  /** the room is on screen and no dialog is open: clocks may run */
  active: boolean;
  progress: Progress;
  perks: Set<PerkId>;
  settings: Settings;
  flash: (ok: boolean, text: string) => void;
  say: (text: string) => void;
  /** speech bubble Miss Wren is showing, if any */
  wrenSays: string | null;
  drag: DragApi;
  /** ends an expedition: the builder receives the latest progress and returns the new one plus the result card */
  finish: (build: (pr: Progress) => { pr: Progress; result: Result | null; note?: string }) => void;
  /** marks a one-time introduction as shown */
  markSeen: (id: string) => void;
  sound: (name: SoundName) => void;
}

export type SoundName = "place" | "right" | "wrong" | "seal" | "chime" | "piece" | "page";

export interface DragApi {
  /** begin a desktop drag; `key` identifies the dragged thing, `onDrop` receives the data-drop value under the pointer */
  start: (e: React.PointerEvent, key: string, label: string, onDrop: (target: string) => void) => void;
  /** data-drop value currently under the pointer */
  over: string | null;
  /** key of the thing being dragged, once it has moved */
  dragging: string | null;
  /** true for the click that ends a drag, so it is not also treated as a click */
  justDropped: () => boolean;
}
