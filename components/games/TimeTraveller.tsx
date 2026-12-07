"use client";

import { Atkinson_Hyperlegible, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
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

const displaySerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--tt-display",
  display: "swap",
});
const reading = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--tt-text",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--tt-mono",
  display: "swap",
});

type Card = CultureCard;
type Mode = "daily" | "precision" | "endless";
type Screen = "menu" | "play" | "over";
type TurnStep = "inspect" | "file";
type DeckKind = "mixed" | Kind;
type RelicId = "watch" | "cog" | "sonic" | "sleigh" | "seal" | "bluebox";

interface RewardOutcome {
  isHit: boolean;
  points: number; // 0, 10, 15, 30, 60, 85, 100
  rank: number; // 0..6
  relicId: RelicId;
  relicTitle: string;
  card: Card;
  pendingGameOver: boolean;
}

const STORAGE_KEY = "time-traveller-archive-v9";
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

const MODE_LABELS: Record<Mode, string> = {
  daily: "The Daily Express",
  precision: "Paradox Signal",
  endless: "The Grand Archive",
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
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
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

/* --------------------------------------------------------------------------- 6-Tier Point Evaluation (10, 15, 30, 60, 85, 100) */
function evaluateSpan(lowYear: number, highYear: number) {
  const span = Math.max(1, highYear - lowYear);

  if (span <= 20) {
    return { points: 100, rank: 6, relicId: "bluebox" as RelicId, relicTitle: "The Blue Box" };
  }
  if (span <= 50) {
    return { points: 85, rank: 5, relicId: "seal" as RelicId, relicTitle: "Gallifreyan Seal" };
  }
  if (span <= 100) {
    return { points: 60, rank: 4, relicId: "sleigh" as RelicId, relicTitle: "Time Sleigh" };
  }
  if (span <= 200) {
    return { points: 30, rank: 3, relicId: "sonic" as RelicId, relicTitle: "Sonic Resonator" };
  }
  if (span <= 380) {
    return { points: 15, rank: 2, relicId: "cog" as RelicId, relicTitle: "Brass Escapement" };
  }
  return { points: 10, rank: 1, relicId: "watch" as RelicId, relicTitle: "Pocket Chronometer" };
}

/* --------------------------------------------------------------------------- Pixel Art Card Illustration (120x75) */
const PixelArt = memo(function PixelArt({ id, kind, motif }: { id: string; kind: Kind; motif?: Motif }) {
  const rects = useMemo(() => cardArt(id, kind, motif), [id, kind, motif]);
  return (
    <svg
      viewBox="0 0 120 75"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Detailed Pixel Art Curator Evelyn Wren (48x56) */
const WrenPixelPortrait = memo(function WrenPixelPortrait() {
  return (
    <svg viewBox="0 0 48 56" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <rect width="48" height="56" fill="#0e1e19" />
      <rect x="2" y="2" width="44" height="52" fill="#132922" />
      {/* Hair bun & brass pin */}
      <rect x="18" y="4" width="12" height="5" fill="#4a2216" />
      <rect x="15" y="7" width="18" height="4" fill="#5e2c1d" />
      <rect x="13" y="8" width="22" height="1" fill="#ebd09b" />
      {/* Hair framing face */}
      <rect x="13" y="10" width="22" height="12" fill="#4a2216" />
      <rect x="12" y="14" width="3" height="14" fill="#3a1910" />
      <rect x="33" y="14" width="3" height="14" fill="#3a1910" />
      {/* Face */}
      <rect x="16" y="13" width="16" height="16" fill="#f2cfb3" />
      <rect x="17" y="28" width="14" height="3" fill="#dfb393" />
      {/* Gold wire spectacles */}
      <rect x="17" y="18" width="6" height="5" fill="#ebd09b" />
      <rect x="25" y="18" width="6" height="5" fill="#ebd09b" />
      <rect x="23" y="20" width="2" height="1" fill="#ebd09b" />
      <rect x="18" y="19" width="4" height="3" fill="#fffaf2" />
      <rect x="26" y="19" width="4" height="3" fill="#fffaf2" />
      {/* Eyes */}
      <rect x="19" y="20" width="2" height="2" fill="#1e293b" />
      <rect x="27" y="20" width="2" height="2" fill="#1e293b" />
      {/* Nose & warm smile */}
      <rect x="23" y="22" width="2" height="3" fill="#c99575" />
      <rect x="21" y="26" width="6" height="1" fill="#8c2d2d" />
      {/* Neck, collar & cameo */}
      <rect x="21" y="31" width="6" height="4" fill="#dfb393" />
      <rect x="18" y="34" width="12" height="6" fill="#f4ebd9" />
      <rect x="22" y="36" width="4" height="3" fill="#8c2d2d" />
      {/* Tweed coat & emerald waistcoat */}
      <rect x="8" y="38" width="32" height="18" fill="#473222" />
      <rect x="17" y="39" width="14" height="17" fill="#174437" />
      <rect x="23" y="42" width="2" height="2" fill="#ebd09b" />
      <rect x="23" y="47" width="2" height="2" fill="#ebd09b" />
    </svg>
  );
});

/* --------------------------------------------------------------------------- Detailed 48x48 Pixel Art Relic Illustrations for Score Overlay */
const RelicPixelArt = memo(function RelicPixelArt({ relicId, isHit }: { relicId: RelicId; isHit: boolean }) {
  if (!isHit) {
    /* Fractured Brass Seal & Cracked Pocket Watch */
    return (
      <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
        <rect width="48" height="48" fill="#1a0b0b" />
        <rect x="21" y="4" width="6" height="4" fill="#8f6d34" />
        <rect x="12" y="10" width="24" height="28" fill="#6e501e" />
        <rect x="14" y="12" width="20" height="24" fill="#c89d54" />
        <rect x="16" y="14" width="16" height="20" fill="#e5d6b8" />
        {/* Crack line */}
        <rect x="22" y="14" width="2" height="6" fill="#7c2424" />
        <rect x="24" y="20" width="2" height="6" fill="#7c2424" />
        <rect x="21" y="26" width="2" height="8" fill="#7c2424" />
        {/* Broken hands */}
        <rect x="18" y="23" width="6" height="2" fill="#1a1510" />
        <rect x="26" y="27" width="5" height="2" fill="#1a1510" />
      </svg>
    );
  }

  switch (relicId) {
    case "bluebox":
      /* 100 PTS: The Blue Box Police Call Box */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#091324" />
          {/* Temporal aura */}
          <rect x="8" y="4" width="32" height="40" fill="#102542" />
          {/* Lantern */}
          <rect x="22" y="3" width="4" height="4" fill="#fef08a" />
          <rect x="20" y="5" width="8" height="1" fill="#fde047" />
          {/* Roof tiers */}
          <rect x="15" y="7" width="18" height="3" fill="#1d4ed8" />
          <rect x="13" y="10" width="22" height="3" fill="#1e40af" />
          {/* Top sign box */}
          <rect x="12" y="13" width="24" height="4" fill="#0f172a" />
          <rect x="14" y="14" width="20" height="2" fill="#f8fafc" />
          {/* Main body */}
          <rect x="13" y="17" width="22" height="25" fill="#1e3a8a" />
          <rect x="15" y="17" width="18" height="25" fill="#2563eb" />
          <rect x="23" y="17" width="2" height="25" fill="#172554" />
          {/* Glowing windows */}
          <rect x="16" y="19" width="6" height="6" fill="#e0f2fe" />
          <rect x="26" y="19" width="6" height="6" fill="#e0f2fe" />
          <rect x="18" y="19" width="1" height="6" fill="#1e3a8a" />
          <rect x="28" y="19" width="1" height="6" fill="#1e3a8a" />
          {/* Door panels & St John badge */}
          <rect x="16" y="27" width="6" height="6" fill="#f8fafc" />
          <rect x="26" y="27" width="6" height="6" fill="#1d4ed8" />
          <rect x="16" y="35" width="6" height="5" fill="#1d4ed8" />
          <rect x="26" y="35" width="6" height="5" fill="#1d4ed8" />
          {/* Base */}
          <rect x="11" y="42" width="26" height="3" fill="#0f172a" />
        </svg>
      );

    case "seal":
      /* 85 PTS: Gallifreyan Crimson & Gold Wax Seal */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#180f0a" />
          <rect x="10" y="10" width="28" height="28" fill="#5c1616" />
          <rect x="12" y="8" width="24" height="32" fill="#7c2424" />
          <rect x="8" y="12" width="32" height="24" fill="#7c2424" />
          <rect x="13" y="13" width="22" height="22" fill="#991b1b" />
          {/* Gold concentric seal rings */}
          <rect x="15" y="15" width="18" height="18" fill="#ebd09b" />
          <rect x="17" y="17" width="14" height="14" fill="#7c2424" />
          <rect x="20" y="20" width="8" height="8" fill="#c89d54" />
          <rect x="22" y="22" width="4" height="4" fill="#fef3c7" />
        </svg>
      );

    case "sleigh":
      /* 60 PTS: Wellsian Brass & Crystal Time Sleigh */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#121816" />
          {/* Spinning quartz disc */}
          <rect x="30" y="9" width="4" height="26" fill="#ebd09b" />
          <rect x="28" y="14" width="8" height="16" fill="#5ec4b6" />
          <rect x="30" y="17" width="4" height="10" fill="#e0f2fe" />
          {/* Crimson velvet saddle & brass frame */}
          <rect x="12" y="15" width="6" height="15" fill="#7c2424" />
          <rect x="12" y="26" width="16" height="5" fill="#991b1b" />
          <rect x="18" y="22" width="10" height="4" fill="#c89d54" />
          {/* Brass runners */}
          <rect x="8" y="33" width="32" height="3" fill="#ebd09b" />
          <rect x="6" y="31" width="3" height="3" fill="#ebd09b" />
          <rect x="39" y="31" width="3" height="3" fill="#ebd09b" />
        </svg>
      );

    case "sonic":
      /* 30 PTS: Sonic Resonator Emitter */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#0f1d19" />
          {/* Cyan acoustic pulse */}
          <rect x="31" y="7" width="10" height="10" fill="#164e63" />
          <rect x="33" y="9" width="6" height="6" fill="#5ec4b6" />
          <rect x="35" y="11" width="2" height="2" fill="#ecfeff" />
          {/* Emitter neck */}
          <rect x="28" y="14" width="5" height="5" fill="#ebd09b" />
          {/* Silver & brass shaft */}
          <rect x="23" y="18" width="6" height="6" fill="#cbd5e1" />
          <rect x="18" y="23" width="6" height="6" fill="#94a3b8" />
          <rect x="13" y="28" width="6" height="6" fill="#cbd5e1" />
          <rect x="9" y="32" width="6" height="7" fill="#c89d54" />
        </svg>
      );

    case "cog":
      /* 15 PTS: Brass Chronometer Escapement */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#131c18" />
          <rect x="21" y="6" width="6" height="36" fill="#8f6d34" />
          <rect x="6" y="21" width="36" height="6" fill="#8f6d34" />
          <rect x="11" y="11" width="26" height="26" fill="#c89d54" />
          <rect x="14" y="14" width="20" height="20" fill="#ebd09b" />
          <rect x="18" y="18" width="12" height="12" fill="#131c18" />
          <rect x="21" y="21" width="6" height="6" fill="#c89d54" />
        </svg>
      );

    case "watch":
    default:
      /* 10 PTS: Brass Hunter Pocket Watch */
      return (
        <svg viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="48" height="48" fill="#16120e" />
          <rect x="21" y="5" width="6" height="4" fill="#ebd09b" />
          <rect x="13" y="10" width="22" height="28" fill="#8f6d34" />
          <rect x="15" y="12" width="18" height="24" fill="#c89d54" />
          <rect x="17" y="14" width="14" height="20" fill="#f4ebd9" />
          <rect x="23" y="17" width="2" height="7" fill="#1a1510" />
          <rect x="23" y="23" width="6" height="2" fill="#7c2424" />
        </svg>
      );
  }
});

