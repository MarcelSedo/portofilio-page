"use client";

/**
 * Miss Wren's Home for Misplaced Masterpieces
 *
 * Usage:
 *   import { MissWren } from "@/components/games/miss-wren/MissWren";
 *   import { cards } from "@/data/time-traveller-cards"; // your existing deck
 *   <MissWren cards={cards} />
 *
 * Three expeditions (Timeline, Map of Connections, Patrons' Letters), each on a clock.
 * Every success earns jigsaw pieces of real public-domain paintings for the Gallery.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type PointerEvent as RPointerEvent } from "react";
import { Libre_Baskerville, Cormorant_Garamond, IM_Fell_English, JetBrains_Mono, Caveat } from "next/font/google";
import {
  CURIOS,
  KIND_INFO,
  LEDGER,
  LETTERS,
  MAPS,
  MILESTONE_CURIOS,
  PAINTINGS,
  WREN_LINES,
  fallbackPrint,
  normalizeCards,
  paintingUrl,
  type Card,
  type CardInput,
  type CurioIcon,
  type Kind,
  type Letter,
  type MapSet,
  type Painting,
  type PerkId,
} from "./data";
import { makeGeom, pieceCentre, piecePath, type PuzzleGeom } from "./puzzle";
import { DeskScene, StudyScene, type WallPicture } from "./scenes";
import { STYLES } from "./styles";

const baskerville = Libre_Baskerville({ weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--tt-text" });
const cormorant = Cormorant_Garamond({ weight: ["600", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--tt-display" });
const fell = IM_Fell_English({ weight: ["400"], style: ["normal", "italic"], subsets: ["latin"], variable: "--tt-note" });
const mono = JetBrains_Mono({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--tt-mono" });
const caveat = Caveat({ weight: ["600", "700"], subsets: ["latin"], variable: "--tt-hand" });

/* =========================================================================== constants */

const STAGE_W = 1440;
const STAGE_H = 900;
const STORAGE_KEY = "miss-wren-home-v1";
const CLASSIC_FAME = 50;
const ROUND_CARDS = 6;
const LAMP_SECONDS = 90;
const LEDGER_SECONDS = 20;
const LOUPE_COST = 3;
const PIECES_PER_CARD = 3;

type View = "study" | "desk" | "gallery";
type Mode = "timeline" | "map" | "letters";

interface Progress {
  v: 1;
  score: number;
  expeditions: number;
  filed: Record<string, { count: number; gilt: boolean; misdated: boolean }>;
  placed: Record<string, number[]>;
  loose: Record<string, number[]>;
  curios: string[];
  letters: string[];
  mapLevel: number;
}

interface Settings {
  classicsOnly: boolean;
  kind: Kind | "all";
  showGaps: boolean;
}

const EMPTY: Progress = { v: 1, score: 0, expeditions: 0, filed: {}, placed: {}, loose: {}, curios: [], letters: [], mapLevel: 0 };
const DEFAULT_SETTINGS: Settings = { classicsOnly: true, kind: "all", showGaps: true };

/* =========================================================================== helpers */

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const fmtYear = (y: number) => (y < 0 ? `${-y} BC` : String(y));
const fmtTime = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const totalPieces = (p: Painting) => p.cols * p.rows;
const isRestored = (pr: Progress, p: Painting) => (pr.placed[p.id]?.length ?? 0) >= totalPieces(p);
const restoredCount = (pr: Progress) => PAINTINGS.filter((p) => isRestored(pr, p)).length;
const isUnlocked = (pr: Progress, index: number) => index < 2 + restoredCount(pr);

function perksOf(pr: Progress): Set<PerkId> {
  return new Set(PAINTINGS.filter((p) => isRestored(pr, p)).map((p) => p.perk.id));
}

/** Gives `n` random unearned pieces, filling the earliest unlocked painting first. */
function grantPieces(pr: Progress, n: number): { pr: Progress; given: number } {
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

/** Grants the next milestone curio every fifth expedition. */
function milestoneCurio(pr: Progress): { pr: Progress; curio: string | null } {
  if (pr.expeditions === 0 || pr.expeditions % 5 !== 0) return { pr, curio: null };
  const next = MILESTONE_CURIOS.find((c) => !pr.curios.includes(c));
  if (!next) return { pr, curio: null };
  return { pr: { ...pr, curios: [...pr.curios, next] }, curio: next };
}

/* =========================================================================== round types */

interface TlEntry {
  card: Card;
  ok: boolean;
  gilt: boolean;
}
interface TlRound {
  line: TlEntry[];
  active: Card | null;
  deck: Card[];
  seals: number;
  maxSeals: number;
  time: number;
  total: number;
  freeLoupe: boolean;
  points: number;
  pieces: number;
  filedOk: number;
  over: boolean;
  resolved: boolean;
}
interface LedgerState {
  card: Card;
  /** per question: displayed option indices */
  order: number[][];
  picks: (number | null)[];
  time: number;
  done: boolean;
  points: number;
}
interface MapPaperWork {
  title: string;
  kind: Kind;
  maker: number; // global maker index, -1 for strays
}
interface MapRound {
  set: MapSet;
  K: number;
  W: number;
  makers: { name: string; mov: number }[];
  works: MapPaperWork[];
  movSlots: number[];
  makerSlots: number[];
  workSlots: number[];
  tray: number[];
  pinMaker: boolean[];
  pinWork: boolean[];
  pinTray: boolean[];
  checks: number;
  time: number;
  total: number;
  over: boolean;
  won: boolean;
  resolved: boolean;
}
type MapRef = { rank: "mov" | "maker" | "work"; where: "map" | "tray"; i: number };
interface LetterRound {
  letter: Letter;
  order: number[];
  thesisOrder: number[];
  picked: number[];
  thesis: number | null;
  time: number;
  submitted: boolean;
}
interface Result {
  kicker: string;
  title: string;
  tier: string;
  points: number;
  pieces: number;
  lines: string[];
  curio: string | null;
}

/** Which papers on a map sit in the right place. Everything is relative to the papers above. */
export function mapCorrect(m: Pick<MapRound, "K" | "W" | "makers" | "works" | "movSlots" | "makerSlots" | "workSlots" | "tray">) {
  const maker = m.makerSlots.map((g, s) => m.makers[g].mov === m.movSlots[Math.floor(s / m.K)]);
  const work = m.workSlots.map((id, j) => m.works[id].maker === m.makerSlots[Math.floor(j / m.W)]);
  const tray = m.tray.map((id) => m.works[id].maker === -1);
  return { maker, work, tray, all: maker.every(Boolean) && work.every(Boolean) };
}

/* =========================================================================== small UI parts */

function Icon({ name }: { name: "home" | "desk" | "gallery" | "guide" | "gear" | "left" | "right" }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;
  switch (name) {
    case "home":
      return (<svg {...p}><path d="M3 11 L12 4 L21 11" /><path d="M5 10 V20 H19 V10" /><path d="M10 20 V14 H14 V20" /></svg>);
    case "desk":
      return (<svg {...p}><rect x="3" y="9" width="18" height="4" /><path d="M5 13 V20 M19 13 V20" /><path d="M8 9 L9 5 H15 L16 9" /></svg>);
    case "gallery":
      return (<svg {...p}><rect x="3" y="4" width="18" height="16" /><rect x="6" y="7" width="12" height="10" /><path d="M6 15 L10 11 L13 14 L15 12 L18 15" /></svg>);
    case "guide":
      return (<svg {...p} width={20} height={20}><path d="M4 5 Q8 3 12 6 Q16 3 20 5 V19 Q16 17 12 20 Q8 17 4 19 Z" /><path d="M12 6 V20" /></svg>);
    case "gear":
      return (<svg {...p} width={20} height={20}><circle cx="12" cy="12" r="3" /><path d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M4.9 4.9 L7 7 M17 17 L19.1 19.1 M4.9 19.1 L7 17 M17 7 L19.1 4.9" /></svg>);
    case "left":
      return (<svg {...p} width={16} height={16} strokeWidth={2}><path d="M15 5 L8 12 L15 19" /></svg>);
    case "right":
      return (<svg {...p} width={16} height={16} strokeWidth={2}><path d="M9 5 L16 12 L9 19" /></svg>);
  }
}

function Seal({ filled, size = 30 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <path
        d="M15 2 L18 5 L22 4 L23 8 L27 10 L25 14 L27 18 L23 20 L22 24 L18 23 L15 27 L12 23 L8 24 L7 20 L3 18 L5 14 L3 10 L7 8 L8 4 L12 5 Z"
        fill={filled ? "#8c2323" : "none"}
        stroke={filled ? "#ebd09b" : "#c89d54"}
        strokeWidth={filled ? 0.8 : 1.2}
        strokeDasharray={filled ? undefined : "2 2"}
      />
      {filled && <circle cx="15" cy="14.5" r="5" fill="none" stroke="#f6c2a6" strokeWidth="1" />}
    </svg>
  );
}

/** Abstract thumbnail for a card, by kind. Never a reproduction, never a hint at the era. */
function KindThumb({ card, height }: { card: Card; height: number }) {
  const h = hash(card.id);
  const hue = h % 360;
  const a = `hsl(${hue} 30% 38%)`;
  const b = `hsl(${(hue + 40) % 360} 28% 22%)`;
  const c = `hsl(${(hue + 200) % 360} 25% 45%)`;
  const base: CSSProperties = { height, position: "relative" };
  switch (card.kind) {
    case "art":
      return (
        <div style={{ ...base, border: "8px solid #b08a3e", outline: "1px solid #6e4d1b", boxShadow: "inset 0 0 0 2px #f6e3b4", background: `linear-gradient(${h % 180}deg, ${a}, ${b} 60%, ${c})` }}>
          <span className="mw-face-tag">OIL ON CANVAS</span>
        </div>
      );
    case "book":
      return (
        <div style={{ ...base, background: "#f4ead2", border: "3px double #5a3a20", display: "grid", placeItems: "center" }}>
          <div style={{ width: "46%", height: "70%", borderRadius: "50%", border: `1.5px solid ${b}`, display: "grid", placeItems: "center", font: "italic 600 16px var(--display)", color: b }}>Ex Libris</div>
          <span className="mw-face-tag">BOOKPLATE</span>
        </div>
      );
    case "music":
      return (
        <div style={{ ...base, background: "#f6efdc", border: "1px solid #8a7456", backgroundImage: "repeating-linear-gradient(transparent 0 10px, #4d3f30 10px 11px)", backgroundSize: "100% 55px", backgroundRepeat: "repeat-x", backgroundPosition: "0 14px" }}>
          {[0.18, 0.34, 0.52, 0.7].map((x, i) => (
            <span key={i} style={{ position: "absolute", left: `${x * 100}%`, top: 14 + ((h >> (i * 3)) % 4) * 10, width: 9, height: 7, borderRadius: "50%", background: "#22190f" }} />
          ))}
          <span className="mw-face-tag">SCORE</span>
        </div>
      );
    case "stage":
      return (
        <div style={{ ...base, background: "#ece0bd", border: "1px solid #8a7456", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <div style={{ width: "100%", padding: "4px 0", background: "#7c2424", color: "#f6e3b4", font: "700 12px var(--display)", letterSpacing: ".22em", textAlign: "center" }}>TONIGHT</div>
          <div style={{ width: "40%", height: 2, background: "#7c2424" }} />
          <span className="mw-face-tag">PLAYBILL</span>
        </div>
      );
    case "film":
      return (
        <div style={{ ...base, background: "#8c2323", borderLeft: "6px dotted #f1e6cc", borderRight: "6px dotted #f1e6cc", display: "grid", placeItems: "center" }}>
          <div style={{ border: "1.5px solid #ebd09b", padding: "6px 12px", font: "700 11px var(--mono)", letterSpacing: ".2em", color: "#f6e3b4" }}>ADMIT ONE</div>
          <span className="mw-face-tag">TICKET</span>
        </div>
      );
    case "history":
      return (
        <div style={{ ...base, background: "#f2ecdc", border: "1px solid #8a7456", padding: 6 }}>
          <div style={{ textAlign: "center", borderBottom: "3px double #22190f", font: "700 15px var(--note)", color: "#22190f" }}>The Chronicle</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5, marginTop: 6 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ height: height - 40, background: "repeating-linear-gradient(#8a7d68 0 1px, transparent 1px 5px)" }} />
            ))}
          </div>
          <span className="mw-face-tag">NEWSPAPER</span>
        </div>
      );
  }
}

