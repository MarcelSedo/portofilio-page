"use client";

import { Atkinson_Hyperlegible, Press_Start_2P, Silkscreen } from "next/font/google";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";
import { cardArt } from "./cardArt";
import type { Motif } from "./poster";

const pixelTitle = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--tt-pixel", display: "swap" });
const pixelUi = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--tt-ui", display: "swap" });
const reading = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--tt-text", display: "swap" });

type Card = CultureCard;
type Mode = "daily" | "precision" | "endless";
type Screen = "menu" | "play" | "over";
type DeckKind = "mixed" | Kind;
type Mood = "calm" | "happy" | "worried";
type CatchId = "watch" | "cog" | "sonic" | "sleigh" | "seal" | "bluebox";

interface RoundResult {
  isHit: boolean;
  catchId: CatchId;
  catchName: string;
  tierLabel: string;
  emotionLabel: string;
  pointsEarned: number;
  chronovoreBonus: number;
  card: Card;
  windowText: string;
  pendingGameOver: boolean;
}

const STORAGE_KEY = "time-traveller-archive-v4";
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

const MODE_LABELS: Record<Mode, string> = {
  daily: "DAILY VORTEX",
  precision: "PARADOX LOCK",
  endless: "ENDLESS DRIFT",
};

/* --------------------------------------------------------------------------- Seeded RNG */
function seededRng(seedStr: string) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  }
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWith<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const todayKey = () => new Date().toISOString().slice(0, 10);

/* --------------------------------------------------------------------------- British Time-Travel Catch Hierarchy */
function evaluateWindow(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  const streakBonus = Math.min(streak * 15, 75);

  if (span <= 25) {
    return {
      catchId: "bluebox" as CatchId,
      catchName: "THE BLUE BOX",
      tierLabel: "PINPOINT LOCK · 5×",
      emotionLabel: "EUPHORIA! MATERIALISATION COMPLETE",
      ae: 400 + streakBonus * 2,
      isPinpoint: true,
    };
  }
  if (span <= 60) {
    return {
      catchId: "seal" as CatchId,
      catchName: "GALLIFREYAN SEAL",
      tierLabel: "TIGHT RIFT · 3.5×",
      emotionLabel: "BRILLIANT! HIGH TEMPORAL RESONANCE",
      ae: 260 + Math.round(streakBonus * 1.5),
      isPinpoint: false,
    };
  }
  if (span <= 120) {
    return {
      catchId: "sleigh" as CatchId,
      catchName: "WELLSIAN TIME SLEIGH",
      tierLabel: "SHARP AIM · 2.5×",
      emotionLabel: "SPLENDID! BRASS RAILS HUMMING",
      ae: 160 + streakBonus,
      isPinpoint: false,
    };
  }
  if (span <= 250) {
    return {
      catchId: "sonic" as CatchId,
      catchName: "SONIC EMITTER",
      tierLabel: "STEADY RIFT · 1.5×",
      emotionLabel: "TIDY! TIMELINE STABILISED",
      ae: 90 + Math.round(streakBonus * 0.5),
      isPinpoint: false,
    };
  }
  return {
    catchId: "cog" as CatchId,
    catchName: "CLOCKWORK COG",
    tierLabel: "SAFE SPAN · 1×",
    emotionLabel: "LOCKED! GEARS TURNING",
    ae: 50,
    isPinpoint: false,
  };
}

/* --------------------------------------------------------------------------- Swirling Time Vortex Backdrop */
export const TimeVortexBackdrop = memo(function TimeVortexBackdrop({ surge = false }: { surge?: boolean }) {
  return (
    <div className={`tt-vortex${surge ? " is-surge" : ""}`} aria-hidden="true">
      <div className="tt-vortex-tunnel">
        <div className="tt-ring r-1" />
        <div className="tt-ring r-2" />
        <div className="tt-ring r-3" />
        <div className="tt-ring r-4" />
        <div className="tt-ring r-5" />
      </div>
      <div className="tt-vortex-dust" />
      <div className="tt-drifter d-1">✦</div>
      <div className="tt-drifter d-2">⚙</div>
      <div className="tt-drifter d-3">◈</div>
    </div>
  );
});

/* --------------------------------------------------------------------------- Pixel Art Illustrations */
const PixelArt = memo(function PixelArt({ id, kind, motif }: { id: string; kind: Kind; motif?: Motif }) {
  const rects = useMemo(() => cardArt(id, kind, motif), [id, kind, motif]);
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true" focusable="false" shapeRendering="crispEdges" preserveAspectRatio="xMidYMid slice">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Pixel-Art British Time-Travel Catches (Modal Icons) */
const CatchPixelArt = memo(function CatchPixelArt({ catchId }: { catchId: CatchId }) {
  switch (catchId) {
    case "watch":
      // Broken Pocket Watch (Paradox / Miss)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#24090d" />
          <rect x="10" y="2" width="4" height="2" fill="#d9a441" />
          <rect x="11" y="4" width="2" height="2" fill="#7a5212" />
          <rect x="7" y="6" width="10" height="12" fill="#d9a441" />
          <rect x="6" y="8" width="12" height="8" fill="#d9a441" />
          <rect x="8" y="8" width="8" height="8" fill="#f8eed8" />
          {/* Cracked glass & broken hands */}
          <rect x="11" y="9" width="2" height="3" fill="#ef4444" />
          <rect x="13" y="12" width="2" height="2" fill="#ef4444" />
          <rect x="9" y="14" width="2" height="2" fill="#991b1b" />
          <rect x="3" y="5" width="2" height="2" fill="#ef4444" />
          <rect x="19" y="17" width="2" height="2" fill="#ef4444" />
        </svg>
      );
    case "cog":
      // Brass Clockwork Cog (1x)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#0f172a" />
          <rect x="10" y="3" width="4" height="18" fill="#b45309" />
          <rect x="3" y="10" width="18" height="4" fill="#b45309" />
          <rect x="6" y="6" width="12" height="12" fill="#d9a441" />
          <rect x="8" y="8" width="8" height="8" fill="#ffe2a0" />
          <rect x="10" y="10" width="4" height="4" fill="#0f172a" />
        </svg>
      );
    case "sonic":
      // Sonic Emitter (1.5x)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#081a24" />
          {/* Glowing Emitter Tip */}
          <rect x="16" y="4" width="4" height="4" fill="#5ec4b6" />
          <rect x="17" y="5" width="2" height="2" fill="#ecfeff" />
          {/* Emitter Claws */}
          <rect x="14" y="6" width="2" height="2" fill="#ffe2a0" />
          <rect x="16" y="8" width="2" height="2" fill="#ffe2a0" />
          {/* Metallic Shaft */}
          <rect x="11" y="9" width="4" height="4" fill="#cbd5e1" />
          <rect x="8" y="12" width="4" height="4" fill="#94a3b8" />
          {/* Brass Handle */}
          <rect x="5" y="15" width="4" height="4" fill="#d9a441" />
          <rect x="4" y="18" width="2" height="2" fill="#7a5212" />
        </svg>
      );
    case "sleigh":
      // Wellsian Victorian Time Sleigh (2.5x)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#171024" />
          {/* Spinning Brass Dish */}
          <rect x="16" y="5" width="2" height="12" fill="#ffe2a0" />
          <rect x="15" y="8" width="4" height="6" fill="#5ec4b6" />
          {/* Velvet Chair & Brass Frame */}
          <rect x="6" y="7" width="3" height="8" fill="#9f1239" />
          <rect x="6" y="13" width="8" height="3" fill="#be123c" />
          <rect x="4" y="16" width="15" height="2" fill="#d9a441" />
          <rect x="3" y="15" width="2" height="2" fill="#ffe2a0" />
          <rect x="18" y="15" width="2" height="2" fill="#ffe2a0" />
        </svg>
      );
    case "seal":
      // Gallifreyan Seal (3.5x)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#1b1109" />
          <rect x="7" y="3" width="10" height="2" fill="#d9a441" />
          <rect x="7" y="19" width="10" height="2" fill="#d9a441" />
          <rect x="3" y="7" width="2" height="10" fill="#d9a441" />
          <rect x="19" y="7" width="2" height="10" fill="#d9a441" />
          <rect x="6" y="6" width="12" height="12" fill="#7a1f2b" />
          <rect x="8" y="8" width="8" height="8" fill="#ffe2a0" />
          <rect x="10" y="10" width="4" height="4" fill="#d9a441" />
        </svg>
      );
    case "bluebox":
      // The Blue Box / TARDIS (5x Pinpoint)
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#071129" />
          <rect x="11" y="1" width="2" height="2" fill="#fef08a" />
          <rect x="7" y="3" width="10" height="2" fill="#1d4ed8" />
          <rect x="6" y="5" width="12" height="2" fill="#0f172a" />
          <rect x="7" y="5" width="10" height="1" fill="#f8fafc" />
          <rect x="6" y="7" width="12" height="14" fill="#1e40af" />
          <rect x="8" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="13" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="8" y="12" width="3" height="3" fill="#f8fafc" />
          <rect x="13" y="12" width="3" height="3" fill="#1d4ed8" />
          <rect x="8" y="16" width="3" height="3" fill="#1d4ed8" />
          <rect x="13" y="16" width="3" height="3" fill="#1d4ed8" />
          <rect x="5" y="21" width="14" height="2" fill="#172554" />
          <rect x="2" y="6" width="2" height="2" fill="#5ec4b6" />
          <rect x="20" y="13" width="2" height="2" fill="#ffe2a0" />
        </svg>
      );
  }
});

