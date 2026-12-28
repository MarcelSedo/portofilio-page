"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BIOMES, GEAR, MAY, activeGear, equipOf, isMountGear, type MonsterId, MOUNTS, RIDERS, SPELLS, SWATCHES, TUNE, type Look } from "../config";
import { Game, SKILL_INFO, SKILLS, type GameEvent, type Hud, type MayLevel, type Mode, type Skill } from "../game";
import { freshSave, loadSave, missionAt, writeSave, type Save, type Settings, type Stats } from "../meta";
import { setSound, setSoundVolume } from "../sound";
import { holdMusic, setMusic, setMusicBook, setMusicDanger, setMusicLand, setMusicMood, setMusicVolume } from "../music";
import { iconUrls, type IconId } from "../sprites";
import "../styles/long-spring.css";
import { Slab, stoneSkins } from "./Slab";
import { NightScene, NightTitle, RideCards, layoutOf, type NightItem, type NightLayout } from "./NightMenu";
import { WHEN_FACE } from "../menu/rooms";
import { Beasts, HelpBook, Smith, Turntable } from "./Rooms";
import { GearIcon } from "./GearIcon";
import { BookPlayer, BookStill, BookTitle } from "./BookPlayer";
import { PROLOGUE, bookOf, linesOf, titleBook } from "../book/books";
import { HOURS } from "../night";
import { ENDINGS, HEROINE, CHILD, endingId, endingOf, type EndingId, type Face, MEMORIES, RETURN_RUNES, STORY, chapterNo, inStory, nextChapter, storyAt, FIRST_CHAPTER, LAST_CHAPTER, memoryPic, memoryPicFallback, verseOf, type ChapterRule } from "../story";

export type LongSpringProps = { exitHref?: string; exitLabel?: string };

type Screen = "title" | "ride" | "begin" | "credits" | "rider" | "bestiary" | "help" | "settings" | "prologue" | "book" | "play" | "over" | "forge";
/** where × and Esc lead from a page of the menu; everywhere else to the stones */
const BACK: Partial<Record<Screen, Screen>> = { book: "begin", begin: "ride" };
/** the stone each page belongs to */
const STONE_OF: Partial<Record<Screen, NightItem>> = { ride: "ride", begin: "ride", book: "ride", rider: "creatures", forge: "forge", bestiary: "beasts", help: "how", settings: "settings" };
type Result = {
  win: boolean; cause: string; metres: number; score: number; stats: Stats; best: boolean; missions: string[]; word: boolean;
  mode: Mode; land: number; reborn: number; memories: number[]; together?: boolean; ending?: EndingId; souls?: number; faces?: Record<number, Face>;
};
/** which slide of the lantern stands beside each chapter of the help */
const HELP_PICTURE: Record<string, number> = { ride: 0, hunt: 2, things: 1, runes: 6, mission: 4, endless: 2, extreme: 6, keys: 5 };
type Act = "left" | "right" | "up" | "down" | "aim" | "give" | "trap" | "ability" | "rune";

/** the epilogue's first line: what the land is like on the last road */
const EPI_LINE: Record<EndingId, string> = {
  together: "The land is green again. The people of the glens come out to sing and dance along the way, and at the end of it someone is waiting.",
  alone: "The trees are in blossom, and her green ribbons hang in them. Listen: a child laughing, in the wind.",
};
const KEYS: Record<string, Act> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  Space: "aim", KeyZ: "trap", KeyJ: "trap", KeyC: "ability", KeyL: "ability", ShiftLeft: "ability", ShiftRight: "ability", KeyR: "rune", KeyE: "rune",
};

