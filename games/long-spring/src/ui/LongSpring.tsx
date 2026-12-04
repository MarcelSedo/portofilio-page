"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent } from "react";
import { BIOMES, BOUGHS, GEAR, activeGear, equipOf, isMountGear, ENDLESS, EXTREME, MONSTERS, type MonsterId, MOUNTS, RIDERS, SPELLS, SWATCHES, TUNE, type Look, type Mount, type Rider } from "../config";
import { Game, SKILL_INFO, SKILL_OF, heroPreview, type GameEvent, type Hud, type Mode, type Skill } from "../game";
import { freshSave, loadSave, missionAt, writeSave, type Save, type Settings, type Stats } from "../meta";
import { setSound, setSoundVolume } from "../sound";
import { setMusic, setMusicDanger, setMusicLand, setMusicMood, setMusicVolume } from "../music";
import { STUDIO_LOGO } from "../studio-logo";
import { MONSTER_BOX, iconUrls, monsterFrames, type IconId, type Spr } from "../sprites";
import "../styles/long-spring.css";
import { Divider, Ornament } from "./Ornament";
import { CelticBackdrop } from "./CelticBackdrop";
import { Knot } from "./Knot";
import { GearIcon } from "./GearIcon";
import { Tip } from "./Tip";
import { pickVoice } from "../voice";
import { BookPlayer, BookStill, BookTitle } from "./BookPlayer";
import { PROLOGUE, bookOf, titleBook } from "../book/books";
import { CHAPTERS, CROSSROADS, ENDING, ENDINGS, HEROINE, CHILD, earthPath, endingOf, type EndingId, type Face, LAND_CHAPTERS, MEMORIES, NEED, RULES, memoryPic, memoryPicFallback, mistOf, verseOf, type ChapterRule } from "../story";

export type LongSpringProps = { exitHref?: string; exitLabel?: string };

type Screen = "title" | "begin" | "credits" | "rider" | "bestiary" | "help" | "settings" | "prologue" | "book" | "play" | "over" | "forge";
type Result = {
  win: boolean; cause: string; metres: number; score: number; stats: Stats; best: boolean; missions: string[]; word: boolean;
  mode: Mode; land: number; reborn: number; memories: number[]; together?: boolean; ending?: EndingId; souls?: number; faces?: Record<number, Face>;
};
type Act = "left" | "right" | "up" | "down" | "aim" | "sword" | "trap" | "ability" | "rune";

/** the epilogue's first line: what the land is like on the last road */
const EPI_LINE: Record<EndingId, string> = {
  together: "The land is green again. The people of the glens come out to sing and dance along the way, and at the end of it someone is waiting.",
  alone: "The trees are in blossom, and her green ribbons hang in them. Listen: a child laughing, in the wind.",
  strangers: "The ways part and meet again, like rivers at the sea. Behind you, something dark keeps pace.",
  limbo: "The land stays grey. Behind you the dark spreads; do not look back, and ride on.",
};
/** the little sign in the corner of a forge card: which kind of thing it is */
const GROUP_ICON = { Bow: "bowTwin", Sword: "blade1", Trap: "trapLong", Rune: "runeFire", Mount: "shoe" } as const;
const KEYS: Record<string, Act> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  Space: "aim", KeyX: "sword", KeyK: "sword", KeyZ: "trap", KeyJ: "trap", KeyC: "ability", KeyL: "ability", ShiftLeft: "ability", ShiftRight: "ability", KeyR: "rune", KeyE: "rune",
};

const fmt = (n: number) => Math.floor(n).toLocaleString("en-GB");
const km = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km` : `${Math.floor(m)} m`);
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** four corners pointing out (go full screen) or in (leave it) */
const LAMP_NAMES: Record<string, string> = { green: "red campion", gold: "primrose", blue: "bluebell" };
/** what the story has given back so far: each of the first six memories, won at least in part, gives one skill */
const learnedOf = (s: { thirds: number[] }): Skill[] => SKILL_OF.filter((_, i) => (s.thirds[i] ?? 0) > 0);
const skillThirdsOf = (s: { thirds: number[] }) => Object.fromEntries(SKILL_OF.map((k, i) => [k, s.thirds[i] ?? 0])) as Partial<Record<Skill, number>>;
/** the hunt, the riders and the forge open once all six skills are back: the sixth chapter won */
const ALL_SKILLS_AT = SKILL_OF.length - 1;
/** everything she ever remembered, also from a story begun again: what the endless ride, the hunt and the creatures go by */
const everOf = (s: { thirds: number[]; skillsEver?: string[] }): Skill[] => SKILL_OF.filter((k) => learnedOf(s).includes(k) || (s.skillsEver ?? []).includes(k));
const allSkills = (s: { thirds: number[]; skillsEver?: string[] }) => everOf(s).length >= SKILL_OF.length || (s.thirds[ALL_SKILLS_AT] ?? 0) > 0;

function FsIcon({ on }: { on: boolean }) {
  const d = on
    ? "M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"
    : "M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const choiceOf = (s: Save) => ({ rider: RIDERS.find((r) => r.id === s.rider)!, mount: MOUNTS.find((m) => m.id === s.mount)!, look: s.looks[s.rider] });
/** the mission is always Brigid (the dryad), on whichever mount you have chosen */
/** the mission is always Brigid on her elk, whatever rides the endless road */
const brigidOf = (s: Save) => ({ rider: RIDERS.find((r) => r.id === "dryad")!, mount: MOUNTS.find((m) => m.id === "elk")!, look: s.looks.dryad });
/** the endless ride is always painted as the second land: dark, with green coming through, and the rain */
/** the open ride and the hunt begin in Deep Green: green enough to be a pleasure, with the rot in patches */
const endlessLand = (_s: Save) => 2;

/** An animated picture of a rider on her mount, at the screen's resolution. */
function Preview({ rider, mount, look, calm, height, label, locked }: { rider: Rider; mount: Mount; look: Look; calm: boolean; height: number; label: string; locked?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const S = (height / 140) * Math.min(window.devicePixelRatio || 1, 2.5);
    const choice = { rider, mount, look };
    let f = 0;
    const frames: Spr[] = heroPreview(choice, null, 0, c, S);
    if (calm) return;
    const id = setInterval(() => heroPreview(choice, frames, ++f, c, S), 85);
    return () => clearInterval(id);
  }, [rider, mount, look, calm, height]);
  return (
    <canvas
      ref={ref}
      className={`ls-preview${locked ? " is-locked" : ""}`}
      style={{ height, width: (height * 84) / 140 }}
      role="img"
      aria-label={label}
    />
  );
}

/**
 * A memory's picture: in the dark until it is reached; then grey, with the colour coming back a third at a time
 * from the middle out (`thirds` 0–3)
 */
/** a face's own picture may not be drawn yet: then the memory's usual picture stands in (tinted, for the land's face) */
function useFacePic(i: number, face?: Face) {
  const [miss, setMiss] = useState<string | null>(null);
  const want = memoryPic(i, face);
  const src = miss === want ? memoryPicFallback(i) : want;
  return { src, stand: miss === want && face === "land", onError: () => setMiss(want) };
}
function MemPic({ i, state, thirds, frac, face, outline }: { i: number; state: "missing" | "mist" | "clear"; thirds?: number; frac?: number; face?: Face; outline?: boolean }) {
  const t = thirds ?? (state === "clear" ? 3 : 0);
  const { src, stand, onError } = useFacePic(i, face);
  if (state === "missing" || outline)
    return (
      <span className={`ls-mempic is-missing${outline ? " is-outline" : ""}`} aria-hidden="true">
        <img src={src} alt="" draggable={false} loading="lazy" decoding="async" onError={onError} />
      </span>
    );
  return (
    <span className={`ls-mempic is-thirds is-t${t}${stand ? " is-landface" : ""}`} aria-hidden="true">
      <img src={src} alt="" draggable={false} loading="lazy" decoding="async" className="is-grey" onError={onError} />
      <img
        src={src}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        className="is-col"
        style={frac !== undefined ? { clipPath: `circle(${frac >= 0.999 ? 75 : Math.round(frac * 60)}% at 50% 50%)` } : undefined}
      />
    </span>
  );
}
/** a poem as far as it has come back: whole at three thirds, otherwise some lines are still missing */
function partOf(text: string, thirds: number) {
  if (thirds >= 3) return text;
  const lines = text.split("\n");
  const keep = Math.ceil((lines.length * thirds) / 3);
  return lines.map((l, k) => (k < keep || !l.trim() ? l : "· · ·")).join("\n");
}

/** what each chapter asks, in one line, under its picture */
const TASKS: Record<ChapterRule | "plain", string> = {
  ribbon: "Follow the ribbon's glowing path. Stay close to it most of the way, and the memory comes back whole.",
  dance: "The trees dance to the drum, and you count the beats with them: dodge them and everything else. Every crash tears a piece of the memory away; three, and it is lost.",
  count: "Three small lights follow you. Only the monsters can take them: keep them off. A crash costs you a heart, never a light.",
  plain: "Ride to the place where it happened.",
  quiet: "A graveyard: no weapons here, the land keeps them. Something still hunts you: only outride it. Twelve candles stand on the graves along the way; ride past them to light them.",
  flee: "Night, and the house left behind. More of them hunt you than ever before: outride them. Every crash tears a piece of the memory away; three, and it is lost.",
  trap: "Something follows the cup. Catch five in your root traps (Z): lay one when it is right behind you. The road goes on until it is done.",
  bloom: "Black cores beat in the rot on the way. Ride through one while it is open and glowing green, and spring spreads out of it: ten of them. Two close together, and the spring runs on into the second.",
  rescue: "Goats, cows and piglets stand penned by the road. Ride up to the gate: a ring closes on its rope knot. Press X just as the ring lies on the knot, and the rope is cut and they run free. Too soon or too late, and the blade glances off. Three pens; later ones are tied twice.",
  give: "A graveyard: no weapons here, the land keeps them. Something still hunts you: only outride it. People sit among the graves, the rot in them: give a heart to six of them by riding into their ring. Each gives you a heart back.",
  rune: "Rune-stones stand on the way: ride through one, cast it (R), three times.",
  ward: "The sky is wrong, and the houses are full of what were men. Runes lie glowing in the grass: ride over their lights in order, the pulsing one next. Miss one, or take one out of turn, and the rune goes out. Four runes.",
  fight: "Bring down six of the hunt: arrows, the sword (X), traps, and the runes: ride through a rune-stone, then R and the arrow it shows. The road goes on until it is done.",
  herd: "The sheep are scattered over the hill, and his eyes are on them. Round up fourteen: ride into each one. They dodge and run from you; the longer you chase, the more tired they get.",
  wreath: "Weave her a wreath of twelve flowers. The column on the right shows the order: ride into the flower that glows there. A wrong colour, and the wreath comes undone.",
};
/** every memory of the story whole (all three thirds of all twelve) */
const soulSign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
/** what chapter i asks, in words */
const taskOf = (i: number) => {
  const M = MEMORIES[i];
  if (M.last) return "The last ride. The Colossus hunts you down the ribbon's road: it never lets you go, so keep ahead of it and stay near the ribbon, at least half of the way. At the great apple tree, it ends.";
  if (M.rule === "fight" && M.by === "arrow") return `Bring down ${M.need ?? 5} of the hunt with the bow: hold Space, let go when the line points at one. Only what the bow brings down counts. The road goes on until it is done.`;
  if (M.rule === "fight" && M.need && M.need !== 6) return `Bring down ${M.need} of the hunt, by any means. The road goes on until it is done.`;
  if (M.rule === "bloom" && M.need) return `Black cores beat in the rot on the way. Ride through ${M.need} of them while they are open, and spring spreads out of them.`;
  return TASKS[M.rule ?? "plain"];
};
/** what a missed stretch of a counting chapter says on the card */
const MISS: Partial<Record<ChapterRule, string>> = {
  quiet: "the quiet was broken", herd: "the sheep got away", wreath: "the wreath came undone", trap: "nothing was caught", bloom: "the rot stayed", rescue: "the gates stayed shut", give: "no heart was given", rune: "no rune was cast", ward: "the runes went out", fight: "they got away",
};
/** a small picture of what to do */
function TaskPic({ rule }: { rule?: ChapterRule }) {
  return (
    <svg className="ls-taskpic" viewBox="0 0 80 60" aria-hidden="true">
      {rule === "ribbon" ? (
        <>
          <path d="M40 58 C20 44 62 32 40 18 C28 10 46 4 44 0" fill="none" stroke="rgba(120,255,140,0.35)" strokeWidth="12" strokeLinecap="round" />
          <path d="M40 58 C20 44 62 32 40 18 C28 10 46 4 44 0" fill="none" stroke="#e6ffe0" strokeWidth="2" strokeDasharray="2 6" />
          <path d="M44 6 q6 4 2 10 q-4 6 4 10" fill="none" stroke="#2bbf6a" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="40" cy="52" rx="10" ry="3.5" fill="none" stroke="#bfffbf" strokeWidth="1.5" />
          <circle cx="40" cy="48" r="4" fill="#fff4d8" />
        </>
      ) : rule === "dance" ? (
        <>
          <ellipse cx="40" cy="50" rx="30" ry="8" fill="none" stroke="rgba(255,220,150,0.6)" strokeWidth="2" />
          <rect x="20" y="22" width="5" height="22" fill="#6a4a2e" />
          <circle cx="22.5" cy="20" r="10" fill="#4a7a3a" />
          <ellipse cx="54" cy="45" rx="9" ry="3.5" fill="rgba(255,230,170,0.25)" stroke="#ffe6aa" strokeDasharray="2 2" />
          <path d="M32 30 h18 m-5 -4 l5 4 l-5 4" fill="none" stroke="#ffe6aa" strokeWidth="2" />
        </>
      ) : rule === "count" ? (
        <>
          <circle cx="40" cy="12" r="5" fill="#fff4d8" />
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <circle cx={40} cy={26 + k * 11} r={6} fill="rgba(255,220,150,0.35)" />
              <circle cx={40} cy={26 + k * 11} r={2.5} fill="#fff4d8" />
            </g>
          ))}
          <path d="M10 56 l8 -8 m0 0 l-3 1 m3 -1 l-1 3" stroke="#ff8080" strokeWidth="2" fill="none" />
        </>
      ) : rule === "herd" ? (
        <>
          {[[22, 40], [44, 30], [60, 46], [34, 18]].map(([x, y], k) => (
            <g key={k}>
              <ellipse cx={x} cy={y} rx={8} ry={5} fill="#f4efe2" stroke="#17130e" strokeWidth="1.2" />
              <ellipse cx={x + 8} cy={y - 2} rx={2.6} ry={3.2} fill="#2a2420" />
            </g>
          ))}
          <path d="M16 54 q6 -6 12 0 q6 6 12 0" fill="none" stroke="#fff4d8" strokeWidth="1.5" strokeDasharray="2 4" />
        </>
      ) : rule === "wreath" ? (
        <>
          <circle cx="32" cy="30" r="16" fill="none" stroke="#3a7a2a" strokeWidth="3" />
          {["#e8435a", "#ffe46a", "#5a8af0", "#ffffff", "#c070e0", "#ff9a2a"].map((c, k) => {
            const a = (k / 6) * Math.PI * 2;
            return <circle key={k} cx={32 + Math.cos(a) * 16} cy={30 + Math.sin(a) * 16} r={4} fill={c} stroke="#17130e" strokeWidth="1" />;
          })}
          <rect x="60" y="6" width="14" height="48" rx="5" fill="rgba(14,20,14,0.8)" stroke="#ffe48c" strokeWidth="1.2" />
          {["#e8435a", "#5a8af0", "#ffe46a"].map((c, k) => <circle key={k} cx={67} cy={16 + k * 14} r={4} fill={c} />)}
        </>
      ) : rule === "ward" ? (
        <>
          <ellipse cx="40" cy="32" rx="34" ry="17" fill="none" stroke="rgba(125,255,106,0.55)" strokeWidth="2" />
          <path d="M40 32 q-8 -6 0 -11 a6 4 0 1 1 8 5" fill="none" stroke="rgba(125,255,106,0.55)" strokeWidth="2" />
          <path d="M40 32 q12 0 13 7 a6 4 0 1 1 -10 3" fill="none" stroke="rgba(125,255,106,0.55)" strokeWidth="2" />
          <path d="M40 32 q-4 8 -13 6 a6 4 0 1 1 3 -9" fill="none" stroke="rgba(125,255,106,0.55)" strokeWidth="2" />
          <path d="M34 14 L46 22 L32 32" fill="none" stroke="#f0fff0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {[[34, 14], [46, 22], [32, 32]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3} fill="#eaffee" stroke="#17130e" strokeWidth="0.8" />)}
          <circle cx="48" cy="42" r="4.2" fill="#7dff6a" stroke="#17130e" strokeWidth="0.8" />
          <circle cx="34" cy="50" r="2.6" fill="#4a7a4a" stroke="#17130e" strokeWidth="0.8" />
        </>
      ) : rule === "rescue" ? (
        <>
          <ellipse cx="34" cy="34" rx="28" ry="15" fill="#5a8a3e" stroke="#a8844e" strokeWidth="3" strokeDasharray="7 3" />
          <ellipse cx="26" cy="32" rx="6" ry="3.6" fill="#d8cfc0" stroke="#17130e" strokeWidth="0.9" />
          <ellipse cx="40" cy="36" rx="7" ry="4" fill="#a8643a" stroke="#17130e" strokeWidth="0.9" />
          <ellipse cx="30" cy="42" rx="4" ry="2.6" fill="#f0a8a8" stroke="#17130e" strokeWidth="0.9" />
          <circle cx="62" cy="34" r="9" fill="none" stroke="#fff4a0" strokeWidth="1.8" />
          <circle cx="62" cy="34" r="3" fill="#e8d8a0" />
          <rect x="66" y="46" width="12" height="11" rx="2.5" fill="#17130e" stroke="#fff4a0" strokeWidth="1" />
          <text x="72" y="54.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff4a0" fontFamily="system-ui, sans-serif">X</text>
        </>
      ) : rule === "bloom" ? (
        <>
          <ellipse cx="40" cy="32" rx="34" ry="22" fill="#3b3a35" />
          <ellipse cx="40" cy="32" rx="20" ry="13" fill="#5a8a3e" stroke="#d8ffc8" strokeWidth="1.6" />
          <ellipse cx="40" cy="32" rx="6" ry="4" fill="#7dff6a" stroke="#17130e" strokeWidth="0.9" />
          <ellipse cx="40" cy="32" rx="10" ry="6.5" fill="none" stroke="#7dff4f" strokeWidth="1" strokeDasharray="2 2" />
          <path d="M60 14 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#f4efe2" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <path d="M40 52 C10 32 18 10 32 14 C36 15 39 18 40 22 C41 18 44 15 48 14 C62 10 70 32 40 52 Z" fill="#ff6a80" stroke="#fff4d8" strokeWidth="1.5" />
      )}
    </svg>
  );
}

/** the kingdom: the road of her life, from the hall to the sea, and the twelve places on it */
const MAP_PTS: [number, number][] = [
  [58, 46], [104, 66], [196, 74], [238, 58], [272, 94], [246, 130], [204, 150], [160, 138], [116, 160], [80, 196], [176, 236], [226, 248],
];
/** which little sign each of the twelve places wears */
const MAP_ICON = [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13];
/** a little scattered forest for each land: where its trees stand (deterministic) */
function grove(x0: number, y0: number, x1: number, y1: number, n: number, seed: number) {
  const out: [number, number][] = [];
  let r = seed;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < n; k++) out.push([x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)]);
  return out.sort((a, b) => a[1] - b[1]);
}
const DEAD = grove(18, 24, 176, 104, 26, 7);
const GREYWOOD = grove(196, 22, 286, 146, 18, 11);
const DEEPWOOD = grove(18, 112, 196, 186, 24, 23);
const BLOOMWOOD = grove(18, 192, 196, 268, 20, 31);
/** the little sign of each place on the map */
function placeIcon(k: number, x: number, y: number) {
  const s = { stroke: "#16120c", strokeWidth: 1 };
  switch (k) {
    case 0: return <path d={`M${x - 9} ${y - 6} q4 -6 8 0 q4 6 8 0`} fill="none" stroke="#2bbf6a" strokeWidth="2" />;
    case 1: return <path d={`M${x - 8} ${y - 4} q8 -16 16 0`} fill="none" stroke="#7a5a3a" strokeWidth="2.4" />;
    case 2: return <rect x={x - 4} y={y - 14} width="8" height="9" rx="4" fill="#8a5a2a" {...s} />;
    case 3: return <path d={`M${x} ${y - 16} v10 M${x - 3} ${y - 13} h6`} stroke="#d8ccb0" strokeWidth="1.6" />;
    case 4: return <path d={`M${x - 4} ${y - 14} h8 l-1 7 h-6 z`} fill="#2a2030" {...s} />;
    case 5: return <ellipse cx={x} cy={y - 10} rx="4" ry="2" fill="#ff9ac0" />;
    case 6: return <ellipse cx={x} cy={y - 10} rx="5" ry="2.4" fill="#0a0606" stroke="#a8202a" strokeWidth="1" />;
    case 7: return <path d={`M${x - 5} ${y - 12} l2 4 l2 -4 l2 4 l2 -4`} fill="none" stroke="#f0e8d8" strokeWidth="1.4" />;
    case 8: return <path d={`M${x - 5} ${y - 6} l2 -9 l3 4 l3 -6 l2 11 z`} fill="#3a1a1a" {...s} />;
    case 9: return <path d={`M${x - 8} ${y - 8} h16`} stroke="#9a9a8a" strokeWidth="3" />;
    case 10: return <path d={`M${x - 4} ${y - 16} h8 v10 h-8 z`} fill="#3a6aa8" {...s} />;
    case 11: return <path d={`M${x - 9} ${y - 7} q5 -7 8 0 m2 0 q4 -7 8 0`} fill="none" stroke="#b8b0a0" strokeWidth="2" />;
    case 12: return <path d={`M${x - 8} ${y - 6} q4 -4 8 0 q4 4 8 0`} fill="none" stroke="#7ac0e8" strokeWidth="2" />;
    default: return <circle cx={x} cy={y - 11} r="5" fill="#ffb0d0" stroke="#5a8a3a" strokeWidth="1.5" />;
  }
}
function KingdomMap({ thirds, at, light, reached, onPick }: { thirds: number[]; at: number; light: number; reached: number[]; onPick: (i: number) => void }) {
  const road = MAP_PTS.map(([x, y], k) => {
    if (!k) return `M${x} ${y}`;
    const [px, py] = MAP_PTS[k - 1];
    return `Q${(px + x) / 2 + (k % 2 ? 8 : -8)} ${(py + y) / 2 + (k % 2 ? -6 : 6)} ${x} ${y}`;
  }).join(" ");
  const ink = "#2a2016";
  // an engraved tree: a dead one, a conifer, or a round one with a shaded side
  const tree = (x: number, y: number, kind: "dead" | "pine" | "round" | "bloom", k: number) => {
    if (kind === "dead")
      return <path key={k} d={`M${x} ${y} v-8 m0 3 l-3 -3 m3 1 l3 -4 m-3 0 v-2`} stroke="#5a4c3a" strokeWidth="0.9" fill="none" />;
    if (kind === "pine")
      return (
        <g key={k}>
          <path d={`M${x} ${y - 10} l4 8 h-8 z`} fill="#6a7458" stroke={ink} strokeWidth="0.5" />
          <path d={`M${x} ${y - 10} l4 8 h-4 z`} fill="#4a5440" />
        </g>
      );
    return (
      <g key={k}>
        <line x1={x} y1={y} x2={x} y2={y - 3} stroke={ink} strokeWidth="0.8" />
        <circle cx={x} cy={y - 6} r="3.6" fill={kind === "bloom" && k % 3 === 0 ? "#e8b8c8" : kind === "bloom" ? "#7ab25a" : "#3a6a3e"} stroke={ink} strokeWidth="0.5" />
        <path d={`M${x + 0.6} ${y - 9.4} a3.6 3.6 0 0 1 0 7`} fill="rgba(0,0,0,0.25)" />
      </g>
    );
  };
  return (
    <svg className="ls-map" viewBox="0 0 300 280" role="group" aria-label={`The road of her life, from the hall to the sea: ${thirds.filter((t) => t >= 3).length} of ${MEMORIES.length} places remembered whole. Choose a place to read its memory.`}>
      <defs>
        <radialGradient id="ls-paper" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#d8c9a2" />
          <stop offset="0.75" stopColor="#bba77a" />
          <stop offset="1" stopColor="#8a7650" />
        </radialGradient>
        <filter id="ls-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.15  0 0 0 0 0.08  0 0 0 0.22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <pattern id="ls-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#3a2e1e" strokeWidth="0.6" strokeOpacity="0.5" />
        </pattern>
      </defs>
      <rect x="2" y="2" width="296" height="276" rx="6" fill="#1a140c" />
      <rect x="8" y="8" width="284" height="264" rx="3" fill="url(#ls-paper)" />
      <rect x="8" y="8" width="284" height="264" rx="3" fill="#000" filter="url(#ls-grain)" />
      {/* the rot round the hall: a dark wash, hatched */}
      <path d="M12 12 H178 Q190 60 170 104 Q120 116 12 110 Z" fill="#4a3e30" fillOpacity="0.45" />
      <path d="M12 12 H178 Q190 60 170 104 Q120 116 12 110 Z" fill="url(#ls-hatch)" />
      {/* the grey hills and their mines */}
      {[[212, 34], [244, 26], [270, 44], [226, 96], [262, 112]].map(([x, y], k) => (
        <g key={`h${k}`}>
          <path d={`M${x - 18} ${y + 10} Q${x - 6} ${y - 12} ${x} ${y - 12} Q${x + 6} ${y - 12} ${x + 18} ${y + 10}`} fill="#a89a7a" stroke={ink} strokeWidth="0.8" />
          <path d={`M${x} ${y - 12} Q${x + 6} ${y - 12} ${x + 18} ${y + 10} L${x + 4} ${y + 10} Z`} fill="url(#ls-hatch)" />
          {k % 2 === 0 && <path d={`M${x - 3} ${y + 10} v-4 a3 3 0 0 1 6 0 v4 Z`} fill={ink} />}
        </g>
      ))}
      {/* the deep wood, under a red sky */}
      <path d="M12 112 Q100 120 172 110 Q196 150 178 186 Q100 196 12 190 Z" fill="#6a2a20" fillOpacity="0.1" />
      {/* the sea, with its waves, and the ravine */}
      <path d="M190 272 Q214 250 250 252 Q276 246 292 236 V272 Z" fill="#5a8aa0" stroke={ink} strokeWidth="0.8" />
      {[0, 1, 2].map((k) => (
        <path key={`w${k}`} d={`M${206 + k * 26} ${264 - k * 4} q4 -3 8 0 q4 3 8 0`} fill="none" stroke="#e8f0f0" strokeWidth="0.8" />
      ))}
      <path d="M150 196 Q172 214 158 236 Q148 256 178 268" fill="none" stroke="#4a7a90" strokeWidth="2.2" />
      <path d="M150 196 Q172 214 158 236 Q148 256 178 268" fill="none" stroke="#a8d0e0" strokeWidth="0.7" />
      <path d="M44 244 l10 -6 l-3 8 l12 -5 l-4 9" fill="none" stroke={ink} strokeWidth="1.4" />
      {DEAD.map(([x, y], k) => tree(x, y, "dead", k))}
      {GREYWOOD.map(([x, y], k) => tree(x, y, "pine", 100 + k))}
      {DEEPWOOD.map(([x, y], k) => tree(x, y, "round", 200 + k))}
      {BLOOMWOOD.map(([x, y], k) => tree(x, y, "bloom", 300 + k))}
      {/* the names of the four lands */}
      {[["The Rot", 44, 100], ["First Green", 258, 160], ["Deep Green", 50, 140], ["Bloom", 108, 266]].map(([n, x, y]) => (
        <text key={n as string} x={x as number} y={y as number} fill="#3a2a18" fontSize="10" fontFamily='"LS Uncial", Georgia, serif' textAnchor="middle" opacity="0.85">
          {n}
        </text>
      ))}
      {/* the road of her life, as a dotted ink line */}
      <path d={road} fill="none" stroke="#f4ead0" strokeWidth="3.4" strokeLinecap="round" opacity="0.6" />
      <path d={road} fill="none" stroke="#5a3a1a" strokeWidth="1.4" strokeDasharray="3 3" strokeLinecap="round" />
      {MAP_PTS.map(([x, y], k) => placeIcon(MAP_ICON[k], x, y))}
      {/* the people she gave a heart to: small lights along the road */}
      {Array.from({ length: Math.min(40, light) }, (_, k) => {
        const [x, y] = MAP_PTS[k % MAP_PTS.length];
        return <circle key={`l${k}`} cx={x + Math.cos(k * 2.4) * 15} cy={y + Math.sin(k * 2.4) * 12} r={1.5} fill="#fff8d0" stroke="#c9a24a" strokeWidth="0.4" />;
      })}
      {MAP_PTS.map(([x, y], k) => {
        const t = thirds[k] ?? 0;
        const known = reached.includes(k);
        const gem = t >= 3 ? "#3aa84a" : t > 0 ? "#d8a82a" : known ? "#8a8278" : "#5a5248";
        const label = `${k + 1}. ${known ? MEMORIES[k].title : "not reached yet"}${known ? (t >= 3 ? ", whole" : `, ${t} of 3 in colour`) : ""}`;
        return (
          <g
            key={`p${k}`}
            className={`ls-map-pt${known ? " is-known" : ""}`}
            role={known ? "button" : undefined}
            tabIndex={known ? 0 : undefined}
            aria-label={label}
            onClick={known ? () => onPick(k) : undefined}
            onKeyDown={known ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(k)) : undefined}
          >
            <title>{label}</title>
            <circle cx={x} cy={y} r={11} fill="transparent" />
            {k === at && <circle cx={x} cy={y} r={9} fill="none" stroke="#8a2a1a" strokeWidth="1.2" strokeDasharray="2 2" />}
            <circle cx={x} cy={y} r={5.4} fill="#c9a24a" stroke={ink} strokeWidth="1" />
            <circle cx={x} cy={y} r={3.2} fill={gem} />
            <text x={x + (k === 5 || k === 4 ? -9 : 8)} y={y + 3} fontSize="6.5" fontFamily="Georgia, serif" fill={ink} textAnchor={k === 5 || k === 4 ? "end" : "start"}>
              {k + 1}
            </text>
          </g>
        );
      })}
      {/* a compass, and the corners */}
      <g transform="translate(266 200)">
        <circle r="13" fill="none" stroke={ink} strokeWidth="0.7" />
        <path d="M0 -15 L3 0 L0 15 L-3 0 Z" fill={ink} />
        <path d="M-15 0 L0 3 L15 0 L0 -3 Z" fill="#8a7650" stroke={ink} strokeWidth="0.5" />
        <text y="-17" fontSize="7" textAnchor="middle" fill={ink} fontFamily="Georgia, serif">N</text>
      </g>
      {[[14, 14], [286, 14], [14, 266], [286, 266]].map(([x, y], k) => (
        <g key={`c${k}`} transform={`translate(${x} ${y})`}>
          <circle r="5" fill="none" stroke="#c9a24a" strokeWidth="1.4" />
          <path d="M-5 0 a5 5 0 0 0 5 -5 a5 5 0 0 0 5 5 a5 5 0 0 0 -5 5 a5 5 0 0 0 -5 -5" fill="none" stroke="#c9a24a" strokeWidth="1" />
        </g>
      ))}
      <rect x="8" y="8" width="284" height="264" rx="3" fill="none" stroke="#c9a24a" strokeWidth="2" />
      <text x="58" y="30" fill={ink} fontSize="8" fontFamily="Georgia, serif" fontStyle="italic" textAnchor="middle">the hall</text>
      <text x="248" y="246" fill={ink} fontSize="8" fontFamily="Georgia, serif" fontStyle="italic" textAnchor="middle">the sea</text>
    </svg>
  );
}

function Recite({ title, text }: { title: string; text: string }) {
  const [on, setOn] = useState(false);
  const [can, setCan] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setCan(true);
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, [text]);
  if (!can) return null;
  const go = () => {
    const sy = window.speechSynthesis;
    sy.cancel();
    if (on) return setOn(false);
    const lines = [title, ...text.split("\n")].map((l) => l.trim()).filter(Boolean);
    const voice = pickVoice();
    lines.forEach((l, k) => {
      const u = new SpeechSynthesisUtterance(l);
      u.rate = 0.78;
      u.pitch = 1.04;
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else u.lang = "en-GB";
      if (k === lines.length - 1) u.onend = u.onerror = () => setOn(false);
      sy.speak(u);
    });
    setOn(true);
  };
  return (
    <button type="button" className="ls-chipbtn ls-recite" onClick={go} aria-pressed={on}>
      <span aria-hidden="true">{on ? "■" : "▶"}</span> {on ? "Stop reading" : "Read it aloud"}
    </button>
  );
}

/** A monster of the bestiary, alive on its page; one not met yet is only a shadow */
function BeastPic({ id, known, calm, height }: { id: MonsterId; known: boolean; calm: boolean; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = MONSTER_BOX[id];
  // each fills its frame: the small ones are not shrunk next to the Colossus
  const scale = Math.min(height / b.h, 156 / b.w);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = scale * dpr;
    const frames = monsterFrames(S, id);
    c.width = Math.ceil(b.w * S);
    c.height = Math.ceil(b.h * S);
    const g = c.getContext("2d")!;
    let f = 0;
    const paintIt = () => {
      g.clearRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "source-over";
      g.drawImage(frames[f % 4].c, 0, 0);
      if (!known) {
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#0b120d";
        g.fillRect(0, 0, c.width, c.height);
      }
    };
    paintIt();
    if (calm || !known) return;
    const t = setInterval(() => {
      f++;
      paintIt();
    }, 140);
    return () => clearInterval(t);
  }, [id, known, calm, scale, b.w, b.h]);
  return <canvas ref={ref} className="ls-beast-pic" style={{ width: b.w * scale, height: b.h * scale }} aria-hidden="true" />;
}

/** A row in the picker: ◀ value ▶, also worked by the arrow keys. */
function Spinner({ label, value, onPrev, onNext, children, rowKey }: { label: string; value: string; onPrev: () => void; onNext: () => void; children?: React.ReactNode; rowKey: string }) {
  const onKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") onPrev();
    else if (e.key === "ArrowRight") onNext();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const rows = [...document.querySelectorAll<HTMLElement>(".ls-spin .ls-spin-next")];
      const here = rows.findIndex((r) => r.closest(".ls-spin") === e.currentTarget);
      const to = rows[here + (e.key === "ArrowDown" ? 1 : -1)];
      to?.focus();
    } else return;
    e.preventDefault();
  };
  return (
    <div className="ls-spin" role="group" aria-label={label} onKeyDown={onKey} data-row={rowKey}>
      <span className="ls-spin-label">{label}</span>
      <button type="button" className="ls-spin-btn" onClick={onPrev} aria-label={`Previous ${label.toLowerCase()}`}>
        ◀
      </button>
      <span className="ls-spin-value" aria-live="polite">
        {children}
        {value}
      </span>
      <button type="button" className="ls-spin-btn ls-spin-next" onClick={onNext} aria-label={`Next ${label.toLowerCase()}`}>
        ▶
      </button>
    </div>
  );
}

function Bar({ label, value, text }: { label: string; value: number; text: string }) {
  return (
    <div className="ls-bar">
      <span>{label}</span>
      <span className="ls-bar-track" aria-hidden="true">
        <span style={{ width: `${Math.round(value * 100)}%` }} />
      </span>
      <span className="ls-bar-text">{text}</span>
    </div>
  );
}

/** The round × in the corner of every page that can be closed. */
function Close({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="ls-x" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </button>
  );
}

type Tab = { id: string; label: React.ReactNode; aria?: string; state?: "done" | "now" | "locked"; cls?: string; content: React.ReactNode };
/** Tabs (or, with `stepper`, the steps of a road): ← → move between them, as tabs should. */
function Tabs({ id, label, tabs, index, onIndex, stepper }: { id: string; label: string; tabs: Tab[]; index: number; onIndex: (i: number) => void; stepper?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const open = tabs.map((t, i) => (t.state === "locked" ? -1 : i)).filter((i) => i >= 0);
  const onKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    const at = open.indexOf(index);
    let to = -1;
    if (e.key === "ArrowRight") to = open[(at + 1) % open.length];
    else if (e.key === "ArrowLeft") to = open[(at - 1 + open.length) % open.length];
    else if (e.key === "Home") to = open[0];
    else if (e.key === "End") to = open[open.length - 1];
    else return;
    e.preventDefault();
    onIndex(to);
    refs.current[to]?.focus();
  };
  const cur = tabs[index] ?? tabs[0];
  return (
    <>
      <div className={stepper ? "ls-steps" : "ls-tabs"} role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-controls={`${id}-panel`}
            aria-selected={i === index}
            aria-disabled={t.state === "locked" || undefined}
            aria-label={t.aria}
            tabIndex={i === index ? 0 : -1}
            className={`${stepper ? "ls-step" : "ls-tab"}${i === index ? " is-on" : ""}${t.state ? ` is-${t.state}` : ""}${t.cls ? ` ${t.cls}` : ""}`}
            onClick={() => t.state !== "locked" && onIndex(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="ls-tabpanel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${cur.id}`}>
        {cur.content}
      </div>
    </>
  );
}