/** The body of a specimen card, used on the desk, under the loupe and inside the lens. */
function CardFace({ card, thumb, smallPrint }: { card: Card; thumb: number; smallPrint: boolean }) {
  const print = LEDGER[card.id]?.print ?? fallbackPrint(card);
  return (
    <div className="mw-face">
      <div className="mw-active-head">
        <span>UNFILED · {KIND_INFO[card.kind].label.toUpperCase()}</span>
        <span className="mw-year-q">YEAR ????</span>
      </div>
      <div className="mw-face-thumb" style={{ height: thumb }}>
        <KindThumb card={card} height={thumb} />
      </div>
      <h2>{card.title}</h2>
      <p className="mw-by">
        {KIND_INFO[card.kind].by} {card.creator}
      </p>
      {smallPrint && <p className="mw-small">{print}</p>}
    </div>
  );
}

function CurioIconSvg({ icon }: { icon: CurioIcon }) {
  const p = { width: 46, height: 46, viewBox: "0 0 54 54", "aria-hidden": true } as const;
  switch (icon) {
    case "brooch":
      return (<svg {...p}><ellipse cx="27" cy="27" rx="16" ry="20" fill="#14110f" stroke="#c89d54" strokeWidth="2" /><ellipse cx="27" cy="27" rx="9" ry="12" fill="#2a2522" /></svg>);
    case "quill":
      return (<svg {...p}><path d="M10 48 Q28 26 46 6 Q40 24 30 34 Q20 44 10 48 Z" fill="#1a1a22" stroke="#6a6a80" /></svg>);
    case "token":
      return (<svg {...p}><circle cx="27" cy="27" r="18" fill="none" stroke="#c89d54" strokeWidth="3" /><circle cx="27" cy="27" r="12" fill="#c89d54" /><text x="27" y="31" textAnchor="middle" fontSize="11" fontWeight="700" fill="#22190f">G</text></svg>);
    case "score":
      return (<svg {...p}><rect x="12" y="10" width="30" height="36" fill="#efe4c4" stroke="#8a7456" /><g stroke="#22190f"><line x1="16" y1="18" x2="38" y2="18" /><line x1="16" y1="24" x2="38" y2="24" /><line x1="16" y1="30" x2="38" y2="30" /></g><circle cx="22" cy="24" r="2" fill="#22190f" /></svg>);
    case "ticket":
      return (<svg {...p}><rect x="8" y="16" width="38" height="22" fill="#8c2323" stroke="#ebd09b" /><text x="27" y="31" textAnchor="middle" fontSize="7" fill="#ebd09b">ADMIT ONE</text></svg>);
    case "button":
      return (<svg {...p}><circle cx="27" cy="27" r="16" fill="none" stroke="#c89d54" strokeWidth="3" /><circle cx="27" cy="27" r="13" fill="#b08a3e" /><path d="M27 17 V36 M21 31 Q27 38 33 31 M23 21 H31" stroke="#3b2608" strokeWidth="2" fill="none" /></svg>);
    case "book":
      return (<svg {...p}><rect x="14" y="10" width="26" height="34" fill="#2a1d12" stroke="#c89d54" /><path d="M27 18 V30 M22 23 H32" stroke="#ebd09b" strokeWidth="2" /></svg>);
    case "key":
      return (<svg {...p}><circle cx="16" cy="27" r="8" fill="none" stroke="#c89d54" strokeWidth="3" /><path d="M24 27 H46 M40 27 V34 M34 27 V32" stroke="#c89d54" strokeWidth="3" /></svg>);
    case "shell":
      return (<svg {...p}><path d="M27 10 L44 40 H10 Z" fill="#efe4c4" stroke="#8a7456" /></svg>);
    case "glove":
      return (<svg {...p}><path d="M16 44 V22 L20 12 L24 22 L28 10 L32 22 L36 14 L38 26 V44 Z" fill="#efe4c4" stroke="#8a7456" /></svg>);
  }
}

/* =========================================================================== stage scaling */