/* Mode Cover Pixel Art */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  if (mode === "daily") {
    return (
      <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
        <rect width="48" height="30" fill="#0b132b" />
        <rect x="4" y="4" width="40" height="22" fill="#172554" />
        <rect x="8" y="7" width="32" height="16" fill="#1e3a8a" />
        <rect x="23" y="6" width="2" height="2" fill="#fef08a" />
        <rect x="20" y="8" width="8" height="14" fill="#2563eb" />
        <rect x="21" y="10" width="2" height="2" fill="#f8fafc" />
        <rect x="25" y="10" width="2" height="2" fill="#f8fafc" />
        <rect x="12" y="14" width="4" height="1" fill="#5ec4b6" />
        <rect x="32" y="15" width="4" height="1" fill="#ffe2a0" />
      </svg>
    );
  }
  if (mode === "precision") {
    return (
      <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
        <rect width="48" height="30" fill="#160d26" />
        <rect x="6" y="6" width="9" height="18" fill="#f8eed8" />
        <rect x="6" y="6" width="9" height="3" fill="#7a1f2b" />
        <rect x="33" y="6" width="9" height="18" fill="#f8eed8" />
        <rect x="33" y="6" width="9" height="3" fill="#1f4a7a" />
        <rect x="19" y="5" width="10" height="20" fill="#5ec4b633" />
        <rect x="23" y="8" width="2" height="14" fill="#ffe2a0" />
        <rect x="20" y="14" width="8" height="2" fill="#ffe2a0" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
      <rect width="48" height="30" fill="#091526" />
      <rect x="10" y="14" width="28" height="2" fill="#5ec4b6" />
      <rect x="16" y="9" width="16" height="12" fill="#d9a44144" />
      <rect x="21" y="11" width="6" height="8" fill="#ffe2a0" />
    </svg>
  );
});

/* --------------------------------------------------------------------------- Wren Pixel Portrait */
const FACE_BASE = [
  "......hhhhhhhh......",
  "....hhhhhhhhhhhh....",
  "...hkggggkkggggkh...",
  "...hkgGGgkkgGGgkh...",
  "...hhggggssgggghh...",
  "...hssssssssssssh...",
  "...hsseesssseessh...",
  "...hsseesssseessh...",
  "...hSssssssssssSh...",
  "....SsssmmmmsssS....",
  "....SSssssssssSS....",
  ".....SSSssssSSS.....",
  "....cccccSScccccc...",
  "...cccCCccccCCccc...",
  "..jjccccjjjjCCCcjj..",
  ".jjjjjjjjbjjjcccjjj.",
  ".jjjjjjjjjjjjcccjjj.",
  ".JjjjjjjjbjjjjCCjjJ.",
  ".JJjjjjjjjjjjjCCjJJ.",
  ".JJJjjjjjjjjjjjjJJJ.",
];
const FACE_MOOD: Record<Mood, Record<number, string>> = {
  calm: {},
  happy: { 7: "...hsSSsssssSSssh...", 9: "....SssmssssmssS....", 10: "....SSssmmmmssSS...." },
  worried: { 5: "...hsHHssssHHssh....", 9: "....SssssssssssS....", 10: "....SSsmmmmmmsSS...." },
};
const FACE_COLORS: Record<string, string> = {
  h: "#7a4426", H: "#3a2418", k: "#3a2418", g: "#d9a441", G: "#9be8ff",
  s: "#f2c9a0", S: "#d9a27c", e: "#1d160c", m: "#9b4a42", c: "#5ec4b6",
  C: "#3a8f84", j: "#2b3b6b", J: "#1a2444", b: "#ffe2a0",
};