/** A small living tree for the cards: it grows when the card comes up. */
function Sapling({ big }: { big: boolean }) {
  return (
    <svg className="ls-sapling" viewBox="0 0 80 90" aria-hidden="true" focusable="false">
      <ellipse cx="40" cy="84" rx="22" ry="4" fill="rgba(0,0,0,0.35)" />
      <g className="ls-sapling-grow">
        <path d="M40 84 C39 70 41 58 40 44" stroke="#6a4226" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M40 58 C33 52 28 50 22 50 M40 52 C48 46 54 44 60 45" stroke="#6a4226" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <circle cx="40" cy="32" r={big ? 24 : 18} fill="#3f8f2c" />
        <circle cx="28" cy="40" r={big ? 15 : 11} fill="#5aa040" />
        <circle cx="53" cy="38" r={big ? 16 : 12} fill="#4a9a34" />
        <circle cx="42" cy="22" r={big ? 13 : 10} fill="#7ac04a" />
        <circle cx="33" cy="30" r="2.6" fill="#ffe46a" />
        <circle cx="50" cy="27" r="2.6" fill="#ff8ab0" />
        <circle cx="45" cy="42" r="2.4" fill="#ffffff" />
        {!big && <path d="M40 46 l-7 10 M40 46 l6 11" stroke="#d0303a" strokeWidth="2.4" strokeLinecap="round" />}
      </g>
    </svg>
  );
}

/** A touch stick: a ring with a knob that follows the thumb. It reports the offset from where the thumb came down. */
function Stick({ side, label, onDown, onMove, onUp }: {
  side: "left" | "right"; label: string;
  onDown?: () => void; onMove: (dx: number, dy: number) => void; onUp: () => void;
}) {
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);
  const RAD = 46;
  const end = () => {
    if (!origin.current) return;
    origin.current = null;
    setKnob(null);
    onUp();
  };
  return (
    <div
      className={`ls-stick is-${side}${knob ? " is-on" : ""}`}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, id: e.pointerId };
        onDown?.();
        const dx = e.clientX - origin.current.x;
        const dy = e.clientY - origin.current.y;
        setKnob({ x: dx, y: dy });
        onMove(dx, dy);
      }}
      onPointerMove={(e) => {
        const o = origin.current;
        if (!o || o.id !== e.pointerId) return;
        let dx = e.clientX - o.x;
        let dy = e.clientY - o.y;
        onMove(dx, dy);
        const d = Math.hypot(dx, dy);
        if (d > RAD) {
          dx = (dx / d) * RAD;
          dy = (dy / d) * RAD;
        }
        setKnob({ x: dx, y: dy });
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      {side === "left" ? (
        <>
          <span className="ls-stick-mark is-up">▲</span>
          <span className="ls-stick-mark is-down">▼</span>
          <span className="ls-stick-mark is-left">◀</span>
          <span className="ls-stick-mark is-right">▶</span>
        </>
      ) : (
        <span className="ls-stick-ring" />
      )}
      <span className="ls-stick-knob" style={knob ? { transform: `translate(${knob.x}px, ${knob.y}px)` } : undefined} />
      <span className="ls-stick-label">{label}</span>
    </div>
  );
}

type Moment = {
  village: string; kind: "village" | "glade"; names: string[]; gift?: string; giftId?: string; memory: number; clear: boolean; line?: string; key: number;
  hearts: number; souls: number; need: number;
};
/** what a memory is won back from, as the prologue explains it */
const PIECES = [
  { name: "The road", short: "twelve chapters", text: "From the hall where it began to the sea where it ended. Each chapter is a memory and a stretch of the road, and each is a little different: a ribbon to follow, trees that dance, penned beasts to cut free, runes to ride in the grass." },
  { name: "The colour", short: "a third at a time", text: "A chapter starts grey. Ride each third of it well and a third of its picture comes back in colour. At the end the place blooms, and the poem comes back as far as you won it." },
  { name: "The hearts", short: "yours to give", text: "Some stand by the road, half taken by the rot. Ride through their ring to give them one of your hearts, or ride on. Those you pass by turn, and come after you." },
];
/** the picture for each gift of the Named */
const GIFT_ICON: Record<string, IconId> = { sword: "sword", bow: "bow", traps: "trap", rune: "rune", heart: "heart", hound: "hound", raven: "raven", doe: "doe" };

