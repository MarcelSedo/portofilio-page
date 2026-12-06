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

const STORAGE_KEY = "time-traveller-pixel-v2";
const KIND_ORDER: Kind[] = ["book", "art", "music", "stage", "film"];

const MODE_LABELS: Record<Mode, string> = {
  daily: "DAILY DIVE",
  precision: "PRECISION DROP",
  endless: "ENDLESS ORBIT",
};

/* --------------------------------------------------------------------------- Seeded RNG for Daily Dive */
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

/* --------------------------------------------------------------------------- Depth & Risk Calculation */
function calcDiveReward(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  let multiplier = 1;
  let badge = "SAFE (1X)";
  if (span <= 20) {
    multiplier = 4;
    badge = "PINPOINT (4X)";
  } else if (span <= 60) {
    multiplier = 2.5;
    badge = "BOLD (2.5X)";
  } else if (span <= 160) {
    multiplier = 1.5;
    badge = "STEADY (1.5X)";
  }
  const baseMeters = 50;
  const streakBonus = Math.min(streak * 10, 50);
  const meters = Math.round((baseMeters + streakBonus) * multiplier);
  return { meters, multiplier, badge, span };
}

/* --------------------------------------------------------------------------- Pixel-Art Solar System Backdrop */
export const SolarSystemBackdrop = memo(function SolarSystemBackdrop() {
  return (
    <div className="tt-cosmos" aria-hidden="true">
      <div className="tt-stars-sm" />
      <div className="tt-stars-lg" />
      <div className="tt-solar">
        {/* Chunky Pixel Sun */}
        <div className="tt-px-sun" />

        {/* Orbit 1: Pixel Mercury/Moon */}
        <div className="tt-orbit o-1">
          <span className="tt-px-planet p-mercury" />
        </div>

        {/* Orbit 2: Pixel Earth */}
        <div className="tt-orbit o-2">
          <span className="tt-px-planet p-earth" />
        </div>

        {/* Orbit 3: Pixel Mars */}
        <div className="tt-orbit o-3">
          <span className="tt-px-planet p-mars" />
        </div>

        {/* Orbit 4: Pixel Ringed Saturn */}
        <div className="tt-orbit o-4">
          <span className="tt-px-planet p-saturn" />
        </div>
      </div>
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

/* Custom 48x30 Pixel Art Headers for Start Screen Mode Cards */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  if (mode === "daily") {
    // Bathysphere descending into cosmic deep with glowing beacon
    return (
      <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
        <rect width="48" height="10" fill="#0d1b3e" />
        <rect y="10" width="48" height="10" fill="#09122b" />
        <rect y="20" width="48" height="10" fill="#050918" />
        {/* Stars */}
        <rect x="6" y="4" width="1" height="1" fill="#ffe2a0" />
        <rect x="38" y="6" width="1" height="1" fill="#5ec4b6" />
        <rect x="12" y="15" width="1" height="1" fill="#ffffff" />
        <rect x="41" y="22" width="1" height="1" fill="#ffe2a0" />
        {/* Vertical dive beam */}
        <rect x="23" y="0" width="2" height="30" fill="#5ec4b644" />
        {/* Pixel Bathysphere / Capsule */}
        <rect x="20" y="9" width="8" height="2" fill="#d9a441" />
        <rect x="18" y="11" width="12" height="8" fill="#d9a441" />
        <rect x="20" y="19" width="8" height="2" fill="#7a5212" />
        <rect x="21" y="13" width="6" height="4" fill="#1e293b" />
        <rect x="22" y="14" width="4" height="2" fill="#5ec4b6" />
        {/* Spotlight cone down */}
        <rect x="21" y="21" width="6" height="2" fill="#ffe2a066" />
        <rect x="19" y="23" width="10" height="3" fill="#ffe2a033" />
        <rect x="17" y="26" width="14" height="4" fill="#ffe2a01a" />
      </svg>
    );
  }
  if (mode === "precision") {
    // Two brass anchors flanking a glowing target slot
    return (
      <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
        <rect width="48" height="30" fill="#131026" />
        <rect x="0" y="14" width="48" height="2" fill="#2e264f" />
        {/* Left Anchor Card */}
        <rect x="4" y="6" width="10" height="18" fill="#f8eed8" />
        <rect x="4" y="6" width="10" height="3" fill="#7a1f2b" />
        <rect x="6" y="11" width="6" height="4" fill="#d9a441" />
        {/* Right Anchor Card */}
        <rect x="34" y="6" width="10" height="18" fill="#f8eed8" />
        <rect x="34" y="6" width="10" height="3" fill="#1f4a7a" />
        <rect x="36" y="11" width="6" height="4" fill="#d9a441" />
        {/* Center Target Crosshair */}
        <rect x="18" y="5" width="12" height="20" fill="#5ec4b622" />
        <rect x="18" y="5" width="12" height="1" fill="#5ec4b6" />
        <rect x="18" y="24" width="12" height="1" fill="#5ec4b6" />
        <rect x="23" y="9" width="2" height="12" fill="#ffe2a0" />
        <rect x="20" y="14" width="8" height="2" fill="#ffe2a0" />
      </svg>
    );
  }
  // Endless Orbit: Spiral galaxy / endless ring of cards
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true" shapeRendering="crispEdges">
      <rect width="48" height="30" fill="#091526" />
      {/* Planet & Rings */}
      <rect x="18" y="9" width="12" height="12" fill="#38bdf8" />
      <rect x="20" y="11" width="4" height="3" fill="#7ae582" />
      <rect x="25" y="15" width="3" height="3" fill="#7ae582" />
      <rect x="10" y="14" width="28" height="2" fill="#ffe2a0aa" />
      <rect x="13" y="12" width="22" height="1" fill="#d9a44188" />
      <rect x="13" y="17" width="22" height="1" fill="#d9a44188" />
      {/* Orbiting stars */}
      <rect x="7" y="6" width="2" height="2" fill="#ffe2a0" />
      <rect x="39" y="22" width="2" height="2" fill="#5ec4b6" />
      <rect x="36" y="5" width="1" height="1" fill="#ffffff" />
      <rect x="9" y="24" width="1" height="1" fill="#ffffff" />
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

  // Custom mode filters (only applied to Precision Drop & Endless Orbit)
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards
  const [anchors, setAnchors] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);

  // Range selection
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Stats
  const [depth, setDepth] = useState(0);
  const [oxygen, setOxygen] = useState(3);
  const [streak, setStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);

  // Wren guide state & popup dialog
  const [wrenText, setWrenText] = useState(
    "Welcome aboard, traveller. Select an expedition below — narrow your time window to plunge deeper into British cultural history."
  );
  const [wrenMood, setWrenMood] = useState<Mood>("calm");
  const [wrenUnread, setWrenUnread] = useState(false);
  const wrenDialogRef = useRef<HTMLDialogElement>(null);

  // Saved personal bests
  const [bestDepth, setBestDepth] = useState<Partial<Record<Mode, number>>>({});
  const [dailyDone, setDailyDone] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (raw.bestDepth) setBestDepth(raw.bestDepth);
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
    // Daily Dive uses all classics worldwide on a fixed daily seed (no user filter clutter)
    const pool =
      selectedMode === "daily"
        ? cards.filter((c) => c.fame >= CLASSIC_FAME)
        : cards.filter((c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME));

    if (pool.length < 4) return;

    const rnd = selectedMode === "daily" ? seededRng(`uk-culture-dive-${todayKey()}`) : Math.random;
    const shuffled = shuffleWith(pool, rnd);

    setMode(selectedMode);
    setDepth(0);
    setOxygen(3);
    setStreak(0);
    setHits(0);
    setLastPlacedId(null);
    setLastLinkCard(null);
    setWrenMood("calm");

    if (selectedMode === "precision") {
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1);
      setRangeEnd(1);
      setWrenText("Precision Drop: Slot the mystery card relative to these two anchors. Each hit deals a fresh trio!");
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
          ? `Daily Dive (${todayKey()}): 10 shared works today. Narrow your window for bonus depth!`
          : "Endless Orbit: Plunge as deep as you can before your 3 oxygen cells run out."
      );
    }

    setWrenUnread(true);
    setScreen("play");
  };

  /* --------------------------------------------------------------------------- Interval Bounds */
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

    let nextDepth = depth;
    let nextOxygen = oxygen;
    let nextStreak = streak;

    if (isHit) {
      const reward = calcDiveReward(bottomYear, topYear, streak);
      nextDepth = depth + reward.meters;
      nextStreak = streak + 1;
      setDepth(nextDepth);
      setStreak(nextStreak);
      setHits((h) => h + 1);
      setWrenMood("happy");
      setWrenText(
        `Spot on! "${currentCard.title}" (${currentCard.year}) fits inside ${bottomYear}–${topYear}. ${reward.badge} → +${reward.meters} m!`
      );
    } else {
      nextStreak = 0;
      nextOxygen = oxygen - 1;
      setStreak(0);
      setOxygen(nextOxygen);
      setWrenMood("worried");
      setWrenText(
        `Off course! "${currentCard.title}" dates from ${currentCard.year}, outside ${bottomYear}–${topYear}. −1 Oxygen cell.`
      );
    }

    setWrenUnread(true);
    setLastLinkCard(currentCard);

    if (nextOxygen <= 0) {
      finishRun(nextDepth);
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
      finishRun(nextDepth);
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

  const finishRun = (finalDepth: number) => {
    const prev = bestDepth[mode] ?? 0;
    const updated = { ...bestDepth, [mode]: Math.max(prev, finalDepth) };
    setBestDepth(updated);
    if (mode === "daily") setDailyDone(true);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestDepth: updated,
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
  const rewardPreview = calcDiveReward(bottomYear, topYear, streak);

  return (
    <div
      className={`tt-shell ${pixelTitle.variable} ${pixelUi.variable} ${reading.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Large Animated Pixel-Art Solar System Backdrop */}
      <SolarSystemBackdrop />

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
            <p className="tt-dialog-role">Temporal Field Log</p>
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
          <strong>HOW TO PLAY:</strong>
          <ul>
            <li>Aim between historical anchor cards on the timeline.</li>
            <li>Narrow your target window for up to 4× depth bonus.</li>
            <li>Missing the window costs 1 of your 3 Oxygen cells.</li>
          </ul>
        </div>

        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-px-btn">CLOSE LOG</button>
        </form>
      </dialog>

      {/* Top Navigation Bar (shown during gameplay / game over) */}
      {screen !== "menu" && (
        <header className="tt-bar">
          <div className="tt-bar-title">✦ TIME TRAVELLER</div>

          {screen === "play" && (
            <dl className="tt-hud">
              <div className="tt-stat">
                <dt>DEPTH</dt>
                <dd className="is-teal">{depth}M</dd>
              </div>
              <div className="tt-stat">
                <dt>STREAK</dt>
                <dd>{streak}X</dd>
              </div>
              <div className="tt-stat">
                <dt>O2</dt>
                <dd className="tt-o2" aria-label={`${oxygen} of 3 remaining`}>
                  {"■".repeat(oxygen) + "□".repeat(3 - oxygen)}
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

          <button type="button" className="tt-px-btn is-ghost" onClick={() => setScreen("menu")}>
            MODES
          </button>
        </header>
      )}

      {/* 1. START SCREEN – CENTERED PIXEL HEADER & MODE CARDS WITH ART */}
      {screen === "menu" && (
        <main className="tt-menu">
          <header className="tt-hero">
            <h1 className="tt-main-title">✦ TIME TRAVELLER</h1>
            <p className="tt-archive-sub">British Cultural Archive · 1136–2023</p>
            <p className="tt-hero-tagline">Plunge Through Nine Centuries of British Culture</p>
          </header>

          {/* 3 Mode Cards with Pixel Illustrations */}
          <div className="tt-modes">
            {/* Daily Dive (Pure global challenge, no filter clutter) */}
            <article className="tt-mode-card is-featured">
              <div className="tt-mode-art">
                <ModeArt mode="daily" />
              </div>
              <span className="tt-mode-tag">GLOBAL SEED · {todayKey()}</span>
              <h2>DAILY DIVE</h2>
              <p>Ten shared works worldwide today. Narrow your window between anchors to multiply your depth.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("daily")}>
                  {dailyDone ? "REPLAY DAILY ▶" : "START DIVE ▶"}
                </button>
                <span className="tt-best">BEST: {bestDepth.daily ?? 0}M</span>
              </div>
            </article>

            {/* Precision Drop */}
            <article className="tt-mode-card">
              <div className="tt-mode-art">
                <ModeArt mode="precision" />
              </div>
              <span className="tt-mode-tag">1-BETWEEN-2 · INSTANT RESET</span>
              <h2>PRECISION DROP</h2>
              <p>Two anchors, one mystery card. Slot it before, between, or after — then reset to a fresh trio.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("precision")}>
                  PLAY DROP ▶
                </button>
                <span className="tt-best">BEST: {bestDepth.precision ?? 0}M</span>
              </div>
            </article>

            {/* Endless Orbit */}
            <article className="tt-mode-card">
              <div className="tt-mode-art">
                <ModeArt mode="endless" />
              </div>
              <span className="tt-mode-tag">SURVIVAL RUN</span>
              <h2>ENDLESS ORBIT</h2>
              <p>Build an ever-growing vertical timeline across 900 years until your three oxygen cells run dry.</p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-px-btn" onClick={() => startGame("endless")}>
                  LAUNCH ▶
                </button>
                <span className="tt-best">BEST: {bestDepth.endless ?? 0}M</span>
              </div>
            </article>
          </div>

          {/* Custom Deck Filters (Applies to Precision Drop & Endless Orbit) */}
          <section className="tt-custom-deck" aria-label="Custom expedition deck settings">
            <div className="tt-custom-head">
              <span>CUSTOM DECK (PRECISION DROP &amp; ENDLESS ORBIT)</span>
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
                  {k === "mixed" ? "All Works (603)" : KINDS[k].plural}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* 2. PLAY SCREEN – MOBILE TOP-TO-BOTTOM WITH PORTRAIT TRADING CARDS */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* Pinned Top / Left: Portrait Active Card + Controls */}
          <section className="tt-active-zone" aria-label="Active mystery card">
            <PortraitTradingCard
              card={currentCard}
              showYear={false}
              modeFooter={`${MODE_LABELS[mode]} · ${rewardPreview.badge}`}
              size="normal"
            />

            <div className="tt-controls">
              <div className="tt-window-box">
                <span>TARGET WINDOW</span>
                <strong>
                  {bottomYear}–{topYear}
                </strong>
                <em className="is-teal">+{rewardPreview.meters}M ON HIT</em>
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
                DROP HERE ▼
              </button>
            </div>
          </section>

          {/* Bottom / Right: Vertical Timeline with Portrait Cards */}
          <section className="tt-shaft" aria-label="Chronological timeline, newest at top">
            <div className="tt-shaft-head">
              <span>▲ 2026</span>
              <span>TAP GAP TO AIM</span>
            </div>

            <div className="tt-track">
              {Array.from({ length: slotCount }).map((_, idx) => {
                const isSelected = idx >= rangeStart && idx <= rangeEnd;
                const anchorBelow = anchors[idx];
                const { topYear: sTop, bottomYear: sBot } = getBounds(idx, idx);

                return (
                  <div key={idx} className="tt-node">
                    <button
                      type="button"
                      className={`tt-slot-btn${isSelected ? " is-selected" : ""}`}
                      onClick={() => selectSlot(idx)}
                      aria-pressed={isSelected}
                    >
                      {isSelected ? `▶ DROP ZONE: ${sBot}–${sTop} ◀` : `+ AIM HERE (${sBot}–${sTop})`}
                    </button>

                    {anchorBelow && (
                      <div className="tt-anchor-wrap">
                        <PortraitTradingCard
                          card={anchorBelow}
                          showYear={true}
                          size="timeline"
                          highlight={lastPlacedId === anchorBelow.id}
                          modeFooter={`${MODE_LABELS[mode]} · ARCHIVED`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="tt-shaft-foot">▼ 1100 AD</div>
            </div>
          </section>
        </main>
      )}

      {/* 3. RESULTS SCREEN */}
      {screen === "over" && (
        <section className="tt-over">
          <h2>EXPEDITION COMPLETE</h2>
          <p className="tt-over-sub">{wrenText}</p>
          <div className="tt-over-grid">
            <div>
              <span>FINAL DEPTH</span>
              <strong>{depth}M</strong>
            </div>
            <div>
              <span>CARDS PLACED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>BEST ({MODE_LABELS[mode]})</span>
              <strong>{bestDepth[mode] ?? depth}M</strong>
            </div>
          </div>
          <div className="tt-actions">
            <button type="button" className="tt-px-btn" onClick={() => startGame(mode)}>
              PLAY AGAIN ▶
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

/* --------------------------------------------------------------------------- Pixel-Art & Space Styles */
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
  background: #050814;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 700px;
  position: relative;
  overflow: hidden;
  /* Stepped pixel outer frame */
  box-shadow:
    0 0 0 3px #1c100a,
    0 0 0 6px var(--brass-d),
    0 0 0 9px #0b0f22,
    0 24px 60px rgba(0, 0, 0, 0.85);
}
.tt-shell * { box-sizing: border-box; }
.is-teal { color: var(--teal) !important; }

/* ---------------- Large Animated Pixel-Art Solar System ---------------- */
.tt-cosmos {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  background: radial-gradient(circle at 50% 45%, #121c42 0%, #080d22 60%, #03050d 100%);
}
.tt-stars-sm, .tt-stars-lg {
  position: absolute;
  inset: -40%;
  image-rendering: pixelated;
}
.tt-stars-sm {
  background-image:
    linear-gradient(#ffffff 2px, transparent 2px),
    linear-gradient(90deg, #ffffff 2px, transparent 2px);
  background-size: 64px 64px;
  opacity: 0.14;
}
.tt-stars-lg {
  background-image:
    radial-gradient(2px 2px at 14px 22px, #ffe2a0 99%, transparent),
    radial-gradient(3px 3px at 88px 64px, #5ec4b6 99%, transparent),
    radial-gradient(2px 2px at 140px 110px, #ffffff 99%, transparent);
  background-size: 160px 160px;
  opacity: 0.65;
}
.tt-solar {
  position: absolute;
  top: 52%;
  left: 50%;
  width: 760px;
  height: 760px;
  transform: translate(-50%, -50%);
  opacity: 0.65;
}
.tt-px-sun {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 56px;
  height: 56px;
  margin: -28px 0 0 -28px;
  background: #f59e0b;
  box-shadow:
    inset 6px 6px 0 #fef08a,
    inset -6px -6px 0 #b45309,
    0 0 0 6px rgba(245, 158, 11, 0.35),
    0 0 0 14px rgba(245, 158, 11, 0.15);
}
.tt-orbit {
  position: absolute;
  top: 50%;
  left: 50%;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.14);
}
.o-1 { width: 170px; height: 170px; margin: -85px 0 0 -85px; animation: tt-spin 20s linear infinite; }
.o-2 { width: 310px; height: 310px; margin: -155px 0 0 -155px; animation: tt-spin 36s linear infinite; }
.o-3 { width: 470px; height: 470px; margin: -235px 0 0 -235px; animation: tt-spin 56s linear infinite; }
.o-4 { width: 650px; height: 650px; margin: -325px 0 0 -325px; animation: tt-spin 84s linear infinite; }

.tt-px-planet {
  position: absolute;
  left: 50%;
  image-rendering: pixelated;
}
.p-mercury {
  width: 14px; height: 14px; top: -7px; margin-left: -7px;
  background: #94a3b8;
  box-shadow: inset 3px 3px 0 #e2e8f0, inset -3px -3px 0 #475569;
}
.p-earth {
  width: 24px; height: 24px; top: -12px; margin-left: -12px;
  background: #0284c7;
  box-shadow: inset 5px 4px 0 #4ade80, inset -4px -5px 0 #1e3a8a, 0 0 0 3px rgba(56, 189, 248, 0.3);
}
.p-mars {
  width: 18px; height: 18px; top: -9px; margin-left: -9px;
  background: #dc2626;
  box-shadow: inset 4px 4px 0 #fca5a5, inset -4px -4px 0 #7f1d1d;
}
.p-saturn {
  width: 28px; height: 28px; top: -14px; margin-left: -14px;
  background: #eab308;
  box-shadow: inset 5px 5px 0 #fef08a, inset -5px -5px 0 #854d0e;
}
.p-saturn::after {
  content: "";
  position: absolute;
  left: -12px;
  top: 10px;
  width: 52px;
  height: 6px;
  background: rgba(254, 240, 138, 0.75);
  box-shadow: 0 3px 0 rgba(217, 164, 65, 0.45);
  transform: rotate(-18deg);
}

@media (prefers-reduced-motion: no-preference) {
  .tt-stars-lg { animation: tt-drift 80s linear infinite; }
}
@media (prefers-reduced-motion: reduce) {
  .tt-orbit, .tt-stars-lg { animation: none !important; }
}
@keyframes tt-spin { to { transform: rotate(360deg); } }
@keyframes tt-drift { to { transform: translate(80px, 80px); } }

/* ---------------- Floating Absolute Wren Button with Gleam & Shadow ---------------- */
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
.tt-wren-tag {
  font: 700 9px/1 var(--tt-ui), monospace;
  color: var(--brass-l);
  letter-spacing: 0.06em;
}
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
/* Periodic gleam sweep */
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

/* ---------------- Top Bar (Play / Results) ---------------- */
.tt-bar, .tt-menu, .tt-play, .tt-over { position: relative; z-index: 2; }
.tt-bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px;
  padding: 8px 68px 8px 12px; /* Right padding keeps clear of floating Wren FAB */
  background: rgba(10, 15, 34, 0.88);
  box-shadow: inset 0 0 0 2px var(--brass-d);
}
.tt-bar-title { font: 400 13px/1.2 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-hud { display: flex; gap: 14px; margin: 0; }
.tt-stat dt { font: 700 9.5px/1 var(--tt-ui), monospace; color: #94a3b8; }
.tt-stat dd { margin: 2px 0 0; font: 700 14px/1 var(--tt-ui), monospace; }
.tt-o2 { color: var(--teal); letter-spacing: 2px; }

/* ---------------- Start Screen (Centered Pixel Header & Illustrated Mode Cards) ---------------- */
.tt-menu { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.tt-hero {
  text-align: center;
  padding: 14px 56px 6px; /* Side padding clears Wren FAB */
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
.tt-mode-art {
  border: 2px solid var(--brass-d);
  background: #050814;
}
.tt-mode-art svg { display: block; width: 100%; aspect-ratio: 48/30; height: auto; image-rendering: pixelated; }
.tt-mode-tag { font: 700 10px/1 var(--tt-ui), monospace; color: var(--teal); letter-spacing: 0.06em; }
.tt-mode-card h2 { margin: 0; font: 400 14px/1.3 var(--tt-pixel), monospace; color: var(--brass-l); }
.tt-mode-card p { margin: 0; font-size: 13.5px; line-height: 1.4; color: #cbd5e1; flex: 1; }
.tt-mode-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.tt-best { font: 700 11px/1 var(--tt-ui), monospace; color: var(--brass-l); }

/* Custom Deck Filter Panel */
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

/* Timeline portrait card sizing */
.tt-anchor-wrap { display: flex; justify-content: center; }
.tt-pcard.is-timeline { width: 200px; }

/* ---------------- Play Layout (Desktop 2-Col, Mobile Top-to-Bottom Sticky) ---------------- */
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
  background: rgba(13, 20, 44, 0.9);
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
  background: rgba(6, 10, 24, 0.78);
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
.tt-track { display: flex; flex-direction: column; gap: 8px; }
.tt-node { display: flex; flex-direction: column; gap: 8px; }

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
  /* Pinned Top: Portrait Active Card + Controls Side-by-Side */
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
  .tt-pcard.is-timeline { width: 168px; }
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