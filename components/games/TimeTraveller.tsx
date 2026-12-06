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
import { cardArt, modeCoverArt, wrenPortraitArt } from "./cardArt";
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

const STORAGE_KEY = "time-traveller-archive-v5";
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

/* --------------------------------------------------------------------------- British Time-Travel Relic Evaluation */
function evaluateWindow(lowYear: number, highYear: number, streak: number) {
  const span = Math.max(1, highYear - lowYear);
  const streakBonus = Math.min(streak * 15, 75);

  if (span <= 25) {
    return {
      catchId: "bluebox" as CatchId,
      catchName: "The Blue Box Commission",
      tierLabel: "PINPOINT LOCK · 5×",
      emotionLabel: "REMARKABLE · MATERIALISATION COMPLETE",
      ae: 400 + streakBonus * 2,
      isPinpoint: true,
    };
  }
  if (span <= 60) {
    return {
      catchId: "seal" as CatchId,
      catchName: "Gallifreyan Brass Seal",
      tierLabel: "TIGHT RIFT · 3.5×",
      emotionLabel: "SPLENDID · HIGH TEMPORAL RESONANCE",
      ae: 260 + Math.round(streakBonus * 1.5),
      isPinpoint: false,
    };
  }
  if (span <= 120) {
    return {
      catchId: "sleigh" as CatchId,
      catchName: "Wellsian Time Sleigh",
      tierLabel: "SHARP AIM · 2.5×",
      emotionLabel: "EXCELLENT · BRASS RAILS HUMMING",
      ae: 160 + streakBonus,
      isPinpoint: false,
    };
  }
  if (span <= 250) {
    return {
      catchId: "sonic" as CatchId,
      catchName: "Sonic Resonator",
      tierLabel: "STEADY WINDOW · 1.5×",
      emotionLabel: "CATALOGUED · TIMELINE STABILISED",
      ae: 90 + Math.round(streakBonus * 0.5),
      isPinpoint: false,
    };
  }
  return {
    catchId: "cog" as CatchId,
    catchName: "Chronometer Escapement",
    tierLabel: "BROAD SPAN · 1×",
    emotionLabel: "RECORDED · GEARS IN MOTION",
    ae: 50,
    isPinpoint: false,
  };
}

/* --------------------------------------------------------------------------- Victorian Station & Museum Backdrop */
export const TimeVortexBackdrop = memo(function TimeVortexBackdrop({ surge = false }: { surge?: boolean }) {
  return (
    <div className={`tt-architecture${surge ? " is-surge" : ""}`} aria-hidden="true">
      <div className="tt-clerestory-glow" />
      <svg className="tt-astrolabe-watermark" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 3" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="currentColor" strokeWidth="0.6" />
        <circle cx="100" cy="100" r="54" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 4" />
        <line x1="100" y1="6" x2="100" y2="194" stroke="currentColor" strokeWidth="0.5" />
        <line x1="6" y1="100" x2="194" y2="100" stroke="currentColor" strokeWidth="0.5" />
      </svg>
    </div>
  );
});

/* --------------------------------------------------------------------------- 16-Bit Museum Plate Art (120x75) */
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

/* --------------------------------------------------------------------------- 16-Bit Railway & Museum Poster (160x100) */
const ModeArt = memo(function ModeArt({ mode }: { mode: Mode }) {
  const rects = useMemo(() => modeCoverArt(mode), [mode]);
  return (
    <svg
      viewBox="0 0 160 100"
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

/* --------------------------------------------------------------------------- 16-Bit Chief Archivist Wren Portrait (48x56) */
const WrenPortrait = memo(function WrenPortrait({ mood }: { mood: Mood }) {
  const rects = useMemo(() => wrenPortraitArt(mood), [mood]);
  return (
    <svg viewBox="0 0 48 56" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.c} />
      ))}
    </svg>
  );
});

/* --------------------------------------------------------------------------- Relic Stamp Icons (Modal) */
const CatchPixelArt = memo(function CatchPixelArt({ catchId }: { catchId: CatchId }) {
  switch (catchId) {
    case "watch":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#240e0e" />
          <rect x="10" y="2" width="4" height="2" fill="#c89d54" />
          <rect x="7" y="6" width="10" height="12" fill="#c89d54" />
          <rect x="8" y="8" width="8" height="8" fill="#f4ebd9" />
          <rect x="11" y="9" width="2" height="3" fill="#991b1b" />
          <rect x="13" y="12" width="2" height="2" fill="#991b1b" />
        </svg>
      );
    case "cog":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#12211c" />
          <rect x="10" y="3" width="4" height="18" fill="#856028" />
          <rect x="3" y="10" width="18" height="4" fill="#856028" />
          <rect x="6" y="6" width="12" height="12" fill="#c89d54" />
          <rect x="8" y="8" width="8" height="8" fill="#f3d999" />
          <rect x="10" y="10" width="4" height="4" fill="#12211c" />
        </svg>
      );
    case "sonic":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#12211c" />
          <rect x="16" y="4" width="4" height="4" fill="#5ec4b6" />
          <rect x="14" y="6" width="2" height="2" fill="#f3d999" />
          <rect x="11" y="9" width="4" height="4" fill="#cbd5e1" />
          <rect x="8" y="12" width="4" height="4" fill="#94a3b8" />
          <rect x="5" y="15" width="4" height="4" fill="#c89d54" />
        </svg>
      );
    case "sleigh":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#181412" />
          <rect x="16" y="5" width="2" height="12" fill="#f3d999" />
          <rect x="15" y="8" width="4" height="6" fill="#5ec4b6" />
          <rect x="6" y="7" width="3" height="8" fill="#7c2424" />
          <rect x="6" y="13" width="8" height="3" fill="#991b1b" />
          <rect x="4" y="16" width="15" height="2" fill="#c89d54" />
        </svg>
      );
    case "seal":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#1b1410" />
          <rect x="6" y="6" width="12" height="12" fill="#7c2424" />
          <rect x="8" y="8" width="8" height="8" fill="#f3d999" />
          <rect x="10" y="10" width="4" height="4" fill="#c89d54" />
        </svg>
      );
    case "bluebox":
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
          <rect width="24" height="24" fill="#0e1726" />
          <rect x="11" y="1" width="2" height="2" fill="#fef3c7" />
          <rect x="7" y="3" width="10" height="2" fill="#1d4ed8" />
          <rect x="6" y="5" width="12" height="2" fill="#0f172a" />
          <rect x="7" y="5" width="10" height="1" fill="#f8fafc" />
          <rect x="6" y="7" width="12" height="14" fill="#1e40af" />
          <rect x="8" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="13" y="8" width="3" height="3" fill="#e0f2fe" />
          <rect x="8" y="12" width="3" height="3" fill="#f8fafc" />
          <rect x="5" y="21" width="14" height="2" fill="#172554" />
        </svg>
      );
  }
});