export function LongSpring({ exitHref, exitLabel = "Back" }: LongSpringProps) {
  const [save, setSave] = useState<Save>(() => freshSave());
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<Screen>("title");
  const [sheetTab, setSheetTab] = useState<"gear" | "look">("gear");
  const [hud, setHud] = useState<Hud | null>(null);
  const [toast, setToast] = useState("");
  const [live, setLive] = useState("");
  const [paused, setPaused] = useState(false);
  const [swordCard, setSwordCard] = useState(false);
  const [banner, setBanner] = useState("");
  const [lesson, setLesson] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [tune, setTune] = useState(false);
  const [, setTuneTick] = useState(0);
  const [runId, setRunId] = useState(0);
  const [browse, setBrowse] = useState({ rider: 0, mount: 0 });
  const [icons, setIcons] = useState<Record<IconId, string> | null>(null);
  const [full, setFull] = useState(false);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [memoryCard, setMemoryCard] = useState<number | null>(null);
  /** a memory's painted book, played before its card */
  const [bookPlay, setBookPlay] = useState<number | null>(null);
  /** the memory on the card has come back clear (found a second time) */
  const [memClear, setMemClear] = useState(false);
  const [memThirds, setMemThirds] = useState(3);
  const [memFace, setMemFace] = useState<Face | undefined>(undefined);
  /** a crossroads: the world stopped, two ways, five seconds */
  const [choice, setChoice] = useState<{ memory: number; until: number } | null>(null);
  /** the first crossroads: a word on what the two ways are, while time is slow */
  const [forkHint, setForkHint] = useState(false);
  const [choiceLeft, setChoiceLeft] = useState(5);
  /** a big title over the play, for what changes the rules (no weapons) */
  const [headline, setHeadline] = useState<{ text: string; sub: string; key: number } | null>(null);
  const [memResults, setMemResults] = useState<string[]>([]);
  /** the grey picture shown as a chapter begins */
  const [introCard, setIntroCard] = useState<number | null>(null);
  /** the opening pictures: shown before the first ride of the story, or watched again from the menu */
  const [opening, setOpening] = useState<null | "ride" | "watch">(null);
  const prologueDone = useRef(false);
  /** a memory's book watched again from the Book of Memories */
  const [watchBook, setWatchBook] = useState<{ i: number; face?: Face } | null>(null);
  /** the skill the memory just played gave back: said at the end of its book */
  const [learnedNote, setLearnedNote] = useState<Skill | null>(null);
  const finishedAt = useRef(0);
  /** the end this story is heading for, as it stands */
  const endingNow = () => endingOf(earthPath(saveRef.current.faces ?? {}), !!saveRef.current.redeemed);
  const introOpen = useRef(false);
  const lostNote = useRef("");
  const epiEnding = useRef<EndingId>("together");
  const [weaponHint, setWeaponHint] = useState<{ arrows: number; swords: number; traps: number; rune: boolean } | null>(null);
  const [lostLine, setLostLine] = useState("");
  const introAt = useRef(0);
  const introBtn = useRef<HTMLButtonElement>(null);
  /** what the pause (or the end) dialog shows: its own buttons, the settings, or the book */
  const [view, setView] = useState<"main" | "settings" | "book" | "task">("main");
  const [bookTab, setBookTab] = useState(0);
  const [reading, setReading] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [helpTab, setHelpTab] = useState(0);
  /** the step of The First Morning, so the hud can point at what the lesson is about */
  const [tutStep, setTutStep] = useState(-1);
  /** the opening: 0 the studio, 1 the title, 2 over */
  const [intro, setIntro] = useState<0 | 1 | 2>(0);
  const momentAt = useRef(0);
  const momentBtn = useRef<HTMLButtonElement>(null);
  const screenRef = useRef<Screen>("title");
  const memHead = useRef<HTMLHeadingElement>(null);
  const viewHead = useRef<HTMLHeadingElement>(null);
  const fullOn = useRef(false);
  const nativeFull = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const saveRef = useRef(save);
  const runRef = useRef<{ missions: string[]; word: boolean; memories: number[] }>({ missions: [], word: false, memories: [] });
  const modeRef = useRef<Mode>("endless");
  const [mode, setMode] = useState<Mode>("endless");
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const pauseHead = useRef<HTMLHeadingElement>(null);
  const swordHead = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const s = loadSave();
    setSave(s);
    saveRef.current = s;
    setBrowse({ rider: RIDERS.findIndex((r) => r.id === s.rider), mount: MOUNTS.findIndex((m) => m.id === s.mount) });
    setLoaded(true);
    setSound(s.settings.sound);
    setSoundVolume(s.settings.soundVol);
    setMusicVolume(s.settings.musicVol);
    setMusic(false);
    setTune(new URLSearchParams(location.search).has("tune"));
    setIcons(iconUrls());
  }, []);

  // the opening: the studio, then the title; any key or click skips it, and lets the music begin
  useEffect(() => {
    if (!loaded) return;
    const calm = saveRef.current.settings.calm;
    const t1 = setTimeout(() => setIntro((i) => (i === 0 ? 1 : i)), calm ? 1000 : 2000);
    const t2 = setTimeout(() => setIntro(2), calm ? 2200 : 4600);
    const first = () => {
      if (saveRef.current.settings.music) setMusic(true);
      setIntro(2);
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
    window.addEventListener("pointerdown", first);
    window.addEventListener("keydown", first);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
  }, [loaded]);
  const finaleOn = !!hud?.finale;
  useEffect(() => {
    if (screen === "play") setMusicMood(finaleOn ? "finale" : "ride");
    else if (screen === "over") setMusicMood(result?.win ? "finale" : "death");
    else setMusicMood("menu");
  }, [screen, finaleOn, result]);

  /* ---------------- full screen ---------------- */

  // the browser's own full screen where there is one; otherwise (iPhone) the game simply covers the page
  const setFullscreen = useCallback((on: boolean) => {
    const el = rootRef.current as FsEl | null;
    const d = document as FsDoc;
    fullOn.current = on;
    setFull(on);
    if (on && el) {
      try {
        if (el.requestFullscreen) {
          nativeFull.current = true;
          el.requestFullscreen({ navigationUI: "hide" }).catch(() => {
            nativeFull.current = false;
          });
        } else if (el.webkitRequestFullscreen) {
          nativeFull.current = true;
          el.webkitRequestFullscreen();
        }
      } catch {
        nativeFull.current = false;
      }
    } else if (!on) {
      nativeFull.current = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (d.webkitFullscreenElement) d.webkitExitFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const d = document as FsDoc;
    // Esc or the browser's own button left full screen
    const changed = () => {
      if (!(document.fullscreenElement ?? d.webkitFullscreenElement) && nativeFull.current) {
        nativeFull.current = false;
        fullOn.current = false;
        setFull(false);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.code !== "KeyF" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      setFullscreen(!fullOn.current);
    };
    document.addEventListener("fullscreenchange", changed);
    document.addEventListener("webkitfullscreenchange", changed);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      document.removeEventListener("webkitfullscreenchange", changed);
      window.removeEventListener("keydown", key);
      if (fullOn.current) {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        document.documentElement.classList.remove("ls-lock");
      }
    };
  }, [setFullscreen]);

  useEffect(() => {
    document.documentElement.classList.toggle("ls-lock", full);
  }, [full]);

  const update = useCallback((fn: (s: Save) => Save) => {
    const next = fn(saveRef.current);
    saveRef.current = next;
    setSave(next);
    writeSave(next);
    return next;
  }, []);

  useEffect(() => {
    if (screen !== "play") headRef.current?.focus();
  }, [screen]);
  useEffect(() => {
    if (paused) pauseHead.current?.focus();
  }, [paused]);
  useEffect(() => {
    if (screen === "prologue" && !saveRef.current.prologueSeen) update((s) => ({ ...s, prologueSeen: true }));
  }, [screen, update]);
  useEffect(() => {
    if (swordCard) swordHead.current?.focus();
  }, [swordCard]);
  useEffect(() => {
    if (memoryCard !== null) memHead.current?.focus();
  }, [memoryCard]);
  useEffect(() => {
    if (view !== "main") viewHead.current?.focus();
    else if (paused) pauseHead.current?.focus();
    else if (screenRef.current === "over") headRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);
  useEffect(() => {
    screenRef.current = screen;
    setPage(0);
    setReading(null);
  }, [screen]);
  // Esc closes a page of the menu, as its × does
  useEffect(() => {
    if (screen === "play" || screen === "title" || (screen === "over" && view === "main")) return;
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      e.preventDefault();
      if (screen === "over") setView("main");
      else if (reading !== null) setReading(null);
      else if (screen === "prologue" && page > 0) setPage(page - 1);
      else setScreen(screen === "book" ? "begin" : "title");
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [screen, view, reading, page]);

  const holdUntil = useRef(0);
  const queue = useRef<string[]>([]);
  const show = useCallback((text: string, ms: number) => {
    setToast(text);
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => {
      setToast("");
      const next = queue.current.shift();
      if (next) {
        const t = Math.min(6500, 2600 + next.length * 35);
        holdUntil.current = Date.now() + t;
        show(next, t);
      }
    }, ms);
  }, []);
  const say = useCallback(
    (text: string, important = false) => {
      setLive(text);
      const busy = Date.now() < holdUntil.current;
      // important lines wait their turn and stay up; chatter never pushes them off (it still goes to screen readers)
      if (busy) {
        if (important && queue.current.length < 3) queue.current.push(text);
        return;
      }
      const ms = Math.min(6500, (important ? 2600 : 1600) + text.length * 35);
      if (important) holdUntil.current = Date.now() + ms;
      show(text, ms);
    },
    [show],
  );

  /* ---------------- the run ---------------- */

  const onEvent = useCallback(
    (e: GameEvent) => {
      const g = gameRef.current;
      if (e.type === "say") say(e.text, e.important);
      else if (e.type === "lesson") {
        setLesson(e.text);
        setLive(e.text);
      }
      else if (e.type === "mission") {
        const s = update((s) => {
          const open = [...s.open];
          runRef.current.missions.push(missionAt(open[e.slot]).text);
          open[e.slot] = s.nextMission;
          return { ...s, open, nextMission: s.nextMission + 1, multiplier: s.multiplier + 1 };
        });
        say(`Mission complete! Score multiplier ×${s.multiplier}.`);
        g?.setMissions(s.open.map(missionAt), s.multiplier);
      } else if (e.type === "biome") {
        const b = BIOMES[e.index];
        setBanner(b.banner);
        setLive(b.banner);
        setTimeout(() => setBanner(""), 3200);
        if (modeRef.current === "mission")
          update((s) => ({ ...s, furthestLand: Math.max(s.furthestLand, e.index), checkpoint: e.index }));
      } else if (e.type === "saved") {
        if (modeRef.current !== "mission") return;
        update((s) => ({
          ...s,
          named: [...s.named, ...e.names.map((n) => `${n}, of ${e.village}`)].slice(-400),
          soulsTotal: s.soulsTotal + e.size,
          memories: e.memory >= 0 && !e.clear && !s.memories.includes(e.memory) ? [...s.memories, e.memory] : s.memories,
          clear: e.memory >= 0 && e.clear && !s.clear.includes(e.memory) ? [...s.clear, e.memory] : s.clear,
        }));
        if (e.memory >= 0) runRef.current.memories.push(e.memory);
        if (e.line) setMoment((m) => (m && m.village === e.village ? { ...m, line: e.line } : m));
      } else if (e.type === "moment") {
        // the world holds still until the player rides on: a card says what the village gave
        momentAt.current = Date.now();
        setMoment({
          village: e.village, kind: e.kind === "glade" ? "glade" : "village", names: e.names, gift: e.gift, giftId: e.giftId, memory: e.memory,
          clear: e.clear, key: Date.now(), hearts: e.hearts, souls: e.souls, need: e.need,
        });
        const what =
          e.kind === "glade"
            ? `The glade is healed. No souls, and your heart stays.${e.gift ? ` A gift of the land: ${e.gift}.` : ""}${e.memory >= 0 ? (e.clear ? ` Memory ${e.memory + 1} comes back clear.` : ` Memory ${e.memory + 1} comes back.`) : ""}`
            : `${e.names.join(" and ")} of ${e.village} are saved: two souls, ${e.souls} of ${e.need}.`;
        setLive(`${what} Press Space or Enter to ride on.`);
      } else if (e.type === "chapter") {
        update((s) => ({ ...s, storyHearts: e.hearts, chapterAt: e.memory, memories: s.memories.includes(e.memory) ? s.memories : [...s.memories, e.memory] }));
        // the picture, grey, and what this chapter asks: the world waits until the player rides on
        introAt.current = Date.now();
        setIntroCard(e.memory);
        // nothing moves behind the card, not even the rain: the ride begins with Ride ▶
        introOpen.current = true;
        setLostLine(lostNote.current);
        lostNote.current = "";
        setTimeout(() => {
          if (introOpen.current) gameRef.current?.pause();
        }, 80);
      } else if (e.type === "piece") {
        const line = ["", "You begin to remember…", "More of it comes back to you", "It all comes back"][e.n] ?? "";
        setLive(line);
        // the last piece arrives with the finish words; no banner over them
        if (e.n < 3) {
          setBanner(`✦ ${line}`);
          setTimeout(() => setBanner(""), 1800);
        }
      } else if (e.type === "grey") {
        // the finish words say it already
        if (Date.now() - finishedAt.current < 3500) return;
        setBanner(e.why === "far" ? "The ribbon got away: a piece of the memory fades" : "A piece of the memory slips away");
        setTimeout(() => setBanner(""), 2400);
      }
      else if (e.type === "shade") {
        setLive(e.saved ? "You gave a heart. They thank you, and walk away into the woods." : "You passed them by. The rot takes them.");
      }
      else if (e.type === "headline") {
        setHeadline({ text: e.text, sub: e.sub, key: Date.now() });
        setLive(`${e.text}. ${e.sub}`);
      }
      else if (e.type === "choose") {
        setChoice({ memory: e.memory, until: Date.now() + 5000 });
      }
      else if (e.type === "fork") {
        setLive("A crossroads ahead. Steer left for her way, right for the land's way.");
        if (e.first) setForkHint(true);
      }
      else if (e.type === "forkChosen") {
        setForkHint(false);
        setLive(e.face === "her" ? "Her way." : "The land's way.");
      }
      else if (e.type === "epilogue") {
        // the last road: a card first, with the warning about the offering
        epiEnding.current = e.ending;
        introAt.current = Date.now();
        setLostLine(e.again ? "The offering took your last heart." : "");
        setIntroCard(MEMORIES.length);
        introOpen.current = true;
        setTimeout(() => {
          if (introOpen.current) gameRef.current?.pause();
        }, 80);
      }
      else if (e.type === "gateOpen" && e.gold && modeRef.current === "mission") {
        const sv = saveRef.current;
        const land = CROSSROADS.filter((i) => sv.faces?.[i] === "land").length;
        const her = CROSSROADS.filter((i) => sv.faces?.[i] === "her").length;
        const bal = (sv.storySaved ?? 0) - (sv.storyLost ?? 0);
        const line = `The crossroads: ${land} to the land, ${her} hers. The souls you carried: ${soulSign(bal)}.`;
        setLive(line);
        setBanner(`✦ ${line}`);
        setTimeout(() => setBanner(""), 5000);
      } else if (e.type === "weaponHint") {
        // only the first few rides
        if ((saveRef.current.weaponHints ?? 0) < 3) {
          update((s) => ({ ...s, weaponHints: (s.weaponHints ?? 0) + 1 }));
          setWeaponHint(e);
          setLive("A monster. Use what you carry: Space for the bow, X the sword, Z a trap, R the rune.");
          setTimeout(() => setWeaponHint(null), 6000);
        }
      } else if (e.type === "live") {
        setLive(e.text);
      } else if (e.type === "learned") {
        setLearnedNote(e.skill);
        update((s) => ({ ...s, skillsEver: [...new Set([...(s.skillsEver ?? []), e.skill])] }));
        setLive(`${HEROINE} remembers: ${SKILL_INFO[e.skill].name}.`);
      } else if (e.type === "taught") {
        update((s) => ({ ...s, taught: [...new Set([...(s.taught ?? []), e.skill])] }));
      } else if (e.type === "redeemed") {
        setLive("The souls you saved went into the Colossus. He is a man again, and he has gone on ahead.");
        update((s) => ({ ...s, redeemed: true }));
      }
      else if (e.type === "event") {
        setBanner(e.name);
        setTimeout(() => setBanner(""), 2400);
      } else if (e.type === "memory") {
        finishedAt.current = Date.now();
        setBanner("");
        // the chapter is ridden: "Well done" over the scene first, then the picture and the poem
        update((s) => {
          const thirds = [...(s.thirds ?? [])];
          thirds[e.memory] = Math.max(thirds[e.memory] ?? 0, e.thirds);
          const runThirds = [...(s.runThirds ?? [])];
          if (e.thirds > 0) runThirds[e.memory] = e.thirds;
          return {
            ...s,
            thirds,
            runThirds,
            // the souls count only in chapters that were finished
            storySaved: (s.storySaved ?? 0) + e.soulsIn,
            storyLost: (s.storyLost ?? 0) + e.soulsOut,
            chapterAt: e.thirds > 0 ? Math.min(MEMORIES.length - 1, e.memory + 1) : e.memory,
            memories: s.memories.includes(e.memory) ? s.memories : [...s.memories, e.memory],
            clear: e.thirds >= 3 && !s.clear.includes(e.memory) ? [...s.clear, e.memory] : s.clear,
            faces: e.face ? { ...(s.faces ?? {}), [e.memory]: e.face } : s.faces,
            storyHearts: e.thirds > 0 ? e.hearts : s.storyHearts,
            bookFaces: e.face ? { ...(s.bookFaces ?? {}), [e.memory]: e.face } : s.bookFaces,
          };
        });
        setMemFace(e.face);
        if (e.thirds > 0) runRef.current.memories.push(e.memory);
        setMemThirds(e.thirds);
        setMemResults(e.results);
        setMemClear(e.thirds >= 3);
        // a lost memory has no card of its own: the chapter's card comes straight back, with a word
        if (e.thirds === 0) lostNote.current = e.results[0] ?? "The memory slipped away.";
        else
          setTimeout(() => {
            gameRef.current?.pause();
            if (gameRef.current) setHud(gameRef.current.hud());
            // a memory with painted pages plays them first; its card follows
            if (bookOf(e.memory, e.face)) {
              setMemoryCard(null);
              setBookPlay(e.memory);
            }
            else setMemoryCard(e.memory);
          }, e.hold * 1000);
      } else if (e.type === "tutorial") {
        setTutStep(e.done ? -1 : e.step);
        if (e.done) {
          update((s) => ({ ...s, tutorialDone: true }));
          const next = afterTut.current;
          afterTut.current = null;
          if (next) setTimeout(() => rideRef.current(next), 2600);
        }
      } else if (e.type === "seen") update((s) => ({ ...s, seenMonsters: [...new Set([...s.seenMonsters, e.monster])] }));
      else if (e.type === "killed") {
        if (!saveRef.current.killedMonsters.includes(e.monster)) update((s) => ({ ...s, killedMonsters: [...new Set([...s.killedMonsters, e.monster])] }));
      } else if (e.type === "wisp") {
        // a memory shot out of the air: the world holds still while it is read
        g?.pause();
        update((s) => ({
          ...s,
          memories: !e.clear && !s.memories.includes(e.memory) ? [...s.memories, e.memory] : s.memories,
          clear: e.clear && !s.clear.includes(e.memory) ? [...s.clear, e.memory] : s.clear,
        }));
        runRef.current.memories.push(e.memory);
        setMemClear(e.clear);
        setMemoryCard(e.memory);
      } else if (e.type === "spell") setLive(e.ok ? `${SPELLS[e.spell].name} cast.` : "The rune breaks.");
      else if (e.type === "seenKind") update((s) => ({ ...s, seenKinds: [...new Set([...s.seenKinds, e.kind])] }));
      else if (e.type === "swordFirst") {
        g?.pause();
        setSwordCard(true);
        update((s) => ({ ...s, seenSword: true }));
      } else if (e.type === "end") {
        let best = false;
        let together = false;
        let ending: EndingId | null = null;
        let souls = 0;
        let faces: Record<number, Face> | undefined;
        if (e.mode === "mission") update((s) => ({ ...s, soulsTotal: s.soulsTotal + e.stats.souls }));
        if ((e.stats.boughs ?? 0) > 0) update((s) => ({ ...s, boughs: (s.boughs ?? 0) + (e.stats.boughs ?? 0) }));
        if (e.mode === "endless") {
          best = e.score > saveRef.current.best;
          update((s) => ({
            ...s, best: Math.max(s.best, e.score), bestMetres: Math.max(s.bestMetres, e.metres), bestSouls: Math.max(s.bestSouls, e.stats.souls), bestLamps: Math.max(s.bestLamps ?? 0, e.stats.lamps),
          }));
        } else if (e.mode === "extreme") {
          best = e.stats.kills > (saveRef.current.bestKills ?? 0);
          update((s) => ({ ...s, bestKills: Math.max(s.bestKills ?? 0, e.stats.kills), huntsWon: (s.huntsWon ?? 0) + (e.win ? 1 : 0) }));
        } else if (e.mode === "mission" && e.win) {
          together = !!saveRef.current.redeemed;
          ending = endingOf(earthPath(saveRef.current.faces ?? {}), together);
          faces = { ...(saveRef.current.faces ?? {}) };
          souls = (saveRef.current.storySaved ?? 0) - (saveRef.current.storyLost ?? 0);
          update((s) => ({
            ...s, wins: s.wins + 1, endings: s.endings + 1, furthestLand: BIOMES.length, checkpoint: 0, chapterAt: 0,
            together: (s.together ?? 0) + (s.redeemed ? 1 : 0), redeemed: false, storySaved: 0, storyLost: 0, runThirds: [], faces: {}, storyHearts: undefined,
            ends: (s.ends ?? []).includes(ending!) ? s.ends : [...(s.ends ?? []), ending!],
            bestEnding: Math.max(s.bestEnding, s.clear.length + e.stats.souls),
          }));
        }
        setResult({ ...e, best, together, ending: ending ?? undefined, souls, faces, missions: runRef.current.missions, word: runRef.current.word, memories: runRef.current.memories });
        setScreen("over");
      }
    },
    [say, update],
  );

  /** the First Morning opens the first story and the first endless ride; then that ride follows on its own */
  const afterTut = useRef<Mode | null>(null);
  const rideRef = useRef<(m?: Mode) => void>(() => {});
  const ride = useCallback((m: Mode = modeRef.current) => {
    // the first ride of the story opens the book: the prologue, once
    if (m === "mission" && !saveRef.current.prologueBook && !prologueDone.current && (saveRef.current.chapterAt ?? 0) === 0 && !(saveRef.current.thirds ?? []).some((t) => (t ?? 0) > 0)) {
      setOpening("ride");
      return;
    }
    if (m === "endless" && !saveRef.current.tutorialDone) {
      afterTut.current = "endless";
      m = "tutorial";
    }
    modeRef.current = m;
    setMode(m);
    if (saveRef.current.settings.full && !fullOn.current) setFullscreen(true);
    gameRef.current?.destroy();
    runRef.current = { missions: [], word: false, memories: [] };
    setResult(null);
    setPaused(false);
    setSwordCard(false);
    setMemoryCard(null);
    setBookPlay(null);
    setIntroCard(null);
    introOpen.current = false;
    setMoment(null);
    setView("main");
    setBanner("");
    setLesson("");
    setToast("");
    queue.current = [];
    holdUntil.current = 0;
    setScreen("play");
    setRunId((n) => n + 1);
  }, [setFullscreen]);
  useEffect(() => {
    rideRef.current = ride;
  }, [ride]);

  const playing = screen === "play" || screen === "over";

  // the still land behind the menus
  useEffect(() => {
    if (!loaded || playing || !canvasRef.current) return;
    const s = saveRef.current;
    gameRef.current?.destroy();
    const g = new Game(canvasRef.current, {
      choice: choiceOf(s), settings: s.settings, multiplier: 1, missions: [], word: "", wordGot: 0,
      seenSword: true, seenMonsters: [], seenKinds: [], showcase: true, onHud: () => {}, onEvent: () => {},
      startLand: endlessLand(s),
    });
    gameRef.current = g;
    const ro = new ResizeObserver(() => g.resize());
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [loaded, playing]);

  // a real run
  useEffect(() => {
    if (!runId || !canvasRef.current) return;
    const s = saveRef.current;
    gameRef.current?.destroy();
    const m = modeRef.current;
    const endless = m === "endless";
    const own = endless || m === "extreme";
    const game = new Game(canvasRef.current, {
      choice: own ? choiceOf(s) : brigidOf(s),
      mode: m,
      startLand: own ? endlessLand(s) : m === "mission" ? Math.min(s.checkpoint, BIOMES.length - 1) : 0,
      memories: [...s.memories],
      clear: [...s.clear],
      startChapter: m === "mission" ? Math.min(MEMORIES.length - 1, s.chapterAt ?? 0) : undefined,
      soulBalance: (s.storySaved ?? 0) - (s.storyLost ?? 0),
      gear: activeGear(s.gear ?? [], s.equip),
      redeemedBefore: !!s.redeemed,
      wholeBefore: (s.runThirds ?? []).flatMap((t, i) => ((t ?? 0) >= 3 ? [i] : [])),
      faces: { ...(s.faces ?? {}) },
      startHearts: m === "mission" ? s.storyHearts : undefined,
      settings: s.settings,
      multiplier: endless ? s.multiplier : 1,
      missions: endless ? s.open.map(missionAt) : [],
      word: "",
      wordGot: 0,
      seenSword: s.seenSword,
      seenMonsters: [...s.seenMonsters],
      seenKinds: [...s.seenKinds],
      skills: m === "mission" ? learnedOf(s) : m === "endless" || m === "tutorial" ? everOf(s) : undefined,
      skillThirds: skillThirdsOf(s),
      taught: (s.taught ?? []) as Skill[],
      onHud: (h) => {
        setHud(h);
        setMusicDanger(h.danger);
        setMusicLand(h.land);
      },
      onEvent,
    });
    gameRef.current = game;
    rootRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
    if (new URLSearchParams(location.search).has("tune")) (window as unknown as { longSpring: Game }).longSpring = game;
    setHud(game.hud());
    stageRef.current?.focus();
    game.start();
    const c = own ? choiceOf(s) : brigidOf(s);
    if (endless) {
      const got = everOf(s);
      say(`${c.rider.name} on ${c.mount.name.toLowerCase()}, in ${BIOMES[endlessLand(s)].name}. Ride, and weave your garland! ← → to steer.`);
      if (got.length < SKILL_OF.length)
        say(
          got.length === 0
            ? "You ride with empty hands: you remember nothing yet but the ride, and the hunt will catch you. Play the story and the tutorial: each memory gives back a skill."
            : `You remember ${got.map((k) => SKILL_INFO[k].name.toLowerCase()).join(", ")}. The rest comes back in the story (${SKILL_OF.filter((k) => !got.includes(k)).map((k) => SKILL_INFO[k].name.toLowerCase()).join(", ")}).`,
          true,
        );
    }
    else if (m === "extreme") say(`The hunt: five minutes in ${BIOMES[endlessLand(s)].name}, half of it still rot. Bring down all you can, and live. Pick up weapons and hearts as you go.`, true);
    else if (m === "mission")
      say(`${HEROINE} rides out into ${BIOMES[Math.min(s.checkpoint, BIOMES.length - 1)].name}. Her memories are slipping away: win them back before they are forgotten.`);
    const ro = new ResizeObserver(() => game.resize());
    ro.observe(canvasRef.current);
    const hide = () => {
      if (document.hidden && !game.paused) {
        game.pause();
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", hide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  useEffect(() => () => gameRef.current?.destroy(), []);

  const togglePause = useCallback(() => {
    const g = gameRef.current;
    if (!g || screen !== "play" || swordCard || memoryCard !== null) return;
    if (g.paused) {
      setPaused(false);
      setView("main");
      g.start();
      stageRef.current?.focus();
    } else {
      g.pause();
      setView("main");
      setPaused(true);
    }
  }, [screen, swordCard, memoryCard]);

  const introIdx = useRef<number | null>(null);
  useEffect(() => {
    if (introCard !== null) introIdx.current = introCard;
  }, [introCard]);
  const closeIntro = useCallback(() => {
    introOpen.current = false;
    // a memory with its own rule that changes everything: say it big, over the road
    const i = introIdx.current;
    if (i !== null && i < MEMORIES.length && MEMORIES[i].rule === "quiet")
      setHeadline({ text: "No weapons", sub: "The graveyard keeps them. Light all twelve candles.", key: Date.now() });
    setIntroCard(null);
    gameRef.current?.release();
    gameRef.current?.start();
    stageRef.current?.focus();
  }, []);
  useEffect(() => {
    if (introCard !== null) introBtn.current?.focus({ preventScroll: true });
  }, [introCard]);
  /** the way chosen at a crossroads (or the time ran out: then hers) */
  const pickWay = useCallback((face: Face) => {
    setChoice(null);
    gameRef.current?.chooseFork(face);
    stageRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!choice) return;
    const tick = () => {
      const left = Math.max(0, (choice.until - Date.now()) / 1000);
      setChoiceLeft(left);
      if (left <= 0) pickWay("her");
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [choice, pickWay]);
  useEffect(() => {
    if (!headline) return;
    const id = setTimeout(() => setHeadline(null), 4200);
    return () => clearTimeout(id);
  }, [headline]);
  const closeMemory = useCallback(() => {
    setMemoryCard(null);
    setLearnedNote(null);
    gameRef.current?.release();
    gameRef.current?.start();
    stageRef.current?.focus();
  }, []);

  /** ride on from a saved village: first its memory, if it had one */
  const rideOn = useCallback(() => {
    setMoment((m) => {
      if (!m) return m;
      if (m.memory >= 0) {
        setMemClear(m.clear);
        setMemoryCard(m.memory);
      }
      else {
        gameRef.current?.release();
        stageRef.current?.focus();
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (screen !== "play") return;
    const down = (e: KeyboardEvent) => {
      if (choice) {
        if (e.code === "ArrowLeft" || e.code === "KeyA" || e.code === "Digit1") (e.preventDefault(), pickWay("her"));
        else if (e.code === "ArrowRight" || e.code === "KeyD" || e.code === "Digit2") (e.preventDefault(), pickWay("land"));
        return;
      }
      if (bookPlay !== null) return;
      if (introCard !== null) {
        if (!e.repeat && Date.now() - introAt.current > 700 && (e.code === "Space" || e.code === "Enter" || e.code === "Escape" || KEYS[e.code])) closeIntro();
        e.preventDefault();
        return;
      }
      if (memoryCard !== null) {
        if (e.code === "Escape") {
          e.preventDefault();
          closeMemory();
        }
        return;
      }
      if (moment && !paused && e.code !== "Escape" && e.code !== "KeyP") {
        // Space, Enter or a steering key rides on; not in the first moment, so a key held from riding doesn't skip it
        if (!e.repeat && Date.now() - momentAt.current > 900 && (e.code === "Space" || e.code === "Enter" || KEYS[e.code])) rideOn();
        e.preventDefault();
        return;
      }
      if (paused && view !== "main" && e.code === "Escape") {
        e.preventDefault();
        setView("main");
        return;
      }
      if (e.code === "Escape" || e.code === "KeyP" || (e.code === "Space" && gameRef.current?.hud().finale)) {
        e.preventDefault();
        // the end of a memory, a choice: the world is standing still on purpose, the menu would only cover it
        if (!paused && gameRef.current?.hud().hold && !gameRef.current?.hud().finale) return;
        if (gameRef.current?.hud().finale) gameRef.current.skipFinale();
        else togglePause();
        return;
      }
      const a = KEYS[e.code];
      if (!a || paused || swordCard) return;
      e.preventDefault();
      if (e.repeat) return;
      gameRef.current?.key(a, true);
    };
    const up = (e: KeyboardEvent) => {
      const a = KEYS[e.code];
      if (!a) return;
      e.preventDefault();
      gameRef.current?.key(a, false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [screen, paused, swordCard, togglePause, memoryCard, closeMemory, view, moment, rideOn, introCard, closeIntro, choice, pickWay, bookPlay]);
  useEffect(() => {
    if (moment && !paused) momentBtn.current?.focus({ preventScroll: true });
  }, [moment, paused]);

  type Flag = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
  const setSetting = (k: Flag, v: boolean) => {
    const s = update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));
    if (k === "sound") setSound(v);
    if (k === "music") setMusic(v);
    gameRef.current?.setSettings(s.settings);
  };
  const setVolume = (k: "musicVol" | "soundVol", v: number) => {
    update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));
    if (k === "musicVol") setMusicVolume(v);
    else setSoundVolume(v);
  };

  /* ---------------- pieces ---------------- */

  const touchBtn = (a: Act, label: string, icon: React.ReactNode, extra = "") => (
    <button
      type="button"
      className={`ls-touch ${extra}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        gameRef.current?.key(a, true);
      }}
      onPointerUp={() => gameRef.current?.key(a, false)}
      onPointerCancel={() => gameRef.current?.key(a, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );

  /** the left stick: held to a side it steers; a flick up jumps, down ducks; while a rune is cast each flick is a stroke */
  const lDir = useRef<"left" | "right" | "up" | "down" | null>(null);
  const leftMove = (dx: number, dy: number) => {
    const g = gameRef.current;
    if (!g) return;
    // steering is immediate and by how far it is pushed (a small dead zone in the middle)
    const ax = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(1, (Math.abs(dx) - 6) / 30);
    // a flick up or down (mostly up or down) jumps or ducks; while a rune is cast, a push is a stroke
    const d = Math.hypot(dx, dy);
    let dir: typeof lDir.current = null;
    if (d > 26) dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? "left" : "right") : Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? "up" : "down") : lDir.current;
    else if (d > 12) dir = lDir.current;
    const casting = !!g.hud().casting;
    g.setSteerAxis(casting ? 0 : ax);
    if (dir === lDir.current) return;
    lDir.current = dir;
    if (dir && (dir === "up" || dir === "down" || casting)) {
      g.key(dir, true);
      g.key(dir, false);
    }
  };
  const leftUp = () => {
    lDir.current = null;
    gameRef.current?.setSteerAxis(null);
  };
  /** finger steering: the rider goes towards the finger; a quick swipe up jumps, down ducks */
  const finger = useRef<{ id: number; x0: number; y0: number; t0: number; flicked: boolean } | null>(null);

  /** why a menu button is closed, and what opens it: shown on hover and focus */
  const lockPop = (id: string, head: string) => (
    <span className="ls-lockpop" role="tooltip" id={`ls-lockpop-${id}`}>
      <strong>{head}</strong>
      <span>
        It opens when {HEROINE} has all her skills back: win back the first six chapters of the story. Each memory gives back one
        ({everOf(save).length} of {SKILL_OF.length} so far).
      </span>
      <span className="ls-lockpop-skills" aria-hidden="true">
        {SKILL_OF.map((k, n) => (
          <span key={k} className={everOf(save).includes(k) ? "is-got" : ""}>
            {n + 1}
          </span>
        ))}
      </span>
    </span>
  );
  /** a skill she does not remember yet: greyed, with the chapter that gives it back; one just given back glows */
  const slotCls = (s: Skill) => (hud?.skills && !hud.skills.includes(s) ? " is-locked" : hud?.fresh === s ? " is-teach" : "");
  const slotLock = (s: Skill) =>
    hud?.skills && !hud.skills.includes(s) ? <span className="ls-lock">{SKILL_OF.indexOf(s) + 1}</span> : null;
  const ico = (id: IconId, fallback: string) =>
    icons ? <img src={icons[id]} alt="" className="ls-ico" draggable={false} /> : <span aria-hidden="true">{fallback}</span>;
  const fsButton = (cls: string) => (
    <button
      type="button"
      className={cls}
      aria-pressed={full}
      onClick={() => {
        setFullscreen(!full);
        if (screen === "play") stageRef.current?.focus();
      }}
    >
      <FsIcon on={full} />
      <span className={cls === "ls-fs" ? "" : "sr-only"}>Full screen</span>
    </button>
  );

  const settingsList = (
    <ul className="ls-toggles">
      {(
        [
          ["slow", "Reduced speed: everything runs at three quarters of the speed"],
          ["visible", "High visibility: outlines on everything you can hit, “↑ jump” under logs, thorns and small stones, “↓ duck” under arches"],
          ["lessBlood", "Less blood: grey dust instead of blood"],
          ["calm", "Calmer: no shaking, flashing or waves of light"],
          ["music", "Music: a voice and a drum"],
          ["sound", "Sounds"],
          ["full", "Full screen when I ride (F or the corner button switch it at any time)"],
          ["finger", "Phone: steer with a finger on the picture instead of the left stick (swipe up to jump, down to duck)"],
        ] as [Flag, string][]
      ).map(([k, label]) => (
        <li key={k}>
          <label className="ls-toggle">
            <input type="checkbox" checked={save.settings[k]} onChange={(e) => setSetting(k, e.target.checked)} />
            <span>{label}</span>
          </label>
        </li>
      ))}
      <li className="ls-volumes">
        {(
          [
            ["musicVol", "Music volume", save.settings.music],
            ["soundVol", "Sound volume", save.settings.sound],
          ] as ["musicVol" | "soundVol", string, boolean][]
        ).map(([k, label, enabled]) => (
          <label key={k} className="ls-volume">
            <span>{label}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(save.settings[k] * 100)}
              disabled={!enabled}
              aria-valuetext={`${Math.round(save.settings[k] * 100)} percent`}
              onChange={(e) => setVolume(k, +e.target.value / 100)}
            />
          </label>
        ))}
      </li>
    </ul>
  );


  /* ---------------- menus (over the still land) ---------------- */

  const bRider = RIDERS[browse.rider] ?? RIDERS[0];
  const bMount = MOUNTS[browse.mount] ?? MOUNTS[0];
  const riderLocked = save.multiplier < bRider.unlock;
  const mountLocked = save.multiplier < bMount.unlock;
  const look = save.looks[bRider.id];
  const cycle = (dir: number, n: number, i: number) => (i + dir + n) % n;
  const pickRider = (dir: number) => {
    const i = cycle(dir, RIDERS.length, browse.rider);
    setBrowse((b) => ({ ...b, rider: i }));
    if (save.multiplier >= RIDERS[i].unlock) update((s) => ({ ...s, rider: RIDERS[i].id }));
  };
  const pickMount = (dir: number) => {
    const i = cycle(dir, MOUNTS.length, browse.mount);
    setBrowse((b) => ({ ...b, mount: i }));
    if (save.multiplier >= MOUNTS[i].unlock) update((s) => ({ ...s, mount: MOUNTS[i].id }));
  };
  const pickColour = (slot: keyof Look, dir: number) => {
    const list = SWATCHES[slot].colours;
    const i = cycle(dir, list.length, Math.max(0, list.indexOf(look[slot])));
    update((s) => ({ ...s, looks: { ...s.looks, [bRider.id]: { ...s.looks[bRider.id], [slot]: list[i] } } }));
  };

  let menu: React.ReactNode = null;
  const memCount = save.clear.length;
  const openMission = () => {
    if (!save.prologueSeen || !save.tutorialDone) setScreen("prologue");
    else setScreen("begin");
  };
  /** the whole mission again from the Rot: the book and the Named stay */
  /** ride the mission from a chosen chapter (from the book or the map) */
  const rideChapter = (i: number) => {
    update((s) => ({ ...s, chapterAt: i }));
    setReading(null);
    ride("mission");
  };
  const beginAgain = () => {
    // the whole mission from nothing: the lands, the chapters and the book
    // what she learnt stays learnt outside the story (the endless ride, the hunt, the creatures), and the prologue is not shown again
    update((s) => ({ ...s, skillsEver: everOf(s), prologueBook: true, checkpoint: 0, chapterAt: 0, furthestLand: 0, thirds: [], clear: [], memories: [], soulsTotal: 0, storySaved: 0, storyLost: 0, redeemed: false, runThirds: [], faces: {}, storyHearts: undefined }));
    ride("mission");
  };
  const landName = (i: number) => BIOMES[Math.min(i, BIOMES.length - 1)].name;
  const toTitle = () => setScreen("title");
  const x = <Close onClick={toTitle} label="Close, back to the menu" />;

  /* the Book of Memories: four lands, one after the other like the steps of a road, then the Named */
  const inRun = screen === "play" || screen === "over";
  const curLand = Math.min(
    BIOMES.length - 1,
    inRun && hud && hud.mode === "mission" ? hud.land : save.endings > 0 ? BIOMES.length - 1 : save.checkpoint,
  );
  const reached = Math.max(save.furthestLand, curLand);
  const openBook = () => {
    setBookTab(0);
    setReading(null);
  };
  const memoryArticle = (i: number, nav: boolean) => {
    const m = MEMORIES[i];
    const bf = save.bookFaces?.[i];
    const mine = MEMORIES.map((mm, j) => ({ mm, j })).filter(({ mm, j }) => mm.land === m.land && save.memories.includes(j));
    const at = mine.findIndex(({ j }) => j === i);
    const prev = mine[at - 1]?.j;
    const next = mine[at + 1]?.j;
    return (
      <article className="ls-mist is-page" aria-label={`Memory ${i + 1}: ${m.title}`}>
        <p className="ls-kicker ls-mist-kick">
          Chapter {i + 1} of {MEMORIES.length} · {["you lost it", "only a glimpse", "almost whole", "whole"][save.thirds[i] ?? 0]}
        </p>
        {/* the painted book is a reward: it opens once the chapter has been won back, at least in part */}
        {bookOf(i, bf) && (save.thirds[i] ?? 0) > 0 ? (
          <BookStill book={bookOf(i, bf)!} onPlay={() => setWatchBook({ i, face: bf })} label={`Watch the memory: ${m.title}`} />
        ) : (
          <BookTitle book={titleBook(i, m.title)} />
        )}
        <p className="ls-mist-sign">{m.sign}</p>
        <h4 className="ls-mist-title">{m.title}</h4>
        <p className="ls-mist-text">{partOf(verseOf(i, bf), save.thirds[i] ?? 0)}</p>
        {SKILL_OF[i] && (
          <p className="ls-learned">
            <strong>
              {(save.thirds[i] ?? 0) > 0 ? "It gave back" : "It will give back"}: {SKILL_INFO[SKILL_OF[i]].name}
            </strong>
            {SKILL_INFO[SKILL_OF[i]].key && <kbd>{SKILL_INFO[SKILL_OF[i]].key}</kbd>}
            <span>{SKILL_INFO[SKILL_OF[i]].teach}</span>
          </p>
        )}
        {m.earth && (
          <div className="ls-otherface">
            <MemPic i={i} state="missing" face={bf === "land" ? "her" : "land"} outline />
            <p className="ls-small ls-muted">
              {bf ? (bf === "land" ? "Her own face of this memory" : "The land's face of this memory") : "This memory has two faces"} stays in outline. At the
              crossroads you can keep it the other way.
            </p>
          </div>
        )}
        {save.clear.includes(i) ? (
          <Recite title={m.title} text={verseOf(i, bf)} />
        ) : (
          <>
            <p className="ls-muted ls-small ls-mist-more-note">
              Part of it is still lost in the mist. Ride the chapter again, without a fault, and all of it comes back.
            </p>
            {screen !== "play" && (
              <button type="button" className="ls-chipbtn" onClick={() => rideChapter(i)}>
                ▶ Ride this chapter again
              </button>
            )}
          </>
        )}
        {nav && (
          <div className="ls-mist-nav">
            <button type="button" className="ls-chipbtn" onClick={() => prev !== undefined && setReading(prev)} disabled={prev === undefined}>
              ◂ <span className="sr-only">Previous memory</span>
            </button>
            <button type="button" className="ls-chipbtn" onClick={() => setReading(null)}>
              All of {BIOMES[m.land].name}
            </button>
            <button type="button" className="ls-chipbtn" onClick={() => next !== undefined && setReading(next)} disabled={next === undefined}>
              <span className="sr-only">Next memory</span> ▸
            </button>
          </div>
        )}
      </article>
    );
  };
  const mapTab: Tab = {
    id: "map",
    cls: "is-sign",
    aria: "The road: the map of the whole journey",
    label: (
      <>
        <span className="ls-step-n" aria-hidden="true">
          ✥
        </span>
        <span className="ls-step-name" aria-hidden="true">
          The road
        </span>
        <span className="ls-step-count" aria-hidden="true">
          map
        </span>
      </>
    ),
    content: (
      <>
        <KingdomMap
          thirds={save.thirds ?? []}
          at={save.chapterAt ?? 0}
          light={save.soulsTotal}
          reached={save.memories}
          onPick={(i) => {
            setBookTab(MEMORIES[i].land + 1);
            setReading(i);
          }}
        />
        <p className="ls-muted ls-small ls-center">
          From the hall where it began to the sea where it ended: the road of {HEROINE}&apos;s life. Green, a place remembered
          whole; gold, in part; grey, not yet. The small lights are those she gave a heart to.
        </p>
      </>
    ),
  };
  const bookTabs: Tab[] = BIOMES.map((b, land) => {
    const list = MEMORIES.map((m, i) => ({ m, i })).filter(({ m }) => m.land === land);
    const found = list.filter(({ i }) => (save.thirds[i] ?? 0) >= 3).length;
    const per = CHAPTERS[land];
    const locked = land > reached;
    return {
      id: `land${land}`,
      state: locked ? "locked" : land === curLand ? "now" : land < curLand ? "done" : undefined,
      aria: `${land + 1}. ${b.name}${locked ? ", not reached yet" : `, ${found} of ${per} memories remembered`}${land === curLand && !locked ? ", where you are now" : ""}`,
      label: (
        <>
          <span className="ls-step-n" aria-hidden="true">
            {found === per ? "✓" : land + 1}
          </span>
          <span className="ls-step-name" aria-hidden="true">
            {b.name}
          </span>
          <span className="ls-step-count" aria-hidden="true">
            {locked ? "not yet" : `${found}/${per}`}
          </span>
        </>
      ),
      content:
        reading !== null && MEMORIES[reading].land === land ? (
          memoryArticle(reading, true)
        ) : (
          <>
            <h3 className="ls-h3 ls-chapter-title">
              {b.name}: <em>{LAND_CHAPTERS[land]}</em>
            </h3>
            <ul className="ls-mist-grid">
              {list.map(({ m, i }) =>
                save.memories.includes(i) ? (
                  <li key={i}>
                    <button type="button" className="ls-mist is-card" onClick={() => setReading(i)}>
                      <BookTitle book={titleBook(i, m.title)} />
                      <span className="ls-mist-n" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="sr-only">
                        Chapter {i + 1}, {m.title}, {["lost", "a glimpse", "almost whole", "whole"][save.thirds[i] ?? 0]}
                      </span>
                    </button>
                  </li>
                ) : (
                  <li key={i}>
                    <span className="ls-mist is-card is-missing">
                      <MemPic i={i} state="missing" />
                      <span className="ls-mist-n" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span aria-hidden="true">· · ·</span>
                      <span className="sr-only">Chapter {i + 1}, not reached yet</span>
                    </span>
                  </li>
                ),
              )}
            </ul>
            {found === per && <p className="ls-muted ls-small ls-center">Every memory of this land has come back, and stays in the world.</p>}
          </>
        ),
    };
  });
  bookTabs.unshift(mapTab);
  if (save.endings > 0)
    bookTabs.push({
      id: "end",
      cls: "is-sign is-gate",
      aria: `The golden gate: ${(save.ends ?? []).length} of 4 ends of the road found`,
      label: (
        <>
          <span className="ls-step-n" aria-hidden="true">
            ✦
          </span>
          <span className="ls-step-name" aria-hidden="true">
            The golden gate
          </span>
          <span className="ls-step-count" aria-hidden="true">
            {(save.ends ?? []).length}/4 ends
          </span>
        </>
      ),
      content: (
        <div className="ls-chapter">
          {ENDING.map((p, i) => (
            <p key={i} className="ls-verse">
              {p}
            </p>
          ))}
          <h3 className="ls-h3">The ends of the road · {(save.ends ?? []).length} of 4</h3>
          <ul className="ls-ends">
            {(Object.keys(ENDINGS) as EndingId[]).map((id) => (
              <li key={id} className={(save.ends ?? []).includes(id) ? "is-found" : ""}>
                <strong>{(save.ends ?? []).includes(id) ? ENDINGS[id].name : "· · ·"}</strong>
                <span className="ls-muted"> {ENDINGS[id].hint}</span>
              </li>
            ))}
          </ul>
        </div>
      ),
    });
  const bookBody = (
    <Tabs
      id="ls-book"
      label="Lands of the book"
      tabs={bookTabs}
      index={Math.min(bookTab, bookTabs.length - 1)}
      onIndex={(i) => {
        setBookTab(i);
        setReading(null);
      }}
      stepper
    />
  );

  if (screen === "title")
    menu = (
      <section className="ls-panel is-title" aria-labelledby="ls-title">
        <CelticBackdrop />
        <Ornament medal />
        <p className="ls-kicker">{HEROINE}&apos;s ride through the rot</p>
        <h1 id="ls-title" className="ls-h1" tabIndex={-1} ref={headRef}>
          The Long Spring
        </h1>
        <Divider />
        <div className="ls-hero">
          <Preview {...brigidOf(save)} calm={save.settings.calm} height={120} label={`${HEROINE} on ${brigidOf(save).mount.name}`} />
        </div>
        <p className="ls-lead">
          The world has turned inside out, and {HEROINE} is forgetting it. Ride with her, win back her memories, and bring the spring back.
        </p>
        <div className="ls-stack is-wide">
          <button type="button" className="ls-btn is-big" onClick={openMission}>
            <Knot k="triskele" />
            {save.endings > 0 ? "The story again" : "The story"}
            <span className="ls-btn-sub">
              {HEROINE}&apos;s story · {save.endings > 0 ? "from the start" : landName(save.checkpoint)}
            </span>
          </button>
          <div className="ls-grid3 is-modes">
            <button type="button" className="ls-btn is-big" onClick={() => ride("endless")}>
              <Knot k="triskele" />
              Endless ride
              <span className="ls-btn-sub">as far as you can</span>
            </button>
            <span className="ls-lockwrap">
              <button
                type="button"
                className={`ls-btn is-big is-alt${allSkills(save) ? "" : " is-locked"}`}
                onClick={() => allSkills(save) && ride("extreme")}
                aria-disabled={!allSkills(save) || undefined}
                aria-describedby={allSkills(save) ? undefined : "ls-lockpop-hunt"}
              >
                <Knot k="triskele" />
                {allSkills(save) ? "The hunt" : "🔒 The hunt"}
                <span className="ls-btn-sub">{allSkills(save) ? "five minutes of fight" : "opens after chapter 6 of the story"}</span>
              </button>
              {!allSkills(save) && lockPop("hunt", "The hunt is closed")}
            </span>
          </div>
          <button type="button" className="ls-btn is-lore" onClick={() => ride("tutorial")}>
            <Knot k="triskele" />
            Tutorial
            <Knot k="triskele" />
            <span className="ls-btn-sub">
              the ride, and the skills you remember ({learnedOf(save).length}/{SKILL_OF.length}) · it can&apos;t kill you
            </span>
          </button>
          <div className="ls-grid2">
            <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("bestiary")}>
              <Knot k="quaternary" />
              Bestiary · {save.seenMonsters.length}/{Object.keys(MONSTERS).length}
            </button>
            <span className="ls-lockwrap">
              <button
                type="button"
                className={`ls-btn is-ghost${allSkills(save) ? "" : " is-locked"}`}
                onClick={() => allSkills(save) && setScreen("rider")}
                aria-disabled={!allSkills(save) || undefined}
                aria-describedby={allSkills(save) ? undefined : "ls-lockpop-creatures"}
              >
                <Knot k="quaternary" />
                {allSkills(save) ? "Choose a creature" : "🔒 Creatures & forge"}
              </button>
              {!allSkills(save) && lockPop("creatures", "The creatures and the forge are closed")}
            </span>
            <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("help")}>
              <Knot k="quaternary" />
              How to play
            </button>
            <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("settings")}>
              <Knot k="quaternary" />
              Settings
            </button>
          </div>
        </div>
        <p className="ls-muted ls-small">
          Memories: {save.clear.length}/{MEMORIES.length} · Endless best: {fmt(save.best)} ({km(save.bestMetres)}, {fmt(save.bestSouls)} souls) · The hunt: {fmt(save.bestKills ?? 0)} brought down
        </p>
        <p className="ls-credits-link">
          <button type="button" className="ls-linkbtn" onClick={() => setScreen("credits")}>
            Credits &amp; legal
          </button>
        </p>
        {exitHref && (
          <a className="ls-exit" href={exitHref}>
            {exitLabel}
          </a>
        )}
      </section>
    );
  else if (screen === "credits")
    menu = (
      <section className="ls-panel is-text" aria-labelledby="ls-credits-title">
        <Ornament />
        {x}
        <div className="ls-credits-logo" dangerouslySetInnerHTML={{ __html: STUDIO_LOGO }} />
        <h2 id="ls-credits-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Credits &amp; legal
        </h2>
        <dl className="ls-credits">
          <dt>The Long Spring</dt>
          <dd>A game by Marcel Šedo · Marcel Šedo Studio, Bratislava.</dd>
          <dt>Copyright</dt>
          <dd>© 2026 Marcel Šedo. All rights reserved. The game, its pictures, story and verses may not be copied or sold without permission.</dd>
          <dt>Music</dt>
          <dd>A voice and a frame drum, made in your browser as you play. There are no recordings.</dd>
          <dt>Lettering</dt>
          <dd>
            Uncial Antiqua by Astigmatic, under the SIL Open Font License 1.1. Everything else is drawn in code for this
            game.
          </dd>
          <dt>Privacy</dt>
          <dd>Your progress is kept only in this browser. Nothing is sent anywhere, and nothing is tracked.</dd>
        </dl>
      </section>
    );
  else if (screen === "begin")
    menu = (
      <section className="ls-panel is-title is-story" aria-labelledby="ls-begin-title">
        <CelticBackdrop kind="story" />
        <Ornament medal />
        {x}
        <p className="ls-kicker">The story</p>
        <h2 id="ls-begin-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Where does {HEROINE} ride from?
        </h2>
        <div className="ls-stack is-wide">
          <button type="button" className="ls-btn is-lore" onClick={() => setOpening("watch")}>
            <Knot k="triskele" />
            The prologue
            <Knot k="triskele" />
            <span className="ls-btn-sub">how it began: the painted book</span>
          </button>
          <button type="button" className="ls-btn is-big" onClick={() => ride("mission")}>
            <Knot k="triskele" />
            {(save.chapterAt ?? 0) > 0 ? "Ride on" : "Ride"}
            <span className="ls-btn-sub">{(save.chapterAt ?? 0) > 0 ? `chapter ${(save.chapterAt ?? 0) + 1}: ${MEMORIES[save.chapterAt ?? 0].title}` : "from the hall, where it began"}</span>
          </button>
          {(save.chapterAt ?? 0) > 0 && (
            <button type="button" className="ls-btn is-big is-alt" onClick={beginAgain}>
              <Knot k="triskele" />
              Begin again
              <span className="ls-btn-sub">everything from the start, the book too</span>
            </button>
          )}
          <button
            type="button"
            className="ls-btn is-ghost"
            onClick={() => {
              openBook();
              setScreen("book");
            }}
          >
            <Knot k="quaternary" />
            Book of Memories · {memCount}/{MEMORIES.length}
          </button>
        </div>
        {save.checkpoint > 0 && (
          <p className="ls-muted ls-small">
            Beginning again starts the whole story over: the lands, the chapters and the Book of Memories.
          </p>
        )}
      </section>
    );
  else if (screen === "prologue") {
    const pages = 2;
    const pager = (
      <div className="ls-pager">
        <button type="button" className="ls-chipbtn" onClick={() => setPage(page - 1)} disabled={page === 0}>
          ◂ Back
        </button>
        <span className="ls-dots" aria-label={`Page ${page + 1} of ${pages}`}>
          {Array.from({ length: pages }, (_, i) => (
            <span key={i} className={i === page ? "is-on" : ""} aria-hidden="true" />
          ))}
        </span>
        <button type="button" className="ls-chipbtn" onClick={() => setPage(page + 1)} disabled={page === pages - 1}>
          Next ▸
        </button>
      </div>
    );
    const titles = ["The road of her life", `How ${HEROINE} remembers`];
    menu = (
      <section className="ls-panel is-text is-book" aria-labelledby="ls-prologue-title">
        <Ornament medal />
        {x}
        <p className="ls-kicker">Before you ride · {page + 1} of {pages}</p>
        <h2 id="ls-prologue-title" className="ls-h2" tabIndex={-1} ref={headRef} key={page}>
          {titles[page]}
        </h2>
        {page === 0 && (
          <ul className="ls-kinds">
            {PIECES.map((n, k) => (
              <li key={n.name}>
                <span className="ls-kind-n" aria-hidden="true">
                  {k + 1}
                </span>
                <strong>
                  {n.name} <span className="sr-only">,</span>
                  <span className="ls-muted"> · {n.short}</span>
                </strong>
                <span>{n.text}</span>
              </li>
            ))}
          </ul>
        )}
        {page === 1 && (
          <>
            <ul className="ls-help">
              {RULES.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="ls-stack is-wide">
              {!save.tutorialDone ? (
                <>
                  <button type="button" className="ls-btn is-big" onClick={() => {
                      afterTut.current = "mission";
                      ride("tutorial");
                    }}
                  >
                    Begin: the tutorial, then the story
                  </button>
                  <button
                    type="button"
                    className="ls-btn is-ghost"
                    onClick={() => {
                      update((s) => ({ ...s, tutorialDone: true }));
                      ride("mission");
                    }}
                  >
                    Skip it: ride the story
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="ls-btn is-big" onClick={() => ride("mission")}>
                    Ride
                  </button>
                  <button type="button" className="ls-btn is-ghost" onClick={() => ride("tutorial")}>
                    The tutorial again
                  </button>
                </>
              )}
            </div>
          </>
        )}
        {pager}
      </section>
    );
  } else if (screen === "book")
    menu = (
      <section className="ls-panel is-text is-book" aria-labelledby="ls-book-title">
        <Ornament medal />
        <Close onClick={() => setScreen("begin")} label="Close, back to the story" />
        <p className="ls-kicker">
          {memCount} of {MEMORIES.length} memories remembered
        </p>
        <h2 id="ls-book-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Book of Memories
        </h2>
        {bookBody}
        <p className="ls-center">
          <button type="button" className="ls-chipbtn" onClick={() => setOpening("watch")}>
            Watch the prologue again
          </button>
        </p>
      </section>
    );
  else if (screen === "rider" || screen === "forge") {
    const owned = save.gear ?? [];
    const money = save.boughs ?? 0;
    const eq = equipOf(owned, save.equip);
    const buy = (g: (typeof GEAR)[number]) =>
      update((s) =>
        (s.boughs ?? 0) < g.cost || (s.gear ?? []).includes(g.id)
          ? s
          : { ...s, boughs: (s.boughs ?? 0) - g.cost, gear: [...(s.gear ?? []), g.id], equip: { ...equipOf(s.gear ?? [], s.equip), [isMountGear(g.id) ? "mount" : "weapon"]: g.id } },
      );
    const wear = (id: string) =>
      update((s) => {
        const slot = isMountGear(id) ? "mount" : "weapon";
        const cur = equipOf(s.gear ?? [], s.equip);
        return { ...s, equip: { ...cur, [slot]: cur[slot] === id ? undefined : id } };
      });
    const tab = sheetTab;
    const tabBtn = (id: "gear" | "look", label: string) => (
      <button
        type="button"
        role="tab"
        id={`ls-tab-${id}`}
        aria-selected={tab === id}
        aria-controls={`ls-tabpanel-${id}`}
        tabIndex={tab === id ? 0 : -1}
        className={`ls-tab${tab === id ? " is-on" : ""}`}
        onClick={() => setSheetTab(id)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            const next = id === "gear" ? "look" : "gear";
            setSheetTab(next);
            requestAnimationFrame(() => document.getElementById(`ls-tab-${next}`)?.focus());
          }
        }}
      >
        {label}
      </button>
    );
    const gearOf = (id?: string) => GEAR.find((g) => g.id === id);
    const stage = (
      <div className="ls-sheet-stage">
        <Preview
          rider={bRider}
          mount={bMount}
          look={look}
          calm={save.settings.calm}
          height={190}
          locked={riderLocked || mountLocked}
          label={`${bRider.name} on ${bMount.name}${riderLocked || mountLocked ? ", locked" : ""}`}
        />
        {/* what rides with you, beside you */}
        <div className="ls-worn" aria-label="Riding with you">
          {(["weapon", "mount"] as const).map((slot) => {
            const g = gearOf(eq[slot]);
            return (
              <span key={slot} className={`ls-worn-slot${g ? " is-on" : ""}`} title={g ? g.name : slot === "weapon" ? "no weapon upgrade" : "no mount upgrade"}>
                {g ? <GearIcon id={g.id} size={26} /> : <span aria-hidden="true">{slot === "weapon" ? "⚔" : "🦌"}</span>}
                <span className="sr-only">{slot === "weapon" ? "Weapon upgrade" : "Mount upgrade"}: {g ? g.name : "none"}</span>
              </span>
            );
          })}
        </div>
        {/* what the mount can do, and what its upgrade adds */}
        {(() => {
          const up = eq.mount;
          const pct = (n: number) => `+${Math.round(n * 100)} %`;
          const rows: [string, string, string | null][] = [
            ["Speed", `${bMount.kmh[0]}–${bMount.kmh[1]} km/h`, null],
            ["Turning", `${Math.round(bMount.turn * (up === "shoe" ? 1.2 : 1) * 100)}`, up === "shoe" ? pct(0.2) : null],
            ["Jump", `${(bMount.jump * (up === "leap" ? 1.5 : 1)).toFixed(2)} s`, up === "leap" ? `${pct(0.5)}, clears rocks` : null],
            ["Hearts", `${bMount.hearts + (up === "fodder" ? 1 : 0)}`, up === "fodder" ? "+1" : null],
          ];
          if (up === "saddle") rows.push(["Keeps her seat", "once every 20 s", "new"]);
          return (
            <dl className="ls-mountstats" aria-label={`${bMount.name}: what it can do`}>
              {rows.map(([k, v, plus]) => (
                <div key={k} className={plus ? "is-up" : ""}>
                  <dt>{k}</dt>
                  <dd>
                    {v}
                    {plus && <span className="ls-mountstats-up"> ⬆ {plus}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          );
        })()}
        {(riderLocked || mountLocked) && (
          <p className="ls-locked">
            🔒 {riderLocked ? bRider.name : bMount.name} opens at score ×{Math.max(riderLocked ? bRider.unlock : 0, mountLocked ? bMount.unlock : 0)}.
          </p>
        )}
      </div>
    );
    const tip = (_id: string, body: React.ReactNode) => (
      <Tip body={body}>
        {(d) => (
          <button type="button" className="ls-tipbtn" aria-describedby={d} aria-label="More about this">
            i
          </button>
        )}
      </Tip>
    );
    const ridebar = (
      <div className="ls-ridebar">
        <button type="button" className="ls-btn is-go" onClick={() => ride("endless")} disabled={riderLocked || mountLocked}>
          Endless ride
        </button>
        <button type="button" className="ls-btn is-go" onClick={() => ride("extreme")} disabled={riderLocked || mountLocked}>
          The hunt
        </button>
      </div>
    );
    menu = (
      <section className="ls-panel ls-sheet is-text" aria-labelledby="ls-sheet-title">
        <Ornament />
        {x}
        <div className="ls-sheet-head">
          <h2 id="ls-sheet-title" className="ls-h2" tabIndex={-1} ref={headRef}>
            {bRider.name}
            <span className="ls-on"> on {bMount.name.replace("The ", "the ")}</span>
          </h2>
          <div role="tablist" aria-label="Your creature" className="ls-tabs">
            {tabBtn("gear", "Abilities & upgrades")}
            {tabBtn("look", "Look")}
          </div>
        </div>
        {tab === "gear" ? (
          <div id="ls-tabpanel-gear" role="tabpanel" aria-labelledby="ls-tab-gear" className="ls-sheet-gear">
            <div className="ls-sheet-top">
              {stage}
              <div className="ls-sheet-pick">
                <Spinner label="Rider" rowKey="rider" value={bRider.name} onPrev={() => pickRider(-1)} onNext={() => pickRider(1)} />
                <p className="ls-desc ls-ability">
                  {riderLocked ? (
                    <>Opens at ×{bRider.unlock}.</>
                  ) : (
                    <>
                      <strong>{bRider.ability}</strong>
                      {tip("ls-tip-ability", <>{bRider.abilityHelp} {bRider.passive}</>)}
                    </>
                  )}
                </p>
                <Spinner label="Mount" rowKey="mount" value={bMount.name} onPrev={() => pickMount(-1)} onNext={() => pickMount(1)} />
                <div className="ls-bars">
                  <Bar label="Speed" value={(bMount.kmh[0] - 40) / 35} text={`${bMount.kmh[0]}–${bMount.kmh[1]} km/h`} />
                  <Bar label="Turning" value={bMount.turn / 1.5} text={bMount.turn >= 1.3 ? "sharp" : bMount.turn >= 1 ? "steady" : "heavy"} />
                  <Bar label="Jump" value={bMount.jump / 0.9} text={`${bMount.jump.toFixed(1)} s`} />
                  <Bar label="Hearts" value={bMount.hearts / 4} text={"♥".repeat(bMount.hearts)} />
                </div>
                <p className="ls-desc ls-small">
                  {mountLocked ? <>Opens at ×{bMount.unlock}.</> : <>{bMount.strength}</>}
                  {!mountLocked && tip("ls-tip-mount", <>{bMount.strength} {bMount.weakness}</>)}
                </p>
                <p className="ls-muted ls-small">For the endless ride and the hunt. The story is always {HEROINE} on her elk.</p>
              </div>
            </div>
            <div className="ls-purse">
              <span className="ls-purse-n">
                <span aria-hidden="true">🌿</span> {money}
              </span>
              <span className="ls-purse-label">golden boughs</span>
            </div>
            <p className="ls-upgrade-call">
              <span aria-hidden="true">⬆</span> <strong>Everything can be upgraded</strong> at the forge of Goibniu. One weapon upgrade and one mount upgrade ride
              with you.
              {tip(
                "ls-tip-boughs",
                <>
                  Golden boughs grow on the endless ride (a right flower {BOUGHS.light}, a whole garland {BOUGHS.lamp}, a soul-light {BOUGHS.wisp}, a village {BOUGHS.village})
                  and in the hunt (a monster {BOUGHS.kill}, five minutes survived {BOUGHS.huntWon}). Upgrades never ride in the story.
                </>,
              )}
            </p>
            <ul className="ls-shop-grid" aria-label="The forge">
              {(["Bow", "Sword", "Trap", "Rune", "Mount"] as const).flatMap((grp) =>
                GEAR.filter((g) => g.group === grp).map((g) => {
                  const has = owned.includes(g.id);
                  const on = eq.weapon === g.id || eq.mount === g.id;
                  const locked = !!g.needs && !owned.includes(g.needs);
                  const poor = money < g.cost;
                  const off = !has && (locked || poor);
                  return (
                    <li key={g.id}>
                      <Tip
                        body={
                          <>
                            <strong>{g.name}</strong> ({grp.toLowerCase()}). {g.help}
                            {locked && <> First: {gearOf(g.needs)!.name}.</>}
                          </>
                        }
                      >
                        {(d) => (
                          <button
                            type="button"
                            className={`ls-shopcard is-${grp.toLowerCase()}${has ? " is-owned" : ""}${on ? " is-on" : ""}${off ? " is-off" : ""}`}
                            aria-disabled={off || undefined}
                            aria-pressed={has ? on : undefined}
                            aria-describedby={d}
                            onClick={() => (off ? undefined : has ? wear(g.id) : buy(g))}
                          >
                            <span className="ls-shopcard-grp" aria-hidden="true">
                              <GearIcon id={GROUP_ICON[grp]} size={14} />
                            </span>
                            <GearIcon id={g.id} />
                            <span className="ls-shopcard-name">{g.name}</span>
                            <span className="ls-shopcard-state">{has ? (on ? "✓ riding" : "take") : locked ? "🔒" : `🌿 ${g.cost}`}</span>
                            <span className="sr-only">{has ? "" : locked ? ", locked" : `, buy for ${g.cost} golden boughs${poor ? ", not enough boughs yet" : ""}`}</span>
                          </button>
                        )}
                      </Tip>
                    </li>
                  );
                }),
              )}
            </ul>
            {ridebar}
          </div>
        ) : (
          <div id="ls-tabpanel-look" role="tabpanel" aria-labelledby="ls-tab-look" className="ls-sheet-look">
            {stage}
            <div className="ls-swatches">
              {(Object.keys(SWATCHES) as (keyof Look)[]).map((slot) => {
                const list = SWATCHES[slot].colours;
                const i = Math.max(0, list.indexOf(look[slot]));
                return (
                  <Spinner
                    key={slot}
                    rowKey={slot}
                    label={SWATCHES[slot].label}
                    value={`${i + 1} of ${list.length}`}
                    onPrev={() => pickColour(slot, -1)}
                    onNext={() => pickColour(slot, 1)}
                  >
                    <span className="ls-chip" style={{ background: look[slot] }} aria-hidden="true" />
                  </Spinner>
                );
              })}
            </div>
            {ridebar}
          </div>
        )}
      </section>
    );
  }
  else if (screen === "bestiary")
    menu = (
      <section className="ls-panel is-text is-bestiary" aria-labelledby="ls-beast-title">
        <Ornament />
        {x}
        <p className="ls-kicker">What the rot made</p>
        <h2 id="ls-beast-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Bestiary
        </h2>
        <p className="ls-muted ls-small ls-center">
          Everything you carry works on every one of them. What sets them apart is how they come for you. A page fills in once
          you have met the monster.
        </p>
        <ul className="ls-beasts">
          {(Object.values(MONSTERS)).map((m) => {
            const seen = save.seenMonsters.includes(m.id);
            const killed = save.killedMonsters.includes(m.id);
            const title = m.name[0].toUpperCase() + m.name.slice(1);
            return (
              <li key={m.id} className={`ls-beast${seen ? "" : " is-unknown"}`}>
                <div className="ls-beast-frame">
                  <BeastPic id={m.id} known={seen} calm={save.settings.calm} height={m.id === "colossus" ? 150 : 112} />
                </div>
                <div className="ls-beast-text">
                  <h3 className="ls-beast-name">
                    {seen ? title : "Not met yet"}
                    <span className="ls-muted ls-small">
                      {" "}
                      · {m.hp} {m.hp === 1 ? "blow" : "blows"}
                      {killed ? " · ✓ killed" : ""}
                    </span>
                  </h3>
                  {seen ? (
                    <>
                      <p className="ls-beast-lore">{m.lore}</p>
                      <dl className="ls-beast-dl">
                        <div>
                          <dt>How it hunts</dt>
                          <dd>{m.danger}</dd>
                        </div>
                        <div>
                          <dt>How to live</dt>
                          <dd>{m.counter}</dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p className="ls-muted">Something waits further on the road.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  else if (screen === "help") {
    const helpTabs: Tab[] = [
      {
        id: "ride",
        label: "Riding",
        content: (
          <ul className="ls-help">
            <li>
              <strong>Three ways to ride.</strong> <em>The story</em>: {HEROINE}&apos;s, twelve memories to win back
              in four lands, and an end. <em>The endless ride</em>: no end, a garland to weave from the flowers on the road, for as long
              as you last. <em>The hunt</em>: five minutes of nothing but monsters; what counts is how many you bring down, and
              whether you live.
            </li>
            <li>
              <strong>{HEROINE} remembers nothing at first.</strong> She starts with the ride alone. Each of the first six
              memories of the story gives back one thing she knew: <em>friends of the field</em> (1), <em>a heart to give</em> (2),{" "}
              <em>traps</em> (3), <em>the bow</em> (4), <em>the sword</em> (5) and <em>runes</em> (6). At the start of the next
              chapter she tries it, and that chapter asks for it: what to do is written right where it happens, and a small
              voice, her daughter&apos;s, the land&apos;s, says what it wants of her. A green light with a ribbon shows the way. Until then it is greyed in the bar, with the
              number of the chapter that gives it back.
            </li>
            <li>
              <strong>What she has learnt, she keeps.</strong> The endless ride and the tutorial use every skill she has ever won
              back, even after you begin the story again. The hunt, the other creatures and the forge open once all six are back.
            </li>
            <li>
              <strong>Ride and steer.</strong> You ride down the screen; the monsters come from behind, at the top. Hitting
              anything costs a heart, and lets the nearest monster jump onto your neck.
            </li>
            <li>
              <strong>Three rules for the land.</strong> Wood on the ground (trunks, thorns) and the small stones: jump ↑. A stone
              arch: duck ↓ under the middle. Everything else (trees, rocks, standing stones, the green fire): ride round it.
            </li>
            <li>
              <strong>Fog</strong> creeps in now and then along the edges: green in the rot, grey as the land heals, a bright,
              magic blue in Bloom. You see things later in it.
            </li>
            <li>
              New to it? Ride the <em>Tutorial</em> from the first page: it can&apos;t kill you.
            </li>
          </ul>
        ),
      },
      {
        id: "hunt",
        label: "Monsters",
        content: (
          <ul className="ls-help">
            <li>
              <strong>You can&apos;t outrun them.</strong> They are a little faster than you, and when one is close it crouches
              (a red !) and leaps. Swerve as it leaps.
            </li>
            <li>
              <strong>Use the land.</strong> Lead them into trees and rocks and they crash; into the green fire and they burn.
              A memory won back makes them fall back for a moment.
            </li>
            <li>
              <strong>Keep them from the living.</strong> Hares, foxes and deer cross the road. A monster that catches one
              stops to eat: it buys you a moment, but it comes back faster, glowing red.
            </li>
          </ul>
        ),
      },
      {
        id: "things",
        label: "Weapons",
        content: (
          <ul className="ls-help">
            <li>
              <strong>The bow is everything.</strong> Hold to draw, let go to shoot. With the <em>mouse</em> the arrow flies
              where the pointer is (hold the left button); on a <em>phone</em>, push the right stick where you want to shoot
              and let go; with the <em>keyboard</em> (Space) a line swings behind you and you let go when it points right.
            </li>
            <li>
              <strong>Calm.</strong> While the string is drawn the world slows down. The ring above {HEROINE} is how much calm
              is left: it fills again as you ride, and faster with every hit. Hold too long and the bow starts to shake.
            </li>
            <li>
              <strong>Arrows</strong> of green light come with a bow found on the road; in the story a memory lends you two
              when your quiver is empty. A <strong>root trap</strong> bursts into glowing lianas that wrap whatever runs into it.
            </li>
            <li>
              <strong>Everything works on everything.</strong> An arrow is one blow, a root trap (Z, dropped behind you) or the
              sword three. Most monsters fall to one; the Colossus takes six. The monsters differ in how they come for you:
              see the <em>Bestiary</em>.
            </li>
            <li>
              <strong>The sword (X) is the last resort.</strong> It burns with a blue flame and kills whatever is on your
              neck, but the blood wakes the rot: every sword kill brings two new monsters.
            </li>
            <li>
              <strong>Friends of the field.</strong> Hares, foxes and deer cross the road, fast. Catch one as it runs (ride right
              into its path) and it runs with you. In the story, when a monster comes too close, it throws itself at it, kills it,
              and dies with it; on the endless ride it does that only for your last heart. How many can run with you follows how
              well the first memory came back (one to three). A hard knock may frighten one off: it finds you again in the next chapter.
            </li>
          </ul>
        ),
      },
      {
        id: "runes",
        label: "Runes & fords",
        content: (
          <>
            <ul className="ls-help">
              <li>
                <strong>Rune-stones</strong> stand here and there in the land. Ride through one to carry its rune (one at a time). Press{" "}
                <kbd>R</kbd> (or the rune button): one arrow lights up over the rune. Press that arrow (on a phone, flick the left
                stick that way) and the rune is cast. A wrong arrow does not lose the rune: press R and try again.
              </li>
              <li>A rune cast right is the strongest thing you carry: a ring of green fire rolls out round you and burns every monster it reaches (the Colossus only takes a heavy blow).</li>
            </ul>
            <ul className="ls-spells">
              {Object.entries(SPELLS).map(([id, sp]) => (
                <li key={id}>
                  <span className="ls-ogham" style={{ color: sp.colour }} aria-hidden="true">
                    {sp.ogham}
                  </span>
                  <strong>{sp.name}</strong> <span>{sp.help}</span>
                </li>
              ))}
            </ul>
            <ul className="ls-help">
              <li>
                <strong>Fords.</strong> Black water across the whole road, and rows of stepping stones. As the ford comes into
                view, one stone in each row lights up, one row after another. Then they go dark: ride the same stones from
                memory. A wrong stone costs a heart. One ford in each of the first three lands of the story, now and then in
                the endless ride, none in Bloom.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "mission",
        label: "The story",
        content: (
          <ul className="ls-help">
            <li>
              <strong>The road of her life.</strong> The story is twelve chapters, from the hall where it all began to the
              sea where it ended. Each chapter is one of {HEROINE}&apos;s memories and one stretch of the road. Fall, and you
              rise again at the start of the chapter.
            </li>
            <li>
              <strong>Grey, then colour.</strong> A chapter starts with its picture in grey, and the land greys with it. It
              has three stretches: ride one well and a third of the picture comes back in colour, and the land with it. At the
              end the place itself comes into sight and blooms, and the poem comes back as far as you won it.
            </li>
            <li>
              <strong>Each chapter asks something else</strong>, and its card says what: follow Áine&apos;s ribbon exactly (the
              bar shows how much of the way you kept to it, and the gold mark how much brings it all back; at its bends trees stand,
              and what hunts you runs into them), dodge the trees that dance to the drum with your animal friends, give hearts in the
              graveyard, catch the hunt in traps, bring it down with the bow, cut the ropes of the penned beasts with the sword (X as the
              ring closes on the knot), fight with everything and the runes too, ride the lights of a rune lying in the grass, round up
              sheep, ride through the black cores of the rot while they are open so spring comes back, and weave a wreath in order.
              In the graveyard of <em>Never again</em> there are no weapons at all: the hunt is still on, and you can only outride it while you give your hearts.
              Three crashes in a chapter, and its memory is lost.
            </li>
            <li>
              <strong>Your hearts are yours to give.</strong> Some stand by the road, half taken by the rot. Ride through their
              ring to give them a heart (never your last); they thank you, and go. It is worth it: where a heart is given the land
              greens, and the memory comes closer (each heart brings it a little nearer, up to almost a third of it). Pass them by and
              the rot takes them: they come after you in the next chapter. Only the souls of a memory you win back count, and the end
              depends on them.
            </li>
            <li>
              <strong>Three crossroads, four ends.</strong> Halfway through chapters 8, 10 and 12 the road parts, with a forest between
              the two ways that no one rides through: steer into one. Left, her way: quieter to the chapter&apos;s end, and you keep the
              memory as hers. Right, the land&apos;s way: darker and harder to the chapter&apos;s end, and you see the same moment wide,
              what the rot did to the land. Give most of the three to the land and spring comes; keep most as hers and the land never
              comes all the way back into colour. Save at least one soul more than you lose, and he is with you at the end.
              That makes four ends. After the twelfth memory comes one last, quiet ride: on it you must give a heart away, at the
              old well where the two ways meet. That is not a loss but an offering. (If it is your last heart, it takes you, and you
              ride the road again.) A finished story cannot be continued: the next one starts from the first memory. The book keeps the
              ends you have found.
            </li>
          </ul>
        ),
      },
      {
        id: "endless",
        label: "Endless",
        content: (
          <>
            <ul className="ls-help">
              <li>
                <strong>Ride as far as you can</strong>, on any rider and mount. It starts gently: one monster at a time, and
                more kinds the further you get. Weapons and now and then a heart lie on the road.
              </li>
              <li>
                <strong>The score</strong> is the kilometres, the souls you save and the garlands you weave. Now and then a hamlet or
                a village waits by the road: ride through its glowing ring to give it a heart (never your last). Every task you
                finish (the missions below) gives a heart back.
              </li>
              <li>
                <strong>The garland</strong>, now and then: flowers grow on the road three at a time, a red campion, a yellow primrose
                and a bluebell. Ride through the ones it wants, in order (shown in the bar). A wrong one undoes it. Every right flower is a golden
                bough, a whole garland six more: spend them at the forge. From ten minutes it wants four flowers, from twenty-five five; a
                <em>mirrored</em> garland (⇄) wants them the other way round.
              </li>
              <li>
                <strong>Every five minutes the land does something</strong>: a storm, a run of fords, rune-stones, the Colossus.
                Then it goes quiet for a while.
              </li>
              <li>An animal eaten by the rot costs you points.</li>
            </ul>
            <h3 className="ls-h3">Missions · score ×{save.multiplier}</h3>
            <p className="ls-muted ls-small">
              Each one you finish raises your score multiplier by one, for good, and opens new riders and mounts. Three are
              open at a time, each to be done within a single run.
            </p>
            <ol className="ls-missions">
              {save.open.map((i) => (
                <li key={i}>{missionAt(i).text}</li>
              ))}
            </ol>
            <h3 className="ls-h3">Opens as you grow</h3>
            <ul className="ls-unlocks">
              {[...RIDERS, ...MOUNTS]
                .filter((x) => x.unlock > 1)
                .sort((a, b) => a.unlock - b.unlock)
                .map((x) => (
                  <li key={x.id} className={save.multiplier >= x.unlock ? "is-open" : ""}>
                    ×{x.unlock}: {x.name} {save.multiplier >= x.unlock ? "✓" : "🔒"}
                  </li>
                ))}
            </ul>
          </>
        ),
      },
      {
        id: "extreme",
        label: "The hunt",
        content: (
          <ul className="ls-help">
            <li>
              <strong>Five minutes</strong> in The Rot, on any rider. Fewer obstacles, more monsters, no fords, villages or
              garlands: weapons and hearts lie on the road, more of them than elsewhere, and there is no limit to the hearts you carry. The monsters come more and more ({EXTREME.hunters[0]} at once at first, up to {EXTREME.hunters[EXTREME.hunters.length - 1]}).
            </li>
            <li>
              <strong>What counts</strong> is how many you bring down, by any means: arrows, traps, the sword, trees, rocks and
              the green fire. And whether you are still riding when the time is up.
            </li>
            <li>
              <strong>Keep picking up</strong>: bows, traps, swords, rune-stones and hearts. Catch a crossing animal and it stands
              between you and the last blow, once.
            </li>
            <li>Near the end the Colossus comes.</li>
          </ul>
        ),
      },
      {
        id: "keys",
        label: "Controls",
        content: (
          <table className="ls-keys">
            <tbody>
              {[
                ["← →  or  A D", "Steer"],
                ["↑  or  W", "Jump"],
                ["↓  or  S", "Duck"],
                ["Mouse: point, hold the button, let go", "Aim the bow and shoot"],
                ["Space (hold, then let go)", "The bow, with the swinging line"],
                ["R or E, then the arrow", "Cast the rune you carry: press the arrow that lights up"],
                ["X", "Sword"],
                ["Z", "Drop a trap"],
                ["C or Shift", "Your rider's ability"],
                ["P or Enter (or Esc)", "Pause. In full screen Esc also leaves full screen, so P or Enter is better."],
                ["F", "Full screen"],
                ["Phone: left stick", "Steer (the further you push, the harder she turns); flick up to jump, down to duck; while casting, push the arrow that lights up. Or turn on finger steering in Settings."],
                ["Phone: right stick", "Push to aim and draw, let go to shoot"],
              ].map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ),
      },
    ];
    menu = (
      <section className="ls-panel is-text" aria-labelledby="ls-help-title">
        <Ornament />
        {x}
        <h2 id="ls-help-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          How to play
        </h2>
        <Tabs id="ls-help" label="How to play" tabs={helpTabs} index={helpTab} onIndex={setHelpTab} />
      </section>
    );
  } else if (screen === "settings")
    menu = (
      <section className="ls-panel is-text" aria-labelledby="ls-settings-title">
        <Ornament />
        {x}
        <h2 id="ls-settings-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Settings
        </h2>
        {settingsList}
      </section>
    );

  /* what the game gave: a card while the world holds still */
  const glade = moment?.kind === "glade";
  const momentCard = moment && (
    <div key={moment.key} className={`ls-moment is-${moment.kind}`} role="dialog" aria-modal="false" aria-labelledby="ls-moment-name">
      <Ornament />
      <span className="ls-kicker">{glade ? "The Glade · healed" : "The Village · saved"}</span>
      <h2 id="ls-moment-name" className="ls-moment-name">
        {glade ? "The glade breathes again" : moment.village}
      </h2>
      {!glade && <p className="ls-moment-names">{moment.names.join(" & ")}</p>}
      <div className="ls-moment-row">
        <Sapling big={!glade} />
        <div className="ls-moment-gain">
          <p className="ls-kicker">What you got</p>
          <ul className="ls-gains">
            <li>
              <span className="ls-gain-ico is-souls" aria-hidden="true">
                +{glade ? 0 : 2}
              </span>
              <span>
                <strong>souls</strong> · {Math.min(moment.souls, moment.need)} of {moment.need} for the gate
                <span className="ls-gain-bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (moment.souls / moment.need) * 100)}%` }} />
                </span>
              </span>
            </li>
            {glade && moment.gift && (
              <li>
                <span className="ls-gain-ico" aria-hidden="true">
                  {ico(GIFT_ICON[moment.giftId ?? ""] ?? "bow", "✦")}
                </span>
                <span>
                  <strong>{["hound", "raven", "doe"].includes(moment.giftId ?? "") ? "a friend:" : "a gift:"}</strong> {moment.gift}
                </span>
              </li>
            )}
            {glade && moment.memory >= 0 && (
              <li className="is-mem">
                <span className="ls-gain-ico is-mem" aria-hidden="true">
                  {moment.memory + 1}
                </span>
                <span>
                  <strong>memory {moment.memory + 1}</strong> of {MEMORIES.length}
                  {moment.clear ? ": it comes back clear" : ": it comes back, still in mist"}
                </span>
              </li>
            )}
            {glade ? (
              <li className="is-cost">
                <span className="ls-gain-ico" aria-hidden="true">
                  {ico("heart", "♥")}
                </span>
                <span>your heart stays · {moment.hearts} · the animals led the villagers into the woods</span>
              </li>
            ) : (
              <li className="is-cost">
                <span className="ls-gain-ico" aria-hidden="true">
                  {ico("heartEmpty", "♡")}
                </span>
                <span>you gave a heart · {moment.hearts} left · the glade stays in the rot</span>
              </li>
            )}
          </ul>
          {!glade && moment.line && <p className="ls-moment-line">“{moment.line}”</p>}
        </div>
      </div>
      <button type="button" ref={momentBtn} className={`ls-btn ${moment.memory >= 0 ? "is-mem" : "is-go"}`} onClick={rideOn}>
        {moment.memory >= 0 ? `${moment.clear ? "Clear" : "Read"} memory ${moment.memory + 1}` : "Ride on"}
      </button>
      <span className="ls-moment-hint" aria-hidden="true">
        Space or Enter
      </span>
    </div>
  );

  const statTable = (caption: string, rows: [string, React.ReactNode][]) => (
    <table className="ls-stats">
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  const monsterRows = (st: Stats): [string, React.ReactNode][] => [
    ["Shot", st.arrowKills],
    ["Into trees and rocks", st.crashed],
    ["Burned", st.pitted],
    ["Trapped", st.trapped],
    ["By the sword", st.swordKills],
    ["In all", st.kills ?? st.arrowKills + st.crashed + st.pitted + st.trapped + st.swordKills],
  ];

  if (!loaded) return <div className="ls" aria-busy="true" />;
  const h = hud;
  const r = mode === "endless" || mode === "extreme" ? choiceOf(save).rider : brigidOf(save).rider;
  const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const dialog = paused || swordCard || memoryCard !== null || bookPlay !== null || introCard !== null || !!moment || screen === "over";

  return (
    <div className={`ls${playing ? " is-playing" : ""}${save.settings.calm ? " is-calm" : ""}${full ? " is-full" : ""}`} ref={rootRef}>
      {opening && (
        <BookPlayer
          book={PROLOGUE}
          withTitle
          label="The prologue"
          endLabel={opening === "ride" ? "Ride ▶" : "Close"}
          calm={save.settings.calm}
          onDone={() => {
            const then = opening;
            setOpening(null);
            prologueDone.current = true;
            update((s) => ({ ...s, introSeen: true, prologueBook: true }));
            if (then === "ride") ride("mission");
          }}
        />
      )}
      {watchBook !== null && bookOf(watchBook.i, watchBook.face) && (
        <BookPlayer
          book={bookOf(watchBook.i, watchBook.face)!}
          withTitle
          label={`The memory: ${MEMORIES[watchBook.i].title}`}
          calm={save.settings.calm}
          endLabel="Close"
          onDone={() => setWatchBook(null)}
        />
      )}
      {playing && (
        <div className="ls-hud" inert={dialog}>
          <div className="ls-hud-row">
            {h && h.mode === "extreme" ? (
              <>
                <span className="ls-dist">
                  <strong className={`ls-souls${h.timeLeft < 60 ? " is-late" : ""}`} aria-label={`${clock(h.timeLeft)} left`}>
                    {clock(h.timeLeft)}
                  </strong>
                  <strong className="ls-souls is-small"> · {h.kills} brought down</strong>
                  <span className="ls-boughs"> · 🌿 {h.boughs}</span>
                </span>
                <span className="ls-score">best {fmt(save.bestKills ?? 0)}</span>
              </>
            ) : h && h.mode !== "endless" ? (
              <span className="ls-dist">
                <strong className="ls-souls">
                  {h.mode === "tutorial" ? "Tutorial" : `${BIOMES[h.land].name} · ${Math.min(h.souls + (h.chapter ? 1 : 0), h.need)}/${h.need}`}
                </strong>
                <span className="ls-muted"> {h.mode === "tutorial" ? `· ${h.biome}` : "chapters"}</span>
              </span>
            ) : (
              <>
                <span className="ls-dist">
                  <strong className="ls-souls">{km(h?.metres ?? 0)}</strong>
                  <strong className="ls-souls is-small">
                    {" "}
                    · {h?.souls ?? 0} {h?.souls === 1 ? "soul" : "souls"}
                  </strong>
                  <span className="ls-muted">
                    {" "}
                    · {h?.kmh ?? 0} km/h{h?.event ? ` · ${h.event}` : ""}
                  </span>
                  <span className="ls-boughs"> · 🌿 {h?.boughs ?? 0}</span>
                </span>
                <span className="ls-score">
                  {fmt(h?.score ?? 0)} <span className="ls-mult">×{h?.multiplier ?? save.multiplier}</span>
                </span>
              </>
            )}
            {h?.finale ? (
              <button type="button" className="ls-pause ls-skip" onClick={() => gameRef.current?.skipFinale()}>
                Skip ▶▶
              </button>
            ) : (
              <button type="button" className="ls-pause" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>
                {paused ? "▶" : "❚❚"}
              </button>
            )}
          </div>
          {h?.chapter && (
            <div
              className="ls-chapter-bar"
              role="group"
              aria-label={`${MEMORIES[h.chapter.memory].title}: ${h.chapter.label}; ${h.chapter.ribbon ? `on the ribbon ${Math.round(h.chapter.ribbon.pct * 100)} percent of the way, ${Math.round(h.chapter.ribbon.whole * 100)} percent brings all of it back` : h.chapter.need > 0 ? (h.chapter.goal >= h.chapter.need ? "all done, the place is near" : "") : `${Math.round(h.chapter.forget * 100)} percent of the way to the place`}`}
            >
              <span className="ls-chapter-thumb" aria-hidden="true">
                <MemPic i={h.chapter.memory} state="mist" frac={h.chapter.frac} />
              </span>
              <span className="ls-chapter-name" aria-hidden="true">
                {MEMORIES[h.chapter.memory].title}
              </span>
              <span className="ls-chapter-goal" aria-hidden="true">
                {h.chapter.label}
              </span>
              {h.chapter.ribbon ? (
                // the ribbon: how much of the way she has kept to it, and the mark that brings it all back
                <span className="ls-chapter-road is-ribbon" aria-hidden="true" title={`Keep to the ribbon: ${Math.round(h.chapter.ribbon.whole * 100)}% of the way brings the whole memory back`}>
                  <span className="ls-ribbon-meter">
                    <span style={{ width: `${Math.round(Math.min(1, h.chapter.ribbon.pct) * 100)}%` }} className={h.chapter.ribbon.pct >= h.chapter.ribbon.whole ? "is-whole" : ""} />
                    <i style={{ left: `${Math.round(h.chapter.ribbon.whole * 100)}%` }} />
                  </span>
                  <em>
                    on the ribbon {Math.round(h.chapter.ribbon.pct * 100)}% · {Math.round(h.chapter.ribbon.whole * 100)}% for all of it
                  </em>
                </span>
              ) : h.chapter.need > 0 ? (
                // what the chapter asks: one stone per task, lit as it is done; the place shows when all are lit
                <span className={`ls-chapter-road is-tasks${h.chapter.need > 8 ? " is-many" : ""}`} aria-hidden="true" title="What this chapter asks of you: the place where it happened shows once every stone is lit">
                  {Array.from({ length: h.chapter.need }, (_, k) => (
                    <span key={k} className={`ls-task-pip${k < h.chapter!.goal ? " is-done" : ""}`} />
                  ))}
                  <b className={h.chapter.goal >= h.chapter.need ? "is-open" : ""}>⌂</b>
                  {h.chapter.goal >= h.chapter.need && <em>the place is near</em>}
                </span>
              ) : (
                <span className="ls-chapter-road" aria-hidden="true" title="The way to the place where it happened">
                  <span className="ls-road-line">
                    <span style={{ width: `${Math.max(0, h.chapter.forget * 100)}%` }} />
                    <i style={{ left: `${Math.max(0, h.chapter.forget * 100)}%` }} />
                  </span>
                  <b>⌂</b>
                </span>
              )}
            </div>
          )}
          <div className="ls-hud-row is-small">
            {(h?.hearts ?? 0) > (h?.maxHearts ?? 3) ? (
              // more hearts than the row holds (the hunt has no limit): one heart and the count
              <span className="ls-hearts is-many" aria-label={`${h?.hearts ?? 0} hearts`}>
                <span className="is-full" aria-hidden="true">
                  {ico("heart", "♥")}
                </span>
                <b aria-hidden="true">×{h?.hearts}</b>
              </span>
            ) : (
              <span className="ls-hearts" aria-label={`${h?.hearts ?? 0} of ${h?.maxHearts ?? 3} hearts`}>
                {Array.from({ length: h?.maxHearts ?? 3 }, (_, i) => (
                  <span key={i} className={i < (h?.hearts ?? 0) ? "is-full" : ""} aria-hidden="true">
                    {ico(i < (h?.hearts ?? 0) ? "heart" : "heartEmpty", "♥")}
                  </span>
                ))}
              </span>
            )}
            <span
              className="ls-items"
              role="group"
              aria-label={`${h?.skills && h.skills.length < SKILL_OF.length ? `Not yet remembered: ${SKILL_OF.filter((k) => !h.skills!.includes(k)).map((k) => SKILL_INFO[k].name).join(", ")}. ` : ""}${h?.arrows ?? 0} arrows, ${h?.swords ?? 0} swords, ${h?.traps ?? 0} root traps${h?.rune ? `, the rune ${SPELLS[h.rune].name}` : ""}${h?.homing ? `, ${h.homing} wind arrows` : ""}${h?.companion ? `, ${(h.companions ?? 1) > 1 ? `${h.companions} animals guard` : `a ${h.companion} guards`} you${h.companionRest ? ", resting" : ""}` : ""}`}
            >
              <span
                title="Arrows (mouse: point and hold; Space: hold, let go to shoot)"
                className={`ls-item${h?.arrows ? "" : " is-none"}${slotCls("bow")}${mode === "tutorial" && tutStep === 7 ? " is-teach" : ""}`}
                aria-hidden="true"
              >
                {ico("bow", "🏹")} <b>{h?.arrows ?? 0}</b>
                {slotLock("bow")}
                {!!h?.homing && <span className="ls-homing">+{h.homing} wind</span>}
                {mode === "tutorial" && tutStep === 7 && <span className="ls-teach">Hold Space · let go when the line points at it</span>}
              </span>
              <span title="Swords (X)" className={`ls-item${h?.swords ? "" : " is-none"}${slotCls("sword")}${mode === "tutorial" && tutStep === 9 ? " is-teach" : ""}`} aria-hidden="true">
                {ico("sword", "🗡")} <b>{h?.swords ?? 0}</b>
                {slotLock("sword")}
                {mode === "tutorial" && tutStep === 9 && <span className="ls-teach">X · when it is on your neck</span>}
              </span>
              <span title="Root traps (Z)" className={`ls-item${h?.traps ? "" : " is-none"}${slotCls("trap")}${mode === "tutorial" && tutStep === 8 ? " is-teach" : ""}`} aria-hidden="true">
                {ico("trap", "⊗")} <b>{h?.traps ?? 0}</b>
                {slotLock("trap")}
                {mode === "tutorial" && tutStep === 8 && <span className="ls-teach">Z · when it is right behind you</span>}
              </span>
              <span
                title={h?.rune ? `Rune: ${SPELLS[h.rune].name} (R). ${SPELLS[h.rune].help}` : "No rune: ride through a rune-stone"}
                className={`ls-item is-rune${h?.rune ? "" : " is-none"}${slotCls("rune")}${h?.casting ? " is-casting" : ""}${mode === "tutorial" && tutStep === 10 ? " is-teach" : ""}`}
                style={h?.rune ? { color: SPELLS[h.rune].colour } : undefined}
                aria-hidden="true"
              >
                {ico("rune", "ᚑ")} <b>{h?.rune ? SPELLS[h.rune].name : "–"}</b>
                {slotLock("rune")}
                {mode === "tutorial" && tutStep === 10 && <span className="ls-teach">R · watch, then the same arrows</span>}
              </span>
              {!h?.companion && h?.skills && (!h.skills.includes("friends") || h.fresh === "friends") && (
                <span title="Friends of the field: catch an animal crossing the road" className={`ls-item is-none${slotCls("friends")}`} aria-hidden="true">
                  {ico("hound", "✦")}
                  {slotLock("friends")}
                </span>
              )}
              {h?.fresh === "heart" && (
                <span title="A heart to give: ride through the ring round someone by the road" className="ls-item is-teach" aria-hidden="true">
                  ♥
                </span>
              )}
              {h?.companion && (
                <span title={h.companionRest ? "Companion, resting" : "Companion, on guard"} className={`ls-item${h.companionRest ? " is-rest" : ""}`} aria-hidden="true">
                  {ico((h.companion === "fox" ? "hound" : h.companion === "hare" ? "doe" : h.companion) as "hound" | "raven" | "doe", "✦")}
                  {h.companionRest && <span className="ls-zz">z</span>}
                  {(h.companions ?? 1) > 1 && <b>×{h.companions}</b>}
                </span>
              )}
              <span className="ls-focus" title="Calm: time slows while the bow is drawn" aria-hidden="true">
                <span style={{ width: `${Math.round((h?.focus ?? 1) * 100)}%` }} />
              </span>
              <span className={`ls-ability${(h?.abilityReady ?? 1) >= 1 ? " is-ready" : ""}`} title={`${r.ability} (C or Shift): ${r.abilityHelp}`}>
                <kbd>C</kbd> {r.ability} {(h?.abilityReady ?? 1) >= 1 ? "ready" : `${Math.round((h?.abilityReady ?? 0) * 100)}%`}
              </span>
            </span>
            {mode === "endless" && h?.lamp && (
              <span
                className={`ls-lamp${h.lamp.mirror ? " is-mirror" : ""}`}
                aria-label={`Garland${h.lamp.mirror ? ", mirrored: take them from the last to the first" : ""}: wants ${h.lamp.want.map((c) => LAMP_NAMES[c]).join(", ")}; ${h.lamp.got} of ${h.lamp.want.length} in`}
                title={h.lamp.mirror ? "A mirrored garland: take its flowers from the last to the first" : "The garland wants these flowers, in this order"}
              >
                <span className="ls-lamp-ico" aria-hidden="true">✿</span>
                {h.lamp.mirror && <span className="ls-lamp-mirror" aria-hidden="true">⇄</span>}
                {h.lamp.want.map((c, i) => {
                  const n = h.lamp!.want.length;
                  const inLamp = h.lamp!.mirror ? i >= n - h.lamp!.got : i < h.lamp!.got;
                  return <span key={i} className={`ls-lamp-dot is-${c}${inLamp ? " is-in" : ""}`} aria-hidden="true" />;
                })}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className="ls-stage"
        ref={stageRef}
        onPointerMove={(e) => {
          if (e.pointerType === "touch" && finger.current?.id === e.pointerId) {
            const c = canvasRef.current;
            const g = gameRef.current;
            if (!c || !g) return;
            const rr = c.getBoundingClientRect();
            g.steerToView(g.viewPoint(e.clientX - rr.left, 0).x);
            const f = finger.current;
            const dy = e.clientY - f.y0;
            if (!f.flicked && Date.now() - f.t0 < 300 && Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(e.clientX - f.x0)) {
              f.flicked = true;
              const k = dy < 0 ? "up" : "down";
              g.key(k, true);
              g.key(k, false);
            }
            return;
          }
          if (e.pointerType !== "mouse" || screen !== "play") return;
          const c = canvasRef.current;
          const g = gameRef.current;
          if (!c || !g) return;
          const rr = c.getBoundingClientRect();
          const p = g.viewPoint(e.clientX - rr.left, e.clientY - rr.top);
          g.setPointer(p.x, p.y);
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "touch" && save.settings.finger && screen === "play" && !dialog && !finger.current) {
            if ((e.target as HTMLElement).closest("button, a, input, [role=dialog]")) return;
            const c = canvasRef.current;
            const g = gameRef.current;
            if (!c || !g) return;
            try {
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            } catch {
              /* a pointer the browser no longer knows: steer without capture */
            }
            finger.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: Date.now(), flicked: false };
            const rr = c.getBoundingClientRect();
            g.steerToView(g.viewPoint(e.clientX - rr.left, 0).x);
            return;
          }
          if (e.pointerType !== "mouse" || e.button !== 0 || screen !== "play" || dialog) return;
          if ((e.target as HTMLElement).closest("button, a, input, [role=dialog]")) return;
          const c = canvasRef.current;
          const g = gameRef.current;
          if (!c || !g) return;
          const rr = c.getBoundingClientRect();
          const p = g.viewPoint(e.clientX - rr.left, e.clientY - rr.top);
          g.setPointer(p.x, p.y);
          g.key("aim", true);
        }}
        onPointerCancel={(e) => {
          if (finger.current?.id === e.pointerId) {
            finger.current = null;
            gameRef.current?.steerToView(null);
          }
        }}
        onPointerUp={(e) => {
          if (finger.current?.id === e.pointerId) {
            finger.current = null;
            gameRef.current?.steerToView(null);
            return;
          }
          if (e.pointerType !== "mouse" || screen !== "play") return;
          gameRef.current?.key("aim", false);
        }}
        tabIndex={playing ? 0 : -1}
        role={playing ? "application" : undefined}
        aria-roledescription={playing ? "game" : undefined}
        aria-label={
          playing
            ? "The Long Spring. Left and right arrows steer, up jumps, down ducks, hold Space or the mouse button to draw the bow, R casts a rune, X sword, Z trap, C ability, Escape pauses."
            : undefined
        }
      >
        <canvas ref={canvasRef} className="ls-canvas" aria-hidden="true" />
        {intro < 2 && !playing && (
          <div className={`ls-splash is-${intro}`} role="img" aria-label="Marcel Šedo Studio presents The Long Spring">
            <div className="ls-intro-logo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STUDIO_LOGO }} />
            <div className="ls-intro-title" aria-hidden="true">
              <span className="ls-intro-h">The Long Spring</span>
              <span className="ls-intro-tag">Give your heart to the land.</span>
            </div>
            <span className="ls-intro-skip" aria-hidden="true">
              any key to skip
            </span>
          </div>
        )}
        {!playing && (
          <div className="ls-menu">{menu}</div>
        )}
        {screen === "title" && fsButton("ls-fs")}
        {screen === "play" && fsButton("ls-fs is-icon")}
        {screen === "play" && forkHint && (
          <div className="ls-forkhint" role="status">
            <div className="ls-forkhint-box is-her">
              <p className="ls-kicker">A crossroads</p>
              <b>← Her way</b>
              <span>under Áine&apos;s ribbons: quieter, the memory as she lived it</span>
            </div>
            <div className="ls-forkhint-box is-land">
              <b>The land&apos;s way →</b>
              <span>where the wild ones wait: darker, harder, more to heal</span>
              <em>Steer into one: no one rides through the forest between them.</em>
            </div>
          </div>
        )}
        {screen === "play" && choice && (
          <div className="ls-overlay is-choice" role="dialog" aria-modal="true" aria-labelledby="ls-choice-title">
            <div className="ls-choice">
              <p className="ls-kicker">A crossroads · {MEMORIES[choice.memory].title}</p>
              <h2 id="ls-choice-title" className="ls-choice-title">
                Which way?
              </h2>
              <div className="ls-choice-ways">
                <button type="button" className="ls-way is-her" onClick={() => pickWay("her")} autoFocus>
                  <span className="ls-way-key" aria-hidden="true">←</span>
                  <span className="ls-way-name">Her way</span>
                  <span className="ls-way-to">to {MEMORIES[choice.memory].sign.replace(/\.$/, "").toLowerCase()}: the memory as she lived it</span>
                </button>
                <button type="button" className="ls-way is-land" onClick={() => pickWay("land")}>
                  <span className="ls-way-key" aria-hidden="true">→</span>
                  <span className="ls-way-name">The land&apos;s way</span>
                  <span className="ls-way-to">
                    to {(MEMORIES[choice.memory].earth?.text.split("\n")[0] ?? "the land").replace(/[,;:.]$/, "").toLowerCase()}: the same moment, seen wide. Costs a heart (never your last).
                  </span>
                </button>
              </div>
              <div className="ls-countdown" role="timer" aria-label={`${Math.ceil(choiceLeft)} seconds to choose`}>
                <span className="ls-countdown-bar" style={{ transform: `scaleX(${choiceLeft / 5})` }} />
              </div>
              <p className="ls-small ls-muted">If you do not choose, she keeps to her own way.</p>
            </div>
          </div>
        )}
        {screen === "play" && h?.casting && (
          <div className="ls-wpad" aria-label="Rune strokes">
            {(["up", "left", "right", "down"] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={`ls-wpad-btn is-${d}`}
                aria-label={d}
                onPointerDown={(e) => {
                  e.preventDefault();
                  gameRef.current?.key(d, true);
                }}
                onPointerUp={() => gameRef.current?.key(d, false)}
                onPointerLeave={() => gameRef.current?.key(d, false)}
              >
                {{ up: "↑", left: "←", right: "→", down: "↓" }[d]}
              </button>
            ))}
          </div>
        )}
        {screen === "play" && headline && (
          <div key={headline.key} className="ls-headline" role="status">
            <p className="ls-headline-text">{headline.text}</p>
            <p className="ls-headline-sub">{headline.sub}</p>
          </div>
        )}
        {screen === "play" && introCard === MEMORIES.length && (
          <div className="ls-overlay is-intro" role="dialog" aria-modal="true" aria-labelledby="ls-intro-title" aria-describedby="ls-intro-task">
            <div className="ls-intro-card is-epilogue">
              <p className="ls-kicker">Epilogue</p>
              {lostLine && (
                <p className="ls-lost-line" role="status">
                  {lostLine} Ride the last road again.
                </p>
              )}
              <h2 id="ls-intro-title" className="ls-ch-title">
                The last road
              </h2>
              <p className="ls-ch-sign">{EPI_LINE[epiEnding.current]}</p>
              <div id="ls-intro-task" className="ls-task is-offering">
                <p>
                  <span aria-hidden="true">♥ </span>
                  <strong>On this road you will give a heart away</strong>: to the old well where the two ways meet. It is not a
                  loss and not a punishment. It is an offering, for something greater than you.
                </p>
                <p className="ls-small">If it is your last heart, the offering takes you, and you ride the last road again.</p>
              </div>
              <button type="button" className="ls-btn is-go" onClick={closeIntro} ref={introBtn}>
                Ride ▶
              </button>
            </div>
          </div>
        )}
        {screen === "play" && introCard !== null && introCard < MEMORIES.length && (
          <div className="ls-overlay is-intro" role="dialog" aria-modal="true" aria-labelledby="ls-intro-title" aria-describedby="ls-intro-task">
            <div className="ls-intro-card">
              <p className="ls-kicker">
                {MEMORIES[introCard].land > 0 && MEMORIES.findIndex((mm) => mm.land === MEMORIES[introCard].land) === introCard ? `${BIOMES[MEMORIES[introCard].land].name} · ` : ""}
                Chapter {introCard + 1} of {MEMORIES.length}
              </p>
              {lostLine && (
                <p className="ls-lost-line" role="status">
                  {lostLine} Ride it again.
                </p>
              )}
              <BookTitle book={titleBook(introCard, MEMORIES[introCard].title)} />
              <p className="ls-ch-sign">{MEMORIES[introCard].sign}</p>
              <h2 id="ls-intro-title" className="ls-ch-title">
                {MEMORIES[introCard].title}
              </h2>
              <div id="ls-intro-task" className="ls-task">
                <TaskPic rule={MEMORIES[introCard].rule} />
                <p>{taskOf(introCard)}</p>
              </div>
              {MEMORIES[introCard].aine && (
                <p className="ls-aine">
                  <span className="ls-aine-mark" aria-hidden="true" />
                  <span>
                    “{MEMORIES[introCard].aine}”
                    <span className="ls-aine-who"> {introCard >= MEMORIES.findIndex((mm) => mm.title === "Her name") ? `— ${CHILD}` : "— a small voice"}</span>
                  </span>
                </p>
              )}
              {(MEMORIES[introCard].rule === "quiet" || MEMORIES[introCard].unarmed) && (
                <p className="ls-noweapons">
                  <span aria-hidden="true">⚔</span> No weapons in this memory
                </p>
              )}
              {CROSSROADS.includes(introCard) && (
                <p className="ls-task-more is-crossroads">
                  <span aria-hidden="true">⟡</span> A crossroads: at the end of this memory the road parts. Left, keep it as hers. Right, give a heart to
                  the land, and see what the land saw.
                </p>
              )}
              {introCard > 0 && (
                <p className="ls-task-more">
                  <span aria-hidden="true">♥</span> Ride into a villager&apos;s ring to give a heart and save them.
                </p>
              )}
              <button type="button" className="ls-btn is-go" onClick={closeIntro} ref={introBtn}>
                Ride ▶
              </button>
            </div>
          </div>
        )}
        {screen === "play" && h?.finale && (
          <div className="ls-finale-text" aria-live="polite">
            {ENDINGS[endingNow()].verses()[h.finaleT < 3.2 ? 0 : h.finaleT < 6.4 ? 1 : 2]}
          </div>
        )}
        {screen === "play" && mode === "tutorial" && lesson && (
          <div className="ls-lesson" aria-hidden="true">
            <span className="ls-kicker">Tutorial</span>
            {lesson}
          </div>
        )}
        {playing && <div className="ls-danger" style={{ opacity: Math.max(0, (h?.danger ?? 0) - 0.3) }} aria-hidden="true" />}
        {playing && toast && !h?.finale && !moment && !dialog && (
          <p className="ls-toast" aria-hidden="true">
            {toast}
          </p>
        )}
        {playing && weaponHint && !paused && (
          <div className="ls-weapon-hint" aria-hidden="true">
            <p>A monster! Use what you carry:</p>
            <ul>
              {weaponHint.arrows > 0 && (
                <li>
                  <kbd>Space</kbd> bow: hold, aim, let go
                </li>
              )}
              {weaponHint.swords > 0 && (
                <li>
                  <kbd>X</kbd> sword: when it is close
                </li>
              )}
              {weaponHint.traps > 0 && (
                <li>
                  <kbd>Z</kbd> trap: when it is right behind you
                </li>
              )}
              {weaponHint.rune && (
                <li>
                  <kbd>R</kbd> rune: fire all round you
                </li>
              )}
            </ul>
          </div>
        )}
        {playing && banner && introCard === null && (
          <p className="ls-banner" aria-hidden="true">
            {banner}
          </p>
        )}

        {playing && momentCard}

        {paused && screen === "play" && (
          <div className="ls-overlay" role="dialog" aria-modal="true" aria-labelledby={view === "main" ? "ls-pause-title" : "ls-view-title"}>
            <div className={`ls-panel${view === "main" ? "" : " is-text"}${view === "book" ? " is-book" : ""}`}>
              <Ornament />
              {view === "main" ? (
                <>
                  <Close onClick={togglePause} label="Close and ride on" />
                  <h2 id="ls-pause-title" className="ls-h2" tabIndex={-1} ref={pauseHead}>
                    Paused
                  </h2>
                  <div className="ls-stack">
                    <button type="button" className="ls-btn is-go" onClick={togglePause}>
                      Ride on
                    </button>
                    {mode === "mission" && h?.chapter && (
                      <button type="button" className="ls-btn is-ghost" onClick={() => setView("task")}>
                        What this chapter asks
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setView("settings")}>
                      Settings
                    </button>
                    <button type="button" className="ls-btn is-ghost" onClick={() => ride()}>
                      {mode === "mission" ? "Ride this chapter again" : "Start again"}
                    </button>
                    <button
                      type="button"
                      className="ls-btn is-ghost"
                      onClick={() => {
                        gameRef.current?.destroy();
                        setScreen("title");
                      }}
                    >
                      To the menu
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Close onClick={() => setView("main")} label="Close, back to the pause" />
                  <h2 id="ls-view-title" className="ls-h2" tabIndex={-1} ref={viewHead}>
                    {view === "settings" ? "Settings" : view === "task" && h?.chapter ? MEMORIES[h.chapter.memory].title : "Book of Memories"}
                  </h2>
                  {view === "settings" ? (
                    settingsList
                  ) : view === "task" && h?.chapter ? (
                    <div className="ls-task-view">
                      <p className="ls-kicker">
                        Chapter {h.chapter.memory + 1} of {MEMORIES.length}
                      </p>
                      <MemPic i={h.chapter.memory} state="mist" frac={h.chapter.frac} />
                      <div className="ls-task">
                        <TaskPic rule={MEMORIES[h.chapter.memory].rule} />
                        <p>{taskOf(h.chapter.memory)}</p>
                      </div>
                      <p className="ls-muted ls-small">So far: {h.chapter.label}</p>
                    </div>
                  ) : (
                    bookBody
                  )}
                  <div className="ls-stack">
                    <button type="button" className="ls-btn is-ghost" onClick={() => setView("main")}>
                      Back
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {bookPlay !== null && bookOf(bookPlay, memFace) && (
          <BookPlayer
            book={bookOf(bookPlay, memFace)!}
            withTitle={false}
            label={`The memory: ${MEMORIES[bookPlay].title}`}
            calm={save.settings.calm}
            endLabel="Ride on ▶"
            endNote={memThirds < 3 ? "Part of it is still in the mist. Ride the chapter again, without a fault, to win it all back." : undefined}
            onDone={() => {
              setLearnedNote(null);
              setBookPlay(null);
              closeMemory();
            }}
          />
        )}
        {memoryCard !== null && (
          <div className="ls-overlay is-mist" role="dialog" aria-modal="true" aria-labelledby="ls-mem-title" aria-describedby="ls-mem-text">
            <div className="ls-mist-frame">
            <Ornament />
            <div className="ls-mist is-pop">
              <Close onClick={closeMemory} label="Close and ride on" />
              <p className="ls-kicker">
                Chapter {memoryCard + 1} of {MEMORIES.length} · {memThirds >= 3 ? "it all comes back" : memThirds === 2 ? "the land and the memory have almost come back" : memThirds === 1 ? "only a glimpse comes back" : "you lost the memory: ride it again"}
              </p>
              {/* on a wide screen the picture stands beside the poem; the button goes under both */}
              <div className="ls-mist-body">
                <div className="ls-mist-picside">
                  <MemPic i={memoryCard} state="mist" thirds={memThirds} face={memFace} />
                  <p className="ls-mist-sign">{MEMORIES[memoryCard].sign}</p>
                </div>
                <div className="ls-mist-words">
                  <h2 id="ls-mem-title" className="ls-mist-title" tabIndex={-1} ref={memHead}>
                    {MEMORIES[memoryCard].title}
                  </h2>
                  <p id="ls-mem-text" className="ls-mist-text">
                    {partOf(verseOf(memoryCard, memFace), memThirds)}
                  </p>
                  {memThirds >= 3 ? (
                    <Recite title={MEMORIES[memoryCard].title} text={verseOf(memoryCard, memFace)} />
                  ) : (
                    <p className="ls-thirds-why">
                      {memResults[0] ?? ""} <span className="ls-muted">The grey parts stay grey; ride it again from the book to win them back.</span>
                    </p>
                  )}
                  {memFace && (
                    <p className="ls-face-note">{memFace === "land" ? "⟡ Kept as the land's: what the rot did, wider than one hall." : "⟡ Kept as hers: close, and her own."}</p>
                  )}
                  <p className="ls-muted ls-small">Written in the Book of Memories, {BIOMES[MEMORIES[memoryCard].land].name}.</p>
                </div>
              </div>
              <div className="ls-stack">
                <button type="button" className="ls-btn is-go" onClick={closeMemory}>
                  Ride on
                </button>
              </div>
            </div>
            </div>
          </div>
        )}

        {swordCard && (
          <div className="ls-overlay" role="dialog" aria-modal="true" aria-labelledby="ls-sword-title">
            <div className="ls-panel is-blood">
              <Ornament />
              <h2 id="ls-sword-title" className="ls-h2" tabIndex={-1} ref={swordHead}>
                Blood calls the rot
              </h2>
              <p>
                The sword killed it. But its blood has run into the ground, and the rot has smelt it:{" "}
                <strong>two more are crawling out of the fire behind you.</strong>
              </p>
              <p className="ls-muted">
                Every time you use a sword, two new monsters come. Keep it for when one is already on your neck. Arrows, traps,
                rocks, trees and the green fire kill cleanly.
              </p>
              <div className="ls-stack">
                <button
                  type="button"
                  className="ls-btn is-go"
                  onClick={() => {
                    setSwordCard(false);
                    gameRef.current?.markSwordSeen();
                    gameRef.current?.start();
                    stageRef.current?.focus();
                  }}
                >
                  Ride on
                </button>
              </div>
            </div>
          </div>
        )}

        {screen === "over" && result && (
          <div className={`ls-overlay${result.win || view !== "main" ? "" : " is-end"}`} role="dialog" aria-modal="true" aria-labelledby={view === "book" ? "ls-view-title" : "ls-over-title"}>
            <div className={`ls-panel${view === "book" ? " is-text is-book" : result.win ? " is-win" : ""}`}>
              <Ornament />
              {view === "book" ? (
                <>
                  <Close onClick={() => setView("main")} label="Close the book" />
                  <h2 id="ls-view-title" className="ls-h2" tabIndex={-1} ref={viewHead}>
                    Book of Memories
                  </h2>
                  {bookBody}
                  <div className="ls-stack">
                    <button type="button" className="ls-btn is-ghost" onClick={() => setView("main")}>
                      Back
                    </button>
                  </div>
                </>
              ) : result.mode === "tutorial" ? (
                <>
                  <p className="ls-kicker">Tutorial</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    You are ready
                  </h2>
                  <p>
                    {HEROINE} knows how to ride, how to lead the rot into the land, and how a memory is won back. The story
                    begins where the rot is deepest.
                  </p>
                  <div className="ls-stack">
                    <button type="button" className="ls-btn is-go" onClick={() => ride("mission")}>
                      Begin the story
                    </button>
                    <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("title")}>
                      To the menu
                    </button>
                  </div>
                </>
              ) : result.mode === "mission" ? (
                <>
                  <p className="ls-kicker">{result.win ? "The golden gate" : `${HEROINE} has fallen`}</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    {result.win ? "The Long Spring" : result.cause}
                  </h2>
                  {result.win ? (
                    <div className="ls-ending">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="ls-ending-pic" src={ENDINGS[result.ending ?? "alone"].pic} alt={ENDINGS[result.ending ?? "alone"].alt} />
                      <div className="ls-ending-text">
                        <p className="ls-ending-name">{ENDINGS[result.ending ?? "alone"].name}</p>
                        {result.faces && Object.keys(result.faces).length > 0 && (
                          <details className="ls-road-poem">
                            <summary>The poem of your road</summary>
                            {CROSSROADS.filter((i) => result.faces![i]).map((i) => (
                              <p key={i} className="ls-verse">
                                {verseOf(i, result.faces![i])}
                              </p>
                            ))}
                          </details>
                        )}
                        {ENDINGS[result.ending ?? "alone"].verses().map((p, i) => (
                          <p key={i} className="ls-verse">
                            {p}
                          </p>
                        ))}
                        <p className="ls-ending-sum">
                          The crossroads: {CROSSROADS.filter((i) => result.faces?.[i] === "land").length} to the land, {CROSSROADS.filter((i) => result.faces?.[i] === "her").length} hers · Souls: {soulSign(result.souls ?? 0)} ·
                          Ends found: {(save.ends ?? []).length} of 4
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p>
                      The land catches her, as it did once before. She rises again at the start of the chapter{" "}
                      <em>{MEMORIES[Math.min(MEMORIES.length - 1, save.chapterAt ?? 0)].title}</em>.
                    </p>
                  )}
                  {!result.win && (
                  <div className="ls-tables">
                    {statTable("The ride", [
                      ["Memories won back", result.stats.memoriesFound],
                      ["Forgotten", result.stats.memoriesLost ?? 0],
                      ...(result.win ? [["Reborn", `${result.reborn}, from the hearts she had left`] as [string, React.ReactNode]] : []),
                      ["Fords crossed dry", result.stats.fords],
                      ["Runes cast", result.stats.spells],
                      ["Ridden", km(result.metres)],
                    ])}
                    {statTable("The rot", monsterRows(result.stats))}
                  </div>
                  )}
                  {!result.win && (
                  <p className="ls-mem-line">
                    <strong>Remembered:</strong>{" "}
                    {result.memories.length ? result.memories.map((i) => MEMORIES[i].title).join(" · ") : "nothing on this ride"}{" "}
                    <span className="ls-muted">
                      ({save.clear.length}/{MEMORIES.length} in the book)
                    </span>
                  </p>
                  )}
                  <div className="ls-actions">
                    {!result.win && (
                      <button type="button" className="ls-btn is-go" onClick={() => ride("mission")}>
                        Rise again
                      </button>
                    )}
                    <button
                      type="button"
                      className={`ls-btn ${result.win ? "is-go" : "is-ghost"}`}
                      onClick={() => {
                        openBook();
                        setView("book");
                      }}
                    >
                      The book
                    </button>
                    {result.win && (
                      <button type="button" className="ls-btn is-ghost" onClick={() => ride("endless")}>
                        Endless ride
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("title")}>
                      To the menu
                    </button>
                  </div>
                </>
              ) : result.mode === "extreme" ? (
                <>
                  <p className="ls-kicker">The hunt · {result.win ? "you outlasted it" : "it caught you"}</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    {result.cause}
                  </h2>
                  <div className="ls-records">
                    <div>
                      <span className="ls-record-n">{fmt(result.stats.kills)}</span>
                      <span className="ls-record-l">
                        brought down{result.best && <span className="ls-new"> best!</span>}
                      </span>
                      <span className="ls-record-b">best {fmt(save.bestKills ?? 0)}</span>
                    </div>
                    <div>
                      <span className="ls-record-n">{result.win ? clock(EXTREME.time) : km(result.metres)}</span>
                      <span className="ls-record-l">{result.win ? "survived" : "ridden before the end"}</span>
                      <span className="ls-record-b">hunts outlasted: {fmt(save.huntsWon ?? 0)}</span>
                    </div>
                  </div>
                  <div className="ls-tables is-one">
                    {statTable("Brought down", [...monsterRows(result.stats), ["Runes cast", result.stats.spells], ["Ridden", km(result.metres)]])}
                  </div>
                  <div className="ls-actions">
                    <button type="button" className="ls-btn is-go" onClick={() => ride("extreme")}>
                      Hunt again
                    </button>
                    {allSkills(save) && (
                      <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("rider")}>
                        Change rider
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("title")}>
                      To the menu
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="ls-kicker">The run is over · {BIOMES[result.land].name}</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    {result.cause}
                  </h2>
                  <div className="ls-records">
                    <div>
                      <span className="ls-record-n">{km(result.metres)}</span>
                      <span className="ls-record-l">
                        ridden{result.metres >= save.bestMetres && result.metres > 0 && <span className="ls-new"> best!</span>}
                      </span>
                      <span className="ls-record-b">best {km(save.bestMetres)}</span>
                    </div>
                    <div>
                      <span className="ls-record-n">{fmt(result.stats.souls)}</span>
                      <span className="ls-record-l">
                        {result.stats.souls === 1 ? "soul saved" : "souls saved"}
                        {result.stats.souls >= save.bestSouls && result.stats.souls > 0 && <span className="ls-new"> best!</span>}
                      </span>
                      <span className="ls-record-b">best {fmt(save.bestSouls)}</span>
                    </div>
                  </div>
                  <div className="ls-tables">
                    {statTable("The ride", [
                      ["Score", `${fmt(result.score)} (best ${fmt(save.best)})`],
                      ["Villages saved", result.stats.villagesSaved],
                      ["Garlands woven", result.stats.lamps],
                      ["Companions", result.stats.companions],
                      ["Fords crossed dry", result.stats.fords],
                      ["Runes cast", result.stats.spells],
                      ...(result.stats.animalsLost > 0 ? [["Animals eaten", result.stats.animalsLost] as [string, React.ReactNode]] : []),
                    ])}
                    {statTable("The rot", monsterRows(result.stats))}
                  </div>
                  {result.missions.length > 0 && (
                    <div className="ls-done">
                      <h3 className="ls-h3">This run</h3>
                      <ul>
                        {result.missions.map((m) => (
                          <li key={m}>✓ {m}</li>
                        ))}
                      </ul>
                      <p className="ls-muted">Score multiplier now ×{save.multiplier}.</p>
                    </div>
                  )}
                  <div className="ls-actions">
                    <button type="button" className="ls-btn is-go" onClick={() => ride("endless")}>
                      Ride again
                    </button>
                    {allSkills(save) && (
                      <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("rider")}>
                        Change rider
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("title")}>
                      To the menu
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {screen === "play" && (
        <div className="ls-pad is-twin" role="group" aria-label="Touch controls" inert={dialog}>
          {save.settings.finger ? (
            <div className="ls-finger-note" aria-hidden="true">
              steer with a finger on the picture
              <br />
              swipe ↑ jump · ↓ duck
            </div>
          ) : (
            <Stick side="left" label="steer · jump · duck" onMove={leftMove} onUp={leftUp} />
          )}
          <div className="ls-pad-mid">
            {touchBtn("sword", "Sword", ico("sword", "🗡"))}
            {touchBtn("trap", "Drop a trap", ico("trap", "⊗"))}
            {touchBtn("ability", r.ability, "✦")}
            {touchBtn("rune", h?.rune ? `Cast the rune: ${SPELLS[h.rune].name}` : "Cast a rune (none carried)", ico("rune", "ᚑ"), h?.rune ? "is-rune" : "is-none")}
          </div>
          <Stick
            side="right"
            label="aim · let go to shoot"
            onDown={() => gameRef.current?.key("aim", true)}
            onMove={(dx, dy) => {
              if (Math.hypot(dx, dy) > 12) gameRef.current?.setStick(Math.atan2(dx, -dy));
            }}
            onUp={() => {
              gameRef.current?.key("aim", false);
              gameRef.current?.setStick(null);
            }}
          />
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {live}
      </p>
      {tune && <TunePanel onChange={() => setTuneTick((n) => n + 1)} />}
    </div>
  );
}

/** ?tune in the address: sliders for the numbers in TUNE, to set the feel side by side with another game. */
function TunePanel({ onChange }: { onChange: () => void }) {
  const ranges: Record<keyof typeof TUNE, [number, number, number]> = {
    metresPerPx: [0.05, 0.3, 0.01],
    monsterGain: [-0.1, 0.4, 0.01],
    steer: [60, 260, 5],
    steerAccel: [1, 20, 0.5],
    density: [1, 12, 0.5],
    surgeTo: [20, 200, 5],
    lungeFrom: [0, 200, 5],
  };
  return (
    <details className="ls-tune" open>
      <summary>Tune</summary>
      {(Object.keys(ranges) as (keyof typeof TUNE)[]).map((k) => (
        <label key={k}>
          <span>
            {k}: {TUNE[k]}
          </span>
          <input
            type="range"
            min={ranges[k][0]}
            max={ranges[k][1]}
            step={ranges[k][2]}
            value={TUNE[k]}
            onChange={(e) => {
              TUNE[k] = Number(e.target.value);
              onChange();
            }}
          />
        </label>
      ))}
      <textarea readOnly rows={4} value={JSON.stringify(TUNE)} aria-label="Current values, to copy into config.ts" />
    </details>
  );
}
