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

interface MilestonePopup {
  title: string;
  subtitle: string;
  bonusAe: number;
  creature: "tardis" | "chronovore";
}

const STORAGE_KEY = "time-traveller-vortex-v3";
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

/* --------------------------------------------------------------------------- Artron Energy (AE) Scoring */
function calcArtronReward(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  let multiplier = 1;
  let badge = "WIDE RIFT (1×)";
  let isPinpoint = false;

  if (span <= 25) {
    multiplier = 4;
    badge = "PINPOINT LOCK (4×)";
    isPinpoint = true;
  } else if (span <= 70) {
    multiplier = 2.5;
    badge = "TIGHT RIFT (2.5×)";
  } else if (span <= 180) {
    multiplier = 1.5;
    badge = "STEADY RIFT (1.5×)";
  }

  const baseAe = 50;
  const streakBonus = Math.min(streak * 15, 75);
  const ae = Math.round((baseAe + streakBonus) * multiplier);
  return { ae, multiplier, badge, span, isPinpoint };
}

/* --------------------------------------------------------------------------- Reusable Time Vortex Backdrop (Doctor Who Style) */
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
      {/* Ambient Time Creatures drifting through the vortex (like fish in the deep dive) */}
      <div className="tt-drifter d-1" title="Chronon Spark">✦</div>
      <div className="tt-drifter d-2" title="Temporal Gear">⚙</div>
      <div className="tt-drifter d-3" title="Time Mote">◈</div>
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

/* Iconic Pixel Police Box / TARDIS & Chronovore Badge Art for Milestone Popups */
const AnomalyBadgeArt = memo(function AnomalyBadgeArt({ creature }: { creature: "tardis" | "chronovore" }) {
  if (creature === "tardis") {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
        <rect width="24" height="24" fill="#0b132b" />
        {/* Beacon Light */}
        <rect x="11" y="1" width="2" height="2" fill="#fef08a" />
        {/* Roof */}
        <rect x="7" y="3" width="10" height="2" fill="#1d4ed8" />
        {/* Top Sign */}
        <rect x="6" y="5" width="12" height="2" fill="#0f172a" />
        <rect x="7" y="5" width="10" height="1" fill="#f8fafc" />
        {/* Body */}
        <rect x="6" y="7" width="12" height="14" fill="#1e40af" />
        {/* Windows */}
        <rect x="8" y="8" width="3" height="3" fill="#e0f2fe" />
        <rect x="13" y="8" width="3" height="3" fill="#e0f2fe" />
        {/* Door Panels */}
        <rect x="8" y="12" width="3" height="3" fill="#f8fafc" />
        <rect x="13" y="12" width="3" height="3" fill="#1d4ed8" />
        <rect x="8" y="16" width="3" height="3" fill="#1d4ed8" />
        <rect x="13" y="16" width="3" height="3" fill="#1d4ed8" />
        {/* Base */}
        <rect x="5" y="21" width="14" height="2" fill="#172554" />
        {/* Vortex Swirls */}
        <rect x="2" y="6" width="2" height="2" fill="#5ec4b6" />
        <rect x="20" y="14" width="2" height="2" fill="#ffe2a0" />
      </svg>
    );
  }
  // Golden Chronovore (Time Leviathan)
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      <rect width="24" height="24" fill="#1a1025" />
      <rect x="6" y="7" width="12" height="8" fill="#d9a441" />
      <rect x="4" y="9" width="2" height="4" fill="#ffe2a0" />
      <rect x="18" y="9" width="3" height="4" fill="#b45309" />
      <rect x="8" y="9" width="2" height="2" fill="#5ec4b6" />
      <rect x="7" y="15" width="2" height="5" fill="#ffe2a0" />
      <rect x="11" y="15" width="2" height="6" fill="#d9a441" />
      <rect x="15" y="15" width="2" height="5" fill="#ffe2a0" />
    </svg>
  );
});