/* --------------------------------------------------------------------------- Railway Parcel Waybill (Mystery Card) */
function MysteryTicketCard({ card }: { card: Card }) {
  return (
    <article className={`tt-waybill k-${card.kind}`}>
      <div className="tt-waybill-eyelet" aria-hidden="true" />
      <header className="tt-waybill-head">
        <span className="tt-waybill-kind">{KINDS[card.kind].label}</span>
        <span className="tt-waybill-year">YEAR · ????</span>
      </header>

      <div className="tt-waybill-art">
        <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
      </div>

      <div className="tt-waybill-body">
        <span className="tt-waybill-stamp">UNCATALOGUED ACCESSION</span>
        <h3 className="tt-waybill-title">{card.title}</h3>
        <p className="tt-waybill-creator">{card.creator}</p>
      </div>
    </article>
  );
}

/* --------------------------------------------------------------------------- Illuminated Museum Vitrine Plaque */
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
    <div className={`tt-vitrine k-${card.kind}${highlight ? " is-illuminated" : ""}`}>
      <button type="button" className="tt-vitrine-btn" onClick={onToggle} aria-expanded={expanded}>
        <div className="tt-vitrine-plate">
          <PixelArt id={card.id} kind={card.kind} motif={card.motif} />
        </div>
        <span className="tt-vitrine-year">{card.year}</span>
        <span className="tt-vitrine-title">{card.title}</span>
        <span className="tt-vitrine-kind">{KINDS[card.kind].label}</span>
      </button>

      {expanded && (
        <div className="tt-vitrine-drawer">
          <span>{card.creator}</span>
          <a href={sourceUrl(card)} target="_blank" rel="noreferrer">
            British Archive Record ↗
          </a>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------- Vintage Railway & Museum Poster Card */
function ExhibitionPoster({
  modeKey,
  plateNo,
  subtitle,
  title,
  description,
  ctaLabel,
  bestScore,
  featured = false,
  onSelect,
}: {
  modeKey: Mode;
  plateNo: string;
  subtitle: string;
  title: string;
  description: string;
  ctaLabel: string;
  bestScore: number;
  featured?: boolean;
  onSelect: (m: Mode) => void;
}) {
  const handleKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(modeKey);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      className={`tt-poster${featured ? " is-featured" : ""}`}
      onClick={() => onSelect(modeKey)}
      onKeyDown={handleKey}
      aria-label={`${title}: ${ctaLabel}`}
    >
      <div className="tt-poster-header">
        <span>{plateNo}</span>
        <span>{subtitle}</span>
      </div>

      <div className="tt-poster-art">
        <ModeArt mode={modeKey} />
      </div>

      <div className="tt-poster-body">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <footer className="tt-poster-foot">
        <span className="tt-poster-cta">{ctaLabel}</span>
        {bestScore > 0 && <span className="tt-poster-record">RECORD · {bestScore} AE</span>}
      </footer>
    </article>
  );
}

/* --------------------------------------------------------------------------- Main Game Component */
export function TimeTraveller() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("daily");

  // Catalogue filters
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

  // Artron Energy (AE) & Brass Seals (Shields)
  const [artron, setArtron] = useState(0);
  const [shields, setShields] = useState(3);
  const [streak, setStreak] = useState(0);
  const [pinpointStreak, setPinpointStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [lastLinkCard, setLastLinkCard] = useState<Card | null>(null);
  const [vortexSurge, setVortexSurge] = useState(false);

  // Round Accession Modal
  const [roundModal, setRoundModal] = useState<RoundResult | null>(null);
  const modalBtnRef = useRef<HTMLButtonElement>(null);

  // Chief Archivist Wren state & Curator's Ledger dialog
  const [wrenText, setWrenText] = useState(
    "Good evening, visitor. Step past the departure board into the Time Museum — place each uncatalogued parcel into its rightful century."
  );
  const [wrenMood, setWrenMood] = useState<Mood>("calm");
  const wrenDialogRef = useRef<HTMLDialogElement>(null);

  // Saved personal records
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
      setWrenText("Paradox Signal: Slot the parcel relative to these two brass plaques. Each lock deals a fresh pair.");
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
          ? `The Daily Express (${todayKey()}): Ten shared British works today. Tighten your chronometer window to summon The Blue Box.`
          : "The Grand Archive: Keep the exhibition unbroken across nine centuries until your three Brass Seals fracture."
      );
    }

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

      const chronovoreBonus = nextPinpointStreak > 0 && nextPinpointStreak % 3 === 0 ? 500 : 0;
      const totalEarned = outcome.ae + chronovoreBonus;

      nextArtron = artron + totalEarned;
      setArtron(nextArtron);
      setStreak(nextStreak);
      setPinpointStreak(nextPinpointStreak);
      setHits((h) => h + 1);
      setWrenMood("happy");
      setVortexSurge(true);
      setTimeout(() => setVortexSurge(false), 900);

      setWrenText(
        `Splendid! "${currentCard.title}" (${currentCard.year}) belongs inside ${bottomYear}–${topYear}. ${outcome.catchName} (+${totalEarned} AE).`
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
        `Misfiled! "${currentCard.title}" dates from ${currentCard.year}, outside ${bottomYear}–${topYear}. One Brass Seal fractured.`
      );

      if (nextShields <= 0 || (mode !== "precision" && queue.length === 0)) {
        pendingGameOver = true;
      }

      setRoundModal({
        isHit: false,
        catchId: "watch",
        catchName: "Fractured Mainspring",
        tierLabel: "MISFILED ACCESSION · −1 SEAL",
        emotionLabel: "TIMELINE DISCREPANCY",
        pointsEarned: 0,
        chronovoreBonus: 0,
        card: currentCard,
        windowText: `${bottomYear} – ${topYear}`,
        pendingGameOver,
      });
    }

    setLastLinkCard(currentCard);
  };

  /* --------------------------------------------------------------------------- Advance After Modal */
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
      className={`tt-shell ${displaySerif.variable} ${reading.variable} ${mono.variable}`}
      onKeyDown={onKeyDown}
    >
      <style>{STYLES}</style>

      {/* Victorian Station & Museum Atmospheric Architecture */}
      <TimeVortexBackdrop surge={vortexSurge} />

      {/* ACCESSION STAMP MODAL */}
      {roundModal && (
        <div
          className="tt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tt-rm-title"
          onClick={advanceAfterModal}
        >
          <div
            className={`tt-accession-modal ${roundModal.isHit ? "is-hit" : "is-miss"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="tt-rm-emotion">{roundModal.emotionLabel}</span>

            <div className="tt-rm-art">
              <CatchPixelArt catchId={roundModal.catchId} />
            </div>

            <h3 className="tt-rm-catch">{roundModal.catchName}</h3>
            <span className="tt-rm-tier">{roundModal.tierLabel}</span>

            <div id="tt-rm-title" className="tt-rm-big-score">
              {roundModal.isHit ? `+${roundModal.pointsEarned} AE` : "−1 BRASS SEAL"}
            </div>

            {roundModal.chronovoreBonus > 0 && (
              <div className="tt-rm-chronovore">
                ★ TRIPLE PINPOINT COMMISSION · +{roundModal.chronovoreBonus} AE
              </div>
            )}

            <p className="tt-rm-detail">
              <strong>{roundModal.card.title}</strong> ({roundModal.card.year})
              <br />
              <span>
                {roundModal.isHit
                  ? `Illuminated inside vitrine ${roundModal.windowText}`
                  : `Outside departure window ${roundModal.windowText}`}
              </span>
            </p>

            <button
              ref={modalBtnRef}
              type="button"
              className="tt-brass-btn is-full"
              onClick={advanceAfterModal}
            >
              {roundModal.pendingGameOver ? "CLOSE LEDGER →" : "NEXT PARCEL →"}
            </button>
          </div>
        </div>
      )}

      {/* Curator Wren's Field Notes Dialog */}
      <dialog ref={wrenDialogRef} className="tt-dialog" aria-labelledby="tt-wren-modal-title">
        <div className="tt-dialog-head">
          <div className="tt-dialog-avatar">
            <WrenPortrait mood={wrenMood} />
          </div>
          <div>
            <span className="tt-dialog-eyebrow">CURATOR&apos;S DESK · PLATFORM IX</span>
            <h2 id="tt-wren-modal-title" className="tt-dialog-title">
              Archivist Evelyn Wren
            </h2>
          </div>
        </div>

        <p className="tt-dialog-msg">{wrenText}</p>

        {lastLinkCard && (
          <p className="tt-dialog-link">
            <a href={sourceUrl(lastLinkCard)} target="_blank" rel="noreferrer">
              Inspect {lastLinkCard.title} in the National Archive ↗
            </a>
          </p>
        )}

        <div className="tt-dialog-help">
          <strong>CHRONOMETER CALIBRATION GUIDE</strong>
          <ul>
            <li>≤ 25 yrs window: <strong>The Blue Box Commission</strong> (5× Artron)</li>
            <li>26–60 yrs: <strong>Gallifreyan Seal</strong> (3.5×) · 61–120 yrs: <strong>Wellsian Time Sleigh</strong> (2.5×)</li>
            <li>Click any illuminated vitrine plaque on the timeline to inspect its creator.</li>
          </ul>
        </div>

        <form method="dialog" className="tt-dialog-foot">
          <button className="tt-brass-btn">RETURN TO CONCOURSE</button>
        </form>
      </dialog>

      {/* Top Station Departure Bar (Play & Results Screens) */}
      {screen !== "menu" && (
        <header className="tt-station-bar">
          <div className="tt-station-brand">
            <span className="tt-station-seal">✦</span>
            <div>
              <strong>TIME TRAVELLER</strong>
              <span>{MODE_LABELS[mode]}</span>
            </div>
          </div>

          {screen === "play" && (
            <dl className="tt-hud">
              <div className="tt-stat">
                <dt>ARTRON</dt>
                <dd>{artron} AE</dd>
              </div>
              <div className="tt-stat">
                <dt>CHAIN</dt>
                <dd>{streak}×</dd>
              </div>
              <div className="tt-stat">
                <dt>SEALS</dt>
                <dd className="tt-seals" aria-label={`${shields} of 3 brass seals intact`}>
                  {"◈".repeat(shields) + "◇".repeat(3 - shields)}
                </dd>
              </div>
              {mode === "daily" && (
                <div className="tt-stat">
                  <dt>PARCELS</dt>
                  <dd>{queue.length + 1}</dd>
                </div>
              )}
            </dl>
          )}

          <div className="tt-bar-actions">
            <button type="button" className="tt-ghost-btn" onClick={openWrenPopup}>
              CURATOR NOTES
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              CONCOURSE
            </button>
          </div>
        </header>
      )}

      {/* =====================================================================
          1. GRAND CONCOURSE & BRITISH TIME MUSEUM LOBBY (START SCREEN)
         ===================================================================== */}
      {screen === "menu" && (
        <main className="tt-lobby">
          {/* Monumental Header + Integrated Chief Archivist Wren */}
          <header className="tt-lobby-head">
            <div className="tt-lobby-titleblock">
              <div className="tt-plaque-eyebrow">
                <span>PLATFORM IX</span>
                <span aria-hidden="true">·</span>
                <span>THE BRITISH TIME MUSEUM</span>
                <span aria-hidden="true">·</span>
                <span>1136–2023</span>
              </div>
              <h1 className="tt-grand-title">Time Traveller</h1>
              <p className="tt-grand-lead">
                Step off the midnight platform into nine centuries of British books, painting, music, theatre and film.
              </p>
            </div>

            <button
              type="button"
              className="tt-curator-card"
              onClick={openWrenPopup}
              aria-label="Speak with Chief Archivist Wren"
            >
              <div className="tt-curator-frame">
                <WrenPortrait mood={wrenMood} />
              </div>
              <div className="tt-curator-note">
                <span className="tt-curator-role">CHIEF ARCHIVIST WREN</span>
                <p>“{wrenText}”</p>
                <span className="tt-curator-link">Read calibration notes →</span>
              </div>
            </button>
          </header>

          {/* Three Dominant Illustrated Railway & Museum Exhibition Posters */}
          <section className="tt-posters-grid" aria-label="Choose an exhibition timetable">
            <ExhibitionPoster
              modeKey="daily"
              plateNo="PLATFORM 01"
              subtitle={`TIMETABLE · ${todayKey()}`}
              title="The Daily Express"
              description="Ten shared works departing today. Lock narrow chronometer windows to summon The Blue Box."
              ctaLabel={dailyDone ? "BOARD AGAIN →" : "BOARD EXPRESS →"}
              bestScore={bestArtron.daily ?? 0}
              featured
              onSelect={startGame}
            />

            <ExhibitionPoster
              modeKey="precision"
              plateNo="SIGNAL BOX 02"
              subtitle="1-BETWEEN-2"
              title="Paradox Signal"
              description="Two brass plaques on the line, one uncatalogued parcel. Set the points before, between, or after."
              ctaLabel="SET POINTS →"
              bestScore={bestArtron.precision ?? 0}
              onSelect={startGame}
            />

            <ExhibitionPoster
              modeKey="endless"
              plateNo="GALLERY 03"
              subtitle="CURATOR'S RUN"
              title="The Grand Archive"
              description="Assemble an unbroken exhibition spine across nine hundred years before your three Brass Seals fracture."
              ctaLabel="ENTER GALLERY →"
              bestScore={bestArtron.endless ?? 0}
              onSelect={startGame}
            />
          </section>

          {/* Mahogany Library Card-Catalogue Filter Drawer */}
          <section className="tt-catalogue-drawer" aria-label="Archive collection filters">
            <div className="tt-catalogue-top">
              <span className="tt-catalogue-label">ARCHIVE COLLECTION (PARADOX SIGNAL &amp; GRAND ARCHIVE)</span>
              <label className="tt-catalogue-check">
                <input
                  type="checkbox"
                  checked={classicsOnly}
                  onChange={(e) => setClassicsOnly(e.target.checked)}
                />
                <span>Canonical British classics only (uncheck for deep cuts)</span>
              </label>
            </div>

            <div className="tt-catalogue-tabs" role="radiogroup" aria-label="Collection department">
              {(["mixed", ...KIND_ORDER] as DeckKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={deckKind === k}
                  className={`tt-cat-tab${deckKind === k ? " is-active" : ""}`}
                  onClick={() => setDeckKind(k)}
                >
                  {k === "mixed" ? `Complete Archive (${cards.length})` : KINDS[k].plural}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          2. EXHIBITION VITRINE & DEPARTURE TIMELINE (PLAY SCREEN)
         ===================================================================== */}
      {screen === "play" && currentCard && (
        <main className="tt-play">
          <section className="tt-desk-col" aria-label="Uncatalogued railway parcel">
            <MysteryTicketCard card={currentCard} />

            <div className="tt-chronometer">
              <div className="tt-chrono-readout">
                <span>CHRONOMETER WINDOW</span>
                <strong>
                  {bottomYear} — {topYear}
                </strong>
                <em>
                  {preview.catchName} (+{preview.ae} AE)
                </em>
              </div>

              {mode !== "precision" && (
                <div className="tt-chrono-adjust">
                  <button
                    type="button"
                    className="tt-ghost-btn is-sm"
                    onClick={narrowWindow}
                    disabled={rangeStart === rangeEnd}
                  >
                    NARROW +
                  </button>
                  <button
                    type="button"
                    className="tt-ghost-btn is-sm"
                    onClick={widenWindow}
                    disabled={rangeStart === 0 && rangeEnd === slotCount - 1}
                  >
                    WIDEN −
                  </button>
                </div>
              )}

              <button type="button" className="tt-brass-btn is-full" onClick={commitDrop}>
                ILLUMINATE IN VITRINE →
              </button>
            </div>
          </section>

          <section className="tt-gallery-shaft" aria-label="Chronological museum vitrines, newest at top">
            <div className="tt-shaft-head">
              <span>▲ PRESENT ERA (2026)</span>
              <span>SELECT GAP TO AIM · CLICK VITRINE FOR DETAILS</span>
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
                        {isSelected ? `◆ AIMED WINDOW: ${sBot} — ${sTop}` : `+ PLACE BETWEEN ${sBot} — ${sTop}`}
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
              <div className="tt-shaft-foot">▼ FOUNDATION OF ARCHIVE (1100 AD)</div>
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          3. ARCHIVAL LEDGER (RESULTS SCREEN)
         ===================================================================== */}
      {screen === "over" && (
        <section className="tt-ledger">
          <span className="tt-plaque-eyebrow">EXHIBITION LEDGER CLOSED</span>
          <h2>{MODE_LABELS[mode]}</h2>
          <p className="tt-ledger-sub">{wrenText}</p>
          <div className="tt-ledger-grid">
            <div>
              <span>ARTRON RECORDED</span>
              <strong>{artron} AE</strong>
            </div>
            <div>
              <span>VITRINES ILLUMINATED</span>
              <strong>{hits}</strong>
            </div>
            <div>
              <span>MUSEUM RECORD</span>
              <strong>{bestArtron[mode] ?? artron} AE</strong>
            </div>
          </div>
          <div className="tt-ledger-actions">
            <button type="button" className="tt-brass-btn" onClick={() => startGame(mode)}>
              NEW EXPEDITION →
            </button>
            <button type="button" className="tt-ghost-btn" onClick={() => setScreen("menu")}>
              RETURN TO CONCOURSE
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
  --mahogany: #1b130e;
  --mahogany-l: #2b1d15;
  --hunter: #0e1b17;
  --hunter-l: #162b24;
  --brass: #c89d54;
  --brass-l: #ebd09b;
  --brass-d: #6e501e;
  --parchment: #f4ebd9;
  --parchment-d: #e5d6b8;
  --ink: #1a1510;
  --crimson: #7c2424;
  --emerald: #1d5c4b;

  font-family: var(--tt-text), system-ui, sans-serif;
  color: #f3ece0;
  background: radial-gradient(circle at 50% 0%, #19312a 0%, #0d1814 55%, #080f0c 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 700px;
  position: relative;
  overflow: hidden;
  border: 1px solid var(--brass-d);
  box-shadow:
    inset 0 0 0 1px rgba(235, 208, 155, 0.14),
    0 24px 60px rgba(0, 0, 0, 0.78);
}
.tt-shell * { box-sizing: border-box; }

/* ---------------- Subtle Victorian Station & Astrolabe Architecture ---------------- */
.tt-architecture {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  transition: filter 0.6s ease;
}
.tt-architecture.is-surge { filter: brightness(1.18); }

.tt-clerestory-glow {
  position: absolute;
  top: -120px;
  left: 50%;
  transform: translateX(-50%);
  width: 780px;
  height: 340px;
  background: radial-gradient(ellipse at center, rgba(235, 208, 155, 0.12) 0%, transparent 70%);
}
.tt-astrolabe-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 640px;
  height: 640px;
  transform: translate(-50%, -50%);
  color: rgba(200, 157, 84, 0.12);
}

/* ---------------- Buttons & Controls ---------------- */
.tt-brass-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border: 1px solid var(--brass-l);
  cursor: pointer;
  font: 700 11.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink);
  background: linear-gradient(180deg, #dfc084 0%, #c29548 100%);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
  transition: transform 0.12s ease, filter 0.12s ease;
}
.tt-brass-btn:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
.tt-brass-btn:active:not(:disabled) { transform: translateY(1px); }
.tt-brass-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.tt-brass-btn.is-full { width: 100%; }

.tt-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 12px;
  border: 1px solid rgba(200, 157, 84, 0.45);
  background: rgba(27, 19, 14, 0.72);
  color: var(--brass-l);
  cursor: pointer;
  font: 500 11px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.tt-ghost-btn:hover:not(:disabled) {
  border-color: var(--brass-l);
  background: rgba(43, 29, 21, 0.9);
}
.tt-ghost-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.tt-ghost-btn.is-sm { padding: 7px 8px; font-size: 10px; }

/* ---------------- Top Station Bar (Play / Results) ---------------- */
.tt-station-bar, .tt-lobby, .tt-play, .tt-ledger { position: relative; z-index: 2; }

.tt-station-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  padding: 10px 14px;
  background: rgba(27, 19, 14, 0.9);
  border: 1px solid var(--brass-d);
}
.tt-station-brand { display: flex; align-items: center; gap: 10px; }
.tt-station-seal {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px solid var(--brass);
  color: var(--brass-l);
  font-size: 13px;
}
.tt-station-brand strong {
  display: block;
  font: 700 18px/1 var(--tt-display), Georgia, serif;
  color: var(--brass-l);
  letter-spacing: 0.03em;
}
.tt-station-brand span {
  display: block;
  font: 500 10.5px/1.2 var(--tt-mono), monospace;
  color: #a8b5af;
  text-transform: uppercase;
}

.tt-hud { display: flex; gap: 18px; margin: 0; }
.tt-stat dt { font: 500 9.5px/1 var(--tt-mono), monospace; color: #9aa8a2; letter-spacing: 0.06em; }
.tt-stat dd { margin: 3px 0 0; font: 700 14px/1 var(--tt-mono), monospace; color: var(--parchment); }
.tt-seals { color: var(--brass-l) !important; letter-spacing: 2px; }
.tt-bar-actions { display: flex; gap: 8px; }

/* ===========================================================================
   1. GRAND CONCOURSE LOBBY (START SCREEN)
   =========================================================================== */
.tt-lobby {
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1;
}

.tt-lobby-head {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 20px;
  align-items: center;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(200, 157, 84, 0.28);
}

.tt-plaque-eyebrow {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font: 500 10.5px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--brass);
}
.tt-grand-title {
  margin: 6px 0 6px;
  font: 700 clamp(34px, 4.6vw, 52px)/0.98 var(--tt-display), Georgia, serif;
  letter-spacing: -0.01em;
  color: var(--parchment);
}
.tt-grand-lead {
  margin: 0;
  font-size: 15px;
  line-height: 1.5;
  color: #cbd5d0;
  max-width: 48ch;
}

/* Integrated Chief Archivist Wren Card */
.tt-curator-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  background: rgba(27, 19, 14, 0.86);
  border: 1px solid var(--brass-d);
  color: var(--parchment);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.tt-curator-card:hover {
  border-color: var(--brass);
  background: rgba(36, 25, 18, 0.94);
}
.tt-curator-frame {
  width: 60px;
  height: 70px;
  flex: none;
  border: 2px solid var(--brass);
  background: #12211c;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}
.tt-curator-frame svg {
  width: 100%;
  height: 100%;
  display: block;
  image-rendering: pixelated;
}
.tt-curator-note { display: flex; flex-direction: column; gap: 4px; }
.tt-curator-role {
  font: 700 10px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-curator-note p {
  margin: 0;
  font: italic 600 14.5px/1.35 var(--tt-display), Georgia, serif;
  color: var(--parchment);
}
.tt-curator-link {
  font: 500 10.5px/1 var(--tt-mono), monospace;
  color: #93c5b7;
  margin-top: 2px;
}

/* Three Large Railway & Museum Exhibition Posters */
.tt-posters-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.tt-poster {
  display: flex;
  flex-direction: column;
  cursor: pointer;
  user-select: none;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass-d);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.48);
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
}
.tt-poster.is-featured {
  border-color: var(--brass);
}
.tt-poster:hover,
.tt-poster:focus-visible {
  outline: none;
  transform: translateY(-4px);
  border-color: var(--brass-l);
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.65);
}

.tt-poster-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 11px;
  background: var(--mahogany);
  color: var(--brass-l);
  font: 500 9.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--brass-d);
}

.tt-poster-art {
  background: #0e1714;
  border-bottom: 2px solid var(--mahogany);
}
.tt-poster-art svg {
  display: block;
  width: 100%;
  aspect-ratio: 160 / 100;
  height: auto;
  image-rendering: pixelated;
}

.tt-poster-body {
  padding: 13px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.tt-poster-body h2 {
  margin: 0;
  font: 700 22px/1.1 var(--tt-display), Georgia, serif;
  color: var(--mahogany);
}
.tt-poster-body p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.42;
  color: #3d3328;
}

.tt-poster-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: var(--parchment-d);
  border-top: 1px solid rgba(110, 80, 30, 0.25);
}
.tt-poster-cta {
  font: 700 11px/1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  color: var(--crimson);
}
.tt-poster:hover .tt-poster-cta { text-decoration: underline; }
.tt-poster-record {
  font: 500 10px/1 var(--tt-mono), monospace;
  color: #5c4932;
}

/* Mahogany Library Card-Catalogue Drawer */
.tt-catalogue-drawer {
  padding: 12px 14px;
  background: rgba(27, 19, 14, 0.84);
  border: 1px solid rgba(200, 157, 84, 0.3);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tt-catalogue-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.tt-catalogue-label {
  font: 500 10px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--brass);
}
.tt-catalogue-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #dcd4c6;
  cursor: pointer;
}
.tt-catalogue-check input { width: 15px; height: 15px; accent-color: var(--brass); }

.tt-catalogue-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.tt-cat-tab {
  padding: 6px 11px;
  border: 1px solid rgba(200, 157, 84, 0.32);
  background: rgba(14, 27, 23, 0.8);
  color: #d6cec0;
  cursor: pointer;
  font: 500 11px/1.1 var(--tt-mono), monospace;
}
.tt-cat-tab:hover { border-color: var(--brass); }
.tt-cat-tab.is-active {
  background: var(--parchment);
  color: var(--mahogany);
  border-color: var(--brass-l);
  font-weight: 700;
}

/* ===========================================================================
   2. PLAY SCREEN: RAILWAY PARCEL & MUSEUM VITRINES
   =========================================================================== */
.tt-play {
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 230px 1fr;
  gap: 18px;
  flex: 1;
  min-height: 0;
}

.tt-desk-col { display: flex; flex-direction: column; gap: 12px; }

/* Railway Parcel Waybill */
.tt-waybill {
  --k: #334155;
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
}
.tt-waybill.k-book { --k: #7c2424; }
.tt-waybill.k-art { --k: #8f5d16; }
.tt-waybill.k-music { --k: #1e4268; }
.tt-waybill.k-stage { --k: #5c1d48; }
.tt-waybill.k-film { --k: #283033; }

.tt-waybill-eyelet {
  width: 10px;
  height: 10px;
  margin: 7px auto 0;
  border-radius: 50%;
  background: var(--hunter);
  border: 2px solid var(--brass);
}
.tt-waybill-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  border-bottom: 1px dashed rgba(110, 80, 30, 0.4);
}
.tt-waybill-kind {
  padding: 2px 6px;
  font: 700 9.5px/1 var(--tt-mono), monospace;
  text-transform: uppercase;
  color: #fff;
  background: var(--k);
}
.tt-waybill-year {
  font: 700 11px/1 var(--tt-mono), monospace;
  color: var(--mahogany);
}
.tt-waybill-art {
  background: #0e1714;
  border-top: 1px solid var(--brass-d);
  border-bottom: 2px solid var(--k);
}
.tt-waybill-art svg {
  display: block;
  width: 100%;
  aspect-ratio: 120 / 75;
  height: auto;
  image-rendering: pixelated;
}
.tt-waybill-body {
  padding: 10px 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-waybill-stamp {
  font: 700 9px/1 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--crimson);
}
.tt-waybill-title {
  margin: 0;
  font: 700 18px/1.15 var(--tt-display), Georgia, serif;
  color: var(--ink);
}
.tt-waybill-creator {
  margin: 0;
  font-size: 12.5px;
  color: #4d3f30;
}

/* Brass Chronometer Lock */
.tt-chronometer {
  padding: 11px;
  background: rgba(27, 19, 14, 0.92);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.tt-chrono-readout { display: flex; flex-direction: column; gap: 3px; }
.tt-chrono-readout span { font: 500 9.5px/1 var(--tt-mono), monospace; color: #a8b5af; letter-spacing: 0.06em; }
.tt-chrono-readout strong { font: 700 17px/1.15 var(--tt-mono), monospace; color: var(--brass-l); }
.tt-chrono-readout em { font: 500 11px/1.2 var(--tt-mono), monospace; font-style: normal; color: #8fd3c1; }
.tt-chrono-adjust { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

/* Chronological Exhibition Gallery Spine */
.tt-gallery-shaft {
  background: rgba(11, 20, 17, 0.84);
  border: 1px solid rgba(200, 157, 84, 0.32);
  overflow-y: auto;
  max-height: 580px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tt-shaft-head, .tt-shaft-foot {
  display: flex;
  justify-content: space-between;
  font: 500 9.5px/1 var(--tt-mono), monospace;
  letter-spacing: 0.06em;
  color: #9aa8a2;
}

.tt-ruler-track { display: flex; flex-direction: column; }
.tt-ruler-row {
  display: grid;
  grid-template-columns: 52px 1fr;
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
  border-right: 2px solid var(--brass-d);
}
.tt-axis-col.is-aimed {
  border-right-color: var(--brass-l);
  background: linear-gradient(90deg, transparent, rgba(200, 157, 84, 0.14));
}
.tt-axis-tick {
  position: absolute;
  right: -2px;
  bottom: 13px;
  width: 9px;
  height: 2px;
  background: var(--brass);
}
.tt-axis-year {
  font: 700 11px/1 var(--tt-mono), monospace;
  color: var(--brass-l);
  padding-bottom: 9px;
}

.tt-ruler-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 0;
  min-width: 0;
}

.tt-slot-btn {
  padding: 7px 10px;
  cursor: pointer;
  border: 1px dashed rgba(200, 157, 84, 0.35);
  background: rgba(255, 255, 255, 0.02);
  color: #b8c4be;
  font: 500 10.5px/1.1 var(--tt-mono), monospace;
  letter-spacing: 0.04em;
  text-align: center;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.tt-slot-btn:hover { border-color: var(--brass); color: var(--parchment); }
.tt-slot-btn.is-selected {
  border: 1px solid var(--brass-l);
  background: rgba(29, 92, 75, 0.42);
  color: var(--brass-l);
  font-weight: 700;
}

/* Illuminated Museum Vitrine Plaque */
.tt-vitrine {
  --k: #334155;
  display: flex;
  flex-direction: column;
  background: var(--parchment);
  color: var(--ink);
  border: 1px solid var(--brass-d);
  border-left: 5px solid var(--k);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
}
.tt-vitrine.k-book { --k: #7c2424; }
.tt-vitrine.k-art { --k: #8f5d16; }
.tt-vitrine.k-music { --k: #1e4268; }
.tt-vitrine.k-stage { --k: #5c1d48; }
.tt-vitrine.k-film { --k: #283033; }

.tt-vitrine.is-illuminated {
  border-color: var(--brass-l);
  box-shadow:
    0 0 0 2px rgba(235, 208, 155, 0.55),
    0 0 24px rgba(200, 157, 84, 0.45);
  animation: tt-vitrine-glow 1.2s ease-out;
}
@keyframes tt-vitrine-glow {
  0% { filter: brightness(1.35); transform: scale(1.015); }
  100% { filter: brightness(1); transform: scale(1); }
}

.tt-vitrine-btn {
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
.tt-vitrine-btn:hover { background: rgba(200, 157, 84, 0.14); }

.tt-vitrine-plate {
  width: 52px;
  height: 33px;
  flex: none;
  border: 1px solid var(--brass-d);
  background: #0e1714;
}
.tt-vitrine-plate svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }

.tt-vitrine-year {
  flex: none;
  padding: 3px 6px;
  background: var(--mahogany);
  color: var(--brass-l);
  font: 700 11px/1 var(--tt-mono), monospace;
}
.tt-vitrine-title {
  flex: 1;
  min-width: 0;
  font: 700 16px/1.15 var(--tt-display), Georgia, serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tt-vitrine-kind {
  flex: none;
  padding: 2px 6px;
  background: var(--k);
  color: #fff;
  font: 500 9px/1 var(--tt-mono), monospace;
  text-transform: uppercase;
}

.tt-vitrine-drawer {
  padding: 6px 10px 7px;
  background: var(--parchment-d);
  border-top: 1px dashed rgba(110, 80, 30, 0.35);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #443728;
}
.tt-vitrine-drawer a {
  font: 700 10.5px/1 var(--tt-mono), monospace;
  color: var(--crimson);
  text-decoration: none;
}

/* ===========================================================================
   3. MODALS & RESULTS LEDGER
   =========================================================================== */
.tt-modal-backdrop {
  position: absolute;
  inset: 0;
  z-index: 35;
  background: rgba(7, 13, 11, 0.84);
  display: grid;
  place-items: center;
  padding: 16px;
}
.tt-accession-modal {
  width: min(370px, 92vw);
  padding: 20px 18px;
  text-align: center;
  background: var(--parchment);
  color: var(--ink);
  border: 2px solid var(--brass);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.85);
}
.tt-accession-modal.is-miss { border-color: var(--crimson); }
.tt-rm-emotion {
  font: 700 10px/1.2 var(--tt-mono), monospace;
  letter-spacing: 0.08em;
  color: var(--emerald);
}
.tt-accession-modal.is-miss .tt-rm-emotion { color: var(--crimson); }
.tt-rm-art {
  width: 68px;
  height: 68px;
  border: 2px solid var(--brass-d);
  background: #12211c;
  margin: 2px 0;
}
.tt-rm-art svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-rm-catch {
  margin: 0;
  font: 700 22px/1.1 var(--tt-display), Georgia, serif;
  color: var(--mahogany);
}
.tt-rm-tier { font: 500 10px/1 var(--tt-mono), monospace; color: #5c4932; }
.tt-rm-big-score {
  margin: 4px 0;
  font: 700 26px/1.1 var(--tt-mono), monospace;
  color: var(--emerald);
}
.tt-accession-modal.is-miss .tt-rm-big-score { color: var(--crimson); }
.tt-rm-chronovore {
  padding: 5px 9px;
  background: var(--parchment-d);
  border: 1px solid var(--brass);
  font: 700 10px/1.2 var(--tt-mono), monospace;
  color: var(--mahogany);
}
.tt-rm-detail { margin: 2px 0 8px; font-size: 14px; line-height: 1.4; color: var(--ink); }
.tt-rm-detail span { font-size: 12.5px; color: #4d3f30; }

.tt-dialog {
  width: min(480px, 92vw);
  padding: 20px;
  border: 2px solid var(--brass);
  background: var(--parchment);
  color: var(--ink);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
}
.tt-dialog::backdrop { background: rgba(7, 13, 11, 0.8); }
.tt-dialog-head { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
.tt-dialog-avatar {
  width: 56px;
  height: 66px;
  border: 2px solid var(--brass);
  background: #12211c;
}
.tt-dialog-avatar svg { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
.tt-dialog-eyebrow { font: 700 9.5px/1 var(--tt-mono), monospace; color: var(--emerald); letter-spacing: 0.08em; }
.tt-dialog-title { margin: 3px 0 0; font: 700 24px/1.1 var(--tt-display), Georgia, serif; color: var(--mahogany); }
.tt-dialog-msg { margin: 0 0 12px; font-size: 15px; line-height: 1.5; }
.tt-dialog-link { margin: 0 0 12px; font-size: 13.5px; font-weight: 700; }
.tt-dialog-link a { color: var(--crimson); }
.tt-dialog-help {
  padding: 11px 12px;
  background: var(--parchment-d);
  border: 1px solid rgba(110, 80, 30, 0.35);
  font-size: 13px;
  margin-bottom: 14px;
}
.tt-dialog-help strong { font-family: var(--tt-mono), monospace; font-size: 10px; display: block; margin-bottom: 5px; }
.tt-dialog-help ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
.tt-dialog-foot { display: flex; justify-content: flex-end; }

.tt-ledger {
  margin: auto;
  max-width: 520px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 26px 24px;
  background: rgba(27, 19, 14, 0.94);
  border: 1px solid var(--brass);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7);
}
.tt-ledger h2 { margin: 0; font: 700 32px/1.05 var(--tt-display), Georgia, serif; color: var(--parchment); }
.tt-ledger-sub { margin: 0; max-width: 44ch; color: #d6cec0; font-size: 14.5px; line-height: 1.45; }
.tt-ledger-grid { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.tt-ledger-grid div {
  padding: 10px 14px;
  background: var(--hunter);
  border: 1px solid var(--brass-d);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tt-ledger-grid span { font: 500 9.5px var(--tt-mono), monospace; color: #a8b5af; }
.tt-ledger-grid strong { font: 700 18px var(--tt-mono), monospace; color: var(--brass-l); }
.tt-ledger-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

/* ===========================================================================
   4. RESPONSIVE / MOBILE
   =========================================================================== */
@media (max-width: 820px) {
  .tt-shell { padding: 12px; min-height: 100dvh; }
  .tt-lobby { overflow-y: auto; gap: 14px; }
  .tt-lobby-head { grid-template-columns: 1fr; gap: 12px; padding-bottom: 12px; }
  .tt-posters-grid { grid-template-columns: 1fr; gap: 14px; }

  .tt-play {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .tt-desk-col {
    display: grid;
    grid-template-columns: 142px 1fr;
    gap: 10px;
    align-items: stretch;
  }
  .tt-waybill-body { padding: 7px 8px; }
  .tt-waybill-title { font-size: 15px; }
  .tt-chronometer { justify-content: space-between; padding: 9px; }
  .tt-vitrine-kind { display: none; }
  .tt-gallery-shaft { max-height: 52vh; }
}
`;