function useStageScale() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState({ scale: 1, x: 0, y: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const scale = Math.min(w / STAGE_W, h / STAGE_H);
      setFit({ scale, x: (w - STAGE_W * scale) / 2, y: (h - STAGE_H * scale) / 2 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, fit };
}

/* =========================================================================== main component */

export function MissWren({ cards }: { cards: CardInput[] }) {
  const deck = useMemo(() => normalizeCards(cards), [cards]);
  const { ref: fitRef, fit } = useStageScale();
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>("study");
  const [mode, setMode] = useState<Mode>("timeline");
  const [dialog, setDialog] = useState<"guide" | "settings" | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const [wrenGesture, setWrenGesture] = useState(false);
  const [wrenLine, setWrenLine] = useState<number | null>(0);

  const [tl, setTl] = useState<TlRound | null>(null);
  const [ledger, setLedger] = useState<LedgerState | null>(null);
  const [loupe, setLoupe] = useState<{ x: number; y: number } | null>(null);
  const [overSlot, setOverSlot] = useState<number | null>(null);
  const loupeCardRef = useRef<HTMLDivElement | null>(null);
  const loupeOpen = !!loupe;

  const [map, setMap] = useState<MapRound | null>(null);
  const [mapSel, setMapSel] = useState<MapRef | null>(null);
  const [mapOver, setMapOver] = useState<string | null>(null);

  const [letter, setLetter] = useState<LetterRound | null>(null);

  const [galId, setGalId] = useState<string>(PAINTINGS[0].id);
  const [looseSel, setLooseSel] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ idx: number; x: number; y: number } | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const perks = useMemo(() => perksOf(progress), [progress]);

  useEffect(() => {
    setToast(null);
    setLooseSel(null);
  }, [view, mode]);

  /* Aim the loupe at the small print when it is picked up. */
  useEffect(() => {
    if (!loupeOpen) return;
    const card = loupeCardRef.current;
    const small = card?.querySelector(".mw-face .mw-small");
    if (!card || !small) return;
    const cr = card.getBoundingClientRect();
    const sr = small.getBoundingClientRect();
    const k = cr.width / 640 || 1;
    setLoupe({ x: (sr.left - cr.left) / k + 130, y: (sr.top - cr.top + sr.height / 2) / k });
  }, [loupeOpen]);

  /* ---------- persistence */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { progress?: Progress; settings?: Settings };
        if (parsed.progress?.v === 1) setProgress({ ...EMPTY, ...parsed.progress });
        if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
    } catch {
      /* storage unavailable */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, settings }));
    } catch {
      /* storage unavailable */
    }
  }, [progress, settings, loaded]);

  const flash = useCallback((ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 2600);
  }, []);

  /* ---------- pools */
  const pool = useMemo(() => {
    const f = deck.filter((c) => (!settings.classicsOnly || c.fame >= CLASSIC_FAME) && (settings.kind === "all" || c.kind === settings.kind));
    return f.length >= ROUND_CARDS ? f : deck;
  }, [deck, settings]);

  /* =========================================================================== TIMELINE */

  const startTimeline = useCallback(() => {
    const withLedger = shuffle(pool.filter((c) => LEDGER[c.id]));
    const rest = shuffle(pool.filter((c) => !LEDGER[c.id]));
    const chosen: Card[] = [];
    const years = new Set<number>();
    const add = (c: Card) => {
      if (chosen.length < ROUND_CARDS && !years.has(c.year)) {
        years.add(c.year);
        chosen.push(c);
      }
    };
    withLedger.slice(0, 6).forEach((c) => chosen.length < 3 && add(c));
    rest.forEach(add);
    withLedger.forEach(add);
    const order = shuffle(chosen);
    const [anchor, first, ...others] = order;
    const total = LAMP_SECONDS + (perks.has("lamp10") ? 10 : 0);
    const maxSeals = perks.has("extraSeal") ? 4 : 3;
    setTl({
      line: anchor ? [{ card: anchor, ok: true, gilt: false }] : [],
      active: first ?? null,
      deck: others,
      seals: maxSeals,
      maxSeals,
      time: total,
      total,
      freeLoupe: perks.has("freeLoupe"),
      points: 0,
      pieces: 0,
      filedOk: 0,
      over: false,
      resolved: false,
    });
    setLedger(null);
    setLoupe(null);
  }, [pool, perks]);

  const openLedger = useCallback(
    (card: Card) => {
      const entry = LEDGER[card.id];
      if (!entry) return;
      const order = entry.q.map((qq) => {
        let idx = [0, 1, 2, 3];
        if (perks.has("ledgerEasy")) {
          const wrong = shuffle(idx.filter((i) => i !== qq.answer));
          idx = idx.filter((i) => i !== wrong[0]);
        }
        return shuffle(idx);
      });
      setLedger({ card, order, picks: [null, null, null, null], time: LEDGER_SECONDS, done: false, points: 0 });
    },
    [perks]
  );

  const placeAt = useCallback(
    (slot: number) => {
      if (!tl || !tl.active || tl.over) return;
      const card = tl.active;
      const prev = slot > 0 ? tl.line[slot - 1]?.card : undefined;
      const next = slot < tl.line.length ? tl.line[slot]?.card : undefined;
      const ok = (!prev || prev.year <= card.year) && (!next || card.year <= next.year);
      let at = tl.line.findIndex((e) => card.year < e.card.year);
      if (at === -1) at = tl.line.length;
      const line = [...tl.line];
      line.splice(at, 0, { card, ok, gilt: false });
      const seals = ok ? tl.seals : tl.seals - 1;
      const [nextUp, ...rest] = tl.deck;
      const over = seals <= 0 || !nextUp;
      setTl({
        ...tl,
        line,
        seals,
        active: over ? null : nextUp,
        deck: over ? [] : rest,
        points: tl.points + (ok ? 120 : 0),
        pieces: tl.pieces + (ok ? PIECES_PER_CARD : 0),
        filedOk: tl.filedOk + (ok ? 1 : 0),
        over,
      });
      setOverSlot(null);
      flash(ok, ok ? `Filed true: ${card.title}, ${fmtYear(card.year)}. +120` : `Misfiled. ${card.title} dates to ${fmtYear(card.year)}; Miss Wren moves it for you.`);
      if (LEDGER[card.id]) openLedger(card);
    },
    [tl, flash, openLedger]
  );

  const pickLedger = (qi: number, oi: number) => {
    if (!ledger || ledger.done || ledger.picks[qi] !== null) return;
    const entry = LEDGER[ledger.card.id];
    const right = entry.q[qi].answer === oi;
    const picks = [...ledger.picks];
    picks[qi] = oi;
    const done = picks.every((p) => p !== null);
    setLedger({ ...ledger, picks, done, points: ledger.points + (right ? 30 : 0) });
  };

  const closeLedger = () => {
    if (!ledger) return;
    const entry = LEDGER[ledger.card.id];
    const allRight = ledger.picks.every((p, i) => p === entry.q[i].answer);
    const bonus = allRight ? 60 : 0;
    setTl((t) =>
      t
        ? {
            ...t,
            points: t.points + ledger.points + bonus,
            pieces: t.pieces + (allRight ? 2 : 0),
            line: t.line.map((e) => (e.card.id === ledger.card.id ? { ...e, gilt: allRight } : e)),
          }
        : t
    );
    if (ledger.points > 0) flash(true, `Ledger blotted: +${ledger.points + bonus}${allRight ? ", gilt edge and 2 pieces" : ""}.`);
    setLedger(null);
  };

  const openLoupe = () => {
    if (!tl || !tl.active) return;
    if (tl.freeLoupe) setTl({ ...tl, freeLoupe: false });
    else setTl({ ...tl, time: Math.max(1, tl.time - LOUPE_COST) });
    setLoupe({ x: 250, y: 430 });
  };

  const finishTimeline = useCallback(
    (round: TlRound) => {
      let pr = { ...progress, score: progress.score + round.points, expeditions: progress.expeditions + 1, filed: { ...progress.filed } };
      for (const e of round.line) {
        const prevRec = pr.filed[e.card.id];
        pr.filed[e.card.id] = {
          count: (prevRec?.count ?? 0) + 1,
          gilt: (prevRec?.gilt ?? false) || e.gilt,
          misdated: (prevRec?.misdated ?? false) || !e.ok,
        };
      }
      const g = grantPieces(pr, round.pieces);
      pr = g.pr;
      const m = milestoneCurio(pr);
      pr = m.pr;
      setProgress(pr);
      const placedCount = round.line.length - 1;
      const outOfTime = round.time <= 0;
      setResult({
        kicker: "EXPEDITION I · THE TIMELINE",
        title: outOfTime ? "The lamp has burned down" : round.seals <= 0 ? "The seals are broken" : `${round.filedOk} of ${placedCount} filed true`,
        tier: round.filedOk >= 5 ? "FIRST FOLIO HONOURS" : round.filedOk >= 3 ? "SENIOR ARCHIVIST" : "APPRENTICE KEEPER",
        points: round.points,
        pieces: g.given,
        lines: [
          `${round.line.filter((e) => e.gilt).length} full ledger entries`,
          `${round.seals} of ${round.maxSeals} seals kept`,
          outOfTime
            ? "Some specimens were left unfiled when the light failed."
            : round.seals <= 0
            ? "All seals broken: the expedition ended early."
            : "Every specimen in the folio was filed.",
        ],
        curio: m.curio,
      });
    },
    [progress]
  );

  /* =========================================================================== MAP */

  const startMap = useCallback(() => {
    const level = Math.min(progress.mapLevel, MAPS.length - 1);
    const set = progress.mapLevel >= MAPS.length ? MAPS[Math.floor(Math.random() * MAPS.length)] : MAPS[level];
    const K = set.movements[0].makers.length;
    const W = set.movements[0].makers[0].works.length;
    const makers: { name: string; mov: number }[] = [];
    const works: MapPaperWork[] = [];
    set.movements.forEach((mv, mi) =>
      mv.makers.forEach((mk) => {
        const gi = makers.length;
        makers.push({ name: mk.name, mov: mi });
        mk.works.forEach((wk) => works.push({ title: wk.title, kind: wk.kind, maker: gi }));
      })
    );
    set.strays.forEach((s) => works.push({ title: s.title, kind: s.kind, maker: -1 }));
    const mapWorkCount = makers.length * W;
    let best: { mov: number[]; mk: number[]; wk: number[] } | null = null;
    let bestScore = Infinity;
    for (let t = 0; t < 30; t++) {
      const mov = shuffle(set.movements.map((_, i) => i));
      const mk = shuffle(makers.map((_, i) => i));
      const wk = shuffle(works.map((_, i) => i));
      let right = 0;
      mk.forEach((m, s) => makers[m].mov === mov[Math.floor(s / K)] && right++);
      wk.slice(0, mapWorkCount).forEach((id, j) => works[id].maker === mk[Math.floor(j / W)] && right++);
      if (right < bestScore) {
        bestScore = right;
        best = { mov, mk, wk };
      }
    }
    const b = best!;
    const checks = 3 + (perks.has("extraCheck") ? 1 : 0);
    const total = set.seconds + (perks.has("mapTime") ? 40 : 0) + (perks.has("lamp10") ? 10 : 0);
    setMap({
      set,
      K,
      W,
      makers,
      works,
      movSlots: b.mov,
      makerSlots: b.mk,
      workSlots: b.wk.slice(0, mapWorkCount),
      tray: b.wk.slice(mapWorkCount),
      pinMaker: makers.map(() => false),
      pinWork: Array.from({ length: mapWorkCount }, () => false),
      pinTray: set.strays.map(() => false),
      checks,
      time: total,
      total,
      over: false,
      won: false,
      resolved: false,
    });
    setMapSel(null);
  }, [progress.mapLevel, perks]);

  const swapMap = (a: MapRef, b: MapRef) => {
    if (!map || map.over || a.rank !== b.rank || (a.where === b.where && a.i === b.i)) return;
    const m = {
      ...map,
      movSlots: [...map.movSlots],
      makerSlots: [...map.makerSlots],
      workSlots: [...map.workSlots],
      tray: [...map.tray],
      pinMaker: [...map.pinMaker],
      pinWork: [...map.pinWork],
      pinTray: [...map.pinTray],
    };
    if (a.rank === "mov") {
      [m.movSlots[a.i], m.movSlots[b.i]] = [m.movSlots[b.i], m.movSlots[a.i]];
      m.pinMaker = m.pinMaker.map(() => false);
      m.pinWork = m.pinWork.map(() => false);
    } else if (a.rank === "maker") {
      [m.makerSlots[a.i], m.makerSlots[b.i]] = [m.makerSlots[b.i], m.makerSlots[a.i]];
      m.pinMaker[a.i] = m.pinMaker[b.i] = false;
      for (const s of [a.i, b.i]) for (let k = 0; k < m.W; k++) m.pinWork[s * m.W + k] = false;
    } else {
      const arr = (r: MapRef) => (r.where === "map" ? m.workSlots : m.tray);
      const pins = (r: MapRef) => (r.where === "map" ? m.pinWork : m.pinTray);
      const av = arr(a)[a.i];
      arr(a)[a.i] = arr(b)[b.i];
      arr(b)[b.i] = av;
      pins(a)[a.i] = false;
      pins(b)[b.i] = false;
    }
    setMap(m);
    setMapSel(null);
  };

  const clickMap = (r: MapRef) => {
    if (!map || map.over) return;
    if (!mapSel) return setMapSel(r);
    if (mapSel.rank === r.rank && mapSel.where === r.where && mapSel.i === r.i) return setMapSel(null);
    if (mapSel.rank !== r.rank) return setMapSel(r);
    swapMap(mapSel, r);
  };

  const checkMap = () => {
    if (!map || map.over) return;
    const c = mapCorrect(map);
    if (c.all) {
      setMap({ ...map, pinMaker: c.maker, pinWork: c.work, pinTray: c.tray, over: true, won: true });
      return;
    }
    const checks = map.checks - 1;
    const wrong = c.maker.filter((x) => !x).length + c.work.filter((x) => !x).length;
    flash(false, `${wrong} papers still misfiled. Correct ones are pinned in brass.`);
    setMap({ ...map, pinMaker: c.maker, pinWork: c.work, pinTray: c.tray, checks, over: checks <= 0 });
  };

  const finishMap = useCallback(
    (m: MapRound) => {
      const c = mapCorrect(m);
      const right = c.maker.filter(Boolean).length + c.work.filter(Boolean).length;
      const points = right * 25 + (m.won ? 300 + m.time * 2 : 0);
      const pieceCount = m.won ? 12 + m.set.level * 4 : Math.floor(right / 3);
      let pr = {
        ...progress,
        score: progress.score + points,
        expeditions: progress.expeditions + 1,
        mapLevel: m.won ? progress.mapLevel + 1 : progress.mapLevel,
      };
      const g = grantPieces(pr, pieceCount);
      pr = g.pr;
      const mc = milestoneCurio(pr);
      pr = mc.pr;
      setProgress(pr);
      setResult({
        kicker: `EXPEDITION II · MAP OF CONNECTIONS · LEVEL ${m.set.level}`,
        title: m.won ? "Every thread runs true" : m.time <= 0 ? "The lamp has burned down" : "Out of checks",
        tier: m.won ? (m.checks === (perks.has("extraCheck") ? 4 : 3) ? "MASTER CARTOGRAPHER" : "CARTOGRAPHER") : "APPRENTICE CARTOGRAPHER",
        points,
        pieces: g.given,
        lines: [
          `${right} of ${m.makers.length + m.workSlots.length} papers in their right place`,
          m.won ? `Solved with ${fmtTime(m.time)} to spare` : "The tangled branches go back in the drawer",
          m.won ? "The next map is larger" : "Try the same map again, or switch expedition",
        ],
        curio: mc.curio,
      });
    },
    [progress, perks]
  );

  /* =========================================================================== LETTERS */

  const startLetter = useCallback(() => {
    const open = LETTERS.filter((l) => !progress.letters.includes(l.id));
    const l = open[0] ?? LETTERS[Math.floor(Math.random() * LETTERS.length)];
    setLetter({
      letter: l,
      order: shuffle(l.candidates.map((_, i) => i)),
      thesisOrder: shuffle(l.theses.map((_, i) => i)),
      picked: [],
      thesis: null,
      time: l.seconds + (perks.has("letterTime") ? 30 : 0) + (perks.has("lamp10") ? 10 : 0),
      submitted: false,
    });
  }, [progress.letters, perks]);

  const submitLetter = useCallback(
    (lr: LetterRound) => {
      if (lr.submitted) return;
      const L = lr.letter;
      const matched = lr.picked.filter((i) => L.candidates[i].fits).length;
      const wrongPicks = lr.picked.length - matched;
      const thesisOk = lr.thesis !== null && L.theses[lr.thesis].right;
      const perfect = matched === 3 && wrongPicks === 0 && thesisOk;
      const points = matched * 110 + (thesisOk ? 170 : 0);
      let pieceCount = perfect ? L.pieces : matched * 2;
      if (perks.has("doublePieces")) pieceCount *= 2;
      let pr = { ...progress, score: progress.score + points, expeditions: progress.expeditions + 1 };
      let curio: string | null = null;
      if (perfect) {
        if (!pr.letters.includes(L.id)) pr.letters = [...pr.letters, L.id];
        if (!pr.curios.includes(L.curio)) {
          pr.curios = [...pr.curios, L.curio];
          curio = L.curio;
        }
      }
      const g = grantPieces(pr, pieceCount);
      pr = g.pr;
      if (!curio) {
        const mc = milestoneCurio(pr);
        pr = mc.pr;
        curio = mc.curio;
      }
      setProgress(pr);
      setLetter({ ...lr, submitted: true });
      setResult({
        kicker: "EXPEDITION III · PATRONS' LETTERS",
        title: perfect ? `${L.patron.split(" ").slice(-1)[0]} is delighted` : `${matched} of 3 works as asked`,
        tier: perfect ? "KEEPER OF EXHIBITIONS" : "VISITING CURATOR",
        points,
        pieces: g.given,
        lines: [thesisOk ? "Your line for the evening was sound." : "Your line for the evening did not convince.", perfect ? "The letter is filed as answered." : L.hint],
        curio,
      });
    },
    [progress, perks]
  );

  /* =========================================================================== clock */

  const runRef = useRef({ view, mode, ledger: !!ledger, paused: false });
  runRef.current = { view, mode, ledger: !!ledger, paused: !!result || !!dialog };
  useEffect(() => {
    const id = window.setInterval(() => {
      const r = runRef.current;
      if (r.view !== "desk" || r.paused) return;
      if (r.mode === "timeline") {
        if (r.ledger) setLedger((l) => (l && !l.done ? { ...l, time: l.time - 1, done: l.time - 1 <= 0 } : l));
        else setTl((t) => (t && !t.over ? { ...t, time: t.time - 1, over: t.time - 1 <= 0 } : t));
      } else if (r.mode === "map") {
        setMap((m) => (m && !m.over ? { ...m, time: m.time - 1, over: m.time - 1 <= 0 } : m));
      } else {
        setLetter((l) => (l && !l.submitted && l.time > 0 ? { ...l, time: l.time - 1 } : l));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (tl && tl.over && !tl.resolved && !ledger) {
      setTl({ ...tl, resolved: true });
      setLoupe(null);
      finishTimeline(tl);
    }
  }, [tl, ledger, finishTimeline]);
  useEffect(() => {
    if (map && map.over && !map.resolved) {
      setMap({ ...map, resolved: true });
      finishMap(map);
    }
  }, [map, finishMap]);
  useEffect(() => {
    if (letter && !letter.submitted && letter.time <= 0) submitLetter(letter);
  }, [letter, submitLetter]);

  /* =========================================================================== navigation */

  const startMode = useCallback(
    (m: Mode) => {
      setMode(m);
      setResult(null);
      setView("desk");
      if (m === "timeline") startTimeline();
      else if (m === "map") startMap();
      else startLetter();
    },
    [startTimeline, startMap, startLetter]
  );

  const goDesk = () => {
    setView("desk");
    if (mode === "timeline" && !tl) startTimeline();
    if (mode === "map" && !map) startMap();
    if (mode === "letters" && !letter) startLetter();
  };

  /* =========================================================================== gallery */

  const galIndex = Math.max(0, PAINTINGS.findIndex((p) => p.id === galId));
  const painting = PAINTINGS[galIndex];
  const geom: PuzzleGeom = useMemo(() => makeGeom(painting.id, painting.cols, painting.rows), [painting]);
  const picW = painting.cols / painting.rows >= 568 / 418 ? 568 : 418 * (painting.cols / painting.rows);
  const picH = painting.cols / painting.rows >= 568 / 418 ? 568 / (painting.cols / painting.rows) : 418;
  const placedSet = useMemo(() => new Set(progress.placed[painting.id] ?? []), [progress.placed, painting.id]);
  const looseList = progress.loose[painting.id] ?? [];
  const imgHref = failedImages[painting.id] ? null : paintingUrl(painting);
  const frameSvgRef = useRef<SVGSVGElement | null>(null);

  const placePiece = (idx: number) => {
    const before = isRestored(progress, painting);
    const placed = [...(progress.placed[painting.id] ?? []), idx];
    const loose = (progress.loose[painting.id] ?? []).filter((k) => k !== idx);
    const pr = { ...progress, placed: { ...progress.placed, [painting.id]: placed }, loose: { ...progress.loose, [painting.id]: loose } };
    setProgress(pr);
    setLooseSel(null);
    if (!before && isRestored(pr, painting)) flash(true, `${painting.title} is restored! ${painting.perk.name}: ${painting.perk.text}`);
  };

  const placeAll = () => {
    if (!looseList.length) return;
    const placed = [...(progress.placed[painting.id] ?? []), ...looseList];
    const pr = { ...progress, placed: { ...progress.placed, [painting.id]: placed }, loose: { ...progress.loose, [painting.id]: [] } };
    const was = isRestored(progress, painting);
    setProgress(pr);
    setLooseSel(null);
    if (!was && isRestored(pr, painting)) flash(true, `${painting.title} is restored! ${painting.perk.name}: ${painting.perk.text}`);
  };

  const toStage = (clientX: number, clientY: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: (clientX - r.left) / fit.scale, y: (clientY - r.top) / fit.scale };
  };

  const onPieceDown = (e: RPointerEvent<HTMLButtonElement>, idx: number) => {
    e.preventDefault();
    (e.currentTarget as HTMLButtonElement).setPointerCapture?.(e.pointerId);
    setLooseSel(idx);
    const p = toStage(e.clientX, e.clientY);
    setDrag({ idx, x: p.x, y: p.y });
  };
  const onPieceMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const p = toStage(e.clientX, e.clientY);
    setDrag({ ...drag, x: p.x, y: p.y });
  };
  const onPieceUp = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const svg = frameSvgRef.current;
    if (svg) {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * picW;
      const py = ((e.clientY - r.top) / r.height) * picH;
      const c = pieceCentre(geom, drag.idx, picW, picH);
      const tol = Math.max(picW / geom.cols, picH / geom.rows) * 0.7;
      if (Math.hypot(px - c.x, py - c.y) <= tol) placePiece(drag.idx);
      else if (px >= 0 && py >= 0 && px <= picW && py <= picH) flash(false, "That piece belongs elsewhere: look for the glowing gap.");
    }
    setDrag(null);
  };

  /* =========================================================================== render helpers */

  const nav = (
    <nav className="mw-nav" aria-label="Main menu">
      <button type="button" className="mw-nav-btn" aria-current={view === "study" ? "page" : undefined} onClick={() => setView("study")}>
        <Icon name="home" />
        STUDY
      </button>
      <button type="button" className="mw-nav-btn" aria-current={view === "desk" ? "page" : undefined} onClick={goDesk}>
        <Icon name="desk" />
        DESK
      </button>
      <button type="button" className="mw-nav-btn" aria-current={view === "gallery" ? "page" : undefined} onClick={() => setView("gallery")}>
        <Icon name="gallery" />
        GALLERY
      </button>
      <span className="mw-nav-sep" />
      <button type="button" className="mw-icon-btn" aria-label="Guide" onClick={() => setDialog("guide")}>
        <Icon name="guide" />
      </button>
      <button type="button" className="mw-icon-btn" aria-label="Settings" onClick={() => setDialog("settings")}>
        <Icon name="gear" />
      </button>
    </nav>
  );

  const wall: [WallPicture | null, WallPicture | null] = useMemo(() => {
    const restored = PAINTINGS.filter((p) => isRestored(progress, p));
    const current = PAINTINGS.find((p, i) => isUnlocked(progress, i) && !isRestored(progress, p));
    const pic = (p: Painting, label: string): WallPicture => ({ href: failedImages[p.id] ? null : paintingUrl(p, 400), tint: p.tint, label });
    const first = restored[0] ? pic(restored[0], "RESTORED") : current ? { ...pic(current, `${progress.placed[current.id]?.length ?? 0} / ${totalPieces(current)} PIECES`), href: null } : null;
    const second = restored[1] ? pic(restored[1], "RESTORED") : null;
    return [first, second];
  }, [progress, failedImages]);

  const lettersWaiting = LETTERS.filter((l) => !progress.letters.includes(l.id)).length;

  /* ---------- views */

  const renderStudy = () => (
    <>
      <StudyScene
        gesture={wrenGesture}
        onWren={() => {
          setWrenGesture(true);
          setWrenLine((i) => ((i ?? -1) + 1) % WREN_LINES.length);
        }}
        onGestureEnd={() => setWrenGesture(false)}
        wall={wall}
      />
      <header className="mw-plaque">
        <div className="mw-kicker" style={{ letterSpacing: ".18em" }}>EST. 1868 · BLOOMSBURY</div>
        <h1>Miss Wren’s Home</h1>
        <div>for Misplaced Masterpieces</div>
      </header>
      {wrenLine !== null && (
        <div className="mw-note" role="status">
          <div className="mw-note-head">
            <span>KEEPER EVELYN WREN</span>
            <button type="button" aria-label="Close note" onClick={() => setWrenLine(null)}>
              ×
            </button>
          </div>
          <p>
            {wrenLine === 0 && lettersWaiting > 0
              ? `${lettersWaiting === 1 ? "A letter has" : `${lettersWaiting} letters have`} arrived with the rain, dear. Patrons do so hate to wait.`
              : WREN_LINES[wrenLine]}
          </p>
        </div>
      )}
      <div className="mw-abs mw-scrawl" style={{ left: 960, top: 345, width: 230, transform: "rotate(2deg)", zIndex: 5 }}>
        Paintings you restore hang here on the wall
      </div>
      <div className="mw-abs" style={{ left: 40, top: 26, zIndex: 6, display: "flex", gap: 8 }}>
        <div className="mw-chip">
          {progress.score.toLocaleString("en-GB")} <small>PTS</small>
        </div>
      </div>
      <div className="mw-dock">
        <button type="button" className="mw-dock-card" onClick={() => startMode("timeline")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <line x1="4" y1="22" x2="56" y2="22" stroke="#5ec4b6" strokeWidth="2" />
            <rect x="6" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="24" y="10" width="12" height="24" fill="#f1e6cc" />
            <rect x="42" y="10" width="12" height="24" fill="none" stroke="#5ec4b6" strokeDasharray="2 2" />
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION I</span>
            <b>The Timeline</b>
            <i>File six works in order of their making</i>
          </span>
        </button>
        <button type="button" className="mw-dock-card" onClick={() => startMode("map")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <g fill="#ebd09b"><rect x="4" y="2" width="14" height="8" /><rect x="23" y="2" width="14" height="8" /><rect x="42" y="2" width="14" height="8" /></g>
            <g fill="#f1e6cc"><rect x="2" y="17" width="8" height="8" /><rect x="12" y="17" width="8" height="8" /><rect x="21" y="17" width="8" height="8" /><rect x="31" y="17" width="8" height="8" /><rect x="40" y="17" width="8" height="8" /><rect x="50" y="17" width="8" height="8" /></g>
            <g fill="#c9bfae"><rect x="1" y="33" width="5" height="9" /><rect x="8" y="33" width="5" height="9" /><rect x="15" y="33" width="5" height="9" /><rect x="22" y="33" width="5" height="9" /><rect x="29" y="33" width="5" height="9" /><rect x="36" y="33" width="5" height="9" /><rect x="43" y="33" width="5" height="9" /><rect x="50" y="33" width="5" height="9" /></g>
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION II · LEVEL {Math.min(progress.mapLevel, MAPS.length - 1) + 1}</span>
            <b>The Map of Connections</b>
            <i>Movements, makers and works, untangled</i>
          </span>
        </button>
        <button type="button" className="mw-dock-card" style={{ borderColor: lettersWaiting ? "#ebd09b" : undefined }} onClick={() => startMode("letters")}>
          <svg width="60" height="44" viewBox="0 0 60 44" aria-hidden="true">
            <rect x="4" y="6" width="52" height="34" fill="#efe4c4" stroke="#8a7456" />
            <path d="M4 6 L30 26 L56 6" fill="none" stroke="#8a7456" />
            <circle cx="30" cy="27" r="7" fill="#8c2323" stroke="#ebd09b" />
          </svg>
          <span>
            <span className="mw-kicker">EXPEDITION III</span>
            <b>Patrons’ Letters</b>
            <i>Curate an evening for a demanding guest</i>
          </span>
          {lettersWaiting > 0 && <span className="mw-badge">{lettersWaiting}</span>}
        </button>
      </div>
    </>
  );

  const deskHeader = (kicker: string, extra?: React.ReactNode) => (
    <div className="mw-abs" style={{ top: 16, left: 24, zIndex: 20, display: "flex", gap: 14, alignItems: "flex-start" }}>
      <div className="mw-plate">
        <div className="mw-kicker">{kicker}</div>
        <div className="mw-plate-title">Miss Wren’s Home for Misplaced Masterpieces</div>
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8 }}>
        <div className="mw-chip">
          {(progress.score + (tl && mode === "timeline" && !tl.resolved ? tl.points : 0)).toLocaleString("en-GB")} <small>PTS</small>
        </div>
        {extra}
      </div>
    </div>
  );

  const renderTimeline = () => {
    if (!tl) return null;
    const light = tl.time / tl.total;
    const nextIsSlot = (i: number) => (
      <button
        key={`slot-${i}`}
        type="button"
        className={`mw-slot${overSlot === i ? " is-over" : ""}`}
        onClick={() => placeAt(i)}
        onDragOver={(e) => {
          e.preventDefault();
          setOverSlot(i);
        }}
        onDragLeave={() => setOverSlot(null)}
        onDrop={(e) => {
          e.preventDefault();
          placeAt(i);
        }}
        aria-label={
          i === 0
            ? `Place before ${fmtYear(tl.line[0].card.year)}`
            : i === tl.line.length
            ? `Place after ${fmtYear(tl.line[tl.line.length - 1].card.year)}`
            : `Place between ${fmtYear(tl.line[i - 1].card.year)} and ${fmtYear(tl.line[i].card.year)}`
        }
      >
        +
      </button>
    );
    return (
      <>
        <DeskScene light={light} tools />
        {deskHeader(
          "EXPEDITION I · THE TIMELINE",
          <div aria-label={`${tl.seals} of ${tl.maxSeals} seals left`} style={{ display: "flex", gap: 6 }}>
            {Array.from({ length: tl.maxSeals }, (_, i) => (
              <Seal key={i} filled={i < tl.seals} />
            ))}
          </div>
        )}
        <div className="mw-abs" style={{ left: 400, top: 446, zIndex: 8 }}>
          <span className="mw-hint" style={{ fontWeight: 700 }}>
            {tl.deck.length} LEFT IN THE FOLIO
          </span>
        </div>
        {tl.active ? (
          <article
            className="mw-active"
            draggable
            onDragStart={(e: DragEvent) => {
              e.dataTransfer.setData("text/plain", tl.active?.id ?? "");
              e.dataTransfer.effectAllowed = "move";
            }}
            aria-label={`Unfiled specimen: ${tl.active.title}`}
          >
            <span className="mw-pin" />
            <CardFace card={tl.active} thumb={96} smallPrint />
            <div className="mw-active-foot">
              <span>Where on the shelf does it belong?</span>
            </div>
          </article>
        ) : (
          <div className="mw-active" style={{ cursor: "default", textAlign: "center" }}>
            <div className="mw-kicker" style={{ color: "#5a4a36" }}>THE FOLIO IS EMPTY</div>
            <h2 style={{ margin: "8px 0", font: "700 26px var(--display)" }}>Expedition sealed</h2>
            <button type="button" className="mw-btn" onClick={startTimeline}>
              New expedition
            </button>
          </div>
        )}
        <div className="mw-lampbox" role="timer" aria-label={`Lamplight ${fmtTime(tl.time)}`}>
          <div className="mw-kicker">LAMPLIGHT</div>
          <b>{fmtTime(tl.time)}</b>
          <div className="mw-bar">
            <i style={{ width: `${Math.max(0, light) * 100}%` }} />
          </div>
        </div>
        <div className="mw-abs mw-scrawl" style={{ left: 44, top: 500, width: 250, transform: "rotate(-3deg)", zIndex: 8 }}>
          The cloth shade dims as the oil burns down
        </div>
        <button
          type="button"
          className="mw-tool"
          style={{ left: 916, top: 332, width: 152, height: 152, borderRadius: "50%" }}
          onClick={openLoupe}
          disabled={!tl.active}
          aria-label={tl.freeLoupe ? "Pick up the loupe (free this round)" : `Pick up the loupe (costs ${LOUPE_COST} seconds of lamplight)`}
        />
        <div className="mw-abs mw-scrawl" style={{ left: 900, top: 236, width: 190, transform: "rotate(3deg)", zIndex: 8 }}>
          {tl.freeLoupe ? "Your first look is free this round" : `Pick up the loupe to read the small print (−${LOUPE_COST}s)`}
        </div>
        <button
          type="button"
          className="mw-tool"
          style={{ left: 1160, top: 108, width: 280, height: 300 }}
          onClick={() => flash(true, "The ledger opens by itself after you file a card that has an index entry.")}
          aria-label="The ledger"
        />
        <div className="mw-abs mw-scrawl" style={{ left: 1166, top: 504, width: 210, transform: "rotate(-2deg)", zIndex: 8 }}>
          The ledger opens after filing, for bonus points
        </div>
        <div className="mw-rail">
          <button type="button" className="mw-arrow" aria-label="Scroll the shelf left" onClick={() => document.getElementById("mw-rail")?.scrollBy({ left: -420 })}>
            <Icon name="left" />
          </button>
          <div className="mw-rail-scroll" id="mw-rail" role="list" aria-label="The timeline shelf">
            <div className="mw-rail-inner">
              {tl.active && tl.line.length > 0 && nextIsSlot(0)}
              {tl.line.map((e, i) => {
                const next = tl.line[i + 1];
                return (
                  <React.Fragment key={e.card.id}>
                    <div role="listitem" className="mw-tl-card" style={{ transform: `rotate(${i % 2 ? 1 : -1}deg)` }}>
                      <div className="y">{fmtYear(e.card.year)}</div>
                      <div className="t">{e.card.title}</div>
                      <div className="c">{e.card.creator}</div>
                      <span className={`mw-stamp ${e.gilt ? "gilt" : e.ok ? "ok" : "err"}`}>{e.gilt ? "GILT" : e.ok ? "VERIFIED" : "CORRECTED"}</span>
                    </div>
                    {next && (
                      <div className="mw-gap">
                        {settings.showGaps && <span className="mw-gap-tag">+{next.card.year - e.card.year} yrs</span>}
                        {tl.active ? nextIsSlot(i + 1) : <span style={{ width: 24, borderTop: "2px dashed #5ec4b6" }} />}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              {tl.active && tl.line.length > 0 && nextIsSlot(tl.line.length)}
            </div>
          </div>
          <button type="button" className="mw-arrow" aria-label="Scroll the shelf right" onClick={() => document.getElementById("mw-rail")?.scrollBy({ left: 420 })}>
            <Icon name="right" />
          </button>
        </div>
        <div className="mw-desk-foot">
          <span className="mw-hint">DRAG THE SPECIMEN ONTO A SLOT · OR CLICK A SLOT</span>
          <span className="mw-scrawl">The shelf grows with every card; scroll along it</span>
        </div>
        {loupe && tl.active && renderLoupe(tl.active)}
        {ledger && renderLedger()}
      </>
    );
  };

  const renderLoupe = (card: Card) => {
    const Z = 2.4;
    const cardLeft = 400;
    const cardTop = 110;
    const dx = loupe!.x;
    const dy = loupe!.y;
    return (
      <div className="mw-overlay" style={{ background: "rgba(5,8,6,.9)" }} role="dialog" aria-label="Magnified card" onKeyDown={(e) => e.key === "Escape" && setLoupe(null)}>
        <div className="mw-abs" style={{ top: 24, left: 24, right: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="mw-hint">THE LOUPE · MOVE IT OVER THE CARD · THE LAMP KEEPS BURNING</span>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div className="mw-chip">{fmtTime(tl?.time ?? 0)}</div>
            <button type="button" className="mw-btn" autoFocus onClick={() => setLoupe(null)}>
              Set the loupe down
            </button>
          </div>
        </div>
        <div
          className="mw-loupe-card"
          ref={loupeCardRef}
          onPointerMove={(e) => {
            const p = toStage(e.clientX, e.clientY);
            setLoupe({ x: p.x - cardLeft, y: p.y - cardTop });
          }}
        >
          <CardFace card={card} thumb={230} smallPrint />
          <div className="mw-lens" style={{ left: dx - 150, top: dy - 150 }}>
            {/* 136 = lens radius minus its 14px brass rim */}
            <div className="mw-lens-inner" style={{ left: 136 - dx * Z, top: 136 - dy * Z, transform: `scale(${Z})` }}>
              <CardFace card={card} thumb={230} smallPrint />
            </div>
            <div className="mw-lens-shine" />
          </div>
        </div>
        <div className="mw-side" style={{ left: 1080, top: 220 }}>
          <div className="mw-scrawl" style={{ fontSize: 26, transform: "rotate(2deg)" }}>The loupe never shows the year.</div>
          <p>It reveals what an archivist would notice on the label: a source, a donor, a studio or theatre, a publisher’s mark. Clues, never answers.</p>
        </div>
      </div>
    );
  };

  const renderLedger = () => {
    if (!ledger) return null;
    const entry = LEDGER[ledger.card.id];
    const allRight = ledger.picks.every((p, i) => p === entry.q[i].answer);
    return (
      <div className="mw-overlay" style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(42,86,64,.92) 0%, rgba(11,22,16,.96) 100%)" }}>
        <div className="mw-abs" style={{ top: 24, left: 40, right: 40, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="mw-hint" style={{ color: "#fff3c4", borderColor: "#c89d54" }}>
            THE LEDGER CARD · ANSWER ALL FOUR BEFORE THE INK DRIES
          </span>
          <div className="mw-chip" role="timer">
            {fmtTime(ledger.time)} <small>FOR ALL FOUR</small>
          </div>
        </div>
        <article className="mw-ledger" aria-label={`Ledger card for ${ledger.card.title}`}>
          <span className="mw-pin" style={{ width: 20, height: 20, marginLeft: -10, top: -10 }} />
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, minHeight: 70 }}>
            <div>
              <div style={{ font: "700 12px var(--mono)", letterSpacing: ".12em", color: "#8c2323" }}>INDEX CARD · {KIND_INFO[ledger.card.kind].label.toUpperCase()}</div>
              <h2>{ledger.card.title}</h2>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ font: "700 15px var(--text)", color: "#120c06" }}>{ledger.card.creator}</div>
              <div style={{ marginTop: 4, display: "inline-block", font: "700 13px var(--mono)", color: "#fbf6e8", background: "#0f3a2a", padding: "3px 10px" }}>
                FILED {fmtYear(ledger.card.year)}
              </div>
            </div>
          </header>
          <div style={{ marginTop: 26, display: "grid", gap: 20 }}>
            {entry.q.map((qq, qi) => {
              const pick = ledger.picks[qi];
              return (
                <div key={qi} className="mw-ledger-row" role="group" aria-label={qq.label}>
                  <span>
                    {qi + 1} · {qq.label}
                  </span>
                  <div className="mw-opts">
                    {ledger.order[qi].map((oi) => {
                      const answered = pick !== null || ledger.done;
                      let cls = "mw-opt";
                      if (pick === oi) cls += oi === qq.answer ? " is-right" : " is-wrong";
                      else if (answered && oi === qq.answer) cls += " is-answer";
                      else if (answered) cls += " is-dim";
                      return (
                        <button key={oi} type="button" className={cls} disabled={answered} aria-pressed={pick === oi} onClick={() => pickLedger(qi, oi)}>
                          {pick === oi ? (oi === qq.answer ? "✓ " : "✗ ") : ""}
                          {qq.options[oi]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mw-scorebox">
            <div style={{ display: "flex", gap: 26 }}>
              <span>
                RIGHT <span style={{ color: "#0f3a2a" }}>+30</span> EACH
              </span>
              <span>
                ALL FOUR <span style={{ color: "#0f3a2a" }}>+60</span>, GILT EDGE &amp; 2 PIECES
              </span>
            </div>
            <span>
              SO FAR <span style={{ fontSize: 20, color: "#0f3a2a" }}>+{ledger.points + (ledger.done && allRight ? 60 : 0)}</span>
            </span>
          </div>
          <footer style={{ position: "absolute", left: 124, right: 40, bottom: 26, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <button type="button" className="mw-btn-paper" onClick={closeLedger}>
              {ledger.done ? "BACK TO THE DESK" : "SKIP · BACK TO THE DESK"}
            </button>
            <button type="button" className="mw-btn-ink" disabled={!ledger.done} onClick={closeLedger} style={{ opacity: ledger.done ? 1 : 0.4 }}>
              BLOT &amp; FILE THE CARD →
            </button>
          </footer>
        </article>
      </div>
    );
  };

  /* ---------- map */

  const renderMap = () => {
    if (!map) return null;
    const N = map.set.movements.length;
    const cols = map.makers.length;
    const colW = (1360 - (cols - 1) * 12) / cols;
    const mx = (s: number) => 40 + s * (colW + 12);
    const MOV_Y = 150;
    const MK_Y = 250;
    const WK_Y = 350;
    const TILE_H = 54;
    const c = mapCorrect(map);
    const isSel = (r: MapRef) => mapSel && mapSel.rank === r.rank && mapSel.where === r.where && mapSel.i === r.i;
    const key = (r: MapRef) => `${r.rank}-${r.where}-${r.i}`;
    const dnd = (r: MapRef) => ({
      draggable: !map.over,
      onDragStart: (e: DragEvent) => {
        e.dataTransfer.setData("text/plain", JSON.stringify(r));
        e.dataTransfer.effectAllowed = "move";
      },
      onDragOver: (e: DragEvent) => {
        e.preventDefault();
        setMapOver(key(r));
      },
      onDragLeave: () => setMapOver(null),
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        setMapOver(null);
        try {
          const from = JSON.parse(e.dataTransfer.getData("text/plain")) as MapRef;
          swapMap(from, r);
        } catch {
          /* not ours */
        }
      },
      onClick: () => clickMap(r),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          clickMap(r);
        }
      },
      role: "button" as const,
      tabIndex: 0,
    });
    const cls = (r: MapRef, pinned: boolean) => `mw-paper${isSel(r) ? " is-sel" : ""}${mapOver === key(r) ? " is-over" : ""}${pinned ? " is-pinned" : ""}`;
    const kindColour: Record<Kind, string> = { book: "#e4d3ae", art: "#b08a3e", music: "#f6efdc", stage: "#7c2424", film: "#8c2323", history: "#d8d0b8" };
    const workTile = (id: number, r: MapRef, style: CSSProperties, pinned: boolean) => {
      const wk = map.works[id];
      return (
        <div key={key(r)} className={`${cls(r, pinned)} mw-tile`} style={style} {...dnd(r)} aria-label={`Work: ${wk.title}`} aria-pressed={!!isSel(r)}>
          <span className="mw-kind" style={{ background: kindColour[wk.kind] }} aria-hidden="true" />
          <span>
            <span className="k" style={{ display: "block" }}>
              {KIND_INFO[wk.kind].label}
              {pinned ? " · PINNED" : ""}
            </span>
            <span className="n">{wk.title}</span>
          </span>
        </div>
      );
    };
    return (
      <>
        <div className="mw-board" />
        {deskHeader(`EXPEDITION II · MAP OF CONNECTIONS · LEVEL ${map.set.level}`)}
        <div className="mw-board-stats">
          <div className="mw-chip" role="timer">
            {fmtTime(map.time)}
          </div>
          <div className="mw-chip" style={{ fontSize: 13 }}>
            CHECKS {map.checks}
          </div>
          <button type="button" className="mw-btn" onClick={checkMap} disabled={map.over}>
            Check the map ✓
          </button>
        </div>
        <div className="mw-abs" style={{ left: 40, top: 102, zIndex: 4, font: "700 22px var(--display)", color: "#f1e6cc" }}>
          {map.set.title}: {N} movements · {cols} makers · {map.workSlots.length} works · {map.tray.length} strays
        </div>
        <svg className="mw-scene" viewBox="0 0 1440 900" aria-hidden="true" style={{ zIndex: 1 }}>
          <g fill="none" strokeWidth="2.5">
            {map.makerSlots.map((_, s) => {
              const col = Math.floor(s / map.K);
              const movCx = mx(col * map.K) + (map.K * colW + (map.K - 1) * 12) / 2;
              const kx = mx(s) + colW / 2;
              const ok = c.maker[s] && map.pinMaker[s];
              return <path key={s} d={`M${movCx} ${MOV_Y + 60} C${movCx} ${MOV_Y + 90} ${kx} ${MK_Y - 30} ${kx} ${MK_Y}`} stroke={ok ? "#5ec4b6" : "#c89d54"} strokeDasharray={ok ? undefined : "6 5"} opacity={ok ? 1 : 0.6} />;
            })}
            {map.makerSlots.map((_, s) => {
              const x = mx(s) + 10;
              return (
                <g key={`sp-${s}`}>
                  <path d={`M${x} ${MK_Y + 62} V${WK_Y + (map.W - 1) * (TILE_H + 8) + TILE_H / 2}`} stroke="#c89d54" opacity=".6" />
                  {Array.from({ length: map.W }, (_, k) => {
                    const j = s * map.W + k;
                    const ok = c.work[j] && map.pinWork[j];
                    const y = WK_Y + k * (TILE_H + 8) + TILE_H / 2;
                    return <path key={k} d={`M${x} ${y} H${x + 12}`} stroke={ok ? "#5ec4b6" : "#c89d54"} opacity={ok ? 1 : 0.6} />;
                  })}
                </g>
              );
            })}
          </g>
        </svg>
        {map.movSlots.map((mi, col) => {
          const r: MapRef = { rank: "mov", where: "map", i: col };
          const x = mx(col * map.K) + 20;
          const w = map.K * colW + (map.K - 1) * 12 - 40;
          const pinned = map.pinMaker.slice(col * map.K, col * map.K + map.K).every(Boolean) && c.maker.slice(col * map.K, col * map.K + map.K).every(Boolean);
          return (
            <div key={key(r)} className={`${cls(r, pinned)} mw-mov`} style={{ left: x, top: MOV_Y, width: w, height: 60, cursor: "grab" }} {...dnd(r)} aria-pressed={!!isSel(r)}>
              {pinned && <span className="mw-pin is-brass" />}
              <span className="k">MOVEMENT{pinned ? " · SECURED" : ""}</span>
              <span className="n">{map.set.movements[mi].name}</span>
            </div>
          );
        })}
        {map.makerSlots.map((g, s) => {
          const r: MapRef = { rank: "maker", where: "map", i: s };
          const pinned = map.pinMaker[s] && c.maker[s];
          return (
            <div key={key(r)} className={cls(r, pinned)} style={{ left: mx(s), top: MK_Y, width: colW, height: 62 }} {...dnd(r)} aria-pressed={!!isSel(r)}>
              {pinned && <span className="mw-pin is-brass" />}
              <span className="k" style={{ display: "block" }}>
                MAKER{pinned ? " · PINNED" : ""}
              </span>
              <span className="n">{map.makers[g].name}</span>
            </div>
          );
        })}
        {map.workSlots.map((id, j) => {
          const s = Math.floor(j / map.W);
          const k = j % map.W;
          const r: MapRef = { rank: "work", where: "map", i: j };
          return workTile(id, r, { left: mx(s) + 22, top: WK_Y + k * (TILE_H + 8), width: colW - 22 }, map.pinWork[j] && c.work[j]);
        })}
        <section className="mw-tray" aria-label="Stray papers" style={{ top: 600 }}>
          <div className="mw-tray-label">
            <div className="mw-kicker">STRAY PAPERS</div>
            <p>Swap papers between the tray and the map too. Some works on the map belong nowhere; some strays belong on it.</p>
          </div>
          <div className="mw-tray-slots">
            {map.tray.map((id, t) => workTile(id, { rank: "work", where: "tray", i: t }, { left: t * 214, top: 48, width: 200 }, map.pinTray[t] && c.tray[t]))}
          </div>
        </section>
        <div className="mw-desk-foot" style={{ top: 800 }}>
          <span className="mw-hint">DRAG A PAPER ONTO ANOTHER OF THE SAME RANK TO SWAP · OR CLICK TWO</span>
          <span className="mw-scrawl">Teal thread = branch secured</span>
        </div>
      </>
    );
  };

  /* ---------- letters */

  const renderLetter = () => {
    if (!letter) return null;
    const L = letter.letter;
    const bold = (text: string) =>
      text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") ? <b key={i}>{part.slice(1, -1)}</b> : <React.Fragment key={i}>{part}</React.Fragment>
      );
    const curio = CURIOS.find((cc) => cc.id === L.curio);
    return (
      <>
        <div className="mw-board" style={{ background: "radial-gradient(ellipse at 40% 50%, #5e3a20 0%, #3a2214 50%, #120a05 95%)" }} />
        {deskHeader("EXPEDITION III · PATRONS' LETTERS")}
        <article className="mw-letter" style={{ top: 110, height: 740 }}>
          <div className="mw-kicker" style={{ color: "#7c2424" }}>BY THE EVENING POST</div>
          <p style={{ fontStyle: "italic", fontSize: 15, color: "#5a4a36" }}>{L.address}</p>
          <p style={{ fontSize: 21, marginTop: 18 }}>My dear Miss Wren,</p>
          {L.body.map((b, i) => (
            <p key={i}>{bold(b)}</p>
          ))}
          <div className="sig">{L.patron}</div>
          <div className="mw-letter-foot">
            <div className="mw-kicker" style={{ color: "#5a4a36" }}>THE PATRON WILL PAY</div>
            <div style={{ marginTop: 6 }}>
              {L.pieces} puzzle pieces{curio ? <> and a curio: <b>{curio.name.toLowerCase()}</b></> : null}
            </div>
          </div>
        </article>
        <section className="mw-desk-pane" style={{ top: 110 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ font: "700 26px/1.1 var(--display)", color: "#f1e6cc" }}>From the drawers: choose 3 of 6</div>
            <div className="mw-chip" role="timer">
              {fmtTime(letter.time)}
            </div>
          </div>
          <div className="mw-cands">
            {letter.order.map((ci) => {
              const cd = L.candidates[ci];
              const on = letter.picked.includes(ci);
              let extra = "";
              if (letter.submitted) extra = cd.fits ? " is-fit" : on ? " is-miss" : "";
              else if (on) extra = " is-on";
              return (
                <button
                  key={ci}
                  type="button"
                  className={`mw-cand${extra}`}
                  aria-pressed={on}
                  disabled={letter.submitted}
                  onClick={() =>
                    setLetter((l) =>
                      l && !l.submitted
                        ? { ...l, picked: on ? l.picked.filter((x) => x !== ci) : l.picked.length >= 3 ? l.picked : [...l.picked, ci] }
                        : l
                    )
                  }
                >
                  <span className="k">{KIND_INFO[cd.kind].label}</span>
                  <span className="t">{cd.title}</span>
                  <span className="c">{cd.creator}</span>
                  <span className="s">{letter.submitted ? (cd.fits ? "FITS THE BRIEF" : "OUTSIDE THE BRIEF") : on ? "✓ ON THE PLINTH" : "+ SELECT"}</span>
                </button>
              );
            })}
          </div>
          <fieldset className="mw-theses">
            <legend>A LINE FOR THE EVENING · CHOOSE ONE</legend>
            {letter.thesisOrder.map((ti) => (
              <button
                key={ti}
                type="button"
                className={`mw-thesis${letter.submitted && L.theses[ti].right ? " is-right" : ""}`}
                aria-pressed={letter.thesis === ti}
                disabled={letter.submitted}
                onClick={() => setLetter((l) => (l ? { ...l, thesis: ti } : l))}
              >
                <span style={{ color: "#5ec4b6" }}>{letter.thesis === ti ? "◉" : "○"}</span>
                {L.theses[ti].text}
              </button>
            ))}
          </fieldset>
          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
            <p className="mw-scrawl" style={{ margin: 0, maxWidth: 420 }}>
              Read the letter twice before you open a drawer.
            </p>
            {letter.submitted ? (
              <button type="button" className="mw-btn" onClick={startLetter}>
                Next letter →
              </button>
            ) : (
              <button type="button" className="mw-btn" disabled={letter.picked.length < 3 || letter.thesis === null} onClick={() => submitLetter(letter)}>
                <Seal filled size={28} /> Seal &amp; send ({letter.picked.length}/3)
              </button>
            )}
          </div>
        </section>
      </>
    );
  };

  /* ---------- gallery */

  const renderGallery = () => {
    const placedTotal = PAINTINGS.reduce((n, p) => n + (progress.placed[p.id]?.length ?? 0) + (progress.loose[p.id]?.length ?? 0), 0);
    const all = PAINTINGS.reduce((n, p) => n + totalPieces(p), 0);
    const cw = picW / geom.cols;
    const ch = picH / geom.rows;
    const pieceSvg = (idx: number, size: number, tag = "t") => {
      const col = idx % geom.cols;
      const row = Math.floor(idx / geom.cols);
      const vb = `${col * cw - cw * 0.32} ${row * ch - ch * 0.32} ${cw * 1.64} ${ch * 1.64}`;
      const d = piecePath(geom, idx, picW, picH);
      const clip = `mw-clip-${painting.id}-${idx}-${tag}`;
      return (
        <svg width={size} height={size * (ch / cw)} viewBox={vb} aria-hidden="true" style={{ overflow: "visible" }}>
          <defs>
            <clipPath id={clip}>
              <path d={d} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <rect x={0} y={0} width={picW} height={picH} fill={painting.tint[(col + row) % 3]} />
            {imgHref && <image href={imgHref} x={0} y={0} width={picW} height={picH} preserveAspectRatio="xMidYMid slice" />}
          </g>
          <path d={d} fill="none" stroke="#ebd09b" strokeWidth={Math.max(cw, ch) / 40} />
        </svg>
      );
    };
    const unlockedCount = 2 + restoredCount(progress);
    return (
      <>
        <div className="mw-gallery" />
        <header className="mw-gal-head">
          <div className="mw-kicker">THE GALLERY · REAL PAINTINGS, RESTORED PIECE BY PIECE</div>
          <h2>Every work you file earns pieces</h2>
        </header>
        <div className="mw-gal-stats">
          <span>
            PAINTINGS<b>{restoredCount(progress)} / {PAINTINGS.length}</b>
          </span>
          <span>
            PIECES FOUND<b>{placedTotal.toLocaleString("en-GB")} / {all.toLocaleString("en-GB")}</b>
          </span>
          <span>
            CURIOS<b>{progress.curios.length} / {CURIOS.length}</b>
          </span>
        </div>
        <div className="mw-easel" role="list" aria-label="Paintings">
          <div className="mw-kicker" style={{ background: "none", border: 0, padding: "0 2px" }}>ON THE EASEL</div>
          {PAINTINGS.map((p, i) => {
            const have = progress.placed[p.id]?.length ?? 0;
            const tot = totalPieces(p);
            if (i >= unlockedCount)
              return (
                <div key={p.id} role="listitem">
                  <span className="r">
                    <span>{p.title}</span>
                    <span>{tot} PIECES</span>
                  </span>
                  <span style={{ display: "block", font: "500 10px var(--mono)", marginTop: 3 }}>UNLOCKS AFTER {i - 1} RESTORATION{i - 1 === 1 ? "" : "S"}</span>
                </div>
              );
            const done = have >= tot;
            return (
              <button key={p.id} type="button" role="listitem" className={done ? "is-done" : ""} aria-pressed={p.id === galId} onClick={() => { setGalId(p.id); setLooseSel(null); }}>
                <span className="r">
                  <span>{p.title}</span>
                  <span>{done ? `${tot} / ${tot} ✓` : `${have} / ${tot}`}</span>
                </span>
                <span className="bar">
                  <i style={{ width: `${(have / tot) * 100}%` }} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="mw-frame">
          <div className="mw-frame-in" style={{ width: picW, height: picH }}>
            <svg
              ref={frameSvgRef}
              width={picW}
              height={picH}
              viewBox={`0 0 ${picW} ${picH}`}
              role="img"
              aria-label={`${painting.title} by ${painting.artist}: ${placedSet.size} of ${totalPieces(painting)} pieces in place`}
            >
              <defs>
                <linearGradient id="mw-tint" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={painting.tint[0]} />
                  <stop offset=".55" stopColor={painting.tint[1]} />
                  <stop offset="1" stopColor={painting.tint[2]} />
                </linearGradient>
              </defs>
              <rect width={picW} height={picH} fill="url(#mw-tint)" />
              {imgHref && (
                <image
                  href={imgHref}
                  width={picW}
                  height={picH}
                  preserveAspectRatio="xMidYMid slice"
                  onError={() => setFailedImages((f) => ({ ...f, [painting.id]: true }))}
                />
              )}
              {Array.from({ length: totalPieces(painting) }, (_, i) =>
                placedSet.has(i) ? (
                  <path key={i} d={piecePath(geom, i, picW, picH)} fill="none" stroke="#1a0f08" strokeWidth=".7" opacity=".4" />
                ) : (
                  <path
                    key={i}
                    d={piecePath(geom, i, picW, picH)}
                    fill="#120c07"
                    stroke="#c89d54"
                    strokeWidth={looseSel === i ? 2.4 : 0.9}
                    strokeDasharray={looseSel === i ? undefined : "3 2"}
                    className={looseSel === i ? "mw-gap-hi" : undefined}
                    onClick={() => looseSel === i && placePiece(i)}
                    style={{ cursor: looseSel === i ? "pointer" : "default" }}
                  />
                )
              )}
            </svg>
          </div>
        </div>
        <div className="mw-caption">
          <span>
            {painting.title.toUpperCase()} · {painting.artist.toUpperCase()} · PUBLIC DOMAIN, VIA WIKIMEDIA COMMONS
          </span>
        </div>
        <section className="mw-panel" style={{ top: 120 }} aria-label="Loose pieces">
          <div style={{ display: "flex", justifyContent: "space-between" }} className="mw-kicker">
            <span>LOOSE PIECES</span>
            <span style={{ color: "#ebd09b" }}>{looseList.length}</span>
          </div>
          <div className="mw-loose">
            {looseList.slice(0, 12).map((idx) => (
              <button
                key={idx}
                type="button"
                aria-pressed={looseSel === idx}
                aria-label={`Piece ${idx + 1}. Drag it into its gap, or select it and click the glowing gap`}
                onPointerDown={(e) => onPieceDown(e, idx)}
                onClick={() => setLooseSel(idx)}
                onPointerMove={onPieceMove}
                onPointerUp={onPieceUp}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (looseSel === idx) placePiece(idx);
                    else setLooseSel(idx);
                  }
                }}
                style={{ opacity: drag?.idx === idx ? 0.25 : 1 }}
              >
                {pieceSvg(idx, 62)}
              </button>
            ))}
            {looseList.length === 0 && <p style={{ margin: 0 }}>No loose pieces. File cards, map branches and answer letters to earn more.</p>}
          </div>
          {looseList.length > 12 && <p>and {looseList.length - 12} more in the box</p>}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <p className="mw-scrawl" style={{ margin: 0, fontSize: 18 }}>Drag a piece into its gap.</p>
            <button type="button" className="mw-btn-ghost" onClick={placeAll} disabled={!looseList.length}>
              Fit them all
            </button>
          </div>
        </section>
        <section className="mw-panel" style={{ top: 420 }}>
          <div className="mw-kicker">WHEN RESTORED, IT GRANTS</div>
          <div style={{ marginTop: 4, font: "700 20px/1.15 var(--display)", color: "#f1e6cc" }}>{painting.perk.name}</div>
          <p>{painting.perk.text}</p>
          {perks.size > 0 && (
            <p style={{ borderTop: "1px dashed #6e501e", paddingTop: 8 }}>
              Active:{" "}
              {PAINTINGS.filter((p) => isRestored(progress, p))
                .map((p) => p.perk.name)
                .join(", ")}
            </p>
          )}
        </section>
        <section className="mw-cabinet" aria-label="Cabinet of curios">
          <div style={{ width: 180, flexShrink: 0 }}>
            <div className="mw-kicker">CABINET OF CURIOS</div>
            <p style={{ margin: "6px 0 0", font: "400 12px/1.5 var(--text)", color: "#d8cdb5" }}>Gifts from patrons, and keepsakes for every fifth expedition.</p>
          </div>
          <div className="mw-cabinet-grid">
            {CURIOS.map((cu) =>
              progress.curios.includes(cu.id) ? (
                <div key={cu.id} className="mw-curio" title={cu.note}>
                  <CurioIconSvg icon={cu.icon} />
                  {cu.name}
                </div>
              ) : (
                <div key={cu.id} className="mw-curio is-empty" aria-label="Undiscovered curio">
                  ?
                </div>
              )
            )}
          </div>
        </section>
        {drag && (
          <div className="mw-floating" style={{ left: drag.x - (cw * 1.64) / 2, top: drag.y - (ch * 1.64) / 2 }}>
            {pieceSvg(drag.idx, cw * 1.64, "drag")}
          </div>
        )}
      </>
    );
  };

  /* ---------- overlays */

  const renderResult = () => {
    if (!result) return null;
    const curio = result.curio ? CURIOS.find((c) => c.id === result.curio) : null;
    return (
      <>
        <div className="mw-overlay" />
        <div className="mw-result" role="dialog" aria-labelledby="mw-result-title">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <Seal filled size={140} />
            <div style={{ font: "700 11px var(--mono)", letterSpacing: ".12em", color: "#0f3a2a", textAlign: "center" }}>{result.tier}</div>
          </div>
          <div>
            <div className="mw-kicker" style={{ color: "#5a4a36" }}>{result.kicker}</div>
            <h2 id="mw-result-title">{result.title}</h2>
            <div className="pts">+{result.points}</div>
            <ul>
              <li>
                <b>{result.pieces}</b> puzzle pieces for the Gallery
              </li>
              {curio && (
                <li>
                  A curio for the cabinet: <b>{curio.name}</b>
                </li>
              )}
              {result.lines.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
            <div className="mw-result-actions">
              <button type="button" className="mw-btn" autoFocus onClick={() => startMode(mode)}>
                New expedition →
              </button>
              {result.pieces > 0 && (
                <button
                  type="button"
                  className="mw-btn-ghost"
                  onClick={() => {
                    setResult(null);
                    const p = PAINTINGS.find((pp) => (progress.loose[pp.id]?.length ?? 0) > 0);
                    if (p) setGalId(p.id);
                    setView("gallery");
                  }}
                >
                  Place pieces in the Gallery
                </button>
              )}
              <button
                type="button"
                className="mw-btn-ghost"
                onClick={() => {
                  setResult(null);
                  setView("study");
                }}
              >
                Back to the Study
              </button>
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderDialog = () => {
    if (!dialog) return null;
    const close = () => {
      setDialog(null);
      setConfirmReset(false);
    };
    return (
      <>
        <div className="mw-overlay" onClick={close} />
        <div className="mw-dialog" role="dialog" aria-labelledby="mw-dialog-title" onKeyDown={(e) => e.key === "Escape" && close()}>
          {dialog === "guide" ? (
            <>
              <h3 id="mw-dialog-title">The Keeper’s Guide</h3>
              <ol>
                <li>
                  <b>The Timeline.</b> Drag each specimen onto the shelf where it belongs in time. Three wrong guesses break the seals. The green lamp is your clock.
                </li>
                <li>
                  <b>The loupe</b> magnifies the card’s small print: sources, donors, theatres, never the year. Each look costs {LOUPE_COST} seconds of lamplight.
                </li>
                <li>
                  <b>The ledger card</b> opens after you file a card with an index entry. Four quick questions: right answers score, a full card earns a gilt edge.
                </li>
                <li>
                  <b>The Map of Connections.</b> Movements, makers and works are all misfiled. Swap papers of the same rank until every thread runs true. Checks are limited.
                </li>
                <li>
                  <b>Patrons’ Letters.</b> Read the request carefully, pick three works and a line that ties them together, then seal it.
                </li>
                <li>
                  <b>The Gallery.</b> Every success earns pieces of real public-domain paintings. A restored painting grants a lasting perk.
                </li>
              </ol>
              <div className="mw-dialog-foot">
                <span />
                <button type="button" className="mw-btn" onClick={close} autoFocus>
                  Back to work
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 id="mw-dialog-title">Settings</h3>
              <label className="mw-check">
                <input type="checkbox" checked={settings.classicsOnly} onChange={(e) => setSettings({ ...settings, classicsOnly: e.target.checked })} />
                Canonical works only (recommended)
              </label>
              <label className="mw-check">
                <input type="checkbox" checked={settings.showGaps} onChange={(e) => setSettings({ ...settings, showGaps: e.target.checked })} />
                Show the years between cards on the shelf
              </label>
              <div style={{ fontSize: 14 }}>Timeline drawer</div>
              <div className="mw-pills" role="group" aria-label="Timeline drawer">
                {(["all", "book", "art", "music", "stage", "film", "history"] as const).map((k) => (
                  <button key={k} type="button" aria-pressed={settings.kind === k} onClick={() => setSettings({ ...settings, kind: k })}>
                    {k === "all" ? "All drawers" : KIND_INFO[k].label}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: 13, color: "#5a4a36", margin: "0 0 12px" }}>Changes apply from the next timeline expedition.</p>
              <div className="mw-dialog-foot">
                {confirmReset ? (
                  <button
                    type="button"
                    className="mw-danger"
                    onClick={() => {
                      setProgress(EMPTY);
                      setTl(null);
                      setMap(null);
                      setLetter(null);
                      setConfirmReset(false);
                      flash(true, "The archive has been swept clean.");
                    }}
                  >
                    Yes, erase all progress
                  </button>
                ) : (
                  <button type="button" className="mw-danger" onClick={() => setConfirmReset(true)}>
                    Reset progress…
                  </button>
                )}
                <button type="button" className="mw-btn" onClick={close} autoFocus>
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </>
    );
  };

  /* =========================================================================== layout */

  return (
    <div className={`mw-root ${baskerville.variable} ${cormorant.variable} ${fell.variable} ${mono.variable} ${caveat.variable}`}>
      <style>{STYLES}</style>
      <div className="mw-fit" ref={fitRef}>
        <div
          className="mw-stage"
          ref={stageRef}
          style={{ transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` }}
          onPointerMove={drag ? (e) => setDrag({ ...drag, ...toStage(e.clientX, e.clientY) }) : undefined}
        >
          {view === "study" && renderStudy()}
          {view === "desk" && mode === "timeline" && renderTimeline()}
          {view === "desk" && mode === "map" && renderMap()}
          {view === "desk" && mode === "letters" && renderLetter()}
          {view === "gallery" && renderGallery()}
          {nav}
          {toast && (
            <div className={`mw-toast ${toast.ok ? "is-ok" : "is-err"}`} role="status">
              {toast.text}
            </div>
          )}
          {renderResult()}
          {renderDialog()}
        </div>
      </div>
    </div>
  );
}

/** Old names, so existing imports keep working. */
export const TimeTraveller = MissWren;
export const Archivist = MissWren;

export default MissWren;
