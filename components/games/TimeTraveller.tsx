"use client";

import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import {
  memo,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLASSIC_FAME, KINDS, cards, sourceUrl, type CultureCard, type Kind } from "@/content/games/britain";
import { cardArt } from "./cardArt";
import type { Motif } from "./poster";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--tt-display", display: "swap" });
const reading = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--tt-text", display: "swap" });

type Card = CultureCard;
type Mode = "daily" | "precision" | "endless";
type Screen = "menu" | "play" | "over";
type DeckKind = "mixed" | Kind;
type Mood = "calm" | "happy" | "worried";

const STORAGE_KEY = "time-traveller-cosmos-v1";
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
  let badge = "Safe Orbit (1×)";
  if (span <= 20) {
    multiplier = 4;
    badge = "Pinpoint Jump (4×)";
  } else if (span <= 60) {
    multiplier = 2.5;
    badge = "Bold Jump (2.5×)";
  } else if (span <= 160) {
    multiplier = 1.5;
    badge = "Steady Jump (1.5×)";
  }
  const baseMeters = 50;
  const streakBonus = Math.min(streak * 10, 50);
  const meters = Math.round((baseMeters + streakBonus) * multiplier);
  return { meters, multiplier, badge, span };
}

/* --------------------------------------------------------------------------- Reusable Animated Solar System Backdrop */
export const SolarSystemBackdrop = memo(function SolarSystemBackdrop() {
  return (
    <div className="tt-cosmos" aria-hidden="true">
      <div className="tt-stars-sm" />
      <div className="tt-stars-lg" />
      <div className="tt-solar">
        <div className="tt-sun" />
        <div className="tt-orbit o-1">
          <span className="tt-planet p-mercury" />
        </div>
        <div className="tt-orbit o-2">
          <span className="tt-planet p-earth" />
        </div>
        <div className="tt-orbit o-3">
          <span className="tt-planet p-mars" />
        </div>
        <div className="tt-orbit o-4">
          <span className="tt-planet p-saturn" />
        </div>
      </div>
    </div>
  );
});

/* --------------------------------------------------------------------------- Pixel Art Component */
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