const WrenPixelAvatar = memo(function WrenPixelAvatar({ mood }: { mood: Mood }) {
  const rows = FACE_BASE.map((r, i) => FACE_MOOD[mood][i] ?? r);
  const rects: { x: number; y: number; w: number; c: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (row[x + w] === ch) w++;
      if (FACE_COLORS[ch]) rects.push({ x, y, w, c: FACE_COLORS[ch] });
      x += w;
    }
  });
  return (
    <svg viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Narrow "Railway Ticket" Mystery Card */
function MysteryTicketCard({ card }: { card: Card }) {
  return (
    <article className={`tt-ticket k-${card.kind}`}>
      <header className="tt-ticket-head">
        <span className="tt-ticket-kind">{KINDS[card.kind].label}</span>
        <span className="tt-ticket-year">????</span>
      </header>

      <div className="tt-ticket-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-ticket-body">
        <h3 className="tt-ticket-title">{card.title}</h3>
        <p className="tt-ticket-creator">{card.creator}</p>
      </div>
    </article>
  );
}

/* --------------------------------------------------------------------------- Compact British Archive Plaque (Timeline Item) */
function ArchivePlaque({
  card,
  highlight,
  expanded,
  onToggle,
}: {
  card: Card;
  highlight: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={`tt-plaque-wrap k-${card.kind}${highlight ? " is-highlight" : ""}`}>
      <button type="button" className="tt-plaque" onClick={onToggle} aria-expanded={expanded}>
        <div className="tt-plaque-thumb">
          <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
        </div>
        <span className="tt-plaque-year">{card.year}</span>
        <span className="tt-plaque-title">{card.title}</span>
        <span className="tt-plaque-badge">{KINDS[card.kind].label}</span>
      </button>

      {expanded && (
        <div className="tt-plaque-drawer">
          <span>{card.creator}</span>
          <a href={sourceUrl(card)} target="_blank" rel="noreferrer">
            Wikidata ↗
          </a>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");

  // Custom deck filters
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [expandedPlaqueId, setExpandedPlaqueId] = useState<string | null>(null);

  // Range selection
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Artron Energy (AE) & Shields
  const [artron, setArtron] = useState(0);
  const [shields, setShields] = useState(3);
  const [streak, setStreak] = useState(0);
  const [pinpointStreak, setPinpointStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [vortexSurge, setVortexSurge] = useState(false);

  // Every-Round Scoring Modal
  const [roundModal, setRoundModal] = useState<RoundResult | null>(null);
  const modalBtnRef = useRef<HTMLButtonElement>(null);

  // Wren guide state & popup dialog
  const [wrenText, setWrenText] = useState(
    "The Time Vortex is open. Lock each artefact onto the timeline — tighter windows capture rarer British time-travel relics."
  );
  const [wrenMood, setWrenMood] = useState<Mood>("calm");
  const [wrenUnread, setWrenUnread] = useState(false);
  const wrenDialogRef = useRef<HTMLDialogElement>(null);

  // Saved personal bests
  const [bestArtron, setBestArtron] = useState<Partial<Record<Mode, number>>>({});
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.bestArtron) setBestArtron(raw.bestArtron);
      if (raw.lastDaily === todayKey()) setDailyDone(true);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (roundModal) {
      modalBtnRef.current?.focus();
    }
  }, [roundModal]);

  const openWrenPopup = () => {
    setWrenUnread(false);
    wrenDialogRef.current?.showModal();
  };

  /* --------------------------------------------------------------------------- Start Expedition */
  const startGame = (selectedMode: Mode) => {
    const pool =
      selectedMode === "daily"
        ? cards.filter((c) => c.fame >= CLASSIC_FAME)
        : cards.filter((c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME));

    if (pool.length < 4) return;

    const rnd = selectedMode === "daily" ? seededRng(`uk-vortex-${todayKey()}`) : Math.random;
    const shuffled = shuffleWith(pool, rnd);

    setMode(selectedMode);
    setArtron(0);
    setShields(3);
    setStreak(0);
    setPinpointStreak(0);
    setHits(0);
    setLastPlacedId(null);
    setLastLinkCard(null);
    setExpandedPlaqueId(null);
    setRoundModal(null);
    setWrenMood("calm");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setWrenText("Paradox Lock: Slot the artefact relative to these two anchors. Each lock resets to a fresh trio!");
    } else {
      const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);
      setAnchors(seedTwo);
      setCurrentCard(deckCards[0] ?? null);
      setQueue(deckCards.slice(1));
      setRangeStart(0);
      setRangeEnd(2);
      setWrenText(
        selectedMode === "daily"
          ? `Daily Vortex (${todayKey()}): 10 shared works today. Narrow your window to summon The Blue Box!`
          : "Endless Drift: Keep the timeline intact until your 3 Temporal Shields fail."
      );
    }

    setWrenUnread(true);
    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Timeline Bounds */
  const slotCount = anchors.length + 1;

  const getBounds = (s: number, e: number) => {
    const topYear = s === 0 ? 2026 : anchors[s - 1].year;
    const bottomYear = e === anchors.length ? 1100 : anchors[e].year;
    return { topYear, bottomYear };
  };

  const selectSlot = (idx: number) => {
    setRangeStart(idx);
    setRangeEnd(idx);
  };

  const widenWindow = () => {
    setRangeStart((s) => Math.max(0, s - 1));
    setRangeEnd((e) => Math.min(slotCount - 1, e + 1));
  };

  const narrowWindow = () => {
    if (rangeEnd - rangeStart >= 2) {
      setRangeStart((s) => s + 1);
      setRangeEnd((e) => e - 1);
    } else if (rangeEnd > rangeStart) {
      setRangeEnd((e) => e - 1);
    }
  };

  /* --------------------------------------------------------------------------- Commit Placement (Opens Every-Round Modal) */
  const commitDrop = () => {
    if (!currentCard || roundModal) return;
    const { topYear, bottomYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year <= topYear && currentCard.year >= bottomYear;

    let nextArtron = artron;
    let nextShields = shields;
    let nextStreak = streak;
    let nextPinpointStreak = pinpointStreak;
    let pendingGameOver = false;

    if (isHit) {
      const outcome = evaluateWindow(bottomYear, topYear, streak);
      nextStreak = streak + 1;
      nextPinpointStreak = outcome.isPinpoint ? pinpointStreak + 1 : 0;

      // Chronovore bonus on 3x consecutive Pinpoint locks
      const chronovoreBonus = nextPinpointStreak > 0 && nextPinpointStreak % 3 === 0 ? 500 : 0;
      const totalEarned = outcome.ae + chronovoreBonus;

      nextArtron = artron + totalEarned;
      setArtron(nextArtron);
      setStreak(nextStreak);
      setPinpointStreak(nextPinpointStreak);
      setHits((h) => h + 1);
      setWrenMood("happy");
      setVortexSurge(true);
      setTimeout(() => setVortexSurge(false), 700);

      setWrenText(
        `Locked! "${currentCard.title}" (${currentCard.year}) fits inside ${bottomYear}–${topYear}. ${outcome.catchName} → +${totalEarned} AE!`
      );

      if (mode !== "precision" && queue.length === 0) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: true,
        catchId: outcome.catchId,
        catchName: outcome.catchName,
        tierLabel: outcome.tierLabel,
        emotionLabel: outcome.emotionLabel,
        pointsEarned: outcome.ae,
        chronovoreBonus,
        card: currentCard,
        windowText: `${bottomYear} – ${topYear}`,
        pendingGameOver,
      });
    } else {
      nextStreak = 0;
      nextPinpointStreak = 0;
      nextShields = shields - 1;
      setStreak(0);
      setPinpointStreak(0);
      setShields(nextShields);
      setWrenMood("worried");

      setWrenText(
        `Temporal Paradox! "${currentCard.title}" is from ${currentCard.year}, outside ${bottomYear}–${topYear}. −1 Shield.`
      );

      if (nextShields <= 0 || (mode !== "precision" && queue.length === 0)) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: false,
        catchId: "watch",
        catchName: "BROKEN POCKET WATCH",
        tierLabel: "TEMPORAL PARADOX · −1 SHIELD",
        emotionLabel: "CATASTROPHE! TIMELINE FRACTURED",
        pointsEarned: 0,
        chronovoreBonus: 0,
        card: currentCard,
        windowText: `${bottomYear} – ${topYear}`,
        pendingGameOver,
      });
    }

    setWrenUnread(true);
    setLastLinkCard(currentCard);
  };

  /* --------------------------------------------------------------------------- Dismiss Every-Round Modal & Advance */
  const advanceAfterModal = () => {
    if (!roundModal) return;
    const finishedCard = roundModal.card;
    const shouldEnd = roundModal.pendingGameOver;
    setRoundModal(null);

    if (shouldEnd) {
      finishRun(artron);
      return;
    }

    if (mode === "precision") {
      let pool = queue;
      if (pool.length < 3) {
        const customPool = cards.filter(
          (c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME)
        );
        pool = shuffleWith(customPool, Math.random);
      }
      const nextPair = [pool[0], pool[1]].sort((a, b) => b.year - a.year);
      setAnchors(nextPair);
      setCurrentCard(pool[2]);
      setQueue(pool.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setLastPlacedId(null);
      return;
    }

    const nextAnchors = [...anchors, finishedCard].sort((a, b) => b.year - a.year);
    const [nextCard, ...restQueue] = queue;

    setAnchors(nextAnchors);
    setLastPlacedId(finishedCard.id);

    if (!nextCard) {
      finishRun(artron);
      return;
    }

    setCurrentCard(nextCard);
    setQueue(restQueue);

    const newSlots = nextAnchors.length + 1;
    const insertedAt = nextAnchors.findIndex((c) => c.id === finishedCard.id);
    setRangeStart(Math.max(0, insertedAt - 1));
    setRangeEnd(Math.min(newSlots - 1, insertedAt + 1));
  };

  const finishRun = (finalAe: number) => {
    const prev = bestArtron[mode] ?? 0;
    const updated = { ...bestArtron, [mode]: Math.max(prev, finalAe) };
    setBestArtron(updated);
    if (mode === "daily") setDailyDone(true);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestArtron: updated,
          lastDaily: mode === "daily" ? todayKey() : undefined,
        })
      );
    } catch {
      /* ignore */
    }

    setScreen("over");
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (roundModal) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advanceAfterModal();
      }
      return;
    }
    if (screen !== "play") return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setRangeStart((s) => Math.max(0, s - 1));
      setRangeEnd((end) => Math.max(0, end - 1));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setRangeStart((s) => Math.min(slotCount - 1, s + 1));
      setRangeEnd((end) => Math.min(slotCount - 1, end + 1));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      narrowWindow();
    } else if (e.key === "-") {
      e.preventDefault();
      widenWindow();
    }
  };

  const { topYear, bottomYear } = screen === "play" ? getBounds(rangeStart, rangeEnd) : { topYear: 2026, bottomYear: 1100 };
  const preview = evaluateWindow(bottomYear, topYear, streak);

  return (
    <div
      className={`tt-shell ${pixelTitle.variable} ${pixelUi.variable} ${reading.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Doctor Who Style Swirling Time Vortex Backdrop */}
      <TimeVortexBackdrop surge={vortexSurge} />

      {/* Floating Absolute Wren Button */}
      <button
        type="button"
        className={`tt-wren-fab is-${wrenMood}${wrenUnread ? " is-unread" : ""}`}
        onClick={openWrenPopup}
        aria-label="Open Wren's Archivist Log and Tips"
        title="Ask Wren"
      >
        <WrenPixelAvatar mood={wrenMood} />
        <span className="tt-wren-tag">WREN</span>
      </button>

      {/* EVERY-ROUND SCORING MODAL (Darkened Backdrop + British Time-Travel Catch + Big Score) */}
      {roundModal && (
        <div
          className="tt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-rm-title"
          onClick={advanceAfterModal}
        >
          <div
            className={`tt-round-modal ${roundModal.isHit ? "is-hit" : "is-miss"} c-${roundModal.catchId}`}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="tt-rm-emotion">{roundModal.emotionLabel}</span>

            <div className="tt-rm-art">
              <CatchPixelArt catchId={roundModal.catchId} />
            </div>

            <div className="tt-rm-catch">{roundModal.catchName}</div>
            <span className="tt-rm-tier">{roundModal.tierLabel}</span>

            <div id="tt-rm-title" className="tt-rm-big-score">
              {roundModal.isHit ? `+${roundModal.pointsEarned} AE` : "0 AE"}
            </div>

            {roundModal.chronovoreBonus > 0 && (
              <div className="tt-rm-chronovore">
                ★ 3× PINPOINT STREAK · THE CHRONOVORE +{roundModal.chronovoreBonus} AE!
              </div>
            )}

            <p className="tt-rm-detail">
              <strong>{roundModal.card.title}</strong> ({roundModal.card.year})
              <br />
              <span>
                {roundModal.isHit
                  ? `Locked inside ${roundModal.windowText}`
                  : `Missed window ${roundModal.windowText} · −1 Shield`}
              </span>
            </p>

            <button
              ref={modalBtnRef}
              type="button"
              className={`tt-px-btn ${roundModal.isHit ? "is-teal-btn" : ""}`}
              onClick={advanceAfterModal}
            >
              {roundModal.pendingGameOver ? "SEE FINAL TALLY ▶" : "NEXT ARTEFACT ▶"}
            </button>
          </div>
        </div>
      )}

      {/* Wren Popup Modal */}
      <dialog ref={wrenDialogRef} className="tt-dialog" aria-labelledby="tt-wren-modal-title">
        <div className="tt-dialog-head">
          <div className="tt-dialog-avatar">
            <WrenPixelAvatar mood={wrenMood} />
          </div>
          <div>
            <h2 id="tt-wren-modal-title" className="tt-dialog-title">
              ARCHIVIST WREN
            </h2>
            <p className="tt-dialog-role">Vortex Telemetry Log</p>
          </div>
        </div>

        <p className="tt-dialog-msg">{wrenText}</p>

        {lastLinkCard && (
          <p className="tt-dialog-link">
            <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
              Inspect {lastLinkCard.title} on Wikidata ↗
            </a>
          </p>
        )}

        <div className="tt-dialog-help">
          <strong>BRITISH TIME-TRAVEL CATCHES:</strong>
          <ul>
            <li>≤ 25 yrs: <strong>The Blue Box</strong> (5× Artron Energy)</li>
            <li>26–60 yrs: <strong>Gallifreyan Seal</strong> (3.5×) · 61–120 yrs: <strong>Wellsian Sleigh</strong> (2.5×)</li>
            <li>Tap any Archive Plaque on the timeline to inspect its creator.</li>
          </ul>
        </div>

        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-px-btn">CLOSE LOG</button>
        </form>
      </dialog>

      {/* Top HUD Bar */}
      {screen !== "menu" && (
        <header className="tt-bar">
          <div className="tt-bar-title">✦ TIME TRAVELLER</div>

          {screen === "play" && (
            <dl className="tt-hud">
              <div className="tt-stat">
                <dt>ARTRON</dt>
                <dd className="is-teal">{artron} AE</dd>
              </div>
              <div className="tt-stat">
                <dt>CHAIN</dt>
                <dd>{streak}×</dd>
              </div>
              <div className="tt-stat">
                <dt>SHIELDS</dt>
                <dd className="tt-o2" aria-label={`${shields} of 3 shields`}>
                  {"◆".repeat(shields) + "◇".repeat(3 - shields)}
                </dd>
              </div>
              {mode === "daily" && (
                <div className="tt-stat">
                  <dt>LEFT</dt>
                  <dd>{queue.length + 1}</dd>
                </div>
              )}
            </dl>
          )}

          <button type="button" className="tt-px-btn is-ghost is-sm" onClick={() => setScreen("menu")}>
            MODES
          </button>
        </header>
      )}

      {/* 1. START SCREEN */}
      {screen === "menu" && (
        <main className="tt-menu">
          <header className="tt-hero">
            <h1 className="tt-main-title">✦ TIME TRAVELLER</h1>
            <p className="tt-archive-sub">British Cultural Archive · 1136–2023</p>
            <p className="tt-hero-tagline">Plunge Through Nine Centuries of British Culture</p>
          </header>

          <div className="tt-modes">
            <article className="tt-mode-card is-featured">
              <div className="tt-mode-art">
                <ModeArt mode="daily" />
              </div>
              <span className="tt-mode-tag">GLOBAL SEED · {todayKey()}</span>
              <h2>DAILY VORTEX</h2>
              <p>Ten shared works worldwide today. Lock tight time windows to summon The Blue Box.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("daily")}>
                  {dailyDone ? "REPLAY DAILY ▶" : "ENTER VORTEX ▶"}
                </button>
                <span className="tt-best">BEST: {bestArtron.daily ?? 0} AE</span>
              </div>
            </article>

            <article className="tt-mode-card">
              <div className="tt-mode-art">
                <ModeArt mode="precision" />
              </div>
              <span className="tt-mode-tag">1-BETWEEN-2 · INSTANT RESET</span>
              <h2>PARADOX LOCK</h2>
              <p>Two archive plaques, one mystery ticket. Slot it before, between, or after — then reset.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("precision")}>
                  PLAY LOCK ▶
                </button>
                <span className="tt-best">BEST: {bestArtron.precision ?? 0} AE</span>
              </div>
            </article>

            <article className="tt-mode-card">
              <div className="tt-mode-art">
                <ModeArt mode="endless" />
              </div>
              <span className="tt-mode-tag">SURVIVAL RUN</span>
              <h2>ENDLESS DRIFT</h2>
              <p>Build an ever-growing spine of Archive Plaques across 900 years until your 3 Shields fail.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("endless")}>
                  LAUNCH ▶
                </button>
                <span className="tt-best">BEST: {bestArtron.endless ?? 0} AE</span>
              </div>
            </article>
          </div>

          <section className="tt-custom-deck" aria-label="Custom expedition deck settings">
            <div className="tt-custom-head">
              <span>CUSTOM DECK (PARADOX LOCK &amp; ENDLESS DRIFT)</span>
              <label className="tt-toggle">
                <input type="checkbox" checked={classicsOnly} onChange={(e) => setClassicsOnly(e.target.checked)} />
                <span>Classics only (untick for deep cuts)</span>
              </label>
            </div>

            <div className="tt-pills" role="radiogroup" aria-label="Card category">
              {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={deckKind === k}
                  className={`tt-px-pill${deckKind === k ? " is-active" : ""}`}
                  onClick={() => setDeckKind(k)}
                >
                  {k === "mixed" ? `All Works (${cards.length})` : KINDS[k].plural}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* 2. PLAY SCREEN – NARROW TICKET CARD + COMPACT ARCHIVE PLAQUES ON TIMELINE */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* Left / Top: Narrow Railway-Ticket Mystery Card + Button Controls */}
          <section className="tt-active-zone" aria-label="Active mystery ticket">
            <MysteryTicketCard card={currentCard} />

            <div className="tt-controls">
              <div className="tt-window-box">
                <span>CHRONOMETER LOCK</span>
                <strong>
                  {bottomYear} – {topYear}
                </strong>
                <em className="is-teal">
                  {preview.catchName} (+{preview.ae} AE)
                </em>
              </div>

              {mode !== "precision" && (
                <div className="tt-range-btns">
                  <button
                    type="button"
                    className="tt-px-btn is-ghost is-sm"
                    onClick={narrowWindow}
                    disabled={rangeStart === rangeEnd}
                  >
                    NARROW +
                  </button>
                  <button
                    type="button"
                    className="tt-px-btn is-ghost is-sm"
                    onClick={widenWindow}
                    disabled={rangeStart === 0 && rangeEnd === slotCount - 1}
                  >
                    WIDEN −
                  </button>
                </div>
              )}

              <button type="button" className="tt-px-btn is-teal-btn" onClick={commitDrop}>
                LOCK IN TIMELINE ▼
              </button>
            </div>
          </section>

          {/* Right / Bottom: Century Ruler + Compact British Archive Plaques */}
          <section className="tt-shaft" aria-label="Chronological archive plaques, newest at top">
            <div className="tt-shaft-head">
              <span>▲ PRESENT (2026)</span>
              <span>TAP GAP TO AIM · TAP PLAQUE FOR INFO</span>
            </div>

            <div className="tt-ruler-track">
              {Array.from({ length: slotCount }).map((_, idx) => {
                const isSelected = idx >= rangeStart && idx <= rangeEnd;
                const anchorBelow = anchors[idx];
                const { topYear: sTop, bottomYear: sBot } = getBounds(idx, idx);

                return (
                  <div key={idx} className="tt-ruler-row">
                    <div className={`tt-axis-col${isSelected ? " is-aimed" : ""}`} aria-hidden="true">
                      <span className="tt-axis-tick" />
                      <span className="tt-axis-year">{anchorBelow ? anchorBelow.year : "1100"}</span>
                    </div>

                    <div className="tt-ruler-content">
                      <button
                        type="button"
                        className={`tt-slot-btn${isSelected ? " is-selected" : ""}`}
                        onClick={() => selectSlot(idx)}
                        aria-pressed={isSelected}
                      >
                        {isSelected ? `▶ AIMED: ${sBot} – ${sTop} ◀` : `+ SLOT (${sBot} – ${sTop})`}
                      </button>

                      {anchorBelow && (
                        <ArchivePlaque
                          card={anchorBelow}
                          highlight={lastPlacedId === anchorBelow.id}
                          expanded={expandedPlaqueId === anchorBelow.id}
                          onToggle={() =>
                            setExpandedPlaqueId((prev) => (prev === anchorBelow.id ? null : anchorBelow.id))
                          }
                        />
                      )}
                    </div>
                  </div>
                );
              })}
              <div className="tt-shaft-foot">▼ ORIGIN (1100 AD)</div>
            </div>
          </section>
        </main>
      )}

      {/* 3. RESULTS SCREEN */}
      {screen === "over" && (
        <section className="tt-over">
          <h2>VORTEX COLLAPSED</h2>
          <p className="tt-over-sub">{wrenText}</p>
          <div className="tt-over-grid">
            <div>
              <span>ARTRON HARVESTED</span>
              <strong>{artron} AE</strong>
            </div>
            <div>
              <span>PLAQUES LOCKED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>BEST ({MODE_LABELS[mode]})</span>
              <strong>{bestArtron[mode] ?? artron} AE</strong>
            </div>
          </div>
          <div className="tt-actions">
            <button type="button" className="tt-px-btn" onClick={() => startGame(mode)}>
              NEW VORTEX ▶
            </button>
            <button type="button" className="tt-px-btn is-ghost" onClick={() => setScreen("menu")}>
              ALL MODES
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Time Vortex, Narrow Ticket & Archive Plaque Styles */
const STYLES = `
.tt-shell {
  --brass: #d9a441;
  --brass-d: #7a5212;
  --brass-l: #ffe2a0;
  --teal: #5ec4b6;
  --teal-d: #236b61;
  --paper: #f8eed8;
  --ink: #17130d;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3eee2;
  background: #060919;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 680px;
  position: relative;
  overflow: hidden;
  box-shadow:
    0 0 0 3px #1c100a,
    0 0 0 6px var(--brass-d),
    0 0 0 9px #0b0f22,
    0 24px 60px rgba(0, 0, 0, 0.85);
}
.tt-shell * { box-sizing: border-box; }
.is-teal { color: var(--teal) !important; }

/* ---------------- Doctor Who Style Swirling Time Vortex Backdrop ---------------- */
.tt-vortex {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  background: radial-gradient(circle at 50% 48%, #1e1b4b 0%, #0f172a 55%, #040610 100%);
  transition: filter 0.4s ease;
}
.tt-vortex.is-surge { filter: brightness(1.35) saturate(1.3); }

.tt-vortex-tunnel {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 820px;
  height: 820px;
  transform: translate(-50%, -50%);
}
.tt-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  border-radius: 50%;
  border: 3px dashed rgba(94, 196, 182, 0.22);
  box-shadow: inset 0 0 30px rgba(59, 130, 246, 0.14);
}
.r-1 { width: 140px; height: 140px; margin: -70px 0 0 -70px; border-color: rgba(255, 226, 160, 0.35); animation: tt-vortex-cw 14s linear infinite; }
.r-2 { width: 280px; height: 280px; margin: -140px 0 0 -140px; border-color: rgba(94, 196, 182, 0.28); animation: tt-vortex-ccw 22s linear infinite; }
.r-3 { width: 440px; height: 440px; margin: -220px 0 0 -220px; border-color: rgba(99, 102, 241, 0.25); animation: tt-vortex-cw 34s linear infinite; }
.r-4 { width: 610px; height: 610px; margin: -305px 0 0 -305px; border-color: rgba(217, 164, 65, 0.2); animation: tt-vortex-ccw 48s linear infinite; }
.r-5 { width: 790px; height: 790px; margin: -395px 0 0 -395px; border-color: rgba(56, 189, 248, 0.16); animation: tt-vortex-cw 64s linear infinite; }

.tt-vortex-dust {
  position: absolute;
  inset: -40%;
  background-image:
    radial-gradient(2px 2px at 22px 34px, #ffe2a0 99%, transparent),
    radial-gradient(3px 3px at 96px 74px, #5ec4b6 99%, transparent),
    radial-gradient(2px 2px at 148px 120px, #93c5fd 99%, transparent);
  background-size: 170px 170px;
  opacity: 0.55;
  animation: tt-drift 75s linear infinite;
}

.tt-drifter {
  position: absolute;
  font: 700 16px/1 var(--tt-ui), monospace;
  color: var(--brass-l);
  opacity: 0.45;
  animation: tt-float-across 18s linear infinite;
}
.d-1 { top: 24%; left: -10%; animation-duration: 16s; color: #5ec4b6; }
.d-2 { top: 62%; left: -10%; animation-duration: 23s; animation-delay: 5s; color: #ffe2a0; }
.d-3 { top: 82%; left: -10%; animation-duration: 19s; animation-delay: 11s; color: #93c5fd; }

@media (prefers-reduced-motion: reduce) {
  .tt-ring, .tt-vortex-dust, .tt-drifter { animation: none !important; }
}
@keyframes tt-vortex-cw { to { transform: rotate(360deg); } }
@keyframes tt-vortex-ccw { to { transform: rotate(-360deg); } }
@keyframes tt-drift { to { transform: translate(85px, 85px); } }
@keyframes tt-float-across {
  0% { transform: translateX(0) translateY(0); opacity: 0; }
  15% { opacity: 0.55; }
  85% { opacity: 0.55; }
  100% { transform: translateX(115vw) translateY(-24px); opacity: 0; }
}

/* ---------------- Every-Round Scoring Modal (Joy vs. Paradox) ---------------- */
.tt-modal-backdrop {
  position: absolute;
  inset: 0;
  z-index: 35;
  background: rgba(3, 5, 14, 0.84);
  display: grid;
  place-items: center;
  padding: 16px;
}
.tt-round-modal {
  width: min(360px, 92vw);
  padding: 18px 16px;
  text-align: center;
  background: #0d152b;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow:
    0 0 0 3px #050814,
    0 0 0 6px var(--teal),
    0 20px 50px rgba(0, 0, 0, 0.9);
}
.tt-round-modal.is-miss {
  background: #1f090d;
  box-shadow:
    0 0 0 3px #050814,
    0 0 0 6px #ef4444,
    0 20px 50px rgba(0, 0, 0, 0.9);
}
.tt-round-modal.c-bluebox {
  box-shadow:
    0 0 0 3px #050814,
    0 0 0 6px #3b82f6,
    0 0 36px rgba(59, 130, 246, 0.55);
}
.tt-rm-emotion {
  font: 700 10px/1.2 var(--tt-ui), monospace;
  letter-spacing: 0.08em;
  color: var(--teal);
}
.tt-round-modal.is-miss .tt-rm-emotion { color: #fca5a5; }

.tt-rm-art {
  width: 72px;
  height: 72px;
  border: 2px solid var(--brass);
  background: #050814;
  margin: 2px 0;
}
.tt-round-modal.is-miss .tt-rm-art { border-color: #ef4444; }
.tt-rm-art svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }

.tt-rm-catch {
  font: 400 13px/1.3 var(--tt-pixel), monospace;
  color: var(--brass-l);
}
.tt-round-modal.is-miss .tt-rm-catch { color: #fecaca; }

.tt-rm-tier {
  font: 700 10.5px/1 var(--tt-ui), monospace;
  color: #94a3b8;
}

.tt-rm-big-score {
  margin: 4px 0;
  font: 400 clamp(24px, 5vw, 32px)/1.1 var(--tt-pixel), monospace;
  color: var(--teal);
  text-shadow: 0 4px 0 #072924;
}
.tt-round-modal.is-miss .tt-rm-big-score {
  color: #ef4444;
  text-shadow: 0 4px 0 #450a0a;
}

.tt-rm-chronovore {
  padding: 5px 8px;
  background: rgba(217, 164, 65, 0.2);
  border: 1px solid var(--brass);
  font: 700 10px/1.2 var(--tt-ui), monospace;
  color: var(--brass-l);
}

.tt-rm-detail {
  margin: 2px 0 6px;
  font-size: 13.5px;
  line-height: 1.4;
  color: #e2e8f0;
}
.tt-rm-detail span { font-size: 12px; color: #94a3b8; }

/* ---------------- Floating Absolute Wren Button ---------------- */
.tt-wren-fab {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 5px;
  border: 0;
  cursor: pointer;
  background: #172554;
  overflow: hidden;
  box-shadow:
    inset 0 0 0 2px var(--brass),
    0 4px 0 #090d1f,
    0 8px 18px rgba(0, 0, 0, 0.75);
  transition: transform 80ms steps(2);
}
.tt-wren-fab:hover { transform: translateY(-2px); }
.tt-wren-fab:active { transform: translateY(2px); }
.tt-wren-fab svg { width: 38px; height: 38px; display: block; image-rendering: pixelated; }
.tt-wren-tag { font: 700 9px/1 var(--tt-ui), monospace; color: var(--brass-l); letter-spacing: 0.06em; }
.tt-wren-fab.is-unread::before {
  content: "!";
  position: absolute;
  top: 2px;
  left: 3px;
  padding: 1px 4px;
  font: 700 10px/1 var(--tt-ui), monospace;
  background: #ef4444;
  color: #fff;
}
.tt-wren-fab::after {
  content: "";
  position: absolute;
  top: -20%;
  left: -120%;
  width: 60%;
  height: 140%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
  transform: skewX(-25deg);
  animation: tt-gleam 5.5s infinite;
}
@keyframes tt-gleam {
  0%, 78% { left: -120%; }
  92%, 100% { left: 160%; }
}

/* ---------------- Wren Popup Dialog ---------------- */
.tt-dialog {
  width: min(460px, 92vw);
  padding: 18px;
  border: 0;
  background: var(--paper);
  color: var(--ink);
  box-shadow:
    0 0 0 3px var(--ink),
    0 0 0 6px var(--brass),
    0 20px 50px rgba(0, 0, 0, 0.85);
}
.tt-dialog::backdrop { background: rgba(4, 6, 16, 0.8); }
.tt-dialog-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.tt-dialog-avatar {
  width: 52px; height: 52px; padding: 4px; background: #172554;
  box-shadow: 0 0 0 2px var(--brass);
}
.tt-dialog-avatar svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-dialog-title { margin: 0; font: 400 14px/1.3 var(--tt-pixel), monospace; color: #5b3a07; }
.tt-dialog-role { margin: 2px 0 0; font: 700 11px var(--tt-ui), monospace; color: #1f7a6e; text-transform: uppercase; }
.tt-dialog-msg { margin: 0 0 12px; font-size: 15px; line-height: 1.45; }
.tt-dialog-link { margin: 0 0 12px; font-size: 14px; font-weight: 700; }
.tt-dialog-link a { color: #1d4ed8; }
.tt-dialog-help {
  padding: 10px; background: #efe0be; font-size: 13px; margin-bottom: 14px;
  box-shadow: inset 0 0 0 2px #c8a665;
}
.tt-dialog-help strong { font-family: var(--tt-ui), monospace; font-size: 11px; display: block; margin-bottom: 4px; }
.tt-dialog-help ul { margin: 0; padding-left: 18px; display: grid; gap: 3px; }
.tt-dialog-foot { display: flex; justify-content: flex-end; }

/* ---------------- Pixel-Art Buttons & Pills ---------------- */
.tt-px-btn {
  padding: 10px 14px;
  border: 0;
  cursor: pointer;
  font: 700 12px/1.1 var(--tt-ui), monospace;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink);
  background: var(--brass);
  box-shadow:
    inset 0 2px 0 var(--brass-l),
    inset 0 -3px 0 var(--brass-d),
    0 3px 0 #1c100a;
  transition: transform 60ms steps(1);
}
.tt-px-btn:hover:not(:disabled) { filter: brightness(1.08); }
.tt-px-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: inset 0 2px 0 var(--brass-l), 0 1px 0 #1c100a; }
.tt-px-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-px-btn.is-ghost {
  color: #f3eee2;
  background: #1e293b;
  box-shadow:
    inset 0 2px 0 #334155,
    inset 0 -3px 0 #0f172a,
    0 3px 0 #050814;
}
.tt-px-btn.is-teal-btn {
  width: 100%;
  padding: 11px 10px;
  background: var(--teal);
  box-shadow:
    inset 0 2px 0 #9ef0e4,
    inset 0 -3px 0 var(--teal-d),
    0 3px 0 #091e1b;
}
.tt-px-btn.is-sm { padding: 7px 8px; font-size: 10.5px; }

.tt-px-pill {
  padding: 6px 10px;
  border: 0;
  cursor: pointer;
  font: 700 11px/1.1 var(--tt-ui), monospace;
  text-transform: uppercase;
  color: #cbd5e1;
  background: #0f172a;
  box-shadow: inset 0 0 0 2px #334155;
}
.tt-px-pill.is-active {
  background: var(--brass);
  color: var(--ink);
  box-shadow: inset 0 0 0 2px var(--brass-l);
}

/* ---------------- Top Bar ---------------- */
.tt-bar, .tt-menu, .tt-play, .tt-over { position: relative; z-index: 2; }
.tt-bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px;
  padding: 8px 68px 8px 12px;
  background: rgba(10, 15, 34, 0.88);
  box-shadow: inset 0 0 0 2px var(--brass-d);
}
.tt-bar-title { font: 400 13px/1.2 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-hud { display: flex; gap: 14px; margin: 0; }
.tt-stat dt { font: 700 9.5px/1 var(--tt-ui), monospace; color: #94a3b8; }
.tt-stat dd { margin: 2px 0 0; font: 700 14px/1 var(--tt-ui), monospace; }
.tt-o2 { color: var(--teal); letter-spacing: 2px; }

/* ---------------- Start Screen ---------------- */
.tt-menu { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.tt-hero {
  text-align: center;
  padding: 14px 56px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.tt-main-title {
  margin: 0;
  font: 400 clamp(18px, 3.2vw, 28px)/1.3 var(--tt-pixel), monospace;
  color: var(--brass-l);
  text-shadow: 0 4px 0 #3b2404;
}
.tt-archive-sub {
  margin: 0;
  font: 700 clamp(11px, 1.8vw, 14px)/1.3 var(--tt-ui), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--teal);
}
.tt-hero-tagline {
  margin: 4px 0 0;
  font-size: 15px;
  color: #e2e8f0;
  max-width: 52ch;
}

.tt-modes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}
.tt-mode-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: rgba(13, 20, 44, 0.9);
  box-shadow: inset 0 0 0 2px #2a3766, 0 6px 0 rgba(0, 0, 0, 0.5);
}
.tt-mode-card.is-featured {
  box-shadow: inset 0 0 0 2px var(--brass), 0 6px 0 rgba(0, 0, 0, 0.55);
}
.tt-mode-art { border: 2px solid var(--brass-d); background: #050814; }
.tt-mode-art svg { display: block; width: 100%; aspect-ratio: 48/30; height: auto; image-rendering: pixelated; }
.tt-mode-tag { font: 700 10px/1 var(--tt-ui), monospace; color: var(--teal); letter-spacing: 0.06em; }
.tt-mode-card h2 { margin: 0; font: 400 14px/1.3 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-mode-card p { margin: 0; font-size: 13.5px; line-height: 1.4; color: #cbd5e1; flex: 1; }
.tt-mode-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.tt-best { font: 700 11px/1 var(--tt-ui), monospace; color: var(--brass-l); }

.tt-custom-deck {
  padding: 12px;
  background: rgba(10, 15, 34, 0.85);
  box-shadow: inset 0 0 0 2px #2a3766;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tt-custom-head {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
  font: 700 11px/1.2 var(--tt-ui), monospace; color: #94a3b8;
}
.tt-toggle { display: flex; align-items: center; gap: 8px; font-family: var(--tt-text), sans-serif; font-size: 13.5px; color: #f3eee2; cursor: pointer; }
.tt-toggle input { width: 16px; height: 16px; accent-color: var(--brass); }
.tt-pills { display: flex; flex-wrap: wrap; gap: 6px; }

/* ---------------- Narrow "Railway Ticket" Active Card ---------------- */
.tt-ticket {
  --k: #334155;
  width: 152px;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  color: var(--ink);
  box-shadow:
    inset 0 0 0 2px #e5d2a3,
    0 0 0 2px var(--brass),
    0 6px 0 rgba(0, 0, 0, 0.55);
}
.tt-ticket.k-book { --k: #7a1f2b; }
.tt-ticket.k-art { --k: #9c6814; }
.tt-ticket.k-music { --k: #1f4a7a; }
.tt-ticket.k-stage { --k: #5a1a4a; }
.tt-ticket.k-film { --k: #2a2e34; }

.tt-ticket-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 4px 6px; background: #efe0be; border-bottom: 2px solid rgba(122, 82, 18, 0.25);
}
.tt-ticket-kind {
  padding: 2px 4px; font: 700 9px/1 var(--tt-ui), monospace;
  text-transform: uppercase; color: #fff; background: var(--k);
}
.tt-ticket-year {
  font: 700 11px/1 var(--tt-ui), monospace; padding: 2px 4px;
  background: #1e293b; color: var(--brass-l);
}
.tt-ticket-art { background: #111827; border-bottom: 3px solid var(--k); }
.tt-ticket-art svg { display: block; width: 100%; aspect-ratio: 48/30; height: auto; image-rendering: pixelated; }

.tt-ticket-body { padding: 7px 7px 8px; display: flex; flex-direction: column; gap: 3px; flex: 1; }
.tt-ticket-title { margin: 0; font-weight: 700; font-size: 13px; line-height: 1.2; }
.tt-ticket-creator { margin: 0; font-size: 11px; line-height: 1.25; color: #574836; }

/* ---------------- Compact British Archive Plaques (Timeline Items) ---------------- */
.tt-plaque-wrap {
  --k: #334155;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  color: var(--ink);
  border-left: 5px solid var(--k);
  box-shadow:
    inset 0 0 0 1px #d6be8a,
    0 2px 0 rgba(0, 0, 0, 0.45);
}
.tt-plaque-wrap.k-book { --k: #7a1f2b; }
.tt-plaque-wrap.k-art { --k: #9c6814; }
.tt-plaque-wrap.k-music { --k: #1f4a7a; }
.tt-plaque-wrap.k-stage { --k: #5a1a4a; }
.tt-plaque-wrap.k-film { --k: #2a2e34; }
.tt-plaque-wrap.is-highlight {
  box-shadow:
    0 0 0 2px var(--teal),
    0 4px 14px rgba(94, 196, 182, 0.45);
}

.tt-plaque {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 5px 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
}
.tt-plaque:hover { background: rgba(217, 164, 65, 0.14); }

.tt-plaque-thumb {
  width: 42px;
  height: 26px;
  flex: none;
  border: 1px solid #7a5212;
  background: #111827;
}
.tt-plaque-thumb svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }

.tt-plaque-year {
  flex: none;
  padding: 2px 5px;
  background: #e3c47a;
  color: #3b2404;
  font: 700 11px/1 var(--tt-ui), monospace;
}
.tt-plaque-title {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  font-size: 13px;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tt-plaque-badge {
  flex: none;
  padding: 2px 5px;
  background: var(--k);
  color: #fff;
  font: 700 8.5px/1 var(--tt-ui), monospace;
  text-transform: uppercase;
}

.tt-plaque-drawer {
  padding: 5px 8px 6px;
  background: #efe0be;
  border-top: 1px dashed rgba(122, 82, 18, 0.4);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: #443728;
}
.tt-plaque-drawer a {
  font: 700 10px/1 var(--tt-ui), monospace;
  color: #1d4ed8;
  text-decoration: none;
}

/* ---------------- Play Layout & True Visual Timeline Ruler ---------------- */
.tt-play {
  display: grid;
  grid-template-columns: 176px 1fr;
  gap: 14px;
  flex: 1;
  min-height: 0;
}
.tt-active-zone { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.tt-controls {
  width: 100%;
  padding: 9px;
  background: rgba(13, 20, 44, 0.92);
  box-shadow: inset 0 0 0 2px var(--teal-d);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tt-window-box { display: flex; flex-direction: column; gap: 2px; }
.tt-window-box span { font: 700 9px/1 var(--tt-ui), monospace; color: #94a3b8; }
.tt-window-box strong { font: 700 15px/1.2 var(--tt-ui), monospace; color: var(--brass-l); }
.tt-window-box em { font: 700 10px/1.2 var(--tt-ui), monospace; font-style: normal; }
.tt-range-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }

.tt-shaft {
  background: rgba(6, 10, 24, 0.82);
  box-shadow: inset 0 0 0 2px #2a3766;
  overflow-y: auto;
  max-height: 550px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tt-shaft-head, .tt-shaft-foot {
  display: flex; justify-content: space-between;
  font: 700 9.5px/1 var(--tt-ui), monospace; color: #94a3b8;
}

/* Visual Timeline Ruler Spine */
.tt-ruler-track { display: flex; flex-direction: column; }
.tt-ruler-row {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 8px;
  align-items: stretch;
}
.tt-axis-col {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-end;
  padding-right: 8px;
  border-right: 3px solid var(--brass-d);
}
.tt-axis-col.is-aimed {
  border-right-color: var(--teal);
  background: linear-gradient(90deg, transparent, rgba(94, 196, 182, 0.16));
}
.tt-axis-tick {
  position: absolute;
  right: -3px;
  bottom: 11px;
  width: 9px;
  height: 3px;
  background: var(--brass);
}
.tt-axis-year {
  font: 700 10.5px/1 var(--tt-ui), monospace;
  color: var(--brass-l);
  padding-bottom: 7px;
}

.tt-ruler-content {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 3px 0;
  min-width: 0;
}

.tt-slot-btn {
  padding: 7px 8px;
  cursor: pointer;
  border: 2px dashed rgba(255, 255, 255, 0.26);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font: 700 10.5px/1.1 var(--tt-ui), monospace;
  text-align: center;
}
.tt-slot-btn:hover { border-color: var(--teal); color: #fff; }
.tt-slot-btn.is-selected {
  border: 2px solid var(--teal);
  background: rgba(94, 196, 182, 0.25);
  color: #fff;
}

/* ---------------- Mobile Top-to-Bottom Optimization ---------------- */
@media (max-width: 720px) {
  .tt-shell {
    height: 100dvh;
    min-height: 0;
    padding: 8px;
    gap: 6px;
  }
  .tt-wren-fab { top: 8px; right: 8px; padding: 3px; }
  .tt-wren-fab svg { width: 32px; height: 32px; }
  .tt-hero { padding: 10px 44px 4px; }
  .tt-play {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow: hidden;
  }
  .tt-active-zone {
    flex: none;
    display: grid;
    grid-template-columns: 132px 1fr;
    gap: 8px;
    align-items: stretch;
  }
  .tt-ticket { width: 132px; }
  .tt-ticket-body { padding: 5px 6px; }
  .tt-ticket-title { font-size: 12px; }
  .tt-ticket-creator { font-size: 10.5px; }

  .tt-controls { justify-content: space-between; padding: 8px; }
  .tt-ruler-row { grid-template-columns: 42px 1fr; gap: 6px; }
  .tt-axis-year { font-size: 9.5px; }
  .tt-plaque-badge { display: none; }
  .tt-shaft { flex: 1; max-height: none; padding: 8px; }
}

/* ---------------- Results Screen ---------------- */
.tt-over {
  margin: auto; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px;
  padding: 22px; background: rgba(13, 20, 44, 0.92);
  box-shadow: inset 0 0 0 2px var(--brass), 0 10px 30px rgba(0,0,0,0.7);
}
.tt-over h2 { margin: 0; font: 400 18px/1.3 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-over-sub { margin: 0; max-width: 46ch; color: #cbd5e1; font-size: 14.5px; }
.tt-over-grid { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.tt-over-grid div { padding: 10px 14px; background: #060a18; box-shadow: inset 0 0 0 2px #2a3766; display: flex; flex-direction: column; gap: 4px; }
.tt-over-grid span { font: 700 9.5px var(--tt-ui), monospace; color: #94a3b8; }
.tt-over-grid strong { font: 700 18px var(--tt-ui), monospace; color: var(--teal); }
.tt-actions { display: flex; gap: 10px; }
`;