/* Mode Cover Pixel Art */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  if (mode === "daily") {
    return (
      <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
        <rect width="48" height="30" fill="#0b132b" />
        <rect x="4" y="4" width="40" height="22" fill="#172554" />
        <rect x="8" y="7" width="32" height="16" fill="#1e3a8a" />
        {/* Mini Police Box */}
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
        <rect x="5" y="6" width="10" height="18" fill="#f8eed8" />
        <rect x="5" y="6" width="10" height="3" fill="#7a1f2b" />
        <rect x="33" y="6" width="10" height="18" fill="#f8eed8" />
        <rect x="33" y="6" width="10" height="3" fill="#1f4a7a" />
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

/* --------------------------------------------------------------------------- Vertical Portrait Trading Card */
function PortraitTradingCard({
  card,
  showYear,
  modeFooter,
  highlight = false,
  size = "normal",
}: {
  card: Card;
  showYear: boolean;
  modeFooter: string;
  highlight?: boolean;
  size?: "normal" | "timeline";
}) {
  return (
    <article className={`tt-pcard k-${card.kind} is-${size}${highlight ? " is-highlight" : ""}`}>
      <header className="tt-pcard-head">
        <span className="tt-pcard-kind">{KINDS[card.kind].label}</span>
        <span className={`tt-pcard-year${showYear ? "" : " is-mystery"}`}>{showYear ? card.year : "????"}</span>
      </header>

      <div className="tt-pcard-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-pcard-body">
        <h3 className="tt-pcard-title">{card.title}</h3>
        <p className="tt-pcard-creator">{card.creator}</p>
      </div>

      <footer className="tt-pcard-foot">{modeFooter}</footer>
    </article>
  );
}

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");

  // Custom deck filters (Precision Drop & Endless Drift)
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);

  // Range selection
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Metrical & Metaphorical Stats: Artron Energy (AE) + Shields
  const [artron, setArtron] = useState(0);
  const [shields, setShields] = useState(3);
  const [streak, setStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [vortexSurge, setVortexSurge] = useState(false);

  // Milestone Reward Popup (like Kraken / rare catch popup)
  const [milestone, setMilestone] = useState<MilestonePopup | null>(null);

  // Wren guide state & popup dialog
  const [wrenText, setWrenText] = useState(
    "The Time Vortex is open. Lock each cultural artefact onto the timeline — tighter windows harvest more Artron Energy."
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
    setHits(0);
    setLastPlacedId(null);
    setLastLinkCard(null);
    setMilestone(null);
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
          ? `Daily Vortex (${todayKey()}): 10 shared artefacts today. Narrow your window for 4× Artron Energy!`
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

  /* --------------------------------------------------------------------------- Commit Placement */
  const commitDrop = () => {
    if (!currentCard) return;
    const { topYear, bottomYear } = getBounds(rangeStart, rangeEnd);
    const isHit = currentCard.year <= topYear && currentCard.year >= bottomYear;

    let nextArtron = artron;
    let nextShields = shields;
    let nextStreak = streak;

    if (isHit) {
      const reward = calcArtronReward(bottomYear, topYear, streak);
      nextStreak = streak + 1;
      let bonusAe = 0;

      // Trigger Vortex Surge + Rare Milestone Popup on Pinpoint Lock or 3x Streak!
      if (reward.isPinpoint) {
        bonusAe = 150;
        setMilestone({
          title: "BLUE BOX SIGHTING!",
          subtitle: `Pinpoint temporal lock (${reward.span}-year window) on "${currentCard.title}" (${currentCard.year}).`,
          bonusAe,
          creature: "tardis",
        });
      } else if (nextStreak > 0 && nextStreak % 3 === 0) {
        bonusAe = 100;
        setMilestone({
          title: "CHRONOVORE TAMED!",
          subtitle: `${nextStreak}× consecutive timeline locks stabilized the vortex!`,
          bonusAe,
          creature: "chronovore",
        });
      }

      nextArtron = artron + reward.ae + bonusAe;
      setArtron(nextArtron);
      setStreak(nextStreak);
      setHits((h) => h + 1);
      setWrenMood("happy");
      setVortexSurge(true);
      setTimeout(() => setVortexSurge(false), 700);

      setWrenText(
        `Locked! "${currentCard.title}" (${currentCard.year}) fits inside ${bottomYear}–${topYear}. ${reward.badge} → +${reward.ae + bonusAe} AE!`
      );
    } else {
      nextStreak = 0;
      nextShields = shields - 1;
      setStreak(0);
      setShields(nextShields);
      setWrenMood("worried");
      setWrenText(
        `Temporal Paradox! "${currentCard.title}" is from ${currentCard.year}, outside ${bottomYear}–${topYear}. −1 Shield.`
      );
    }

    setWrenUnread(true);
    setLastLinkCard(currentCard);

    if (nextShields <= 0) {
      finishRun(nextArtron);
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

    const nextAnchors = [...anchors, currentCard].sort((a, b) => b.year - a.year);
    const [nextCard, ...restQueue] = queue;

    if (!nextCard) {
      setAnchors(nextAnchors);
      finishRun(nextArtron);
      return;
    }

    setAnchors(nextAnchors);
    setLastPlacedId(currentCard.id);
    setCurrentCard(nextCard);
    setQueue(restQueue);

    const newSlots = nextAnchors.length + 1;
    const insertedAt = nextAnchors.findIndex((c) => c.id === currentCard.id);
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
  const rewardPreview = calcArtronReward(bottomYear, topYear, streak);

  return (
    <div
      className={`tt-shell ${pixelTitle.variable} ${pixelUi.variable} ${reading.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Doctor Who Style Swirling Time Vortex Backdrop */}
      <TimeVortexBackdrop surge={vortexSurge} />

      {/* Floating Absolute Wren Button (top-right, gleams periodically, opens popup) */}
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

      {/* Milestone Reward Popup (Blue Box / Chronovore catch celebration) */}
      {milestone && (
        <div className="tt-milestone-overlay" role="dialog" aria-modal="true" aria-labelledby="tt-ms-title">
          <div className="tt-milestone-card">
            <div className="tt-milestone-art">
              <AnomalyBadgeArt creature={milestone.creature} />
            </div>
            <span className="tt-milestone-tag">TEMPORAL ANOMALY CAPTURED</span>
            <h3 id="tt-ms-title">{milestone.title}</h3>
            <p>{milestone.subtitle}</p>
            <div className="tt-milestone-score">+{milestone.bonusAe} ARTRON ENERGY</div>
            <button type="button" className="tt-px-btn is-teal-btn" onClick={() => setMilestone(null)}>
              CONTINUE JOURNEY ▶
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
          <strong>CHRONOMETER RULES:</strong>
          <ul>
            <li>Tap any gap on the timeline ruler to aim your target window.</li>
            <li>Narrow the window (≤ 25 yrs) for 4× Artron Energy &amp; Blue Box sightings.</li>
            <li>3 Temporal Shields protect you from paradoxes.</li>
          </ul>
        </div>

        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-px-btn">CLOSE LOG</button>
        </form>
      </dialog>

      {/* Top HUD Bar (Play / Results) */}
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
              <p>Ten shared works worldwide today. Lock tight time windows to harvest maximum Artron Energy.</p>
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
              <p>Two anchors, one mystery card. Slot it before, between, or after — then reset to a fresh trio.</p>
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
              <p>Build an ever-growing chronological spine across 900 years until your three Temporal Shields fail.</p>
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

      {/* 2. PLAY SCREEN – TARDIS CONSOLE + VISUAL TIMELINE RULER */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* Pinned Top / Left: Active Mystery Card + Simple Button Console */}
          <section className="tt-active-zone" aria-label="Active mystery card">
            <PortraitTradingCard
              card={currentCard}
              showYear={false}
              modeFooter={`${MODE_LABELS[mode]} · ${rewardPreview.badge}`}
              size="normal"
            />

            <div className="tt-controls">
              <div className="tt-window-box">
                <span>CHRONOMETER LOCK</span>
                <strong>
                  {bottomYear} – {topYear}
                </strong>
                <em className="is-teal">+{rewardPreview.ae} AE ON LOCK</em>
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

          {/* Bottom / Right: True Visual Timeline Spine with Century Ruler */}
          <section className="tt-shaft" aria-label="Chronological timeline ruler, newest at top">
            <div className="tt-shaft-head">
              <span>▲ PRESENT (2026)</span>
              <span>TAP RULER GAP TO AIM</span>
            </div>

            <div className="tt-ruler-track">
              {Array.from({ length: slotCount }).map((_, idx) => {
                const isSelected = idx >= rangeStart && idx <= rangeEnd;
                const anchorBelow = anchors[idx];
                const { topYear: sTop, bottomYear: sBot } = getBounds(idx, idx);

                return (
                  <div key={idx} className="tt-ruler-row">
                    {/* Left Century/Year Tick Axis (just like depth meters in a dive!) */}
                    <div className={`tt-axis-col${isSelected ? " is-aimed" : ""}`} aria-hidden="true">
                      <span className="tt-axis-tick" />
                      <span className="tt-axis-year">{anchorBelow ? anchorBelow.year : "1100"}</span>
                    </div>

                    {/* Right Slot + Anchor Card */}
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
                        <div className="tt-anchor-wrap">
                          <PortraitTradingCard
                            card={anchorBelow}
                            showYear={true}
                            size="timeline"
                            highlight={lastPlacedId === anchorBelow.id}
                            modeFooter={`${MODE_LABELS[mode]} · LOCKED`}
                          />
                        </div>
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
              <span>ARTEFACTS LOCKED</span>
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

/* --------------------------------------------------------------------------- Time Vortex & Timeline Ruler Styles */
const STYLES = `
.tt-shell {
  --brass: #d9a441;
  --brass-d: #7a5212;
  --brass-l: #ffe2a0;
  --teal: #5ec4b6;
  --teal-d: #236b61;
  --tardis: #2563eb;
  --paper: #f8eed8;
  --ink: #17130d;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3eee2;
  background: #060919;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 700px;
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

/* Ambient drifting time motes (like fish in the ocean dive) */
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

/* ---------------- Milestone Reward Popup (Blue Box / Chronovore) ---------------- */
.tt-milestone-overlay {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: rgba(4, 6, 16, 0.78);
  display: grid;
  place-items: center;
  padding: 16px;
}
.tt-milestone-card {
  width: min(360px, 92vw);
  padding: 18px;
  text-align: center;
  background: #0f172a;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  box-shadow:
    0 0 0 3px #050814,
    0 0 0 6px var(--teal),
    0 18px 40px rgba(0, 0, 0, 0.85);
}
.tt-milestone-art {
  width: 76px;
  height: 76px;
  border: 2px solid var(--brass);
  background: #050814;
}
.tt-milestone-art svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-milestone-tag { font: 700 10px/1 var(--tt-ui), monospace; color: var(--teal); letter-spacing: 0.08em; }
.tt-milestone-card h3 { margin: 0; font: 400 15px/1.3 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-milestone-card p { margin: 0; font-size: 13.5px; color: #cbd5e1; line-height: 1.4; }
.tt-milestone-score {
  padding: 6px 12px;
  background: rgba(94, 196, 182, 0.16);
  border: 1px solid var(--teal);
  font: 700 13px/1 var(--tt-ui), monospace;
  color: var(--teal);
}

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
  padding: 12px 10px;
  background: var(--teal);
  box-shadow:
    inset 0 2px 0 #9ef0e4,
    inset 0 -3px 0 var(--teal-d),
    0 3px 0 #091e1b;
}
.tt-px-btn.is-sm { padding: 8px 8px; font-size: 11px; }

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

/* ---------------- Vertical Portrait Trading Cards ---------------- */
.tt-pcard {
  --k: #334155;
  display: flex;
  flex-direction: column;
  background: var(--paper);
  color: var(--ink);
  box-shadow:
    inset 0 0 0 2px #e5d2a3,
    0 0 0 2px var(--brass),
    0 6px 0 rgba(0, 0, 0, 0.55);
}
.tt-pcard.k-book { --k: #7a1f2b; }
.tt-pcard.k-art { --k: #9c6814; }
.tt-pcard.k-music { --k: #1f4a7a; }
.tt-pcard.k-stage { --k: #5a1a4a; }
.tt-pcard.k-film { --k: #2a2e34; }

.tt-pcard-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 5px 7px; background: #efe0be; border-bottom: 2px solid rgba(122, 82, 18, 0.25);
}
.tt-pcard-kind {
  padding: 2px 5px; font: 700 9.5px/1 var(--tt-ui), monospace;
  text-transform: uppercase; color: #fff; background: var(--k);
}
.tt-pcard-year {
  font: 700 12px/1 var(--tt-ui), monospace; padding: 2px 5px;
  background: #e3c47a; color: #3b2404;
}
.tt-pcard-year.is-mystery { background: #1e293b; color: var(--brass-l); }

.tt-pcard-art { background: #111827; border-bottom: 3px solid var(--k); }
.tt-pcard-art svg { display: block; width: 100%; aspect-ratio: 48/30; height: auto; image-rendering: pixelated; }

.tt-pcard-body { padding: 7px 8px; display: flex; flex-direction: column; gap: 3px; flex: 1; }
.tt-pcard-title { margin: 0; font-weight: 700; font-size: 14px; line-height: 1.2; }
.tt-pcard-creator { margin: 0; font-size: 12px; color: #574836; }

.tt-pcard-foot {
  padding: 4px 6px;
  background: #171e36;
  color: var(--brass-l);
  font: 700 9.5px/1.2 var(--tt-ui), monospace;
  text-transform: uppercase;
  text-align: center;
  border-top: 2px solid var(--brass);
}
.tt-pcard.is-highlight {
  box-shadow: 0 0 0 3px var(--teal), 0 8px 20px rgba(94, 196, 182, 0.5);
}

.tt-anchor-wrap { display: flex; justify-content: center; }
.tt-pcard.is-timeline { width: 192px; }

/* ---------------- Play Layout & True Visual Timeline Ruler ---------------- */
.tt-play {
  display: grid;
  grid-template-columns: 230px 1fr;
  gap: 14px;
  flex: 1;
  min-height: 0;
}
.tt-active-zone { display: flex; flex-direction: column; gap: 10px; }
.tt-controls {
  padding: 10px;
  background: rgba(13, 20, 44, 0.92);
  box-shadow: inset 0 0 0 2px var(--teal-d);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tt-window-box { display: flex; flex-direction: column; gap: 2px; }
.tt-window-box span { font: 700 9.5px/1 var(--tt-ui), monospace; color: #94a3b8; }
.tt-window-box strong { font: 700 16px/1.2 var(--tt-ui), monospace; color: var(--brass-l); }
.tt-window-box em { font: 700 11px/1 var(--tt-ui), monospace; font-style: normal; }
.tt-range-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

.tt-shaft {
  background: rgba(6, 10, 24, 0.8);
  box-shadow: inset 0 0 0 2px #2a3766;
  overflow-y: auto;
  max-height: 550px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tt-shaft-head, .tt-shaft-foot {
  display: flex; justify-content: space-between;
  font: 700 10px/1 var(--tt-ui), monospace; color: #94a3b8;
}

/* Visual Timeline Ruler Spine (Century ticks along the left edge) */
.tt-ruler-track { display: flex; flex-direction: column; }
.tt-ruler-row {
  display: grid;
  grid-template-columns: 54px 1fr;
  gap: 10px;
  align-items: stretch;
}
.tt-axis-col {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-end;
  padding-right: 10px;
  border-right: 3px solid var(--brass-d);
}
.tt-axis-col.is-aimed {
  border-right-color: var(--teal);
  background: linear-gradient(90deg, transparent, rgba(94, 196, 182, 0.16));
}
.tt-axis-tick {
  position: absolute;
  right: -3px;
  bottom: 12px;
  width: 10px;
  height: 3px;
  background: var(--brass);
}
.tt-axis-year {
  font: 700 11px/1 var(--tt-ui), monospace;
  color: var(--brass-l);
  padding-bottom: 8px;
}

.tt-ruler-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px 0;
}

.tt-slot-btn {
  padding: 9px 10px;
  cursor: pointer;
  border: 2px dashed rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  font: 700 11px/1.2 var(--tt-ui), monospace;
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
    grid-template-columns: 152px 1fr;
    gap: 8px;
    align-items: stretch;
  }
  .tt-active-zone .tt-pcard-body { padding: 5px 6px; }
  .tt-active-zone .tt-pcard-title { font-size: 12.5px; }
  .tt-active-zone .tt-pcard-creator { font-size: 11px; }
  .tt-active-zone .tt-pcard-foot { font-size: 8.5px; padding: 3px 4px; }

  .tt-controls { justify-content: space-between; padding: 8px; }
  .tt-ruler-row { grid-template-columns: 44px 1fr; gap: 6px; }
  .tt-axis-year { font-size: 10px; }
  .tt-pcard.is-timeline { width: 164px; }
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