/* --------------------------------------------------------------------------- Collector Card Component */
function CultureTradingCard({
  card,
  showYear,
  modeFooter,
  compact = false,
  highlight = false,
}: {
  card: Card;
  showYear: boolean;
  modeFooter: string;
  compact?: boolean;
  highlight?: boolean;
}) {
  return (
    <article className={`tt-tcard k-${card.kind}${compact ? " is-compact" : ""}${highlight ? " is-highlight" : ""}`}>
      <div className="tt-tcard-top">
        <span className="tt-tcard-kind">{KINDS[card.kind].label}</span>
        <span className={`tt-tcard-year${showYear ? "" : " is-mystery"}`}>{showYear ? card.year : "????"}</span>
      </div>

      <div className="tt-tcard-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-tcard-body">
        <h3 className="tt-tcard-title">{card.title}</h3>
        <p className="tt-tcard-creator">{card.creator}</p>
      </div>

      <footer className="tt-tcard-footer">{modeFooter}</footer>
    </article>
  );
}

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");
  const [deckKind, setDeckKind] = useState<DeckKind>("mixed");
  const [classicsOnly, setClassicsOnly] = useState(true);

  // Timeline & Cards
  const [anchors, setAnchors] = useState<Card[]>([]); // Sorted newest (top) -> oldest (bottom)
  const [queue, setQueue] = useState<Card[]>([]);
  const [currentCard, setCurrentCard] = useState<Card | null>(null);

  // Range selection ("How narrow do you dare?")
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(1);

  // Stats
  const [depth, setDepth] = useState(0);
  const [oxygen, setOxygen] = useState(3);
  const [streak, setStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [wrenText, setWrenText] = useState(
    "Welcome aboard, traveller. Select an expedition below — narrow your time window to plunge deeper into British cultural history."
  );
  const [wrenMood, setWrenMood] = useState<Mood>("calm");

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

  const getFilteredPool = () =>
    cards.filter((c) => (deckKind === "mixed" || c.kind === deckKind) && (!classicsOnly || c.fame >= CLASSIC_FAME));

  /* --------------------------------------------------------------------------- Start Expedition */
  const startGame = (selectedMode: Mode) => {
    const pool = getFilteredPool();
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
      // 1 card between 2 anchors -> resets every turn
      const pair = [shuffled[0], shuffled[1]].sort((a, b) => b.year - a.year);
      setAnchors(pair);
      setCurrentCard(shuffled[2]);
      setQueue(shuffled.slice(3));
      setRangeStart(1); // default to middle slot between the two anchors
      setRangeEnd(1);
      setWrenText("Precision Drop: Place the target card relative to these two anchors. Every round deals a fresh trio!");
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
          ? `Daily Dive (${todayKey()}): 10 cards shared worldwide today. Narrow your window for bonus depth!`
          : "Endless Orbit: How deep can you plunge before oxygen runs out?"
      );
    }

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

    setLastLinkCard(currentCard);

    // Check game over
    if (nextOxygen <= 0) {
      finishRun(nextDepth);
      return;
    }

    if (mode === "precision") {
      // Reset to a brand-new pair of anchors + 1 target card
      let pool = queue;
      if (pool.length < 3) {
        pool = shuffleWith(getFilteredPool(), Math.random);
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

    // Daily or Endless: insert card into timeline & draw next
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
    <div className={`tt-shell ${display.variable} ${reading.variable}`} onKeyDown={onKeyDown}>
      <style>{STYLES}</style>

      {/* Animated Solar System Backdrop */}
      <SolarSystemBackdrop />

      {/* Top HUD Bar */}
      <header className="tt-bar">
        <div className="tt-brand">
          <span className="tt-logo">✦ TIME TRAVELLER</span>
          <span className="tt-sub">British Cultural Archive · 1136–2023</span>
        </div>

        {screen === "play" && (
          <dl className="tt-hud">
            <div className="tt-stat">
              <dt>Depth</dt>
              <dd className="is-teal">{depth} m</dd>
            </div>
            <div className="tt-stat">
              <dt>Streak</dt>
              <dd>{streak}×</dd>
            </div>
            <div className="tt-stat">
              <dt>Oxygen</dt>
              <dd className="tt-o2" aria-label={`${oxygen} of 3 remaining`}>
                {"●".repeat(oxygen) + "○".repeat(3 - oxygen)}
              </dd>
            </div>
            {mode === "daily" && (
              <div className="tt-stat">
                <dt>Left</dt>
                <dd>{queue.length + 1}</dd>
              </div>
            )}
          </dl>
        )}

        {screen !== "menu" && (
          <button type="button" className="tt-btn tt-btn-ghost" onClick={() => setScreen("menu")}>
            Modes
          </button>
        )}
      </header>

      {/* Wren Guide Banner */}
      <section className="tt-wren" aria-label="Wren, temporal archivist">
        <div className={`tt-avatar is-${wrenMood}`} aria-hidden="true">
          🪐
        </div>
        <div className="tt-bubble">
          <p aria-live="polite">
            <strong>Wren:</strong> {wrenText}{" "}
            {lastLinkCard && (
              <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
                Source ({lastLinkCard.title}) ↗
              </a>
            )}
          </p>
        </div>
      </section>

      {/* 1. START SCREEN – EXPEDITION MODE SELECTOR */}
      {screen === "menu" && (
        <main className="tt-menu">
          <div className="tt-hero">
            <h1>Plunge Through Nine Centuries of British Culture</h1>
            <p>
              From Chaucer and Shakespeare to Bowie and Nolan. Pick your expedition mode, adjust your risk window, and
              chart the timeline.
            </p>
          </div>

          {/* Deck Filters */}
          <div className="tt-filters">
            <div className="tt-pills" role="radiogroup" aria-label="Card category">
              {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={deckKind === k}
                  className={`tt-pill${deckKind === k ? " is-active" : ""}`}
                  onClick={() => setDeckKind(k)}
                >
                  {k === "mixed" ? "All Works (603)" : KINDS[k].plural}
                </button>
              ))}
            </div>

            <label className="tt-toggle">
              <input type="checkbox" checked={classicsOnly} onChange={(e) => setClassicsOnly(e.target.checked)} />
              <span>Classics only (untick for deep cuts)</span>
            </label>
          </div>

          {/* 3 Distinct Game Modes */}
          <div className="tt-modes">
            <article className="tt-mode-card is-featured">
              <span className="tt-mode-tag">Global Seed · {todayKey()}</span>
              <h2>Daily Dive</h2>
              <p>
                Ten curated works shared by every player today. Narrow your target interval between anchors to multiply
                your depth score.
              </p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-btn" onClick={() => startGame("daily")}>
                  {dailyDone ? "Replay Daily Dive ▶" : "Start Daily Dive ▶"}
                </button>
                <span className="tt-best">Best: {bestDepth.daily ?? 0} m</span>
              </div>
            </article>

            <article className="tt-mode-card">
              <span className="tt-mode-tag">1-Between-2 · Instant Reset</span>
              <h2>Precision Drop</h2>
              <p>
                Two anchor cards, one mystery card. Slot the target before, between, or after them — then immediately
                reset to a fresh trio.
              </p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-btn" onClick={() => startGame("precision")}>
                  Play Precision Drop ▶
                </button>
                <span className="tt-best">Best: {bestDepth.precision ?? 0} m</span>
              </div>
            </article>

            <article className="tt-mode-card">
              <span className="tt-mode-tag">Survival Run</span>
              <h2>Endless Orbit</h2>
              <p>
                Build an ever-growing vertical timeline across 900 years until your three oxygen cells are depleted.
              </p>
              <div className="tt-mode-foot">
                <button type="button" className="tt-btn" onClick={() => startGame("endless")}>
                  Launch Endless ▶
                </button>
                <span className="tt-best">Best: {bestDepth.endless ?? 0} m</span>
              </div>
            </article>
          </div>
        </main>
      )}

      {/* 2. PLAY SCREEN – TOP-TO-BOTTOM MOBILE-FRIENDLY LAYOUT */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          {/* STICKY TOP / LEFT: Active Target Card + Controls */}
          <section className="tt-active-deck" aria-label="Current card to place">
            <div className="tt-active-card-wrap">
              <CultureTradingCard
                card={currentCard}
                showYear={false}
                modeFooter={`${MODE_LABELS[mode]} · ${rewardPreview.badge}`}
              />
            </div>

            <div className="tt-controls">
              <div className="tt-window-readout">
                <span>Target Window</span>
                <strong>
                  {bottomYear} – {topYear}
                </strong>
                <em className="is-teal">+{rewardPreview.meters} m on hit</em>
              </div>

              {mode !== "precision" && (
                <div className="tt-range-btns">
                  <button
                    type="button"
                    className="tt-btn tt-btn-ghost"
                    onClick={narrowWindow}
                    disabled={rangeStart === rangeEnd}
                    title="Narrow interval for higher multiplier (+)"
                  >
                    Narrow (+)
                  </button>
                  <button
                    type="button"
                    className="tt-btn tt-btn-ghost"
                    onClick={widenWindow}
                    disabled={rangeStart === 0 && rangeEnd === slotCount - 1}
                    title="Widen interval for safer drop (-)"
                  >
                    Widen (−)
                  </button>
                </div>
              )}

              <button type="button" className="tt-btn tt-btn-drop" onClick={commitDrop}>
                Drop Card Here ({bottomYear}–{topYear}) ▼
              </button>
            </div>
          </section>

          {/* BOTTOM / RIGHT: Scrollable Vertical Timeline Shaft */}
          <section className="tt-shaft" aria-label="Chronological timeline, newest at top">
            <div className="tt-shaft-head">
              <span>▲ Present Day (2026)</span>
              <span>Tap any gap to aim</span>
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
                      aria-label={`Place between ${sBot} and ${sTop}`}
                    >
                      {isSelected ? `🎯 Drop Zone: ${sBot} – ${sTop}` : `Place here (${sBot} – ${sTop})`}
                    </button>

                    {anchorBelow && (
                      <CultureTradingCard
                        card={anchorBelow}
                        showYear={true}
                        compact={true}
                        highlight={lastPlacedId === anchorBelow.id}
                        modeFooter={`${MODE_LABELS[mode]} · ANCHOR`}
                      />
                    )}
                  </div>
                );
              })}
              <div className="tt-shaft-foot">▼ Deep Archive (1100 AD)</div>
            </div>
          </section>
        </main>
      )}

      {/* 3. RESULTS SCREEN */}
      {screen === "over" && (
        <section className="tt-over">
          <h2>Expedition Complete</h2>
          <p className="tt-over-sub">
            {wrenText}
          </p>
          <div className="tt-over-grid">
            <div>
              <span>Final Depth</span>
              <strong>{depth} m</strong>
            </div>
            <div>
              <span>Cards Placed</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>Personal Best</span>
              <strong>{bestDepth[mode] ?? depth} m</strong>
            </div>
          </div>
          <div className="tt-actions">
            <button type="button" className="tt-btn" onClick={() => startGame(mode)}>
              Play Again ▶
            </button>
            <button type="button" className="tt-btn tt-btn-ghost" onClick={() => setScreen("menu")}>
              All Modes
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Styles (Space Backdrop + Trading Cards + Mobile Top-Down) */
const STYLES = `
.tt-shell {
  --brass: #d9a441;
  --brass-l: #ffe2a0;
  --teal: #5ec4b6;
  --paper: #f8eed8;
  --ink: #17130d;
  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3eee2;
  background: #060918;
  border-radius: 18px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 680px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 0 0 2px #7a5212, 0 22px 55px rgba(0, 0, 0, 0.75);
}
.tt-shell * { box-sizing: border-box; }
.is-teal { color: var(--teal) !important; }

/* ---------------- Animated Solar System Backdrop ---------------- */
.tt-cosmos {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  background: radial-gradient(circle at 50% 45%, #16224a 0%, #090e24 55%, #040610 100%);
}
.tt-stars-sm, .tt-stars-lg {
  position: absolute;
  inset: -50%;
  background-repeat: repeat;
}
.tt-stars-sm {
  background-image: radial-gradient(#ffffff 1px, transparent 1px), radial-gradient(#a5b4fc 1px, transparent 1px);
  background-size: 55px 55px, 90px 90px;
  background-position: 0 0, 25px 40px;
  opacity: 0.35;
}
.tt-stars-lg {
  background-image: radial-gradient(#ffe2a0 1.5px, transparent 1.5px), radial-gradient(#5ec4b6 1.5px, transparent 1.5px);
  background-size: 130px 130px, 170px 170px;
  background-position: 15px 20px, 70px 85px;
  opacity: 0.45;
}
.tt-solar {
  position: absolute;
  top: 52%;
  left: 50%;
  width: 620px;
  height: 620px;
  transform: translate(-50%, -50%);
  opacity: 0.42;
}
.tt-sun {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 34px;
  height: 34px;
  margin: -17px 0 0 -17px;
  border-radius: 50%;
  background: radial-gradient(circle, #fff3b0 0%, #f59e0b 65%, #b45309 100%);
  box-shadow: 0 0 32px #f59e0b, 0 0 64px rgba(245, 158, 11, 0.4);
}
.tt-orbit {
  position: absolute;
  top: 50%;
  left: 50%;
  border-radius: 50%;
  border: 1px dashed rgba(255, 255, 255, 0.14);
}
.o-1 { width: 130px; height: 130px; margin: -65px 0 0 -65px; animation: tt-spin 18s linear infinite; }
.o-2 { width: 230px; height: 230px; margin: -115px 0 0 -115px; animation: tt-spin 32s linear infinite; }
.o-3 { width: 350px; height: 350px; margin: -175px 0 0 -175px; animation: tt-spin 50s linear infinite; }
.o-4 { width: 500px; height: 500px; margin: -250px 0 0 -250px; animation: tt-spin 78s linear infinite; }

.tt-planet {
  position: absolute;
  top: -5px;
  left: 50%;
  border-radius: 50%;
}
.p-mercury { width: 8px; height: 8px; background: #cbd5e1; margin-left: -4px; }
.p-earth { width: 12px; height: 12px; background: #38bdf8; box-shadow: 0 0 8px #38bdf8; margin-left: -6px; top: -6px; }
.p-mars { width: 10px; height: 10px; background: #f87171; margin-left: -5px; }
.p-saturn {
  width: 14px; height: 14px; background: #fde68a; margin-left: -7px; top: -7px;
}
.p-saturn::after {
  content: ""; position: absolute; left: -6px; top: 5px; width: 26px; height: 4px;
  border-radius: 50%; border: 1.5px solid rgba(253, 230, 138, 0.75); transform: rotate(-20deg);
}

@media (prefers-reduced-motion: no-preference) {
  .tt-stars-sm { animation: tt-drift 90s linear infinite; }
  .tt-stars-lg { animation: tt-drift 140s linear infinite reverse; }
}
@media (prefers-reduced-motion: reduce) {
  .tt-orbit { animation: none !important; }
}
@keyframes tt-spin { to { transform: rotate(360deg); } }
@keyframes tt-drift { to { transform: translate(60px, 40px); } }

/* ---------------- HUD & Guide ---------------- */
.tt-bar, .tt-wren, .tt-menu, .tt-play, .tt-over { position: relative; z-index: 2; }
.tt-bar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 12px; border-radius: 12px;
  background: rgba(10, 15, 34, 0.82); backdrop-filter: blur(8px);
  border: 1px solid rgba(217, 164, 65, 0.35);
}
.tt-logo { font: 800 17px/1.1 var(--tt-display), sans-serif; color: var(--brass-l); letter-spacing: 0.03em; display: block; }
.tt-sub { font-size: 11.5px; color: #94a3b8; }
.tt-hud { display: flex; gap: 14px; margin: 0; }
.tt-stat dt { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; }
.tt-stat dd { margin: 0; font: 800 16px/1.15 var(--tt-display), sans-serif; font-variant-numeric: tabular-nums; }
.tt-o2 { color: var(--teal); letter-spacing: 2px; }

.tt-wren { display: flex; align-items: center; gap: 10px; }
.tt-avatar {
  width: 40px; height: 40px; border-radius: 50%; flex: none;
  display: grid; place-items: center; font-size: 20px;
  background: #172554; border: 2px solid var(--brass);
}
.tt-bubble {
  flex: 1; padding: 8px 12px; border-radius: 10px;
  background: var(--paper); color: var(--ink); font-size: 13.5px; line-height: 1.35;
  box-shadow: 0 3px 0 rgba(0,0,0,0.35);
}
.tt-bubble p { margin: 0; }
.tt-bubble a { color: #1d4ed8; font-weight: 700; }

/* ---------------- Buttons ---------------- */
.tt-btn {
  padding: 9px 14px; border-radius: 9px; border: 0; cursor: pointer;
  font: 700 14px/1 var(--tt-display), sans-serif; color: var(--ink);
  background: linear-gradient(#ffe7ad, #d9a441); box-shadow: 0 3px 0 #7a5212;
}
.tt-btn:hover:not(:disabled) { filter: brightness(1.06); }
.tt-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-btn-ghost { background: rgba(30, 41, 59, 0.85); color: #f8fafc; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.2); }
.tt-btn-drop { width: 100%; padding: 12px; font-size: 15px; background: linear-gradient(#8ef0e2, #45b3a4); box-shadow: 0 3px 0 #1f635a; }

/* ---------------- Menu ---------------- */
.tt-menu { display: flex; flex-direction: column; gap: 14px; padding: 6px 2px; }
.tt-hero h1 { margin: 0 0 4px; font: 800 clamp(21px, 3vw, 28px)/1.15 var(--tt-display), sans-serif; color: var(--brass-l); }
.tt-hero p { margin: 0; color: #cbd5e1; font-size: 14.5px; max-width: 65ch; }
.tt-filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
.tt-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.tt-pill {
  padding: 5px 11px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.2);
  background: rgba(15, 23, 42, 0.75); color: #e2e8f0; cursor: pointer; font-size: 12.5px; font-weight: 700;
}
.tt-pill.is-active { background: var(--brass); color: var(--ink); border-color: var(--brass-l); }
.tt-toggle { display: flex; align-items: center; gap: 8px; font-size: 13.5px; cursor: pointer; }
.tt-modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.tt-mode-card {
  display: flex; flex-direction: column; gap: 8px; padding: 14px; border-radius: 14px;
  background: rgba(15, 23, 42, 0.82); backdrop-filter: blur(6px); border: 1px solid rgba(255,255,255,0.14);
}
.tt-mode-card.is-featured { border-color: var(--brass); box-shadow: 0 0 24px rgba(217, 164, 65, 0.16); }
.tt-mode-card h2 { margin: 0; font: 800 19px/1.2 var(--tt-display), sans-serif; color: var(--brass-l); }
.tt-mode-card p { margin: 0; font-size: 14px; color: #cbd5e1; flex: 1; }
.tt-mode-tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--teal); }
.tt-mode-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
.tt-best { font-size: 13px; font-weight: 700; color: var(--brass-l); }

/* ---------------- Real Trading Cards with Mode Footer ---------------- */
.tt-tcard {
  --k: #334155;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  overflow: hidden;
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
}
.tt-tcard.k-book { --k: #7a1f2b; }
.tt-tcard.k-art { --k: #9c6814; }
.tt-tcard.k-music { --k: #1f4a7a; }
.tt-tcard.k-stage { --k: #5a1a4a; }
.tt-tcard.k-film { --k: #2a2e34; }

.tt-tcard-top {
  display: flex; justify-content: space-between; align-items: center;
  padding: 5px 8px; background: #efe0be; border-bottom: 1px solid rgba(122, 82, 18, 0.25);
}
.tt-tcard-kind {
  padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 800;
  text-transform: uppercase; letter-spacing: 0.06em; color: #fff; background: var(--k);
}
.tt-tcard-year {
  font: 800 13px/1 var(--tt-display), sans-serif; padding: 2px 6px; border-radius: 4px;
  background: #e3c47a; color: #3b2404;
}
.tt-tcard-year.is-mystery { background: #1e293b; color: var(--brass-l); letter-spacing: 0.08em; }

.tt-tcard-art { background: #111827; border-bottom: 2px solid var(--k); }
.tt-tcard-art svg { display: block; width: 100%; aspect-ratio: 48/30; height: auto; image-rendering: pixelated; }

.tt-tcard-body { padding: 8px 10px; display: flex; flex-direction: column; gap: 3px; }
.tt-tcard-title { margin: 0; font: 800 15px/1.2 var(--tt-display), sans-serif; }
.tt-tcard-creator { margin: 0; font-size: 12.5px; color: #574836; }

.tt-tcard-footer {
  padding: 4px 8px;
  background: #171e36;
  color: var(--brass-l);
  font: 700 10px/1.2 var(--tt-display), sans-serif;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  text-align: center;
  border-top: 1px solid var(--brass);
}

/* Compact horizontal variant for placed timeline cards */
.tt-tcard.is-compact {
  display: grid;
  grid-template-columns: 76px 1fr;
  grid-template-areas:
    "art top"
    "art body"
    "foot foot";
  border-width: 1.5px;
}
.tt-tcard.is-compact .tt-tcard-art { grid-area: art; border-bottom: 0; border-right: 2px solid var(--k); height: 100%; }
.tt-tcard.is-compact .tt-tcard-art svg { height: 100%; aspect-ratio: auto; }
.tt-tcard.is-compact .tt-tcard-top { grid-area: top; padding: 4px 8px; }
.tt-tcard.is-compact .tt-tcard-body { grid-area: body; padding: 5px 8px; }
.tt-tcard.is-compact .tt-tcard-title { font-size: 13.5px; }
.tt-tcard.is-compact .tt-tcard-footer { grid-area: foot; padding: 3px 8px; font-size: 9.5px; }
.tt-tcard.is-highlight { box-shadow: 0 0 0 3px var(--teal), 0 8px 20px rgba(94, 196, 182, 0.45); }

/* ---------------- Play Layout (Desktop 2-col, Mobile Top-Down Sticky) ---------------- */
.tt-play {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 14px;
  flex: 1;
  min-height: 0;
}

.tt-active-deck {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tt-controls {
  padding: 10px; border-radius: 12px;
  background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(94, 196, 182, 0.35);
  display: flex; flex-direction: column; gap: 8px;
}
.tt-window-readout { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; }
.tt-window-readout strong { font: 800 17px var(--tt-display), sans-serif; color: var(--brass-l); }
.tt-window-readout em { font-style: normal; font-weight: 700; }
.tt-range-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

.tt-shaft {
  border-radius: 14px;
  background: rgba(8, 13, 30, 0.72);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  overflow-y: auto;
  max-height: 530px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tt-shaft-head, .tt-shaft-foot {
  display: flex; justify-content: space-between;
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8;
}
.tt-track { display: flex; flex-direction: column; gap: 4px; }
.tt-node { display: flex; flex-direction: column; gap: 6px; }

.tt-slot-btn {
  padding: 8px 10px; border-radius: 8px; cursor: pointer;
  border: 1.5px dashed rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.04); color: #cbd5e1;
  font: 700 12.5px var(--tt-display), sans-serif; text-align: center;
}
.tt-slot-btn:hover { border-color: var(--teal); color: #fff; }
.tt-slot-btn.is-selected {
  border: 2px solid var(--teal);
  background: rgba(94, 196, 182, 0.24);
  color: #fff;
}

/* ---------------- Mobile Top-to-Bottom Optimization (No Up/Down Hunting) ---------------- */
@media (max-width: 720px) {
  .tt-shell {
    height: 100dvh;
    min-height: 0;
    border-radius: 0;
    padding: 8px;
    gap: 6px;
  }
  .tt-sub { display: none; }
  .tt-wren { display: none; } /* Maximize viewport for active card + timeline on mobile */
  .tt-play {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow: hidden;
  }
  /* Pinned Top Half: Compact Active Card + Action Button side-by-side */
  .tt-active-deck {
    flex: none;
    display: grid;
    grid-template-columns: 1fr 135px;
    gap: 8px;
    align-items: stretch;
  }
  .tt-active-card-wrap .tt-tcard {
    display: grid;
    grid-template-columns: 68px 1fr;
    grid-template-areas:
      "art top"
      "art body"
      "foot foot";
  }
  .tt-active-card-wrap .tt-tcard-art { grid-area: art; border-bottom: 0; border-right: 2px solid var(--k); }
  .tt-active-card-wrap .tt-tcard-art svg { height: 100%; aspect-ratio: auto; }
  .tt-active-card-wrap .tt-tcard-top { grid-area: top; padding: 4px 6px; }
  .tt-active-card-wrap .tt-tcard-body { grid-area: body; padding: 4px 6px; }
  .tt-active-card-wrap .tt-tcard-title { font-size: 13px; }
  .tt-active-card-wrap .tt-tcard-creator { font-size: 11px; }
  .tt-active-card-wrap .tt-tcard-footer { grid-area: foot; font-size: 9px; padding: 3px 4px; }

  .tt-controls { padding: 6px; justify-content: space-between; }
  .tt-window-readout strong { font-size: 14px; }
  .tt-range-btns .tt-btn { padding: 6px 4px; font-size: 11.5px; }
  .tt-btn-drop { padding: 8px 6px; font-size: 12.5px; }

  /* Bottom Half: Scrollable Timeline Shaft directly underneath */
  .tt-shaft {
    flex: 1;
    max-height: none;
    padding: 8px;
  }
}

/* ---------------- Results Screen ---------------- */
.tt-over {
  margin: auto; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px;
  padding: 20px; border-radius: 16px; background: rgba(15, 23, 42, 0.85); border: 1px solid var(--brass);
}
.tt-over h2 { margin: 0; font: 800 26px var(--tt-display), sans-serif; color: var(--brass-l); }
.tt-over-sub { margin: 0; max-width: 48ch; color: #cbd5e1; font-size: 14.5px; }
.tt-over-grid { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.tt-over-grid div { padding: 12px 18px; border-radius: 10px; background: rgba(6, 9, 24, 0.8); border: 1px solid rgba(255,255,255,0.15); display: flex; flex-direction: column; }
.tt-over-grid span { font-size: 11px; text-transform: uppercase; color: #94a3b8; }
.tt-over-grid strong { font: 800 24px var(--tt-display), sans-serif; color: var(--teal); }
.tt-actions { display: flex; gap: 10px; }
`;