/* --------------------------------------------------------------------------- Desk Surface Props (Naturally Under Cards) */
const DeskInstrumentsLayer = memo(function DeskInstrumentsLayer() {
  return (
    <div className="tt-desk-props" aria-hidden="true">
      {/* Green Leather Desk Blotter */}
      <div className="tt-blotter" />

      {/* Pocket Watch & Chain resting on upper-left of desk */}
      <svg className="tt-prop-watch" viewBox="0 0 96 96" shapeRendering="crispEdges">
        <rect x="6" y="12" width="6" height="3" fill="#c89d54" />
        <rect x="14" y="15" width="8" height="3" fill="#ebd09b" />
        <rect x="24" y="18" width="10" height="3" fill="#c89d54" />
        <rect x="36" y="15" width="8" height="3" fill="#ebd09b" />
        <rect x="44" y="19" width="8" height="5" fill="#c89d54" />
        <rect x="32" y="24" width="32" height="36" fill="#6e501e" />
        <rect x="34" y="26" width="28" height="32" fill="#c89d54" />
        <rect x="37" y="29" width="22" height="26" fill="#f4ebd9" />
        <rect x="47" y="33" width="2" height="9" fill="#1a1510" />
        <rect x="47" y="41" width="7" height="2" fill="#7c2424" />
      </svg>

      {/* Brass Divider Compass & Inkwell on lower-right of desk */}
      <svg className="tt-prop-inkwell" viewBox="0 0 96 96" shapeRendering="crispEdges">
        <rect x="48" y="44" width="28" height="22" fill="#162e36" />
        <rect x="52" y="48" width="20" height="14" fill="#0b181d" />
        <rect x="55" y="38" width="14" height="6" fill="#c89d54" />
        <rect x="58" y="34" width="8" height="4" fill="#ebd09b" />
        {/* Fountain pen */}
        <rect x="14" y="74" width="44" height="5" fill="#4a1d12" />
        <rect x="58" y="75" width="10" height="3" fill="#ebd09b" />
      </svg>
    </div>
  );
});

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");
  const [step, setStep] = useState<TurnStep>("inspect");

  // Collection filters
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards (oldest -> newest)
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);
  const [inspectedCard, setInspectedCard] = useState<Card | null>(null);

  // Folder selection range
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Score, Seals & Last Placed Highlight
  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);

  // Visual Score Overlay
  const [reward, setReward] = useState<RewardOutcome | null>(null);
  const rewardBtnRef = useRef<HTMLButtonElement>(null);

  // Curator Wren Dialog
  const wrenDialogRef = useRef<HTMLDialogElement>(null);

  // Saved Records
  const [bestScore, setBestScore] = useState<Partial<Record<Mode, number>>>({});
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.bestScore) setBestScore(raw.bestScore);
      if (raw.lastDaily === todayKey()) setDailyDone(true);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (reward) {
      rewardBtnRef.current?.focus();
    }
  }, [reward]);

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
    setScore(0);
    setShields(3);
    setHits(0);
    setLastPlacedId(null);
    setLastLinkCard(null);
    setInspectedCard(null);
    setReward(null);
    setStep("inspect");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => a.year - b.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
    } else {
      const seedTwo = [shuffled[0], shuffled[1]].sort((a, b) => a.year - b.year);
      const deckCards = selectedMode === "daily" ? shuffled.slice(2, 12) : shuffled.slice(2);
      setAnchors(seedTwo);
      setCurrentCard(deckCards[0] ?? null);
      setQueue(deckCards.slice(1));
      setRangeStart(0);
      setRangeEnd(2);
    }

    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Folder Bounds & Selection */
  const folderCount = anchors.length + 1;

  const getBounds = (s: number, e: number) => {
    const lowYear = s === 0 ? 1100 : anchors[s - 1].year;
    const highYear = e === anchors.length ? 2026 : anchors[e].year;
    return { lowYear, highYear };
  };

  const selectFolder = (idx: number) => {
    setRangeStart(idx);
    setRangeEnd(idx);
  };

  const widenFolders = () => {
    setRangeStart((s) => Math.max(0, s - 1));
    setRangeEnd((e) => Math.min(folderCount - 1, e + 1));
  };

  const narrowFolders = () => {
    if (rangeEnd - rangeStart >= 2) {
      setRangeStart((s) => s + 1);
      setRangeEnd((e) => e - 1);
    } else if (rangeEnd > rangeStart) {
      setRangeEnd((e) => e - 1);
    }
  };

  /* --------------------------------------------------------------------------- File Card into Selected Folder */
  const commitFiling = () => {
    if (!currentCard || reward) return;
    const { lowYear, highYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year >= lowYear && currentCard.year <= highYear;

    if (isHit) {
      const outcome = evaluateSpan(lowYear, highYear);
      setScore((sc) => sc + outcome.points);
      setHits((h) => h + 1);

      const pendingGameOver = mode !== "precision" && queue.length === 0;
      setReward({
        isHit: true,
        points: outcome.points,
        rank: outcome.rank,
        relicId: outcome.relicId,
        relicTitle: outcome.relicTitle,
        card: currentCard,
        pendingGameOver,
      });
    } else {
      const nextShields = shields - 1;
      setShields(nextShields);
      const pendingGameOver = nextShields <= 0 || (mode !== "precision" && queue.length === 0);

      setReward({
        isHit: false,
        points: 0,
        rank: 0,
        relicId: "watch",
        relicTitle: "Fractured Seal",
        card: currentCard,
        pendingGameOver,
      });
    }

    setLastLinkCard(currentCard);
  };

  /* --------------------------------------------------------------------------- Advance to Next Card */
  const advanceRound = () => {
    if (!reward) return;
    const finishedCard = reward.card;
    const shouldEnd = reward.pendingGameOver;
    setReward(null);

    if (shouldEnd) {
      finishRun(score);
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
      const nextPair = [pool[0], pool[1]].sort((a, b) => a.year - b.year);
      setAnchors(nextPair);
      setCurrentCard(pool[2]);
      setQueue(pool.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setLastPlacedId(null);
      setStep("inspect");
      return;
    }

    const nextAnchors = [...anchors, finishedCard].sort((a, b) => a.year - b.year);
    const [nextCard, ...restQueue] = queue;

    setAnchors(nextAnchors);
    setLastPlacedId(finishedCard.id);

    if (!nextCard) {
      finishRun(score);
      return;
    }

    setCurrentCard(nextCard);
    setQueue(restQueue);

    const newFolders = nextAnchors.length + 1;
    const insertedAt = nextAnchors.findIndex((c) => c.id === finishedCard.id);
    setRangeStart(Math.max(0, insertedAt - 1));
    setRangeEnd(Math.min(newFolders - 1, insertedAt + 1));
    setStep("inspect");
  };

  const finishRun = (finalScore: number) => {
    const prev = bestScore[mode] ?? 0;
    const updated = { ...bestScore, [mode]: Math.max(prev, finalScore) };
    setBestScore(updated);
    if (mode === "daily") setDailyDone(true);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestScore: updated,
          lastDaily: mode === "daily" ? todayKey() : undefined,
        })
      );
    } catch {
      /* ignore */
    }

    setScreen("over");
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (reward) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advanceRound();
      }
      return;
    }
    if (screen !== "play") return;

    if (step === "inspect" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setStep("file");
      return;
    }

    if (step === "file") {
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setRangeStart((s) => Math.max(0, s - 1));
        setRangeEnd((eEnd) => Math.max(0, eEnd - 1));
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setRangeStart((s) => Math.min(folderCount - 1, s + 1));
        setRangeEnd((eEnd) => Math.min(folderCount - 1, eEnd + 1));
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        narrowFolders();
      } else if (e.key === "-") {
        e.preventDefault();
        widenFolders();
      }
    }
  };

  const { lowYear, highYear } =
    screen === "play" ? getBounds(rangeStart, rangeEnd) : { lowYear: 1100, highYear: 2026 };
  const preview = evaluateSpan(lowYear, highYear);
  const deckRemaining = queue.length + (currentCard ? 1 : 0);

  return (
    <div
      className={`tt-shell ${displaySerif.variable} ${reading.variable} ${mono.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Darkened Victorian Desk with Tools Resting Under the Cards */}
      <DeskInstrumentsLayer />

      {/* =====================================================================
          VISUAL SCORE OVERLAY (DARKENED BACKDROP + PIXEL RELIC + BIG NUMBER)
         ===================================================================== */}
      {reward && (
        <div
          className="tt-score-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-score-num"
          onClick={advanceRound}
        >
          <div
            className={`tt-score-stage ${reward.isHit ? "is-hit" : "is-miss"} is-rank-${reward.rank}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Large Pixel-Art Relic Illustration */}
            <div className="tt-relic-frame">
              <RelicPixelArt relicId={reward.relicId} isHit={reward.isHit} />
            </div>

            {/* Big Point Value (10 / 15 / 30 / 60 / 85 / 100) */}
            <div id="tt-score-num" className="tt-score-number">
              {reward.isHit ? `+${reward.points}` : "−1 SEAL"}
            </div>

            {/* Relic Name & Visual 6-Tier Rarity Bar */}
            <div className="tt-relic-label">{reward.relicTitle}</div>
            {reward.isHit && (
              <div className="tt-rarity-pips" aria-label={`Rarity tier ${reward.rank} of 6`}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className={i < reward.rank ? "is-lit" : ""} />
                ))}
              </div>
            )}

            {/* Minimal Fact Line: Title + Year */}
            <div className="tt-score-fact">
              {reward.card.title} · <strong>{reward.card.year}</strong>
            </div>

            <button ref={rewardBtnRef} type="button" className="tt-brass-btn" onClick={advanceRound}>
              {reward.pendingGameOver ? "LEDGER →" : "NEXT →"}
            </button>
          </div>
        </div>
      )}

      {/* Curator Wren Info Dialog */}
      <dialog ref={wrenDialogRef} className="tt-dialog" aria-labelledby="tt-wren-title">
        <div className="tt-dialog-head">
          <div className="tt-dialog-avatar">
            <WrenPixelPortrait />
          </div>
          <div>
            <span className="tt-dialog-eyebrow">THE BRITISH TIME MUSEUM</span>
            <h2 id="tt-wren-title" className="tt-dialog-title">
              Archivist Evelyn Wren
            </h2>
          </div>
        </div>
        <p className="tt-dialog-msg">
          “Examine each specimen card as it arrives on the desk, then file it into the matching chronological folder. Narrower year spans award up to 100 points and summon The Blue Box.”
        </p>
        {lastLinkCard && (
          <p className="tt-dialog-link">
            <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
              Inspect {lastLinkCard.title} ({lastLinkCard.year}) ↗
            </a>
          </p>
        )}
        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-brass-btn">CLOSE</button>
        </form>
      </dialog>

      {/* =====================================================================
          1. SIMPLE MUSEUM MENU (BASIC INFO + 3 CLEAR MODE BUTTONS)
         ===================================================================== */}
      {screen === "menu" && (
        <main className="tt-menu">
          <div className="tt-menu-plaque">
            <div className="tt-menu-curator">
              <div className="tt-curator-portrait">
                <WrenPixelPortrait />
              </div>
              <div className="tt-menu-intro">
                <span className="tt-eyebrow">THE BRITISH TIME MUSEUM · 1136–2023</span>
                <h1>Time Traveller</h1>
                <p>
                  Examine British books, paintings, music, theatre and cinema, then file each card into its rightful century folder.
                </p>
              </div>
            </div>

            {/* Compact Collection Filter Chips */}
            <div className="tt-menu-filters">
              <div className="tt-chip-row" role="radiogroup" aria-label="Collection department">
                {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={deckKind === k}
                    className={`tt-chip${deckKind === k ? " is-active" : ""}`}
                    onClick={() => setDeckKind(k)}
                  >
                    {k === "mixed" ? `All (${cards.length})` : KINDS[k].plural}
                  </button>
                ))}
              </div>

              <label className="tt-classics-toggle">
                <input
                  type="checkbox"
                  checked={classicsOnly}
                  onChange={(e) => setClassicsOnly(e.target.checked)}
                />
                <span>Classics only</span>
              </label>
            </div>

            {/* Three Clear Mode Buttons */}
            <div className="tt-mode-buttons">
              <button type="button" className="tt-mode-btn is-primary" onClick={() => startGame("daily")}>
                <div>
                  <strong>The Daily Express</strong>
                  <span>10 shared works · {todayKey()}</span>
                </div>
                <em>{dailyDone ? "PLAY AGAIN →" : "START →"}</em>
              </button>

              <button type="button" className="tt-mode-btn" onClick={() => startGame("precision")}>
                <div>
                  <strong>Paradox Signal</strong>
                  <span>1 mystery card between 2 archive folders</span>
                </div>
                <em>{bestScore.precision ? `BEST ${bestScore.precision} →` : "START →"}</em>
              </button>

              <button type="button" className="tt-mode-btn" onClick={() => startGame("endless")}>
                <div>
                  <strong>The Grand Archive</strong>
                  <span>Build the full shelf · 3 Brass Seals</span>
                </div>
                <em>{bestScore.endless ? `BEST ${bestScore.endless} →` : "START →"}</em>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* =====================================================================
          2. STEP-BY-STEP DESK WORKFLOW (STEP 1: CARD FOCUS -> STEP 2: FOLDERS)
         ===================================================================== */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* Minimal Top Bar */}
          <header className="tt-topbar">
            <div className="tt-topbar-stats">
              <span className="tt-mode-tag">{MODE_LABELS[mode]}</span>
              <span className="tt-stat-pill">
                SCORE <strong>{score}</strong>
              </span>
              <span className="tt-stat-pill tt-seals" aria-label={`${shields} of 3 seals intact`}>
                {"◈".repeat(shields) + "◇".repeat(3 - shields)}
              </span>
            </div>

            <div className="tt-topbar-actions">
              <button type="button" className="tt-ghost-btn" onClick={() => wrenDialogRef.current?.showModal()}>
                INFO
              </button>
              <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
                MENU
              </button>
            </div>
          </header>

          {/* STEP 1 OVERLAY: NEW CARD RISES INTO FOREGROUND FOCUS */}
          {step === "inspect" && (
            <div className="tt-focus-veil">
              <div className="tt-focus-stage">
                {/* Physical Deck Stack Depth Indicator */}
                <div className={`tt-deck-wrap${deckRemaining > 1 ? " has-stack" : ""}`}>
                  <article className={`tt-hero-card k-${currentCard.kind}`}>
                    <header className="tt-card-top">
                      <span className="tt-kind-badge">{KINDS[currentCard.kind].label}</span>
                      <span className="tt-deck-count">
                        {mode === "daily" ? `CARD ${hits + 1} / 10` : `${deckRemaining} IN DECK`}
                      </span>
                    </header>

                    <div className="tt-hero-art">
                      <PixelArt id={currentCard.id} kind={currentCard.kind} motif={currentCard.motif} />
                    </div>

                    <div className="tt-hero-copy">
                      <h2>{currentCard.title}</h2>
                      <p>{currentCard.creator}</p>
                    </div>
                  </article>
                </div>

                <button type="button" className="tt-brass-btn tt-focus-cta" onClick={() => setStep("file")}>
                  CHOOSE ARCHIVE FOLDER →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 WORKSPACE: DOCKED CARD ON SIDE + ARCHIVAL MANILA FOLDERS */}
          <div className={`tt-desk-layout${step === "inspect" ? " is-dimmed" : ""}`}>
            {/* Left Side: Docked Card + Aimed Folder Readout */}
            <aside className="tt-side-dock" aria-label="Active card to file">
              <button
                type="button"
                className={`tt-docked-card k-${currentCard.kind}`}
                onClick={() => setStep("inspect")}
                title="Click to inspect card larger"
              >
                <div className="tt-docked-art">
                  <PixelArt id={currentCard.id} kind={currentCard.kind} motif={currentCard.motif} />
                </div>
                <div className="tt-docked-info">
                  <span className="tt-kind-badge">{KINDS[currentCard.kind].label}</span>
                  <strong>{currentCard.title}</strong>
                  <span>{currentCard.creator}</span>
                </div>
              </button>

              <div className="tt-aim-box">
                <span className="tt-aim-label">SELECTED FOLDER SPAN</span>
                <strong className="tt-aim-years">
                  {lowYear} — {highYear}
                </strong>
                <span className="tt-aim-reward">
                  POTENTIAL · <strong>+{preview.points} PTS</strong>
                </span>

                {mode !== "precision" && (
                  <div className="tt-aim-adjust">
                    <button
                      type="button"
                      className="tt-ghost-btn"
                      onClick={widenFolders}
                      disabled={rangeStart === 0 && rangeEnd === folderCount - 1}
                    >
                      WIDEN −
                    </button>
                    <button
                      type="button"
                      className="tt-ghost-btn"
                      onClick={narrowFolders}
                      disabled={rangeStart === rangeEnd}
                    >
                      NARROW +
                    </button>
                  </div>
                )}

                <button type="button" className="tt-brass-btn is-full" onClick={commitFiling}>
                  FILE IN FOLDER →
                </button>
              </div>
            </aside>

            {/* Right Side: Archival Drawer with Manila Folders & Filed Specimens */}
            <section className="tt-archive-drawer" aria-label="Archival folders">
              <div className="tt-drawer-list">
                {Array.from({ length: folderCount }).map((_, idx) => {
                  const isSelected = idx >= rangeStart && idx <= rangeEnd;
                  const anchorCard = anchors[idx];
                  const { lowYear: fLow, highYear: fHigh } = getBounds(idx, idx);
                  const isJustPlaced = Boolean(anchorCard && lastPlacedId === anchorCard.id);
                  const isInspected = Boolean(anchorCard && inspectedCard?.id === anchorCard.id);

                  return (
                    <div key={idx} className="tt-drawer-unit">
                      {/* Manila Archival Folder Slot with Folder Tab */}
                      <button
                        type="button"
                        className={`tt-folder-slot${isSelected ? " is-selected" : ""}`}
                        onClick={() => selectFolder(idx)}
                        aria-pressed={isSelected}
                      >
                        <span className="tt-folder-tab">
                          FOLDER {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="tt-folder-body">
                          <strong>
                            {fLow} — {fHigh}
                          </strong>
                          <em>{isSelected ? "OPEN FOR FILING" : "SELECT"}</em>
                        </span>
                      </button>

                      {/* Filed Card Resting Below Folder */}
                      {anchorCard && (
                        <div className={`tt-filed-card k-${anchorCard.kind}${isJustPlaced ? " is-new" : ""}`}>
                          <button
                            type="button"
                            className="tt-filed-btn"
                            onClick={() =>
                              setInspectedCard((prev) => (prev?.id === anchorCard.id ? null : anchorCard))
                            }
                          >
                            <div className="tt-filed-thumb">
                              <PixelArt id={anchorCard.id} kind={anchorCard.kind} motif={anchorCard.motif} />
                            </div>
                            <div className="tt-filed-meta">
                              <span className="tt-filed-year">{anchorCard.year}</span>
                              <strong>{anchorCard.title}</strong>
                            </div>
                          </button>

                          {isInspected && (
                            <div className="tt-filed-drawer">
                              <span>{anchorCard.creator}</span>
                              <a href={sourceUrl(anchorCard)} target="_blank" rel="noreferrer">
                                Archive ↗
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </main>
      )}

      {/* =====================================================================
          3. FINAL LEDGER
         ===================================================================== */}
      {screen === "over" && (
        <section className="tt-ledger">
          <span className="tt-eyebrow">ARCHIVE LEDGER</span>
          <h2>{MODE_LABELS[mode]}</h2>
          <div className="tt-ledger-stats">
            <div>
              <span>TOTAL SCORE</span>
              <strong>{score}</strong>
            </div>
            <div>
              <span>CARDS FILED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>BEST RECORD</span>
              <strong>{bestScore[mode] ?? score}</strong>
            </div>
          </div>
          <div className="tt-ledger-actions">
            <button type="button" className="tt-brass-btn" onClick={() => startGame(mode)}>
              PLAY AGAIN →
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              MENU
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Styles */
const STYLES = `
.tt-shell {
  --walnut: #170e08;
  --mahogany: #24150d;
  --leather: #0f211b;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --parchment: #f4ebd9;
  --parchment-d: #e5d6b8;
  --manila: #e6d2a8;
  --manila-active: #f6e7c4;
  --ink: #1a1510;
  --crimson: #7c2424;
  --emerald: #1d5c4b;

  width: 100%;
  max-width: 100%;
  height: 100dvh;
  max-height: 100dvh;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3ece0;
  background: radial-gradient(circle at 50% 30%, #24150c 0%, #100905 100%);
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  border: 2px solid var(--brass-d);
}
.tt-shell *, .tt-shell *::before, .tt-shell *::after { box-sizing: border-box; }

/* ---------------- Desk Surface & Instruments Naturally Under Cards ---------------- */
.tt-desk-props {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.tt-blotter {
  position: absolute;
  inset: 10px;
  background: radial-gradient(circle at 50% 25%, #142c24 0%, #0b1914 75%, #07110d 100%);
  border: 1px solid rgba(200, 157, 84, 0.34);
  box-shadow: inset 0 0 0 3px rgba(7, 17, 13, 0.88), inset 0 0 0 4px rgba(200, 157, 84, 0.18);
}
.tt-prop-watch {
  position: absolute;
  top: 72px;
  left: 16%;
  width: 88px;
  height: 88px;
  opacity: 0.72;
  filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.8));
}
.tt-prop-inkwell {
  position: absolute;
  bottom: 42px;
  right: 18%;
  width: 92px;
  height: 92px;
  opacity: 0.72;
  filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.8));
}

/* ---------------- Buttons ---------------- */
.tt-brass-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 18px;
  border: 1.5px solid var(--brass-l);
  cursor: pointer;
  font: 700 11.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink);
  background: linear-gradient(180deg, #e5c68b 0%, #c29548 100%);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tt-brass-btn:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
.tt-brass-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-brass-btn.is-full { width: 100%; }

.tt-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 11px;
  border: 1px solid rgba(200, 157, 84, 0.45);
  background: rgba(24, 15, 9, 0.9);
  color: var(--brass-l);
  cursor: pointer;
  font: 600 10.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.tt-ghost-btn:hover:not(:disabled) { border-color: var(--brass-l); background: rgba(40, 25, 16, 0.96); }
.tt-ghost-btn:disabled { opacity: 0.35; cursor: not-allowed; }

.tt-menu, .tt-play, .tt-ledger { position: relative; z-index: 2; }

/* ===========================================================================
   1. SIMPLE MUSEUM MENU
   =========================================================================== */
.tt-menu {
  margin: auto;
  max-width: 580px;
  width: 100%;
}
.tt-menu-plaque {
  padding: 24px 24px 22px;
  background: rgba(23, 14, 8, 0.94);
  border: 2px solid var(--brass);
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.82);
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.tt-menu-curator {
  display: flex;
  align-items: center;
  gap: 16px;
}
.tt-curator-portrait {
  width: 64px;
  height: 75px;
  flex: none;
  border: 2px solid var(--brass);
  background: #0e1e19;
}
.tt-curator-portrait svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-eyebrow {
  font: 500 9.5px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.1em;
  color: var(--brass);
}
.tt-menu-intro h1 {
  margin: 4px 0;
  font: 700 36px/1 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}
.tt-menu-intro p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: #d6cec0;
}

.tt-menu-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  background: rgba(12, 24, 20, 0.85);
  border: 1px solid rgba(200, 157, 84, 0.28);
}
.tt-chip-row { display: flex; flex-wrap: wrap; gap: 5px; }
.tt-chip {
  padding: 5px 9px;
  border: 1px solid rgba(200, 157, 84, 0.34);
  background: rgba(23, 14, 8, 0.85);
  color: #d6cec0;
  cursor: pointer;
  font: 500 10px/1.1 var(--tt-mono), monospace;
}
.tt-chip.is-active {
  background: var(--parchment);
  color: var(--mahogany);
  border-color: var(--brass-l);
  font-weight: 700;
}
.tt-classics-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: #d6cec0;
  cursor: pointer;
}
.tt-classics-toggle input { width: 14px; height: 14px; accent-color: var(--brass); }

.tt-mode-buttons { display: flex; flex-direction: column; gap: 10px; }
.tt-mode-btn {
  width: 100%;
  padding: 13px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  cursor: pointer;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass-d);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
  transition: transform 0.12s ease, border-color 0.12s ease;
}
.tt-mode-btn.is-primary { border-color: var(--brass); background: #fbf4e6; }
.tt-mode-btn:hover { transform: translateY(-2px); border-color: var(--brass-l); }
.tt-mode-btn strong {
  display: block;
  font: 700 19px/1.1 var(--tt-display), Georgia, serif;
  color: var(--mahogany);
}
.tt-mode-btn span { display: block; font-size: 12.5px; color: #4d3f30; margin-top: 2px; }
.tt-mode-btn em {
  font: 700 10.5px/1 var(--tt-mono), monospace;
  font-style: normal;
  color: var(--crimson);
  flex: none;
}

/* ===========================================================================
   2. STEP-BY-STEP PLAY WORKSPACE
   =========================================================================== */
.tt-play {
  max-width: 920px;
  width: 100%;
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tt-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  background: rgba(23, 14, 8, 0.94);
  border: 1px solid var(--brass-d);
}
.tt-topbar-stats { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tt-mode-tag { font: 700 15px/1 var(--tt-display), Georgia, serif; color: var(--brass-l); }
.tt-stat-pill {
  padding: 4px 8px;
  background: rgba(15, 33, 27, 0.9);
  border: 1px solid rgba(200, 157, 84, 0.3);
  font: 500 10.5px/1 var(--tt-mono), monospace;
  color: #b7c4be;
}
.tt-stat-pill strong { color: var(--parchment); }
.tt-seals { color: var(--brass-l) !important; letter-spacing: 2px; }
.tt-topbar-actions { display: flex; gap: 6px; }

/* STEP 1: CARD IN FOREGROUND FOCUS (DARKENED VEIL + DECK STACK) */
.tt-focus-veil {
  position: absolute;
  inset: 52px 0 0;
  z-index: 20;
  background: rgba(6, 12, 10, 0.78);
  display: grid;
  place-items: center;
  padding: 16px;
}
.tt-focus-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  animation: tt-card-emerge 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes tt-card-emerge {
  0% { opacity: 0; transform: translateY(18px) scale(0.94); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.tt-deck-wrap {
  position: relative;
  width: min(320px, 86vw);
}
/* Layered cards underneath showing a physical deck stack */
.tt-deck-wrap.has-stack::before,
.tt-deck-wrap.has-stack::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--parchment-d);
  border: 2px solid var(--brass-d);
  pointer-events: none;
}
.tt-deck-wrap.has-stack::before {
  transform: translate(7px, 7px) rotate(1.5deg);
  z-index: -1;
}
.tt-deck-wrap.has-stack::after {
  transform: translate(13px, 13px) rotate(3deg);
  z-index: -2;
  opacity: 0.72;
}

.tt-hero-card {
  --k: #334155;
  background: var(--parchment);
  color: var(--ink);
  border: 2.5px solid var(--brass-l);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
}
.tt-hero-card.k-book { --k: #7c2424; }
.tt-hero-card.k-art { --k: #8f5d16; }
.tt-hero-card.k-music { --k: #1e4268; }
.tt-hero-card.k-stage { --k: #5c1d48; }
.tt-hero-card.k-film { --k: #283033; }

.tt-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 10px;
  background: var(--mahogany);
  border-bottom: 1.5px solid var(--brass-d);
}
.tt-kind-badge {
  padding: 2px 6px;
  font: 700 9px/1 var(--tt-mono), monospace;
  text-transform: uppercase;
  color: #fff;
  background: var(--k);
}
.tt-deck-count {
  font: 500 9.5px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
}
.tt-hero-art {
  background: #0e1714;
  border-bottom: 3px solid var(--k);
}
.tt-hero-art svg {
  display: block;
  width: 100%;
  aspect-ratio: 120 / 75;
  height: auto;
  image-rendering: pixelated;
}
.tt-hero-copy {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-hero-copy h2 {
  margin: 0;
  font: 700 22px/1.12 var(--tt-display), Georgia, serif;
  color: var(--ink);
}
.tt-hero-copy p { margin: 0; font-size: 13.5px; color: #4d3f30; }
.tt-focus-cta { width: min(320px, 86vw); }

/* STEP 2: DOCKED CARD + ARCHIVAL MANILA FOLDERS */
.tt-desk-layout {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: 18px;
  flex: 1;
  min-height: 0;
  transition: opacity 0.2s ease;
}
.tt-desk-layout.is-dimmed { opacity: 0.22; pointer-events: none; }

.tt-side-dock {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tt-docked-card {
  --k: #334155;
  padding: 0;
  text-align: left;
  cursor: pointer;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
}
.tt-docked-card.k-book { --k: #7c2424; }
.tt-docked-card.k-art { --k: #8f5d16; }
.tt-docked-card.k-music { --k: #1e4268; }
.tt-docked-card.k-stage { --k: #5c1d48; }
.tt-docked-card.k-film { --k: #283033; }
.tt-docked-card:hover { border-color: var(--brass-l); }

.tt-docked-art { background: #0e1714; border-bottom: 2.5px solid var(--k); }
.tt-docked-art svg { display: block; width: 100%; aspect-ratio: 120 / 75; height: auto; image-rendering: pixelated; }
.tt-docked-info {
  padding: 9px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-docked-info strong {
  font: 700 17px/1.15 var(--tt-display), Georgia, serif;
  color: var(--ink);
}
.tt-docked-info span:last-child { font-size: 12px; color: #4d3f30; }

.tt-aim-box {
  padding: 12px;
  background: rgba(23, 14, 8, 0.94);
  border: 1.5px solid var(--brass-d);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tt-aim-label { font: 500 9px/1 var(--tt-mono), monospace; color: #a8b5af; letter-spacing: 0.06em; }
.tt-aim-years { font: 700 18px/1.1 var(--tt-mono), monospace; color: var(--brass-l); }
.tt-aim-reward { font: 500 11px/1.2 var(--tt-mono), monospace; color: #8fd3c1; }
.tt-aim-adjust { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 2px; }

/* Archival Drawer with Manila Folders */
.tt-archive-drawer {
  background: rgba(10, 21, 17, 0.88);
  border: 1.5px solid rgba(200, 157, 84, 0.36);
  padding: 14px;
  overflow-y: auto;
  min-height: 0;
}
.tt-drawer-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 480px;
  margin: 0 auto;
}
.tt-drawer-unit {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Manila Archival Folder Slot with Folder Tab */
.tt-folder-slot {
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  filter: drop-shadow(0 5px 10px rgba(0, 0, 0, 0.5));
  transition: transform 0.12s ease;
}
.tt-folder-slot:hover { transform: translateX(4px); }

.tt-folder-tab {
  padding: 3px 10px 2px;
  background: #cbb485;
  color: var(--mahogany);
  border: 1.5px solid var(--brass-d);
  border-bottom: 0;
  font: 700 8.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
}
.tt-folder-body {
  width: 100%;
  padding: 8px 12px;
  background: var(--manila);
  color: var(--ink);
  border: 1.5px solid var(--brass-d);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.tt-folder-body strong { font: 700 13px/1 var(--tt-mono), monospace; color: var(--mahogany); }
.tt-folder-body em {
  font: 700 9.5px/1 var(--tt-mono), monospace;
  font-style: normal;
  color: #5c4932;
}

/* Selected Active Folder */
.tt-folder-slot.is-selected .tt-folder-tab {
  background: #6ee7b7;
  color: #06281e;
  border-color: #a7f3d0;
}
.tt-folder-slot.is-selected .tt-folder-body {
  background: var(--manila-active);
  border: 2px solid #6ee7b7;
  box-shadow: 0 0 0 2px rgba(110, 231, 183, 0.25);
}
.tt-folder-slot.is-selected .tt-folder-body em { color: var(--emerald); }

/* Filed Card Plaque Standing Out Against Desk */
.tt-filed-card {
  --k: #334155;
  margin-left: 16px;
  background: var(--parchment);
  color: var(--ink);
  border: 1.5px solid var(--brass);
  border-left: 5px solid var(--k);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
}
.tt-filed-card.k-book { --k: #7c2424; }
.tt-filed-card.k-art { --k: #8f5d16; }
.tt-filed-card.k-music { --k: #1e4268; }
.tt-filed-card.k-stage { --k: #5c1d48; }
.tt-filed-card.k-film { --k: #283033; }
.tt-filed-card.is-new {
  border-color: var(--brass-l);
  box-shadow: 0 0 0 2px rgba(235, 208, 155, 0.65), 0 8px 18px rgba(0, 0, 0, 0.65);
}

.tt-filed-btn {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}
.tt-filed-thumb {
  width: 56px;
  height: 35px;
  flex: none;
  border: 1px solid var(--brass-d);
  background: #0e1714;
}
.tt-filed-thumb svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-filed-meta { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tt-filed-year { font: 700 10.5px/1 var(--tt-mono), monospace; color: var(--crimson); }
.tt-filed-meta strong {
  font: 700 16px/1.15 var(--tt-display), Georgia, serif;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tt-filed-drawer {
  padding: 5px 10px 6px;
  background: var(--parchment-d);
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #4d3f30;
}
.tt-filed-drawer a { font: 700 10px/1 var(--tt-mono), monospace; color: var(--crimson); text-decoration: none; }

/* ===========================================================================
   3. VISUAL SCORE OVERLAY (DARK BACKDROP + PIXEL RELIC + BIG NUMBER)
   =========================================================================== */
.tt-score-backdrop {
  position: absolute;
  inset: 0;
  z-index: 40;
  background: rgba(5, 10, 8, 0.88);
  display: grid;
  place-items: center;
  padding: 20px;
}
.tt-score-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  max-width: 340px;
  width: 100%;
  animation: tt-reward-pop 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes tt-reward-pop {
  0% { opacity: 0; transform: scale(0.88); }
  100% { opacity: 1; transform: scale(1); }
}

.tt-relic-frame {
  width: 112px;
  height: 112px;
  border: 2.5px solid var(--brass);
  background: #0d1814;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.85);
}
.tt-score-stage.is-rank-6 .tt-relic-frame {
  border-color: #7dd3fc;
  box-shadow: 0 0 36px rgba(56, 189, 248, 0.45), 0 14px 34px rgba(0, 0, 0, 0.85);
}
.tt-score-stage.is-miss .tt-relic-frame { border-color: #b91c1c; }
.tt-relic-frame svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }

.tt-score-number {
  font: 700 44px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
  letter-spacing: -0.02em;
}
.tt-score-stage.is-rank-6 .tt-score-number { color: #7dd3fc; }
.tt-score-stage.is-miss .tt-score-number { color: #f87171; font-size: 32px; }

.tt-relic-label {
  font: 700 22px/1.1 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}

.tt-rarity-pips {
  display: flex;
  gap: 6px;
  margin: 2px 0;
}
.tt-rarity-pips span {
  width: 18px;
  height: 5px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(200, 157, 84, 0.35);
}
.tt-rarity-pips span.is-lit {
  background: var(--brass-l);
  border-color: var(--brass-l);
}
.tt-score-stage.is-rank-6 .tt-rarity-pips span.is-lit {
  background: #7dd3fc;
  border-color: #7dd3fc;
}

.tt-score-fact {
  font-size: 13.5px;
  color: #cbd5d0;
  margin-bottom: 6px;
}

/* ===========================================================================
   4. DIALOG & FINAL LEDGER
   =========================================================================== */
.tt-dialog {
  width: min(440px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--parchment);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
}
.tt-dialog::backdrop { background: rgba(6, 12, 10, 0.82); }
.tt-dialog-head { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.tt-dialog-avatar { width: 54px; height: 63px; flex: none; border: 2px solid var(--brass); }
.tt-dialog-avatar svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-dialog-eyebrow { font: 700 9px/1 var(--tt-mono), monospace; color: var(--emerald); }
.tt-dialog-title { margin: 3px 0 0; font: 700 22px/1.1 var(--tt-display), Georgia, serif; color: var(--mahogany); }
.tt-dialog-msg { margin: 0 0 12px; font-size: 13.5px; line-height: 1.45; }
.tt-dialog-link { margin: 0 0 12px; font-size: 13px; font-weight: 700; }
.tt-dialog-link a { color: var(--crimson); }
.tt-dialog-foot { display: flex; justify-content: flex-end; }

.tt-ledger {
  margin: auto;
  max-width: 460px;
  width: 100%;
  padding: 24px 20px;
  text-align: center;
  background: rgba(23, 14, 8, 0.95);
  border: 2px solid var(--brass);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.tt-ledger h2 { margin: 0; font: 700 30px/1.05 var(--tt-display), Georgia, serif; color: var(--parchment); }
.tt-ledger-stats { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.tt-ledger-stats div {
  padding: 10px 14px;
  background: var(--leather);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-ledger-stats span { font: 500 9px var(--tt-mono), monospace; color: #a8b5af; }
.tt-ledger-stats strong { font: 700 18px var(--tt-mono), monospace; color: var(--brass-l); }
.tt-ledger-actions { display: flex; gap: 10px; }

/* ===========================================================================
   5. MOBILE
   =========================================================================== */
@media (max-width: 780px) {
  .tt-shell {
    height: auto;
    max-height: none;
    min-height: 100dvh;
    overflow-y: auto;
    padding: 12px;
  }
  .tt-prop-watch, .tt-prop-inkwell { display: none; }
  .tt-desk-layout {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tt-docked-card { flex-direction: row; }
  .tt-docked-art { width: 110px; flex: none; border-bottom: 0; border-right: 2px solid var(--k); }
}
`;