const fmt = (n: number) => Math.floor(n).toLocaleString("en-GB");
const km = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km` : `${Math.floor(m)} m`);
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** four corners pointing out (go full screen) or in (leave it) */
const LAMP_NAMES: Record<string, string> = { green: "red campion", gold: "primrose", blue: "bluebell" };
/** the Wild Hunt has every weapon from the start; the story has none */
const everOf = (_s: unknown): Skill[] => SKILLS;
/** the creatures and the forge open at midnight: once the hour of the cup has been ridden */
const allSkills = (s: Save) => (s.thirds[4] ?? 0) > 0 || s.endings > 0 || (s.skillsEver ?? []).length >= SKILLS.length;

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

/**
 * May Morning's choice: the easy wreath or the hard one. A native modal dialog: Esc or a click outside it closes it,
 * and focus goes back to the button that opened it.
 */
function MayDialog({ open, last, onPick, onClose }: { open: boolean; last: MayLevel; onPick: (lv: MayLevel) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="ls-may"
      aria-labelledby="ls-may-title"
      aria-describedby="ls-may-desc"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => open && onClose()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ls-may-in">
        <Slab seed={6} />
        <h2 id="ls-may-title" className="ls-h2">
          May Morning
        </h2>
        <p id="ls-may-desc" className="ls-may-desc">
          Five minutes, and no monsters: only the road, the flowers and the sheep. Weave a wreath of flowers in the order shown on the right.
          A wreath not finished when the time is up is lost. A crash costs a heart, as everywhere.
        </p>
        <div className="ls-may-choices">
          <button type="button" className={`ls-btn is-big${last === "easy" ? " is-go" : ""}`} onClick={() => onPick("easy")} autoFocus={last === "easy"}>
            The easy wreath
            <span className="ls-btn-sub">
              {MAY.easy.flowers} flowers, a wrong one costs {MAY.easy.lose} · 🌿 {MAY.easy.boughs}, +{MAY.easy.sheep} a sheep
            </span>
          </button>
          <button type="button" className={`ls-btn is-big is-alt${last === "hard" ? " is-go" : ""}`} onClick={() => onPick("hard")} autoFocus={last === "hard"}>
            The hard wreath
            <span className="ls-btn-sub">
              {MAY.hard.flowers} flowers, a wrong one undoes it all · 🌿 {MAY.hard.boughs}, +{MAY.hard.sheep} a sheep
            </span>
          </button>
        </div>
        <button type="button" className="ls-linkbtn ls-may-close" onClick={onClose}>
          Not now <span className="ls-muted">(Esc)</span>
        </button>
      </div>
    </dialog>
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
  light: "Ride through twelve lights. Your own way draws something between them.",
  ribbon: "Follow the glowing ribbon. Stay near it most of the way.",
  dance: "Dodge the trees as they dance to the drum. Three crashes, and the memory is lost.",
  count: "Keep the monsters off the three small lights behind you.",
  plain: "Ride to the place where it happened.",
  quiet: "No weapons here. Outride what hunts you, and light twelve candles on the way.",
  flee: "Run. More of them hunt you than ever: bow (Space), traps (Z), runes (R).",
  trap: "Catch five in your root traps (Z): lay one when it is right behind you.",
  bloom: "Ride through ten black cores while they glow green, and spring spreads out of them.",
  rescue: "Ride up to the pens by the road and open them.",
  give: "Bring three of the king's men back.",
  rune: "Ride through a rune-stone, then press R and the arrow it shows. Cast three.",
  ward: "Nothing hunts you here. Ride over the lights of the signs in the grass, in order: four signs, four trees.",
  fight: "Bring down six of the hunt: arrows, traps and runes.",
  herd: "Round up fourteen sheep: ride into each one.",
  wreath: "No weapons here. Weave a wreath of ten flowers in the order on the right. A wrong one costs three.",
  name: "Ride into the gates that spell her name, letter by letter, in the order on the right.",
};
/** what chapter i asks, in words */
const taskOf = (i: number) => {
  const H = HOURS[i];
  if (H) return H.task;
  const M = MEMORIES[i];
  if (M.last) return `The Colossus hunts you down the ribbon's road. Gather the golden signs; when it is close, press R and draw them. ${RETURN_RUNES.need}, and he remembers. Or bring it down.`;
  if (M.carry) return "Take your daughter to the sea. Three crashes, or one touch of the hunt, and she is taken. Wake ten black cores on the way.";
  if (M.rule === "fight" && M.by === "arrow") return `Bring down ${M.need ?? 5} with the bow: hold Space, let go when the line points at one.`;
  if (M.rule === "fight" && M.need && M.need !== 6) return `Bring down ${M.need} of the hunt, by any means.`;
  if (M.rule === "bloom" && M.need) return `Ride through ${M.need} black cores while they glow green.`;
  return TASKS[M.rule ?? "plain"];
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
      ) : rule === "name" ? (
        <>
          {[14, 34, 54].map((x, k) => (
            <g key={k}>
              <path d={`M${x - 7} 52 L${x - 8} 26 Q${x - 3} 16 ${x + 3} 18 Q${x + 9} 21 ${x + 8} 30 L${x + 8} 52 Z`} fill={k === 1 ? "#9c978a" : "#7a766a"} stroke="#17130e" strokeWidth="1" />
              <path d={`M${x} 24 V48`} stroke="rgba(240,232,208,0.5)" strokeWidth="1.4" />
              {Array.from({ length: k === 0 ? 4 : k === 1 ? 5 : 3 }, (_, j) => <path key={j} d={`M${x - 3.5} ${28 + j * 4} h7`} stroke={k === 1 ? "#eaffee" : "#f0e8d0"} strokeWidth="1.6" />)}
            </g>
          ))}
          <circle cx="34" cy="36" r="17" fill="none" stroke="rgba(160,255,170,0.55)" strokeWidth="1.4" />
          <rect x="66" y="4" width="12" height="52" rx="4" fill="rgba(14,20,14,0.8)" stroke="#9affa8" strokeWidth="1.1" />
          {["Á", "I", "N", "E"].map((l, k) => <text key={l} x="72" y={17 + k * 12} textAnchor="middle" fontSize="9" fontWeight={k === 1 ? 700 : 400} fill={k < 1 ? "#9affa8" : k === 1 ? "#ffffff" : "rgba(240,232,208,0.6)"} fontFamily="Georgia, serif">{l}</text>)}
        </>
      ) : rule === "give" ? (
        <>
          <path d="M18 34 C4 24 8 10 16 12 C18 12 20 14 21 16 C22 14 24 12 26 12 C34 10 38 24 18 34 Z" fill="#ff6a80" stroke="#fff4d8" strokeWidth="1.2" />
          <path d="M28 22 q12 -8 22 2" fill="none" stroke="#ffd0d8" strokeWidth="1.6" strokeDasharray="2 3" />
          <path d="M54 46 l4 -18 l6 -2 l6 2 l4 18 z" fill="#2a2420" stroke="#17130e" strokeWidth="1" />
          <circle cx="64" cy="22" r="6" fill="#2a2420" />
          <circle cx="64" cy="30" r="12" fill="rgba(255,230,220,0.25)" />
          <rect x="4" y="44" width="14" height="12" rx="2.5" fill="#17130e" stroke="#ffd0d8" strokeWidth="1" />
          <text x="11" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ffd0d8" fontFamily="system-ui, sans-serif">X</text>
        </>
      ) : rule === "bloom" ? (
        <>
          <ellipse cx="40" cy="32" rx="34" ry="22" fill="#3b3a35" />
          <ellipse cx="40" cy="32" rx="20" ry="13" fill="#5a8a3e" stroke="#d8ffc8" strokeWidth="1.6" />
          <ellipse cx="40" cy="32" rx="6" ry="4" fill="#7dff6a" stroke="#17130e" strokeWidth="0.9" />
          <ellipse cx="40" cy="32" rx="10" ry="6.5" fill="none" stroke="#7dff4f" strokeWidth="1" strokeDasharray="2 2" />
          <path d="M60 14 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#f4efe2" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : rule === "flee" ? (
        <>
          {/* she runs: the road, and teeth behind */}
          <path d="M40 58 L40 10" stroke="rgba(255,230,170,0.35)" strokeWidth="14" strokeLinecap="round" />
          <circle cx="40" cy="44" r="6" fill="#fff4d8" />
          <path d="M40 34 l-6 -8 M40 34 l6 -8" stroke="#ffe6aa" strokeWidth="2" strokeLinecap="round" />
          {[16, 40, 64].map((x) => (
            <path key={x} d={`M${x - 8} 12 l4 6 l4 -6 l4 6 l4 -6`} fill="none" stroke="#e84a4a" strokeWidth="2" strokeLinejoin="round" />
          ))}
        </>
      ) : (
        <>
          {/* a mark and an arrow: bring them down */}
          <circle cx="44" cy="30" r="20" fill="none" stroke="#ffe6aa" strokeWidth="2" />
          <circle cx="44" cy="30" r="11" fill="none" stroke="#ffe6aa" strokeWidth="2" />
          <circle cx="44" cy="30" r="3.5" fill="#e84a4a" />
          <path d="M8 52 L42 32 M42 32 l-9 1 M42 32 l-4 8 M8 52 l6 -9 M8 52 l10 -2" stroke="#fff4d8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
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
/** the picture for each gift of the Named */
const GIFT_ICON: Record<string, IconId> = { bow: "bow", traps: "trap", rune: "rune", heart: "heart", hound: "hound", raven: "raven", doe: "doe" };

export function LongSpring({ exitHref, exitLabel = "Back" }: LongSpringProps) {
  const [save, setSave] = useState<Save>(() => freshSave());
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<Screen>("title");
  /** the page of the creatures: who rides, or in what colours */
  const [sheetTab, setSheetTab] = useState<"gear" | "look">("gear");
  /** the stone of the menu that is lit, the one a page was opened from, and where they all stand */
  const [stoneAt, setStoneAt] = useState<NightItem>("ride");
  const cameFrom = useRef<NightItem | null>(null);
  const [night, setNight] = useState<NightLayout>(() => layoutOf(1280, 720));
  const [skin, setSkin] = useState<React.CSSProperties>({});
  const [beastAt, setBeastAt] = useState(0);
  const [gearAt, setGearAt] = useState<string>(GEAR[0].id);
  const [hud, setHud] = useState<Hud | null>(null);
  const [toast, setToast] = useState("");
  const [live, setLive] = useState("");
  const [paused, setPaused] = useState(false);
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
  const [, setMemClear] = useState(false);
  const [memThirds, setMemThirds] = useState(3);
  const [memFace, setMemFace] = useState<Face | undefined>(undefined);
  /** a big title over the play, for what changes the rules (no weapons) */
  const [headline, setHeadline] = useState<{ text: string; sub: string; key: number; moment?: boolean } | null>(null);
  const [memResults, setMemResults] = useState<string[]>([]);
  /** the grey picture shown as a chapter begins */
  const [introCard, setIntroCard] = useState<number | null>(null);
  /** the opening pictures: shown before the first ride of the story, or watched again from the menu */
  const [opening, setOpening] = useState<null | "ride" | "watch">(null);
  const prologueDone = useRef(false);
  /** a memory's book watched again from the Book of Memories */
  const [watchBook, setWatchBook] = useState<{ i: number; face?: Face } | null>(null);
  /** the skill the memory just played gave back: said at the end of its book */
  const [, setLearnedNote] = useState<Skill | null>(null);
  const finishedAt = useRef(0);
  /** the end this story is heading for, as it stands */
  const endingNow = () => endingOf(!!saveRef.current.redeemed);
  /** the end the last memory's book shows: the ride's own end while riding, else the last end found */
  const lastEnd = (): EndingId => modeRef.current === "mission" && gameRef.current ? gameRef.current.endingNow() : endingId((saveRef.current.ends ?? []).slice(-1)[0]) ?? endingNow();
  const introOpen = useRef(false);
  const lostNote = useRef("");
  const epiEnding = useRef<EndingId>("together");
  const [weaponHint, setWeaponHint] = useState<{ arrows: number; traps: number; rune: boolean } | null>(null);
  const [lostLine, setLostLine] = useState("");
  const introAt = useRef(0);
  const introBtn = useRef<HTMLButtonElement>(null);
  /** what the pause (or the end) dialog shows: its own buttons, the settings, or the book */
  const [view, setView] = useState<"main" | "settings" | "book" | "task">("main");
  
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
  /** May Morning: the wreath chosen in its dialog (easy or hard), and whether the dialog is open */
  const mayRef = useRef<MayLevel>("easy");
  const [mayAsk, setMayAsk] = useState(false);
  const [mode, setMode] = useState<Mode>("endless");
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const pauseHead = useRef<HTMLHeadingElement>(null);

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
    setSkin(stoneSkins() as React.CSSProperties);
    setBeastAt(Math.max(0, WHEN_FACE.findIndex((f) => s.seenMonsters.includes(f[1]))));
  }, []);

  // the opening: the studio, then the title; any key or click skips it, and lets the music begin
  useEffect(() => {
    if (!loaded) return;
    const calm = saveRef.current.settings.calm;
    const t1 = setTimeout(() => setIntro((i) => (i === 0 ? 1 : i)), calm ? 1400 : 3500);
    const t2 = setTimeout(() => setIntro(2), calm ? 2800 : 6000);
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
  // a painted book has its own music, made as it plays: which book is open, if any
  const bookMusic = opening ? -1 : watchBook !== null ? watchBook.i : bookPlay !== null ? bookPlay : null;
  const bookEnd = lastEnd();
  useEffect(() => {
    if (bookMusic !== null) {
      setMusicBook(bookMusic === 11 && bookEnd === "together" ? 12 : bookMusic);
      setMusicMood("book");
      return;
    }
    if (screen === "play") setMusicMood(finaleOn ? "finale" : "ride");
    else if (screen === "over") setMusicMood(result?.win ? "finale" : "death");
    else setMusicMood("menu");
  }, [screen, finaleOn, result, bookMusic, bookEnd]);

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
      // a dialog over the page closes itself first
      if (e.code !== "Escape" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      if (screen === "over") setView("main");
      else if (reading !== null) setReading(null);
      else if (screen === "prologue" && page > 0) setPage(page - 1);
      else setScreen(BACK[screen] ?? "title");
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
        if (modeRef.current === "mission") return;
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
        setBanner(e.why === "far" ? "The ribbon got away: the mist closes in" : "The mist closes in");
        setTimeout(() => setBanner(""), 2400);
      }
      else if (e.type === "shade") {
        setLive(e.saved ? "You gave a heart. They thank you, and walk away into the woods." : "You passed them by. The rot takes them.");
      }
      else if (e.type === "headline") {
        setHeadline({ text: e.text, sub: e.sub, key: Date.now(), moment: e.moment });
        setLive(`${e.text}. ${e.sub}`);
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
        const line = saveRef.current.redeemed ? "The golden gate. The king walks ahead of you, into the spring." : "The golden gate. Ride on, into the spring.";
        setLive(line);
        setBanner(`✦ ${line}`);
        setTimeout(() => setBanner(""), 5000);
      } else if (e.type === "weaponHint") {
        // only the first few rides
        if ((saveRef.current.weaponHints ?? 0) < 3) {
          update((s) => ({ ...s, weaponHints: (s.weaponHints ?? 0) + 1 }));
          setWeaponHint(e);
          setLive("A monster. Use what you carry: Space for the bow, Z a trap, R the rune.");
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
        setLive("Ten hearts went into the Colossus. He is the king again, and he has gone on ahead.");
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
            chapterAt: e.thirds > 0 ? nextChapter(e.memory) : e.memory,
            memories: s.memories.includes(e.memory) ? s.memories : [...s.memories, e.memory],
            clear: e.thirds >= 3 && !s.clear.includes(e.memory) ? [...s.clear, e.memory] : s.clear,
            faces: e.face ? { ...(s.faces ?? {}), [e.memory]: e.face } : s.faces,
            storyHearts: e.thirds > 0 ? e.hearts : s.storyHearts,
            bookFaces: e.face ? { ...(s.bookFaces ?? {}), [e.memory]: e.face } : s.bookFaces,
          };
        });
        if (modeRef.current === "mission") {
          if (e.thirds > 0) runRef.current.memories.push(e.memory);
          else say(`${e.results[0] ?? ""} The hour begins again.`, true);
          return;
        }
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
            if (bookOf(e.memory, e.face, lastEnd())) {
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
      else if (e.type === "end") {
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
            ...s, best: Math.max(s.best, e.score), bestMetres: Math.max(s.bestMetres, e.metres), bestSouls: Math.max(s.bestSouls, e.stats.souls), bestKills: Math.max(s.bestKills ?? 0, e.stats.kills ?? 0), bestLamps: Math.max(s.bestLamps ?? 0, e.stats.lamps),
          }));
        } else if (e.mode === "extreme") {
          best = e.win && e.score > (saveRef.current.bestMay ?? 0);
          update((s) => ({ ...s, bestMay: e.win ? Math.max(s.bestMay ?? 0, e.score) : s.bestMay, mayWon: (s.mayWon ?? 0) + (e.win ? 1 : 0) }));
        } else if (e.mode === "mission" && e.win) {
          together = !!saveRef.current.redeemed;
          ending = endingOf(together);
          faces = { ...(saveRef.current.faces ?? {}) };
          souls = (saveRef.current.storySaved ?? 0) - (saveRef.current.storyLost ?? 0);
          update((s) => ({
            ...s, wins: s.wins + 1, endings: s.endings + 1, furthestLand: BIOMES.length, checkpoint: 0, chapterAt: FIRST_CHAPTER,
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
    if (m === "mission" && !saveRef.current.prologueBook && !prologueDone.current && storyAt(saveRef.current.chapterAt ?? 0) === FIRST_CHAPTER && !(saveRef.current.thirds ?? []).some((t) => (t ?? 0) > 0)) {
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

  // back in the menu: the ride that was is put away (the menus have a picture of their own)
  useEffect(() => {
    if (!loaded || playing) return;
    gameRef.current?.destroy();
    gameRef.current = null;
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
      startChapter: m === "mission" ? storyAt(s.chapterAt ?? 0) : undefined,
      soulBalance: (s.storySaved ?? 0) - (s.storyLost ?? 0),
      gear: activeGear(s.gear ?? [], s.equip),
      redeemedBefore: !!s.redeemed,
      may: mayRef.current,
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
      skills: m === "mission" ? [] : m === "endless" || m === "tutorial" ? everOf(s) : undefined,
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
      say(`The Wild Hunt: ${c.rider.name} on ${c.mount.name.toLowerCase()}, through the dark and the snow. It only gets harder. ← → to steer.`);
      if (got.length < SKILLS.length)
        say(
          got.length === 0
            ? "You ride with empty hands: you remember nothing yet but the ride, and the hunt will catch you. Play the story and the tutorial: each memory gives back a skill."
            : `You remember ${got.map((k) => SKILL_INFO[k].name.toLowerCase()).join(", ")}. The rest comes back in the story (${SKILLS.filter((k) => !got.includes(k)).map((k) => SKILL_INFO[k].name.toLowerCase()).join(", ")}).`,
          true,
        );
    }
    else if (m === "extreme")
      say(
        `May Morning: five minutes to weave a wreath of ${MAY[mayRef.current ?? "easy"].flowers} flowers in the order on the right. ${mayRef.current === "hard" ? "A wrong flower undoes the whole wreath." : `A wrong flower costs ${MAY.easy.lose}.`} Catch the sheep for more boughs.`,
        true,
      );
    else if (m === "mission")
      void 0;
    const ro = new ResizeObserver(() => game.resize());
    ro.observe(canvasRef.current);
    const hide = () => {
      if (document.hidden && !game.paused) {
        game.pause();
        setPaused(true);
      }
    };
    // another window took the keyboard: let go of every key, and wait for her to come back
    const away = () => {
      game.releaseKeys();
      if (!game.paused && !game.held && !game.hud().finale) {
        game.pause();
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", away);
    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", away);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  useEffect(() => () => gameRef.current?.destroy(), []);
  // the music waits while the page is out of sight, in the menus as on the road
  useEffect(() => {
    const seen = () => holdMusic(document.hidden);
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);

  const togglePause = useCallback(() => {
    const g = gameRef.current;
    if (!g || screen !== "play" || memoryCard !== null) return;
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
  }, [screen, memoryCard]);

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
      if (bookPlay !== null) return;
      // Ctrl+R, Ctrl+C, Alt+arrow and the like belong to the browser
      if (e.ctrlKey || e.metaKey || e.altKey) return;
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
      // Enter pauses too, but never when it presses a button
      const enter = e.code === "Enter" && !paused && !(e.target as HTMLElement | null)?.closest?.("button, a, input, summary");
      if (e.code === "Escape" || e.code === "KeyP" || enter || (e.code === "Space" && gameRef.current?.hud().finale)) {
        e.preventDefault();
        // the end of a memory, a choice: the world is standing still on purpose, the menu would only cover it
        if (!paused && gameRef.current?.hud().hold && !gameRef.current?.hud().finale) return;
        if (gameRef.current?.hud().finale) gameRef.current.skipFinale();
        else togglePause();
        return;
      }
      const a = KEYS[e.code];
      if (!a || paused) return;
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
  }, [screen, paused, togglePause, memoryCard, closeMemory, view, moment, rideOn, introCard, closeIntro, bookPlay]);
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

  const slotCls = (_s: Skill) => "";
  const slotLock = (_s: Skill) => null;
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
          ["slow", "Reduced speed: everything runs at three quarters of the speed, and the signs of return wait twice as long for each stroke"],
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
              style={{ "--v": `${Math.round(save.settings[k] * 100)}%` } as React.CSSProperties}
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
  const pickRider = (i: number) => {
    setBrowse((b) => ({ ...b, rider: i }));
    if (save.multiplier >= RIDERS[i].unlock) update((s) => ({ ...s, rider: RIDERS[i].id }));
  };
  const pickMount = (i: number) => {
    setBrowse((b) => ({ ...b, mount: i }));
    if (save.multiplier >= MOUNTS[i].unlock) update((s) => ({ ...s, mount: MOUNTS[i].id }));
  };
  const pickColour = (slot: keyof Look, colour: string) => update((s) => ({ ...s, looks: { ...s.looks, [bRider.id]: { ...s.looks[bRider.id], [slot]: colour } } }));

  let menu: React.ReactNode = null;
  const openMission = () => {
    setScreen("begin");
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
    update((s) => ({ ...s, skillsEver: everOf(s), prologueBook: true, checkpoint: 0, chapterAt: FIRST_CHAPTER, furthestLand: 0, thirds: [], clear: [], memories: [], soulsTotal: 0, storySaved: 0, storyLost: 0, redeemed: false, runThirds: [], faces: {}, storyHearts: undefined }));
    ride("mission");
  };
  const toTitle = () => setScreen("title");
  /** a stone of the menu was pressed */
  const openStone = (i: NightItem) => {
    cameFrom.current = i;
    if (i === "learn") return ride("tutorial");
    setScreen(({ ride: "ride", creatures: "rider", forge: "forge", beasts: "bestiary", how: "help", settings: "settings" } as const)[i]);
  };
  const back = (label = "Back to the stones") => (
    <button type="button" className="ls-back" onClick={toTitle}>
      {label}
    </button>
  );
  const midnight = "It opens at midnight: ride the story as far as The cup.";
  const shutStones: Partial<Record<NightItem, string>> = allSkills(save) ? {} : { creatures: `The creatures are asleep. ${midnight}`, forge: `The forge is cold. ${midnight}` };
  const x = <Close onClick={toTitle} label="Close, back to the menu" />;

  const openBook = () => {
    setReading(null);
  };
  /** the book opens in the morning, when the night has been ridden to its end; and then all of it, also what was not ridden */
  const bookOpen = save.endings > 0;
  const leaf = (i: number) => {
    const m = MEMORIES[i];
    const end = lastEnd();
    const book = bookOf(i, undefined, end);
    const land = bookOf(i, "land");
    return (
      <article className="ls-mist is-page" aria-label={m.title}>
        <p className="ls-kicker ls-mist-kick">{HOURS[i] ? HOURS[i].time : "A leaf the night did not show"}</p>
        {book && <BookStill book={book} onPlay={() => setWatchBook({ i })} label={`Watch the pages: ${m.title}`} />}
        <h4 className="ls-mist-title">{m.title}</h4>
        <p className="ls-mist-text">{linesOf(i, end).join("\n")}</p>
        {land && land !== book && (
          <div className="ls-otherface is-open">
            <p className="ls-kicker">The same hour, as the land saw it</p>
            <BookStill book={land} onPlay={() => setWatchBook({ i, face: "land" })} label={`Watch the land’s pages: ${m.title}`} />
            <p className="ls-mist-text">{land.pages.flatMap((p) => p.lines.map((l) => l[1])).join("\n")}</p>
          </div>
        )}
        <div className="ls-mist-nav">
          <button type="button" className="ls-chipbtn" onClick={() => setReading(i - 1)} disabled={i === 0}>
            ◂ <span className="sr-only">Previous leaf</span>
          </button>
          <button type="button" className="ls-chipbtn" onClick={() => setReading(null)}>
            All the leaves
          </button>
          <button type="button" className="ls-chipbtn" onClick={() => setReading(i + 1)} disabled={i === MEMORIES.length - 1}>
            <span className="sr-only">Next leaf</span> ▸
          </button>
        </div>
      </article>
    );
  };
  const bookBody = !bookOpen ? (
    <p className="ls-center">The book opens in the morning. Ride the night to its end.</p>
  ) : reading !== null ? (
    leaf(reading)
  ) : (
    <>
      <ul className="ls-mist-grid is-leaves">
        {MEMORIES.map((m, i) => (
          <li key={m.title}>
            <button type="button" className="ls-mist is-card" onClick={() => setReading(i)}>
              <BookTitle book={titleBook(i, m.title)} />
              <span className="sr-only">{m.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="ls-h3">The ends of the night · {new Set((save.ends ?? []).map((e) => endingId(e))).size} of 2</h3>
      <ul className="ls-ends">
        {(Object.keys(ENDINGS) as EndingId[]).map((id) => {
          const found = (save.ends ?? []).some((e) => endingId(e) === id);
          return (
            <li key={id} className={found ? "is-found" : ""}>
              <strong>{found ? ENDINGS[id].name : "· · ·"}</strong>
              <span className="ls-muted"> {ENDINGS[id].hint}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
  /** the road of the night: seven gates from dusk to morning. Any that she has reached can be ridden from */
  const nightRoad = (
    <ol className="ls-night" aria-label="The road of the night">
      {STORY.map((i) => {
        const now = storyAt(save.chapterAt ?? 0);
        const got = (save.thirds[i] ?? 0) > 0 || i <= now || save.endings > 0;
        const h = HOURS[i];
        return (
          <li key={i} className={`${got ? "is-got" : ""}${i === now ? " is-now" : ""}`}>
            {got ? (
              <button type="button" onClick={() => rideChapter(i)} aria-label={`Ride from ${h.time}: ${h.name}${i === now ? ", where you are" : ""}`}>
                <span className="ls-night-gate" aria-hidden="true" />
                <span className="ls-night-time" aria-hidden="true">{h.time}</span>
                <span className="ls-night-name" aria-hidden="true">{h.name}</span>
              </button>
            ) : (
              <span className="ls-night-shut">
                <span className="ls-night-gate" aria-hidden="true" />
                <span className="ls-night-time">{h.time}</span>
                <span className="sr-only">, not reached yet</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );

  if (screen === "title")
    menu = (
      <>
        <NightTitle
          layout={night}
          sel={stoneAt}
          onSel={setStoneAt}
          onPick={openStone}
          shut={shutStones}
          from={cameFrom.current}
          headRef={headRef}
          hints={{
            ride: "The story, the Wild Hunt, or a May morning",
            learn: "The ride, the bow, the traps and the runes. It can’t kill you",
            creatures: "Who rides, and on whom",
            forge: `Goibniu’s fire: ${fmt(save.boughs ?? 0)} golden boughs to spend`,
            beasts: `One king, seven faces: ${save.seenMonsters.length} met`,
            how: "Keys, touch and signs",
            settings: "Sound, speed, contrast",
          }}
        />
        <p className="ls-nm-corner">
          {exitHref && <a href={exitHref}>{exitLabel}</a>}
          <button type="button" onClick={() => setScreen("credits")}>
            Credits
          </button>
        </p>
      </>
    );
  else if (screen === "ride")
    menu = (
      <RideCards
        layout={night}
        calm={save.settings.calm}
        headRef={headRef}
        onBack={toTitle}
        cards={[
          {
            id: "story", name: "The Story", sub: "one night, from dusk to morning", onPick: openMission,
            note: save.endings > 0 ? "ridden to morning" : storyAt(save.chapterAt ?? 0) > FIRST_CHAPTER ? `now: ${HOURS[storyAt(save.chapterAt ?? 0)].name}` : undefined,
          },
          { id: "hunt", name: "The Wild Hunt", sub: "only the hunt, harder and harder", onPick: () => ride("endless"), note: save.best > 0 ? `best ${fmt(save.best)} · ${km(save.bestMetres)}` : undefined },
          { id: "may", name: "May Morning", sub: "five minutes, one great wreath", onPick: () => setMayAsk(true), dialog: true, note: save.mayWon ? `${fmt(save.mayWon)} ${save.mayWon === 1 ? "wreath" : "wreaths"} · best ${fmt(save.bestMay ?? 0)}` : undefined },
        ]}
      />
    );
  else if (screen === "credits")
    menu = (
      <section className="ls-panel is-text" aria-labelledby="ls-credits-title">
        <Slab />
        {x}
        <img className="ls-credits-logo" src="/long-spring/studio/logo-dark.svg" alt="Turbo Teapot Games" width={646} height={282} />
        <h2 id="ls-credits-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          Credits &amp; legal
        </h2>
        <dl className="ls-credits">
          <dt>The Long Spring</dt>
          <dd>A game by Marcel Šedo · Turbo Teapot Games, Bratislava.</dd>
          <dt>Copyright</dt>
          <dd>© 2026 Marcel Šedo. All rights reserved. The game, its pictures, story and verses may not be copied or sold without permission.</dd>
          <dt>Music</dt>
          <dd>A voice and a frame drum, made in your browser as you play. There are no recordings.</dd>
          <dt>Sounds</dt>
          <dd>
            Hooves, wood, ice, water, the bow and his throat are recordings from freesound.org, given to everyone (CC0) by craigsmith,
            bruno.auzet, mshahen, blaukreuz, splodge123, kyles, speedygonzo, Moss___6, Darsycho, Breviceps, Huminaatio, Paveroux, Hanbaal,
            saturdaysoundguy, cyoung510, laft2k, seth-m, utsuru, kasparsj, Mediaman57, Cunningar0807, olver and qubodup.
          </dd>
          <dt>Lettering</dt>
          <dd>
            Uncial Antiqua by Astigmatic and IM Fell English by Igino Marini, both under the SIL Open Font License 1.1. Everything else is drawn in code for this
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
        <Slab />
        <Close onClick={() => setScreen("ride")} label="Close, back to the cards" />
        <p className="ls-kicker">The story</p>
        <h2 id="ls-begin-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          The night
        </h2>
        <div className="ls-stack is-wide">
          <button type="button" className="ls-btn is-lore" onClick={() => setOpening("watch")}>
            The prologue
            <span className="ls-btn-sub">two pictures, two sentences</span>
          </button>
          <button type="button" className="ls-btn is-big" onClick={() => ride("mission")}>
            {storyAt(save.chapterAt ?? 0) > FIRST_CHAPTER ? "Ride on" : "Ride"}
            <span className="ls-btn-sub">{storyAt(save.chapterAt ?? 0) > FIRST_CHAPTER ? `${HOURS[storyAt(save.chapterAt ?? 0)].time.toLowerCase()}: ${HOURS[storyAt(save.chapterAt ?? 0)].name}` : "at dusk"}</span>
          </button>
          {storyAt(save.chapterAt ?? 0) > FIRST_CHAPTER && (
            <button type="button" className="ls-btn is-big is-alt" onClick={beginAgain}>
              Begin again
              <span className="ls-btn-sub">from dusk</span>
            </button>
          )}
          {nightRoad}
          <button
            type="button"
            className={`ls-btn is-ghost${bookOpen ? "" : " is-locked"}`}
            aria-disabled={!bookOpen || undefined}
            onClick={() => {
              if (!bookOpen) return;
              openBook();
              setScreen("book");
            }}
          >
            The Book of the Long Spring
            <span className="ls-btn-sub">{bookOpen ? "twelve leaves, and everything the night left out" : "it opens in the morning"}</span>
          </button>
        </div>
      </section>
    );
  else if (screen === "book")
    menu = (
      <section className="ls-panel is-text is-book" aria-labelledby="ls-book-title">
        <Slab />
        <Close onClick={() => setScreen("begin")} label="Close, back to the story" />
        <p className="ls-kicker">
          opened in the morning
        </p>
        <h2 id="ls-book-title" className="ls-h2" tabIndex={-1} ref={headRef}>
          The Book of the Long Spring
        </h2>
        {bookBody}
        <p className="ls-center">
          <button type="button" className="ls-chipbtn" onClick={() => setOpening("watch")}>
            Watch the prologue again
          </button>
        </p>
      </section>
    );
  else if (screen === "rider") {
    const radio = (all: readonly { id: string; name: string; unlock: number }[], at: number, pick: (i: number) => void, label: string, right: (i: number) => string) => (
      <div
        className="ls-pick"
        role="radiogroup"
        aria-label={label}
        onKeyDown={(e) => {
          const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const to = (at + d + all.length) % all.length;
          pick(to);
          e.currentTarget.querySelectorAll<HTMLElement>("button")[to].focus();
        }}
      >
        {all.map((r, i) => (
          <button key={r.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} className="ls-btn is-row" onClick={() => pick(i)}>
            <span>{r.name}</span>
            <small>{save.multiplier < r.unlock ? `opens at ×${r.unlock}` : right(i)}</small>
          </button>
        ))}
      </div>
    );
    const up = equipOf(save.gear ?? [], save.equip).mount;
    menu = (
      <section className="ls-room is-creatures" aria-labelledby="ls-sheet-title">
        <h2 id="ls-sheet-title" className="ls-room-h" tabIndex={-1} ref={headRef}>
          Creatures
        </h2>
        <Turntable rider={bRider} mount={bMount} look={look} locked={riderLocked || mountLocked} calm={save.settings.calm} label={`${bRider.name} on ${bMount.name}${riderLocked || mountLocked ? ", still locked" : ""}`} />
        {sheetTab === "gear" ? (
          <>
            <div key="rider" className="ls-plate is-rider">
              <Slab seed={8} />
              <h3 className="ls-lab">Rider</h3>
              {radio(RIDERS, browse.rider, pickRider, "Rider", (i) => RIDERS[i].ability)}
              <p aria-live="polite">{riderLocked ? `${bRider.line} She opens at score ×${bRider.unlock}: the missions of the Wild Hunt raise it.` : `${bRider.abilityHelp} ${bRider.passive}`}</p>
            </div>
            <div className="ls-plate is-mount">
              <Slab seed={12} />
              <h3 className="ls-lab">Mount</h3>
              {radio(MOUNTS, browse.mount, pickMount, "Mount", () => "")}
              <div className="ls-bars">
                <Bar label="Speed" value={(bMount.kmh[0] - 40) / 25} text={`${bMount.kmh[0]}–${bMount.kmh[1]}`} />
                <Bar label="Turning" value={(bMount.turn * (up === "shoe" ? 1.2 : 1)) / 1.65} text={bMount.turn >= 1.3 ? "sharp" : bMount.turn >= 1 ? "steady" : "heavy"} />
                <Bar label="Jump" value={(bMount.jump * (up === "leap" ? 1.5 : 1)) / 1.2} text={`${(bMount.jump * (up === "leap" ? 1.5 : 1)).toFixed(1)} s`} />
                <Bar label="Hearts" value={(bMount.hearts + (up === "fodder" ? 1 : 0)) / 5} text={`${bMount.hearts + (up === "fodder" ? 1 : 0)}`} />
              </div>
              <p>{mountLocked ? `Opens at score ×${bMount.unlock}.` : `${bMount.strength} ${bMount.weakness}`}</p>
            </div>
          </>
        ) : (
          <div key="colours" className="ls-plate is-colours">
            <Slab seed={14} />
            {(Object.keys(SWATCHES) as (keyof Look)[]).map((slot) => (
              <fieldset key={slot} className="ls-dye">
                <legend>{SWATCHES[slot].label}</legend>
                {SWATCHES[slot].colours.map((c, i) => (
                  <label key={c}>
                    <input type="radio" name={`ls-dye-${slot}`} checked={look[slot] === c} onChange={() => pickColour(slot, c)} />
                    <span style={{ "--dye": c } as React.CSSProperties}>
                      <span className="sr-only">
                        {SWATCHES[slot].label} {i + 1}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )}
        <div className="ls-room-go">
          <button type="button" className="ls-btn" aria-pressed={sheetTab === "look"} onClick={() => setSheetTab(sheetTab === "look" ? "gear" : "look")}>
            Colours
          </button>
          <button type="button" className="ls-btn" onClick={() => ride("endless")} disabled={riderLocked || mountLocked}>
            The Wild Hunt
          </button>
          <button type="button" className="ls-btn" onClick={() => setMayAsk(true)} disabled={riderLocked || mountLocked} aria-haspopup="dialog">
            May Morning
          </button>
        </div>
        <p className="ls-room-note">For the Wild Hunt and May Morning. The story is always {HEROINE} on her elk.</p>
        {back()}
      </section>
    );
  } else if (screen === "forge") {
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
    const g = GEAR.find((q) => q.id === gearAt) ?? GEAR[0];
    const has = owned.includes(g.id);
    const riding = eq.weapon === g.id || eq.mount === g.id;
    const first = g.needs && !owned.includes(g.needs) ? GEAR.find((q) => q.id === g.needs) : undefined;
    const off = !has && (!!first || money < g.cost);
    menu = (
      <section className="ls-room is-forge" aria-labelledby="ls-forge-title">
        <h2 id="ls-forge-title" className="ls-room-h" tabIndex={-1} ref={headRef}>
          The forge of Goibniu
        </h2>
        <p className="ls-boughs">
          <span aria-hidden="true">🌿</span> {fmt(money)} golden boughs
          <span className="ls-have">
            <span aria-hidden="true">✓</span> {owned.length} of {GEAR.length} yours
          </span>
        </p>
        <div className="ls-shelf">
          {(["Bow", "Trap", "Rune", "Mount"] as const).map((grp) => (
            <div key={grp} role="group" aria-label={grp}>
              <h3>{grp}</h3>
              {GEAR.filter((q) => q.group === grp).map((q) => {
                // what is hers is inlaid with gold and sealed; what rides with her has its whole foot in gold; the rest is bare stone with a price
                const mine = owned.includes(q.id);
                const on = eq.weapon === q.id || eq.mount === q.id;
                const locked = !mine && !!q.needs && !owned.includes(q.needs);
                const state = on ? "is-on" : mine ? "is-mine" : locked ? "is-shut" : money >= q.cost ? "is-sale" : "is-dear";
                return (
                  <button key={q.id} type="button" className={`ls-btn is-gear ${state}`} aria-pressed={q.id === g.id} onClick={() => setGearAt(q.id)}>
                    <GearIcon id={q.id} />
                    <span>{q.name}</span>
                    {mine && (
                      <span className="ls-seal" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    <small>{on ? "Rides with you" : mine ? "Yours" : locked ? <><span aria-hidden="true">🔒 </span><span className="sr-only">locked, </span>{q.cost} boughs</> : `${q.cost} boughs`}</small>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <Smith calm={save.settings.calm} />
        <div className="ls-plate is-anvil" aria-live="polite">
          <Slab seed={11} />
          <h3 className="ls-plate-h">{g.name}</h3>
          <p>
            {g.help}
            {first && <> First: {first.name}.</>}
          </p>
          <button type="button" className="ls-btn" aria-disabled={off || undefined} aria-pressed={has ? riding : undefined} onClick={() => (off ? undefined : has ? wear(g.id) : buy(g))}>
            {has ? (riding ? "It rides with you" : "Take it along") : first ? "Not yet" : off ? `${fmt(g.cost - money)} boughs short` : `Forge it for ${g.cost}`}
          </button>
        </div>
        <p className="ls-room-note">
          One weapon and one thing for the mount ride with you, in the Wild Hunt and on May Morning, never in the story. Golden boughs grow only on May Morning: a whole wreath gives {MAY.easy.boughs} or {MAY.hard.boughs}.
        </p>
        {back()}
      </section>
    );
  }
  else if (screen === "bestiary")
    menu = (
      <section className="ls-room is-beasts" aria-labelledby="ls-beast-title">
        <h2 id="ls-beast-title" className="ls-room-h" tabIndex={-1} ref={headRef}>
          Bestiary
        </h2>
        <Beasts seen={save.seenMonsters as MonsterId[]} killed={save.killedMonsters as MonsterId[]} at={beastAt} onAt={setBeastAt} calm={save.settings.calm} />
        {back()}
      </section>
    );
  else if (screen === "help") {
    const helpTabs: { id: string; label: string; content: React.ReactNode }[] = [
      {
        id: "ride",
        label: "Riding",
        content: (
          <ul className="ls-help">
            <li>
              <strong>Three ways to ride.</strong> <em>The story</em>: one night, from dusk to morning, without a stop and
              without weapons. <em>The Wild Hunt</em>: nothing but the hunt, harder and harder, and every weapon there is.{" "}
              <em>May Morning</em>: five minutes, no monsters, one great wreath of flowers in the right order; the only ride
              that gives golden boughs.
            </li>
            <li>
              <strong>Ride and steer.</strong> You ride down the screen; the monsters come from behind, at the top. Hitting
              anything costs a heart, and lets the nearest monster jump onto your neck.
            </li>
            <li>
              <strong>The land.</strong> Fallen trunks, low walls and small stones: jump ↑. Trees, rocks, standing stones, towers and
              the green fire: ride round them.
            </li>
            <li>
              <strong>The woods</strong> are thick, but most have a trodden way through. Look for its mouth.
            </li>
            <li>
              <strong>The people of the hill</strong> dance in a ring. Ride through it and they fly with you: for five seconds nothing
              hurts you. And once in a long while an elk of light stands by the road.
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
              <strong>Do not only run: lead.</strong> Lead them into trees and rocks and they crash; into the green fire and they burn.
            </li>
            <li>
              <strong>How she gets away.</strong> In the story and on May Morning the land is her weapon. Jump at a tree and she
              kicks off it, up to three in a row; what falls out of it blinds him. Jump on to a long trunk and run along it.
              Jump at a tree that is half cut through and it falls behind you. Come down on ice and it cracks for whoever
              follows. Pass a tree so close that it brushes you. Each of these fills one of the five leaves at your hooves, or half of one, and
              makes you faster; a crash empties them all.
            </li>
            <li>
              <strong>The gates of the night.</strong> Rings of stone in the ground, each with a letter over it. Ride into the
              letter you need and jump over the rest. If he follows you over one, he falls in.
            </li>
            <li>
              <strong>The rot is his land.</strong> On it he runs faster. Lead him round it, or jump on the heart of thorns in its
              middle: it breaks, spring comes back, and whatever stands there is held fast.
            </li>
            <li>
              <strong>Ice:</strong> nobody turns on it. You slide the way you were going, and he slides further, into the trees.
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
              <strong>Arrows</strong> of green light come with a bow found on the road. A <strong>root trap</strong> bursts into glowing lianas that wrap whatever runs into it.
            </li>
            <li>
              <strong>Everything works on everything.</strong> An arrow is one blow, a root trap (Z, dropped behind you)
              three. Most monsters fall to one; the Colossus takes ten. The monsters differ in how they come for you:
              see the <em>Bestiary</em>.
            </li>
            <li>
              <strong>Only skill.</strong> Nobody fights for you and nothing heals you on the way but the hearts that lie on the
              road: the bow, the traps and the runes are all you have. Lead what hunts you into trees and rocks, too.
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
                memory. A wrong stone costs a heart. They come now and then in The Wild Hunt.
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
              <strong>One night.</strong> Seven hours, one after another, and nothing stops the ride. Fall, and the hour begins
              again. From the menu you can ride from any gate you have reached.
            </li>
            <li>
              <strong>The land tells it.</strong> Dark figures in small lit wheels by the road, a few words on the stone gates, and
              three times a great wheel you ride through. You can miss all of it and still ride on. What they show is also written for
              screen readers.
            </li>
            <li>
              <strong>No weapons.</strong> Ride close past a tree, a stone, a wall or a pit, and he runs into it. Later in the
              night he is too big for the gates: ride through one, and he breaks on it.
            </li>
            <li>
              <strong>Each hour asks one thing</strong>, and says it as it begins: follow the ribbon, go between the dancing
              trees, weave a wreath, catch the lights, gather sheep, find the letters of a name. The pause menu says it again.
            </li>
            <li>
              <strong>Two ends.</strong> In the morning golden signs lie along the road. Reach the last gate with{" "}
              {RETURN_RUNES.need} of them, and he remembers who he was. With fewer, spring comes without him.
            </li>
            <li>
              <strong>The book</strong> opens in the morning: twelve painted leaves, also those the night left out.
            </li>
          </ul>
        ),
      },
      {
        id: "endless",
        label: "The Wild Hunt",
        content: (
          <>
            <ul className="ls-help">
              <li>
                <strong>Only the hunt</strong>, always in the dark and the snow, on any rider and mount, for as long as you last. It starts gently, one of him at a
                time, and then all his faces come at once.
              </li>
              <li>
                <strong>Fury.</strong> Every one you bring down gives two arrows back. Keep at it, and three fly at once, then
                five, then seven; then the bow shoots by itself. Every few of them a ring of green fire goes out too.
              </li>
              <li>
                <strong>The score</strong> is the kilometres and what you bring down. The Wild Hunt gives no golden boughs: it is
                where the upgrades bought with them ride.
              </li>
              <li>
                <strong>Every five minutes the land does something</strong>: a storm, a run of fords, rune-stones, the Colossus.
                Then it goes quiet for a while.
              </li>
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
        label: "May Morning",
        content: (
          <ul className="ls-help">
            <li>
              <strong>Five minutes in Bloom</strong>, on any rider, and no monsters at all: the one ride of the game where nothing
              hunts you. Choose the easy wreath or the hard one before you ride.
            </li>
            <li>
              <strong>One great wreath</strong>: {MAY.easy.flowers} flowers on the easy one, {MAY.hard.flowers} on the hard one. The column on the right shows the order; the flowers grow
              on the road three at a time, each with its own shape and colour. Ride into the one it wants. A wrong flower costs{" "}
              {MAY.easy.lose} on the easy wreath, and the whole wreath on the hard one. Only a whole wreath counts: if the time is up
              first, it is lost.
            </li>
            <li>
              <strong>Golden boughs</strong> grow only here: {MAY.easy.boughs} for the easy wreath, {MAY.hard.boughs} for the hard one,
              and for every sheep caught on the way {MAY.easy.sheep} or {MAY.hard.sheep} more. The sheep run from you: ride into them.
            </li>
            <li>A crash costs a heart, as everywhere, and the last one ends the ride.</li>
          </ul>
        ),
      },
      {
        id: "keys",
        label: "Controls",
        content: (
          <dl className="ls-keylist">
            {(
              [
                [["←", "→"], "or A D", "Steer"],
                [["↑"], "or W", "Jump"],
                [["Space"], "hold, let go", "The bow: a line swings behind you, let go when it points right"],
                [["Mouse"], "hold, let go", "The bow, where the pointer is"],
                [["Z"], "", "Drop a trap"],
                [["R"], "or E, then the arrow that lights up", "Cast the rune you carry"],
                [["C"], "or Shift", "Your rider’s ability"],
                [["P"], "or Enter, Esc", "Pause"],
                [["F"], "", "Full screen"],
                [["Left stick"], "on a phone", "Steer; flick up to jump. Or steer with a finger: see Settings"],
                [["Right stick"], "on a phone", "Push to aim and draw, let go to shoot"],
              ] as [string[], string, string][]
            ).map(([k, or, what]) => (
              <div key={k.join("")}>
                <dt>
                  {k.map((x) => (
                    <kbd key={x}>{x}</kbd>
                  ))}
                  {or && <span> {or}</span>}
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        ),
      },
    ];
    const page = helpTabs[helpTab] ?? helpTabs[0];
    menu = (
      <section className="ls-room is-help" aria-labelledby="ls-help-title">
        <h2 id="ls-help-title" className="ls-room-h" tabIndex={-1} ref={headRef}>
          How to play
        </h2>
        <div
          className="ls-marks"
          role="tablist"
          aria-label="Chapters of the book"
          aria-orientation="vertical"
          onKeyDown={(e) => {
            const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            const to = (helpTab + d + helpTabs.length) % helpTabs.length;
            setHelpTab(to);
            e.currentTarget.querySelectorAll<HTMLElement>("button")[to].focus();
          }}
        >
          {helpTabs.map((t, i) => (
            <button key={t.id} type="button" role="tab" id={`ls-help-tab-${t.id}`} aria-controls="ls-help-page" aria-selected={i === helpTab} tabIndex={i === helpTab ? 0 : -1} className="ls-btn" onClick={() => setHelpTab(i)}>
              {t.label}
            </button>
          ))}
        </div>
        <div id="ls-help-page" role="tabpanel" aria-labelledby={`ls-help-tab-${page.id}`}>
          <HelpBook key={page.id} title={page.label} picture={HELP_PICTURE[page.id] ?? 0} calm={save.settings.calm}>
            {page.content}
          </HelpBook>
        </div>
        {back()}
      </section>
    );
  } else if (screen === "settings")
    menu = (
      <section className="ls-panel is-text" aria-labelledby="ls-settings-title">
        <Slab />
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
      <Slab />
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
                  <strong>memory {chapterNo(moment.memory)}</strong> of {STORY.length}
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
    ["In all", st.kills ?? st.arrowKills + st.crashed + st.pitted + st.trapped + (st.heartsGiven ?? 0)],
  ];

  if (!loaded) return <div className="ls" aria-busy="true" />;
  const h = hud;
  const r = mode === "endless" || mode === "extreme" ? choiceOf(save).rider : brigidOf(save).rider;
  const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const dialog = paused || memoryCard !== null || bookPlay !== null || introCard !== null || !!moment || screen === "over";

  return (
    <div className={`ls${playing ? " is-playing" : ""}${save.settings.calm ? " is-calm" : ""}${full ? " is-full" : ""}`} ref={rootRef} style={skin}>
      {opening && (
        <BookPlayer
          book={PROLOGUE}
          withTitle={opening === "watch"}
          auto={opening === "ride"}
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
      {watchBook !== null && bookOf(watchBook.i, watchBook.face, lastEnd()) && (
        <BookPlayer
          book={bookOf(watchBook.i, watchBook.face, lastEnd())!}
          withTitle
          label={`The memory: ${MEMORIES[watchBook.i].title}`}
          calm={save.settings.calm}
          endLabel="Close"
          onDone={() => setWatchBook(null)}
        />
      )}
      <MayDialog
        open={mayAsk}
        last={mayRef.current}
        onClose={() => setMayAsk(false)}
        onPick={(lv) => {
          mayRef.current = lv;
          setMayAsk(false);
          ride("extreme");
        }}
      />
      {playing && (
        <div className="ls-hud" inert={dialog}>
          <div className="ls-hud-row">
            {h && h.mode === "extreme" ? (
              <>
                <span className="ls-dist">
                  <strong className={`ls-souls${h.timeLeft < 60 ? " is-late" : ""}`} aria-label={`${clock(h.timeLeft)} left`}>
                    {clock(h.timeLeft)}
                  </strong>
                  <strong className="ls-souls is-small">
                    {" "}
                    · ✿ {h.may?.got ?? 0}/{h.may?.of ?? MAY.easy.flowers} · 🐑 {h.may?.sheep ?? 0}
                  </strong>
                  <span className="ls-muted"> · {h.may?.level === "hard" ? "hard" : "easy"}</span>
                </span>
                <span className="ls-score">best {fmt(save.bestMay ?? 0)}</span>
              </>
            ) : h && h.mode !== "endless" ? (
              <span className="ls-dist">
                <strong className="ls-souls">
                  {h.mode === "tutorial" ? "Tutorial" : h.chapter ? HOURS[h.chapter.memory]?.time ?? "" : h.finale ? "Morning" : ""}
                </strong>
                <span className="ls-muted">{h.mode === "tutorial" ? "" : h.chapter ? ` · ${HOURS[h.chapter.memory]?.name ?? ""}` : ""}</span>
              </span>
            ) : (
              <>
                <span className="ls-dist">
                  <strong className="ls-souls">{km(h?.metres ?? 0)}</strong>
                  <strong className="ls-souls is-small">
                    {" "}
                    · {h?.kills ?? 0} brought down
                  </strong>
                  <span className="ls-muted">
                    {" "}
                    · {h?.kmh ?? 0} km/h{h?.event ? ` · ${h.event}` : ""}
                  </span>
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
              className="ls-chapter-bar is-night"
              role="group"
              aria-label={`${MEMORIES[h.chapter.memory].title}: ${h.chapter.label}; ${h.chapter.ribbon ? `on the ribbon ${Math.round(h.chapter.ribbon.pct * 100)} percent of the way` : h.chapter.need > 0 ? (h.chapter.goal >= h.chapter.need ? "all done" : "") : `${Math.round(h.chapter.forget * 100)} percent of the hour`}`}
            >
              <span className="ls-chapter-goal" aria-hidden="true">
                {h.chapter.label}
              </span>
              {h.chapter.ribbon ? (
                // the ribbon: how much of the way she has kept to it, and the mark that brings it all back
                <span className="ls-chapter-road is-ribbon" aria-hidden="true" title="Keep to the ribbon">
                  <span className="ls-ribbon-meter">
                    <span style={{ width: `${Math.round(Math.min(1, h.chapter.ribbon.pct) * 100)}%` }} className={h.chapter.ribbon.pct >= h.chapter.ribbon.whole ? "is-whole" : ""} />
                    <i style={{ left: `${Math.round(h.chapter.ribbon.whole * 100)}%` }} />
                  </span>
                </span>
              ) : h.chapter.need > 0 ? (
                // what the chapter asks: one stone per task, lit as it is done; the place shows when all are lit
                <span className={`ls-chapter-road is-tasks${h.chapter.need > 8 ? " is-many" : ""}`} aria-hidden="true">
                  {Array.from({ length: h.chapter.need }, (_, k) => (
                    <span key={k} className={`ls-task-pip${k < h.chapter!.goal ? " is-done" : ""}`} />
                  ))}
                </span>
              ) : (
                <span className="ls-chapter-road" aria-hidden="true">
                  <span className="ls-road-line">
                    <span style={{ width: `${Math.max(0, h.chapter.forget * 100)}%` }} />
                    <i style={{ left: `${Math.max(0, h.chapter.forget * 100)}%` }} />
                  </span>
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
            {mode !== "mission" ? (
            <span
              className="ls-items"
              role="group"
              aria-label={`${h?.skills && h.skills.length < SKILLS.length ? `Not yet remembered: ${SKILLS.filter((k) => !h.skills!.includes(k)).map((k) => SKILL_INFO[k].name).join(", ")}. ` : ""}${h?.arrows ?? 0} arrows, ${h?.traps ?? 0} root traps, X gives a heart${h?.rune ? `, the rune ${SPELLS[h.rune].name}` : ""}${h?.homing ? `, ${h.homing} wind arrows` : ""}${h?.companion ? `, ${(h.companions ?? 1) > 1 ? `${h.companions} animals guard` : `a ${h.companion} guards`} you${h.companionRest ? ", resting" : ""}` : ""}`}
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
              {h?.fresh === "heart" && (
                <span title="A heart to give: X, when a monster is right behind you" className="ls-item is-teach" aria-hidden="true">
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
            ) : h?.chapter?.memory === LAST_CHAPTER ? (
              // the roots answer to her again: she is Brigid now
              <span className="ls-items">
                <span className={`ls-ability${(h?.abilityReady ?? 1) >= 1 ? " is-ready" : ""}`} title={`${r.ability} (C or Shift): ${r.abilityHelp}`}>
                  <kbd>C</kbd> {r.ability} {(h?.abilityReady ?? 1) >= 1 ? "ready" : `${Math.round((h?.abilityReady ?? 0) * 100)}%`}
                </span>
              </span>
            ) : null}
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
            ? `The Long Spring. Left and right arrows steer, up jumps, down ducks, ${mode === "mission" ? "" : "hold Space or the mouse button to draw the bow, R casts a rune, Z trap, C ability, "}Escape pauses.`
            : undefined
        }
      >
        <canvas ref={canvasRef} className="ls-canvas" aria-hidden="true" />
        {intro < 2 && !playing && (
          <div className={`ls-splash is-${intro}`} role="img" aria-label="Turbo Teapot Games presents The Long Spring">
            {/* the stripes race in and the lid lands on them; in calm mode the logo simply stands there */}
            {save.settings.calm ? (
              <img className="ls-intro-logo" src="/long-spring/studio/logo-dark.svg" alt="" aria-hidden="true" width={646} height={282} />
            ) : (
              <img className="ls-intro-logo is-race" src="/long-spring/studio/logo-race.svg" alt="" aria-hidden="true" width={3230} height={282} />
            )}

            <div className="ls-intro-title" aria-hidden="true">
              <span className="ls-intro-h">The Long Spring</span>
              <span className="ls-intro-tag">Ride until the spring comes back.</span>
            </div>
            <span className="ls-intro-skip" aria-hidden="true">
              any key to skip
            </span>
          </div>
        )}
        {!playing && (
          <>
            <NightScene view={screen === "title" ? "menu" : screen === "ride" ? "cards" : "room"} sel={STONE_OF[screen] ?? stoneAt} shut={Object.keys(shutStones).join()} calm={save.settings.calm} onLayout={setNight} />
            <div className={`ls-menu is-${screen}`} style={{ "--rz": night.room } as React.CSSProperties}>
              {menu}
            </div>
          </>
        )}
        {screen === "title" && fsButton("ls-fs")}
        {screen === "play" && fsButton("ls-fs is-icon")}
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
          <div key={headline.key} className={`ls-headline${headline.moment ? " is-moment" : ""}`} role="status">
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
                  <strong>The last road.</strong> Nothing hunts you on it. Ride it to its end: someone is waiting there.
                </p>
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
                Chapter {chapterNo(introCard)} of {STORY.length}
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
                    <span className="ls-aine-who"> {introCard >= MEMORIES.findIndex((mm) => mm.title === "To see the sea") ? `— ${CHILD}` : "— a small voice"}</span>
                  </span>
                </p>
              )}
              {(MEMORIES[introCard].rule === "quiet" || MEMORIES[introCard].unarmed) && (
                <p className="ls-noweapons">
                  <span aria-hidden="true">⚔</span> No weapons in this memory
                </p>
              )}
              {MEMORIES[introCard]?.mirror && (
                <p className="ls-task-more is-mirror">
                  <span aria-hidden="true">⇄</span> Inside out: ← goes right, → goes left, ↑ ducks and ↓ jumps.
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
            <Slab seed={3} />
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
              <Slab />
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
                        What this hour asks
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setView("settings")}>
                      Settings
                    </button>
                    <button type="button" className="ls-btn is-ghost" onClick={() => ride()}>
                      {mode === "mission" ? "Ride this hour again" : "Start again"}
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
                    {view === "settings" ? "Settings" : view === "task" && h?.chapter ? HOURS[h.chapter.memory]?.name ?? "" : "The Book of the Long Spring"}
                  </h2>
                  {view === "settings" ? (
                    settingsList
                  ) : view === "task" && h?.chapter ? (
                    <div className="ls-task-view">
                      <p className="ls-kicker">
                        {HOURS[h.chapter.memory]?.time}
                      </p>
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
            book={bookOf(bookPlay, memFace, lastEnd())!}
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
            <Slab />
            <div className="ls-mist is-pop">
              <Close onClick={closeMemory} label="Close and ride on" />
              <p className="ls-kicker">
                Chapter {chapterNo(memoryCard)} of {STORY.length} · {memThirds >= 3 ? "it all comes back" : memThirds === 2 ? "the land and the memory have almost come back" : memThirds === 1 ? "only a glimpse comes back" : "you lost the memory: ride it again"}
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
                  {memThirds >= 3 ? null : (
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


        {screen === "over" && result && (
          <div className={`ls-overlay${result.win || view !== "main" ? "" : " is-end"}`} role="dialog" aria-modal="true" aria-labelledby={view === "book" ? "ls-view-title" : "ls-over-title"}>
            <div className={`ls-panel${view === "book" ? " is-text is-book" : result.win ? " is-win" : ""}`}>
              <Slab />
              {view === "book" ? (
                <>
                  <Close onClick={() => setView("main")} label="Close the book" />
                  <h2 id="ls-view-title" className="ls-h2" tabIndex={-1} ref={viewHead}>
                    The Book of the Long Spring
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
                  <p className="ls-kicker">{result.win ? "Morning" : `${HEROINE} has fallen`}</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    {result.win ? "The Long Spring" : result.cause}
                  </h2>
                  {result.win ? (
                    <div className="ls-ending">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="ls-ending-pic" src={ENDINGS[result.ending ?? "alone"].pic} alt={ENDINGS[result.ending ?? "alone"].alt} />
                      <div className="ls-ending-text">
                        <p className="ls-ending-name">{ENDINGS[result.ending ?? "alone"].name}</p>
                        {ENDINGS[result.ending ?? "alone"].verses().map((p, i) => (
                          <p key={i} className="ls-verse">
                            {p}
                          </p>
                        ))}
                        <p className="ls-ending-sum">
                          {result.ending === "together" ? "Five signs carried to the last gate: he remembered." : "He broke on the last gate: spring, without him."} · Ends found:{" "}
                          {new Set((save.ends ?? []).map((e) => endingId(e))).size} of 2
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p>
                      The land catches her. The hour begins again.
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
                      ({inStory(save.clear)}/{STORY.length} in the book)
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
                        The Wild Hunt
                      </button>
                    )}
                    <button type="button" className="ls-btn is-ghost" onClick={() => setScreen("title")}>
                      To the menu
                    </button>
                  </div>
                </>
              ) : result.mode === "extreme" ? (
                <>
                  <p className="ls-kicker">May Morning · {mayRef.current === "hard" ? "the hard wreath" : "the easy wreath"} · {result.win ? "the wreath is whole" : "the wreath is lost"}</p>
                  <h2 id="ls-over-title" className="ls-h2" tabIndex={-1} ref={headRef}>
                    {result.cause}
                  </h2>
                  <div className="ls-records">
                    <div>
                      <span className="ls-record-n">
                        {fmt(result.stats.flowers ?? 0)}/{fmt(result.stats.flowersOf ?? MAY.easy.flowers)}
                      </span>
                      <span className="ls-record-l">flowers in the wreath, {fmt(result.stats.sheep ?? 0)} sheep caught</span>
                      <span className="ls-record-b">🌿 {fmt(result.stats.boughs ?? 0)} golden boughs</span>
                    </div>
                    <div>
                      <span className="ls-record-n">{result.win ? fmt(result.score) : "–"}</span>
                      <span className="ls-record-l">
                        score{result.best && <span className="ls-new"> best!</span>}
                      </span>
                      <span className="ls-record-b">
                        best {fmt(save.bestMay ?? 0)} · {fmt(save.mayWon ?? 0)} wreaths finished
                      </span>
                    </div>

                  </div>
                  <div className="ls-actions">
                    <button type="button" className="ls-btn is-go" onClick={() => ride("extreme")}>
                      Ride again
                    </button>
                    <button type="button" className="ls-btn is-ghost" onClick={() => setMayAsk(true)} aria-haspopup="dialog">
                      Choose the wreath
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
                  <p className="ls-kicker">The hunt is over</p>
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
                      <span className="ls-record-n">{fmt(result.stats.kills ?? 0)}</span>
                      <span className="ls-record-l">
                        brought down
                        {(result.stats.kills ?? 0) >= (save.bestKills ?? 0) && (result.stats.kills ?? 0) > 0 && <span className="ls-new"> best!</span>}
                      </span>
                      <span className="ls-record-b">best {fmt(save.bestKills ?? 0)}</span>
                    </div>
                  </div>
                  <div className="ls-tables">
                    {statTable("The ride", [
                      ["Score", `${fmt(result.score)} (best ${fmt(save.best)})`],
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
        <div className={`ls-pad is-twin${mode === "mission" ? " is-story" : ""}`} role="group" aria-label="Touch controls" inert={dialog}>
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
            {mode !== "mission" && touchBtn("trap", "Drop a trap", ico("trap", "⊗"))}
            {(mode !== "mission" || h?.chapter?.memory === LAST_CHAPTER) && touchBtn("ability", r.ability, "✦")}
            {mode !== "mission" && touchBtn("rune", h?.sign ? "Draw a sign of return" : h?.rune ? `Cast the rune: ${SPELLS[h.rune].name}` : "Cast a rune (none carried)", h?.sign ? "✦" : ico("rune", "ᚑ"), h?.sign ? "is-rune is-sign" : h?.rune ? "is-rune" : "is-none")}
          </div>
          {mode !== "mission" && (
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
          )}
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
